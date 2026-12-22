#!/usr/bin/env sh
set -eu

# Cut a fork release for pandaP50Pro/agy-capsule:
#   sh scripts/release-fork.sh <version> [upstream-version] [notes-file]
# Example:
#   sh scripts/release-fork.sh 1.11.301 1.11.3

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd -P)"
REPO_ROOT="$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd -P)"
cd "$REPO_ROOT"

VERSION="${1:-}"
UPSTREAM_VER="${2:-}"
NOTES_FILE="${3:-}"

if [ -z "$VERSION" ]; then
    printf 'Usage: sh scripts/release-fork.sh <version> [upstream-version] [notes-file]\n' >&2
    exit 1
fi

case "$VERSION" in
    v*) VERSION="${VERSION#v}" ;;
esac

if ! printf '%s' "$VERSION" | grep -Eq '^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$'; then
    printf 'Error: version must be strict non-prerelease SemVer (e.g. 1.11.301), got: %s\n' "$VERSION" >&2
    exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
    printf 'Error: working tree is not clean. Commit or stash changes first.\n' >&2
    exit 1
fi

TAG="v$VERSION"
if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null 2>&1; then
    printf 'Error: tag %s already exists.\n' "$TAG" >&2
    exit 1
fi

node - "$VERSION" "$UPSTREAM_VER" <<'EOF'
import { readFileSync, writeFileSync } from 'node:fs';
const [version, upstreamArg] = process.argv.slice(2);
const manifestPath = 'agy-capsule/plugin.json';
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest.version = version;
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');

const metaPath = 'agy-capsule/sidecars/agy_capsule/fork_meta.mjs';
let meta = readFileSync(metaPath, 'utf8');
if (upstreamArg) {
  meta = meta.replace(/export const UPSTREAM_VERSION = '[^']+';/, `export const UPSTREAM_VERSION = '${upstreamArg}';`);
  writeFileSync(metaPath, meta);
}
EOF

CURRENT_UPSTREAM="$(sed -n "s/.*export const UPSTREAM_VERSION[[:space:]]*=[[:space:]]*'\([^']*\)'.*/\1/p" agy-capsule/sidecars/agy_capsule/fork_meta.mjs | head -n 1)"

node --test test/version-check.test.mjs test/one-click-update.test.mjs test/install.test.mjs test/request-alerts.test.mjs test/subagent-alerts.test.mjs test/display-settings.test.mjs test/surface-toggles.test.mjs

git add -- agy-capsule/plugin.json agy-capsule/sidecars/agy_capsule/fork_meta.mjs
git commit -m "chore(release): release $TAG (fork based on upstream v$CURRENT_UPSTREAM)"

if [ -n "$NOTES_FILE" ] && [ -f "$NOTES_FILE" ]; then
    git tag -a "$TAG" -F "$NOTES_FILE"
else
    git tag -a "$TAG" -m "### 中文

- **自定义 Fork 发布（pandaP50Pro/agy-capsule）**：基于原版 Lumidarin/agy-capsule v${CURRENT_UPSTREAM}。

### English

- **Custom Fork Release (pandaP50Pro/agy-capsule)**: Based on upstream Lumidarin/agy-capsule v${CURRENT_UPSTREAM}."
fi

git push origin HEAD:main
git push origin "$TAG"
printf 'Released %s (based on upstream v%s). GitHub Actions will publish the Release automatically.\n' "$TAG" "$CURRENT_UPSTREAM"
