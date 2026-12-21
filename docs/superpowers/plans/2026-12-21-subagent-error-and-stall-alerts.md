# Subagent Error Aggregation, Step Error Parsing, and Stall Alerts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Detect local SQLite step-level errors (such as output-token-limit discards) and aggregate active child subagent/Swarm failures and silent stalls into the parent conversation's alert capsule and sidebar alert card.

**Architecture:** Extend `errors.mjs` and `conversation_db.mjs` to extract schema-safe step-level errors and latest step activity metadata, introduce a focused `subagent_alerts.mjs` module that throttles read-only `conversation_summaries.db` lookups and reuses the snapshot cache for active children, and surface the aggregated state through `ui.mjs`'s existing `alertView()` priority chain (`parent error > subagent error > subagent stall > parent wait`) plus matching settings in `settings.mjs`, `usage_lifecycle.mjs`, `server.mjs`, `deck_injector.mjs`, and `sidebar_ui.mjs`.

**Tech Stack:** Node.js ESM (`v24+`), built-in `node:sqlite` (`DatabaseSync`), built-in `node:test` + `node:assert/strict`, zero external npm dependencies.

**Spec:** [docs/superpowers/specs/2026-12-21-subagent-error-and-stall-alerts-design.md](../specs/2026-12-21-subagent-error-and-stall-alerts-design.md)

## Global Constraints

- Zero external npm dependencies; use Node.js built-in modules (`node:sqlite`, `node:fs`, `node:path`) only.
- Open all Antigravity SQLite databases strictly read-only (`{ readOnly: true }`) and never write to Antigravity DBs or `config.json`.
- Keep minimal-schema SQLite test fixtures (`steps` with only `idx, step_type, status, metadata`) working without error via `PRAGMA table_info(steps)`.
- Populate all user-visible labels, headings, details, and tooltips in all three dictionaries (`en`, `zh-CN`, `zh-TW`) in `ui.mjs`.
- Follow the README Settings UI conventions (`.setting-threshold-card`, `.metric-setting`, `.setting-help-dot`, `.metric-help`, preview strip, `DEFAULT_SETTINGS`/`choices`/`numericRanges`).
- Keep `main` untouched; commit all changes on `feat/subagent-error-alerts` and install locally via `sh install.sh`.

## Review Focus

1. **Minimal `steps` schema in unit tests or older DBs** — when `steps` lacks `error_details` or `step_payload`, `readConversationSnapshot()` must skip step-error extraction gracefully instead of throwing `ERR_SQLITE_ERROR` (pinned in Task 1).
2. **Truncated or malformed protobuf blobs in `error_details` / `step_payload`** — decoding must return empty text and never throw or break snapshot parsing (pinned in Task 1).
3. **Idle Swarm worker sitting in `swarm_wait`** — a worker with `killed = 0` whose latest step completed (`turnQueue.turnTerminal === true`) must never trigger a stall warning even if idle for hours (pinned in Task 2).
4. **Missing, locked, or corrupt `conversation_summaries.db` or child `.db`** — `createSubagentAlertMonitor().read()` must catch read errors and return `null` without disrupting the parent footer tick (pinned in Task 2).
5. **Legacy alert settings migration (`{ showRequestErrors: false, showQueueWarnings: false }`)** — `normalizeSettings()` must still migrate `showAlertCapsule` to `false` when `showSubagentAlerts` is omitted, while honoring `showSubagentAlerts: false` independently at runtime (pinned in Task 3).

---

## File Structure

- Modify: `agy-capsule/sidecars/agy_capsule/errors.mjs` — add `output_limit` error classification rule.
- Modify: `agy-capsule/sidecars/agy_capsule/conversation_db.mjs` — schema-safe step-level error extraction (`error_details` / `step_payload`), recovery clearing, and `latestStepIdx` / `latestStepAtMs` snapshot fields.
- Create: `agy-capsule/sidecars/agy_capsule/subagent_alerts.mjs` — throttled read-only `conversation_summaries.db` parent→child discovery and active child error/running aggregation.
- Modify: `agy-capsule/sidecars/agy_capsule/settings.mjs` — add `showSubagentAlerts` (`true`) and `subagentStallMin` (`5`, range `1..120`) while preserving legacy `showAlertCapsule` migration.
- Modify: `agy-capsule/sidecars/agy_capsule/usage_lifecycle.mjs` — include `showSubagentAlerts` in `hasAlertItemsEnabled()`.
- Modify: `agy-capsule/sidecars/agy_capsule/ui.mjs` — add `output_limit` and subagent alert i18n keys (`en`, `zh-CN`, `zh-TW`) and update `alertView()` priority and formatting.
- Modify: `agy-capsule/sidecars/agy_capsule/server.mjs` — instantiate and invoke `createSubagentAlertMonitor()` for parent conversations when alert consumers are active.
- Modify: `agy-capsule/sidecars/agy_capsule/deck_injector.mjs` — forward `subagentAlerts` in footer payload into `presentation.renderAlerts()`.
- Modify: `agy-capsule/sidecars/agy_capsule/sidebar_ui.mjs` — add `showSubagentAlerts` + `subagentStallMin` threshold card under `alert` scope, wire dimming/toggle cascades, add `white-space: pre-wrap` to `.sidebar-alert-diag`, and include `d.subagentAlerts` in `statsSig`.
- Modify: `test/request-alerts.test.mjs` — add tests for `output_limit`, step-level error extraction, recovery clearing, and `alertView()` subagent priority/stalls.
- Create: `test/subagent-alerts.test.mjs` — unit and integration tests for `subagent_alerts.mjs` and `server.mjs` parent→child aggregation.
- Modify: `test/display-settings.test.mjs` and `test/surface-toggles.test.mjs` — verify new setting defaults, validation bounds, sidebar markup, and alert consumer/migration behavior.

---

### Task 1: Step-Level Error Classification & Local SQLite Parsing

**Files:**
- Modify: `agy-capsule/sidecars/agy_capsule/errors.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/conversation_db.mjs`
- Test: `test/request-alerts.test.mjs`

**Interfaces:**
- Consumes: `parsePbMap(buf)` in `conversation_db.mjs`, `classifyRequestError(value)` in `errors.mjs`.
- Produces:
  - `classifyRequestError(value)` returning `{ kind: 'output_limit', diagnostic, retryAfterSec: null }` when matching output-token-limit discards.
  - `extractStepErrorText(step)` exported from `conversation_db.mjs` returning `string` (empty string if none or malformed).
  - `readConversationSnapshot(dbPath, includeTurnMetrics)` returning additional fields:
    - `latestStepIdx: number | null`
    - `latestStepAtMs: number` (epoch ms of the latest step's creation/completion/db mtime, never zeroed just because `turns.length === 0`)
    - `lastUserStepAtMs: number | null` (epoch ms of the active turn's `userStepIndex` step, or `null` if none)
    - `requestError`: falls back to unrecovered step-level error (`step_type === 15 && status === 7` or `step_type === 17`) when `gen_metadata` has `kind === 'none'`.

- [ ] **Step 1: Write failing tests in `test/request-alerts.test.mjs`**

Add tests asserting:
1. `classifyRequestError('response exceeded the output token limit').kind === 'output_limit'` and `classifyRequestError('A response attempt was discarded because its combined reasoning and output exceeded the output token limit\nRetries remaining: 3').kind === 'output_limit'`.
2. A SQLite fixture with full `steps` columns (`error_details`, `step_payload`) containing step `18` (`step_type = 15, status = 7`, `error_details = field(2, 'response exceeded the output token limit')`) and step `19` (`step_type = 17, status = 3`, `step_payload = field(24, field(3, field(2, 'A response attempt was discarded because its combined reasoning and output exceeded the output token limit\nRetries remaining: 3')))`) with an empty-retry `gen_metadata` row yields `snapshot.requestError.kind === 'output_limit'`, `snapshot.requestError.diagnostic` containing `Retries remaining: 3`, `snapshot.latestStepIdx === 19`, and `snapshot.latestStepAtMs > 0`.
3. Adding a subsequent step `20` (`step_type = 15, status = 3` with `generatingAtMs > 0` in the same execution) clears `snapshot.requestError.kind` back to `'none'`.
4. Corrupted/truncated `error_details` and `step_payload` buffers (`Buffer.from([0xff, 0xff])`) do not throw and yield `requestError.kind === 'none'`.
5. Minimal-schema fixture (existing `waitFixture`, lacking `error_details` and `step_payload`) still passes cleanly and populates `latestStepIdx` and `latestStepAtMs`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd ~/agy-capsule && node --test test/request-alerts.test.mjs`
Expected: FAIL (`unknown !== output_limit` and `none !== output_limit`).

- [ ] **Step 3: Implement `output_limit` in `errors.mjs` and step-error parsing in `conversation_db.mjs`**

1. In `agy-capsule/sidecars/agy_capsule/errors.mjs`:
   Add a check before `context_overflow` matching `/exceeded(?:\s+the)?\s+output\s+token\s+limit|output\s+token\s+limit\s+exceeded/i` returning `result('output_limit')`.
2. In `agy-capsule/sidecars/agy_capsule/conversation_db.mjs`:
   - Export `extractStepErrorText({ step_type, status, error_details, step_payload })`:
     - If `step_type === 17` and `step_payload` is non-empty: decode `parsePbMap(buf).get(24)?.[0]` → nested `parsePbMap(...).get(3)?.[0]` → field `2` UTF-8 string (fallback to field `1` or `2` directly under field `24` if string).
     - If `step_type === 15 && status === 7`: decode `error_details` field `2` UTF-8 string; fallback to `step_payload` field `31` → field `2` UTF-8 string.
     - Guard decoding in `try { ... } catch { return ''; }`.
   - In `readConversationSnapshot()`:
     - Query `PRAGMA table_info(steps)` once to detect `hasErrorDetails` and `hasStepPayload`, conditionally selecting those columns in the `turnSteps` query.
     - Attach `stepErrorText: extractStepErrorText(step)` to each mapped `turnSteps` entry.
     - Query `SELECT idx, metadata FROM steps ORDER BY idx DESC LIMIT 1` to compute `latestStepIdx` (integer or `null`) and `latestStepAtMs` (preserve raw step epoch/mtime before `turns.length === 0` zeroes `lastStepEpochMs`).
     - Add `visibleLocalStepError(steps)`: find the latest step with non-empty `stepErrorText` (preferring `step_type === 17` when it appears right after a failed `step_type === 15` step). Classify via `classifyRequestError(text)`. If `kind === 'none'`, return it. Check if any later `step_type === 15` step (`idx > errStep.idx`) in the same execution has `status === 8 || (status === 3 && generatingAtMs > 0)` (and `!failedAt || createdAtMs >= failedAt`); if resumed, return `classifyRequestError()`, else return the classified error.
     - For both `subagent` and main branches: if `requestError.kind === 'none'`, fall back to `visibleLocalStepError(steps)` (subagent: include matching-execution `step_type === 17` or an `ERROR_MESSAGE` immediately following the execution's failed step).
     - Include `latestStepIdx`, `latestStepAtMs`, and `lastUserStepAtMs` (the `createdAtMs` of `userStepIndex` in `turnSteps`, or `null`) in the returned snapshot object.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd ~/agy-capsule && node --test test/request-alerts.test.mjs test/subagent-capsules.test.mjs`
Expected: PASS (0 failures).

- [ ] **Step 5: Commit**

```bash
cd ~/agy-capsule && git add -- agy-capsule/sidecars/agy_capsule/errors.mjs agy-capsule/sidecars/agy_capsule/conversation_db.mjs test/request-alerts.test.mjs
git commit -m "feat(alerts): parse local step error_details and ERROR_MESSAGE steps"
```

---

### Task 2: Parent→Child Subagent Alert Monitor (`subagent_alerts.mjs`)

**Files:**
- Create: `agy-capsule/sidecars/agy_capsule/subagent_alerts.mjs`
- Create: `test/subagent-alerts.test.mjs`

**Interfaces:**
- Consumes: `readConversationSnapshot(dbPath, includeTurnMetrics)` (injected via `readSnapshot`), `VISIBLE_ERROR_KINDS` set (or shared export from `errors.mjs`).
- Produces:
  - `export const VISIBLE_ERROR_KINDS` in `errors.mjs` (Set of visible failure kinds: `quota_exhausted`, `rate_limited`, `request_timeout`, `network_error`, `auth_error`, `service_unavailable`, `output_limit`, `unknown`).
  - `export function createSubagentAlertMonitor({ summariesDbPaths, resolveDbPath, readSnapshot, now = Date.now, ttlMs = 2500, recentWindowMs = 30 * 60_000 })` in `subagent_alerts.mjs`, returning `{ read(parentId, { parentTurnStartMs = null } = {}), clear() }`.
  - Return shape of `read()`: `null` (when no errors and no actively running children, or on missing/unreadable DB) or:
    ```js
    {
      errors: [{ id, name, kind, diagnostic, stepIdx }],
      running: [{ id, name, lastActivityMs, lastStepIdx }],
    }
    ```

- [ ] **Step 1: Write failing tests in `test/subagent-alerts.test.mjs`**

Create a temporary directory containing a real SQLite `conversation_summaries.db` (matching Antigravity's `conversation_summaries` schema: `conversation_id, agent_name, status, killed, last_modified_time, step_count, parent_conversation_id`) and mock child snapshots, asserting:
1. Active child (`killed = 0`, `status = 'CASCADE_RUN_STATUS_RUNNING'`) with `requestError.kind === 'output_limit'` appears in `result.errors` with `{ id, name, kind: 'output_limit', diagnostic, stepIdx }` and NOT in `result.running`.
2. Active child (`killed = 0`, `status = 'CASCADE_RUN_STATUS_RUNNING'`) with `requestError.kind === 'none'` and `turnQueue.turnTerminal === false` appears in `result.running` with `{ id, name, lastActivityMs, lastStepIdx }`.
3. Completed / `swarm_wait` child (`killed = 0`, `turnQueue.turnTerminal === true`, `requestError.kind === 'none'`) is excluded from both `errors` and `running` (even if `status` in summaries DB still lags as `'CASCADE_RUN_STATUS_RUNNING'`).
4. Killed historical child (`killed = 1`, even with an old error) is excluded from both `errors` and `running`.
5. Unkilled old errored child from a previous turn (`modifiedAtMs < parentTurnStartMs` and `status !== 'CASCADE_RUN_STATUS_RUNNING'`) is excluded; an unkilled errored child from the current turn (`modifiedAtMs >= parentTurnStartMs`) IS included in `errors`.
6. Repeated `read(parentId)` within `ttlMs` reuses the cached summary query result (verified by call counter on `readSnapshot` / mock clock), and refreshes after `now` advances past `ttlMs`.
7. Missing, empty, or corrupt `conversation_summaries.db` or failing `readSnapshot` returns `null` without throwing.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd ~/agy-capsule && node --test test/subagent-alerts.test.mjs`
Expected: FAIL (`Cannot find module .../subagent_alerts.mjs`).

- [ ] **Step 3: Export `VISIBLE_ERROR_KINDS` in `errors.mjs` and implement `createSubagentAlertMonitor` in `subagent_alerts.mjs`**

1. Export `VISIBLE_ERROR_KINDS = Object.freeze(['quota_exhausted', 'rate_limited', 'request_timeout', 'network_error', 'auth_error', 'service_unavailable', 'output_limit', 'unknown'])` from `errors.mjs`.
2. Implement `agy-capsule/sidecars/agy_capsule/subagent_alerts.mjs`:
   - Parse `last_modified_time` safely (`Date.parse`, handling SQLite timestamps with spaces or fractional seconds).
   - Open the first existing `summariesDbPaths` file with `new DatabaseSync(path, { readOnly: true })` inside `try / finally { db.close(); }` (silently catching open/query errors).
   - Query `SELECT conversation_id, agent_name, status, killed, last_modified_time, step_count FROM conversation_summaries WHERE parent_conversation_id = ? AND killed = 0 ORDER BY last_modified_time DESC LIMIT 32`.
   - Filter by active (`status === 'CASCADE_RUN_STATUS_RUNNING'`) OR `modifiedAtMs >= parentTurnStartMs` (or `nowMs - modifiedAtMs <= recentWindowMs` when `parentTurnStartMs` is null/0).
   - Resolve each child DB path via `resolveDbPath(row.conversation_id)` and call `readSnapshot(childPath, false)`.
   - Fall back `name = (row.agent_name || '').trim() || row.conversation_id.slice(0, 8)`.
   - Classify into `errors` (when `VISIBLE_ERROR_KINDS.includes(snap.requestError?.kind)`) or `running` (when `row.status === 'CASCADE_RUN_STATUS_RUNNING' && snap.turnQueue?.turnTerminal !== true`, using `lastActivityMs = snap.latestStepAtMs || modifiedAtMs`, `lastStepIdx = snap.latestStepIdx ?? (row.step_count || null)`).
   - Cache per-parent result with `{ at, parentTurnStartMs, value }` for `ttlMs` (evicting entries when map size exceeds 32). Return `null` when `errors.length === 0 && running.length === 0`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd ~/agy-capsule && node --test test/subagent-alerts.test.mjs`
Expected: PASS (0 failures).

- [ ] **Step 5: Commit**

```bash
cd ~/agy-capsule && git add -- agy-capsule/sidecars/agy_capsule/errors.mjs agy-capsule/sidecars/agy_capsule/subagent_alerts.mjs test/subagent-alerts.test.mjs
git commit -m "feat(alerts): add throttled subagent error and stall monitor"
```

---

### Task 3: Settings, Lifecycle Predicates, and Alert Presentation (`settings.mjs`, `usage_lifecycle.mjs`, `ui.mjs`)

**Files:**
- Modify: `agy-capsule/sidecars/agy_capsule/settings.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/usage_lifecycle.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/ui.mjs`
- Test: `test/request-alerts.test.mjs`, `test/surface-toggles.test.mjs`, `test/display-settings.test.mjs`

**Interfaces:**
- Consumes: `VISIBLE_ERROR_KINDS` (or explicit list including `'output_limit'`), `data.subagentAlerts = { errors, running } | null`.
- Produces:
  - `DEFAULT_SETTINGS.showSubagentAlerts = true`, `DEFAULT_SETTINGS.subagentStallMin = 5` (validated in `[1, 120]`).
  - `hasAlertItemsEnabled(prefs)` returning `true` when any of `showRequestErrors`, `showQueueWarnings`, or `showSubagentAlerts` is not `false`.
  - `alertView(data, prefs, t, nowMs, running)` in `ui.mjs` implementing priority:
    1. Parent error (`mode: 'error'`) — appends subagent error/stall lines to `diagnostic` when `showSubagentAlerts !== false`.
    2. Subagent error(s) (`mode: 'error'`) — label `t.subagentErrorShort` + ` ×N`, heading `t.subagentErrorHeading.replace('{count}', N)`, detail `t.subagentErrorDetail`, diagnostic listing each failing subagent (`• <name> · <kindLabel>\n  <diagnostic>`) plus any stalled subagents.
    3. Subagent stall(s) (`mode: 'queue'`) — filters `running` where `(nowMs - item.lastActivityMs) / 60_000 >= stallMin` (default `5`, clamped/validated `1..120`), label `${t.subagentStallShort}${mult} ${maxMin}m`, heading `t.subagentStallHeading`, detail `t.subagentStallDetail`, diagnostic listing each stalled subagent (`• <name> · ...`).
    4. Parent first-token wait (`mode: 'queue'`).

- [ ] **Step 1: Write failing tests in `test/request-alerts.test.mjs`, `test/surface-toggles.test.mjs`, and `test/display-settings.test.mjs`**

1. In `test/display-settings.test.mjs`: assert `DEFAULT_SETTINGS.showSubagentAlerts === true`, `DEFAULT_SETTINGS.subagentStallMin === 5`, valid updates (`subagentStallMin: 10`, `showSubagentAlerts: false`), and out-of-range rejection (`0`, `121`).
2. In `test/surface-toggles.test.mjs`: assert legacy `normalizeSettings({ showRequestErrors: false, showQueueWarnings: false }).showAlertCapsule === false` still holds; assert `normalizeSettings({ showRequestErrors: false, showQueueWarnings: false, showSubagentAlerts: true }).showAlertCapsule === true`; assert `hasDeckAlertConsumer({ ...allOff, showAlertCapsule: true, showRequestErrors: false, showQueueWarnings: false, showSubagentAlerts: true }) === true` and `false` when `showSubagentAlerts: false`.
3. In `test/request-alerts.test.mjs`: assert:
   - `output_limit` renders localized red alert in `en`, `zh-CN`, and `zh-TW`.
   - Subagent error renders red alert (`mode: 'error'`), lists subagent name + localized error kind + diagnostic, and takes priority over parent first-token wait.
   - Parent error takes priority over subagent error AND appends subagent error summary into `diagnostic`.
   - Subagent stall triggers yellow alert (`mode: 'queue'`) only once `nowMs - lastActivityMs >= subagentStallMin * 60_000`, takes priority over parent first-token wait, shows elapsed minutes (`6m`) and step index, and is suppressed when `showSubagentAlerts === false`.
   - Out-of-range `prefs.subagentStallMin` (e.g., `0` or `'bad'`) safely falls back to `5`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd ~/agy-capsule && node --test test/request-alerts.test.mjs test/surface-toggles.test.mjs test/display-settings.test.mjs`
Expected: FAIL on new assertions.

- [ ] **Step 3: Implement changes in `settings.mjs`, `usage_lifecycle.mjs`, and `ui.mjs`**

1. `settings.mjs`:
   - Add `showSubagentAlerts: true, subagentStallMin: 5` to `DEFAULT_SETTINGS`.
   - Add `showSubagentAlerts: [true, false]` to `choices` and `subagentStallMin: [1, 120]` to `numericRanges`.
   - Update legacy migration at line 189: `if (typeof raw?.showAlertCapsule !== 'boolean' && raw?.showRequestErrors === false && raw?.showQueueWarnings === false && raw?.showSubagentAlerts !== true) migratedSurfaces.showAlertCapsule = false;`.
2. `usage_lifecycle.mjs`:
   - Update `hasAlertItemsEnabled(prefs)` to `prefs.showRequestErrors !== false || prefs.showQueueWarnings !== false || prefs.showSubagentAlerts !== false`.
3. `ui.mjs`:
   - Add `error_output_limit`, `detail_output_limit`, and subagent alert strings (`showSubagentAlerts`, `showSubagentAlertsTip`, `subagentStallMin`, `subagentErrorShort`, `subagentErrorHeading`, `subagentErrorDetail`, `subagentStallShort`, `subagentStallHeading`, `subagentStallDetail`, `subagentStallRow`, `subagentStallRowNoStep`, `subagentDiagnosticPrefix`) to `en`, `zh-CN`, and `zh-TW`.
   - Include `'output_limit'` in visible parent error kinds in `alertView()`.
   - Implement subagent error/stall evaluation and the 4-level priority chain in `alertView()`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd ~/agy-capsule && node --test test/request-alerts.test.mjs test/surface-toggles.test.mjs test/display-settings.test.mjs test/shared-ui-calculations.test.mjs`
Expected: PASS (0 failures).

- [ ] **Step 5: Commit**

```bash
cd ~/agy-capsule && git add -- agy-capsule/sidecars/agy_capsule/settings.mjs agy-capsule/sidecars/agy_capsule/usage_lifecycle.mjs agy-capsule/sidecars/agy_capsule/ui.mjs test/request-alerts.test.mjs test/surface-toggles.test.mjs test/display-settings.test.mjs
git commit -m "feat(alerts): add subagent alert settings, i18n, and priority alertView"
```

---

### Task 4: Server, Footer Injector, and Sidebar UI Integration

**Files:**
- Modify: `agy-capsule/sidecars/agy_capsule/server.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/deck_injector.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/sidebar_ui.mjs`
- Test: `test/subagent-alerts.test.mjs`, `test/display-settings.test.mjs`

**Interfaces:**
- Consumes: `createSubagentAlertMonitor` from `subagent_alerts.mjs`, `alertView` from `ui.mjs`, `DEFAULT_SETTINGS.showSubagentAlerts` / `subagentStallMin` from `settings.mjs`.
- Produces:
  - `readSelectedConversation()` payload includes `subagentAlerts` (`{ errors, running } | null`) for parent conversations (and `null` for subagent conversations or when `showSubagentAlerts === false`).
  - `deck_injector.mjs` passes `subagentAlerts: d.subagentAlerts || null` in footer snapshot and into `presentation.renderAlerts(...)`.
  - `sidebar_ui.mjs` renders `data-setting-card="showSubagentAlerts"` with `name="subagentStallMin"` (`min="1" max="120"`), live preview `[data-subagent-pv]`, tooltip (`#help-subagent-alerts`), `white-space: pre-wrap` on `.sidebar-alert-diag`, `d.subagentAlerts` in `statsSig`, and alert section toggle/dimming sync.

- [ ] **Step 1: Write failing integration tests in `test/subagent-alerts.test.mjs` and `test/display-settings.test.mjs`**

1. In `test/display-settings.test.mjs`: assert `UI_HTML` contains `data-setting-card="showSubagentAlerts"` inside the `alert` section with `name="subagentStallMin"` (`min="1"`, `max="120"`), `aria-describedby="help-subagent-alerts"`, `.sidebar-alert-diag` having `white-space: pre-wrap`, and `alertBothOff` dimming including `'showSubagentAlerts'`.
2. In `test/subagent-alerts.test.mjs`: end-to-end test using a temp `ANTIGRAVITY_EXECUTABLE_DATA_DIR` containing `conversation_summaries.db`, `conversations/parent.db`, and `conversations/child.db` (with step 18 `error_details` + step 19 `ERROR_MESSAGE` output-token-limit error); import `server.mjs?subagent-e2e` and call `inspectConversation('parent', true)` verifying `res.subagentAlerts.errors[0]` has `kind === 'output_limit'` and `name === 'industry-zero-glue-scout'`, and verifying `inspectConversation('child', true, true)` returns `subagentAlerts: null` (no recursive self-aggregation on child tabs).

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd ~/agy-capsule && node --test test/subagent-alerts.test.mjs test/display-settings.test.mjs`
Expected: FAIL (`subagentAlerts` missing from response and `showSubagentAlerts` card missing from `UI_HTML`).

- [ ] **Step 3: Wire `server.mjs`, `deck_injector.mjs`, and `sidebar_ui.mjs`**

1. `server.mjs`:
   - Derive `summariesDbPaths = conversationDirs.map(dir => join(dirname(dir), 'conversation_summaries.db'))`.
   - Instantiate `subagentMonitor = createSubagentAlertMonitor({ summariesDbPaths, resolveDbPath: id => resolveConversationDb(id, false), readSnapshot: (path, includeTurnMetrics) => conversationCache.read(path, includeTurnMetrics) })`.
   - Include `subagentAlerts: null` in `makeEmptyContextResult()`.
   - In `readSelectedConversation()`, when `!subagentOnly && !side && !snapshot.subagent && prefs.showSubagentAlerts !== false` and alert consumer is enabled for the surface, compute `parentTurnStartMs = snapshot.lastUserStepAtMs || snapshot.turnMetrics?.startedAtMs || null` and attach `subagentAlerts: subagentMonitor.read(basename(dbPath, '.db'), { parentTurnStartMs })`; otherwise attach `subagentAlerts: null`.
2. `deck_injector.mjs`:
   - In payload shaper (~line 2733), add `subagentAlerts: d.subagentAlerts || null`.
   - In `render()` (~line 1934), pass `subagentAlerts: d.subagentAlerts` into `presentation.renderAlerts(root, { ...d.contextData, requestError: d.requestError, turnQueue: d.turnQueue, subagentAlerts: d.subagentAlerts }, ...)`.
3. `sidebar_ui.mjs`:
   - Add `white-space: pre-wrap;` to `.sidebar-alert-diag`.
   - Add `PV_CARD_PREVIEW.showSubagentAlerts` and matching `.pv-subagent-strip` / `.pv-pill-subagent` CSS rule.
   - Add `.setting-card.setting-threshold-card.metric-setting` (`data-setting-card="showSubagentAlerts"`) directly below `showQueueWarnings`, with `#setting-subagent-alerts`, `#help-subagent-alerts` (`showSubagentAlertsTip`), `#setting-subagent-stall-min` (`name="subagentStallMin"`, `min="1" max="120"`, unit `m`), and `[data-subagent-pv]`.
   - Update `syncSettingsUi` (`pvSubagent.textContent = (prefs.subagentStallMin ?? 5) + 'm'`), `alertBothOff` dimming (`['showRequestErrors', 'showQueueWarnings', 'showSubagentAlerts']`), `scope === 'alert'` re-enable handler, and alert checkbox cascade handler.
   - Add `d.subagentAlerts` to `renderData`'s `sig` array.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd ~/agy-capsule && node --test test/subagent-alerts.test.mjs test/display-settings.test.mjs test/request-alerts.test.mjs test/surface-toggles.test.mjs test/deck-transport.test.mjs`
Expected: PASS (0 failures).

- [ ] **Step 5: Commit**

```bash
cd ~/agy-capsule && git add -- agy-capsule/sidecars/agy_capsule/server.mjs agy-capsule/sidecars/agy_capsule/deck_injector.mjs agy-capsule/sidecars/agy_capsule/sidebar_ui.mjs test/subagent-alerts.test.mjs test/display-settings.test.mjs
git commit -m "feat(alerts): wire subagent alert aggregation into server, footer, and sidebar UI"
```

---

### Task 5: Full Regression Check, Code Review & Local Installation

**Files:**
- Install target: `~/.gemini/config/plugins/agy-capsule` (via `sh install.sh`)

- [ ] **Step 1: Run full test suite**

Run: `cd ~/agy-capsule && node --test "test/*.test.mjs"`
Expected: All existing passing tests (308+) plus all newly added tests pass; confirm no regressions introduced (only pre-existing `test/panel-api.test.mjs:94` environment failure if still present, verified unchanged from `main`).

- [ ] **Step 2: Smoke-test against real local conversation DBs (read-only)**

Run a read-only Node one-liner importing the modified `conversation_db.mjs` and `subagent_alerts.mjs` against `~/.gemini/antigravity/conversations/6161d9cd-ddc7-4185-a31d-fb27e5a40e7c.db` and `c0c5a019-2873-4986-bb24-f408c91c93f4.db`, confirming zero errors, zero false positives on completed/killed children, and clean `latestStepIdx` / `latestStepAtMs`.

- [ ] **Step 3: Install updated plugin locally via `sh install.sh`**

Run: `cd ~/agy-capsule && sh install.sh`
Expected: Output contains `已安装/更新 agy-capsule 到 /Users/panda/.gemini/config/plugins/agy-capsule`.

- [ ] **Step 4: Verify live reload & sidecar health**

Check `tail -n 30 ~/.gemini/antigravity/sidecar_data/agy-capsule/agy_capsule/logs/sidecar.log` and `GetAllPlugins` to confirm `agy-capsule` reloaded cleanly with zero uncaught errors. Remind the user to turn off auto-update in sidebar settings if they want to keep their custom branch installed without being overwritten by upstream updates.
