# Fork Self-Update Pipeline, Script Notices, and Update Bubble Branding Design

**Date:** 2026-12-22
**Branch:** `feat/subagent-error-alerts` (pushed to `origin/main` at `pandaP50Pro/agy-capsule`)
**Size:** Small change (focused metadata, update source switch, UI notices, install/release scripts)

## Intent & Why

This fork (`pandaP50Pro/agy-capsule`) adds step-level error parsing and parent→child subagent error/stall aggregation on top of upstream `Lumidarin/agy-capsule`. Users installing this fork need two things:

1. **Clear provenance everywhere**: install/update scripts, the sidebar version header/notice, and the composer footer update bubble must clearly state that this is a custom fork (`pandaP50Pro/agy-capsule`, not the upstream source repo) and show which upstream version it is based on (e.g., `v1.11.3`).
2. **Safe one-click updates from the fork itself**: switching the built-in update source to `pandaP50Pro/agy-capsule` Releases (with an automated tag-triggered GitHub Release workflow and a local release helper script) allows users to click "Update" in the sidebar or footer bubble without ever being overwritten by upstream.

## Goals

- Centralize fork provenance metadata in `agy-capsule/sidecars/agy_capsule/fork_meta.mjs` (`FORK_REPO`, `UPSTREAM_REPO`, `UPSTREAM_VERSION`).
- Point built-in update checks and one-click downloads (`version_check.mjs`, `version_update.mjs`) to `FORK_REPO` (`pandaP50Pro/agy-capsule`) and restore `notifyUpdates: true` as the default.
- Display the fork identity and upstream base version (`v1.11.3`) in:
  - `scripts/manage-plugin.sh`, `scripts/manage-plugin.ps1`, and `install.sh` output;
  - `docs/macos-install.md`, `docs/windows-install.md`, and `docs/linux-install.md` (clone/ZIP/AI-install links pointing to `pandaP50Pro/agy-capsule`, crediting `Lumidarin/agy-capsule`);
  - Sidebar version header (`v1.11.301 · Fork (v1.11.3)`) and update notice (`#version-fork-warning`);
  - Composer footer update bubble (`grpUpdate` / `.dk-update-pop`) via a matching `[data-upd="fork-warning"]` banner and pill/header provenance.
- Add `.github/workflows/release.yml` (auto-creates GitHub Release on `v*` tag push) and `scripts/release-fork.sh` (bumps version + upstream version, runs tests, commits, tags, pushes).
- Cut and publish the initial fork release `v1.11.301` (based on upstream `v1.11.3`) and reinstall locally.

## Non-Goals

- Tracking raw `main` branch commits without Releases (too noisy, diverges heavily from upstream SemVer/Atom/rollback checks).
- Polling both upstream and fork APIs simultaneously from every user's client (maintainer watches upstream Releases on GitHub instead).
- Modifying upstream MIT `LICENSE` or `THIRD-PARTY-NOTICES.md`.

## Constraints

- Zero external npm dependencies; Node.js built-ins + POSIX `sh` / PowerShell only.
- Fork versions must be strict non-prerelease SemVer (`<major>.<minor>.<upstreamPatch * 100 + forkRev>`, e.g. `1.11.301`) to satisfy `version_update.mjs`'s `target.pre.length === 0` and strict version-bump checks.
- All user-visible strings must be localized in `en`, `zh-CN`, and `zh-TW` in `ui.mjs`.
- Never overwrite or modify the user's existing `~/.gemini/config/agy-capsule/settings.json` during install/update scripts.

## Approaches Considered

1. **Approach 1 (Chosen): Switch one-click update source to `pandaP50Pro/agy-capsule` Releases + Fork/upstream-version branding + release automation**
   - Reuses 100% of the battle-tested one-click tarball updater, atomic rollback, Atom feed fallback, and bilingual release notes.
   - Tradeoff: Maintainer runs one release command (`sh scripts/release-fork.sh`) when ready to push a new version to users (also prevents accidental half-baked pushes from alerting users).
2. **Approach 2 (Rejected): Keep checking upstream read-only (disable Update button) + update fork via terminal scripts only**
   - Avoids tagging releases, but users cannot update from the composer bubble or sidebar UI.
3. **Approach 3 (Rejected): Poll `main` branch commits directly**
   - Breaks existing SemVer/Release architecture, creates heavy merge conflicts with upstream, and spams updates on every docs/WIP commit.

## Key Implementation Details

- **`fork_meta.mjs`**: exports `FORK_REPO = 'pandaP50Pro/agy-capsule'`, `UPSTREAM_REPO = 'Lumidarin/agy-capsule'`, `UPSTREAM_VERSION = '1.11.3'`.
- **`version_check.mjs`**: `REPO = FORK_REPO`; `readUpdateState()` in `server.mjs` includes `forkRepo`, `upstreamRepo`, and `upstreamVersion` so both sidebar and composer footer bubble render dynamic provenance with zero hardcoded version strings in `ui.mjs`.
- **UI copy (`ui.mjs`, `sidebar_ui.mjs`, `version_ui.mjs`, `deck_injector.mjs`)**:
  - Sidebar version line shows `v1.11.301` + a subtle `Fork · 原版 v1.11.3` badge (`id="version-fork-badge"`).
  - Both sidebar `#version-fork-warning` and footer `.dk-update-pop` `[data-upd="fork-warning"]` show: *"非源仓库（Fork · 基于原版 v{upstream}）：当前更新来自 {fork}（Fork 自 {upstreamRepo}）。"* whenever an update notice/bubble is visible (or update alerts are enabled in sidebar).
- **Scripts & Docs**:
  - `scripts/manage-plugin.sh` & `scripts/manage-plugin.ps1` read `version` from `agy-capsule/plugin.json` and `UPSTREAM_VERSION` from `fork_meta.mjs` and print a bilingual fork provenance line on install/update.
  - `install.sh` and `docs/{macos,windows,linux}-install.md` point URLs to `pandaP50Pro/agy-capsule` while noting it is a fork of `Lumidarin/agy-capsule`.
- **Release Automation**:
  - `.github/workflows/release.yml`: triggers on `push: tags: ['v*']`, extracts matching notes (or generates bilingual release body including `基于原版 Lumidarin/agy-capsule vX.Y.Z`), and publishes a GitHub Release via `gh release create` with `permissions: contents: write`.
  - `scripts/release-fork.sh`: validates clean tree, updates `plugin.json` & `fork_meta.mjs`, runs `node --test "test/*.test.mjs"`, commits, creates annotated tag `v<version>`, and pushes `HEAD:main` + tag to `origin`.
  - Initial release cut: **`v1.11.301`** (based on upstream `v1.11.3`).
