import { mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export const DEFAULT_SETTINGS = Object.freeze({ language: 'en', settingsLanguage: 'zh-CN', fontFamily: 'sourceHan', customLatinFont: '', customCjkFont: '', panelLayout: 'natural', density: 'compact', panelAnimation: 'fast', panelShadow: 'rich', panelTransparency: 0, panelBgLight: '', panelBgDark: '', hoverModelMenu: false, quotaIndicator: 'ring', cacheIndicator: 'icon', labelCase: 'lowercase', resetFormat: 'compact', contextLayout: 'columns', turnLayout: 'columns', contextMarker: 'square', turnMarker: 'square', showSessionCapsule: true, showSessionSidebar: true, showQuotaCapsule: true, showQuotaSidebar: true, showUsageSidebar: false, showAlertCapsule: true, showAlertSidebar: true, showContextBreakdown: true, columnLabel: true, columnValue: true, columnPercent: false, columnOrder: 'label,value,percent', highlightActiveModel: false, modelEffortPicker: false, showEffortBar: false, hideModelTags: false, hideDefaultEffort: false, customizeModelList: false, hiddenModels: Object.freeze([]), hideUnavailableQuota: true, showGeminiResets: false, showGeminiResetsSource: true, exportQuotaJson: false, showCacheHitInFooter: false, cacheHitDecimal: false, showCacheWarnings: true, cacheWarnMin: 3, cacheColdMin: 4, showContextWarnings: true, contextWarnPct: 75, contextCriticalPct: 90, showRequestErrors: true, notifyCdpRestart: true, dismissCdpNotice: false, showSideChatCapsules: false, showGitBranch: false, showTimeline: true, notifyUpdates: false, showUpdateCapsule: true, showSpeed: true, speedAnimation: false, showRequestMetrics: true, showAvgTps: false, showTurnMetrics: false, showCompactionCount: false, showConversationUsage: false, showQueueWarnings: true, queueWarnSec: 30, showSubagentAlerts: true, subagentStallMin: 5, showUsageCapsule: false, showUsageActivity: false, showModelUsage: false, showQuotaHistory: false, usageTooltipDelay: false, collapsedSettingsSections: Object.freeze([]), themeColor: 'blue', customBubbleColorEnabled: false, effortMotion: 'fast', effortTicks: 'highlight', showModelDots: true, effortTheme: 'auto', geminiTheme: 'physical', claudeTheme: 'matrix', codexTheme: 'nebula', orchestratorMode: 'follow', orchestrator3dStyle: 'helix', orchestratorIcon: 'prism', launchPanel: false, launchLayout: 'bottom-right', launchArrangement: 'horizontal-fill', launchStyle: 'split', launchHeaderStyle: 'poster', launchImageEdge: 'crisp', launchWallpaper: 'none', launchShowQuota: true, launchShowUsage: true, launchShowHeatmap: true, launchShowModels: true, launchModelsStyle: 'vertical', launchPanelWidth: 780, launchPanelHeight: 0, launchInfoWidth: 60, launchInfoTransparency: 40, launchFocusX: 50, launchFocusY: 20, launchImageZoom: 100, launchGreeting: '', bgWallpaperEnabled: false, bgWallpaper: 'none', bgInnerOpacity: 20, bgOuterOpacity: 35, bgBlur: 0, bgFocusX: 50, bgFocusY: 50, bgImageZoom: 100, inputPet: false, inputPetKind: 'sprite', inputPetSize: 64, inputPetImages: Object.freeze([]), showDesktopPet: false, sshBridgeEnabled: true, sshBridgeTargets: '' });
const choices = {
  language: ['en', 'zh-CN', 'zh-TW'],
  settingsLanguage: ['en', 'zh-CN', 'zh-TW'],
  fontFamily: ['sourceHan', 'googleSans', 'system', 'custom'],
  panelLayout: ['natural', 'matched'],
  density: ['compact', 'standard', 'spacious'],
  panelAnimation: ['none', 'slow', 'fast'],
  panelShadow: ['none', 'subtle', 'rich'],
  hoverModelMenu: [true, false],
  quotaIndicator: ['ring', 'bar'],
  cacheIndicator: ['icon', 'ring', 'bar'],
  labelCase: ['lowercase', 'titlecase'],
  resetFormat: ['compact', 'localized'],
  contextLayout: ['columns', 'rows'],
  turnLayout: ['columns', 'rows'],
  contextMarker: ['square', 'dot'],
  turnMarker: ['square', 'dot'],
  showSessionCapsule: [true, false],
  showSessionSidebar: [true, false],
  showQuotaCapsule: [true, false],
  showQuotaSidebar: [true, false],
  showUsageSidebar: [true, false],
  showAlertCapsule: [true, false],
  showAlertSidebar: [true, false],
  showContextBreakdown: [true, false],
  columnLabel: [true, false],
  columnValue: [true, false],
  columnPercent: [true, false],
  columnOrder: ['label,value,percent', 'label,percent,value', 'value,label,percent', 'value,percent,label', 'percent,label,value', 'percent,value,label'],
  modelEffortPicker: [true, false],
  showEffortBar: [true, false],
  hideModelTags: [true, false],
  hideDefaultEffort: [true, false],
  customizeModelList: [true, false],
  highlightActiveModel: [true, false],
  hideUnavailableQuota: [true, false],
  showGeminiResets: [true, false],
  showGeminiResetsSource: [true, false],
  exportQuotaJson: [true, false],
  showCacheHitInFooter: [true, false],
  cacheHitDecimal: [true, false],
  showCacheWarnings: [true, false],
  showContextWarnings: [true, false],
  showRequestErrors: [true, false],
  notifyCdpRestart: [true, false],
  dismissCdpNotice: [true, false],
  showGitBranch: [true, false],
  showSideChatCapsules: [true, false],
  showTimeline: [true, false],
  showDesktopPet: [true, false],
  notifyUpdates: [true, false],
  showUpdateCapsule: [true, false],
  showSpeed: [true, false],
  speedAnimation: [true, false],
  showRequestMetrics: [true, false],
  showAvgTps: [true, false],
  showTurnMetrics: [true, false],
  showCompactionCount: [true, false],
  showConversationUsage: [true, false],
  showQueueWarnings: [true, false],
  showSubagentAlerts: [true, false],
  showUsageCapsule: [true, false],
  showUsageActivity: [true, false],
  showModelUsage: [true, false],
  showQuotaHistory: [true, false],
  usageTooltipDelay: [true, false],
  themeColor: ['blue', 'green', 'amber', 'rose', 'violet', 'teal'],
  customBubbleColorEnabled: [true, false],
  effortMotion: ['fast', 'full'],
  effortTicks: ['highlight', 'dim', 'hidden'],
  showModelDots: [true, false],
  effortTheme: ['auto', 'gemini', 'claude', 'codex'],
  geminiTheme: ['physical', 'ribbon', 'nebula'],
  claudeTheme: ['matrix', 'bars', 'spark'],
  codexTheme: ['nebula', 'beam', 'orb'],
  orchestratorMode: ['follow', 'dock', 'custom3d'],
  orchestrator3dStyle: ['chamber', 'helix', 'orbital', 'c-matrix', 'c-louver', 'c-spark', 'nebula', 'beam', 'orb'],
  orchestratorIcon: ['prism', 'gravity', 'semicircle', 'none'],
  launchPanel: [true, false],
  launchLayout: ['top-left', 'bottom-left', 'top-right', 'bottom-right'],
  launchArrangement: ['vertical', 'horizontal-compact', 'horizontal-fill'],
  launchStyle: ['glass', 'dock', 'split'],
  launchHeaderStyle: ['poster', 'poster-bottom', 'pill'],
  launchImageEdge: ['crisp', 'frame'],
  launchShowQuota: [true, false],
  launchShowUsage: [true, false],
  launchShowHeatmap: [true, false],
  launchShowModels: [true, false],
  launchModelsStyle: ['vertical', 'horizontal'],
  bgWallpaperEnabled: [true, false],
  inputPet: [true, false],
  inputPetKind: ['sprite', 'custom'],
  sshBridgeEnabled: [true, false],
};
const numericRanges = {
  panelTransparency: [0, 100],
  cacheWarnMin: [1, 998],
  cacheColdMin: [2, 999],
  contextWarnPct: [1, 98],
  contextCriticalPct: [2, 99],
  queueWarnSec: [1, 999],
  subagentStallMin: [1, 120],
  launchPanelWidth: [560, 1440],
  launchPanelHeight: [0, 960],
  launchInfoWidth: [18, 76],
  launchInfoTransparency: [0, 100],
  launchFocusX: [0, 100],
  launchFocusY: [0, 100],
  launchImageZoom: [100, 300],
  bgInnerOpacity: [0, 100],
  bgOuterOpacity: [0, 100],
  bgBlur: [0, 24],
  bgFocusX: [0, 100],
  bgFocusY: [0, 100],
  bgImageZoom: [100, 300],
  inputPetSize: [40, 112],
};

// Shown as text on the launch panel; lines are separated by "|".
function cleanGreeting(value) {
  return String(value).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200);
}

function cleanFontString(value) {
  return String(value).replace(/[;{}\r\n]/g, '').trim().slice(0, 120);
}

function cleanSshTargets(value) {
  return String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').trim().slice(0, 240);
}

export function validateSettings(raw) {
  const validChoices = Object.entries(choices)
    .filter(([key, values]) => values.includes(raw?.[key]))
    .map(([key]) => [key, raw[key]]);
  const validNumbers = Object.entries(numericRanges)
    .filter(([key, [min, max]]) => typeof raw?.[key] === 'number' && Number.isInteger(raw[key]) && raw[key] >= min && raw[key] <= max)
    .map(([key]) => [key, raw[key]]);
  const validStrings = ['customLatinFont', 'customCjkFont']
    .filter(key => typeof raw?.[key] === 'string')
    .map(key => [key, cleanFontString(raw[key])]);
  for (const key of ['panelBgLight', 'panelBgDark']) {
    if (typeof raw?.[key] === 'string') {
      const bg = raw[key].trim().toLowerCase();
      if (bg === '' || /^#[0-9a-f]{6}$/.test(bg)) validStrings.push([key, bg]);
    }
  }
  if (typeof raw?.launchGreeting === 'string') validStrings.push(['launchGreeting', cleanGreeting(raw.launchGreeting)]);
  if (typeof raw?.sshBridgeTargets === 'string') validStrings.push(['sshBridgeTargets', cleanSshTargets(raw.sshBridgeTargets)]);
  if (typeof raw?.launchWallpaper === 'string') {
    const wp = raw.launchWallpaper.trim();
    if (wp === 'none' || wp === 'custom' || /^wp-[a-z0-9_-]{1,56}$/i.test(wp)) validStrings.push(['launchWallpaper', wp]);
  }
  if (typeof raw?.bgWallpaper === 'string') {
    const wp = raw.bgWallpaper.trim();
    if (wp === 'none' || /^wp-[a-z0-9_-]{1,56}$/i.test(wp)) validStrings.push(['bgWallpaper', wp]);
  }
  const validLists = Array.isArray(raw?.hiddenModels)
    ? [['hiddenModels', [...new Set(raw.hiddenModels.filter(item => typeof item === 'string' && item.trim()).map(item => item.trim()))].slice(0, 200)]]
    : [];
  if (Array.isArray(raw?.inputPetImages)) {
    validLists.push(['inputPetImages', ['idle', 'running', 'done', 'failed', 'sleeping'].filter(state => raw.inputPetImages.includes(state))]);
  }
  if (Array.isArray(raw?.collapsedSettingsSections)) {
    validLists.push(['collapsedSettingsSections', ['appearance', 'session', 'quota', 'usage', 'alert', 'chat', 'launch', 'wallpaper', 'pet', 'ssh'].filter(scope => raw.collapsedSettingsSections.includes(scope))]);
  }
  return Object.fromEntries([...validChoices, ...validNumbers, ...validStrings, ...validLists]);
}

export function normalizeSettings(raw = {}) {
  const valid = validateSettings(raw);
  const legacyReqKeys = ['showRequestSpeed', 'showOutput', 'showTtft', 'showTotalTime'];
  const hasLegacyReq = legacyReqKeys.some(key => typeof raw?.[key] === 'boolean');
  const migrated = typeof raw?.showRequestMetrics === 'boolean' ? {}
    : hasLegacyReq ? { showRequestMetrics: legacyReqKeys.some(key => raw?.[key] === true) }
    : typeof raw?.showGenerationDetails === 'boolean' ? { showRequestMetrics: raw.showGenerationDetails } : {};
  const legacyCustomFont = typeof raw?.customFont === 'string' && !('customLatinFont' in valid) && !('customCjkFont' in valid)
    ? { customLatinFont: cleanFontString(raw.customFont) }
    : {};
  // Read old style-only settings once without restoring a selectable preset.
  const legacyStyle = raw?.panelStyle === 'modern' ? { density: 'standard', quotaIndicator: 'bar' } : {};
  const migratedSurfaces = {};
  if (typeof raw?.showUsageSidebar !== 'boolean' && (raw?.showUsageActivity === true || raw?.showModelUsage === true || raw?.showQuotaHistory === true)) {
    migratedSurfaces.showUsageSidebar = true;
  }
  if (typeof raw?.showAlertCapsule !== 'boolean' && raw?.showRequestErrors === false && raw?.showQueueWarnings === false && raw?.showSubagentAlerts !== true) {
    migratedSurfaces.showAlertCapsule = false;
  }
  const next = { ...DEFAULT_SETTINGS, ...legacyStyle, ...migrated, ...legacyCustomFont, ...migratedSurfaces, ...valid };
  if (next.cacheColdMin <= next.cacheWarnMin) {
    if (next.cacheWarnMin < 999) next.cacheColdMin = next.cacheWarnMin + 1;
    else next.cacheWarnMin = next.cacheColdMin - 1;
  }
  if (next.contextCriticalPct <= next.contextWarnPct) {
    if (next.contextWarnPct < 99) next.contextCriticalPct = next.contextWarnPct + 1;
    else next.contextWarnPct = next.contextCriticalPct - 1;
  }
  if (next.showSpeed === false) next.speedAnimation = false;
  next.hiddenModels = [...(next.hiddenModels || [])];
  next.inputPetImages = [...(next.inputPetImages || [])];
  next.collapsedSettingsSections = [...(next.collapsedSettingsSections || [])];
  return next;
}

export function createSettingsStore(filePath = join(homedir(), '.gemini', 'config', 'agy-capsule', 'settings.json')) {
  let cached = { ...DEFAULT_SETTINGS };
  let lastStat = '';
  function read() {
    try {
      const stat = statSync(filePath, { bigint: true });
      const key = `${stat.ino}:${stat.size}:${stat.mtimeNs}`;
      if (key !== lastStat) {
        const raw = JSON.parse(readFileSync(filePath, 'utf8'));
        cached = normalizeSettings(raw);
        lastStat = key;
      }
    } catch (error) {
      if (error?.code === 'ENOENT' || error instanceof SyntaxError) {
        cached = { ...DEFAULT_SETTINGS };
        lastStat = '';
      }
    }
    return { ...cached, hiddenModels: [...(cached.hiddenModels || [])], inputPetImages: [...(cached.inputPetImages || [])], collapsedSettingsSections: [...(cached.collapsedSettingsSections || [])] };
  }
  function update(patch) {
    const current = read();
    const valid = validateSettings(patch);
    if ('cacheColdMin' in valid && !('cacheWarnMin' in valid) && valid.cacheColdMin <= current.cacheWarnMin) {
      valid.cacheWarnMin = Math.max(1, valid.cacheColdMin - 1);
    } else if ('cacheWarnMin' in valid && !('cacheColdMin' in valid) && valid.cacheWarnMin >= current.cacheColdMin) {
      valid.cacheColdMin = Math.min(999, valid.cacheWarnMin + 1);
    }
    if ('contextCriticalPct' in valid && !('contextWarnPct' in valid) && valid.contextCriticalPct <= current.contextWarnPct) {
      valid.contextWarnPct = Math.max(1, valid.contextCriticalPct - 1);
    } else if ('contextWarnPct' in valid && !('contextCriticalPct' in valid) && valid.contextWarnPct >= current.contextCriticalPct) {
      valid.contextCriticalPct = Math.min(99, valid.contextWarnPct + 1);
    }
    if (!('showUsageSidebar' in valid) && (valid.showUsageActivity === true || valid.showModelUsage === true || valid.showQuotaHistory === true)) {
      valid.showUsageSidebar = true;
    }
    const next = normalizeSettings({ ...current, ...valid });
    mkdirSync(dirname(filePath), { recursive: true });
    const tmp = `${filePath}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n', 'utf8');
    renameSync(tmp, filePath);
    lastStat = '';
    return read();
  }
  return { read, update };
}
