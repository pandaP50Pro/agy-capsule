# Subagent Error Aggregation, Step Error Parsing, and Stall Alerts Design

**Date:** 2026-12-21
**Branch:** `feat/subagent-error-alerts`
**Scope:** Local Antigravity Desktop plugin (`agy-capsule/sidecars/agy_capsule/`)

## Intent & Why

When a parent conversation spawns subagents or Swarm workers, two failure modes currently go completely unnoticed from the parent conversation:

1. **Step-level non-RPC errors are invisible**: `agy-capsule` only parses RPC retry errors in `gen_metadata` (`ChatModelMetadata.retry_infos`). When a model request returns normally at the RPC layer but is discarded for exceeding the output token limit (recorded in `steps.error_details` on `step_type = 15, status = 7` and `steps.step_payload` on `step_type = 17` `ERROR_MESSAGE`), `agy-capsule` reports `requestError.kind === 'none'` even inside the failing conversation itself.
2. **Parent conversations do not aggregate child subagent anomalies**: A parent conversation waiting in `swarm_wait` or running normally shows no alert when an active child subagent hits an error or stalls silently for many minutes (e.g., stuck for 12 minutes generating toward an output token overflow before the error step is even written).

Users need timely, low-noise visibility into both step-level errors and active child subagent failures/stalls directly in the parent conversation's footer and sidebar, without having to open every child tab manually.

## Goals

- Parse local SQLite step-level errors (`steps.error_details` and `step_type = 17` `ERROR_MESSAGE`) for both main and subagent conversations when `gen_metadata.retry_infos` is empty, including a dedicated `output_limit` error category.
- Automatically clear recovered step-level errors once a subsequent planner step in the same execution starts generating or completes, matching existing `visibleLocalRequestError()` semantics.
- Discover active child conversations for the current parent conversation via `conversation_summaries.db` (`parent_conversation_id`) and evaluate both unrecovered child errors and silent execution stalls.
- Surface child errors (red) and child stalls (yellow) in the parent conversation by reusing the existing alert capsule (`grpError`) and sidebar alert card (`#sidebar-alert`) according to severity priority.
- Add configurable settings (`showSubagentAlerts`, `subagentStallMin`) with full `en`, `zh-CN`, and `zh-TW` localization following the repository's Settings UI guidelines.
- Keep overhead negligible through throttled summary DB lookups and file-fingerprint snapshot caching.

## Non-Goals

- Adding a separate 4th footer capsule or modifying narrow-footer collapse order.
- Scanning or alerting on historical completed or killed (`killed = 1`) subagents from earlier turns.
- Modifying Antigravity host binaries, Electron app files, or `config.json`.
- Supporting cloud-only parent conversations that have no local `conversation_summaries.db` / `.db` files (gracefully returns `null`).
- Supporting `agy-capsule-ide` (VS Code / IDE extension) in this change.

## Anti-Goals

- **False stall alerts on idle Swarm workers**: A worker waiting in `swarm_wait` (`turnQueue.turnTerminal === true`) must never be flagged as stalled.
- **Breaking minimal-schema unit tests**: Existing test fixtures create `steps` tables with only `(idx, step_type, status, metadata)`. Selecting `error_details` or `step_payload` must be gated by column inspection (`PRAGMA table_info(steps)`).
- **Breaking legacy alert settings migration**: `normalizeSettings({ showRequestErrors: false, showQueueWarnings: false })` must keep migrating `showAlertCapsule` to `false` when `showSubagentAlerts` is not explicitly set.
- **Crashing or blocking the 1s footer tick**: Missing/locked `conversation_summaries.db` or unreadable child `.db` files must degrade silently to `null`.

## Constraints

- **Runtime**: Node.js built-in `node:sqlite` (`DatabaseSync`) only; zero external npm dependencies.
- **Read-only DB access**: Open `conversation_summaries.db` and child `.db` files strictly read-only (`{ readOnly: true }`), never writing to Antigravity databases.
- **i18n**: All user-visible strings (capsule labels, popover headings/details, tooltips, settings labels) must exist in `en`, `zh-CN`, and `zh-TW` in `ui.mjs`.
- **Settings UI spec**: New setting cards in `sidebar_ui.mjs` follow README's Settings UI conventions (`.setting-threshold-card`, `.metric-setting`, `.setting-help-dot` + `.metric-help`, preview strip, registered in `settings.mjs` `DEFAULT_SETTINGS` / `choices` / `numericRanges`).
- **Local install**: Developed on branch `feat/subagent-error-alerts` in `~/agy-capsule`, tested via `node --test "test/*.test.mjs"`, and installed via `sh install.sh` (without modifying `main`).

## Approaches Considered

1. **Approach A (Chosen): Reuse existing 3rd alert capsule (`grpError`) with severity layering**
   - Priority: `Parent request error (red)` > `Subagent error (red)` > `Subagent stalled (yellow)` > `Parent first-token wait (yellow)`.
   - When a parent request error is displayed, any active subagent errors/stalls are appended to the popover diagnostic block so no signal is lost.
   - Tradeoff: Shares the capsule slot with parent alerts, but avoids crowding narrow footers and inherits existing hover/pin popovers, sidebar alert rendering, theming, and collapse rules cleanly.
2. **Approach B (Rejected): Add a dedicated 4th footer capsule for subagents**
   - Always visible side-by-side with parent errors, but increases footer width pressure, complicates narrow-layout collapse logic, and increases merge conflicts with upstream `deck_injector.mjs`.
3. **Approach C (Rejected): Sidebar-only display**
   - Fails the core user need because alerts would remain hidden whenever the sidebar is closed.

## Approved Design

### 1. Step-Level Error Parsing (`errors.mjs`, `conversation_db.mjs`)

- Add `output_limit` classification in `classifyRequestError()` matching output-token-limit errors (e.g., `/exceeded the output token limit|output token limit/i`).
- In `readConversationSnapshot(dbPath, includeTurnMetrics)`:
  - Inspect `steps` columns via `PRAGMA table_info(steps)` to detect optional `error_details` and `step_payload`.
  - Extract step error text:
    - `step_type === 15 && status === 7`: decode UTF-8 field `2` from `error_details` (fallback: field `31` inner UTF-8 string from `step_payload`).
    - `step_type === 17` (`ERROR_MESSAGE`): extract human-readable UTF-8 message from `step_payload` field `24` (nested protobuf text fields).
  - If `gen_metadata` produces `requestError.kind === 'none'`, fall back to the latest step error in the active turn (main conversation) or latest execution (subagent), preferring the fuller `ERROR_MESSAGE` text when present at/after the failed planner step.
  - Apply the same recovery rule as `visibleLocalRequestError`: if a later `step_type === 15` step in the same execution is generating (`status === 8`) or completed with generation (`status === 3 && generatingAtMs > 0`), clear the error back to `kind: 'none'`.
  - Expose `latestStepIdx` (highest step `idx` seen, or `null`) and `latestStepAtMs` (timestamp of the latest step's creation/completion/mtime, independent of `turns.length > 0`) on the snapshot so stall calculations remain accurate even before the first `gen_metadata` row is saved.

### 2. Parent→Child Subagent Monitor (`subagent_alerts.mjs`, `server.mjs`)

- New module `subagent_alerts.mjs` exporting `createSubagentAlertMonitor({ summariesDbPaths, resolveDbPath, readSnapshot, now, ttlMs })`:
  - Locates `conversation_summaries.db` alongside the active `conversations/` directory (`join(dirname(convDir), 'conversation_summaries.db')`).
  - Throttles `conversation_summaries.db` queries per parent conversation (default `ttlMs = 2500` ms) and opens read-only.
  - Queries `SELECT conversation_id, agent_name, status, killed, last_modified_time, step_count FROM conversation_summaries WHERE parent_conversation_id = ?`.
  - Candidate filter: `killed === 0` AND (`status === 'CASCADE_RUN_STATUS_RUNNING'` OR `modifiedAtMs >= parentTurnStartMs` OR when `parentTurnStartMs` is absent, `nowMs - modifiedAtMs <= 30 * 60_000`).
  - Reads each candidate child via `readSnapshot(childDbPath, false)` (backed by `conversationCache` in `server.mjs`).
  - Produces `subagentAlerts`:
    - `errors`: active/recent candidates whose `snapshot.requestError.kind` is a visible failure (`quota_exhausted`, `rate_limited`, `request_timeout`, `network_error`, `auth_error`, `service_unavailable`, `output_limit`, `unknown`). Each item: `{ id, name, kind, diagnostic, stepIdx }`.
    - `running`: candidates NOT in `errors` where `status === 'CASCADE_RUN_STATUS_RUNNING'` AND `snapshot?.turnQueue?.turnTerminal !== true`. Each item: `{ id, name, lastActivityMs, lastStepIdx }`.
  - Returns `null` when both `errors` and `running` are empty, or on any DB read error.
- `server.mjs` attaches `subagentAlerts` only for non-subagent parent conversations when `prefs.showSubagentAlerts !== false` and either deck or sidebar alert consumer is active.

### 3. Alert Presentation & Settings (`settings.mjs`, `usage_lifecycle.mjs`, `ui.mjs`, `deck_injector.mjs`, `sidebar_ui.mjs`)

- **Settings**:
  - `showSubagentAlerts`: boolean, default `true`.
  - `subagentStallMin`: integer `1..120`, default `5` (minutes).
  - Legacy migration in `normalizeSettings()` keeps setting `showAlertCapsule: false` when `showRequestErrors === false && showQueueWarnings === false && raw.showSubagentAlerts !== true`.
  - `hasAlertItemsEnabled(prefs)` checks `showRequestErrors !== false || showQueueWarnings !== false || showSubagentAlerts !== false`.
- **Alert Evaluation in `ui.mjs` (`alertView`)**:
  - Computes stalled subagents dynamically from `data.subagentAlerts.running` against `nowMs` and `prefs.subagentStallMin` (default `5` min), so threshold edits and elapsed minutes update live without re-querying SQLite.
  - Priority order:
    1. Parent request error (red, `mode: 'error'`) — appends any subagent error/stall lines to `diagnostic`.
    2. Subagent error(s) (red, `mode: 'error'`) — pill `子 Agent 异常 ×N` / `Subagent error ×N`; popover lists each failing agent's name, localized error kind, and diagnostic text (plus any stalled agents underneath).
    3. Subagent stall(s) (yellow, `mode: 'queue'`) — pill `子 Agent 卡顿 6m` (or `子 Agent 卡顿×2 6m`); popover lists each stalled agent's name, elapsed minutes, and latest step index.
    4. Parent first-token wait (yellow, `mode: 'queue'`).
- **UI Wiring**:
  - `deck_injector.mjs` passes `subagentAlerts` through the payload into `presentation.renderAlerts(...)`.
  - `sidebar_ui.mjs` adds the `showSubagentAlerts` + `subagentStallMin` threshold setting card under `alert` scope, preserves multi-line `white-space: pre-wrap` in `.sidebar-alert-diag`, includes `d.subagentAlerts` in `statsSig`, and wires `alertBothOff` dimming and alert surface-toggle coupling.

## Left to the Builder

- Exact protobuf parsing helper structure for nested UTF-8 extraction in `step_payload` field `24`.
- Exact cache eviction cap on per-parent throttle entries inside `createSubagentAlertMonitor`.
- Unit test fixtures and assertions covering all edge cases identified in the implementation plan.
