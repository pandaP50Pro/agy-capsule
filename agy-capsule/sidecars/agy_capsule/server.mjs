import { createSidebarHtml, PANEL_VERSION } from './sidebar_ui.mjs';
import { parseGenRow, parseUsageRow, readConversationSnapshot, readConversationTimeline, readConversationUsage } from './conversation_db.mjs';
import { readdirSync, readFileSync, statSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir, release } from 'node:os';
import { join, basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDeckInjector } from './deck_injector.mjs';
import { readGitBranch } from './git_branch.mjs';
import { BUBBLE_COLOR_PRESETS, createBubbleColorStore } from './bubble_colors.mjs';
import { createSettingsStore } from './settings.mjs';
import { createPresentation } from './ui.mjs';
import { summarizeGeneration } from './metrics.mjs';
import { classifyRequestError } from './errors.mjs';
import { createSqliteSnapshotCache } from './sqlite_cache.mjs';
import { startLsWatchdog } from './ls_watchdog.mjs';
import { loopbackFetch } from './loopback_fetch.mjs';
import { startSelfReloadWatcher } from './reload.mjs';
import { installAsyncHostRoutes, installEpipeGuard, runAgentApi } from './host_bridge.mjs';
import { createDesktopPet, isConversationId, isProjectId } from './desktop_pet.mjs';
import { createCdpNoticeManager } from './cdp_notice.mjs';
import { createCloudTelemetryStore } from './cloud_telemetry.mjs';
import { createUsageHistory } from './usage_history.mjs';
import { createUsageLifecycle, hasActiveQuotaConsumer, hasBackgroundQuotaConsumer, hasDeckAlertConsumer, hasDeckConversationConsumer, hasDeckUsageConsumers, hasLaunchUsageConsumer, hasQuotaHistoryConsumer, hasSidebarAlertConsumer, hasSidebarConversationConsumer, hasSidebarQuotaConsumer, hasSidebarUsageConsumer } from './usage_lifecycle.mjs';
import { createSubagentAlertMonitor } from './subagent_alerts.mjs';
import { buildLaunchView, createWallpaperStore, launchSignature } from './launch_panel.mjs';
import { BG_WALLPAPER_MAX_BYTES, bgWallpaperSignature, buildBgWallpaperView, createBgWallpaperStore } from './bg_wallpaper.mjs';
import { PET_STATES, buildPetView, createPetImageStore, petSignature } from './input_pet.mjs';
import { CURRENT_VERSION, RELEASES_URL, VERSION_ROUTE, createVersionChecker } from './version_check.mjs';
import { FORK_META } from './fork_meta.mjs';
import { createPluginUpdater, UPDATE_ROUTE } from './version_update.mjs';
import { classifyQuotaFailure, createQuotaScheduler } from './quota_scheduler.mjs';
import { createQuotaExporter } from './quota_export.mjs';
import { createQuotaHistory, hashAccountKey } from './quota_history.mjs';
import { createResetFeed } from './gemini_resets.mjs';
import { createSshCdpBridge } from './ssh_cdp_bridge.mjs';

const SIDECAR_STARTED_AT = Date.now();
const LAUNCH_WARMUP_GRACE_MS = 1800;
const settingsStore = createSettingsStore();
const quotaExporter = createQuotaExporter();
const quotaHistory = createQuotaHistory();
const bubbleColorStore = createBubbleColorStore();
const checkVersion = createVersionChecker({ getPrefs: () => settingsStore.read() });
const updatePlugin = createPluginUpdater({ sidecarDirectory: dirname(fileURLToPath(import.meta.url)), checkVersion });
const updateFlow = {
  autoBusy: false,
  manualBusy: false,
  manualResult: null,
  update: null,
  installResult: null,
  dismissedVersion: null,
  revision: 0,
};
const isUpdateInstalling = () => ['updating', 'updated'].includes(updateFlow.installResult?.status);
function applyCheckOutcome(mode, data) {
  if (!data || typeof data !== 'object') return;
  if (mode === 'auto') {
    if (['update', 'current'].includes(data.status) && updateFlow.manualResult?.reason === 'rateLimit') {
      updateFlow.manualResult = null;
    }
    if (data.status === 'update') {
      if (updateFlow.update?.latestVersion !== data.latestVersion || updateFlow.installResult?.reason === 'rateLimit') {
        updateFlow.installResult = null;
      }
      if (!updateFlow.update?.manual || updateFlow.update.latestVersion !== data.latestVersion) {
        updateFlow.update = data;
      }
      if (updateFlow.manualResult?.status === 'current') updateFlow.manualResult = null;
    } else if (data.status === 'current') {
      updateFlow.update = null;
    }
  } else if (mode === 'manual') {
    updateFlow.manualResult = ['current', 'update', 'error'].includes(data.status) ? data : { status: 'error', reason: 'sidecar' };
    if (updateFlow.manualResult.status === 'update') {
      updateFlow.update = { ...updateFlow.manualResult, manual: true };
    } else if (updateFlow.manualResult.status === 'current') {
      updateFlow.update = null;
    }
  }
}
function triggerAutoVersionCheck() {
  const prefs = settingsStore.read();
  if (prefs.notifyUpdates !== true || updateFlow.autoBusy || updateFlow.manualBusy || isUpdateInstalling()) return;
  const started = updateFlow.revision;
  updateFlow.autoBusy = true;
  checkVersion('auto').then(data => {
    if (started !== updateFlow.revision || settingsStore.read().notifyUpdates !== true) return;
    applyCheckOutcome('auto', data);
    void deckInjector?.tick?.();
  }, () => {}).finally(() => { updateFlow.autoBusy = false; });
}
function readUpdateState() {
  const prefs = settingsStore.read();
  const notifyUpdates = prefs.notifyUpdates === true;
  const showUpdateCapsule = notifyUpdates && prefs.showUpdateCapsule !== false;
  if (notifyUpdates && showUpdateCapsule) triggerAutoVersionCheck();
  else if (!updateFlow.update?.manual && !isUpdateInstalling()) updateFlow.update = null;
  const update = updateFlow.update;
  const showUpdate = Boolean(
    showUpdateCapsule && update && (isUpdateInstalling() || update.manual || notifyUpdates)
    && update.latestVersion !== updateFlow.dismissedVersion
  );
  const state = {
    notifyUpdates,
    showUpdateCapsule,
    currentVersion: CURRENT_VERSION,
    releasesUrl: RELEASES_URL,
    forkMeta: FORK_META,
    diagnosticSystem,
    checking: showUpdateCapsule ? updateFlow.manualBusy : false,
    checkResult: showUpdateCapsule ? updateFlow.manualResult : null,
    update: showUpdate ? update : null,
    install: showUpdate ? updateFlow.installResult : null,
  };
  return { state, sig: JSON.stringify(state) };
}
function handleUpdateAction(action) {
  if (!action || typeof action !== 'object') return;
  const type = action.type;
  if (type === 'toggleNotify') {
    const enabled = Boolean(action.enabled);
    settingsStore.update({ notifyUpdates: enabled });
    if (!enabled) {
      updateFlow.revision++;
      if (!updateFlow.update?.manual && !isUpdateInstalling()) updateFlow.update = null;
    } else {
      triggerAutoVersionCheck();
    }
    void deckInjector?.tick?.();
    return;
  }
  if (type === 'dismiss') {
    if (isUpdateInstalling() || updateFlow.manualBusy) return;
    updateFlow.dismissedVersion = (typeof action.version === 'string' && action.version) || updateFlow.update?.latestVersion || null;
    updateFlow.manualResult = null;
    void deckInjector?.tick?.();
    return;
  }
  if (type === 'check') {
    if (updateFlow.manualBusy || isUpdateInstalling()) return;
    updateFlow.revision++;
    updateFlow.dismissedVersion = null;
    updateFlow.update = null;
    updateFlow.installResult = null;
    updateFlow.manualResult = null;
    updateFlow.manualBusy = true;
    void deckInjector?.tick?.();
    checkVersion('manual').then(data => {
      applyCheckOutcome('manual', data);
    }, error => {
      updateFlow.manualResult = { status: 'error', reason: error?.name === 'TimeoutError' ? 'timeout' : 'sidecar' };
    }).finally(() => {
      updateFlow.manualBusy = false;
      void deckInjector?.tick?.();
    });
    return;
  }
  if (type === 'install') {
    if (isUpdateInstalling()) return;
    const version = (typeof action.version === 'string' && action.version) || updateFlow.update?.latestVersion;
    if (!version || !updateFlow.update) return;
    updateFlow.revision++;
    updateFlow.update = { ...updateFlow.update, manual: true };
    updateFlow.installResult = { status: 'updating' };
    void deckInjector?.tick?.();
    updatePlugin(version).then(result => {
      updateFlow.installResult = ['updated', 'error'].includes(result?.status) ? result : { status: 'error', reason: 'sidecar' };
    }, error => {
      updateFlow.installResult = { status: 'error', reason: error?.name === 'TimeoutError' ? 'timeout' : 'sidecar' };
    }).finally(() => {
      void deckInjector?.tick?.();
    });
  }
}
const cloudTelemetryStore = createCloudTelemetryStore();
const diagnosticSystem = [process.platform, release().match(/^\d+(?:\.\d+)*/)?.[0]].filter(Boolean).join(' ');
const presentation = createPresentation();
export function getNotifyText(shortcutState, prefs) {
  const t = presentation.dictionaries[prefs?.settingsLanguage] || presentation.dictionaries['zh-CN'];
  if (shortcutState === 'S5') return { title: t.healthSidebarTitle, body: t.healthS5 };
  return { title: t.cdpNotifyTitle, body: shortcutState === 'missing' ? t.cdpNotifyBodyMissing : t.cdpNotifyBodyOk };
}
const cdpNotice = createCdpNoticeManager({ getPrefs: () => settingsStore.read(), getNotifyText });

function conversationDirectories(dataDir) {
  if (dataDir) {
    // The host passes <appData>/sidecar_data/<plugin>/<sidecar>/data.
    const root = resolve(dataDir);
    for (let dir = root; dir !== dirname(dir); dir = dirname(dir)) {
      if (basename(dir) === 'sidecar_data') return [join(dirname(dir), 'conversations')];
    }
    return [join(root, 'conversations')]; // An explicitly supplied app data root.
  }
  return ['antigravity', 'antigravity-ide', 'antigravity-cli'].map(product =>
    join(homedir(), '.gemini', product, 'conversations'));
}
const conversationDirs = conversationDirectories(process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR);
const petSupported = process.platform === 'win32' && basename(dirname(conversationDirs[0])).toLowerCase() === 'antigravity';

const NO_QUOTA = { quotaGroups: [], cloudPaygo: false, hideQuota: false, quotaPaused: false, quotaStaleAt: null };
let cachedQuota = null;
let lastQuotaSuccessAt = 0;
let quotaManaged = false;
let deckPageActive = false;
let cachedAccountId = '';
let accountLookupDone = false;
const resetFeed = createResetFeed();
function resetFeedEnabled() {
  const prefs = settingsStore.read();
  return prefs.showGeminiResets && prefs.showQuotaCapsule && cachedQuota?.quotaGroups.length > 0;
}
let sidebarLastSeenAt = 0;
let sidebarIdleTimer = null;
const SIDEBAR_ACTIVE_TTL_MS = 3500;
const convTurnState = new Map();

async function loadQuotaOnce() {
  const lsAddr = process.env.ANTIGRAVITY_LS_ADDRESS;
  const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN;
  if (!lsAddr || !csrf) return { ok: false, kind: 'transient' };
  const request = method => loopbackFetch(`http://${lsAddr}/exa.language_server_pb.LanguageServerService/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-codeium-csrf-token': csrf },
    body: '{}',
    signal: AbortSignal.timeout(3000),
  });
  try {
    const res = await request('RetrieveUserQuotaSummary');
    if (!res.ok) {
      let body = null;
      try { body = await res.json(); } catch {}
      return { ok: false, kind: classifyQuotaFailure({ status: res.status, body }), status: res.status, body };
    }
    const data = await res.json();
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, kind: 'transient' };
    }
    const groups = data?.response?.groups ?? data?.groups;
    const quotaGroups = Array.isArray(groups) ? groups : [];
    let cloudPaygo = false;
    const prefs = settingsStore.read();
    if (quotaGroups.length === 0) {
      // A missing summary alone is not a billing-mode signal. The local user
      // status identifies Cloud pay-as-you-go separately from subscriptions.
      cloudPaygo = cachedQuota?.cloudPaygo ?? false;
      try {
        const status = await request('GetUserStatus');
        if (status.ok) {
          const statusJson = await status.json();
          cloudPaygo = statusJson?.userStatus?.userTier?.id === 'agy-business-paygo-tier';
          const rawId = statusJson?.userStatus?.email || statusJson?.userStatus?.userId || '';
          if (rawId) cachedAccountId = hashAccountKey(rawId);
          accountLookupDone = true;
        }
      } catch {} // Optional detection must not restart the sidecar.
    } else if (prefs.showQuotaHistory === true && !accountLookupDone) {
      accountLookupDone = true;
      try {
        const status = await request('GetUserStatus');
        if (status.ok) {
          const statusJson = await status.json();
          const rawId = statusJson?.userStatus?.email || statusJson?.userStatus?.userId || '';
          if (rawId) cachedAccountId = hashAccountKey(rawId);
        }
      } catch {} // Account hash isolation is best-effort and never blocks quota updates.
    }
    const firstQuota = cachedQuota === null;
    if (deckPageActive && resetFeedEnabled()) {
      const recovered = quotaGroups.some(group => {
        const prev = cachedQuota.quotaGroups.find(g => g.displayName === group.displayName);
        return group.buckets?.some(bucket => {
          const old = prev?.buckets?.find(b => b.window === bucket.window);
          return bucket.remainingFraction === 1 && old?.remainingFraction < 1 && Date.parse(old.resetTime) > Date.now() + 60000;
        });
      });
      if (recovered) void resetFeed.refresh({ recovered });
    }
    cachedQuota = { quotaGroups, cloudPaygo, hideQuota: quotaGroups.length === 0 };
    lastQuotaSuccessAt = Date.now();
    // Export / record only the existing successful observation; disk failures must not
    // affect quota scheduling, cache state or upstream retry decisions.
    if (prefs.exportQuotaJson === true) quotaExporter.publish(groups, lastQuotaSuccessAt);
    if (prefs.showQuotaHistory === true) {
      quotaHistory.record(quotaGroups, lastQuotaSuccessAt, {
        accountId: cachedAccountId || 'default',
        cloudPaygo,
      });
    }
    if (firstQuota) void deckInjector?.tick?.();
    return { ok: true, quota: cachedQuota };
  } catch (error) {
    return { ok: false, kind: classifyQuotaFailure({ error }), error };
  }
}

const quotaScheduler = createQuotaScheduler({
  fetcher: loadQuotaOnce,
  initialActive: false,
});

function isSidebarActive() {
  return sidebarLastSeenAt > 0 && Date.now() - sidebarLastSeenAt < SIDEBAR_ACTIVE_TTL_MS;
}

function touchSidebarActivity() {
  sidebarLastSeenAt = Date.now();
  if (sidebarIdleTimer) clearTimeout(sidebarIdleTimer);
  sidebarIdleTimer = setTimeout(() => {
    sidebarIdleTimer = null;
    syncQuotaActivity();
  }, SIDEBAR_ACTIVE_TTL_MS + 100);
  sidebarIdleTimer.unref?.();
}

function syncQuotaActivity() {
  if (!quotaManaged) return;
  const prefs = settingsStore.read();
  quotaScheduler.setActive(hasActiveQuotaConsumer(prefs, {
    deckPageActive,
    sidebarActive: isSidebarActive(),
  }));
}

function observeConversationCompletion(convId, snapshot) {
  if (!quotaManaged || !convId || !snapshot?.turnSpeed) return;
  const isActive = snapshot.turnSpeed.hasActiveStep === true;
  const completedAtMs = Number(snapshot.turnSpeed.completedAtMs || 0);
  const prev = convTurnState.get(convId);
  if (prev) {
    if ((prev.active && !isActive) || (!isActive && completedAtMs > prev.completedAtMs)) {
      quotaScheduler.notifyCompletion();
    }
  }
  if (convTurnState.size > 64 && !convTurnState.has(convId)) convTurnState.clear();
  convTurnState.set(convId, { active: isActive, completedAtMs });
}

function buildQuotaPayload() {
  const st = quotaScheduler.getState();
  const base = cachedQuota || NO_QUOTA;
  const paused = st.paused === true;
  const stale = paused || (st.consecutiveErrors > 0 && lastQuotaSuccessAt > 0);
  return {
    quotaGroups: base.quotaGroups,
    ...(resetFeedEnabled() && { geminiResets: resetFeed.read() }),
    cloudPaygo: base.cloudPaygo,
    hideQuota: paused ? false : base.hideQuota,
    quotaPaused: paused,
    quotaStaleAt: stale && lastQuotaSuccessAt > 0 ? lastQuotaSuccessAt : null,
  };
}

async function fetchQuota() {
  // In managed sidecar mode, readers strictly read cached memory and never
  // bypass the scheduler to hit upstream on 1s ticks.
  if (quotaManaged) return buildQuotaPayload();
  // Unmanaged mode (e.g. direct unit tests importing inspectConversation):
  // allow on-demand fetch when cache is cold or due.
  const st = quotaScheduler.getState();
  const now = Date.now();
  if (!st.paused && (lastQuotaSuccessAt === 0 || now >= st.nextDueAt)) {
    await quotaScheduler.refreshNow({ reason: 'on-demand', force: true });
  }
  return buildQuotaPayload();
}

let lastDeckConvId = null; // '' when on New Conversation page, or uuid when on /c/<uuid>

function resolveConversationDb(id, allowLatest) {
  if (id) {
    if (typeof id !== 'string' || !/^[0-9a-zA-Z_-]+$/.test(id)) return null;
    for (const dir of conversationDirs) {
      const path = join(dir, `${id}.db`);
      if (statSync(path, { throwIfNoEntry: false })?.isFile()) return path;
    }
    return null;
  }
  // Before a composer selects a chat, the sidebar may follow the newest DB
  // in one product only. Check at read time: a fresh profile may not exist yet.
  if (!allowLatest) return null;
  const dir = conversationDirs.find(path => statSync(path, { throwIfNoEntry: false })?.isDirectory());
  if (!dir) return null;
  let latest = null, newest = -Infinity;
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.db')) continue;
    const path = join(dir, file);
    const stat = statSync(path, { throwIfNoEntry: false });
    if (stat?.isFile() && stat.mtimeMs > newest) { latest = path; newest = stat.mtimeMs; }
  }
  return latest;
}

async function makeEmptyContextResult(health = null, { includeQuota = true, prefs = settingsStore.read() } = {}) {
  return {
    health,
    uiVersion: PANEL_VERSION,
    turnSpeed: null,
    turnQueue: null,
    turnMetrics: null,
    subagentAlerts: null,
    requestError: classifyRequestError(),
    generation: summarizeGeneration(),
    prefs,
    cachedIn: 0,
    uncachedIn: 0,
    contextTokens: 0,
    maxContextTokens: 0,
    lastStepEpochMs: 0,
    turn0Tokens: 0,
    totalOutputTokens: 0,
    totalThinkingTokens: 0,
    ...(includeQuota ? await fetchQuota() : NO_QUOTA),
  };
}

const ACTIVE_CONV_TTL_MS = 60_000;
const recentActiveConversations = new Map();
function touchActiveConversation(id) {
  if (typeof id === 'string' && /^[0-9a-zA-Z_-]+$/.test(id)) {
    const now = Date.now();
    recentActiveConversations.set(id, now);
    if (recentActiveConversations.size > 16) {
      const cutoff = now - ACTIVE_CONV_TTL_MS;
      for (const [entryId, seenAt] of recentActiveConversations) {
        if (seenAt < cutoff) recentActiveConversations.delete(entryId);
      }
    }
  }
}
function getActiveConversationIds() {
  const cutoff = Date.now() - ACTIVE_CONV_TTL_MS;
  for (const [id, seenAt] of recentActiveConversations) {
    if (seenAt < cutoff) recentActiveConversations.delete(id);
  }
  const active = new Set(recentActiveConversations.keys());
  if (lastDeckConvId) active.add(lastDeckConvId);
  return [...active];
}

async function inspectConversation(convId, exact = false, subagentOnly = false, estimate = null) {
  if (exact === true && !subagentOnly) lastDeckConvId = convId || '';
  if (subagentOnly && !convId) return null;
  const targetId = subagentOnly ? convId : (exact === 'pane' ? (convId || '') : (lastDeckConvId ?? convId));
  return readSelectedConversation(targetId, !subagentOnly && exact !== 'pane' && lastDeckConvId === null, subagentOnly, estimate);
}

async function readSelectedConversation(convId, allowLatest, subagentOnly = false, estimate = null, surface = 'deck') {
  touchActiveConversation(convId);
  const prefs = settingsStore.read();
  const side = subagentOnly === 'side';
  const needConv = surface === 'sidebar'
    ? (hasSidebarConversationConsumer(prefs) || (petSupported && prefs.showDesktopPet === true))
    : hasDeckConversationConsumer(prefs);
  const needQuota = surface === 'sidebar'
    ? hasSidebarQuotaConsumer(prefs)
    : ((!subagentOnly || side) && prefs.showQuotaCapsule !== false);
  if (!needConv) {
    if (subagentOnly && !side) return null;
    if (side && !needQuota) return null;
    return makeEmptyContextResult(null, { includeQuota: needQuota, prefs });
  }
  const dbPath = resolveConversationDb(convId, allowLatest);
  if (subagentOnly && !dbPath) return null;
  if (!dbPath) {
    const cloudSnapshot = cloudTelemetryStore.read(convId, prefs.showTurnMetrics);
    if (cloudSnapshot) {
      return {
        health: null,
        uiVersion: PANEL_VERSION,
        ...cloudSnapshot,
        ...(estimate && { contextEstimate: estimate }),
        prefs,
        ...(needQuota ? await fetchQuota() : NO_QUOTA),
      };
    }
    const empty = await makeEmptyContextResult(conversationDirs.some(dir => statSync(dir, { throwIfNoEntry: false })?.isDirectory()) ? null : { code: 'S3' }, { includeQuota: needQuota, prefs });
    return estimate ? { ...empty, contextEstimate: estimate } : empty;
  }
  touchActiveConversation(basename(dbPath, '.db'));

  const snapshot = conversationCache.read(dbPath, wantsTurnMetrics(prefs));
  if (snapshot && !subagentOnly) observeConversationCompletion(basename(dbPath, '.db'), snapshot);
  // Desktop pet reads the same cache. Keep turn metrics hidden in the capsule
  // payload when their own setting is turned off.
  // 'side': a full conversation shown in a side chat tab. Render it through the
  // child-strip path, mounted inside the native footer (native model picker stays).
  if (side && !snapshot) return null;
  if (subagentOnly && !side && !snapshot?.subagent) return null;
  const health = conversationCache.health(dbPath);
  if (!snapshot) {
    const empty = await makeEmptyContextResult(health, { includeQuota: needQuota, prefs });
    return estimate ? { ...empty, contextEstimate: estimate } : empty;
  }
  // Prefer a newer measured request if SQLite has already caught up, even
  // when the renderer is still holding the preceding compaction update.
  const showEstimate = estimate && !snapshot.subagent && !(snapshot.contextRequestIndex > estimate.generatorMetadataIndex);
  const needAlert = surface === 'sidebar' ? hasSidebarAlertConsumer(prefs) : hasDeckAlertConsumer(prefs);
  const subagentAlerts = !subagentOnly && !side && !snapshot.subagent && needAlert && prefs.showSubagentAlerts !== false
    ? subagentMonitor.read(basename(dbPath, '.db'), {
      parentTurnStartMs: snapshot.lastUserStepAtMs || snapshot.turnMetrics?.startedAtMs || null,
      summariesDbPath: join(dirname(dirname(dbPath)), 'conversation_summaries.db'),
    })
    : null;
  return {
    health,
    uiVersion: PANEL_VERSION,
    ...snapshot,
    subagentAlerts,
    ...(!prefs.showTurnMetrics && { turnMetrics: null }),
    ...(showEstimate && { contextEstimate: estimate }),
    ...(side && { subagent: { model: '', side: true } }),
    prefs,
    ...(needQuota ? await fetchQuota() : NO_QUOTA),
  };
}

const conversationCache = createSqliteSnapshotCache(readConversationSnapshot);
const subagentSnapshotCache = createSqliteSnapshotCache(readConversationSnapshot, { maxEntries: 32 });
const timelineCache = createSqliteSnapshotCache(readConversationTimeline);
const subagentMonitor = createSubagentAlertMonitor({
  summariesDbPaths: conversationDirs.map(dir => join(dirname(dir), 'conversation_summaries.db')),
  resolveDbPath: id => resolveConversationDb(id, false),
  readSnapshot: (path, includeTurnMetrics) => subagentSnapshotCache.read(path, includeTurnMetrics),
});
const THEME_HEX = Object.fromEntries(BUBBLE_COLOR_PRESETS.map(p => [p.id, p.hex]));
const wantsTurnMetrics = prefs => prefs.showTurnMetrics || (petSupported && prefs.showDesktopPet);

function readTimeline(convId) {
  const prefs = settingsStore.read();
  const accentHex = THEME_HEX[prefs.themeColor] || '#3b82f6';
  if (prefs.showTimeline === false) return { enabled: false, accentHex, turns: [] };
  const dbPath = convId ? resolveConversationDb(convId, false) : null;
  const rawTurns = dbPath ? (timelineCache.read(dbPath, false) || []) : [];
  const colorMap = convId ? bubbleColorStore.readConversation(convId) : {};
  const turns = rawTurns.map(t => {
    const colorId = colorMap[String(t.idx)];
    const accent = colorId ? (THEME_HEX[colorId] || '') : '';
    return accent ? { ...t, accent } : t;
  });
  return { enabled: true, accentHex, turns };
}

const usageHistory = createUsageHistory({
  directories: conversationDirs,
  readRequests: readConversationUsage,
  getActiveIds: getActiveConversationIds,
});

// Conversations are scanned only while a setting shows their history.
async function inspectUsage(prefs = settingsStore.read(), activeConversationId = '') {
  usageLifecycle.sync(prefs);
  if (!hasSidebarUsageConsumer(prefs)) return { enabled: false };
  return { enabled: true, ...await usageHistory.read({ activeId: activeConversationId }) };
}

// Launch panel. History is rescanned at most every 30 s and never blocks the footer tick:
// until the first scan finishes the panel shows quota only.
const wallpaperStore = createWallpaperStore();
const usageLifecycle = createUsageLifecycle({
  history: usageHistory,
  onFirstScan: () => { void deckInjector?.tick?.(); },
});
const launchUsage = usageLifecycle.launch;
const refreshLaunchUsage = usageLifecycle.refresh;
let quotaCapsuleSnapshot = null;
function readUsageData({ quotaHistoryVisible = false } = {}) {
  const prefs = settingsStore.read();
  usageLifecycle.sync(prefs);
  const enabled = prefs.showUsageCapsule === true;
  const quotaEnabled = enabled && hasQuotaHistoryConsumer(prefs);
  if (!quotaEnabled || !quotaHistoryVisible) quotaCapsuleSnapshot = null;
  if (!enabled) return null;
  refreshLaunchUsage();
  const now = Date.now();
  const accountId = cachedAccountId || 'default';
  if (quotaEnabled && quotaHistoryVisible && (!quotaCapsuleSnapshot
    || quotaCapsuleSnapshot.accountId !== accountId || now - quotaCapsuleSnapshot.at >= 3000)) {
    const data = inspectQuotaHistory();
    const sig = createHash('sha256').update(JSON.stringify([data.pools, Math.floor(data.nowSec / 60)]))
      .digest('hex').slice(0, 16);
    quotaCapsuleSnapshot = { accountId, at: now, data, sig };
  }
  const sig = JSON.stringify([launchUsage.sig || 'loading', quotaEnabled, quotaCapsuleSnapshot?.sig ?? null]);
  return { data: launchUsage.data, sig, quotaEnabled, quotaData: quotaCapsuleSnapshot?.data ?? null };
}
async function readLaunchPanel() {
  const prefs = settingsStore.read();
  usageLifecycle.sync(prefs);
  if (prefs.launchPanel !== true) return null;
  const needUsage = hasLaunchUsageConsumer(prefs);
  if (needUsage) refreshLaunchUsage();
  const needQuota = prefs.launchShowQuota !== false;
  if (quotaManaged && Date.now() - SIDECAR_STARTED_AT < LAUNCH_WARMUP_GRACE_MS) {
    const waitingUsage = needUsage && launchUsage.data === null && launchUsage.scanning;
    const st = quotaScheduler.getState();
    const waitingQuota = needQuota && cachedQuota === null && !st.paused && st.consecutiveErrors === 0;
    if (waitingUsage || waitingQuota) return { pending: true };
  }
  const quota = needQuota ? await fetchQuota() : NO_QUOTA;
  const wallpaper = prefs.launchWallpaper && prefs.launchWallpaper !== 'none' ? wallpaperStore.read(prefs.launchWallpaper) : null;
  const view = buildLaunchView({ prefs, quotaGroups: quota.quotaGroups, usage: launchUsage.data,
    wallpaperKey: wallpaper?.key || '', presentation });
  return { view, sig: launchSignature(view), wallpaper };
}
function saveLaunchWallpaper(data = {}) {
  const action = data?.action || (data?.read === true ? 'read' : data?.remove === true ? 'remove' : 'add');
  if (action === 'list') {
    const prefs = settingsStore.read();
    const items = wallpaperStore.list();
    const activeId = prefs.launchWallpaper === 'custom' ? (items[0]?.id || 'none') : (prefs.launchWallpaper || 'none');
    return { items, activeId };
  }
  if (action === 'read') {
    const prefs = settingsStore.read();
    const id = typeof data?.id === 'string' && data.id ? data.id : prefs.launchWallpaper;
    const file = wallpaperStore.read(id);
    return { id: file?.id || '', key: file?.key || '', kind: file?.kind || '', dataUrl: file?.dataUrl || '', focusX: file?.focusX ?? 50, focusY: file?.focusY ?? 20, zoom: file?.zoom ?? 100 };
  }
  if (action === 'select') {
    const id = typeof data?.id === 'string' ? data.id : 'none';
    if (id === 'none') {
      const prefs = settingsStore.update({ launchWallpaper: 'none' });
      return { ...prefs, items: wallpaperStore.list() };
    }
    const file = wallpaperStore.read(id);
    if (!file) return { error: 'not_found' };
    const prefs = settingsStore.update({ launchWallpaper: file.id, launchFocusX: file.focusX, launchFocusY: file.focusY, launchImageZoom: file.zoom });
    return { ...prefs, items: wallpaperStore.list() };
  }
  if (action === 'crop') {
    const prefs = settingsStore.read();
    const id = typeof data?.id === 'string' && data.id ? data.id : prefs.launchWallpaper;
    const focusX = Number.isFinite(Number(data?.focusX)) ? Math.round(Number(data.focusX)) : prefs.launchFocusX;
    const focusY = Number.isFinite(Number(data?.focusY)) ? Math.round(Number(data.focusY)) : prefs.launchFocusY;
    const zoom = Number.isFinite(Number(data?.zoom)) ? Math.round(Number(data.zoom)) : prefs.launchImageZoom;
    if (id && id !== 'none') wallpaperStore.updateMeta(id, { focusX, focusY, zoom });
    const next = id === prefs.launchWallpaper || (prefs.launchWallpaper === 'custom' && id)
      ? settingsStore.update({ launchFocusX: focusX, launchFocusY: focusY, launchImageZoom: zoom })
      : prefs;
    return { ...next, items: wallpaperStore.list() };
  }
  if (action === 'remove') {
    const prefs = settingsStore.read();
    const id = typeof data?.id === 'string' && data.id ? data.id : undefined;
    const res = wallpaperStore.remove(id);
    let nextPrefs = prefs;
    if (!id || prefs.launchWallpaper === id || prefs.launchWallpaper === 'custom') {
      const fallback = res.items[0];
      nextPrefs = fallback
        ? settingsStore.update({ launchWallpaper: fallback.id, launchFocusX: fallback.focusX, launchFocusY: fallback.focusY, launchImageZoom: fallback.zoom })
        : settingsStore.update({ launchWallpaper: 'none' });
    }
    return { ...nextPrefs, items: res.items };
  }
  const result = wallpaperStore.add({ dataUrl: data?.dataUrl, html: data?.html, name: data?.name, thumb: data?.thumb });
  if (result.error) return { error: result.error };
  const item = result.item;
  const prefs = settingsStore.update({ launchWallpaper: item.id, launchFocusX: item.focusX, launchFocusY: item.focusY, launchImageZoom: item.zoom });
  return { ...prefs, item, items: wallpaperStore.list() };
}

// Custom background wallpaper: separate image-only gallery (PNG/JPG/WebP/GIF) pushed to the host page.
const bgWallpaperStore = createBgWallpaperStore(undefined, BG_WALLPAPER_MAX_BYTES);
function readBgWallpaper() {
  const prefs = settingsStore.read();
  if (prefs.bgWallpaperEnabled !== true) return null;
  const wallpaper = prefs.bgWallpaper && prefs.bgWallpaper !== 'none' ? bgWallpaperStore.read(prefs.bgWallpaper) : null;
  const view = buildBgWallpaperView(prefs, wallpaper?.key || '');
  return { view, sig: bgWallpaperSignature(view), wallpaper };
}
function saveBgWallpaper(data = {}) {
  const action = data?.action || (data?.read === true ? 'read' : data?.remove === true ? 'remove' : 'add');
  if (action === 'list') {
    const prefs = settingsStore.read();
    const items = bgWallpaperStore.list();
    return { items, activeId: prefs.bgWallpaper || 'none' };
  }
  if (action === 'read') {
    const prefs = settingsStore.read();
    const id = typeof data?.id === 'string' && data.id ? data.id : prefs.bgWallpaper;
    const file = bgWallpaperStore.read(id);
    return { id: file?.id || '', key: file?.key || '', kind: file?.kind || '', dataUrl: file?.dataUrl || '', focusX: file?.focusX ?? 50, focusY: file?.focusY ?? 50, zoom: file?.zoom ?? 100 };
  }
  if (action === 'select') {
    const id = typeof data?.id === 'string' ? data.id : 'none';
    if (id === 'none') {
      const prefs = settingsStore.update({ bgWallpaper: 'none' });
      return { ...prefs, items: bgWallpaperStore.list() };
    }
    const file = bgWallpaperStore.read(id);
    if (!file) return { error: 'not_found' };
    const prefs = settingsStore.update({ bgWallpaper: file.id, bgFocusX: file.focusX, bgFocusY: file.focusY, bgImageZoom: file.zoom });
    return { ...prefs, items: bgWallpaperStore.list() };
  }
  if (action === 'crop' || action === 'meta') {
    const prefs = settingsStore.read();
    const id = typeof data?.id === 'string' && data.id ? data.id : prefs.bgWallpaper;
    const focusX = Number.isFinite(Number(data?.focusX)) ? Math.round(Number(data.focusX)) : prefs.bgFocusX;
    const focusY = Number.isFinite(Number(data?.focusY)) ? Math.round(Number(data.focusY)) : prefs.bgFocusY;
    const zoom = Number.isFinite(Number(data?.zoom)) ? Math.round(Number(data.zoom)) : prefs.bgImageZoom;
    if (id && id !== 'none') bgWallpaperStore.updateMeta(id, { focusX, focusY, zoom });
    const next = id === prefs.bgWallpaper
      ? settingsStore.update({ bgFocusX: focusX, bgFocusY: focusY, bgImageZoom: zoom })
      : prefs;
    return { ...next, items: bgWallpaperStore.list() };
  }
  if (action === 'remove') {
    const prefs = settingsStore.read();
    const id = typeof data?.id === 'string' && data.id ? data.id : undefined;
    const res = bgWallpaperStore.remove(id);
    let nextPrefs = prefs;
    if (!id || prefs.bgWallpaper === id) {
      const fallback = res.items[0];
      nextPrefs = fallback
        ? settingsStore.update({ bgWallpaper: fallback.id, bgFocusX: fallback.focusX, bgFocusY: fallback.focusY, bgImageZoom: fallback.zoom })
        : settingsStore.update({ bgWallpaper: 'none' });
    }
    return { ...nextPrefs, items: res.items };
  }
  const result = bgWallpaperStore.add({ dataUrl: data?.dataUrl, html: data?.html, name: data?.name, thumb: data?.thumb });
  if (result.error) return { error: result.error };
  const item = result.item;
  const prefs = settingsStore.update({ bgWallpaper: item.id, bgFocusX: item.focusX, bgFocusY: item.focusY, bgImageZoom: item.zoom });
  return { ...prefs, item, items: bgWallpaperStore.list() };
}

// Input pet: the view plus any custom pictures, sent again only when either changes.
const petImageStore = createPetImageStore();
function readInputPet() {
  const prefs = settingsStore.read();
  if (prefs.inputPet !== true) return null;
  const images = {};
  if (prefs.inputPetKind === 'custom') for (const state of PET_STATES) { const image = petImageStore.read(state); if (image) images[state] = image; }
  const view = buildPetView({ prefs, presentation, images });
  return { view, sig: petSignature(view), images: Object.fromEntries(Object.entries(images).map(([state, image]) => [state, image.dataUrl])) };
}
function savePetImage(data) {
  const state = PET_STATES.includes(data?.state) ? data.state : null;
  if (!state) return { error: 'state' };
  if (data.remove === true) petImageStore.remove(state);
  else {
    const result = petImageStore.save(state, data.dataUrl);
    if (result.error) return { error: result.error };
  }
  return settingsStore.update({ inputPetImages: petImageStore.present() });
}

const composerFeatures = {
  readBubbleColors: convId => bubbleColorStore.readConversation(convId),
  readDefaultBubbleColor: () => { const s = settingsStore.read(); return s.customBubbleColorEnabled ? (s.themeColor || 'blue') : 'none'; },
  readTimeline,
  sideChatEnabled: () => settingsStore.read().showSideChatCapsules === true,
  readGitBranch,
  gitBranchEnabled: () => settingsStore.read().showGitBranch === true,
  readLaunchPanel,
  readBgWallpaper,
  readInputPet,
};
function inspectQuotaHistory(data = {}) {
  const prefs = settingsStore.read();
  const enabled = hasQuotaHistoryConsumer(prefs);
  const accountId = cachedAccountId || 'default';
  if (data?.action === 'clear') {
    const cleared = quotaHistory.clear(accountId);
    if (cleared) quotaCapsuleSnapshot = null;
    if (!cleared) {
      return {
        ok: false,
        cleared: false,
        error: 'clear_failed',
        enabled,
        ...(enabled ? quotaHistory.read({ accountId, currentGroups: cachedQuota?.quotaGroups || [] }) : {}),
      };
    }
    if (!enabled) return { ok: true, enabled: false, cleared: true };
    return { ok: true, enabled: true, cleared: true, ...quotaHistory.read({ accountId, currentGroups: cachedQuota?.quotaGroups || [] }) };
  }
  if (!enabled) return { enabled: false };
  return { enabled: true, ...quotaHistory.read({ accountId, currentGroups: cachedQuota?.quotaGroups || [] }) };
}
const assetRoutes = {
  '/api/launch-wallpaper': saveLaunchWallpaper,
  '/api/bg-wallpaper': saveBgWallpaper,
  '/api/pet-image': savePetImage,
  '/api/quota-history': inspectQuotaHistory,
};
const UI_HTML = createSidebarHtml({ version: CURRENT_VERSION, releasesUrl: RELEASES_URL, versionRoute: VERSION_ROUTE,
  updateRoute: UPDATE_ROUTE, forkMeta: FORK_META, diagnosticSystem, desktopPet: petSupported, composer: composerFeatures,
  routes: assetRoutes, quotaExporter });

const rememberCloudTelemetry = cloudTelemetryStore.set;
export { inspectConversation, inspectUsage, readUsageData, readBgWallpaper, readInputPet, readLaunchPanel, saveBgWallpaper, saveLaunchWallpaper, savePetImage, UI_HTML, parseGenRow, parseUsageRow, readConversationSnapshot, readConversationTimeline, readConversationUsage, rememberCloudTelemetry };

const isMain = (() => {
  try {
    return Boolean(process.argv[1]) && realpathSync(resolve(process.argv[1])) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) installEpipeGuard();
let deckInjector = null;
let desktopPet = null;
let sshBridge = null;
let petPanelContext = null;
let petMetadataLookup = null;
let petLastProjectId = '';
let petRecentProjectChecked = false;
const petProjectByConv = new Map();

const sidecarOwnProjectId = (() => {
  try {
    const config = JSON.parse(readFileSync(join(homedir(), '.gemini', 'config', 'config.json'), 'utf8').replace(/^\uFEFF/, ''));
    const id = config.sidecars?.['agy-capsule/agy_capsule']?.projectId;
    return isProjectId(id) ? id : '';
  } catch {
    return '';
  }
})();

const isRealProjectId = value => isProjectId(value) && value !== sidecarOwnProjectId;

async function fetchConversationService(method, payload) {
  const addr = process.env.ANTIGRAVITY_LS_ADDRESS?.trim();
  const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN?.trim();
  if (!addr || !csrf) return null;
  const res = await loopbackFetch(`http://${addr}/product.v1.ConversationService/${method}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Connect-Protocol-Version': '1',
      'x-antigravity-csrf-token': csrf,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(4000),
  });
  return res.ok ? await res.json() : null;
}

function extractProjectId(result) {
  return [
    result?.metadata?.projectId, result?.metadata?.project_id,
    result?.projectId, result?.project_id,
    result?.conversation?.metadata?.projectId, result?.conversation?.projectId,
    result?.project?.id,
  ].find(isRealProjectId) || '';
}

function lookupConversationProject(conversationId) {
  if (!isConversationId(conversationId) || petProjectByConv.has(conversationId)) return;
  if (!settingsStore.read().showDesktopPet) return;
  if (petMetadataLookup && (petMetadataLookup.busy ||
    (petMetadataLookup.id === conversationId && Date.now() - petMetadataLookup.startedAt < 15_000))) return;
  const lookup = petMetadataLookup = { id: conversationId, busy: true, startedAt: Date.now() };
  void (async () => {
    let project = '';
    try {
      const conv = await fetchConversationService('GetConversation', { conversationId });
      project = extractProjectId(conv);
    } catch {}
    if (!project) {
      try {
        const meta = await runAgentApi(['get-conversation-metadata', conversationId], { timeout: 5000 });
        project = extractProjectId(meta);
      } catch {}
    }
    if (project) {
      if (petProjectByConv.size > 100) petProjectByConv.clear();
      petProjectByConv.set(conversationId, project);
      petLastProjectId = project;
      if (petPanelContext?.conversationId === conversationId && !isRealProjectId(petPanelContext.projectId)) {
        petPanelContext.projectId = project;
      }
      desktopPet?.sync();
    }
  })().finally(() => { lookup.busy = false; });
}

function lookupRecentProject() {
  if (petRecentProjectChecked || petLastProjectId || !settingsStore.read().showDesktopPet) return;
  petRecentProjectChecked = true;
  void fetchConversationService('ListConversations', { pageSize: 10, includeArchived: false }).then(data => {
    const conversations = Array.isArray(data?.conversations) ? data.conversations : [];
    for (const conv of conversations) {
      const project = extractProjectId(conv);
      if (project) {
        petLastProjectId = project;
        desktopPet?.sync();
        break;
      }
    }
  }).catch(() => {});
}

function rememberPetPanelContext(conversationId, projectId) {
  const previous = petPanelContext;
  const visibleConversation = isConversationId(conversationId) ? conversationId : '';
  const directProject = isRealProjectId(projectId) ? projectId : '';
  if (directProject) {
    petLastProjectId = directProject;
    if (visibleConversation) petProjectByConv.set(visibleConversation, directProject);
  }
  petPanelContext = {
    conversationId: visibleConversation,
    projectId: directProject || (previous?.conversationId === visibleConversation ? previous.projectId : '') ||
      (visibleConversation ? (petProjectByConv.get(visibleConversation) || '') : ''),
    seenAt: Date.now(),
  };
  if (visibleConversation && !petPanelContext.projectId) {
    lookupConversationProject(visibleConversation);
  }
}

function getPetContext() {
  const panel = petPanelContext;
  const conversationId = panel && Date.now() - panel.seenAt < 5000
    ? panel.conversationId : lastDeckConvId ?? panel?.conversationId ?? '';
  if (isConversationId(conversationId) && !petProjectByConv.has(conversationId)) {
    lookupConversationProject(conversationId);
  }
  const panelProject = panel?.conversationId === conversationId && isRealProjectId(panel.projectId) ? panel.projectId : '';
  const convProject = isConversationId(conversationId) ? (petProjectByConv.get(conversationId) || '') : '';
  const envProject = isRealProjectId(process.env.ANTIGRAVITY_PROJECT_ID) ? process.env.ANTIGRAVITY_PROJECT_ID : '';
  const projectId = panelProject || convProject || petLastProjectId || envProject || '';
  if (!projectId) lookupRecentProject();
  return { conversationId, projectId };
}
export async function startPanel(loadSdk = () => import('sidecar_sdk'), env = process.env, notices = cdpNotice) {
  // The SDK skips authentication for GET, and for every method without a UI token.
  // Do not start its listener (including built-in host routes) in the latter case.
  if (!env.ANTIGRAVITY_SIDECAR_UI_TOKEN?.trim()) {
    console.error('[agy-capsule] sidebar disabled: host did not supply a UI token');
    await notices.notifyPanelUnavailable();
    return;
  }
  const { SidecarApp } = await loadSdk();
  const app = new SidecarApp();
  app.page('/', () => UI_HTML);
  app.page('/ui.html', () => UI_HTML);
  // A panel left open during update reads this version even on HTTP 405, then reloads.
  app.api('/api/context', () => ({ status: 405, headers: { Allow: 'POST' }, contentType: 'application/json',
    body: JSON.stringify({ uiVersion: PANEL_VERSION }) }), 'GET');
  app.api('/api/context', async (data) => {
    touchSidebarActivity();
    syncQuotaActivity();
    const deckCdp = deckInjector?.status?.() ?? 'unknown';
    // Full View changes the sidecar's conversation; opening a child tab
    // beside its parent does not. Neither should depend on the last CDP footer.
    const conversationId = data?.conversationId ?? app.config?.conversationId ?? '';
    if (desktopPet) rememberPetPanelContext(conversationId, data?.projectId || app.config?.projectId);
    return {
      ...await readSelectedConversation(conversationId, false, false, deckInjector?.contextEstimate(conversationId), 'sidebar'),
      deckCdp,
      deckCdpInfo: cdpNotice.info(deckCdp),
      sshBridge: sshBridge?.status?.() ?? null,
      availableModels: deckInjector?.models?.(conversationId) ?? [],
    };
  }, 'POST');
  app.api('/api/quota/refresh', () => {
    quotaScheduler.requestManualRefresh();
    return { ok: true };
  }, 'POST');
  app.api('/api/usage', (data) => inspectUsage(settingsStore.read(), data?.conversationId ?? app.config?.conversationId ?? ''), 'POST');
  app.api('/api/settings', (data) => {
    const prevPrefs = settingsStore.read();
    const wasExporting = prevPrefs.exportQuotaJson === true;
    const wasHistory = prevPrefs.showQuotaHistory === true;
    const prefs = settingsStore.update(data);
    if (wasExporting && !prefs.exportQuotaJson) quotaExporter.clear();
    if (!wasExporting && prefs.exportQuotaJson && cachedQuota !== null && lastQuotaSuccessAt > 0) {
      quotaExporter.publish(cachedQuota.quotaGroups, lastQuotaSuccessAt);
    }
    if (wasHistory && prefs.showQuotaHistory !== true) quotaHistory.releaseMemory();
    if (!wasHistory && prefs.showQuotaHistory === true && accountLookupDone && cachedQuota !== null && lastQuotaSuccessAt > 0) {
      quotaHistory.record(cachedQuota.quotaGroups, lastQuotaSuccessAt, {
        accountId: cachedAccountId || 'default',
        cloudPaygo: cachedQuota.cloudPaygo === true,
      });
    }
    usageLifecycle.sync(prefs);
    syncQuotaActivity();
    desktopPet?.sync();
    void sshBridge?.sync?.();
    void deckInjector?.tick?.();
    return prefs;
  }, 'POST');
  for (const [route, handler] of Object.entries(assetRoutes)) app.api(route, handler, 'POST');
  app.api(VERSION_ROUTE, async data => {
    const res = await checkVersion(data?.mode);
    if (data?.mode === 'auto' || data?.mode === 'manual') {
      if (data.mode === 'manual') { updateFlow.dismissedVersion = null; updateFlow.installResult = null; }
      applyCheckOutcome(data.mode, res);
      void deckInjector?.tick?.();
    }
    return res;
  }, 'POST');
  app.api(UPDATE_ROUTE, async data => {
    updateFlow.installResult = { status: 'updating' };
    void deckInjector?.tick?.();
    const res = await updatePlugin(data?.version);
    updateFlow.installResult = ['updated', 'error'].includes(res?.status) ? res : { status: 'error', reason: 'sidecar' };
    void deckInjector?.tick?.();
    return res;
  }, 'POST');
  app.api('/api/fix-cdp-shortcut', () => cdpNotice.fixShortcuts(), 'POST');
  app.api('/api/ssh-bridge/restart', async () => ({
    ok: true,
    sshBridge: (await sshBridge?.restart?.()) ?? null,
  }), 'POST');
  const ready = app.run();
  installAsyncHostRoutes(app);
  await ready;
  return app;
}
if (isMain && (process.env.ANTIGRAVITY_LS_ADDRESS || process.env.ANTIGRAVITY_SIDECAR_WEB_PORT)) {
  quotaManaged = true;
  const injector = deckInjector = startDeckInjector(inspectConversation, {
    productRoots: conversationDirs.map(dir => dirname(dir)),
    needsCloudTelemetry: convId => {
      const prefs = settingsStore.read();
      const needed = hasDeckConversationConsumer(prefs) || (isSidebarActive() && hasSidebarConversationConsumer(prefs));
      return needed && !resolveConversationDb(convId, false);
    },
    onCloudTelemetry: rememberCloudTelemetry,
    onStatus: state => cdpNotice.observe(state),
    onActivityState: active => { deckPageActive = active === true; syncQuotaActivity(); },
    onResetActivity: visible => {
      if (resetFeedEnabled()) void resetFeed.refresh({ visible });
    },
    onManualQuotaRefresh: () => quotaScheduler.requestManualRefresh(),
    onEffortSettingsPatch: patch => settingsStore.update(patch),
    onBubbleColorPatch: patches => bubbleColorStore.applyPatches(patches),
    ...composerFeatures,
    readUsageData,
    readUpdateState,
    onUpdateAction: handleUpdateAction,
  });
  // Pre-warm launch panel / usage / quota caches immediately on sidecar startup
  // so the first rendered frame is fast and complete instead of popping in piece-by-piece.
  const startupPrefs = settingsStore.read();
  if (!startupPrefs.exportQuotaJson) quotaExporter.clear();
  usageLifecycle.sync(startupPrefs);
  if (hasDeckUsageConsumers(startupPrefs)) refreshLaunchUsage();
  if (startupPrefs.launchPanel === true) {
    if (startupPrefs.launchWallpaper && startupPrefs.launchWallpaper !== 'none') {
      wallpaperStore.read(startupPrefs.launchWallpaper);
    }
    if (startupPrefs.launchShowQuota !== false) quotaScheduler.setActive(true);
  }
  if (hasBackgroundQuotaConsumer(startupPrefs)) quotaScheduler.setActive(true);
  if (startupPrefs.bgWallpaperEnabled === true && startupPrefs.bgWallpaper && startupPrefs.bgWallpaper !== 'none') {
    bgWallpaperStore.read(startupPrefs.bgWallpaper);
  }
  void injector.tick();
  sshBridge = createSshCdpBridge({
    productRoots: conversationDirs.map(dir => dirname(dir)),
    getPrefs: () => settingsStore.read(),
  });
  sshBridge.start();
  let petTimer;
  if (petSupported && process.env.ANTIGRAVITY_SIDECAR_WEB_PORT && process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN?.trim()) {
    desktopPet = createDesktopPet({
      getPrefs: () => settingsStore.read(),
      getContext: getPetContext,
      getTurn: id => {
        const path = resolveConversationDb(id, false);
        return path ? conversationCache.read(path, true) : cloudTelemetryStore.read(id, true);
      },
      newConversation: async (message, projectId) => {
        try {
          const created = await fetchConversationService('CreateConversation', {
            ...(projectId ? { projectId } : {}),
            prompt: [{ text: message }],
          });
          if (created) return created;
        } catch {}
        return runAgentApi(['new-conversation', '--', message], { projectId, timeout: 15_000 });
      },
      openConversation: injector.openConversation,
      disable: () => settingsStore.update({ showDesktopPet: false }),
    });
    petTimer = setInterval(() => desktopPet.sync(), 1000);
    petTimer.unref();
    desktopPet.sync();
  }
  let stopping = false;
  const shutdown = async (reason) => {
    if (stopping) return;
    stopping = true;
    stopLsWatchdog();
    stopWatching();
    if (sidebarIdleTimer) { clearTimeout(sidebarIdleTimer); sidebarIdleTimer = null; }
    quotaHistory.flush();
    quotaScheduler.dispose();
    clearInterval(petTimer);
    desktopPet?.stop();
    console.log('[agy-capsule] restarting/stopping:', reason);
    try { await Promise.all([injector.stop(), sshBridge?.stop?.()]); }
    finally { process.exit(0); }
  };
  const stopWatching = startSelfReloadWatcher(dirname(fileURLToPath(import.meta.url)), () => void shutdown('plugin files changed'));
  const stopLsWatchdog = startLsWatchdog(process.env.ANTIGRAVITY_LS_ADDRESS, shutdown);
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => void shutdown(signal));
  if (process.env.ANTIGRAVITY_SIDECAR_WEB_PORT) await startPanel();
}
