# Fork Self-Update Pipeline, Script Notices, and Update Bubble Branding Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Point `agy-capsule`'s built-in updater, install/update scripts, and install docs to the user's fork (`pandaP50Pro/agy-capsule`), surface clear "custom fork + upstream base version" provenance in scripts, sidebar, and composer footer update bubble, add tag-driven GitHub Release automation, and cut initial release `v1.11.301`.

**Architecture:** Introduce a single-source metadata module `fork_meta.mjs` (`FORK_REPO`, `UPSTREAM_REPO`, `UPSTREAM_VERSION`) consumed by `version_check.mjs`, `server.mjs`, `sidebar_ui.mjs`, `version_ui.mjs`, `deck_injector.mjs`, and install/release scripts. Switch `REPO` to `FORK_REPO` and restore `notifyUpdates: true` so one-click updates safely upgrade from `pandaP50Pro/agy-capsule` Releases without ever overwriting fork customizations.

**Tech Stack:** Node.js ESM (`v24+`), built-in `node:test`, POSIX `sh`, PowerShell 5.1+ (UTF-8 BOM), GitHub Actions (`gh release create`).

**Spec:** [docs/superpowers/specs/2026-12-22-fork-release-and-update-bubble-design.md](../specs/2026-12-22-fork-release-and-update-bubble-design.md)

## Global Constraints

- Zero external npm dependencies; Node.js built-ins + POSIX `sh` / PowerShell only.
- Keep `scripts/manage-plugin.ps1` encoded as UTF-8 with BOM (`EF BB BF`) for Windows PowerShell 5.1 compatibility.
- Keep original MIT `LICENSE` and `agy-capsule/THIRD-PARTY-NOTICES.md` intact.
- Populate all user-visible labels/notices in `en`, `zh-CN`, and `zh-TW` in `ui.mjs`.
- Fork version must be valid non-prerelease SemVer (`1.11.301`) matching tag `v1.11.301`.
- Never mutate `~/.gemini/config/agy-capsule/settings.json` inside install/update scripts.

## Review Focus

1. **Minimal DOM mocks in `createVersionPanel()` unit tests** — if `fork-badge` or `fork-warning` nodes are absent or lack `dataset`, `createVersionPanel()` must never throw (pinned in Task 2).
2. **Footer `grpUpdate` runtime bundle compilation and isolation** — `deck_injector.mjs` serializes `pageMount` into the renderer; `fork-notice` formatting must not reference unbundled Node imports (pinned in Task 2).
3. **POSIX portability in `scripts/manage-plugin.sh` & `scripts/release-fork.sh`** — avoid GNU-only `sed -i` or `jq` dependencies so macOS BSD `sed` and minimal Linux shells work cleanly (pinned in Task 3).
4. **Windows `scripts/manage-plugin.ps1` UTF-8 BOM preservation** — verify leading BOM bytes `0xEF 0xBB 0xBF` remain intact after edits (pinned in Task 3).
5. **Tag/manifest version parity in release workflow** — `.github/workflows/release.yml` and `scripts/release-fork.sh` must fail fast if tag version does not match `agy-capsule/plugin.json` or contains prerelease suffix (pinned in Task 3).

---

### Task 1: Fork Metadata Module & Updater Source Switch

**Files:**
- Create: `agy-capsule/sidecars/agy_capsule/fork_meta.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/version_check.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/settings.mjs`
- Test: `test/version-check.test.mjs`, `test/one-click-update.test.mjs`

**Interfaces:**
- Produces:
  - `FORK_REPO`, `UPSTREAM_REPO`, `UPSTREAM_VERSION`, `FORK_META` from `fork_meta.mjs`.
  - `REPO === FORK_REPO` (`'pandaP50Pro/agy-capsule'`) in `version_check.mjs`.
  - `DEFAULT_SETTINGS.notifyUpdates === true` in `settings.mjs`.

- [ ] **Step 1: Update/add failing tests in `test/version-check.test.mjs` and `test/one-click-update.test.mjs`**
  - Assert `REPO === 'pandaP50Pro/agy-capsule'`, `FORK_META.upstreamRepo === 'Lumidarin/agy-capsule'`, `FORK_META.upstreamVersion === '1.11.3'`.
  - Assert `createVersionChecker` requests `https://api.github.com/repos/pandaP50Pro/agy-capsule/releases/latest` and `https://github.com/pandaP50Pro/agy-capsule/releases/tag/...`.
  - Assert `DEFAULT_SETTINGS.notifyUpdates === true` (and `test/version-check.test.mjs` settings test expects `notifyUpdates: true`).
  - Update `test/one-click-update.test.mjs` `archiveUrl`/`downloadUrl` to use `REPO` from `version_check.mjs`.
- [ ] **Step 2: Run tests to verify they fail**
  - Run: `cd ~/agy-capsule && node --test test/version-check.test.mjs test/one-click-update.test.mjs`
  - Expected: FAIL (`Cannot find module .../fork_meta.mjs`).
- [ ] **Step 3: Implement `fork_meta.mjs`, update `version_check.mjs` and `settings.mjs`**
- [ ] **Step 4: Run tests to verify they pass**
  - Run: `cd ~/agy-capsule && node --test test/version-check.test.mjs test/one-click-update.test.mjs`
  - Expected: PASS (0 failures).
- [ ] **Step 5: Commit**

---

### Task 2: Sidebar & Composer Footer Update Bubble Fork Provenance UI

**Files:**
- Modify: `agy-capsule/sidecars/agy_capsule/ui.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/server.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/sidebar_ui.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/version_ui.mjs`
- Modify: `agy-capsule/sidecars/agy_capsule/deck_injector.mjs`
- Test: `test/version-check.test.mjs`

**Interfaces:**
- Consumes: `FORK_META` from `fork_meta.mjs`.
- Produces:
  - `ui.mjs` localized keys (`en`, `zh-CN`, `zh-TW`): `versionForkBadge`, `versionForkNotice` (replacing `versionForkWarning`).
  - `readUpdateState()` in `server.mjs` includes `forkMeta: FORK_META`.
  - `createSidebarHtml({ ..., forkMeta })` renders `#version-fork-badge` and `#version-fork-warning` with `data-fork-repo`, `data-upstream-repo`, `data-upstream-version`.
  - `createVersionPanel()` renders fork badge (`Fork · 原版 v1.11.3`) and fork notice with formatted `{fork}`, `{upstreamRepo}`, `{upstream}` across all 3 locales, safely tolerating missing optional nodes.
  - `deck_injector.mjs` `.dk-update-pop` renders `[data-upd="fork-notice"]` inside the composer footer update bubble using `u.forkMeta` and `labels.versionForkNotice` (pure browser-safe code).

- [ ] **Step 1: Add failing tests in `test/version-check.test.mjs`**
  - Verify `UI_HTML` contains `id="version-fork-badge"` with `data-upstream-version="1.11.3"` and `id="version-fork-warning"`.
  - Verify `createVersionPanel` formats `versionForkBadge` and `versionForkNotice` in `en`, `zh-CN`, `zh-TW` including `pandaP50Pro/agy-capsule`, `Lumidarin/agy-capsule`, and `v1.11.3`, and handles missing optional nodes gracefully.
  - Verify `buildRuntimeBundle(1)` compiles cleanly and contains `data-upd="fork-notice"` and `versionForkNotice`.
  - Verify `readUpdateState()` output includes `forkMeta`.
- [ ] **Step 2: Run tests to verify they fail**
  - Run: `cd ~/agy-capsule && node --test test/version-check.test.mjs`
  - Expected: FAIL on new assertions.
- [ ] **Step 3: Implement updates in `ui.mjs`, `server.mjs`, `sidebar_ui.mjs`, `version_ui.mjs`, `deck_injector.mjs`**
- [ ] **Step 4: Run tests to verify they pass**
  - Run: `cd ~/agy-capsule && node --test test/version-check.test.mjs test/display-settings.test.mjs test/surface-toggles.test.mjs test/deck-transport.test.mjs`
  - Expected: PASS (0 failures).
- [ ] **Step 5: Commit**

---

### Task 3: Install/Update Scripts, Docs, README, and Release Automation

**Files:**
- Modify: `install.sh`
- Modify: `scripts/manage-plugin.sh`
- Modify: `scripts/manage-plugin.ps1`
- Modify: `docs/macos-install.md`, `docs/windows-install.md`, `docs/linux-install.md`
- Modify: `README.md`
- Create: `.github/workflows/release.yml`
- Create: `scripts/release-fork.sh`
- Modify: `test/install.test.mjs`

**Interfaces:**
- Consumes: `agy-capsule/plugin.json` (`version`) and `agy-capsule/sidecars/agy_capsule/fork_meta.mjs` (`FORK_REPO`, `UPSTREAM_REPO`, `UPSTREAM_VERSION`).
- Produces:
  - `scripts/manage-plugin.sh` & `scripts/manage-plugin.ps1` print bilingual fork provenance notice including both fork version and upstream base version on install/update.
  - `install.sh` and `docs/{macos,windows,linux}-install.md` point to `pandaP50Pro/agy-capsule` and clearly state fork provenance.
  - `.github/workflows/release.yml` automatically creates a GitHub Release on `v*` tag push after verifying tag matches `plugin.json`.
  - `scripts/release-fork.sh` automates version bump, test run, commit, tag, and push.

- [ ] **Step 1: Add failing POSIX installer + BOM + release-script tests in `test/install.test.mjs`**
  - Run `sh scripts/manage-plugin.sh install` into a temp `AGY_CAPSULE_PLUGINS_DIR` and assert stdout contains both English and Chinese fork notices naming `pandaP50Pro/agy-capsule`, `Lumidarin/agy-capsule`, and upstream base version (`v1.11.3`), and does not touch existing `settings.json`.
  - Assert `scripts/manage-plugin.ps1` starts with UTF-8 BOM (`0xEF 0xBB 0xBF`) and contains fork provenance notice logic.
  - Assert `install.sh` and `docs/{macos,windows,linux}-install.md` reference `pandaP50Pro/agy-capsule` for clone/install links.
  - Assert `sh -n scripts/release-fork.sh` exits 0 and `.github/workflows/release.yml` exists with `contents: write`.
- [ ] **Step 2: Run test to verify it fails**
  - Run: `cd ~/agy-capsule && node --test test/install.test.mjs`
  - Expected: FAIL on new assertions.
- [ ] **Step 3: Implement script, doc, README, workflow, and release helper updates**
- [ ] **Step 4: Run tests to verify they pass**
  - Run: `cd ~/agy-capsule && node --test test/install.test.mjs`
  - Expected: PASS (0 failures).
- [ ] **Step 5: Commit**

---

### Task 4: Whole-Branch Review, Full Tests, Cut & Verify Release `v1.11.301`

- [ ] **Step 1: Run full test suite (`node --test "test/*.test.mjs"`) and dispatch fresh Code Reviewer**
  - Fix any Critical/Important findings via TDD in one pass.
- [ ] **Step 2: Cut and publish initial fork release `v1.11.301` (based on upstream `v1.11.3`)**
  - Update `agy-capsule/plugin.json` version to `1.11.301`, commit, create annotated tag `v1.11.301` with bilingual release summary (`### 中文` / `### English`), and push `feat/subagent-error-alerts:main` + tag `v1.11.301` to `origin`.
- [ ] **Step 3: Reinstall locally via `sh install.sh` and verify sidecar hot reload**
  - Verify `sh install.sh` prints the new bilingual fork provenance notice (`v1.11.301`, based on upstream `v1.11.3`).
  - Verify `~/.gemini/antigravity/sidecar_data/agy-capsule/agy_capsule/logs/sidecar.log` reloads cleanly.
- [ ] **Step 4: Verify GitHub Release `v1.11.301` is published and readable by `createVersionChecker`**
  - Poll `https://api.github.com/repos/pandaP50Pro/agy-capsule/releases/latest` until Actions finishes (or confirm release status & URL).
