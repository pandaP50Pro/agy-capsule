import { DEFAULT_SETTINGS } from './settings.mjs';
import { createPresentation, getPresentationScript } from './ui.mjs';
import { createUsagePresentation } from './usage_ui.mjs';
import { createQuotaHistoryPresentation, QUOTA_HISTORY_CSS } from './quota_history_ui.mjs';
import { EFFORT_BAR_CSS, EFFORT_TRACK_MARKUP } from './effort_bar.mjs';
import { createMotionThemes } from './motion_themes.mjs';
import { createVersionPanel } from './version_ui.mjs';
import { BUBBLE_COLOR_PRESETS } from './bubble_colors.mjs';

export const PANEL_VERSION = 189;
const presentation = createPresentation();

const PV_SVG = {
  db: '<svg class="pv-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3"/></svg>',
  clock: '<svg class="pv-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
  cal: '<svg class="pv-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  warn: '<svg class="pv-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><circle cx="12" cy="17" r=".8" fill="currentColor"/></svg>',
  usage: '<svg class="pv-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19V11"/><path d="M12 19V5"/><path d="M19 19V14"/></svg>',
  check: '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><polyline points="2 6.5 4.8 9.2 10 3"/></svg>',
  edit: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.5 2.5a1.8 1.8 0 0 1 2.5 2.5L5.5 13.5 2 14l.5-3.5Z"/></svg>',
  ring: '<svg width="13" height="13" viewBox="0 0 18 18" style="transform:rotate(-90deg);flex-shrink:0"><circle cx="9" cy="9" r="6.5" fill="none" stroke="rgba(142,142,147,0.28)" stroke-width="2.4"/><circle cx="9" cy="9" r="6.5" fill="none" stroke="#4ea84e" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="40.84" stroke-dashoffset="6.1"/></svg>',
};

const PV_CARD_PREVIEW = {
  showGitBranch: `<div class="pv-usage-cap-strip">
    <span class="pv-pill pv-git"><svg class="pv-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 3v12m12-6a9 9 0 0 1-9 9"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/></svg>fix/login</span>
    <span class="pv-pill">${PV_SVG.db}42%</span><span class="pv-pill">${PV_SVG.clock}85%</span>
  </div>`,
  highlightActiveModel: `<div class="pv-active-model">
    <div class="pv-qm-row pv-qm-active"><span class="pv-qm-name">Gemini<span class="pv-qm-dot"></span></span><span class="pv-qm-bar"><span style="width:85%"></span></span><span class="pv-qm-pct">85%</span></div>
    <div class="pv-qm-row pv-qm-other"><span class="pv-qm-name">Claude</span><span class="pv-qm-bar"><span style="width:60%"></span></span><span class="pv-qm-pct">60%</span></div>
  </div>`,
  hideUnavailableQuota: `<div class="pv-hide-quota">
    <span class="pv-pill pv-hq-pill"><span class="pv-hq-miss">${PV_SVG.clock}<span>--%</span></span><span class="pv-hq-keep">${PV_SVG.cal}<span>85%</span></span></span>
    <span class="pv-pill pv-hq-pill"><span class="pv-hq-zero">${PV_SVG.clock}<span>0%</span></span><span class="pv-hq-keep">${PV_SVG.cal}<span>85%</span></span></span>
  </div>`,
  showCacheHitInFooter: `<span class="pv-pill">${PV_SVG.db}<span>42%</span><span class="pv-cache-hit-value">· <span data-i18n="cache">Cache</span> <span data-cache-hit-pv>78%</span></span></span>`,
  showCacheWarnings: `<div class="pv-cache-warn">
    <span class="pv-pill pv-ca-1">${PV_SVG.db}<span data-cache-pv="fresh">&lt;3m</span></span>
    <span class="pv-pill pv-ca-2">${PV_SVG.db}<span data-cache-pv="warn">3m+</span></span>
    <span class="pv-pill pv-ca-3">${PV_SVG.db}<span data-cache-pv="cold">4m+</span></span>
  </div>`,
  showContextWarnings: `<div class="pv-ctx-warn">
    <span class="pv-pill pv-cw-1">${PV_SVG.db}<span class="pv-cw-val">40%</span></span>
    <span class="pv-pill pv-cw-2">${PV_SVG.db}<span class="pv-cw-val" data-ctx-pv="warn">75%</span></span>
    <span class="pv-pill pv-cw-3">${PV_SVG.db}<span class="pv-cw-val" data-ctx-pv="critical">90%</span></span>
  </div>`,
  showRequestErrors: `<div class="pv-err-strip">
    <span class="pv-pill">${PV_SVG.db}<span>42%</span></span>
    <span class="pv-pill">${PV_SVG.clock}<span>85%</span></span>
    <span class="pv-pill pv-pill-err">${PV_SVG.warn}<span>429</span></span>
  </div>`,
  showQueueWarnings: `<div class="pv-queue-strip">
    <span class="pv-pill">${PV_SVG.db}<span>42%</span></span>
    <span class="pv-pill">${PV_SVG.clock}<span>85%</span></span>
    <span class="pv-pill pv-pill-queue">${PV_SVG.clock}<span data-queue-pv>×2 30s</span></span>
  </div>`,
  showSubagentAlerts: `<div class="pv-subagent-strip">
    <span class="pv-pill">${PV_SVG.db}<span>42%</span></span>
    <span class="pv-pill">${PV_SVG.clock}<span>85%</span></span>
    <span class="pv-pill pv-pill-subagent">${PV_SVG.warn}<span data-subagent-pv>5m</span></span>
  </div>`,
  showRequestMetrics: `<div class="pv-req-line">
    <div class="pv-pill pv-req-pill pv-req-box">
      <div class="pv-req-top"><span>TTFT 1.0s–3.0s</span><span><b>100.0 tok/s</b></span></div>
      <div class="pv-req-avg"><span data-i18n="avgSpeedLabel"></span><span>64.2 ± 12.5 tok/s</span></div>
    </div>
  </div>`,
  showCompactionCount: `<div class="pv-req-line"><div class="pv-pill pv-req-pill"><span><b>90%</b> <span data-i18n="used"></span></span><span style="display:inline-flex;align-items:baseline"><span class="pv-comp-seg" data-comp-pv>2 压 ·</span><span>458K / 512K</span></span></div></div>`,
  showConversationUsage: `<div class="pv-detail-card pv-live"><div class="conv-usage-head"><span class="conv-usage-label"><span data-i18n="convUsageLabel"></span> (18)</span><span class="conv-usage-total">1.8M</span></div><div class="conv-usage-bar"><span class="cu-seg cu-read" style="width:74%"></span><span class="cu-seg cu-uncached" style="width:18%"></span><span class="cu-seg cu-out" style="width:8%"></span></div></div>`,
  showUsageCapsule: `<div class="pv-usage-cap-strip">
    <span class="pv-pill">${PV_SVG.db}<span>42%</span></span>
    <span class="pv-pill">${PV_SVG.clock}<span>85%</span></span>
    <span class="pv-pill pv-pill-usage">${PV_SVG.usage}<span>128K</span></span>
  </div>`,
  showUsageActivity: `<div class="pv-usage-heat">${[0, 1, 0, 2, 3, 1, 0, 4, 2, 1, 3, 0, 1, 2, 4, 3, 1, 2].map(level => `<i class="usage-cell" data-level="${level}"></i>`).join('')}</div>`,
  showModelUsage: `<div class="pv-usage-bars">${[[5, 3], [8, 2], [4, 6], [9, 5], [6, 2], [10, 7], [7, 4], [3, 2]].map(([lower, upper]) => `<span><i style="height:${upper}px;background:#e86a24"></i><i style="height:${lower}px;background:#388bfd"></i></span>`).join('')}</div>`,
  showQuotaHistory: `<div class="pv-qh-bars">${[16, 12, 8, 2, 0, 16, 14, 10].map((h, i) => `${i === 5 ? '<span class="pv-qh-reset"></span>' : ''}<span class="pv-qh-col">${h === 0 ? '<i class="pv-qh-gap"></i>' : `<i style="height:${h}px"></i>`}</span>`).join('')}</div>`,
};

const renderScopeHeader = (scope, titleKey, capsuleKey, sidebarKey) => `
    <div class="settings-scope settings-scope-has-toggles" data-settings-scope="${scope}">
      <span class="settings-scope-label" data-i18n="${titleKey}"></span>
      <span class="scope-toggles">
        <button type="button" class="scope-toggle" data-surface-toggle="${capsuleKey}" data-surface-scope="${scope}" data-surface-kind="capsule" data-active="${DEFAULT_SETTINGS[capsuleKey]}" aria-pressed="${DEFAULT_SETTINGS[capsuleKey]}"><span data-i18n="surfaceCapsule"></span></button>
        <button type="button" class="scope-toggle" data-surface-toggle="${sidebarKey}" data-surface-scope="${scope}" data-surface-kind="sidebar" data-active="${DEFAULT_SETTINGS[sidebarKey]}" aria-pressed="${DEFAULT_SETTINGS[sidebarKey]}"><span data-i18n="surfaceSidebar"></span></button>
      </span>
    </div>`;

const renderCheckCard = ({ id, helpId = id, key, tip = '', checked = false, preview = PV_CARD_PREVIEW[key] || '' }) => `
  <div class="setting-card${tip ? ' metric-setting' : ''}" data-setting-card="${key}" data-checked="${checked}">
    <div class="setting-head">
      <label class="setting-check">
        <input id="${id}" name="${key}" type="checkbox"${checked ? ' checked' : ''}${tip ? ` aria-describedby="help-${helpId}"` : ''} />
        <span data-i18n="${key}"></span>
      </label>${tip ? `<span class="setting-help-dot" aria-hidden="true">?</span>` : ''}
    </div>
    ${preview ? `<div class="setting-preview" aria-hidden="true">${preview}</div>` : ''}
    ${tip ? `<div class="metric-help" id="help-${helpId}" role="tooltip" data-i18n="${tip}"></div>` : ''}
  </div>`;

const renderPickCard = (key, items, { helpId = key, tip = '' } = {}) => `
  <div class="setting-card${tip ? ' metric-setting' : ''}" data-setting-card="${key}">
    <div class="setting-head"><span class="setting-label" data-i18n="${key}"></span>${tip ? `<span class="setting-help-dot" aria-hidden="true">?</span>` : ''}
      <div class="pv-pick-inline">
        ${items.map(([val, labelKey, iconHtml]) => `<button type="button" class="pv-swatch pv-swatch-icon" data-pick-setting="${key}" data-pick-value="${val}" data-pick-label="${labelKey}"${tip ? ` aria-describedby="help-${helpId}"` : ''}>${iconHtml}</button>`).join('')}
      </div>
    </div>
    ${tip ? `<div class="metric-help" id="help-${helpId}" role="tooltip" data-i18n="${tip}"></div>` : ''}
  </div>`;

const FX_ICON_SVG = {
  prism: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.2 8H4.6"/><path d="M7.6 4.4L10.6 8L7.6 11.6L4.6 8Z"/><path d="M11.6 4.8H14.8"/><path d="M11.9 8H14.8"/><path d="M11.6 11.2H14.8"/></svg>',
  gravity: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="2.05" fill="currentColor" stroke="none"/><path d="M3.4 4.8A5.6 5.6 0 0 1 11.2 3.4"/><circle cx="11.6" cy="3.8" r="1.15" fill="currentColor" stroke="none"/><path d="M12.6 11.2A5.6 5.6 0 0 1 4.8 12.6"/><circle cx="4.4" cy="12.2" r="1.15" fill="currentColor" stroke="none"/></svg>',
  semicircle: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><circle cx="8" cy="12.2" r="1.8" fill="currentColor" stroke="none"/><circle cx="2.2" cy="8.7" r="1.12"/><circle cx="4.5" cy="5.8" r="1.12"/><circle cx="8" cy="4.7" r="1.12"/><circle cx="11.5" cy="5.8" r="1.12"/><circle cx="13.8" cy="8.7" r="1.12"/></svg>',
  none: '',
};

const renderFxPickCard = (key, items, { sub = false, grid = false, id = '', hidden = false } = {}) => `
  <div class="setting-card${sub ? ' is-sub' : ''}${grid ? ' is-grid' : ''}"${id ? ` id="${id}"` : ''} data-setting-card="${key}"${hidden ? ' hidden' : ''}>
    <div class="setting-head"><span class="setting-label" data-i18n="${key}"></span>
      <div class="pv-pick-inline fx-pick-wrap">
        ${items.map(([val, labelKey, iconHtml = '']) => `<button type="button" class="pv-swatch fx-swatch" data-pick-setting="${key}" data-pick-value="${val}" data-pick-label="${labelKey}">${iconHtml}<span data-i18n="${labelKey}"></span></button>`).join('')}
      </div>
    </div>
  </div>`;

// Segmented option control styled like the settings switches.
// Icon options are labelled for screen readers via data-pick-label.
const renderSeg = (key, options) => `<div class="setting-seg" role="group">${options.map(([value, labelKey, icon]) => `<button type="button" class="setting-seg-opt" data-pick-setting="${key}" data-pick-value="${value}" data-pick-label="${labelKey}">${icon}</button>`).join('')}</div>`;
const LAYOUT_OPTIONS = [
  ['columns', 'layoutColumns', '<span class="seg-ico seg-ico-cols" aria-hidden="true"><i></i><i></i><i></i></span>'],
  ['rows', 'layoutRows', '<span class="seg-ico seg-ico-rows" aria-hidden="true"><i></i><i></i><i></i></span>'],
];
const MARKER_OPTIONS = [
  ['square', 'markerSquare', '<span class="seg-ico seg-ico-marker" aria-hidden="true"></span>'],
  ['dot', 'markerDot', '<span class="seg-ico seg-ico-marker seg-ico-dot" aria-hidden="true"></span>'],
];
// Column-field editor shown inside the context preview: one row per field
// (name / value / percent), visible rows first in the saved order, hidden rows
// struck through at the bottom. Shared with the page script via toString().
function renderFieldEditor(prefs, labels) {
  const items = [['turn0', '#d4940a', '14.6K', '3%'], ['read', '#388bfd', '120K', '23%'], ['think', '#00b386', '30.8K', '6%'], ['write', '#e86a24', '16.1K', '3%']];
  const keys = { label: 'columnLabel', value: 'columnValue', percent: 'columnPercent' };
  const names = { label: 'fieldName', value: 'fieldValue', percent: 'fieldPercent' };
  const order = String(prefs.columnOrder || 'label,value,percent').split(',');
  const on = field => prefs[keys[field]] === true;
  const sorted = [...order.filter(on), ...order.filter(field => !on(field))];
  return sorted.map(field => `<div class="pv-field-row" data-field="${field}" data-on="${on(field)}"${on(field) ? ' draggable="true"' : ''} title="${labels.fieldDragTip || ''}">`
    + `<span class="pv-field-grip" aria-hidden="true"></span>`
    + items.map(([key, color, value, pct]) => `<span class="pv-field-cell" style="--pv-c:${color}">${field === 'label' ? (labels[key] || key) : field === 'value' ? value : pct}</span>`).join('')
    + `<button type="button" class="pv-field-toggle" role="switch" aria-checked="${on(field)}" aria-label="${labels[names[field]] || field}" data-toggle-setting="${keys[field]}"></button></div>`).join('');
}
const PV_CONTEXT_ITEMS = [['turn0', '#d4940a', '14.6K', '3%'], ['read', '#388bfd', '120K', '23%'], ['think', '#00b386', '30.8K', '6%'], ['write', '#e86a24', '16.1K', '3%']];
const PV_TURN_ITEMS = [['elapsed', 'turnLabel', '42s'], ['requests', 'turnReqsLabel', '2'], ['thinking', 'turnThinking', '640'], ['write', 'turnWrite', '1.4K']];

export function createSidebarHtml({ version: CURRENT_VERSION, releasesUrl: RELEASES_URL = '', versionRoute: VERSION_ROUTE = '/api/version',
  updateRoute: UPDATE_ROUTE = '/api/update', forkMeta = null, diagnosticSystem = '', ide = null, desktopPet = false,
  composer = {}, routes = {}, quotaExporter = null }) {
  // Optional cards follow the same handlers the host actually registers. Don't
  // infer availability from the product name, transient connection or saved prefs.
  const hasComposer = name => typeof composer[name] === 'function';
  const hasRoute = path => typeof routes[path] === 'function';
  const chat = hasComposer('sideChatEnabled');
  const gitBranch = hasComposer('readGitBranch');
  const timeline = hasComposer('readTimeline');
  const bubbleColors = hasComposer('readBubbleColors') && hasComposer('readDefaultBubbleColor');
  const launch = hasComposer('readLaunchPanel') && hasRoute('/api/launch-wallpaper');
  const wallpaper = hasComposer('readBgWallpaper') && hasRoute('/api/bg-wallpaper');
  const inputPet = hasComposer('readInputPet') && hasRoute('/api/pet-image');
  const quotaHistory = hasRoute('/api/quota-history');
  const ideMaintenance = ['check', 'install', 'repair', 'data-directory', 'updates']
    .filter(action => hasRoute('/api/ide/' + (action === 'updates' ? 'check' : action)))
    .map(action => `<button type="button" data-ide-action="${action}"${action === 'updates' ? ' aria-pressed="false"' : ''}></button>`).join('');
  return `<!DOCTYPE html>
<html translate="no">
<head>
  <meta charset="UTF-8" />
  <meta name="referrer" content="no-referrer" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>agy-capsule</title>
  ${ide ? `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'nonce-${ide.nonce}'">
  <script nonce="${ide.nonce}">(${ide.bridge.toString()})();</script>` : '<script src="/preload.js"></script>'}
  <style>
    * { box-sizing: border-box; }
    html, body { scrollbar-width: none; }
    html::-webkit-scrollbar, body::-webkit-scrollbar { display: none; width: 0; height: 0; }
    body {
      margin: 0;
      padding: 0;
      font-family: var(--agy-font-family, "Noto Sans SC", "Source Han Sans CN", "思源黑体 CN", "Source Han Sans SC", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", Arial, sans-serif);
      font-weight: 400;
      font-variation-settings: normal;
      font-variant-ligatures: normal;
      background: var(--background, #141414);
      color: var(--foreground, #ebebeb);
      font-size: 13.5px;
      line-height: 1.32;
      user-select: none;
      -webkit-font-smoothing: antialiased;
    }
    .panel {
      width: 100%;
      max-width: 1120px;
      margin: 0 auto;
      min-width: 0;
      padding: 4px 2px;
      container-type: inline-size;
      container-name: stats;
    }
    .stats-layout {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-items: start;
      min-width: 0;
    }
    .stats-context {
      min-width: 0;
    }
    .stats-quota {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: calc(var(--agy-section-gap, 6px) + 4px);
      align-items: start;
      min-width: 0;
    }
    .divider:has(+ #quota-root:empty),
    .divider:has(+ #quota-root[hidden]),
    .stats-context[hidden] + .divider {
      display: none;
    }
    .sidebar-alert {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin-bottom: var(--agy-section-gap, 6px);
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid color-mix(in srgb, #e5534b 36%, var(--border, rgba(142, 142, 147, 0.28)));
      background: color-mix(in srgb, #e5534b 10%, var(--background, #141414));
      color: var(--foreground, #ebebeb);
      font-size: 12px;
      line-height: 1.4;
    }
    .sidebar-alert[hidden] { display: none; }
    .sidebar-alert[data-alert-mode="queue"] {
      border-color: color-mix(in srgb, #d4940a 40%, var(--border, rgba(142, 142, 147, 0.28)));
      background: color-mix(in srgb, #d4940a 10%, var(--background, #141414));
    }
    .sidebar-alert-ico { width: 15px; height: 15px; flex: none; margin-top: 1px; color: #f47067; }
    .sidebar-alert[data-alert-mode="queue"] .sidebar-alert-ico { color: #e3b341; }
    .sidebar-alert[data-alert-mode="error"] [data-alert-icon="queue"],
    .sidebar-alert[data-alert-mode="queue"] [data-alert-icon="error"] { display: none; }
    .sidebar-alert-body { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
    .sidebar-alert-title { font-weight: 600; color: #f47067; }
    .sidebar-alert[data-alert-mode="queue"] .sidebar-alert-title { color: #e3b341; }
    .sidebar-alert-detail { color: var(--foreground, #ebebeb); opacity: .9; word-break: break-word; }
    .sidebar-alert-diag { font-size: 11px; color: var(--muted-foreground, #8e8e93); word-break: break-word; white-space: pre-wrap; }
    .sidebar-alert-diag:empty { display: none; }
    .sidebar-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 28px 12px;
      text-align: center;
      color: var(--muted-foreground, #8e8e93);
      font-size: 12.5px;
    }
    .sidebar-empty[hidden] { display: none; }
    .cache-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      font-size: 13.5px;
      line-height: 1.35;
      padding-bottom: var(--agy-section-gap, 6px);
      margin-bottom: var(--agy-section-gap, 6px);
      border-bottom: 1px solid var(--border, rgba(142, 142, 147, 0.24));
    }
    .cache-left {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-weight: 500;
      color: var(--foreground, #ebebeb);
      color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent);
      white-space: nowrap;
    }
    .cache-left > .dot {
      width: 10px;
      height: 10px;
      flex-shrink: 0;
    }
    body[data-cache-indicator="ring"] .cache-left > .dot {
      width: 14px;
      height: 14px;
    }
    .cache-left > .dot:empty { display: none !important; }
    .cache-meter {
      flex: 1;
      min-width: 32px;
      height: 4px;
      border-radius: 999px;
      background: rgba(142, 142, 147, 0.24);
      overflow: hidden;
    }
    .cache-meter[hidden] { display: none; }
    .cache-meter > span {
      display: block;
      height: 100%;
      width: 0%;
      border-radius: inherit;
      transition: width 0.35s linear, background-color 0.25s ease;
    }
    .cache-pct {
      margin-left: 0;
      font-variant-numeric: tabular-nums;
      font-size: 13.5px;
      white-space: nowrap;
    }
    .cache-k {
      text-align: right;
      color: var(--muted-foreground, #8e8e93);
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
      font-size: 13.5px;
      font-weight: 400;
    }
    .cache-k:empty { display: none; }
    .summary-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      row-gap: 4px;
      margin-bottom: 6px;
    }
    .used-pct {
      font-size: 13.5px;
      font-weight: 400;
      color: var(--muted-foreground, #8e8e93);
    }
    .used-pct > #used-pct {
      font-weight: 500;
      color: var(--foreground, #ebebeb);
      color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent);
    }
    .used-fraction {
      margin-left: auto;
      white-space: nowrap;
      font-size: 13.5px;
      font-weight: 400;
      color: var(--muted-foreground, #8e8e93);
      font-variant-numeric: tabular-nums;
    }
    .progress-track {
      position: relative;
      width: 100%;
      height: 4px;
      background: rgba(142, 142, 147, 0.24);
      border-radius: 999px;
      display: flex;
      gap: 1.5px;
      overflow: hidden;
      margin-bottom: 8px;
    }
    .seg {
      height: 100%;
      border-radius: 999px;
      transition: width 0.25s ease;
    }
    .list, .turn-bar-list {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      align-items: start;
      gap: 6px;
    }
    .turn-bar-list {
      grid-template-columns: minmax(calc((100% - 18px) / 4), max-content) minmax(0, 1fr) calc((100% - 18px) / 4) calc((100% - 18px) / 4);
    }
    .item-row, .turn-bar-item {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      column-gap: 5px;
      row-gap: 2px;
      min-width: 0;
    }
    .item-body {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .item-label, .turn-bar-label, .turn-bar-short {
      color: var(--muted-foreground, #8e8e93);
      font-size: 13.5px;
      line-height: 1.25;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .turn-bar-item[data-turn-row="requests"] { container-type: inline-size; }
    .turn-bar-short { display: none; }
    @container (max-width: 39px) {
      .turn-bar-item[data-turn-row="requests"] .turn-bar-label { display: none; }
      .turn-bar-item[data-turn-row="requests"] .turn-bar-short { display: block; }
    }
    .item-row > .dot, .turn-bar-line {
      grid-row: 1 / span 2;
      align-self: stretch;
      width: 2.5px;
      margin: 2px 0;
      border-radius: 99px;
      flex-shrink: 0;
      transition: background-color 0.25s ease, opacity 0.25s ease;
    }
    .turn-bar-line {
      background: rgba(142, 142, 147, 0.42);
      background: color-mix(in srgb, var(--muted-foreground, #8e8e93) 55%, transparent);
    }
    .dot-cached { background: #2b7fff; }
    .dot-uncached { background: #f97316; }
    .dot-meta { background: rgba(142, 142, 147, 0.55); }
    .item-row > .dot { grid-row: 1; }
    .item-k, .item-pct, .turn-bar-val {
      grid-column: 2;
      color: var(--muted-foreground, #8e8e93);
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
      font-size: 13.5px;
      font-weight: 400;
      line-height: 1.25;
    }
    .divider {
      height: 1px;
      background: var(--border, rgba(142, 142, 147, 0.24));
      margin: 8px 0;
    }
    .quota-group {
      margin-bottom: 9px;
    }
    .quota-group:last-child {
      margin-bottom: 0;
    }
    .quota-group-title {
      overflow-wrap: anywhere;
      font-size: 13.5px;
      font-weight: 500;
      color: var(--foreground, #ebebeb);
      color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent);
      margin-bottom: 4px;
    }
    .quota-bucket {
      margin-bottom: 4px;
    }
    .quota-bucket:last-child {
      margin-bottom: 0;
    }
    .quota-line1 {
      display: grid;
      grid-template-columns: 54px minmax(58px, 1fr) var(--quota-mid-w, minmax(46px, auto));
      align-items: center;
      column-gap: 8px;
      font-size: 13.5px;
      font-variant-numeric: tabular-nums;
    }
    .quota-label {
      color: var(--muted-foreground, #8e8e93);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }
    .quota-mid {
      text-align: left;
      justify-self: start;
      color: var(--muted-foreground, #8e8e93);
      white-space: nowrap;
    }
    .quota-right {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 6px;
      color: var(--muted-foreground, #8e8e93);
      white-space: nowrap;
    }
    .settings { display: flex; flex-direction: column; gap: 0; width: 100%; }
    .sidebar-content { padding: 12px 14px; }
    .version-panel { max-width: 1120px; margin: 0 auto 10px; font-size: 12.5px; color: var(--foreground, #ebebeb); container: version / inline-size; --version-link: color-mix(in srgb, #2b7fff 48%, var(--foreground, #ebebeb)); }
    .sidebar-nav:has(.sidebar-tabs:is([data-view="stats"], [data-view="fx"])) + .version-panel .version-line { display: none; }
    .sidebar-nav:has(.sidebar-tabs:is([data-view="stats"], [data-view="fx"])) + .version-panel:not(:has(#version-notice:not([hidden]))) { display: none; }
    .version-line { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 5px; }
    .version-id { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
    #version-number { color: var(--muted-foreground, #a2a2a9); font-variant-numeric: tabular-nums; }
    .version-fork-badge { display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 999px; border: 1px solid color-mix(in srgb, #d4940a 38%, var(--border, #555)); background: color-mix(in srgb, #d4940a 12%, transparent); color: light-dark(#b45309, #e3b341); font-size: 11px; font-weight: 500; line-height: 1.4; white-space: nowrap; }
    .version-fork-badge[hidden] { display: none; }
    .version-controls { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 2px; }
    .version-controls > .pv-swatch { display: inline-flex; align-items: center; gap: 4px; height: 26px; padding: 0 7px; border: 0; border-radius: 6px; background: transparent; color: var(--muted-foreground, #a2a2a9); white-space: nowrap; font-size: 12px; font-weight: 400; line-height: 1; transition: background .12s ease, color .12s ease, opacity .12s ease, transform .08s ease; }
    .version-controls > .pv-swatch:hover:not(:disabled) { background: var(--secondary, #303034); color: var(--foreground, #ebebeb); }
    .version-controls > .pv-swatch:active:not(:disabled) { transform: scale(.97); }
    #version-notify[data-active="false"], #version-capsule[data-active="false"] { opacity: .65; }
    #version-notify::after, #version-capsule::after { content: "✓"; font-size: 12px; font-weight: 600; line-height: 1; }
    #version-notify[data-active="false"]::after, #version-capsule[data-active="false"]::after { content: "×"; font-size: 14px; font-weight: 500; }
    .version-panel button:disabled { opacity: .55; cursor: default; }
    .version-panel :is(button, a):focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .version-feedback { margin: 0; line-height: 1.5; }
    .version-feedback:not(:empty) { margin-top: 5px; }
    .version-fork-warning { margin-top: 7px; padding: 7px 10px; border-radius: 8px; border: 1px solid color-mix(in srgb, #d4940a 42%, var(--border, #555)); background: color-mix(in srgb, #d4940a 12%, var(--card, #222225)); color: var(--foreground, #ebebeb); font-size: 11.5px; line-height: 1.45; }
    .version-fork-warning[hidden] { display: none; }
    .version-notice { margin-top: 7px; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--border, #555); background: var(--card, #222225); }
    .version-notice:is([data-state="check-error"], [data-state="error"]) { border-color: color-mix(in srgb, #ec854d 36%, var(--border, #555)); }
    .version-actions { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 6px; min-height: 26px; }
    .version-icon { display: none; }
    #version-dismiss svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
    .version-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 5px; }
    #version-available { font-size: 12.5px; font-weight: 600; line-height: 1.35; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
    .version-link { color: var(--version-link); font-size: 12px; text-decoration: none; }
    .version-link:hover { text-decoration: underline; text-underline-offset: 2px; }
    .version-notice[data-state="available"] #version-release:not([hidden])::before { content: "("; color: var(--muted-foreground, #a2a2a9); text-decoration: none; }
    .version-notice[data-state="available"] #version-release:not([hidden])::after { content: ")"; color: var(--muted-foreground, #a2a2a9); text-decoration: none; }
    .version-notice:not([data-state="available"]) #version-release:not([hidden]) { flex-basis: 100%; margin-top: 3px; }
    .version-summary { margin: 6px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; max-height: 196px; overflow-y: auto; scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--foreground, #888) 22%, transparent) transparent; }
    .version-summary[hidden] { display: none; }
    .version-summary::-webkit-scrollbar { width: 4px; }
    .version-summary::-webkit-scrollbar-track { background: transparent; }
    .version-summary::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--foreground, #888) 22%, transparent); border-radius: 99px; }
    .version-summary-item { display: flex; flex-direction: column; gap: 2px; font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }
    .version-summary-title { font-weight: 550; color: var(--foreground, #ebebeb); }
    .version-summary-detail { color: var(--muted-foreground, #a2a2a9); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    #version-update, #version-dismiss { place-items: center; border: 0; border-radius: 6px; padding: 0; font: inherit; cursor: pointer; transition: opacity .12s ease, background .12s ease, transform .08s ease; }
    #version-update:not([hidden]), #version-dismiss { display: grid; }
    #version-update { padding: 0 10px; height: 22px; border-radius: 5px; font-size: 12px; line-height: 1; color: var(--background, #141414); background: var(--foreground, #ebebeb); font-weight: 500; white-space: nowrap; }
    #version-update:hover:not(:disabled) { opacity: .86; }
    #version-update:active:not(:disabled) { transform: scale(.97); }
    #version-dismiss { width: 22px; height: 22px; color: var(--muted-foreground, #a2a2a9); background: transparent; }
    #version-dismiss:hover:not(:disabled) { color: inherit; background: var(--secondary, #303034); }
    #version-status { flex-basis: 100%; color: var(--muted-foreground, #a2a2a9); overflow-wrap: anywhere; font-size: 12px; }
    #version-status:not(:empty) { margin-top: 4px; }
    .version-links { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 12px; margin-top: 4px; }
    .version-links:not(:has(:not([hidden]))) { display: none; }
    button.version-link { padding: 0; border: 0; background: transparent; font-family: inherit; line-height: inherit; text-align: start; cursor: pointer; }
    #version-diagnostics:not([hidden]) { display: block; box-sizing: border-box; width: 100%; margin-top: 5px; padding: 5px; color: inherit; background: transparent; border: 1px solid var(--border, #555); border-radius: 5px; resize: vertical; }
    .version-progress { display: none; height: 2px; overflow: hidden; margin-top: 8px; border-radius: 99px; background: color-mix(in srgb, var(--foreground, #ebebeb) 12%, transparent); }
    .version-progress::before { content: ""; display: block; width: 35%; height: 100%; border-radius: inherit; background: var(--muted-foreground, #a2a2a9); animation: version-progress 1.2s ease-in-out infinite alternate; }
    .version-notice:is([data-state="checking"], [data-state="updating"]) .version-progress { display: block; }
    @keyframes version-progress { to { transform: translateX(185%); } }
    @media(prefers-reduced-motion: reduce) { .version-progress::before { animation: none; } }
    @container version (max-width: 278px) {
      #version-update { padding-inline: 10px; }
    }
    @media(pointer:coarse) { .version-controls > .pv-swatch, #version-update, #version-dismiss { min-height: 44px; } #version-dismiss { width: 44px; } .version-link:not([hidden]) { display: inline-flex; align-items: center; min-height: 24px; } }
    .sidebar-view[hidden] { display: none; }
    .sidebar-nav { position: sticky; top: 0; z-index: 20; margin: -12px -14px 10px; padding: 8px 14px; background: var(--background, #141414); border-bottom: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.24)) 65%, transparent); }
    .sidebar-tabs { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: center; max-width: 1120px; margin: 0 auto; padding: 2.5px; border-radius: 7px; background: color-mix(in srgb, var(--foreground, #ebebeb) 6%, var(--background, #141414)); border: 1px solid color-mix(in srgb, var(--foreground, #ebebeb) 10%, transparent); }
    .sidebar-tabs button { position: relative; z-index: 1; min-width: 0; min-height: 26px; padding: 3px 8px; border: 0; border-radius: 5px; background: transparent; color: var(--muted-foreground, #8e8e93); font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; transition: color .15s ease; }
    .sidebar-tabs button[aria-selected="true"] { color: var(--foreground, #ebebeb); font-weight: 600; }
    .sidebar-tabs button:hover { color: var(--foreground, #ebebeb); }
    .sidebar-tabs button:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .sidebar-toggle-track { position: absolute; inset: 2.5px; border-radius: 5px; pointer-events: none; }
    .sidebar-toggle-thumb { display: block; width: calc(100% / 3); height: 100%; border-radius: 5px; background: color-mix(in srgb, var(--foreground, #ebebeb) 14%, var(--background, #141414)); box-shadow: 0 1px 2.5px rgba(0,0,0,.22), inset 0 0 0 1px color-mix(in srgb, var(--foreground, #ebebeb) 14%, transparent); transform: translateX(0); transition: transform .18s cubic-bezier(.22,1,.36,1); }
    .sidebar-tabs[data-view="settings"] .sidebar-toggle-thumb { transform: translateX(100%); }
    .sidebar-tabs[data-view="fx"] .sidebar-toggle-thumb { transform: translateX(200%); }
    @media(prefers-reduced-motion:reduce) { .sidebar-toggle-thumb { transition: none; } }
    @media(pointer:coarse) { .sidebar-tabs button { min-height: 44px; } }
    .nowrap { white-space: nowrap; }
    .settings-scope { display: flex; align-items: center; gap: 7px; margin-top: 12px; padding: 6px 0 4px; font-size: 13px; font-weight: 600; color: var(--foreground, #ebebeb); letter-spacing: .01em; }
    .settings-scope::before { content: ''; width: 3px; height: 13px; border-radius: 2px; background: var(--agy-theme-accent, #3b82f6); flex: none; }
    #sidebar-settings > .settings-scope[data-settings-scope] { cursor: pointer; user-select: none; margin-top: 7px; padding: 5px 8px; border-radius: 6px; font-size: 13px; font-weight: 600; line-height: 1.3; background: color-mix(in srgb, var(--foreground, #ebebeb) 5.5%, var(--background, #141414)); border: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.26)) 60%, transparent); transition: background .12s ease, border-color .12s ease; }
    #sidebar-settings > .settings-scope[data-settings-scope]::before { display: none; }
    #sidebar-settings > .settings-scope[data-settings-scope]:hover { background: color-mix(in srgb, var(--foreground, #ebebeb) 8.5%, var(--background, #141414)); border-color: color-mix(in srgb, var(--border, rgba(142,142,147,.42)) 85%, transparent); }
    #sidebar-settings > .settings-scope[data-settings-scope]:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    #sidebar-settings > .settings-scope[data-settings-scope]::after { content: ''; width: 5px; height: 5px; margin-left: auto; margin-right: 2px; flex: none; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; opacity: .55; transform: translateY(-1px) rotate(45deg); transition: transform .16s ease, opacity .14s ease; }
    #sidebar-settings > .settings-scope[data-settings-scope]:hover::after { opacity: .9; }
    #sidebar-settings > .settings-scope[data-settings-scope][data-collapsed="true"]::after { transform: translateY(0) rotate(-45deg); }
    #sidebar-settings > [data-scope-hidden="true"] { display: none !important; }
    .settings-scope-has-toggles { gap: 10px; }
    .settings-scope-has-toggles > .settings-scope-label { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .settings-scope-has-toggles > .scope-toggles { display: inline-flex; align-items: center; gap: 4px; flex: none; }
    .scope-toggle { display: inline-flex; align-items: center; gap: 3px; height: 18px; padding: 0 5px; border: 0; border-radius: 4px; background: transparent; color: var(--muted-foreground, #a2a2a9); font-family: inherit; font-size: 12px; font-weight: 500; line-height: 1; white-space: nowrap; cursor: pointer; transition: background .12s ease, color .12s ease, opacity .12s ease; }
    .scope-toggle:hover { background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); color: var(--foreground, #ebebeb); opacity: 1; }
    .scope-toggle:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .scope-toggle[data-active="true"] { color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
    .scope-toggle[data-active="true"]::after { content: "✓"; font-size: 11px; font-weight: 600; color: var(--agy-theme-accent, #3b82f6); }
    .scope-toggle[data-active="false"] { opacity: .42; }
    [data-surface-dim="true"] { opacity: .45; }
    @media(prefers-reduced-motion:reduce) { #sidebar-settings > .settings-scope[data-settings-scope]::after { transition: none; } }
    .settings-scope.metric-setting { position: relative; }
    .settings-scope.metric-setting > .setting-head:focus-visible { outline: 2px solid #388bfd; outline-offset: 2px; border-radius: 4px; }
    .settings-scope .metric-help { font-weight: 400; font-size: 12px; letter-spacing: normal; }
    .settings-scope-title { font-size: 13px; font-weight: 600; color: var(--foreground, #ebebeb); }
    .setting-card { position: relative; display: flex; flex-direction: column; gap: 6px; padding: 7px 0; border-top: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.24)) 55%, transparent); background: transparent; }
    .settings > .setting-card:first-child, .settings-scope + .setting-card { border-top: 0; }
    [data-parent-off="true"], .settings-fx[data-native-capsule="true"] > :not(.fx-native-scope) { opacity: .45; }
    [data-parent-off="true"] .setting-check,
    [data-parent-off="true"] input[type="checkbox"] { cursor: not-allowed; }
    .setting-head.setting-pair-head { justify-content: flex-start; gap: 14px; flex-wrap: nowrap; }
    .setting-pair-item { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
    .setting-pair-item .setting-check { flex: 0 1 auto; }
    .metric-setting > .setting-head { justify-content: flex-start; }
    .metric-setting > .setting-head > .setting-check { flex: 0 1 auto; }
    .setting-head.setting-pair-head > .setting-help-dot { margin-left: -8px; }
    .setting-option-card.metric-setting > .setting-head { flex-wrap: wrap; row-gap: 6px; }
    .setting-opts-with-help { display: inline-flex; align-items: center; gap: 6px; }
    .pv-detail-pop { overflow: hidden; max-height: 120px; opacity: 1; margin: 2px 0 6px; transition: max-height .2s ease, opacity .18s ease, margin .2s ease; }
    .pv-detail-pop[data-open="false"] { max-height: 0; opacity: 0; margin: 0; pointer-events: none; }
    .pv-detail-card { padding: 7px 9px; border-radius: 7px; border: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.28)) 70%, transparent); background: color-mix(in srgb, var(--foreground, #ebebeb) 4%, var(--background, #141414)); font-size: 11.5px; color: var(--muted-foreground, #8e8e93); font-variant-numeric: tabular-nums; }
    .setting-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 22px; }
    .setting-head > label, .setting-label { font-size: 13px; color: var(--foreground, #ebebeb); min-width: 0; }
    .setting-lang-label { display: inline-flex; align-items: center; gap: 5px; }
    .setting-lang-label svg { flex-shrink: 0; color: var(--muted-foreground, #8e8e93); }
    .setting-head select { width: auto; min-width: 0; max-width: 56%; margin-left: auto; padding: 3px 7px; font: inherit; font-size: 12px; color: var(--foreground, #ebebeb); background: var(--card, #222225); border: 1px solid var(--border, #444); border-radius: 5px; }
    .setting-check { flex: 1; min-width: 0; display: flex; align-items: center; gap: 7px; cursor: pointer; }
    .setting-check input[type="checkbox"] { appearance: none; -webkit-appearance: none; position: relative; margin: 0; flex-shrink: 0; width: 28px; height: 15px; border-radius: 99px; background: color-mix(in srgb, var(--foreground, #ebebeb) 13%, transparent); border: 1px solid color-mix(in srgb, var(--foreground, #ebebeb) 16%, transparent); cursor: pointer; transition: background .18s ease, border-color .18s ease; }
    .setting-check input[type="checkbox"]::after { content: ""; position: absolute; top: 1.5px; left: 1.5px; width: 10px; height: 10px; border-radius: 50%; background: var(--muted-foreground, #8e8e93); transform: translateX(0); transition: transform .18s cubic-bezier(.22,1,.36,1), background .18s ease; }
    .setting-check input[type="checkbox"]:checked { background: color-mix(in srgb, var(--agy-theme-accent, #3b82f6) 24%, transparent); border-color: color-mix(in srgb, var(--agy-theme-accent, #3b82f6) 65%, transparent); }
    .setting-check input[type="checkbox"]:checked::after { transform: translateX(13px); background: var(--agy-theme-accent, #3b82f6); }
    .setting-check input[type="checkbox"]:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .setting-check > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .setting-sub-check { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; color: var(--muted-foreground, #8e8e93); cursor: pointer; }
    .setting-sub-check input[type="checkbox"] { appearance: none; -webkit-appearance: none; position: relative; margin: 0; flex-shrink: 0; width: 20px; height: 11px; border-radius: 99px; background: color-mix(in srgb, var(--foreground, #ebebeb) 13%, transparent); border: 1px solid color-mix(in srgb, var(--foreground, #ebebeb) 16%, transparent); cursor: pointer; transition: background .18s ease, border-color .18s ease; }
    .setting-sub-check input[type="checkbox"]::after { content: ""; position: absolute; top: 1px; left: 1px; width: 7px; height: 7px; border-radius: 50%; background: var(--muted-foreground, #8e8e93); transform: translateX(0); transition: transform .18s cubic-bezier(.22,1,.36,1), background .18s ease; }
    .setting-sub-check input[type="checkbox"]:checked { background: color-mix(in srgb, var(--agy-theme-accent, #3b82f6) 24%, transparent); border-color: color-mix(in srgb, var(--agy-theme-accent, #3b82f6) 65%, transparent); }
    .setting-sub-check input[type="checkbox"]:checked::after { transform: translateX(9px); background: var(--agy-theme-accent, #3b82f6); }
    .setting-sub-check input[type="checkbox"]:checked + span { color: var(--foreground, #ebebeb); }
    .setting-sub-check input[type="checkbox"]:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .setting-sub-check > span { white-space: nowrap; }
    .setting-help-dot { flex-shrink: 0; width: 15px; height: 15px; padding: 0; border-radius: 50%; border: 1px solid var(--border, rgba(142,142,147,.4)); background: transparent; color: var(--muted-foreground, #8e8e93); font: inherit; font-size: 10.5px; line-height: 13px; text-align: center; cursor: help; }
    .metric-help { position: absolute; bottom: calc(100% + 5px); left: 0; z-index: 10; box-sizing: border-box; width: 100%; max-width: 360px; padding: 10px 12px; border: 1px solid var(--border, #444); border-radius: 6px; background: var(--agy-panel-bg, var(--card, #222225)); color: var(--foreground, #ebebeb); line-height: 1.5; overflow-wrap: anywhere; box-shadow: 0 3px 12px #0003; backdrop-filter: var(--agy-panel-blur, none); visibility: hidden; pointer-events: none; }
    .metric-setting:not([data-help-dismissed]) .setting-head:hover ~ .metric-help,
    .metric-setting:not([data-help-dismissed]):focus-within .metric-help { visibility: visible; }
    .setting-preview { padding: 2px 0 1px; background: transparent; border: 0; font-size: 11.5px; line-height: 1.25; color: var(--muted-foreground, #8e8e93); font-variant-numeric: tabular-nums; overflow: hidden; }
    .pv-svg { width: 11px; height: 11px; flex-shrink: 0; }
    .pv-pill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 5px; background: var(--secondary, rgba(128,128,128,.16)); color: var(--muted-foreground, #8e8e93); white-space: nowrap; }
    /* Same-row clickable block pickers */
    .setting-opts { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
    .setting-option-card:not([data-layout="columns"]) [data-for-layout="columns"],
    .setting-option-card:not([data-layout="rows"]) [data-for-layout="rows"] { display: none; }
    .setting-option-card[data-checked="false"] .setting-opts { opacity: .45; pointer-events: none; }
    .setting-opts-extra { display: inline-flex; }
    .setting-seg { display: inline-flex; flex-shrink: 0; padding: 2px; gap: 2px; border-radius: 6px; background: color-mix(in srgb, var(--foreground, #ebebeb) 6%, transparent); border: 1px solid color-mix(in srgb, var(--foreground, #ebebeb) 12%, transparent); }
    .setting-seg-opt { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 18px; padding: 0; border: 1px solid transparent; border-radius: 4px; background: transparent; color: var(--muted-foreground, #8e8e93); font: inherit; cursor: pointer; transition: background .18s ease, color .18s ease, border-color .18s ease; }
    .setting-seg-opt:hover { color: var(--foreground, #ebebeb); }
    .setting-seg-opt[data-active="true"] { background: color-mix(in srgb, var(--foreground, #ebebeb) 14%, var(--card, #222225)); border-color: color-mix(in srgb, var(--foreground, #ebebeb) 18%, transparent); color: var(--agy-theme-accent, #3b82f6); }
    .setting-seg-opt:focus-visible, .pv-field-toggle:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .pv-detail-pop { display: flex; align-items: stretch; gap: 6px; margin: 2px 0 0; }
    .pv-detail-pop[data-open="false"] { display: none; }
    .pv-detail-rail { display: flex; flex-direction: column; justify-content: center; gap: 4px; flex: none; }
    .pv-detail-rail .setting-seg { flex-direction: column; }
    .pv-detail-pop > .pv-detail-card { flex: 0 1 280px; min-width: 0; }
    .pv-detail-pop[data-layout="rows"] > [data-for-layout="columns"],
    .pv-detail-pop[data-layout="columns"] > [data-for-layout="rows"] { display: none; }
    .pv-fields { display: flex; flex-direction: column; }
    .pv-field-row { display: grid; grid-template-columns: 8px repeat(4, minmax(0, 1fr)) 22px; align-items: center; column-gap: 6px; padding: 1px 0; border-radius: 4px; transition: box-shadow .12s ease; }
    .pv-field-row[draggable="true"] { cursor: grab; }
    .pv-field-row[data-dragging="true"] { opacity: .5; }
    .pv-field-row[data-drop="before"] { box-shadow: inset 0 2px 0 var(--agy-theme-accent, #3b82f6); }
    .pv-field-row[data-drop="after"] { box-shadow: inset 0 -2px 0 var(--agy-theme-accent, #3b82f6); }
    .pv-field-grip { width: 6px; height: 10px; opacity: .55; background-image: radial-gradient(currentColor 1px, transparent 1.2px); background-size: 3px 3.4px; }
    .pv-field-row[data-on="false"] .pv-field-grip { visibility: hidden; }
    .pv-field-cell { min-width: 0; padding-left: 5px; border-left: 2px solid var(--pv-c); line-height: 1.35; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pv-field-row[data-on="false"] .pv-field-cell { border-left-color: transparent; text-decoration: line-through; opacity: .5; }
    .pv-field-toggle { position: relative; justify-self: end; width: 22px; height: 12px; padding: 0; border-radius: 99px; background: color-mix(in srgb, var(--agy-theme-accent, #3b82f6) 24%, transparent); border: 1px solid color-mix(in srgb, var(--agy-theme-accent, #3b82f6) 65%, transparent); cursor: pointer; transition: background .18s ease, border-color .18s ease; }
    .pv-field-toggle::after { content: ""; position: absolute; top: 1px; left: 11px; width: 8px; height: 8px; border-radius: 50%; background: var(--agy-theme-accent, #3b82f6); transition: left .18s cubic-bezier(.22,1,.36,1), background .18s ease; }
    .pv-field-toggle[aria-checked="false"] { background: color-mix(in srgb, var(--foreground, #ebebeb) 13%, transparent); border-color: color-mix(in srgb, var(--foreground, #ebebeb) 16%, transparent); }
    .pv-field-toggle[aria-checked="false"]::after { left: 1px; background: var(--muted-foreground, #8e8e93); }
    .seg-ico { display: inline-flex; width: 11px; height: 9px; }
    .seg-ico > i { background: currentColor; border-radius: 1px; }
    .seg-ico-cols { justify-content: space-between; }
    .seg-ico-cols > i { width: 1.5px; height: 100%; }
    .seg-ico-rows { flex-direction: column; justify-content: space-between; }
    .seg-ico-rows > i { width: 100%; height: 1.5px; }
    .seg-ico-marker { width: 7px; height: 7px; border-radius: 1.5px; background: currentColor; }
    .seg-ico-dot { border-radius: 50%; }
    .pv-live .item-label, .pv-live .item-k, .pv-live .item-pct, .pv-live .turn-bar-label, .pv-live .turn-bar-short, .pv-live .turn-bar-val { font-size: 11.5px; }
    .pv-live .list, .pv-live .turn-bar-list { row-gap: 4px; }
    .pv-pick-inline { display: inline-flex; align-items: center; gap: 5px; margin-left: auto; }
    .pv-swatch { display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-width: 0; min-height: 24px; padding: 2px 7px; border-radius: 5px; border: 1px solid var(--border, rgba(142,142,147,.28)); background: var(--card, #222225); color: var(--muted-foreground, #8e8e93); font: inherit; font-size: 11px; cursor: pointer; transition: border-color .12s ease, color .12s ease; }
    .pv-swatch-icon { min-width: 38px; padding: 2px 10px; }
    .pv-swatch:hover { background: var(--secondary, #303034); color: var(--foreground, #ebebeb); }
    .pv-swatch[data-active="true"] { border-color: var(--agy-theme-accent, #3b82f6); color: var(--foreground, #ebebeb); background: color-mix(in srgb, var(--agy-theme-accent, #3b82f6) 14%, var(--card, #222225)); font-weight: 500; }
    .pv-font-ctrl { display: inline-flex; align-items: center; gap: 5px; margin-left: auto; min-width: 0; max-width: 64%; }
    .pv-font-trigger { display: inline-flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; max-width: 100%; height: 24px; padding: 0 8px; border-radius: 5px; border: 1px solid var(--border, rgba(142,142,147,.28)); background: var(--card, #222225); color: var(--foreground, #ebebeb); font: inherit; font-size: 12px; cursor: pointer; transition: border-color .12s ease, background-color .12s ease; }
    .pv-font-trigger:hover { background: var(--secondary, #303034); }
    .pv-font-trigger[aria-expanded="true"] { border-color: var(--agy-theme-accent, #3b82f6); }
    .pv-font-trigger-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pv-font-chevron { font-size: 10px; color: var(--muted-foreground, #8e8e93); flex: none; transition: transform .15s ease; }
    .pv-font-trigger[aria-expanded="true"] .pv-font-chevron { transform: rotate(180deg); }
    .pv-font-pop { margin-top: 8px; padding: 8px; border-radius: 7px; border: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.28)) 85%, transparent); background: color-mix(in srgb, var(--foreground, #ebebeb) 4%, var(--background, #141414)); display: flex; flex-direction: column; gap: 8px; }
    .pv-font-pop[hidden] { display: none; }
    .pv-font-pop-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
    .pv-font-group { display: flex; flex-direction: column; gap: 4px; }
    .pv-font-sub-label { font-size: 11px; color: var(--muted-foreground, #8e8e93); }
    .pv-font-input { width: 100%; box-sizing: border-box; min-width: 0; padding: 4px 7px; font: inherit; font-size: 12px; color: var(--foreground, #ebebeb); background: var(--card, #222225); border: 1px solid var(--border, #444); border-radius: 5px; user-select: text; }
    .pv-font-input:focus { outline: 2px solid #388bfd; outline-offset: 0; border-color: transparent; }
    .pv-font-presets { display: flex; flex-wrap: wrap; gap: 4px; }
    .pv-font-preset { min-height: 22px; padding: 2px 7px; font-size: 11px; }
    .pv-font-apply { width: 24px; min-width: 24px; min-height: 24px; padding: 0; color: #4ea84e; }
    .pv-ico-layout { display: inline-flex; align-items: flex-end; gap: 2.5px; height: 12px; flex-shrink: 0; }
    .pv-ico-layout i { display: block; width: 5px; border: 1.2px solid currentColor; border-radius: 1.5px; }
    .pv-il-tall { height: 12px; }
    .pv-il-short { height: 7.5px; }
    .pv-ico-density { display: inline-flex; flex-direction: column; justify-content: center; width: 12px; height: 12px; flex-shrink: 0; }
    .pv-ico-density i { display: block; height: 1.5px; width: 100%; background: currentColor; border-radius: 1px; }
    .pv-ico-density i:nth-child(2) { width: 75%; }
    .pv-id-compact { gap: 1.5px; }
    .pv-id-standard { gap: 2.8px; }
    .pv-id-spacious { gap: 4px; }
    .pv-ico-bar { width: 16px; height: 4px; border-radius: 99px; background: rgba(142,142,147,.3); overflow: hidden; flex-shrink: 0; }
    .pv-ico-bar i { display: block; width: 78%; height: 100%; background: #4ea84e; border-radius: inherit; }
    /* Active model highlight: state-driven */
    .pv-active-model { display: flex; flex-direction: column; gap: 4px; padding: 7px 9px; border-radius: 7px; border: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.28)) 70%, transparent); background: color-mix(in srgb, var(--foreground, #ebebeb) 4%, var(--background, #141414)); }
    .pv-qm-row { display: grid; grid-template-columns: 58px 1fr auto; align-items: center; gap: 6px; transition: opacity .2s ease; }
    .pv-qm-name { display: inline-flex; align-items: center; gap: 4px; color: var(--foreground, #ebebeb); font-weight: 500; }
    .pv-qm-dot { width: 4.5px; height: 4.5px; border-radius: 50%; background: #4ea84e; opacity: 0; transform: scale(.5); transition: opacity .2s ease, transform .2s ease; }
    .pv-qm-bar { height: 4px; border-radius: 99px; background: rgba(142,142,147,.24); overflow: hidden; }
    .pv-qm-bar > span { display: block; height: 100%; background: #4ea84e; border-radius: inherit; }
    .pv-qm-pct { font-size: 10.5px; }
    .pv-qm-other { opacity: 1; transition: opacity .2s ease; }
    [data-setting-card="highlightActiveModel"][data-checked="true"] .pv-qm-other { opacity: .38; }
    [data-setting-card="highlightActiveModel"][data-checked="true"] .pv-qm-dot { opacity: 1; transform: scale(1); }
    /* Hide absent quota windows: unchecked shows --%, checked hides --% while keeping 0% */
    .pv-hide-quota { display: flex; align-items: center; gap: 6px; }
    .pv-hq-pill { flex: 0 0 auto; gap: 0; }
    .pv-hq-miss, .pv-hq-zero, .pv-hq-keep { display: inline-flex; align-items: center; gap: 3px; overflow: hidden; white-space: nowrap; }
    .pv-hq-miss { max-width: 56px; opacity: 1; margin-right: 6px; transition: max-width .22s ease, opacity .18s ease, margin-right .22s ease; }
    .pv-hq-zero { margin-right: 6px; color: #ef4444; font-weight: 600; }
    [data-setting-card="hideUnavailableQuota"][data-checked="true"] .pv-hq-miss { max-width: 0; opacity: 0; margin-right: 0; }
    .pv-cache-hit-value { display: inline-flex; align-items: center; gap: 3px; max-width: 110px; opacity: 1; overflow: hidden; white-space: nowrap; transition: max-width .22s ease, opacity .18s ease; }
    [data-setting-card="showCacheHitInFooter"][data-checked="false"] .pv-cache-hit-value { max-width: 0; opacity: 0; }
    [data-setting-card="showRequestMetrics"] .setting-preview { max-height: 68px; opacity: 1; transition: max-height .22s ease, opacity .18s ease, padding .22s ease; }
    [data-setting-card="showRequestMetrics"][data-checked="false"] .setting-preview { max-height: 0; opacity: 0; padding-top: 0; padding-bottom: 0; }
    .pv-req-line { display: flex; flex-direction: column; gap: 4px; }
    .pv-req-pill.pv-req-box { flex-direction: column; align-items: stretch; gap: 4px; padding: 5px 8px; }
    .pv-req-top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; width: 100%; }
    .pv-req-avg { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; width: 100%; font-size: 11px; color: var(--muted-foreground, #8e8e93); max-height: 20px; opacity: 1; overflow: hidden; transition: max-height .18s ease, opacity .15s ease; }
    [data-setting-card="showRequestMetrics"]:has([data-setting-card="showAvgTps"][data-checked="false"]) .pv-req-box { gap: 0; }
    [data-setting-card="showRequestMetrics"]:has([data-setting-card="showAvgTps"][data-checked="false"]) .pv-req-avg { max-height: 0; opacity: 0; }
    .pv-comp-seg { display: inline-block; max-width: 52px; opacity: 1; margin-right: 4px; overflow: hidden; white-space: nowrap; color: var(--muted-foreground, #8e8e93); transition: max-width .22s ease, opacity .18s ease, margin-right .22s ease; }
    [data-setting-card="showCompactionCount"][data-checked="false"] .pv-comp-seg { max-width: 0; opacity: 0; margin-right: 0; }
    [data-setting-card="showConversationUsage"] .setting-preview { max-height: 64px; opacity: 1; transition: max-height .22s ease, opacity .18s ease, padding .22s ease; }
    [data-setting-card="showConversationUsage"][data-checked="false"] .setting-preview { max-height: 0; opacity: 0; padding-top: 0; padding-bottom: 0; }
    /* Cache expiry alert: unchecked all neutral, checked 3m+ yellow icon, 4m+ red icon */
    .setting-thresholds { display: inline-flex; align-items: center; gap: 5px; min-width: 0; flex-shrink: 0; transition: opacity .18s ease; }
    .setting-threshold-card[data-checked="false"] .setting-thresholds { opacity: .42; pointer-events: none; }
    .pv-threshold-row { display: flex; align-items: center; justify-content: flex-start; gap: 8px; min-height: 22px; }
    .pv-threshold-row .setting-preview { padding-left: 0; }
    .setting-threshold-card:not([data-editing="true"]) .setting-thresholds { display: none; }
    .setting-threshold-card[data-editing="true"] .setting-preview { display: none; }
    .pv-edit-btn { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--muted-foreground, #8e8e93); cursor: pointer; flex: none; transition: color .15s ease, background-color .15s ease; }
    .pv-edit-btn:hover { color: var(--foreground, #ebebeb); background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); }
    .setting-threshold-card[data-editing="true"] .pv-edit-btn { color: var(--agy-theme-accent, #3b82f6); }
    .setting-threshold-card[data-checked="false"] .pv-edit-btn { opacity: .42; pointer-events: none; }
    .setting-num { display: inline-flex; align-items: center; gap: 3px; height: 19px; padding: 0 5px; border-radius: 5px; background: color-mix(in srgb, var(--foreground, #ebebeb) 6%, transparent); border: 1px solid color-mix(in srgb, var(--foreground, #ebebeb) 12%, transparent); font-size: 11px; line-height: 1; color: var(--muted-foreground, #8e8e93); font-variant-numeric: tabular-nums; transition: border-color .15s ease, background .15s ease; }
    .setting-num:focus-within { border-color: var(--agy-theme-accent, #3b82f6); background: color-mix(in srgb, var(--foreground, #ebebeb) 9%, var(--card, #222225)); }
    .setting-num-dot { width: 5px; height: 5px; border-radius: 50%; flex-shrink: 0; }
    .setting-num-warn { background: #d4940a; }
    .setting-num-cold { background: #e06c75; }
    .setting-num input[type="number"] { width: calc(var(--digits, 1) * 1ch + 2px); min-width: 1ch; max-width: 4ch; padding: 0; border: 0; background: transparent; color: var(--foreground, #ebebeb); font: inherit; text-align: right; outline: none; appearance: textfield; -moz-appearance: textfield; }
    .setting-num input[type="number"]::-webkit-inner-spin-button,
    .setting-num input[type="number"]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
    .setting-num-unit { opacity: .75; }
    .pv-cache-warn { display: flex; align-items: center; gap: 6px; }
    .pv-cache-warn .pv-pill { flex: 0 0 auto; }
    .pv-cache-warn .pv-svg { transition: color .18s ease; }
    [data-setting-card="showCacheWarnings"][data-checked="true"] .pv-ca-2 .pv-svg { color: #d4940a; }
    [data-setting-card="showCacheWarnings"][data-checked="true"] .pv-ca-3 .pv-svg { color: #e06c75; }
    /* Context warning colors: normal stays neutral; only 75% / 90% change color. */
    .pv-ctx-warn { display: flex; align-items: center; gap: 6px; }
    .pv-ctx-warn .pv-pill { flex: 0 0 auto; }
    .pv-cw-val { color: var(--muted-foreground, #8e8e93); font-weight: 400; transition: color .18s ease; }
    [data-setting-card="showContextWarnings"][data-checked="true"] .pv-cw-2 .pv-cw-val { color: #d4940a; font-weight: 600; }
    [data-setting-card="showContextWarnings"][data-checked="true"] .pv-cw-3 .pv-cw-val { color: #e06c75; font-weight: 600; }
    /* Request failure capsule: unchecked hides 3rd error pill, checked shows it */
    .pv-err-strip, .pv-queue-strip, .pv-subagent-strip { display: flex; align-items: center; gap: 6px; }
    .pv-err-strip .pv-pill, .pv-queue-strip .pv-pill, .pv-subagent-strip .pv-pill { flex: 0 0 auto; }
    .pv-pill-err { color: #e06c75; background: rgba(224,108,117,.14); font-weight: 600; max-width: 120px; opacity: 1; overflow: hidden; transition: max-width .22s ease, opacity .18s ease, padding .22s ease; }
    [data-setting-card="showRequestErrors"][data-checked="false"] .pv-pill-err { max-width: 0; opacity: 0; padding-left: 0; padding-right: 0; }
    .pv-pill-queue, .pv-pill-subagent { color: light-dark(#d97706, #d4940a); background: rgba(212,148,10,.14); font-weight: 600; max-width: 140px; opacity: 1; overflow: hidden; transition: max-width .22s ease, opacity .18s ease, padding .22s ease; }
    [data-setting-card="showQueueWarnings"][data-checked="false"] .pv-pill-queue,
    [data-setting-card="showSubagentAlerts"][data-checked="false"] .pv-pill-subagent { max-width: 0; opacity: 0; padding-left: 0; padding-right: 0; }
    .pv-req-line { display: flex; }
    .pv-req-pill { flex: 1; display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 4px 8px; transition: opacity .18s ease; }
    .pv-req-pill b { font-weight: 500; color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
    [data-setting-card="showRequestMetrics"][data-checked="false"] .pv-req-pill { opacity: .38; }
    /* Speed breathing & cooldown */
    .pv-speed-cap { display: flex; align-items: center; }
    .pv-speed-cap .pv-pill { gap: 5px; }
    .pv-sc-val { display: inline-flex; align-items: center; gap: 4px; max-width: 90px; opacity: 1; overflow: hidden; white-space: nowrap; transition: max-width .22s ease, opacity .18s ease, margin .22s ease; }
    [data-setting-card="showSpeed"][data-checked="false"] .pv-sc-val { max-width: 0; opacity: 0; margin-left: -5px; }
    .pv-sc-val .pv-sa-dot { display: none; }
    [data-setting-card="showSpeed"][data-speed-fx="true"] .pv-sc-val { color: light-dark(#16a34a, #4ea84e); font-weight: 600; }
    [data-setting-card="showSpeed"][data-speed-fx="true"] .pv-sc-val .pv-sa-dot { display: inline-block; }
    .pv-sa-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; flex-shrink: 0; animation: dk-speed-breathe 1.2s ease-in-out infinite; }
    [data-setting-card="showSpeed"][data-speed-fx="true"]:hover .pv-sc-val,
    [data-setting-card="showSpeed"][data-speed-fx="true"]:focus-within .pv-sc-val { animation: pv-speed-lifecycle 3.6s ease-in-out infinite; }
    @keyframes dk-speed-breathe { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .35; transform: scale(.78); } }
    @keyframes pv-speed-lifecycle { 0%,60% { color: light-dark(#16a34a, #4ea84e); } 75%,95% { color: var(--muted-foreground, #8e8e93); } 100% { color: light-dark(#16a34a, #4ea84e); } }
    @media (prefers-reduced-motion: reduce) {
      .setting-card *, .setting-card *::before, .setting-card *::after { animation: none !important; transition: none !important; }
    }
    .quota-meter { display: inline-block; flex: 1; min-width: 20px; max-width: none; height: 4px; background: rgba(142,142,147,.24); border-radius: 99px; overflow: hidden; }
    .quota-meter > span { display: block; height: 100%; border-radius: inherit; }
    .generation-block { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--border, rgba(142,142,147,.24)); color: var(--muted-foreground, #8e8e93); font-variant-numeric: tabular-nums; }
    .generation-grid { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 5px 10px; align-items: baseline; }
    .generation-row { display: inline-flex; align-items: baseline; gap: 4px; min-width: 0; font-size: 13.5px; font-weight: 400; color: var(--muted-foreground, #8e8e93); }
    [data-generation-row="speed"] { justify-self: end; }
    .generation-row > :first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .generation-row > :last-child { flex-shrink: 0; white-space: nowrap; font-weight: 500; color: var(--foreground, #ebebeb); color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
    [data-generation-row="timing"] > :last-child { font-weight: 400; color: var(--muted-foreground, #8e8e93); }
    .generation-heading { margin-bottom: 8px; font-size: 13.5px; font-weight: 500; color: var(--foreground, #ebebeb); color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
    .generation-row[hidden], [data-generation-group][hidden] { display: none; }
    .panel .list { row-gap: var(--agy-row-gap); }
    .panel .quota-group { margin: 0; min-width: 0; }
    .panel .quota-group-title { margin-bottom: var(--agy-row-gap); }
    .panel .quota-bucket { margin-bottom: var(--agy-row-gap); }
    .panel .quota-bucket:last-child { margin-bottom: 0; }
    .panel .generation-block { margin-top: var(--agy-section-gap); padding-top: var(--agy-section-gap); }
    .panel [data-generation-block]:not([hidden]) + [data-turn-metrics-block] { border-top: 0; padding-top: 0; margin-top: var(--agy-section-gap); }
    .panel .generation-grid { row-gap: var(--agy-row-gap); }
    .panel .generation-heading { margin-bottom: var(--agy-row-gap); }
    body[data-quota-indicator="bar"] .quota-right { min-width: 0; justify-content: flex-start; }
    body[data-quota-indicator="bar"] .quota-right > span:first-child { min-width: 34px; text-align: right; }
    body[data-quota-indicator="bar"] .quota-line1 { grid-template-columns: 54px minmax(0, 1fr) var(--quota-mid-w, minmax(46px, auto)); }
    body[data-language^="zh"] .quota-line1 { grid-template-columns: 42px minmax(58px, 1fr) var(--quota-mid-w, minmax(46px, auto)); }
    body[data-language^="zh"][data-quota-indicator="bar"] .quota-line1 { grid-template-columns: 42px minmax(0, 1fr) var(--quota-mid-w, minmax(46px, auto)); }
    .quota-group:not(:has(.quota-mid:not(:empty))) .quota-line1 { grid-template-columns: 54px minmax(0, 1fr); }
    body[data-language^="zh"] .quota-group:not(:has(.quota-mid:not(:empty))) .quota-line1 { grid-template-columns: 42px minmax(0, 1fr); }
    .quota-group:not(:has(.quota-mid:not(:empty))) .quota-mid { display: none; }
    /* Optional usage history below the statistics: hidden, unread and unfetched while it is off. */
    .stats-usage { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr)); align-items: start; gap: calc(var(--agy-section-gap, 6px) + 6px); min-width: 0; margin-top: var(--agy-section-gap, 6px); padding-top: calc(var(--agy-section-gap, 6px) + 2px); border-top: 1px solid var(--border, rgba(142, 142, 147, 0.24)); }
    .stats-usage[hidden], .usage-block[hidden] { display: none; }
    .usage-block { display: flex; flex-direction: column; gap: var(--agy-section-gap, 6px); min-width: 0; container-type: inline-size; container-name: usage; font-variant-numeric: tabular-nums; }
    .usage-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .usage-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; color: var(--foreground, #ebebeb); color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
    .usage-seg { display: inline-flex; flex-shrink: 0; gap: 2px; padding: 2px; border-radius: 6px; background: color-mix(in srgb, var(--foreground, #ebebeb) 6%, transparent); border: 1px solid color-mix(in srgb, var(--foreground, #ebebeb) 12%, transparent); }
    .usage-seg button { padding: 1px 7px; border: 0; border-radius: 4px; background: transparent; color: var(--muted-foreground, #8e8e93); font: inherit; font-size: 11.5px; cursor: pointer; }
    .usage-seg button:hover, .usage-seg button[aria-pressed="true"] { color: var(--foreground, #ebebeb); }
    .usage-seg button[aria-pressed="true"] { background: color-mix(in srgb, var(--foreground, #ebebeb) 14%, var(--card, #222225)); }
    .usage-seg button:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .usage-note, .usage-foot, .usage-total > span { font-size: 11.5px; color: var(--muted-foreground, #8e8e93); }
    .usage-totals { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
    .usage-total { display: flex; flex-direction: column; min-width: 0; }
    .usage-total > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .usage-total > b { overflow: hidden; text-overflow: ellipsis; font-weight: 500; white-space: nowrap; color: var(--foreground, #ebebeb); color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
    /* One column per week, newest on the right; a block too narrow for a year drops the oldest weeks. */
    .usage-heat { --usage-cell: 10px; display: flex; justify-content: flex-end; gap: 2px; width: fit-content; max-width: 100%; padding: 14px 2px 2px 2px; overflow: hidden; }
    .usage-heat-col { position: relative; flex: none; display: flex; flex-direction: column; gap: 2px; }
    .usage-heat-month { position: absolute; left: 0; top: -14px; font-size: 10px; line-height: 12px; white-space: nowrap; color: var(--muted-foreground, #8e8e93); }
    .usage-heat-col:nth-last-child(-n+2) .usage-heat-month { left: auto; right: 0; }
    .usage-cell { display: block; flex: none; width: var(--usage-cell, 8px); height: var(--usage-cell, 8px); border-radius: 2px; background: color-mix(in srgb, var(--foreground, #ebebeb) 9%, transparent); }
    .usage-heat[data-scale="week"] .usage-cell { height: calc(7 * var(--usage-cell) + 12px); }
    .usage-cell[data-level="1"] { background: color-mix(in srgb, #388bfd 30%, transparent); }
    .usage-cell[data-level="2"] { background: color-mix(in srgb, #388bfd 52%, transparent); }
    .usage-cell[data-level="3"] { background: color-mix(in srgb, #388bfd 76%, transparent); }
    .usage-cell[data-level="4"] { background: #388bfd; }
    .usage-cell[data-future] { visibility: hidden; }
    @container usage (width < 634px) { .usage-heat-col:nth-last-child(n+40) { display: none; } }
    @container usage (width < 466px) { .usage-heat-col:nth-last-child(n+27) { display: none; } }
    @container usage (width < 310px) { .usage-heat-col:nth-last-child(n+22) { display: none; } }
    @container usage (width < 250px) { .usage-heat-col:nth-last-child(n+18) { display: none; } }
    @container usage (width < 202px) { .usage-heat-col:nth-last-child(n+14) { display: none; } }
    .usage-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .usage-foot > :first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .usage-legend { display: inline-flex; flex-shrink: 0; align-items: center; gap: 3px; }
    .usage-nav { display: flex; align-items: center; gap: 4px; min-height: 20px; font-size: 11.5px; color: var(--muted-foreground, #8e8e93); }
    .usage-nav button[data-usage-shift], .usage-nav button[data-qh-shift] { flex: none; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; font-size: 14px; line-height: 1; cursor: pointer; }
    .usage-nav button[data-usage-shift]:hover:enabled, .usage-nav button[data-qh-shift]:hover:enabled { color: var(--foreground, #ebebeb); background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); }
    .usage-nav button[data-usage-shift]:disabled, .usage-nav button[data-qh-shift]:disabled { opacity: .35; cursor: default; }
    .usage-nav button[data-usage-shift]:focus-visible, .usage-nav button[data-qh-shift]:focus-visible { outline: 2px solid var(--agy-theme-accent, #3b82f6); outline-offset: 1px; }
    .usage-range { flex: 0 1 auto; min-width: 0; display: inline-flex; align-items: center; height: 20px; padding: 0 5px; font-size: 11.5px; line-height: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    button.usage-range { gap: 3px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; cursor: pointer; transition: background .1s ease, color .1s ease; }
    button.usage-range:hover, button.usage-range[aria-expanded="true"] { color: var(--foreground, #ebebeb); background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); }
    button.usage-range:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .usage-range-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .usage-range-caret { flex: none; font-size: 9px; opacity: .7; transition: transform .14s ease; }
    .usage-range[aria-expanded="true"] .usage-range-caret { transform: rotate(180deg); }
    .usage-calendar { position: fixed; top: 0; left: 0; z-index: 65; box-sizing: border-box; width: 224px; max-width: calc(100vw - 16px); padding: 8px; border-radius: 8px; border: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.32)) 90%, transparent); background: var(--agy-panel-bg, color-mix(in srgb, var(--card, #222225) 97%, var(--background, #141414))); color: var(--foreground, #ebebeb); box-shadow: 0 8px 24px rgba(0, 0, 0, .38), 0 1px 3px rgba(0, 0, 0, .22); font-size: 11.5px; font-variant-numeric: tabular-nums; backdrop-filter: var(--agy-panel-blur, blur(8px)); -webkit-backdrop-filter: var(--agy-panel-blur, blur(8px)); }
    .usage-calendar[hidden] { display: none; }
    .usage-cal-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px; }
    .usage-cal-title { font-weight: 600; font-size: 12px; color: var(--foreground, #ebebeb); }
    .usage-cal-nav { flex: none; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: var(--muted-foreground, #8e8e93); font: inherit; font-size: 14px; line-height: 1; cursor: pointer; }
    .usage-cal-nav:hover:enabled { color: var(--foreground, #ebebeb); background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); }
    .usage-cal-nav:disabled { opacity: .3; cursor: default; }
    .usage-cal-weekdays { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; margin-bottom: 3px; text-align: center; font-size: 10px; color: var(--muted-foreground, #8e8e93); }
    .usage-cal-days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
    .usage-cal-months { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
    .usage-cal-cell { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 26px; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--foreground, #ebebeb); font: inherit; font-size: 11px; line-height: 1; cursor: pointer; }
    .usage-cal-month { height: 30px; font-size: 11.5px; }
    .usage-cal-cell:hover:enabled { background: color-mix(in srgb, var(--foreground, #ebebeb) 10%, transparent); }
    .usage-cal-cell[data-outside] { color: var(--muted-foreground, #8e8e93); opacity: .55; }
    .usage-cal-cell[data-in-range] { background: color-mix(in srgb, #388bfd 16%, transparent); }
    .usage-cal-cell[data-today] { box-shadow: inset 0 0 0 1px color-mix(in srgb, #388bfd 65%, transparent); }
    .usage-cal-cell[data-selected] { background: #388bfd; color: #fff; font-weight: 600; opacity: 1; }
    .usage-cal-cell:disabled { opacity: .28; cursor: default; }
    .usage-cal-cell:focus-visible, .usage-cal-nav:focus-visible, .usage-cal-today:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .usage-cal-dot { width: 4px; height: 4px; border-radius: 50%; background: #388bfd; margin-top: 2px; flex: none; }
    .usage-cal-cell[data-selected] .usage-cal-dot { background: #fff; }
    .usage-cal-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; padding-top: 6px; border-top: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.24)) 70%, transparent); font-size: 10.5px; color: var(--muted-foreground, #8e8e93); }
    .usage-cal-legend { display: inline-flex; align-items: center; gap: 4px; }
    .usage-cal-legend .usage-cal-dot { margin-top: 0; }
    .usage-cal-today { padding: 2px 6px; border: 0; border-radius: 4px; background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); color: var(--foreground, #ebebeb); font: inherit; font-size: 10.5px; cursor: pointer; }
    .usage-cal-today:hover:enabled { background: color-mix(in srgb, var(--foreground, #ebebeb) 14%, transparent); }
    .usage-cal-today:disabled { opacity: .35; cursor: default; }
    .usage-nav-total { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; margin-left: auto; white-space: nowrap; color: var(--foreground, #ebebeb); color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
    /* A bar is a column: free space, then the stack, sharing the height by tokens. Its label hangs below. */
    .usage-bars { display: flex; gap: 3px; height: 72px; margin-bottom: 14px; border-bottom: 1px solid var(--border, rgba(142, 142, 147, 0.24)); }
    .usage-bar { position: relative; flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; }
    .usage-bar-stack { display: flex; flex-direction: column-reverse; width: 100%; max-width: 16px; min-height: 2px; border-radius: 2px 2px 0 0; overflow: hidden; }
    .usage-bar-x { position: absolute; top: 100%; left: 50%; transform: translateX(-50%); font-size: 9.5px; line-height: 14px; white-space: nowrap; color: var(--muted-foreground, #8e8e93); }
    .usage-models { display: flex; flex-direction: column; gap: var(--agy-row-gap, 4px); }
    .usage-model { display: grid; grid-template-columns: 10px minmax(0, 1fr) auto auto; align-items: center; column-gap: 8px; }
    .usage-dot { width: 10px; height: 10px; border-radius: 3px; }
    .usage-model-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .usage-model-share { min-width: 30px; text-align: right; color: var(--muted-foreground, #8e8e93); }
    .usage-model-tokens { min-width: 40px; text-align: right; white-space: nowrap; font-weight: 500; color: var(--foreground, #ebebeb); color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
    .usage-title[data-usage-tip] { cursor: help; }
    .usage-total[data-usage-tip], .usage-model[data-usage-tip], .usage-nav-total[data-usage-tip] { border-radius: 4px; transition: background .1s ease; }
    .usage-total[data-usage-tip]:hover, .usage-total[data-usage-tip][data-tip-active],
    .usage-model[data-usage-tip]:hover, .usage-model[data-usage-tip][data-tip-active],
    .usage-nav-total[data-usage-tip]:hover, .usage-nav-total[data-usage-tip][data-tip-active] { background: color-mix(in srgb, var(--foreground, #ebebeb) 6%, transparent); }
    .usage-cell[data-usage-tip] { transition: box-shadow .1s ease; }
    .usage-cell[data-usage-tip]:hover, .usage-cell[data-usage-tip][data-tip-active] { position: relative; z-index: 1; box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--foreground, #ebebeb) 72%, transparent); }
    .usage-bar[data-usage-tip] { border-radius: 3px 3px 0 0; transition: background .1s ease; }
    .usage-bar[data-usage-tip]:hover, .usage-bar[data-usage-tip][data-tip-active] { background: color-mix(in srgb, var(--foreground, #ebebeb) 7%, transparent); }
    .usage-bar[data-usage-tip]:hover .usage-bar-stack, .usage-bar[data-usage-tip][data-tip-active] .usage-bar-stack { filter: brightness(1.12); }
    .usage-tooltip { position: fixed; top: 0; left: 0; z-index: 60; pointer-events: none; box-sizing: border-box; width: max-content; max-width: min(296px, calc(100vw - 16px)); padding: 8px 10px; border-radius: 8px; border: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.32)) 90%, transparent); background: var(--agy-panel-bg, color-mix(in srgb, var(--card, #222225) 96%, var(--background, #141414))); color: var(--foreground, #ebebeb); box-shadow: 0 6px 20px rgba(0, 0, 0, .38), 0 1px 3px rgba(0, 0, 0, .22); font-size: 11.5px; line-height: 1.45; font-variant-numeric: tabular-nums; backdrop-filter: var(--agy-panel-blur, blur(8px)); -webkit-backdrop-filter: var(--agy-panel-blur, blur(8px)); }
    body[data-panel-contrast="dark"] :is(.usage-calendar, .usage-tooltip, .metric-help) { --background: #141414; --card: #222225; --popover: #141414; --foreground: #ebebeb; --muted-foreground: #a1a1aa; --border: rgba(255, 255, 255, 0.14); }
    body[data-panel-contrast="light"] :is(.usage-calendar, .usage-tooltip, .metric-help) { --background: #ffffff; --card: #f4f4f5; --popover: #ffffff; --foreground: #18181b; --muted-foreground: #71717a; --border: rgba(20, 24, 32, 0.12); }
    .usage-tooltip.is-plain { padding: 6px 8px; border-radius: 7px; font-size: 11px; line-height: 1.4; box-shadow: 0 4px 14px rgba(0, 0, 0, .28), 0 1px 2px rgba(0, 0, 0, .18); }
    .usage-tooltip[hidden] { display: none; }
    .usage-tip-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
    .usage-tip-title { font-weight: 600; color: var(--foreground, #ebebeb); white-space: nowrap; }
    .usage-tip-meta { font-size: 11px; color: var(--muted-foreground, #8e8e93); white-space: nowrap; }
    .usage-tip-total { margin-top: 2px; font-size: 12.5px; font-weight: 600; color: var(--foreground, #ebebeb); }
    .usage-tip-rows { display: flex; flex-direction: column; gap: 2px; margin-top: 6px; padding-top: 6px; border-top: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.24)) 70%, transparent); }
    .usage-tip-rows:first-child { margin-top: 0; padding-top: 0; border-top: 0; }
    .usage-tip-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .usage-tip-k { display: inline-flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted-foreground, #8e8e93); }
    .usage-tip-dot { width: 7px; height: 7px; border-radius: 2px; flex: none; }
    .usage-tip-v { flex: none; font-weight: 500; color: color-mix(in srgb, var(--foreground, #ebebeb) 92%, transparent); white-space: nowrap; }
    .usage-tip-foot { margin-top: 6px; padding-top: 5px; border-top: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.24)) 70%, transparent); font-size: 10.5px; color: var(--muted-foreground, #8e8e93); overflow-wrap: anywhere; }
    .usage-tip-prose { color: color-mix(in srgb, var(--foreground, #ebebeb) 90%, transparent); overflow-wrap: anywhere; }
    ${QUOTA_HISTORY_CSS}
    @container stats (width < 420px) {
      .usage-block:not([hidden]) ~ .usage-block:not([hidden]) { padding-top: calc(var(--agy-section-gap, 6px) + 2px); border-top: 1px solid var(--border, rgba(142, 142, 147, 0.24)); }
    }
    @container stats (min-width: 420px) {
      .stats-layout {
        gap: calc(var(--agy-section-gap, 6px) + 6px);
      }
      .stats-context,
      .panel .quota-group,
      .usage-block {
        padding: calc(var(--agy-pad-y, 8px) + 2px) calc(var(--agy-pad-x, 10px) + 2px);
        border-radius: 8px;
        border: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.24)) 72%, transparent);
        background: color-mix(in srgb, var(--foreground, #ebebeb) 3%, transparent);
      }
      .divider {
        display: none;
      }
      .stats-usage {
        margin-top: 0;
        padding-top: 0;
        border-top: 0;
      }
      .stats-quota {
        grid-template-columns: repeat(auto-fit, minmax(195px, 1fr));
        gap: calc(var(--agy-section-gap, 6px) + 4px);
      }
    }
    @container stats (min-width: 540px) {
      .stats-layout {
        grid-template-columns: clamp(250px, 36%, 350px) minmax(0, 1fr);
        align-items: start;
      }
      .stats-layout:has(> #quota-root:empty) {
        grid-template-columns: minmax(0, 380px);
        justify-content: center;
      }
      .stats-quota {
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      }
    }
    body:not([data-context-layout="rows"]) .item-pct { display: none; }
    body[data-column-percent="true"]:not([data-context-layout="rows"]) .item-pct { display: block; }
    body[data-column-label="false"]:not([data-context-layout="rows"]) .item-label,
    body[data-column-value="false"]:not([data-context-layout="rows"]) .item-k { display: none; }
    body[data-context-layout="rows"] .list { grid-template-columns: auto minmax(0, 1fr) auto auto; column-gap: 8px; align-items: center; }
    body[data-context-layout="rows"] .item-row,
    body[data-turn-layout="rows"] .turn-bar-item { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; }
    body[data-context-layout="rows"] .item-body { grid-column: 2 / -1; display: grid; grid-template-columns: subgrid; align-items: center; }
    body[data-context-layout="rows"] .item-label { grid-column: 1; grid-row: 1; }
    body[data-context-layout="rows"] .item-pct { grid-column: 2; grid-row: 1; justify-self: end; }
    body[data-context-layout="rows"] .item-k { grid-column: 3; grid-row: 1; justify-self: end; }
    body[data-turn-layout="rows"] .turn-bar-list { grid-template-columns: auto minmax(0, 1fr) auto; column-gap: 8px; row-gap: var(--agy-row-gap); align-items: center; }
    body[data-turn-layout="rows"] .turn-bar-label { grid-column: 2; grid-row: 1; display: block; }
    body[data-turn-layout="rows"] .turn-bar-short { display: none; }
    body[data-turn-layout="rows"] .turn-bar-item[data-turn-row="requests"] { container-type: normal; }
    body[data-context-layout="rows"] .item-pct { margin-right: 4px; }
    body[data-turn-layout="rows"] .turn-bar-val { grid-column: 3; grid-row: 1; justify-self: end; }
    body[data-context-layout="rows"] .item-row > .dot,
    body[data-turn-layout="rows"] .turn-bar-line { grid-column: 1; grid-row: 1; align-self: center; width: 10px; height: 10px; margin: 0; border-radius: 3px; }
    body[data-context-marker="dot"][data-context-layout="rows"] .item-row > .dot,
    body[data-turn-marker="dot"][data-turn-layout="rows"] .turn-bar-line { border-radius: 50%; }
    body[data-show-context-breakdown="false"] .panel .list { display: none; }
    .panel[data-context-estimated] :is(.cache-bar, .list) { display: none; }
    .item-label { order: var(--agy-order-label, 0); }
    .item-k { order: var(--agy-order-value, 1); }
    .item-pct { order: var(--agy-order-percent, 2); }
    body[data-label-case="lowercase"] .panel .cache-left,
    body[data-label-case="lowercase"] .panel .used-pct,
    body[data-label-case="lowercase"] .panel .item-label,
    body[data-label-case="lowercase"] .panel .turn-bar-label,
    body[data-label-case="lowercase"] .panel .turn-bar-short,
    body[data-label-case="lowercase"] .panel .usage-title,
    body[data-label-case="lowercase"] .panel .usage-seg button,
    body[data-label-case="lowercase"] .panel .usage-total > span,
    body[data-label-case="lowercase"] .panel .usage-legend,
    body[data-label-case="lowercase"] .panel .quota-label { text-transform: lowercase; }
    .cdp-notice { max-width: 1120px; margin: 0 auto 10px; padding: 8px 10px; border-radius: 7px; border: 1px solid color-mix(in srgb, #e0a030 45%, transparent); background: color-mix(in srgb, #e0a030 8%, var(--background, #141414)); font-size: 12px; color: var(--muted-foreground, #8e8e93); }
    #health-code { text-align: end; font-size: 12px; color: var(--muted-foreground, #8e8e93); }
    #sidebar-stats[data-stale="true"] .stats-layout { opacity: .75; }
    #sidebar-stats[data-context-pending] .stats-layout { visibility: hidden; }
    .cdp-notice[hidden] { display: none; }
    .cdp-notice-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; margin-bottom: 3px; }
    .cdp-notice-title { font-weight: 600; color: var(--foreground, #ebebeb); min-width: 0; }
    #cdp-notice-dismiss { display: grid; place-items: center; flex-shrink: 0; width: 22px; height: 22px; margin: -2px -2px 0 0; border: 0; border-radius: 5px; padding: 0; color: var(--muted-foreground, #8e8e93); background: transparent; cursor: pointer; }
    #cdp-notice-dismiss[hidden] { display: none; }
    #cdp-notice-dismiss:hover { color: var(--foreground, #ebebeb); background: color-mix(in srgb, var(--foreground, #ebebeb) 10%, transparent); }
    #cdp-notice-dismiss svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
    @media(pointer:coarse) { #cdp-notice-dismiss { width: 44px; height: 44px; margin: -8px -8px 0 0; } }
    .cdp-notice p { margin: 0 0 4px; }
    .cdp-notice-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 5px 0; }
    .cdp-notice-actions[hidden] { display: none; }
    .cdp-fix-btn { padding: 3px 9px; border-radius: 5px; border: 1px solid color-mix(in srgb, #e0a030 55%, transparent); background: color-mix(in srgb, #e0a030 16%, var(--card, #222225)); color: var(--foreground, #ebebeb); font: inherit; font-size: 11.5px; font-weight: 500; cursor: pointer; }
    .cdp-fix-btn:hover:not(:disabled) { background: color-mix(in srgb, #e0a030 24%, var(--card, #222225)); }
    .cdp-fix-btn:disabled { opacity: .6; cursor: wait; }
    .cdp-fix-status { font-size: 11.5px; color: var(--foreground, #ebebeb); }
    .cdp-fix-status:empty { display: none; }
    .cdp-notice summary { cursor: pointer; color: var(--foreground, #ebebeb); }
    .cdp-notice ol { margin: 5px 0 0; padding-left: 18px; display: grid; gap: 4px; }
    .cdp-notice code, .metric-help code { user-select: text; font-family: ui-monospace, Consolas, monospace; font-size: 11px; padding: 0 3px; border-radius: 3px; background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); color: var(--foreground, #ebebeb); box-decoration-break: clone; -webkit-box-decoration-break: clone; }
    .cdp-notice code { word-break: break-all; }
    .pv-mp-dot { width: 5px; height: 5px; border-radius: 50%; background: #e14d67; margin-right: 5px; flex-shrink: 0; transition: opacity .16s ease, width .16s ease, margin-right .16s ease; }
    .setting-model-card[data-show-model-dots="false"] .pv-mp-dot { width: 0; opacity: 0; margin-right: 0; }
    .setting-model-card .setting-preview { padding: 4px 2px; }
    .pv-mp { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; width: 100%; max-width: 100%; box-sizing: border-box; font-size: 11.5px; transition: opacity .18s ease; }
    .pv-mp-row { display: inline-flex; align-items: center; justify-content: space-between; gap: 6px; padding: 2px 6px 2px 7px; border-radius: 6px; border: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.28)) 85%, transparent); background: var(--card, color-mix(in srgb, var(--foreground, #ebebeb) 4%, var(--background, #141414))); box-shadow: 0 1px 2.5px rgba(0, 0, 0, .08); color: var(--foreground, #ebebeb); white-space: nowrap; flex: 0 1 auto; min-width: 0; max-width: 100%; box-sizing: border-box; }
    .pv-mp-row-main { display: inline-flex; align-items: center; min-width: 0; }
    .pv-mp-row-name { color: var(--foreground, #ebebeb); overflow: hidden; text-overflow: ellipsis; }
    .pv-mp-row-effort { display: inline-block; overflow: hidden; white-space: nowrap; max-width: 40px; margin-left: 5px; opacity: .75; color: var(--muted-foreground, #8e8e93); transition: max-width .2s ease, opacity .18s ease, margin-left .2s ease; }
    .pv-mp-row-tag { display: inline-flex; align-items: center; overflow: hidden; white-space: nowrap; max-width: 44px; margin-left: 5px; padding: 0 5px; border-radius: 999px; background: var(--secondary, rgba(142,142,147,.16)); color: var(--muted-foreground, #8e8e93); font-size: 10px; line-height: 15px; transition: max-width .2s ease, opacity .18s ease, margin-left .2s ease, padding .2s ease; }
    .pv-mp-row-chev { display: inline-flex; align-items: center; color: var(--muted-foreground, #8e8e93); opacity: .75; flex-shrink: 0; }
    .pv-mp-row-chev svg { width: 12px; height: 12px; display: block; }
    .setting-model-card[data-hide-default-effort="true"] .pv-mp-row-effort { max-width: 0; opacity: 0; margin-left: 0; }
    .setting-model-card[data-hide-model-tags="true"] .pv-mp-row-tag { max-width: 0; opacity: 0; margin-left: 0; padding-left: 0; padding-right: 0; }
    .pv-model-list { display: flex; flex-wrap: wrap; gap: 5px; padding-top: 4px; }
    .pv-model-list[hidden], .pv-model-list:empty { display: none; }
    .pv-model-item { width: auto; max-width: 100%; min-height: 22px; justify-content: center; padding: 2px 9px; border-radius: 999px; font-size: 11.5px; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pv-model-item[data-active="true"] { border-color: #4ea84e; background: color-mix(in srgb, #4ea84e 14%, var(--card, #222225)); }
    .pv-model-empty { font-size: 11.5px; color: var(--muted-foreground, #8e8e93); padding: 2px 2px 0; }
    .pv-usage-cap-strip { display: inline-flex; align-items: center; gap: 4px; }
    [data-setting-card="showGitBranch"][data-checked="false"] .pv-git { display: none; }
    .pv-pill-usage { transition: opacity .18s ease; }
    .pv-usage-heat { display: flex; gap: 2px; transition: opacity .18s ease; }
    .pv-usage-bars { display: flex; align-items: flex-end; gap: 3px; height: 18px; transition: opacity .18s ease; }
    .pv-usage-bars > span { display: flex; flex-direction: column; width: 6px; border-radius: 1.5px 1.5px 0 0; overflow: hidden; }
    .pv-usage-bars i { display: block; }
    [data-setting-card="showUsageActivity"][data-checked="false"] .pv-usage-heat,
    [data-setting-card="showModelUsage"][data-checked="false"] .pv-usage-bars,
    [data-setting-card="showQuotaHistory"][data-checked="false"] .pv-qh-bars { opacity: .4; }
    .pv-qh-bars { display: flex; align-items: flex-end; gap: 2px; height: 18px; transition: opacity .18s ease; }
    .pv-qh-col { display: flex; align-items: flex-end; width: 4px; height: 100%; }
    .pv-qh-col > i { display: block; width: 100%; border-radius: 1.5px 1.5px 0 0; background: var(--agy-theme-accent, #3b82f6); }
    .pv-qh-col > i.pv-qh-gap { height: 100%; border-radius: 1px; background: repeating-linear-gradient(-45deg, color-mix(in srgb, var(--muted-foreground, #8e8e93) 22%, transparent) 0 1.5px, transparent 1.5px 3.5px); }
    .pv-qh-reset { width: 0; height: 18px; border-left: 1px dashed color-mix(in srgb, var(--muted-foreground, #8e8e93) 75%, transparent); }
    ${EFFORT_BAR_CSS}
    .pv-effort-bar { flex: 1 1 76px; min-width: 68px; max-width: 132px; display: flex; align-items: center; }
    .pv-effort-bar .ces-inline { width: 100%; padding-top: 0; }
    .pv-effort-bar .ces-track { height: 14px; --ces-fill: calc(100% - 7px) !important; box-shadow: 0 0 8px rgba(228, 92, 118, 0.38), inset 0 1px 1.5px rgba(0, 0, 0, 0.24) !important; }
    .pv-effort-bar .ces-fill { border-radius: 7px 0 0 7px; overflow: hidden; }
    .pv-effort-bar .ces-knob { width: 14px; height: 14px; margin: -7px 0 0 -7px; }
    .pv-nebula { position: absolute; inset: 0; pointer-events: none; }
    .pv-nebula::after { content: ""; position: absolute; inset: 0 0 56% 0; background: linear-gradient(180deg, rgba(255,255,255,.18), transparent); }
    .pv-nebula i { position: absolute; height: 1.6px; border-radius: 999px; background: linear-gradient(90deg, transparent, rgba(224,146,108,.48) 65%, rgba(248,198,192,.92)); }
    .pv-nebula i:nth-child(1) { top: 24%; left: 10%; width: 22%; }
    .pv-nebula i:nth-child(2) { top: 52%; left: 28%; width: 28%; height: 1.8px; }
    .pv-nebula i:nth-child(3) { top: 76%; left: 16%; width: 20%; opacity: .78; }
    .pv-nebula i:nth-child(4) { top: 30%; left: 58%; width: 24%; }
    .pv-nebula i:nth-child(5) { top: 68%; left: 64%; width: 22%; height: 1.5px; }
    .setting-model-card:not([data-effort-bar="true"]) .pv-effort-bar { display: none; }
    .setting-pair-item > .setting-head { display: inline-flex; align-items: center; gap: 6px; }
    .settings-fx { container-type: inline-size; container-name: fx-panel; }
    .settings-fx > .settings-scope:first-child { margin-top: 0; padding-top: 2px; border-top: 0; }
    .fx-native-scope > .fx-toggle-head input[type="checkbox"] { margin-inline-start: auto; }
    .settings-fx .fx-toggle-head .setting-label { white-space: normal; flex-shrink: 1; }
    .settings-fx .setting-card[hidden], .settings-fx .setting-head[hidden] { display: none; }
    .settings-fx .setting-card.is-sub { padding-left: 9px; border-top: 0; padding-top: 2px; }
    .settings-fx .setting-card.is-sub::before { content: ""; position: absolute; left: 2px; top: 4px; bottom: 8px; width: 2px; border-radius: 99px; background: color-mix(in srgb, var(--border, rgba(142,142,147,.28)) 90%, transparent); }
    .settings-fx .setting-card.is-sub .setting-label { font-size: 12px; color: var(--muted-foreground, #8e8e93); }
    .settings-fx .setting-label { font-size: 12.5px; white-space: nowrap; flex-shrink: 0; }
    .settings-fx .setting-card.is-grid .setting-head { flex-direction: column; align-items: stretch; gap: 5px; }
    .settings-fx .setting-card.is-grid .fx-pick-wrap { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); width: 100%; margin-left: 0; gap: 4px; }
    .settings-fx .setting-card.is-grid .fx-swatch { width: 100%; padding: 3px 4px; }
    .fx-pick-wrap { flex-wrap: nowrap; justify-content: flex-end; gap: 3px; min-width: 0; }
    .fx-swatch { min-height: 24px; padding: 2px 5.5px; font-size: 11px; gap: 3px; white-space: nowrap; }
    .fx-swatch svg { width: 11.5px; height: 11.5px; flex-shrink: 0; }
    @container fx-panel (max-width: 242px) {
      .settings-fx .setting-head:not(.fx-toggle-head) { flex-direction: column; align-items: stretch; gap: 5px; }
      .fx-pick-wrap { flex-wrap: wrap; justify-content: flex-start; margin-left: 0; }
    }
    .fx-preview-card { margin-top: 4px; padding: 9px 10px; border-radius: 8px; }
    .fx-orch-stage { position: relative; height: 30px; width: 100%; border-radius: 999px; overflow: hidden; border: 0; padding: 0; cursor: pointer; display: flex; align-items: center; justify-content: center; margin-bottom: 8px; background: transparent; transition: transform .14s cubic-bezier(.22,1,.36,1), border-radius .2s ease, margin-bottom .2s ease; }
    .fx-orch-stage[data-shape="claude"] { border-radius: 9px; }
    .fx-orch-stage[data-shape="dock"] { border-radius: 8px 8px 0 0; margin-bottom: 0; }
    .fx-orch-stage:active { transform: scale(.985); }
    .fx-orch-stage:focus-visible { outline: 2px solid #388bfd; outline-offset: 2px; }
    .fx-orch-label { position: relative; z-index: 2; display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 500; transition: color .2s ease, text-shadow .2s ease; }
    .fx-orch-label svg { width: 13px; height: 13px; flex-shrink: 0; }
    .fx-orch-badge { font-size: 9.5px; line-height: 1; padding: 2px 5px; border-radius: 99px; font-weight: 600; background: rgba(255,255,255,.22); color: #ffffff; transition: background-color .2s ease, color .2s ease; }
    .fx-orch-stage[aria-pressed="false"] .fx-orch-badge { background: rgba(var(--fx-dock-rgb, 139, 92, 246), .16); color: var(--fx-dock-accent, #8b5cf6); }
    .fx-pv-rows { display: flex; flex-direction: column; gap: 4px; transition: padding .2s ease, background-color .2s ease, box-shadow .2s ease, border-radius .2s ease; }
    .fx-preview-card[data-dock="true"] .fx-pv-rows { padding: 6px 6px 5px; border-radius: 0 0 8px 8px; background: rgba(var(--fx-dock-rgb, 139, 92, 246), .06); box-shadow: inset 1px 0 0 rgba(var(--fx-dock-rgb, 139, 92, 246), .42), inset -1px 0 0 rgba(var(--fx-dock-rgb, 139, 92, 246), .42), inset 0 -1px 0 rgba(var(--fx-dock-rgb, 139, 92, 246), .42), 0 6px 14px -4px rgba(var(--fx-dock-rgb, 139, 92, 246), .26); }
    .fx-pv-row { display: grid; grid-template-columns: 74px 1fr; align-items: center; gap: 8px; width: 100%; padding: 1px 2px; border-radius: 6px; transition: background .12s ease; }
    .fx-preview-card[data-dots="false"] .fx-pv-row { grid-template-columns: 62px 1fr; }
    .fx-pv-row:hover { background: color-mix(in srgb, var(--foreground, #ebebeb) 5%, transparent); }
    .fx-pv-row-name { display: inline-flex; align-items: center; gap: 5px; padding: 0; border: 0; background: transparent; font: inherit; font-size: 11.5px; color: var(--muted-foreground, #8e8e93); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; text-align: left; }
    .fx-pv-row-name:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; border-radius: 4px; }
    .fx-pv-row[data-selected="true"] .fx-pv-row-name { color: var(--foreground, #ebebeb); font-weight: 600; }
    .fx-pv-row-dot { width: 5.5px; height: 5.5px; border-radius: 50%; flex-shrink: 0; opacity: .72; transition: opacity .14s ease, transform .14s ease; }
    .fx-pv-row[data-selected="true"] .fx-pv-row-dot { opacity: 1; transform: scale(1.22); }
    .fx-preview-card[data-dots="false"] .fx-pv-row-dot { display: none; }
    .fx-toggle-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; cursor: pointer; min-height: 24px; }
    .fx-toggle-head input[type="checkbox"] { appearance: none; -webkit-appearance: none; position: relative; margin: 0; flex-shrink: 0; width: 28px; height: 15px; border-radius: 99px; background: color-mix(in srgb, var(--foreground, #ebebeb) 13%, transparent); border: 1px solid color-mix(in srgb, var(--foreground, #ebebeb) 16%, transparent); cursor: pointer; transition: background .18s ease, border-color .18s ease; }
    .fx-toggle-head input[type="checkbox"]::after { content: ""; position: absolute; top: 1.5px; left: 1.5px; width: 10px; height: 10px; border-radius: 50%; background: var(--muted-foreground, #8e8e93); transform: translateX(0); transition: transform .18s cubic-bezier(.22,1,.36,1), background .18s ease; }
    .fx-toggle-head input[type="checkbox"]:checked { background: rgba(78, 168, 78, .24); border-color: rgba(78, 168, 78, .65); }
    .fx-toggle-head input[type="checkbox"]:checked::after { transform: translateX(13px); background: #4ea84e; }
    .fx-toggle-head input[type="checkbox"]:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .settings-fx[data-native-capsule="true"] .fx-toggle-head:has(:disabled),
    .settings-fx[data-native-capsule="true"] :disabled { cursor: not-allowed; }
    .fx-pv-track { position: relative; height: 20px; border-radius: 999px; overflow: hidden; background: color-mix(in srgb, var(--foreground, #ebebeb) 10%, transparent); box-shadow: inset 0 1px 2px rgba(0,0,0,.22); transition: border-radius .16s ease; cursor: grab; touch-action: none; }
    .fx-pv-track[data-dragging="true"] { cursor: grabbing; }
    .fx-pv-track:focus-visible { outline: 2px solid #388bfd; outline-offset: 1px; }
    .fx-pv-track[data-shape="claude"] { border-radius: 6px; }
    .fx-pv-knob { position: absolute; top: 1px; width: 18px; height: 18px; border-radius: 999px; background: #ffffff; box-shadow: 0 1px 4px rgba(0,0,0,.32); pointer-events: none; transform: translateX(-50%); transition: border-radius .16s ease, width .16s ease; z-index: 3; }
    .fx-pv-track[data-shape="claude"] .fx-pv-knob { width: 16px; border-radius: 5px; }
    .fx-pv-ticks { position: absolute; inset: 0; pointer-events: none; z-index: 2; }
    .fx-pv-tick { position: absolute; top: 50%; width: 3px; height: 3px; border-radius: 50%; transform: translate(-50%, -50%); transition: opacity .16s ease, background-color .16s ease; }
    .fx-pv-track[data-shape="claude"] .fx-pv-tick { width: 2.5px; height: 5px; border-radius: 1px; }
    .pv-bubble-card { display: flex; flex-direction: column; gap: 8px; }
    .pv-bubble-card > .setting-head { justify-content: space-between; gap: 8px; flex-wrap: nowrap; }
    .pv-bubble-left { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
    .pv-launch-card { display: flex; flex-direction: column; gap: 9px; }
    .pv-launch-card[hidden] { display: none; }
    .pv-launch-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .pv-launch-row.metric-setting { position: relative; }
    .pv-launch-col { display: flex; flex-direction: column; gap: 5px; }
    .pv-launch-row[hidden] { display: none; }
    .pv-launch-subrow { padding-left: 12px; margin-left: 4px; border-left: 2px solid var(--border, #444); }
    .pv-launch-actions { display: inline-flex; gap: 6px; }
    .pv-launch-btn { position: relative; display: inline-flex; align-items: center; padding: 3px 9px; font: inherit; font-size: 12px; color: var(--foreground, #ebebeb); background: var(--card, #222225); border: 1px solid var(--border, #444); border-radius: 5px; cursor: pointer; }
    .pv-launch-btn input { position: absolute; inset: 0; opacity: 0; cursor: pointer; width: 100%; }
    .pv-launch-btn:focus-within, .pv-launch-btn:focus-visible { outline: 2px solid var(--agy-theme-accent, #3b82f6); outline-offset: 1px; }
    .pv-launch-row select, .pv-launch-text { font: inherit; font-size: 12px; color: var(--foreground, #ebebeb); background: var(--card, #222225); border: 1px solid var(--border, #444); border-radius: 5px; padding: 3px 7px; }
    .pv-launch-text { width: 100%; min-height: 46px; line-height: 1.45; padding: 6px 8px; resize: vertical; }
    .pv-launch-text::placeholder { color: var(--muted-foreground, #8e8e93); opacity: 0.85; }
    .pv-launch-note { font-size: 11.5px; line-height: 1.45; color: var(--muted-foreground, #8e8e93); }
    .pv-launch-note[data-error="true"] { color: #ef4444; }
    .pv-launch-row > .pv-launch-note { flex: 1; min-width: 0; text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pv-launch-mods { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; }
    /* One grid for every slider: label and end labels share their columns, so each slider stays on one compact row with aligned tracks. */
    .pv-launch-sliders { display: grid; grid-template-columns: max-content max-content minmax(0, 1fr) max-content; align-items: center; gap: 8px 6px; }
    .pv-launch-srow { display: contents; }
    .pv-launch-srow[hidden] { display: none; }
    .pv-launch-srow > .setting-label { white-space: nowrap; padding-right: 4px; }
    .pv-crop-backdrop { position: fixed; inset: 0; z-index: 90; display: flex; align-items: center; justify-content: center; padding: 14px; background: rgba(0, 0, 0, 0.56); backdrop-filter: blur(4px); }
    .pv-crop-backdrop[hidden] { display: none; }
    .pv-crop-modal { width: min(360px, 100%); max-height: calc(100vh - 28px); display: flex; flex-direction: column; gap: 10px; padding: 12px; border-radius: 10px; background: var(--card, #222225); border: 1px solid var(--border, #444); box-shadow: 0 18px 42px rgba(0, 0, 0, 0.45); color: var(--foreground, #ebebeb); }
    .pv-crop-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
    .pv-crop-title { font-size: 13px; font-weight: 600; }
    .pv-crop-hint { font-size: 11px; color: var(--muted-foreground, #8e8e93); }
    .pv-crop-frame { position: relative; width: 100%; max-height: 240px; margin: 0 auto; border-radius: 8px; overflow: hidden; border: 1px solid var(--border, #444); background: rgba(120, 120, 140, 0.12); cursor: grab; touch-action: none; user-select: none; }
    .pv-crop-frame.dragging { cursor: grabbing; }
    .pv-crop-pic { position: absolute; inset: 0; background-repeat: no-repeat; background-size: cover; pointer-events: none; will-change: transform; }
    .pv-crop-grid { position: absolute; inset: 0; pointer-events: none; opacity: 0.32; background-image: linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px); background-size: 33.333% 33.333%; }
    .pv-crop-safe { position: absolute; pointer-events: none; border: 1px dashed rgba(255, 255, 255, 0.65); background: rgba(18, 20, 28, 0.24); border-radius: 6px; }
    .pv-crop-safe[hidden] { display: none; }
    .pv-crop-ctrl { display: flex; align-items: center; gap: 8px; font-size: 12px; }
    .pv-crop-ctrl input[type="range"] { flex: 1; min-width: 0; }
    .pv-crop-pct { min-width: 38px; text-align: right; font-variant-numeric: tabular-nums; color: var(--muted-foreground, #8e8e93); }
    .pv-crop-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .pv-crop-right { display: inline-flex; gap: 6px; }
    .pv-launch-btn.primary { background: var(--agy-theme-accent, #3b82f6); border-color: var(--agy-theme-accent, #3b82f6); color: #fff; }
    .pv-wp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(60px, 1fr)); gap: 6px; }
    .pv-wp-grid[hidden] { display: none; }
    .pv-wp-tile { position: relative; aspect-ratio: 16 / 10; border-radius: 6px; border: 1px solid var(--border, #444); background: var(--card, #222225); overflow: hidden; cursor: pointer; padding: 0; color: var(--foreground, #ebebeb); display: flex; align-items: center; justify-content: center; font: inherit; font-size: 11px; }
    .pv-wp-tile.active { border-color: var(--agy-theme-accent, #3b82f6); box-shadow: 0 0 0 1.5px var(--agy-theme-accent, #3b82f6); }
    .pv-wp-tile.is-none { border-style: dashed; color: var(--muted-foreground, #8e8e93); }
    .pv-bg-presets { display: inline-flex; flex-wrap: wrap; gap: 4px; }
    .pv-bg-preset[data-active="true"] { background: var(--agy-theme-accent, #3b82f6); border-color: var(--agy-theme-accent, #3b82f6); color: #fff; }
    .pv-bg-val { min-width: 34px; text-align: right; font-variant-numeric: tabular-nums; font-size: 11.5px; color: var(--muted-foreground, #8e8e93); }
    .pv-panel-bg-opts { display: inline-flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 6px; margin-left: auto; }
    .pv-bg-pair { display: inline-flex; align-items: center; gap: 2px; }
    .pv-bg-color-pick { position: relative; min-width: 0; padding: 2px 8px; gap: 5px; }
    .pv-bg-pair[data-custom="true"] .pv-bg-color-pick,
    .pv-bg-color-pick[aria-expanded="true"] { border-color: var(--agy-theme-accent, #3b82f6); color: var(--foreground, #ebebeb); background: color-mix(in srgb, var(--agy-theme-accent, #3b82f6) 14%, var(--card, #222225)); font-weight: 500; }
    .pv-bg-color-dot { width: 11px; height: 11px; border-radius: 50%; flex: none; border: 1px solid color-mix(in srgb, var(--foreground, #ebebeb) 28%, transparent); background: var(--pv-bg-dot, conic-gradient(#ef4444, #f59e0b, #22c55e, #3b82f6, #a855f7, #ef4444)); }
    .pv-bg-pop { margin-top: 8px; padding: 8px; border-radius: 7px; border: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.28)) 85%, transparent); background: color-mix(in srgb, var(--foreground, #ebebeb) 4%, var(--background, #141414)); display: flex; flex-direction: column; gap: 8px; }
    .pv-bg-pop[hidden] { display: none; }
    .pv-bg-pop-head { display: flex; align-items: center; gap: 6px; }
    .pv-bg-pop-title { font-size: 11.5px; font-weight: 500; color: var(--foreground, #ebebeb); }
    .pv-bg-hex { width: 72px; margin-left: auto; padding: 2px 6px; font: inherit; font-size: 11.5px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--foreground, #ebebeb); background: var(--card, #222225); border: 1px solid var(--border, #444); border-radius: 5px; user-select: text; }
    .pv-bg-hex:focus { outline: 2px solid #388bfd; outline-offset: 0; border-color: transparent; }
    .pv-bg-sv { position: relative; width: 100%; height: 100px; border-radius: 6px; border: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.28)) 85%, transparent); cursor: crosshair; touch-action: none; user-select: none; background: linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(var(--pv-bg-hue, 220), 100%, 50%)); }
    .pv-bg-sv-thumb { position: absolute; width: 12px; height: 12px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.45); transform: translate(-50%, -50%); pointer-events: none; }
    .pv-bg-hue { width: 100%; height: 10px; margin: 0; border-radius: 99px; appearance: none; -webkit-appearance: none; background: linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%); outline: none; cursor: pointer; }
    .pv-bg-hue::-webkit-slider-thumb { appearance: none; -webkit-appearance: none; width: 12px; height: 12px; border-radius: 50%; background: #fff; border: 1.5px solid rgba(0,0,0,.45); cursor: pointer; }
    .pv-bg-rgb { display: grid; grid-template-columns: 12px minmax(0, 1fr) 26px; align-items: center; gap: 4px 6px; font-size: 11px; color: var(--muted-foreground, #8e8e93); font-variant-numeric: tabular-nums; }
    .pv-bg-rgb input[type="range"] { width: 100%; min-width: 0; margin: 0; accent-color: var(--agy-theme-accent, #3b82f6); }
    .pv-bg-rgb-val { text-align: right; }
    .pv-bg-reset { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 22px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: var(--muted-foreground, #8e8e93); font: inherit; font-size: 13px; line-height: 1; cursor: pointer; }
    .pv-bg-reset[hidden] { display: none; }
    .pv-bg-reset:hover { color: var(--foreground, #ebebeb); background: var(--secondary, #303034); }
    .pv-opacity-ctrl { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; min-width: 120px; max-width: 58%; flex: 0 1 175px; }
    .pv-opacity-ctrl input[type="range"] { width: 100%; min-width: 0; margin: 0; accent-color: var(--agy-theme-accent, #3b82f6); }
    .pv-wp-tile.is-html { background: linear-gradient(135deg, #27223a 0%, #1b2a42 100%); color: #eef2ff; flex-direction: column; gap: 2px; padding: 4px; }
    .pv-wp-badge { font-size: 9px; font-weight: 700; letter-spacing: 0.06em; padding: 1px 4px; border-radius: 3px; background: rgba(255, 255, 255, 0.18); }
    .pv-wp-name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 9.5px; opacity: 0.85; }
    .pv-wp-thumb { width: 100%; height: 100%; object-fit: cover; display: block; }
    .pv-wp-del { position: absolute; top: 2px; right: 2px; width: 16px; height: 16px; border: 0; border-radius: 50%; background: rgba(15, 16, 22, 0.72); color: #fff; font-size: 11px; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; opacity: 0; transition: opacity 0.14s ease; padding: 0; }
    .pv-wp-tile:hover .pv-wp-del, .pv-wp-tile:focus-within .pv-wp-del, .pv-wp-del:focus-visible { opacity: 1; }
    .pv-wp-del:hover { background: #ef4444; }
    .pv-launch-srow input { width: 100%; min-width: 0; margin: 0; accent-color: var(--agy-theme-accent, #3b82f6); }
    .pv-launch-end { font-size: 11px; color: var(--muted-foreground, #8e8e93); white-space: nowrap; }
    .pv-launch-lo { text-align: right; }
    .pv-launch-mods .setting-check { flex: 0 0 auto; }
    .pv-launch-mod-inline { display: inline-flex; align-items: center; gap: 6px; flex-wrap: nowrap; }
    .pv-launch-mod-inline select { font: inherit; font-size: 11.5px; color: var(--foreground, #ebebeb); background: var(--card, #222225); border: 1px solid var(--border, #444); border-radius: 5px; padding: 2px 6px; transition: opacity .15s ease; }
    .pv-launch-mod-inline select:disabled { opacity: .42; cursor: not-allowed; }
    .pv-bubble-left .setting-check { flex: 0 1 auto; }
    .pv-bubble-strip { display: inline-flex; align-items: stretch; flex: none; height: 18px; border-radius: 5px; overflow: hidden; border: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.38)) 85%, transparent); transition: opacity .15s ease; }
    .pv-bubble-card[data-checked="false"] .pv-bubble-strip { opacity: .45; }
    .pv-bubble-seg { width: 17px; height: 100%; padding: 0; border: 0; cursor: pointer; position: relative; transition: filter .12s ease; }
    .pv-bubble-seg:first-child { border-radius: 4px 0 0 4px; }
    .pv-bubble-seg:last-child { border-radius: 0 4px 4px 0; }
    .pv-bubble-seg:hover { filter: brightness(1.08); }
    .pv-bubble-seg[data-active="true"] { box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--pv-seg-hex, #000) 48%, #000); }
    .pv-bubble-preview { display: flex; flex-direction: column; gap: 6px; padding: 8px 10px; border-radius: 8px; border: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.25)) 75%, transparent); background: color-mix(in srgb, var(--foreground, #ebebeb) 2.5%, transparent); }
    .pv-bubble-msg { align-self: flex-end; max-width: 88%; padding: 5px 10px; border-radius: 12px; font-size: 11.5px; line-height: 1.4; background: color-mix(in srgb, var(--foreground, #ebebeb) 7%, transparent); border: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.28)) 80%, transparent); transition: background-color .18s ease, border-color .18s ease; }
    .pv-bubble-preview[data-colored="true"] .pv-bubble-msg { background: color-mix(in srgb, var(--pv-bubble-accent) 14%, transparent); border-color: color-mix(in srgb, var(--pv-bubble-accent) 36%, transparent); }
    .pv-bubble-reply { font-size: 11.5px; line-height: 1.45; color: var(--muted-foreground, #9a9aa0); padding-left: 2px; border-left: 2px solid transparent; transition: border-color .18s ease, padding-left .18s ease; }
    .pv-bubble-preview[data-colored="true"] .pv-bubble-reply { padding-left: 8px; border-left-color: color-mix(in srgb, var(--pv-bubble-accent) 58%, transparent); }
    .generation-avg-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: var(--agy-row-gap); font-size: 13.5px; color: var(--muted-foreground, #8e8e93); }
    .generation-avg-row[hidden] { display: none; }
    .generation-avg-row > span:last-child { color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); font-weight: 500; font-variant-numeric: tabular-nums; }
    .conv-usage-block { margin-top: 8px; padding-top: 7px; border-top: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.22)) 65%, transparent); font-size: 13.5px; }
    .conv-usage-block[hidden] { display: none; }
    .conv-usage-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
    .conv-usage-label { color: var(--muted-foreground, #8e8e93); }
    .conv-usage-total { font-weight: 500; font-variant-numeric: tabular-nums; }
    .conv-usage-bar { display: flex; gap: 1px; height: 4px; border-radius: 99px; overflow: hidden; background: rgba(142,142,147,.18); }
    .cu-seg { height: 100%; }
    .cu-read { background: #93c5fd; }
    .cu-uncached { background: #1d4ed8; }
    .cu-out { background: #e86a24; }
    @media(pointer:coarse) { .pv-swatch { min-height: 40px; } }
    ${ide ? 'body{padding:4px 8px;--background:var(--vscode-sideBar-background);--foreground:var(--vscode-foreground);--muted-foreground:var(--vscode-descriptionForeground);--border:var(--vscode-widget-border)} #version-panel .version-controls{display:none} .ide-tools{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0} .ide-tools[hidden],.ide-tools [hidden]{display:none} .ide-tools button{font:inherit;padding:3px 7px;border:1px solid var(--border);border-radius:5px;background:transparent;color:inherit;cursor:pointer} .ide-tools small{flex-basis:100%;color:var(--muted-foreground)} #ide-quota-tools{grid-column:1/-1}' : ''}
  </style>
</head>
<body>
  <p id="panel-auth-notice" class="cdp-notice" style="margin: 12px; padding: 10px 12px" role="alert" hidden></p>
  <main class="sidebar-content">
  <div class="sidebar-nav">
    <div class="sidebar-tabs" role="tablist" aria-label="Sidebar 页面" data-view="stats">
      <span class="sidebar-toggle-track" aria-hidden="true"><span class="sidebar-toggle-thumb"></span></span>
      <button type="button" id="sidebar-tab-stats" role="tab" aria-selected="true" aria-controls="sidebar-stats" tabindex="0">统计</button>
      <button type="button" id="sidebar-tab-settings" role="tab" aria-selected="false" aria-controls="sidebar-settings" tabindex="-1">设置</button>
      <button type="button" id="sidebar-tab-fx" role="tab" aria-selected="false" aria-controls="sidebar-fx" tabindex="-1">模型</button>
    </div>
  </div>
  <div class="version-panel" id="version-panel">
    <div class="version-line">
      <div class="version-id">
        <strong id="version-number">${CURRENT_VERSION ? 'v' + CURRENT_VERSION : '—'}</strong>
        <span class="version-fork-badge" id="version-fork-badge" data-fork-repo="${forkMeta?.forkRepo || ''}" data-upstream-repo="${forkMeta?.upstreamRepo || ''}" data-upstream-version="${forkMeta?.upstreamVersion || ''}" hidden></span>
      </div>
      <div class="version-controls">
        <button type="button" class="pv-swatch" id="version-notify" aria-pressed="${DEFAULT_SETTINGS.notifyUpdates}" data-active="${DEFAULT_SETTINGS.notifyUpdates}" data-toggle-setting="notifyUpdates"></button>
        ${!ide ? `<button type="button" class="pv-swatch" id="version-capsule" aria-pressed="${DEFAULT_SETTINGS.showUpdateCapsule}" data-active="${DEFAULT_SETTINGS.showUpdateCapsule}" data-toggle-setting="showUpdateCapsule"></button>` : ''}
        <button type="button" class="pv-swatch" id="version-check" aria-describedby="version-status"></button>
      </div>
    </div>
    <div class="version-fork-warning" id="version-fork-warning" role="note" hidden></div>
    <div class="version-notice" id="version-notice" hidden>
      <div class="version-actions">
        <span class="version-icon" aria-hidden="true">
          <svg data-icon="download" viewBox="0 0 24 24"><path d="M12 3v12m-4-4 4 4 4-4M5 16v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3"/></svg>
          <svg data-icon="warning" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.2m0 3.6h.01"/></svg>
          <svg data-icon="success" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>
        </span>
        <div>
          <div class="version-head" role="status" aria-atomic="true">
            <strong id="version-available"></strong>
            <a class="version-link" id="version-release" target="_blank" rel="noopener noreferrer" data-releases-url="${RELEASES_URL}" hidden></a>
            <p class="version-feedback" id="version-status"></p>
          </div>
          <div class="version-links">
            <button type="button" class="version-link" id="version-copy-diagnostics" hidden></button>
            <button type="button" class="version-link" id="version-copy-prompt" hidden></button>
          </div>
        </div>
        <button type="button" id="version-update" aria-describedby="version-status" hidden></button>
        <button type="button" id="version-dismiss"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
      </div>
      <div class="version-progress" aria-hidden="true"></div>
      <ul class="version-summary" id="version-summary" hidden></ul>
      <p class="version-feedback" id="version-copy-status" role="status"></p>
      <textarea id="version-diagnostics" rows="5" readonly hidden></textarea>
    </div>
  </div>
  <aside class="cdp-notice" id="cdp-notice" role="status" aria-atomic="true" hidden>
    <div class="cdp-notice-head">
      <div class="cdp-notice-title" id="cdp-notice-title" data-cdp-i18n="cdpTitle">底栏胶囊未启用</div>
      <button type="button" id="cdp-notice-dismiss" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
    </div>
    <p id="cdp-notice-body" data-cdp-i18n="cdpBody"></p>
    <div class="cdp-notice-actions" id="cdp-notice-actions" hidden>
      <button type="button" class="cdp-fix-btn" id="cdp-fix-btn" data-cdp-i18n="cdpFixShortcutBtn"></button>
      <span class="cdp-fix-status" id="cdp-fix-status"></span>
    </div>
    <details>
      <summary id="cdp-notice-how" data-cdp-i18n="cdpHow">设置方法</summary>
      <ol>
        <li><span data-cdp-i18n="cdpScript"></span> <code>powershell -ExecutionPolicy Bypass -File scripts\\enable-cdp.ps1</code></li>
        <li><span data-cdp-i18n="cdpManual"></span> <code>--remote-debugging-port=0</code></li>
        <li data-cdp-i18n="cdpRestart"></li>
      </ol>
    </details>
    <div id="health-code"></div>
  </aside>
  <div class="panel sidebar-view" id="sidebar-stats" role="tabpanel" aria-labelledby="sidebar-tab-stats" tabindex="0">
    <div class="sidebar-alert" id="sidebar-alert" data-alert-mode="none" role="status" hidden>
      <svg class="sidebar-alert-ico" data-alert-icon="error" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>
      <svg class="sidebar-alert-ico" data-alert-icon="queue" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
      <div class="sidebar-alert-body">
        <div class="sidebar-alert-title" id="sidebar-alert-heading"></div>
        <div class="sidebar-alert-detail" id="sidebar-alert-detail"></div>
        <div class="sidebar-alert-diag" id="sidebar-alert-diag"></div>
      </div>
    </div>
    <div class="stats-layout">
      <section class="stats-context" id="stats-context">
        <div class="cache-bar" id="row-cached">
          <div class="cache-left"><span data-i18n="cache">Cache</span><span class="cache-pct" id="val-cache-hit">0%</span><span class="dot" id="dot-cached" style="display:inline-flex;align-items:center;justify-content:center;background:transparent"></span></div>
          <span class="cache-meter" id="cache-meter" hidden><span id="cache-meter-fill"></span></span>
          <div class="cache-k" id="val-cache-hit-k"></div>
        </div>

        <div class="summary-row">
          <div class="used-pct" data-context-tip="overview"><span id="used-pct">0%</span> <span data-i18n="used">used</span></div>
          <div class="used-fraction" id="used-fraction" data-context-tip="overview">0 / --</div>
        </div>

        <div class="progress-track" id="progress-track" data-context-tip="overview">
          <div class="seg" id="seg-turn0" style="width: 0%; background: #d4940a"></div>
          <div class="seg" id="seg-read" style="width: 0%; background: #388bfd"></div>
          <div class="seg" id="seg-think" style="width: 0%; background: #00b386"></div>
          <div class="seg" id="seg-out" style="width: 0%; background: #e86a24"></div>
          <div class="seg" id="seg-estimate" style="width: 0%; background: #8b949e"></div>
        </div>

        <div class="list">
          <div class="item-row" id="row-turn0" data-context-tip="turn0">
            <span class="dot" style="background:#d4940a"></span>
            <div class="item-body"><span class="item-label" data-i18n="turn0">Turn0</span><span class="item-k" id="val-turn0-k">0</span><span class="item-pct" id="val-turn0-pct">0%</span></div>
          </div>

          <div class="item-row" id="row-read" data-context-tip="read">
            <span class="dot" style="background:#388bfd"></span>
            <div class="item-body"><span class="item-label" data-i18n="read">Read</span><span class="item-k" id="val-read-k">0</span><span class="item-pct" id="val-read-pct">0%</span></div>
          </div>

          <div class="item-row" id="row-think" data-context-tip="think">
            <span class="dot" style="background:#00b386"></span>
            <div class="item-body"><span class="item-label" data-i18n="think">Think</span><span class="item-k" id="val-think-k">0</span><span class="item-pct" id="val-think-pct">0%</span></div>
          </div>

          <div class="item-row" id="row-out" data-context-tip="write">
            <span class="dot" style="background:#e86a24"></span>
            <div class="item-body"><span class="item-label" data-i18n="write">Write</span><span class="item-k" id="val-out-k">0</span><span class="item-pct" id="val-out-pct">0%</span></div>
          </div>
        </div>

        <div class="generation-block" data-generation-block>
          ${presentation.generationMarkup()}
        </div>
        ${presentation.turnMetricsMarkup()}
        ${presentation.conversationUsageMarkup()}
      </section>
      <div class="divider"></div>
      <div id="quota-root" class="stats-quota"></div>
      ${ide ? '<section id="ide-quota-tools" class="ide-tools" hidden><small id="ide-quota-source"></small><button type="button" data-ide-action="cli-quota"></button><small id="ide-cli-status" role="status"></small></section><section id="ide-diagnostics" class="ide-tools" hidden><small id="ide-data-note"></small><button type="button" data-ide-action="data-directory"></button></section>' : ''}
      <section class="stats-usage" id="usage-root" hidden>
        <div class="usage-block" id="usage-activity" hidden></div>
        <div class="usage-block" id="usage-models" hidden></div>
        <div class="usage-block" id="usage-quota-history" hidden></div>
      </section>
      <div class="usage-calendar" id="usage-calendar" role="dialog" aria-modal="false" hidden></div>
    </div>
    <div class="sidebar-empty" id="sidebar-empty" hidden>
      <div data-i18n="sidebarEmptyTitle"></div>
      <button type="button" class="pv-swatch" id="sidebar-empty-action" data-i18n="sidebarEmptyAction"></button>
    </div>
  </div>
  <div class="usage-tooltip" id="usage-tooltip" role="tooltip" hidden></div>

  <section class="settings sidebar-view" id="sidebar-settings" role="tabpanel" aria-labelledby="sidebar-tab-settings" tabindex="0" hidden>
    ${ide ? `<div class="ide-tools" id="ide-maintenance">${ideMaintenance}</div>` : ''}
    ${renderCheckCard({ id: 'setting-notify-cdp-restart', helpId: 'notify-cdp-restart', key: 'notifyCdpRestart', tip: 'cdpRestartPreview', checked: DEFAULT_SETTINGS.notifyCdpRestart })}
    ${renderPickCard('settingsLanguage', [
      ['en', '', 'EN'],
      ['zh-CN', '', '简'],
      ['zh-TW', '', '繁'],
    ])}
    ${renderPickCard('language', [
      ['en', '', 'EN'],
      ['zh-CN', '', '简'],
      ['zh-TW', '', '繁'],
    ], { helpId: 'language-scope', tip: 'languageScopeNote' })}

    <div class="settings-scope" data-settings-scope="appearance" data-i18n="appearanceSection"></div>
    <div class="setting-card" data-setting-card="themeColor">
      <div class="setting-head">
        <span class="setting-label" data-i18n="themeColor"></span>
        <div class="pv-bubble-strip" role="radiogroup">
          ${BUBBLE_COLOR_PRESETS.map(p => `<button type="button" class="pv-bubble-seg" data-pick-setting="themeColor" data-pick-value="${p.id}" style="background:${p.hex};--pv-seg-hex:${p.hex}" data-active="${DEFAULT_SETTINGS.themeColor === p.id}" title="${p.label}" aria-label="${p.label}"></button>`).join('')}
        </div>
      </div>
    </div>
    <div class="setting-card" data-setting-card="fontFamily">
      <div class="setting-head">
        <span class="setting-label" data-i18n="fontFamily"></span>
        <div class="pv-font-ctrl">
          <button type="button" id="setting-font-family" class="pv-font-trigger" aria-haspopup="dialog" aria-expanded="false" aria-controls="pv-font-pop">
            <span id="setting-font-label" class="pv-font-trigger-text" data-i18n="fontSourceHan"></span>
            <span class="pv-font-chevron" aria-hidden="true">▾</span>
          </button>
        </div>
      </div>
      <div class="pv-font-pop" id="pv-font-pop" hidden>
        <div class="pv-font-group">
          <div class="pv-font-pop-head">
            <label class="pv-font-sub-label" for="setting-custom-latin-font" data-i18n="customLatinFont"></label>
            <button type="button" id="setting-custom-font-apply" class="pv-swatch pv-font-apply" aria-label="Apply">${PV_SVG.check}</button>
          </div>
          <input id="setting-custom-latin-font" data-input-setting="customLatinFont" class="pv-font-input" type="text" maxlength="120" spellcheck="false" autocomplete="off" />
          <div class="pv-font-presets">
            ${['Google Sans', 'Inter', 'Segoe UI', 'Roboto', 'JetBrains Mono'].map(font => `<button type="button" class="pv-swatch pv-font-preset" data-custom-font-role="latin" data-custom-font-preset="${font}" style="font-family:&quot;${font}&quot;, sans-serif">${font}</button>`).join('')}
          </div>
        </div>
        <div class="pv-font-group">
          <label class="pv-font-sub-label" for="setting-custom-cjk-font" data-i18n="customCjkFont"></label>
          <input id="setting-custom-cjk-font" data-input-setting="customCjkFont" class="pv-font-input" type="text" maxlength="120" spellcheck="false" autocomplete="off" />
          <div class="pv-font-presets">
            ${['Noto Sans SC', 'Source Han Sans CN', 'PingFang SC', 'Microsoft YaHei'].map(font => `<button type="button" class="pv-swatch pv-font-preset" data-custom-font-role="cjk" data-custom-font-preset="${font}" style="font-family:&quot;${font}&quot;, sans-serif">${font}</button>`).join('')}
          </div>
        </div>
        <div class="pv-font-group">
          <span class="pv-font-sub-label" data-i18n="fontPresets"></span>
          <div class="pv-font-presets">
            <button type="button" class="pv-swatch pv-font-preset" data-font-family-preset="sourceHan" data-i18n="fontSourceHan"></button>
            <button type="button" class="pv-swatch pv-font-preset" data-font-family-preset="googleSans">Google Sans</button>
            <button type="button" class="pv-swatch pv-font-preset" data-font-family-preset="system" data-i18n="fontSystem"></button>
          </div>
        </div>
      </div>
    </div>
    ${renderPickCard('panelLayout', [
      ['natural', 'naturalLayout', '<span class="pv-ico-layout"><i class="pv-il-tall"></i><i class="pv-il-short"></i></span>'],
      ['matched', 'matchedLayout', '<span class="pv-ico-layout"><i class="pv-il-tall"></i><i class="pv-il-tall"></i></span>'],
    ])}
    ${renderPickCard('density', [
      ['compact', 'compact', '<span class="pv-ico-density pv-id-compact"><i></i><i></i><i></i></span>'],
      ['standard', 'standard', '<span class="pv-ico-density pv-id-standard"><i></i><i></i><i></i></span>'],
      ['spacious', 'spacious', '<span class="pv-ico-density pv-id-spacious"><i></i><i></i><i></i></span>'],
    ])}
    ${renderPickCard('labelCase', [
      ['lowercase', 'lowercase', 'aa'],
      ['titlecase', 'titlecase', 'Aa'],
    ])}
    ${renderPickCard('panelShadow', [
      ['none', 'shadowNone', '<span data-i18n="shadowNone"></span>'],
      ['subtle', 'shadowSubtle', '<span data-i18n="shadowSubtle"></span>'],
      ['rich', 'shadowRich', '<span data-i18n="shadowRich"></span>'],
    ])}
    ${renderPickCard('panelAnimation', [
      ['none', 'animNone', '<span data-i18n="animNone"></span>'],
      ['slow', 'animSlow', '<span data-i18n="animSlow"></span>'],
      ['fast', 'animFast', '<span data-i18n="animFast"></span>'],
    ])}
    <div class="setting-card" data-setting-card="panelBgColor">
      <div class="setting-head">
        <span class="setting-label" data-i18n="panelBgColor"></span>
        <div class="pv-panel-bg-opts">
          <span class="pv-bg-pair" id="setting-panel-bg-light-wrap" data-custom="false">
            <button type="button" class="pv-swatch pv-bg-color-pick" id="setting-panel-bg-light" data-input-setting="panelBgLight" aria-haspopup="dialog" aria-expanded="false" aria-controls="pv-bg-pop">
              <span class="pv-bg-color-dot" aria-hidden="true"></span>
              <span data-i18n="panelBgLight"></span>
            </button>
            <button type="button" class="pv-bg-reset" id="setting-panel-bg-light-reset" hidden>×</button>
          </span>
          <span class="pv-bg-pair" id="setting-panel-bg-dark-wrap" data-custom="false">
            <button type="button" class="pv-swatch pv-bg-color-pick" id="setting-panel-bg-dark" data-input-setting="panelBgDark" aria-haspopup="dialog" aria-expanded="false" aria-controls="pv-bg-pop">
              <span class="pv-bg-color-dot" aria-hidden="true"></span>
              <span data-i18n="panelBgDark"></span>
            </button>
            <button type="button" class="pv-bg-reset" id="setting-panel-bg-dark-reset" hidden>×</button>
          </span>
        </div>
      </div>
      <div class="pv-bg-pop" id="pv-bg-pop" hidden>
        <div class="pv-bg-pop-head">
          <span class="pv-bg-color-dot" id="pv-bg-preview-dot" aria-hidden="true"></span>
          <span class="pv-bg-pop-title" id="pv-bg-pop-title"></span>
          <input id="pv-bg-hex" class="pv-bg-hex" type="text" maxlength="7" spellcheck="false" autocomplete="off" value="#ffffff" />
          <button type="button" id="setting-panel-bg-apply" class="pv-swatch pv-font-apply" aria-label="Apply">${PV_SVG.check}</button>
        </div>
        <div class="pv-bg-sv" id="pv-bg-sv"><span class="pv-bg-sv-thumb" id="pv-bg-sv-thumb"></span></div>
        <input class="pv-bg-hue" id="pv-bg-hue" type="range" min="0" max="360" step="1" value="220" aria-label="Hue" />
        <div class="pv-bg-rgb">
          <span>R</span><input id="pv-bg-r" type="range" min="0" max="255" step="1" value="255" aria-label="R" /><span class="pv-bg-rgb-val" id="pv-bg-r-val">255</span>
          <span>G</span><input id="pv-bg-g" type="range" min="0" max="255" step="1" value="255" aria-label="G" /><span class="pv-bg-rgb-val" id="pv-bg-g-val">255</span>
          <span>B</span><input id="pv-bg-b" type="range" min="0" max="255" step="1" value="255" aria-label="B" /><span class="pv-bg-rgb-val" id="pv-bg-b-val">255</span>
        </div>
      </div>
    </div>
    <div class="setting-card" data-setting-card="panelTransparency">
      <div class="setting-head">
        <span class="setting-label" data-i18n="panelTransparency"></span>
        <div class="pv-opacity-ctrl">
          <input id="setting-panel-transparency" name="panelTransparency" type="range" min="0" max="100" step="1" value="${DEFAULT_SETTINGS.panelTransparency}" />
          <span class="pv-bg-val" id="panel-transparency-val">${DEFAULT_SETTINGS.panelTransparency}%</span>
        </div>
      </div>
    </div>

    ${renderScopeHeader('session', 'sessionCapsuleSection', 'showSessionCapsule', 'showSessionSidebar')}
    ${renderPickCard('cacheIndicator', [
      ['icon', 'cacheIndicatorIcon', PV_SVG.check],
      ['ring', 'ring', PV_SVG.ring],
      ['bar', 'bar', '<span class="pv-ico-bar"><i></i></span>'],
    ])}
    <div class="setting-card" data-setting-card="showCacheHitInFooter" data-checked="${DEFAULT_SETTINGS.showCacheHitInFooter}">
      <div class="setting-head setting-pair-head">
        <div class="setting-pair-item">
          <label class="setting-check">
            <input id="setting-cache-hit-in-footer" name="showCacheHitInFooter" type="checkbox"${DEFAULT_SETTINGS.showCacheHitInFooter ? ' checked' : ''} />
            <span data-i18n="showCacheHitInFooter"></span>
          </label>
        </div>
        <div class="setting-pair-item" data-setting-card="cacheHitDecimal" data-checked="${DEFAULT_SETTINGS.cacheHitDecimal}">
          <label class="setting-sub-check">
            <input id="setting-cache-hit-decimal" name="cacheHitDecimal" type="checkbox"${DEFAULT_SETTINGS.cacheHitDecimal ? ' checked' : ''} />
            <span data-i18n="cacheHitDecimal"></span>
          </label>
        </div>
      </div>
      <div class="setting-preview" aria-hidden="true">${PV_CARD_PREVIEW.showCacheHitInFooter}</div>
    </div>
    <div class="setting-card setting-threshold-card" data-setting-card="showCacheWarnings" data-checked="${DEFAULT_SETTINGS.showCacheWarnings}" data-editing="false">
      <div class="setting-head">
        <label class="setting-check">
          <input id="setting-cache-warnings" name="showCacheWarnings" type="checkbox"${DEFAULT_SETTINGS.showCacheWarnings ? ' checked' : ''} />
          <span data-i18n="showCacheWarnings"></span>
        </label>
      </div>
      <div class="pv-threshold-row">
        <div class="setting-preview" aria-hidden="true">${PV_CARD_PREVIEW.showCacheWarnings}</div>
        <div class="setting-thresholds">
          <label class="setting-num" data-input-setting="cacheWarnMin">
            <span class="setting-num-dot setting-num-warn" aria-hidden="true"></span>
            <input id="setting-cache-warn-min" name="cacheWarnMin" type="number" min="1" max="998" step="1" value="${DEFAULT_SETTINGS.cacheWarnMin}" inputmode="numeric" />
            <span class="setting-num-unit">m</span>
          </label>
          <label class="setting-num" data-input-setting="cacheColdMin">
            <span class="setting-num-dot setting-num-cold" aria-hidden="true"></span>
            <input id="setting-cache-cold-min" name="cacheColdMin" type="number" min="2" max="999" step="1" value="${DEFAULT_SETTINGS.cacheColdMin}" inputmode="numeric" />
            <span class="setting-num-unit">m</span>
          </label>
        </div>
        <button type="button" class="pv-edit-btn" data-threshold-edit aria-label="Edit">${PV_SVG.edit}</button>
      </div>
    </div>
    <div class="setting-card setting-threshold-card" data-setting-card="showContextWarnings" data-checked="${DEFAULT_SETTINGS.showContextWarnings}" data-editing="false">
      <div class="setting-head">
        <label class="setting-check">
          <input id="setting-context-warnings" name="showContextWarnings" type="checkbox"${DEFAULT_SETTINGS.showContextWarnings ? ' checked' : ''} />
          <span data-i18n="showContextWarnings"></span>
        </label>
      </div>
      <div class="pv-threshold-row">
        <div class="setting-preview" aria-hidden="true">${PV_CARD_PREVIEW.showContextWarnings}</div>
        <div class="setting-thresholds">
          <label class="setting-num" data-input-setting="contextWarnPct">
            <span class="setting-num-dot setting-num-warn" aria-hidden="true"></span>
            <input id="setting-context-warn-pct" name="contextWarnPct" type="number" min="1" max="98" step="1" value="${DEFAULT_SETTINGS.contextWarnPct}" inputmode="numeric" />
            <span class="setting-num-unit">%</span>
          </label>
          <label class="setting-num" data-input-setting="contextCriticalPct">
            <span class="setting-num-dot setting-num-cold" aria-hidden="true"></span>
            <input id="setting-context-critical-pct" name="contextCriticalPct" type="number" min="2" max="99" step="1" value="${DEFAULT_SETTINGS.contextCriticalPct}" inputmode="numeric" />
            <span class="setting-num-unit">%</span>
          </label>
        </div>
        <button type="button" class="pv-edit-btn" data-threshold-edit aria-label="Edit">${PV_SVG.edit}</button>
      </div>
    </div>
    <div class="setting-card setting-speed-pair metric-setting" data-setting-card="showSpeed" data-checked="true" data-speed-fx="false">
      <div class="setting-head setting-pair-head">
        <div class="setting-pair-item">
          <label class="setting-check">
            <input id="setting-show-speed" name="showSpeed" type="checkbox" checked aria-describedby="help-speed-pair" />
            <span data-i18n="showSpeed"></span>
          </label>
        </div>
        <div class="setting-pair-item" data-setting-card="speedAnimation" data-checked="false" data-parent-off="false">
          <label class="setting-sub-check">
            <input id="setting-speed-animation" name="speedAnimation" type="checkbox" aria-describedby="help-speed-pair" />
            <span data-i18n="speedAnimation"></span>
          </label>
        </div>
        <span class="setting-help-dot" aria-hidden="true">?</span>
      </div>
      <div class="setting-preview" aria-hidden="true">
        <div class="pv-speed-cap">
          <span class="pv-pill">${PV_SVG.db}<span>42%</span><span class="pv-sc-val"><span class="pv-sa-dot"></span><span>38.4 tok/s</span></span></span>
        </div>
      </div>
      <div class="metric-help" id="help-speed-pair" role="tooltip" data-i18n="speedPairTip"></div>
    </div>
    ${renderCheckCard({ id: 'setting-show-compaction-count', key: 'showCompactionCount', checked: DEFAULT_SETTINGS.showCompactionCount })}
    <div class="setting-card setting-option-card" data-setting-card="showContextBreakdown" data-layout-key="contextLayout" data-checked="true" data-layout="columns">
      <div class="setting-head">
        <label class="setting-check"><input id="setting-show-context-breakdown" name="showContextBreakdown" type="checkbox" checked /><span data-i18n="showContextBreakdown"></span></label>
      </div>
      <div class="pv-detail-pop" data-preview-group="context" data-open="true" data-layout="columns">
        <div class="pv-detail-rail">
          ${renderSeg('contextLayout', LAYOUT_OPTIONS)}
          <span class="setting-opts-extra" data-for-layout="rows">${renderSeg('contextMarker', MARKER_OPTIONS)}</span>
        </div>
        <div class="pv-detail-card pv-fields" data-for-layout="columns" data-field-editor data-order-setting="columnOrder">${renderFieldEditor(DEFAULT_SETTINGS, presentation.dictionaries.en)}</div>
        <div class="pv-detail-card pv-live" data-for-layout="rows" aria-hidden="true"><div class="list">
          ${PV_CONTEXT_ITEMS.map(([key, color, value, pct]) => `<div class="item-row"><span class="dot" style="background:${color}"></span><div class="item-body"><span class="item-label" data-i18n="${key}"></span><span class="item-k">${value}</span><span class="item-pct">${pct}</span></div></div>`).join('')}
        </div></div>
      </div>
    </div>
    <div class="setting-card metric-setting" data-setting-card="showRequestMetrics" data-checked="true">
      <div class="setting-head setting-pair-head">
        <div class="setting-pair-item">
          <label class="setting-check">
            <input id="setting-show-request-metrics" name="showRequestMetrics" type="checkbox" checked aria-describedby="help-request-metrics" />
            <span data-i18n="showRequestMetrics"></span>
          </label>
        </div>
        <div class="setting-pair-item" data-setting-card="showAvgTps" data-checked="${DEFAULT_SETTINGS.showAvgTps}" data-parent-off="false">
          <label class="setting-sub-check">
            <input id="setting-show-avg-tps" name="showAvgTps" type="checkbox"${DEFAULT_SETTINGS.showAvgTps ? ' checked' : ''} aria-describedby="help-request-metrics" />
            <span data-i18n="showAvgTps"></span>
          </label>
        </div>
        <span class="setting-help-dot" aria-hidden="true">?</span>
      </div>
      <div class="setting-preview" aria-hidden="true">${PV_CARD_PREVIEW.showRequestMetrics}</div>
      <div class="metric-help" id="help-request-metrics" role="tooltip" data-i18n="requestSectionTip"></div>
    </div>
    <div class="setting-card setting-option-card metric-setting" data-setting-card="showTurnMetrics" data-layout-key="turnLayout" data-checked="${DEFAULT_SETTINGS.showTurnMetrics}" data-layout="columns">
      <div class="setting-head">
        <label class="setting-check"><input id="setting-show-turn-metrics" name="showTurnMetrics" type="checkbox"${DEFAULT_SETTINGS.showTurnMetrics ? ' checked' : ''} aria-describedby="help-turn-metrics" /><span data-i18n="showTurnMetrics"></span></label>
        <span class="setting-help-dot" aria-hidden="true">?</span>
      </div>
      <div class="metric-help" id="help-turn-metrics" role="tooltip" data-i18n="turnSectionTip"></div>
      <div class="pv-detail-pop" data-preview-group="turn" data-open="${DEFAULT_SETTINGS.showTurnMetrics}">
        <div class="pv-detail-rail">
          ${renderSeg('turnLayout', LAYOUT_OPTIONS)}
          <span class="setting-opts-extra" data-for-layout="rows">${renderSeg('turnMarker', MARKER_OPTIONS)}</span>
        </div>
        <div class="pv-detail-card pv-live" aria-hidden="true"><div class="turn-bar-list">
          ${PV_TURN_ITEMS.map(([key, labelKey, value]) => `<div class="turn-bar-item" data-turn-row="${key}"><span class="turn-bar-line"></span><span class="turn-bar-label" data-i18n="${labelKey}"></span>${key === 'requests' ? '<span class="turn-bar-short" data-i18n="turnReqsShort" aria-hidden="true">Re</span>' : ''}<span class="turn-bar-val">${value}</span></div>`).join('')}
        </div></div>
      </div>
    </div>
    ${renderCheckCard({ id: 'setting-show-conversation-usage', key: 'showConversationUsage', checked: DEFAULT_SETTINGS.showConversationUsage })}

    ${renderScopeHeader('quota', 'quotaCapsuleSection', 'showQuotaCapsule', 'showQuotaSidebar')}
    ${renderPickCard('quotaIndicator', [
      ['ring', 'ring', PV_SVG.ring],
      ['bar', 'bar', '<span class="pv-ico-bar"><i></i></span>'],
    ])}
    ${renderPickCard('resetFormat', [
      ['compact', 'compactTime', '4h 55m'],
      ['localized', 'localizedTime', '<span data-stats-i18n="localizedTimeSample"></span>'],
    ])}
    ${renderCheckCard({ id: 'setting-hide-unavailable-quota', key: 'hideUnavailableQuota', checked: DEFAULT_SETTINGS.hideUnavailableQuota })}
    ${renderCheckCard({ id: 'setting-highlight-active-model', key: 'highlightActiveModel', checked: false })}
    ${!ide ? `<div class="setting-card metric-setting" data-setting-card="showGeminiResets" data-checked="${DEFAULT_SETTINGS.showGeminiResets}">
      <div class="setting-head setting-pair-head">
        <div class="setting-pair-item">
          <label class="setting-check">
            <input id="setting-gemini-resets" name="showGeminiResets" type="checkbox" aria-describedby="help-setting-gemini-resets" />
            <span data-i18n="showGeminiResets"></span>
          </label>
        </div>
        <div class="setting-pair-item" data-setting-card="showGeminiResetsSource" data-checked="${DEFAULT_SETTINGS.showGeminiResetsSource}">
          <label class="setting-sub-check">
            <input id="setting-gemini-resets-source" name="showGeminiResetsSource" type="checkbox"${DEFAULT_SETTINGS.showGeminiResetsSource ? ' checked' : ''} />
            <span data-i18n="showGeminiResetsSource"></span>
          </label>
        </div>
        <span class="setting-help-dot" aria-hidden="true">?</span>
      </div>
      <div class="metric-help" id="help-setting-gemini-resets" role="tooltip" data-i18n="showGeminiResetsTip"></div>
    </div>` : ''}
    ${typeof quotaExporter?.publish === 'function' ? renderCheckCard({ id: 'setting-export-quota-json', key: 'exportQuotaJson', tip: 'exportQuotaJsonTip', checked: DEFAULT_SETTINGS.exportQuotaJson }) : ''}

    ${renderScopeHeader('usage', 'usageSection', 'showUsageCapsule', 'showUsageSidebar')}
    ${renderCheckCard({ id: 'setting-usage-activity', helpId: 'usage-scope', key: 'showUsageActivity', tip: 'usageSectionTip', checked: DEFAULT_SETTINGS.showUsageActivity })}
    ${renderCheckCard({ id: 'setting-model-usage', key: 'showModelUsage', checked: DEFAULT_SETTINGS.showModelUsage })}
    ${quotaHistory ? renderCheckCard({ id: 'setting-quota-history', helpId: 'quota-history-scope', key: 'showQuotaHistory', tip: 'showQuotaHistoryTip', checked: DEFAULT_SETTINGS.showQuotaHistory }) : ''}
    ${renderCheckCard({ id: 'setting-usage-tooltip-delay', helpId: 'usage-tooltip-delay', key: 'usageTooltipDelay', tip: 'usageTooltipDelayTip', checked: DEFAULT_SETTINGS.usageTooltipDelay })}

    ${renderScopeHeader('alert', 'alertCapsuleSection', 'showAlertCapsule', 'showAlertSidebar')}
    ${renderCheckCard({ id: 'setting-request-errors', key: 'showRequestErrors', checked: true })}
    <div class="setting-card setting-threshold-card" data-setting-card="showQueueWarnings" data-checked="${DEFAULT_SETTINGS.showQueueWarnings}" data-editing="false">
      <div class="setting-head">
        <label class="setting-check">
          <input id="setting-queue-warnings" name="showQueueWarnings" type="checkbox"${DEFAULT_SETTINGS.showQueueWarnings ? ' checked' : ''} />
          <span data-i18n="showQueueWarnings"></span>
        </label>
      </div>
      <div class="pv-threshold-row">
        <div class="setting-preview" aria-hidden="true">${PV_CARD_PREVIEW.showQueueWarnings}</div>
        <div class="setting-thresholds">
          <label class="setting-num" data-input-setting="queueWarnSec">
            <span class="setting-num-dot setting-num-warn" aria-hidden="true"></span>
            <input id="setting-queue-warn-sec" name="queueWarnSec" type="number" min="1" max="999" step="1" value="${DEFAULT_SETTINGS.queueWarnSec}" inputmode="numeric" />
            <span class="setting-num-unit">s</span>
          </label>
        </div>
        <button type="button" class="pv-edit-btn" data-threshold-edit aria-label="Edit">${PV_SVG.edit}</button>
      </div>
    </div>
    <div class="setting-card setting-threshold-card metric-setting" data-setting-card="showSubagentAlerts" data-checked="${DEFAULT_SETTINGS.showSubagentAlerts}" data-editing="false">
      <div class="setting-head" tabindex="0" aria-describedby="help-subagent-alerts">
        <label class="setting-check">
          <input id="setting-subagent-alerts" name="showSubagentAlerts" type="checkbox"${DEFAULT_SETTINGS.showSubagentAlerts ? ' checked' : ''} aria-describedby="help-subagent-alerts" />
          <span data-i18n="showSubagentAlerts"></span>
        </label>
        <span class="setting-help-dot" aria-hidden="true">?</span>
      </div>
      <div class="metric-help" id="help-subagent-alerts" role="tooltip" data-i18n="showSubagentAlertsTip"></div>
      <div class="pv-threshold-row">
        <div class="setting-preview" aria-hidden="true">${PV_CARD_PREVIEW.showSubagentAlerts}</div>
        <div class="setting-thresholds">
          <label class="setting-num" data-input-setting="subagentStallMin">
            <span class="setting-num-dot setting-num-warn" aria-hidden="true"></span>
            <input id="setting-subagent-stall-min" name="subagentStallMin" type="number" min="1" max="120" step="1" value="${DEFAULT_SETTINGS.subagentStallMin}" inputmode="numeric" />
            <span class="setting-num-unit">m</span>
          </label>
        </div>
        <button type="button" class="pv-edit-btn" data-threshold-edit aria-label="Edit">${PV_SVG.edit}</button>
      </div>
    </div>

    ${chat || gitBranch || timeline || bubbleColors ? '<div class="settings-scope" data-settings-scope="chat" data-i18n="chatWindowSection"></div>' : ''}
    ${chat ? renderCheckCard({ id: 'setting-side-chat-capsules', helpId: 'side-chat-capsules', key: 'showSideChatCapsules', tip: 'sideChatCapsulesTip', checked: DEFAULT_SETTINGS.showSideChatCapsules }) : ''}
    ${gitBranch ? renderCheckCard({ id: 'setting-git-branch', helpId: 'git-branch', key: 'showGitBranch', tip: 'gitBranchTip', checked: DEFAULT_SETTINGS.showGitBranch }) : ''}
    ${timeline ? renderCheckCard({ id: 'setting-timeline', helpId: 'timeline', key: 'showTimeline', tip: 'showTimelineTip', checked: DEFAULT_SETTINGS.showTimeline }) : ''}
    ${bubbleColors ? `<div class="setting-card pv-bubble-card metric-setting" data-setting-card="customBubbleColorEnabled" data-checked="${DEFAULT_SETTINGS.customBubbleColorEnabled}">
      <div class="setting-head">
        <div class="pv-bubble-left">
          <label class="setting-check">
            <input id="setting-custom-bubble-color" name="customBubbleColorEnabled" type="checkbox"${DEFAULT_SETTINGS.customBubbleColorEnabled ? ' checked' : ''} aria-describedby="help-bubble-color" />
            <span data-i18n="customBubbleColor"></span>
          </label>
          <span class="setting-help-dot" aria-hidden="true">?</span>
        </div>
      </div>
      <div class="metric-help" id="help-bubble-color" role="tooltip" data-i18n="customBubbleColorHint"></div>
      <div class="pv-bubble-preview" id="pv-bubble-preview" data-colored="false" aria-hidden="true">
        <div class="pv-bubble-msg" data-i18n="bubblePreviewUser"></div>
        <div class="pv-bubble-reply" data-i18n="bubblePreviewAgent"></div>
      </div>
    </div>` : ''}

    ${launch ? `<div class="settings-scope" data-settings-scope="launch" data-i18n="launchSection"></div>
    ${renderCheckCard({ id: 'setting-launch-panel', helpId: 'launch-panel', key: 'launchPanel', tip: 'launchPanelTip', checked: DEFAULT_SETTINGS.launchPanel })}
    <div class="setting-card pv-launch-card" id="setting-launch-options"${DEFAULT_SETTINGS.launchPanel ? '' : ' hidden'}>
      <div class="pv-launch-row" data-setting-card="launchWallpaper">
        <span class="setting-label" data-i18n="launchWallpaper"></span>
        <span class="pv-launch-note" id="setting-launch-wallpaper-note" role="status" hidden></span>
        <span class="pv-launch-actions">
          <label class="pv-launch-btn"><input id="setting-launch-wallpaper-file" type="file" accept="image/*,.html,.htm,text/html" /><span data-i18n="launchWallpaperPick"></span></label>
          <button type="button" class="pv-launch-btn" id="setting-launch-wallpaper-crop" hidden><span data-i18n="launchWallpaperCrop"></span></button>
        </span>
      </div>
      <div class="pv-wp-grid" id="launch-wallpaper-grid" hidden></div>
      <label class="pv-launch-row" data-setting-card="launchLayout"><span class="setting-label" data-i18n="launchLayout"></span>
        <select name="launchLayout"><option value="top-left" data-i18n="launchLayoutTopLeft"></option><option value="bottom-left" data-i18n="launchLayoutBottomLeft"></option><option value="top-right" data-i18n="launchLayoutTopRight"></option><option value="bottom-right" data-i18n="launchLayoutBottomRight"></option></select>
      </label>
      <label class="pv-launch-row" data-setting-card="launchArrangement"><span class="setting-label" data-i18n="launchArrangement"></span>
        <select name="launchArrangement"><option value="vertical" data-i18n="launchArrVertical"></option><option value="horizontal-compact" data-i18n="launchArrCompact"></option><option value="horizontal-fill" data-i18n="launchArrFill"></option></select>
      </label>
      <label class="pv-launch-row" data-setting-card="launchStyle"><span class="setting-label" data-i18n="launchStyle"></span>
        <select name="launchStyle"><option value="glass" data-i18n="launchStyleGlass"></option><option value="dock" data-i18n="launchStyleDock"></option><option value="split" data-i18n="launchStyleSplit"></option></select>
      </label>
      <label class="pv-launch-row pv-launch-subrow" data-setting-card="launchImageEdge"><span class="setting-label" data-i18n="launchImageEdge"></span>
        <select name="launchImageEdge"><option value="crisp" data-i18n="launchEdgeCrisp"></option><option value="frame" data-i18n="launchEdgeFrame"></option></select>
      </label>
      <label class="pv-launch-row" data-setting-card="launchHeaderStyle"><span class="setting-label" data-i18n="launchHeaderStyle"></span>
        <select name="launchHeaderStyle"><option value="poster" data-i18n="launchHeaderPoster"></option><option value="poster-bottom" data-i18n="launchHeaderPosterBottom"></option><option value="pill" data-i18n="launchHeaderPill"></option></select>
      </label>
      <div class="pv-launch-sliders">
        <label class="pv-launch-srow" data-setting-card="launchPanelWidth"><span class="setting-label" data-i18n="launchPanelWidth"></span>
          <span class="pv-launch-end pv-launch-lo" data-i18n="launchWidthNarrow"></span><input name="launchPanelWidth" type="range" min="560" max="1440" step="20" /><span class="pv-launch-end" data-i18n="launchWidthWide"></span>
        </label>
        <label class="pv-launch-srow" data-setting-card="launchPanelHeight"><span class="setting-label" data-i18n="launchPanelHeight"></span>
          <span class="pv-launch-end pv-launch-lo" data-i18n="launchHeightAuto"></span><input name="launchPanelHeight" type="range" min="0" max="960" step="20" /><span class="pv-launch-end" data-i18n="launchHeightTall"></span>
        </label>
        <label class="pv-launch-srow" data-setting-card="launchInfoWidth"><span class="setting-label" data-i18n="launchInfoWidth"></span>
          <span class="pv-launch-end pv-launch-lo" data-i18n="launchWidthNarrow"></span><input name="launchInfoWidth" type="range" min="18" max="76" step="1" /><span class="pv-launch-end" data-i18n="launchWidthWide"></span>
        </label>
        <label class="pv-launch-srow" data-setting-card="launchInfoTransparency"><span class="setting-label" data-i18n="launchInfoTransparency"></span>
          <span class="pv-launch-end pv-launch-lo">0%</span><input name="launchInfoTransparency" type="range" min="0" max="100" step="1" /><span class="pv-bg-val" id="launch-info-transparency-val">${DEFAULT_SETTINGS.launchInfoTransparency}%</span>
        </label>
      </div>
      <div class="pv-crop-backdrop" id="launch-crop-modal" role="dialog" aria-modal="true" hidden>
        <div class="pv-crop-modal">
          <div class="pv-crop-head">
            <span class="pv-crop-title" data-i18n="launchCropTitle"></span>
            <span class="pv-crop-hint" data-i18n="launchCropHint"></span>
          </div>
          <div class="pv-crop-frame" id="launch-crop-frame" data-input-setting="launchFocusX">
            <div class="pv-crop-pic" id="launch-crop-pic" data-input-setting="launchFocusY"></div>
            <div class="pv-crop-grid" aria-hidden="true"></div>
            <div class="pv-crop-safe" id="launch-crop-safe" hidden aria-hidden="true"></div>
          </div>
          <label class="pv-crop-ctrl">
            <span data-i18n="launchCropZoom"></span>
            <input id="launch-crop-zoom" data-input-setting="launchImageZoom" type="range" min="100" max="300" step="1" value="100" />
            <span class="pv-crop-pct" id="launch-crop-pct">100%</span>
          </label>
          <div class="pv-crop-actions">
            <button type="button" class="pv-launch-btn" id="launch-crop-reset"><span data-i18n="launchCropReset"></span></button>
            <span class="pv-crop-right">
              <button type="button" class="pv-launch-btn" id="launch-crop-cancel"><span data-i18n="launchCropCancel"></span></button>
              <button type="button" class="pv-launch-btn primary" id="launch-crop-save"><span data-i18n="launchCropSave"></span></button>
            </span>
          </div>
        </div>
      </div>
      <div class="pv-launch-col" data-setting-card="launchGreeting">
        <textarea class="pv-launch-text" name="launchGreeting" rows="2" maxlength="200" spellcheck="false" autocomplete="off"></textarea>
      </div>
      <div class="pv-launch-mods">
        <label class="setting-check" data-setting-card="launchShowQuota"><input name="launchShowQuota" type="checkbox"${DEFAULT_SETTINGS.launchShowQuota ? ' checked' : ''} /><span data-i18n="launchShowQuota"></span></label>
        <label class="setting-check" data-setting-card="launchShowUsage"><input name="launchShowUsage" type="checkbox"${DEFAULT_SETTINGS.launchShowUsage ? ' checked' : ''} /><span data-i18n="launchShowUsage"></span></label>
        <label class="setting-check" data-setting-card="launchShowHeatmap"><input name="launchShowHeatmap" type="checkbox"${DEFAULT_SETTINGS.launchShowHeatmap ? ' checked' : ''} /><span data-i18n="launchShowHeatmap"></span></label>
        <span class="pv-launch-mod-inline">
          <label class="setting-check" data-setting-card="launchShowModels"><input name="launchShowModels" type="checkbox"${DEFAULT_SETTINGS.launchShowModels ? ' checked' : ''} /><span data-i18n="launchShowModels"></span></label>
          <select name="launchModelsStyle" data-setting-card="launchModelsStyle"><option value="vertical" data-i18n="launchModelsVertical"></option><option value="horizontal" data-i18n="launchModelsHorizontal"></option></select>
        </span>
      </div>
    </div>` : ''}

    ${wallpaper ? `<div class="settings-scope" data-settings-scope="wallpaper" data-i18n="bgWallpaperSection"></div>
    ${renderCheckCard({ id: 'setting-bg-wallpaper', key: 'bgWallpaperEnabled', checked: DEFAULT_SETTINGS.bgWallpaperEnabled })}
    <div class="setting-card pv-launch-card" id="setting-bg-wallpaper-options"${DEFAULT_SETTINGS.bgWallpaperEnabled ? '' : ' hidden'} data-input-setting="bgFocusX">
      <div class="pv-launch-row metric-setting" data-setting-card="bgWallpaper" data-input-setting="bgFocusY">
        <span class="setting-head pv-bubble-left"><span class="setting-label" data-i18n="bgWallpaper"></span><span class="setting-help-dot" aria-hidden="true">?</span></span>
        <span class="pv-launch-note" id="setting-bg-wallpaper-note" role="status" hidden></span>
        <span class="pv-launch-actions" data-input-setting="bgImageZoom">
          <label class="pv-launch-btn"><input id="setting-bg-wallpaper-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-describedby="help-bg-wallpaper" /><span data-i18n="bgWallpaperPick"></span></label>
          <button type="button" class="pv-launch-btn" id="setting-bg-wallpaper-crop" hidden><span data-i18n="bgWallpaperCrop"></span></button>
        </span>
        <div class="metric-help" id="help-bg-wallpaper" role="tooltip" data-i18n="bgWallpaperHint"></div>
      </div>
      <div class="pv-wp-grid" id="bg-wallpaper-grid" hidden></div>
      <div class="pv-launch-row">
        <span class="setting-label" data-i18n="bgWallpaperPreset"></span>
        <div class="pv-bg-presets" role="group">
          <button type="button" class="pv-launch-btn pv-bg-preset" data-bg-preset="inner" data-i18n="bgWallpaperPresetInner"></button>
          <button type="button" class="pv-launch-btn pv-bg-preset" data-bg-preset="outer" data-i18n="bgWallpaperPresetOuter"></button>
          <button type="button" class="pv-launch-btn pv-bg-preset" data-bg-preset="all" data-i18n="bgWallpaperPresetAll"></button>
        </div>
      </div>
      <div class="pv-launch-sliders">
        <label class="pv-launch-srow" data-setting-card="bgInnerOpacity"><span class="setting-label" data-i18n="bgInnerOpacity"></span>
          <span class="pv-launch-end pv-launch-lo">0%</span><input name="bgInnerOpacity" type="range" min="0" max="100" step="1" /><span class="pv-bg-val" id="bg-inner-opacity-val">20%</span>
        </label>
        <label class="pv-launch-srow" data-setting-card="bgOuterOpacity"><span class="setting-label" data-i18n="bgOuterOpacity"></span>
          <span class="pv-launch-end pv-launch-lo">0%</span><input name="bgOuterOpacity" type="range" min="0" max="100" step="1" /><span class="pv-bg-val" id="bg-outer-opacity-val">35%</span>
        </label>
        <label class="pv-launch-srow" data-setting-card="bgBlur"><span class="setting-label" data-i18n="bgBlur"></span>
          <span class="pv-launch-end pv-launch-lo">0px</span><input name="bgBlur" type="range" min="0" max="24" step="1" /><span class="pv-bg-val" id="bg-blur-val">0px</span>
        </label>
      </div>
    </div>` : ''}

    ${desktopPet || inputPet ? '<div class="settings-scope" data-settings-scope="pet" data-i18n="inputPetSection"></div>' : ''}
    ${desktopPet ? renderCheckCard({ id: 'setting-desktop-pet', helpId: 'desktop-pet', key: 'showDesktopPet', tip: 'desktopPetTip', checked: DEFAULT_SETTINGS.showDesktopPet }) : ''}
    ${inputPet ? `${renderCheckCard({ id: 'setting-input-pet', helpId: 'input-pet', key: 'inputPet', tip: 'inputPetTip', checked: DEFAULT_SETTINGS.inputPet })}
    <div class="setting-card pv-launch-card" id="setting-pet-options"${DEFAULT_SETTINGS.inputPet ? '' : ' hidden'}>
      <label class="pv-launch-row" data-setting-card="inputPetKind"><span class="setting-label" data-i18n="inputPetKind"></span>
        <select name="inputPetKind"><option value="sprite" data-i18n="inputPetKindSprite"></option><option value="custom" data-i18n="inputPetKindCustom"></option></select>
      </label>
      <div class="pv-launch-sliders">
        <label class="pv-launch-srow" data-setting-card="inputPetSize"><span class="setting-label" data-i18n="inputPetSize"></span>
          <span class="pv-launch-end pv-launch-lo" data-i18n="launchImageSmall"></span><input name="inputPetSize" type="range" min="40" max="112" step="4" /><span class="pv-launch-end" data-i18n="launchImageLarge"></span>
        </label>
      </div>
      <div class="pv-launch-card" id="setting-pet-custom" data-setting-card="inputPetImages" hidden>
        <div class="pv-launch-row" data-pet-state="idle"><span class="setting-label" data-i18n="petState_idle"></span><span class="pv-launch-note" role="status" hidden></span><span class="pv-launch-actions"><label class="pv-launch-btn"><input type="file" accept="image/*" data-pet-file="idle" /><span data-i18n="launchWallpaperPick"></span></label><button type="button" class="pv-launch-btn" data-pet-remove="idle" hidden><span data-i18n="launchWallpaperRemove"></span></button></span></div>
        <div class="pv-launch-row" data-pet-state="running"><span class="setting-label" data-i18n="petState_running"></span><span class="pv-launch-note" role="status" hidden></span><span class="pv-launch-actions"><label class="pv-launch-btn"><input type="file" accept="image/*" data-pet-file="running" /><span data-i18n="launchWallpaperPick"></span></label><button type="button" class="pv-launch-btn" data-pet-remove="running" hidden><span data-i18n="launchWallpaperRemove"></span></button></span></div>
        <div class="pv-launch-row" data-pet-state="done"><span class="setting-label" data-i18n="petState_done"></span><span class="pv-launch-note" role="status" hidden></span><span class="pv-launch-actions"><label class="pv-launch-btn"><input type="file" accept="image/*" data-pet-file="done" /><span data-i18n="launchWallpaperPick"></span></label><button type="button" class="pv-launch-btn" data-pet-remove="done" hidden><span data-i18n="launchWallpaperRemove"></span></button></span></div>
        <div class="pv-launch-row" data-pet-state="failed"><span class="setting-label" data-i18n="petState_failed"></span><span class="pv-launch-note" role="status" hidden></span><span class="pv-launch-actions"><label class="pv-launch-btn"><input type="file" accept="image/*" data-pet-file="failed" /><span data-i18n="launchWallpaperPick"></span></label><button type="button" class="pv-launch-btn" data-pet-remove="failed" hidden><span data-i18n="launchWallpaperRemove"></span></button></span></div>
        <div class="pv-launch-row" data-pet-state="sleeping"><span class="setting-label" data-i18n="petState_sleeping"></span><span class="pv-launch-note" role="status" hidden></span><span class="pv-launch-actions"><label class="pv-launch-btn"><input type="file" accept="image/*" data-pet-file="sleeping" /><span data-i18n="launchWallpaperPick"></span></label><button type="button" class="pv-launch-btn" data-pet-remove="sleeping" hidden><span data-i18n="launchWallpaperRemove"></span></button></span></div>
        <div class="pv-launch-note" data-i18n="inputPetCustomHint"></div>
      </div>
    </div>` : ''}

    ${!ide ? `<div class="settings-scope" data-settings-scope="ssh" data-i18n="sshSection"></div>
    ${renderCheckCard({ id: 'setting-ssh-bridge', helpId: 'ssh-bridge', key: 'sshBridgeEnabled', tip: 'sshBridgeTip', checked: DEFAULT_SETTINGS.sshBridgeEnabled })}
    <div class="setting-card pv-launch-card" id="setting-ssh-bridge-options"${DEFAULT_SETTINGS.sshBridgeEnabled ? '' : ' hidden'}>
      <div class="pv-launch-col" data-setting-card="sshBridgeTargets">
        <span class="setting-label" data-i18n="sshBridgeTargets"></span>
        <input class="pv-launch-text" name="sshBridgeTargets" type="text" maxlength="240" spellcheck="false" autocomplete="off" />
      </div>
      <div class="pv-launch-row">
        <span class="pv-launch-note" id="setting-ssh-bridge-status" role="status"></span>
        <span class="pv-launch-actions">
          <button type="button" class="pv-launch-btn" id="setting-ssh-bridge-restart" data-i18n="sshBridgeRestart"></button>
        </span>
      </div>
    </div>` : ''}
  </section>

  <section class="settings settings-fx sidebar-view" id="sidebar-fx" role="tabpanel" aria-labelledby="sidebar-tab-fx" tabindex="0" hidden>
    <div class="settings-scope metric-setting fx-native-scope">
      <label class="setting-head fx-toggle-head" data-setting-card="modelEffortPicker">
        <span class="setting-label" data-i18n="nativeModelCapsule"></span>
        <span class="setting-help-dot" aria-hidden="true">?</span>
        <input id="setting-native-model-capsule" name="modelEffortPicker" type="checkbox" aria-describedby="help-native-model-capsule"${DEFAULT_SETTINGS.modelEffortPicker ? '' : ' checked'} />
      </label>
      <div class="metric-help" id="help-native-model-capsule" role="tooltip" data-i18n="nativeModelCapsuleTip"></div>
    </div>
    <div class="setting-card setting-model-card" data-hide-model-tags="${DEFAULT_SETTINGS.hideModelTags}" data-hide-default-effort="${DEFAULT_SETTINGS.hideDefaultEffort}" data-show-model-dots="${DEFAULT_SETTINGS.showModelDots}">
      <label class="fx-toggle-head" data-setting-card="hoverModelMenu">
        <span class="setting-label" data-i18n="hoverModelMenu"></span>
        <input id="setting-hover-model-menu" name="hoverModelMenu" type="checkbox"${DEFAULT_SETTINGS.hoverModelMenu ? ' checked' : ''} />
      </label>
      <label class="fx-toggle-head" data-setting-card="hideModelTags">
        <span class="setting-label" data-i18n="hideModelTags"></span>
        <input id="setting-hide-model-tags" name="hideModelTags" type="checkbox"${DEFAULT_SETTINGS.hideModelTags ? ' checked' : ''} />
      </label>
      <label class="fx-toggle-head" data-setting-card="hideDefaultEffort">
        <span class="setting-label" data-i18n="hideDefaultEffort"></span>
        <input id="setting-hide-default-effort" name="hideDefaultEffort" type="checkbox"${DEFAULT_SETTINGS.hideDefaultEffort ? ' checked' : ''} />
      </label>
      <label class="fx-toggle-head" data-setting-card="showModelDots">
        <span class="setting-label" data-i18n="showModelDots"></span>
        <input id="setting-show-model-dots" name="showModelDots" type="checkbox"${DEFAULT_SETTINGS.showModelDots ? ' checked' : ''} />
      </label>
      <label class="fx-toggle-head" data-setting-card="customizeModelList">
        <span class="setting-label" data-i18n="customizeModelList"></span>
        <input id="setting-customize-model-list" name="customizeModelList" type="checkbox" aria-controls="setting-model-list"${DEFAULT_SETTINGS.customizeModelList ? ' checked' : ''} />
      </label>
      <div class="pv-model-list" id="setting-model-list" data-toggle-setting="hiddenModels" role="group" hidden></div>
      <label class="fx-toggle-head" data-setting-card="showEffortBar">
        <span class="setting-label" data-i18n="showEffortBar"></span>
        <input name="showEffortBar" type="checkbox"${DEFAULT_SETTINGS.showEffortBar ? ' checked' : ''} />
      </label>
      <div class="setting-preview" aria-hidden="true">
        <div class="pv-mp">
          <span class="pv-mp-row">
            <span class="pv-mp-row-main"><span class="pv-mp-dot"></span><span class="pv-mp-row-name">Gemini 4 Neon</span><span class="pv-mp-row-effort">High</span><span class="pv-mp-row-tag">New</span></span>
            <span class="pv-mp-row-chev"><svg viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M504-480 320-664l56-56 240 240-240 240-56-56 184-184Z"/></svg></span>
          </span>
          <div class="pv-effort-bar">${EFFORT_TRACK_MARKUP}</div>
        </div>
      </div>
    </div>

    <div class="settings-scope metric-setting" data-settings-scope="fx-slider">
      <div class="setting-head" tabindex="0" aria-describedby="help-effort-bar">
        <span class="settings-scope-title" data-i18n="fxSliderSection"></span>
        <span class="setting-help-dot" aria-hidden="true">?</span>
      </div>
      <div class="metric-help" id="help-effort-bar" role="tooltip"><span data-i18n="effortBarCredit"></span><code>LLYSH-HANNARI/antigravity-Codex-Claude-effort-slider</code><span data-i18n="effortBarCreditSuffix"></span></div>
    </div>
    ${renderFxPickCard('effortTheme', [
      ['auto', 'themeAuto'],
      ['gemini', 'themeGemini'],
      ['claude', 'themeClaude'],
      ['codex', 'themeCodex'],
    ])}
    <div class="setting-card is-sub" id="fx-slider-themes-card">
      <div class="setting-head" id="fx-gemini-card" data-setting-card="geminiTheme"><span class="setting-label" data-i18n="geminiTheme"></span>
        <div class="pv-pick-inline fx-pick-wrap">
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="geminiTheme" data-pick-value="physical" data-pick-label="geminiPhysical"><span data-i18n="geminiPhysical"></span></button>
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="geminiTheme" data-pick-value="ribbon" data-pick-label="geminiRibbon"><span data-i18n="geminiRibbon"></span></button>
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="geminiTheme" data-pick-value="nebula" data-pick-label="geminiNebula"><span data-i18n="geminiNebula"></span></button>
        </div>
      </div>
      <div class="setting-head" id="fx-claude-card" data-setting-card="claudeTheme"><span class="setting-label" data-i18n="claudeTheme"></span>
        <div class="pv-pick-inline fx-pick-wrap">
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="claudeTheme" data-pick-value="matrix" data-pick-label="claudeMatrix"><span data-i18n="claudeMatrix"></span></button>
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="claudeTheme" data-pick-value="bars" data-pick-label="claudeBars"><span data-i18n="claudeBars"></span></button>
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="claudeTheme" data-pick-value="spark" data-pick-label="claudeSpark"><span data-i18n="claudeSpark"></span></button>
        </div>
      </div>
    </div>
    ${renderFxPickCard('effortMotion', [
      ['fast', 'motionFast'],
      ['full', 'motionFull'],
    ])}
    ${renderFxPickCard('effortTicks', [
      ['highlight', 'ticksHighlight'],
      ['dim', 'ticksDim'],
      ['hidden', 'ticksHidden'],
    ])}

    <div class="settings-scope" data-i18n="fxOrchestratorSection"></div>
    ${renderFxPickCard('orchestratorMode', [
      ['follow', 'orchModeFollow'],
      ['dock', 'orchModeDock'],
      ['custom3d', 'orchModeCustom3d'],
    ])}
    <div class="setting-card is-sub" id="fx-orch-custom3d-card" data-setting-card="orchestrator3dStyle" hidden>
      <div class="setting-head"><span class="setting-label" data-i18n="geminiTheme"></span>
        <div class="pv-pick-inline fx-pick-wrap">
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="orchestrator3dStyle" data-pick-value="chamber" data-pick-label="orch3dChamber"><span data-i18n="orch3dChamber"></span></button>
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="orchestrator3dStyle" data-pick-value="helix" data-pick-label="orch3dHelix"><span data-i18n="orch3dHelix"></span></button>
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="orchestrator3dStyle" data-pick-value="orbital" data-pick-label="orch3dOrbital"><span data-i18n="orch3dOrbital"></span></button>
        </div>
      </div>
      <div class="setting-head"><span class="setting-label" data-i18n="claudeTheme"></span>
        <div class="pv-pick-inline fx-pick-wrap">
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="orchestrator3dStyle" data-pick-value="c-matrix" data-pick-label="orch3dMatrix"><span data-i18n="orch3dMatrix"></span></button>
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="orchestrator3dStyle" data-pick-value="c-louver" data-pick-label="orch3dLouver"><span data-i18n="orch3dLouver"></span></button>
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="orchestrator3dStyle" data-pick-value="c-spark" data-pick-label="orch3dSpark"><span data-i18n="orch3dSpark"></span></button>
        </div>
      </div>
      <div class="setting-head"><span class="setting-label" data-i18n="codexTheme"></span>
        <div class="pv-pick-inline fx-pick-wrap">
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="orchestrator3dStyle" data-pick-value="nebula" data-pick-label="codexNebula"><span data-i18n="codexNebula"></span></button>
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="orchestrator3dStyle" data-pick-value="beam" data-pick-label="codexBeam"><span data-i18n="codexBeam"></span></button>
          <button type="button" class="pv-swatch fx-swatch" data-pick-setting="orchestrator3dStyle" data-pick-value="orb" data-pick-label="codexOrb"><span data-i18n="codexOrb"></span></button>
        </div>
      </div>
    </div>
    ${renderFxPickCard('orchestratorIcon', [
      ['prism', 'orchIconPrism', FX_ICON_SVG.prism],
      ['gravity', 'orchIconGravity', FX_ICON_SVG.gravity],
      ['semicircle', 'orchIconSemicircle', FX_ICON_SVG.semicircle],
      ['none', 'orchIconNone'],
    ])}

    <div class="settings-scope" data-i18n="fxPreviewSection"></div>
    <div class="pv-detail-card fx-preview-card">
      <button type="button" id="fx-orch-stage" class="fx-orch-stage" data-fx-preview="orch" aria-pressed="true" data-shape="pill">
        <canvas id="fx-orch-canvas" style="position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;"></canvas>
        <span id="fx-orch-label" class="fx-orch-label"></span>
      </button>
      <div id="fx-preview-rows" class="fx-pv-rows"></div>
    </div>
  </section>

  </main>
  <script${ide ? ' nonce="' + ide.nonce + '"' : ''}>
    ${getPresentationScript()}
    const presentation = globalThis.__agyCapsulePresentation;
    const usageUi = (${createUsagePresentation.toString()})(presentation.formatTokens, presentation.escapeHtml);
    const quotaHistoryUi = (${createQuotaHistoryPresentation.toString()})(presentation.formatGroupTitle, presentation.escapeHtml);
    const quotaHistorySupported = ${quotaHistory};
    const motionThemesApi = (${createMotionThemes.toString()})();
    const FX_ICONS = ${JSON.stringify(FX_ICON_SVG)};
    ${renderFieldEditor.toString()}
    let prefs = ${JSON.stringify(DEFAULT_SETTINGS)};
    let prefsSig = JSON.stringify(prefs);
    let labels = presentation.apply(document.body, prefs);
    let settingsLabels = presentation.dictionaries[prefs.settingsLanguage];
    const versionPanel = ${ide ? '{sync(){},checkAutomatically(){}}' : 'null'} ?? (${createVersionPanel.toString()})(
      document.getElementById('version-panel'),
      async mode => {
        const res = await postApi('${VERSION_ROUTE}', { mode }, AbortSignal.timeout(6000));
        return res.json();
      },
      saveSettings,
      async version => {
        const res = await postApi('${UPDATE_ROUTE}', { version }, AbortSignal.timeout(60_000));
        return res.json();
      },
      undefined,
      ${JSON.stringify(diagnosticSystem)},
    );
    let savingSettings = false;
    let settingsEpoch = 0;
    let lastData = null, refreshing = false, refreshFailures = 0, restartingSshBridge = false;
    let conversationId = null, conversationEpoch = 0;
    let sampleCode = '', sampleCount = 0, healthCode = '';
    let usageData = null;
    let usageDueAt = 0;
    let usageBusy = false;
    let usageScale = 'day';
    let usagePeriod = 'day';
    let usageAnchor = null;
    let usageCalendarOpen = false;
    let usageCalendarCursor = null;
    const usageKeys = { activity: '', models: '', quotaHistory: '' };
    let qhData = null;
    let qhDueAt = 0;
    let qhBusy = false;
    let qhPool = '';
    let qhWindow = '5h';
    let qhShift = 0;
    let qhConfirmClear = false;
    let qhConfirmTimer = null;
    let qhClearError = false;
    let usageTipTarget = null;
    let usageTipTimer = null;
    let usageTipPending = null;
    function clearUsageTipTimer() {
      if (usageTipTimer !== null) {
        clearTimeout(usageTipTimer);
        usageTipTimer = null;
      }
      usageTipPending = null;
    }
    const SUPPRESSED_TIP_SEL = '[data-context-tip="overview"], [data-pick-setting="themeColor"], .pv-field-row, [data-usage-calendar-toggle], .usage-range';
    let lastPointer = null;
    function formatPlainTipHtml(text, target) {
      const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const lines = String(text || '').split(/\\r?\\n/).map(s => s.trim()).filter(Boolean);
      if (!lines.length) return '';
      if (target?.matches?.('[data-generation-row], [data-generation-row] *')) {
        return '<div style="white-space:normal;color:var(--foreground,#ebebeb)">' + esc(lines[0]) + '</div>';
      }
      if (target?.hasAttribute?.('data-quota-tooltip')) {
        return lines.map(line => '<div style="white-space:normal;color:var(--foreground,#ebebeb)">' + esc(line) + '</div>').join('');
      }
      if (lines.length === 1) {
        return '<div style="white-space:normal;color:var(--foreground,#ebebeb)">' + esc(lines[0]) + '</div>';
      }
      return lines.map((line, idx) => '<div style="white-space:normal;' + (idx === 0 ? 'color:var(--foreground,#ebebeb)' : 'color:var(--muted-foreground,#8e8e93);margin-top:2px') + '">' + esc(line) + '</div>').join('');
    }
    let stashedTitleEls = [];
    function stashTitlesUp(el) {
      for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
        if (node.hasAttribute('title')) {
          node.setAttribute('data-stashed-title', node.getAttribute('title') || '');
          node.removeAttribute('title');
          if (!stashedTitleEls.includes(node)) stashedTitleEls.push(node);
        }
      }
    }
    function restoreAllStashedTitles() {
      for (const el of stashedTitleEls) {
        const stashed = el.getAttribute?.('data-stashed-title');
        if (stashed !== null && stashed !== undefined) {
          el.setAttribute('title', stashed);
          el.removeAttribute('data-stashed-title');
        }
      }
      stashedTitleEls = [];
    }
    function hideUsageTip() {
      clearUsageTipTimer();
      if (usageTipTarget) {
        usageTipTarget.removeAttribute('data-tip-active');
        usageTipTarget = null;
      }
      restoreAllStashedTitles();
      const tip = document.getElementById('usage-tooltip');
      if (tip) tip.hidden = true;
    }
    function scheduleUsageTip(target) {
      if (prefs.usageTooltipDelay !== true) {
        clearUsageTipTimer();
        showUsageTip(target);
        return;
      }
      const tip = document.getElementById('usage-tooltip');
      if (target === usageTipTarget && tip && !tip.hidden) {
        positionUsageTip(target, tip);
        return;
      }
      if (target === usageTipPending) return;
      hideUsageTip();
      if (!target.getAttribute?.('data-usage-tip')) stashTitlesUp(target);
      usageTipPending = target;
      usageTipTimer = setTimeout(() => {
        usageTipTimer = null;
        if (usageTipPending === target) {
          usageTipPending = null;
          showUsageTip(target);
        }
      }, 1000);
    }
    function positionUsageTip(target, tip) {
      const box = tip.getBoundingClientRect();
      const pad = 8, gap = 8;
      const vw = window.innerWidth || 320;
      const vh = window.innerHeight || 500;
      if (!target.getAttribute?.('data-usage-tip') && lastPointer) {
        let left = lastPointer.x + 12;
        let top = lastPointer.y + 14;
        if (left + box.width + pad > vw) left = Math.max(pad, lastPointer.x - box.width - 10);
        if (top + box.height + pad > vh) top = Math.max(pad, lastPointer.y - box.height - 10);
        tip.style.left = Math.round(left) + 'px';
        tip.style.top = Math.round(top) + 'px';
        return;
      }
      const anchor = target.getBoundingClientRect();
      let top = anchor.top - box.height - gap;
      if (top < pad && anchor.bottom + gap + box.height <= vh - pad) top = anchor.bottom + gap;
      top = Math.max(pad, Math.min(vh - box.height - pad, top));
      let left = anchor.left + anchor.width / 2 - box.width / 2;
      left = Math.max(pad, Math.min(vw - box.width - pad, left));
      tip.style.left = Math.round(left) + 'px';
      tip.style.top = Math.round(top) + 'px';
    }
    function showUsageTip(target) {
      const tip = document.getElementById('usage-tooltip');
      if (!tip) return;
      const raw = target.getAttribute('data-usage-tip');
      const nativeTitle = raw ? '' : (target.getAttribute('data-stashed-title') ?? target.getAttribute('title') ?? '');
      if (!raw && !nativeTitle) { hideUsageTip(); return; }
      if (usageTipTarget !== target) {
        if (usageTipTarget) usageTipTarget.removeAttribute('data-tip-active');
        usageTipTarget = target;
        target.setAttribute('data-tip-active', '');
        tip.classList?.toggle('is-plain', !raw);
        if (raw) {
          tip.innerHTML = usageUi.tooltipHtml(raw);
        } else {
          stashTitlesUp(target);
          tip.innerHTML = formatPlainTipHtml(nativeTitle, target);
        }
      }
      tip.hidden = false;
      positionUsageTip(target, tip);
    }
    function usageBlocks() {
      const enabled = prefs.showUsageSidebar !== false;
      return {
        activity: enabled && prefs.showUsageActivity === true,
        models: enabled && prefs.showModelUsage === true,
        quotaHistory: enabled && quotaHistorySupported && prefs.showQuotaHistory === true,
      };
    }
    function usageTokensEnabled() {
      const shown = usageBlocks();
      return shown.activity || shown.models;
    }
    function usageEnabled() {
      const shown = usageBlocks();
      return shown.activity || shown.models || shown.quotaHistory;
    }
    function positionUsageCalendar() {
      const cal = document.getElementById('usage-calendar');
      const anchor = document.querySelector('[data-usage-calendar-toggle]');
      if (!cal || cal.hidden || !anchor) return;
      const rect = anchor.getBoundingClientRect();
      const box = cal.getBoundingClientRect();
      const pad = 8, gap = 6;
      const vw = window.innerWidth || 320;
      const vh = window.innerHeight || 500;
      let top = rect.bottom + gap;
      if (top + box.height > vh - pad && rect.top - gap - box.height >= pad) top = rect.top - box.height - gap;
      top = Math.max(pad, Math.min(vh - box.height - pad, top));
      let left = rect.left;
      left = Math.max(pad, Math.min(vw - box.width - pad, left));
      cal.style.left = Math.round(left) + 'px';
      cal.style.top = Math.round(top) + 'px';
    }
    function renderUsageCalendar() {
      const cal = document.getElementById('usage-calendar');
      if (!cal) return;
      if (!usageCalendarOpen || !usageData || !usageBlocks().models || usagePeriod === 'month') {
        cal.hidden = true;
        return;
      }
      const today = usageUi.localDay(Date.now());
      cal.innerHTML = usageUi.calendarHtml(usageData, {
        today,
        period: usagePeriod,
        anchor: usageAnchor,
        cursor: usageCalendarCursor,
        language: document.body.dataset.language,
      });
      cal.hidden = false;
      positionUsageCalendar();
    }
    function closeUsageCalendar({ redraw = true } = {}) {
      if (!usageCalendarOpen) return;
      usageCalendarOpen = false;
      usageCalendarCursor = null;
      const cal = document.getElementById('usage-calendar');
      if (cal) cal.hidden = true;
      if (redraw) renderUsage();
    }
    function openUsageCalendar() {
      if (!usageData || !usageBlocks().models || usagePeriod === 'month') return;
      hideUsageTip();
      const today = usageUi.localDay(Date.now());
      const effective = usageAnchor || today;
      usageCalendarOpen = true;
      usageCalendarCursor = usagePeriod === 'week' ? effective.slice(0, 4) : effective.slice(0, 7);
      renderUsage();
      renderUsageCalendar();
    }
    function renderUsage() {
      const shown = usageBlocks();
      const root = document.getElementById('usage-root');
      const hidden = !usageEnabled();
      if (root.hidden !== hidden) {
        root.hidden = hidden;
        if (hidden) { hideUsageTip(); closeUsageCalendar({ redraw: false }); }
      }
      if (!shown.models) closeUsageCalendar({ redraw: false });
      const common = { today: usageUi.localDay(Date.now()), language: document.body.dataset.language };
      const views = { activity: { ...common, scale: usageScale }, models: { ...common, period: usagePeriod, anchor: usageAnchor, calendarOpen: usageCalendarOpen, showUnread: !shown.activity } };
      for (const name of ['activity', 'models']) {
        const block = document.getElementById('usage-' + name);
        if (block.hidden === shown[name]) block.hidden = !shown[name];
        if (!shown[name]) continue;
        const key = JSON.stringify([usageData, views[name]]);
        if (key === usageKeys[name]) continue;
        usageKeys[name] = key;
        hideUsageTip();
        block.innerHTML = name === 'activity' ? usageUi.activityHtml(usageData, views.activity) : usageUi.modelsHtml(usageData, views.models);
      }
      const qhBlock = document.getElementById('usage-quota-history');
      if (qhBlock) {
        if (qhBlock.hidden === shown.quotaHistory) qhBlock.hidden = !shown.quotaHistory;
        if (shown.quotaHistory) {
          const qhViewOpts = {
            pool: qhPool,
            window: qhWindow,
            shift: qhShift,
            language: document.body.dataset.language,
            confirmClear: qhConfirmClear,
            clearError: qhClearError,
            nowSec: qhData?.nowSec || Math.floor(Date.now() / 1000),
          };
          const qhKey = JSON.stringify([qhData, qhViewOpts]);
          if (qhKey !== usageKeys.quotaHistory) {
            usageKeys.quotaHistory = qhKey;
            hideUsageTip();
            qhBlock.innerHTML = quotaHistoryUi.quotaHistoryHtml(qhData, qhViewOpts);
          }
        }
      }
      if (usageCalendarOpen) renderUsageCalendar();
    }
    function isSidebarVisible() {
      // The host can keep a collapsed iframe at 0×0 and still report the document as visible.
      return !document.hidden && window.innerWidth > 0 && window.innerHeight > 0;
    }
    async function refreshUsage() {
      if (!isSidebarVisible() || usageBusy || savingSettings || panelLocked || !usageTokensEnabled() || sidebarView !== 'stats' || Date.now() < usageDueAt) return;
      usageBusy = true;
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const convId = window.sidecar?.conversationId ?? urlParams.get('conversationId') ?? '';
        // A first scan of a long history can take a while; give up on a request that hangs.
        const d = await (await postApi('/api/usage', { conversationId: convId }, AbortSignal.timeout(30000))).json();
        if (d?.enabled === false) { usageDueAt = 0; return; }
        if (!Array.isArray(d.days)) throw new Error('usage unavailable');
        usageData = d;
        usageDueAt = Date.now() + 60000;
        renderUsage();
      } catch {
        usageDueAt = Date.now() + 10000;
      } finally {
        usageBusy = false;
      }
    }
    async function refreshQuotaHistory() {
      if (!isSidebarVisible() || qhBusy || savingSettings || panelLocked || !usageBlocks().quotaHistory || sidebarView !== 'stats' || Date.now() < qhDueAt) return;
      qhBusy = true;
      try {
        const d = await (await postApi('/api/quota-history', {}, AbortSignal.timeout(10000))).json();
        if (d?.enabled === false) { qhDueAt = 0; return; }
        if (!Array.isArray(d.pools)) throw new Error('quota history unavailable');
        qhData = d;
        qhDueAt = Date.now() + 60000;
        renderUsage();
      } catch {
        qhDueAt = Date.now() + 10000;
      } finally {
        qhBusy = false;
      }
    }
    async function clearQuotaHistory() {
      if (!quotaHistorySupported || qhBusy) return;
      qhBusy = true;
      try {
        const d = await (await postApi('/api/quota-history', { action: 'clear' }, AbortSignal.timeout(10000))).json();
        if (!d || d.ok === false || d.cleared !== true) {
          qhClearError = true;
          if (Array.isArray(d?.pools)) qhData = d;
          renderUsage();
          return;
        }
        qhClearError = false;
        if (Array.isArray(d?.pools)) qhData = d;
        else qhData = { version: 1, nowSec: Math.floor(Date.now() / 1000), pools: [] };
        qhShift = 0;
        qhDueAt = Date.now() + 60000;
        renderUsage();
      } catch {
        qhClearError = true;
        renderUsage();
      } finally {
        qhBusy = false;
      }
    }
    document.getElementById('usage-root').addEventListener('click', event => {
      const qhControl = event.target?.closest?.('[data-qh-window], [data-qh-pool], [data-qh-shift], [data-qh-clear]');
      const qhDs = qhControl && !qhControl.disabled ? qhControl.dataset : null;
      if (qhDs && ('qhWindow' in qhDs || 'qhPool' in qhDs || 'qhShift' in qhDs || 'qhClear' in qhDs)) {
        if ('qhClear' in qhDs) {
          if (qhConfirmClear) {
            if (qhConfirmTimer) { clearTimeout(qhConfirmTimer); qhConfirmTimer = null; }
            qhConfirmClear = false;
            void clearQuotaHistory();
          } else {
            qhClearError = false;
            qhConfirmClear = true;
            if (qhConfirmTimer) clearTimeout(qhConfirmTimer);
            qhConfirmTimer = setTimeout(() => { qhConfirmTimer = null; qhConfirmClear = false; renderUsage(); }, 4000);
            renderUsage();
          }
          return;
        }
        qhClearError = false;
        const { qhWindow: winVal, qhPool: poolVal, qhShift: shiftVal } = qhDs;
        if (winVal) { qhWindow = winVal; qhShift = 0; }
        if (poolVal) { qhPool = poolVal; qhShift = 0; }
        if (shiftVal) { qhShift = Math.min(0, qhShift + Number(shiftVal)); }
        qhConfirmClear = false;
        renderUsage();
        const usedQh = document.querySelector(winVal ? '[data-qh-window="' + winVal + '"]' : poolVal ? '[data-qh-pool="' + poolVal + '"]' : '[data-qh-shift="' + shiftVal + '"]');
        (usedQh?.disabled ? document.querySelector('[data-qh-shift]:enabled') : usedQh)?.focus();
        return;
      }
      const control = event.target?.closest?.('[data-usage-scale], [data-usage-period], [data-usage-shift], [data-usage-calendar-toggle]');
      if (!control || control.disabled) return;
      if ('usageCalendarToggle' in control.dataset) {
        event.stopPropagation?.();
        if (usageCalendarOpen) closeUsageCalendar();
        else openUsageCalendar();
        return;
      }
      const { usageScale: scale, usagePeriod: period, usageShift: shift } = control.dataset;
      if (scale) usageScale = scale;
      if (period) { usagePeriod = period; usageAnchor = null; closeUsageCalendar({ redraw: false }); }
      if (shift) {
        const today = usageUi.localDay(Date.now());
        const next = usageUi.stepAnchor(usageAnchor || today, usagePeriod, Number(shift), today);
        usageAnchor = next >= today ? null : next;
        closeUsageCalendar({ redraw: false });
      }
      renderUsage();
      // The block was redrawn: keep the keyboard on the control that was used, or on the other
      // arrow once paging has run into its end.
      const used = document.querySelector(scale ? '[data-usage-scale="' + scale + '"]' : period ? '[data-usage-period="' + period + '"]' : '[data-usage-shift="' + shift + '"]');
      (used?.disabled ? document.querySelector('[data-usage-shift]:enabled') : used)?.focus();
    });
    const usageCalendarEl = document.getElementById('usage-calendar');
    usageCalendarEl?.addEventListener('click', event => {
      event.stopPropagation?.();
      const control = event.target?.closest?.('[data-usage-cal-nav], [data-usage-cal-pick], [data-usage-cal-today]');
      if (!control || control.disabled) return;
      const today = usageUi.localDay(Date.now());
      const earliest = (usageData?.days || []).find(d => d?.date && d.date <= today)?.date || '2000-01-01';
      if (control.dataset.usageCalNav) {
        const delta = Number(control.dataset.usageCalNav) || 0;
        if (usagePeriod === 'week') {
          const maxYear = Number(today.slice(0, 4));
          const minYear = Math.min(maxYear, Number(earliest.slice(0, 4)));
          const cur = Number(String(usageCalendarCursor || (usageAnchor || today).slice(0, 4)).slice(0, 4));
          usageCalendarCursor = String(Math.max(minYear, Math.min(maxYear, cur + delta)));
        } else {
          const maxYm = today.slice(0, 7);
          const minYm = earliest.slice(0, 7) < maxYm ? earliest.slice(0, 7) : maxYm;
          const cur = usageCalendarCursor || (usageAnchor || today).slice(0, 7);
          const next = usageUi.addMonths(cur, delta);
          usageCalendarCursor = next > maxYm ? maxYm : next < minYm ? minYm : next;
        }
        renderUsageCalendar();
        return;
      }
      if (control.dataset.usageCalPick) {
        const picked = control.dataset.usageCalPick;
        usageAnchor = picked >= today ? null : picked;
        closeUsageCalendar({ redraw: false });
        renderUsage();
        document.querySelector('[data-usage-calendar-toggle]')?.focus();
        return;
      }
      if ('usageCalToday' in control.dataset) {
        usageAnchor = null;
        closeUsageCalendar({ redraw: false });
        renderUsage();
        document.querySelector('[data-usage-calendar-toggle]')?.focus();
      }
    });
    document.addEventListener('click', event => {
      if (!usageCalendarOpen) return;
      const path = event?.composedPath?.();
      if (path && usageCalendarEl && path.includes(usageCalendarEl)) return;
      if (event?.target?.closest?.('#usage-calendar, [data-usage-calendar-toggle]')) return;
      closeUsageCalendar();
    });
    document.addEventListener('keydown', event => {
      if (!usageCalendarOpen || event?.key !== 'Escape') return;
      closeUsageCalendar();
      document.querySelector('[data-usage-calendar-toggle]')?.focus();
    });
    const usageRootEl = document.getElementById('usage-root');
    usageRootEl.addEventListener('pointerover', event => {
      const target = event.target?.closest?.('[data-usage-tip]');
      if (target) scheduleUsageTip(target);
      else hideUsageTip();
    });
    usageRootEl.addEventListener('pointerleave', hideUsageTip);
    usageRootEl.addEventListener('focusin', event => {
      const target = event.target?.closest?.('[data-usage-tip]');
      if (target) {
        clearUsageTipTimer();
        showUsageTip(target);
      }
    });
    usageRootEl.addEventListener('focusout', hideUsageTip);
    document.addEventListener('pointerover', event => {
      if (Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) lastPointer = { x: event.clientX, y: event.clientY };
      const rawEl = event.target?.closest?.('[data-usage-tip], [title], [data-stashed-title]');
      if (!rawEl) { if (usageTipTarget && !usageRootEl?.contains(usageTipTarget)) hideUsageTip(); return; }
      if (rawEl.hasAttribute('data-usage-tip')) return;
      stashTitlesUp(rawEl);
      if (rawEl.matches?.(SUPPRESSED_TIP_SEL)) { hideUsageTip(); stashTitlesUp(rawEl); return; }
      const text = rawEl.getAttribute('data-stashed-title') ?? '';
      if (text) scheduleUsageTip(rawEl);
      else hideUsageTip();
    });
    document.addEventListener('pointermove', event => {
      if (Number.isFinite(event.clientX) && Number.isFinite(event.clientY)) lastPointer = { x: event.clientX, y: event.clientY };
      if (usageTipTarget && !usageTipTarget.getAttribute?.('data-usage-tip')) {
        const tip = document.getElementById('usage-tooltip');
        if (tip && !tip.hidden) positionUsageTip(usageTipTarget, tip);
      }
    });
    document.addEventListener('pointerout', event => {
      if (!usageTipTarget || usageTipTarget.hasAttribute('data-usage-tip')) return;
      const related = event.relatedTarget;
      if (related && (related === usageTipTarget || usageTipTarget.contains?.(related))) return;
      hideUsageTip();
    });
    window.addEventListener('scroll', event => {
      hideUsageTip();
      if (usageCalendarOpen && !event?.target?.closest?.('#usage-calendar')) closeUsageCalendar();
    }, { passive: true, capture: true });
    window.addEventListener('resize', () => {
      hideUsageTip();
      if (usageCalendarOpen) positionUsageCalendar();
    });
    const SIDEBAR_VIEWS = ['stats', 'settings', 'fx'];
    const sidebarTabs = document.querySelector('.sidebar-tabs');
    const fxSection = document.getElementById('sidebar-fx');
    const panel = document.querySelector('.panel');
    let statsSig, cacheSig, quotaSig;
    let sidebarView = 'stats';
    const sidebarScroll = { stats: 0, settings: 0, fx: 0 };
    function syncConversation() {
      const id = window.sidecar?.conversationId ?? new URLSearchParams(location.search).get('conversationId') ?? '';
      if (id !== conversationId) {
        const switched = conversationId !== null;
        conversationId = id;
        conversationEpoch++;
        lastData = null;
        refreshFailures = sampleCount = 0;
        healthCode = sampleCode = '';
        if (sidebarView === 'stats') panel.setAttribute('data-context-pending', '');
        if (switched) renderHealthNotice();
      }
      return id;
    }
    function replayStats() {
      panel.toggleAttribute('data-context-pending', !lastData);
      if (lastData) renderData(lastData);
    }
    function selectSidebarView(view, focus = false) {
      if (!SIDEBAR_VIEWS.includes(view)) return;
      if (view !== sidebarView) {
        sidebarScroll[sidebarView] = window.scrollY;
        sidebarView = view;
        sidebarTabs.dataset.view = view;
        for (const name of SIDEBAR_VIEWS) {
          const selected = name === view;
          const tab = document.getElementById('sidebar-tab-' + name);
          tab.setAttribute('aria-selected', String(selected));
          tab.tabIndex = selected ? 0 : -1;
          document.getElementById('sidebar-' + name).hidden = !selected;
        }
        if (view === 'stats') {
          syncConversation();
          replayStats();
        } else {
          hideUsageTip();
          closeUsageCalendar({ redraw: false });
        }
        fxPreview.setActive(view === 'fx');
        renderHealthNotice();
        window.scrollTo({ top: sidebarScroll[view], behavior: 'instant' });
      }
      if (focus) document.getElementById('sidebar-tab-' + view).focus({ preventScroll: true });
    }
    for (const view of SIDEBAR_VIEWS) {
      document.getElementById('sidebar-tab-' + view).addEventListener('click', () => selectSidebarView(view));
    }
    sidebarTabs.querySelector('.sidebar-toggle-track').addEventListener('click', () => {
      const next = SIDEBAR_VIEWS[(SIDEBAR_VIEWS.indexOf(sidebarView) + 1) % SIDEBAR_VIEWS.length];
      selectSidebarView(next, true);
    });
    sidebarTabs.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const idx = SIDEBAR_VIEWS.indexOf(sidebarView);
      const view = event.key === 'Home' ? 'stats'
        : event.key === 'End' ? 'fx'
        : event.key === 'ArrowRight' ? SIDEBAR_VIEWS[(idx + 1) % SIDEBAR_VIEWS.length]
        : SIDEBAR_VIEWS[(idx - 1 + SIDEBAR_VIEWS.length) % SIDEBAR_VIEWS.length];
      selectSidebarView(view, true);
    });

    const fxPreview = (() => {
      const mt = motionThemesApi;
      const stageBtn = document.getElementById('fx-orch-stage');
      const previewCard = stageBtn?.closest('.fx-preview-card');
      const orchCanvas = document.getElementById('fx-orch-canvas');
      const orchLabel = document.getElementById('fx-orch-label');
      const rowsHost = document.getElementById('fx-preview-rows');
      if (!previewCard || !orchCanvas || !rowsHost) return { setActive() {}, syncPrefs() {} };

      const CLAUDE_MODELS = ['Claude Opus 4.6', 'Claude Sonnet 4.6', 'Claude Haiku 4.5'];
      const ROWS = [
        { id: 'neon', label: 'Neon', baseName: 'Gemini 4 Neon' },
        { id: 'argon', label: 'Argon', baseName: 'Gemini 4 Argon' },
        { id: 'hydrogen', label: 'Hydrogen', baseName: 'Gemini 4 Hydrogen' },
        { id: 'helium', label: 'Helium', baseName: 'Gemini 4 Helium' },
        { id: 'carbon', label: 'Carbon', baseName: 'Gemini 4 Carbon' },
        { id: 'flash', label: 'Flash', baseName: 'Gemini 3 Flash' },
        { id: 'claude', label: 'Claude', baseName: CLAUDE_MODELS[0] },
        { id: 'codex', label: 'Codex', baseName: 'GPT-5.4 Codex' },
      ];
      const TICK_STOPS = [0, 1 / 3, 2 / 3, 1];
      const TIER_NAMES = ['Low', 'Medium', 'High', 'Max'];
      const energyForPct = p => 0.14 + 0.86 * mt.clamp01(p);

      let active = false;
      let rafId = 0;
      let lastNow = 0;
      let targetPct = TICK_STOPS[2];
      let smoothPct = targetPct;
      let smoothEnergy = energyForPct(targetPct);
      let dragging = false;
      let selectedId = 'neon';
      let claudeSubIdx = 0;
      let orchOn = true;
      let orchAnimP = 1;
      let orchFrom = 1;
      let orchStart = 0;
      let orchPhase = 0;
      let fxClock = 0;
      let fxPrefsSig = '';
      const flows = {};
      const rowNodes = {};

      const isReduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      const isLightSurface = () => {
        try {
          const bg = getComputedStyle(document.body).backgroundColor || '';
          const p = bg.match(/[\\d.]+/g);
          if (!p || p.length < 3 || (p.length > 3 && Number(p[3]) < 0.5)) return false;
          return (0.2126 * Number(p[0]) + 0.7152 * Number(p[1]) + 0.0722 * Number(p[2])) / 255 >= 0.5;
        } catch {
          return false;
        }
      };

      const rowModelName = row => row.id === 'claude' ? CLAUDE_MODELS[claudeSubIdx] : row.baseName;
      const selectedRow = () => ROWS.find(r => r.id === selectedId) || ROWS[0];

      const replayOrch = () => {
        if (!orchOn) return;
        if (isReduced()) {
          orchAnimP = 1;
          orchFrom = 1;
          paintOnce(performance.now());
          return;
        }
        orchFrom = 0.06;
        orchAnimP = 0.06;
        orchStart = performance.now();
      };

      const syncDomMeta = () => {
        const curPrefs = prefs;
        const themePref = curPrefs.effortTheme || 'auto';
        const ticksMode = curPrefs.effortTicks || 'highlight';
        const sel = selectedRow();
        const selBase = rowModelName(sel);
        const eng = mt.resolveOrchestratorEngine(curPrefs, selBase);
        const pal = mt.resolvePalette(selBase);
        const isDock = eng.kind === 'classic' && eng.style === 'dock';
        const stageShape = isDock ? 'dock' : eng.shape;
        const coreRgb = pal.core[0] + ',' + pal.core[1] + ',' + pal.core[2];
        const previewCard = stageBtn.closest('.fx-preview-card');
        if (previewCard) {
          previewCard.dataset.dock = String(isDock);
          previewCard.dataset.dots = String(curPrefs.showModelDots !== false);
          previewCard.style.setProperty('--fx-dock-rgb', coreRgb);
          previewCard.style.setProperty('--fx-dock-accent', pal.accent);
        }
        stageBtn.dataset.shape = stageShape;
        stageBtn.setAttribute('aria-pressed', String(orchOn));
        const iconSvg = FX_ICONS[curPrefs.orchestratorIcon || 'prism'] || '';
        const dockBadge = isDock ? '<span class="fx-orch-badge" aria-hidden="true">' + (orchOn ? 'ON' : 'OFF') + '</span>' : '';
        orchLabel.innerHTML = iconSvg + '<span>Orchestrator</span>' + dockBadge;
        const onTextColor = eng.kind === 'classic' && eng.style === 'beam' ? pal.accent : '#ffffff';
        orchLabel.style.color = orchOn ? onTextColor : 'color-mix(in srgb, var(--foreground, CanvasText) 74%, var(--fx-dock-accent))';
        orchLabel.style.textShadow = orchOn && !(eng.kind === 'classic' && eng.style === 'beam')
          ? '0 1px 6px rgba(0, 0, 0, 0.55)'
          : 'none';
        stageBtn.style.boxShadow = isDock
          ? 'inset 1px 0 0 rgba(' + coreRgb + ',0.42), inset -1px 0 0 rgba(' + coreRgb + ',0.42), inset 0 1px 0 rgba(' + coreRgb + ',0.42), inset 0 -1px 0 rgba(' + coreRgb + ',0.18), 0 -2px 12px -4px rgba(' + coreRgb + ',0.32)'
          : orchOn
            ? '0 2px 12px -2px rgba(' + coreRgb + ',0.45), inset 0 0 0 1px rgba(255,255,255,0.16)'
            : 'inset 0 0 0 1px rgba(' + coreRgb + ',0.24)';

        const syncTicks = pctNow => {
          const mode = prefs.effortTicks || 'highlight';
          const tierIdx = Math.max(0, Math.min(3, Math.round(pctNow * 3)));
          for (const r of ROWS) {
            const node = rowNodes[r.id];
            if (!node) continue;
            node.ticksWrap.hidden = mode === 'hidden';
            node.track.setAttribute('aria-valuenow', String(Math.round(pctNow * 100)));
            node.track.setAttribute('aria-valuetext', TIER_NAMES[tierIdx]);
            node.ticks.forEach((tk, idx) => {
              const reached = pctNow + 0.02 >= TICK_STOPS[idx];
              tk.style.background = mode === 'highlight' && reached
                ? 'rgba(255, 255, 255, 0.92)'
                : 'rgba(255, 255, 255, 0.34)';
              tk.style.opacity = mode === 'highlight' && reached ? '1' : '0.6';
            });
          }
        };

        for (const r of ROWS) {
          const node = rowNodes[r.id];
          if (!node) continue;
          const base = rowModelName(r);
          const fam = mt.resolveThemeFamily(base, themePref);
          node.row.dataset.selected = String(r.id === selectedId);
          node.dot.style.background = mt.dotColorFor(base);
          node.track.dataset.shape = fam === 'claude' ? 'claude' : 'pill';
        }
        syncTicks(smoothPct);
      };

      const updateTicksVisual = pctNow => {
        const mode = prefs.effortTicks || 'highlight';
        const tierIdx = Math.max(0, Math.min(3, Math.round(pctNow * 3)));
        for (const r of ROWS) {
          const node = rowNodes[r.id];
          if (!node) continue;
          node.track.setAttribute('aria-valuenow', String(Math.round(pctNow * 100)));
          node.track.setAttribute('aria-valuetext', TIER_NAMES[tierIdx]);
          if (mode === 'hidden') continue;
          node.ticks.forEach((tk, idx) => {
            const reached = pctNow + 0.02 >= TICK_STOPS[idx];
            tk.style.background = mode === 'highlight' && reached
              ? 'rgba(255, 255, 255, 0.92)'
              : 'rgba(255, 255, 255, 0.34)';
            tk.style.opacity = mode === 'highlight' && reached ? '1' : '0.6';
          });
        }
      };

      const fitCanvas = (cvs, w, h) => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const pw = Math.max(1, Math.round(w * dpr));
        const ph = Math.max(1, Math.round(h * dpr));
        if (cvs.width !== pw || cvs.height !== ph) {
          cvs.width = pw;
          cvs.height = ph;
        }
        const ctx = cvs.getContext('2d');
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return ctx;
      };

      const paintOnce = now => {
        if (!isSidebarVisible()) return;
        const curPrefs = prefs;
        const themePref = curPrefs.effortTheme || 'auto';
        const gTheme = curPrefs.geminiTheme || 'physical';
        const cTheme = curPrefs.claudeTheme || 'matrix';
        const isFull = curPrefs.effortMotion === 'full';
        const isLight = isLightSurface();
        const loopMul = isFull ? 0.74 : 1.25;

        const targetEnergy = energyForPct(targetPct);
        const dt = lastNow ? Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000)) : 0.016;
        lastNow = now;
        if (isReduced()) {
          smoothPct = targetPct;
          smoothEnergy = targetEnergy;
          orchAnimP = orchOn ? 1 : 0;
        } else {
          if (!dragging) {
            const lerpRate = isFull ? 4.2 : 15;
            const k = 1 - Math.exp(-lerpRate * dt);
            smoothPct += (targetPct - smoothPct) * k;
            if (Math.abs(targetPct - smoothPct) < 0.0015) smoothPct = targetPct;
            smoothEnergy += (targetEnergy - smoothEnergy) * k;
          }
          const dur = orchOn ? (isFull ? 720 : 260) : (isFull ? 500 : 185);
          if (orchStart > 0) {
            const u = mt.clamp01((now - orchStart) / dur);
            const eased = mt.easeInOutCubic(u);
            orchAnimP = orchOn ? orchFrom + (1 - orchFrom) * eased : orchFrom * (1 - eased);
            if (u >= 1) {
              orchAnimP = orchOn ? 1 : 0;
              orchStart = 0;
            }
          }
        }
        updateTicksVisual(smoothPct);
        orchPhase += dt * 1.2 * loopMul;
        fxClock += dt * loopMul;
        const clock = fxClock;

        const sel = selectedRow();
        const selBase = rowModelName(sel);
        const eng = mt.resolveOrchestratorEngine(curPrefs, selBase);
        const selPal = mt.resolvePalette(selBase);
        const oRect = stageBtn.getBoundingClientRect();
        const ow = Math.max(120, Math.round(oRect.width || 240));
        const oh = 30;
        const oCtx = fitCanvas(orchCanvas, ow, oh);
        if (oCtx) {
          const reach = mt.easeOutCubic(mt.clamp01(orchAnimP * 1.18));
          const bgReveal = mt.clamp01(orchAnimP * 1.45);
          const impRaw = orchOn && orchAnimP > 0.62 && orchAnimP < 0.995 ? Math.sin(((orchAnimP - 0.62) / 0.375) * Math.PI) : 0;
          const impU = mt.clamp01((orchAnimP - 0.62) / 0.38);
          if (eng.kind === 'classic') {
            mt.paintOrchestratorClassic(oCtx, {
              style: eng.style, primaryPal: selPal, w: ow, h: oh, reach, bgReveal, oPhase: orchPhase, clock, energy: smoothEnergy, isLight, motion: curPrefs.effortMotion,
            });
          } else {
            mt.paintOrchestrator3D(oCtx, {
              engineKey: eng.style,
              primaryPal: selPal,
              elementId: selPal.id,
              w: ow,
              h: oh,
              reach,
              bgReveal,
              impact: impRaw,
              impactU: impU,
              oPhase: orchPhase,
              clock,
              energy: smoothEnergy,
              isLight,
              motion: curPrefs.effortMotion,
            });
          }
        }

        for (const r of ROWS) {
          const node = rowNodes[r.id];
          if (!node) continue;
          const base = rowModelName(r);
          const fam = mt.resolveThemeFamily(base, themePref);
          const pal = mt.resolvePalette(base, themePref);
          const spd = mt.speedForElement(pal, smoothEnergy) * loopMul;
          flows[r.id] = (flows[r.id] || 0) + dt * spd;
          const tRect = node.track.getBoundingClientRect();
          const tw = Math.max(96, Math.round(tRect.width || 180));
          const th = 20;
          const knobW = fam === 'claude' ? 16 : 18;
          const knobX = knobW * 0.5 + 1 + (tw - knobW - 2) * smoothPct;
          const fillW = Math.max(10, Math.min(tw, knobX + knobW * 0.35));
          node.knob.style.left = knobX.toFixed(1) + 'px';
          const rCtx = fitCanvas(node.canvas, tw, th);
          if (rCtx) {
            rCtx.clearRect(0, 0, tw, th);
            rCtx.save();
            mt.roundRectPath(rCtx, 0, 0, fillW, th, fam === 'claude' ? 6 : th * 0.5);
            rCtx.clip();
            if (fam === 'gemini') {
              mt.paintGeminiSlider(rCtx, pal, gTheme, tw, th, flows[r.id], clock, smoothEnergy, { glass: true, glassStrength: 0.56 });
            } else if (fam === 'claude') {
              mt.paintClaudeSlider(rCtx, pal, cTheme, tw, th, flows[r.id] * 0.72, clock, smoothEnergy, { fillBase: true, glass: true, glassStrength: 0.52 });
            } else {
              mt.paintCodexSlider(rCtx, tw, th, flows[r.id], clock, smoothEnergy);
            }
            rCtx.restore();
          }
        }
      };

      const loop = now => {
        if (!active || !isSidebarVisible() || isReduced()) {
          rafId = 0;
          return;
        }
        paintOnce(now);
        rafId = requestAnimationFrame(loop);
      };

      const start = () => {
        if (!active || !isSidebarVisible() || rafId) return;
        syncDomMeta();
        if (isReduced()) {
          paintOnce(performance.now());
          return;
        }
        lastNow = performance.now();
        rafId = requestAnimationFrame(loop);
      };

      const stop = () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      const pctFromClientX = (trackEl, clientX) => {
        const rect = trackEl.getBoundingClientRect();
        const pad = 10;
        return mt.clamp01((clientX - (rect.left + pad)) / Math.max(1, rect.width - pad * 2));
      };

      const selectRow = (id, allowCycle) => {
        const changed = selectedId !== id;
        if (allowCycle && id === 'claude' && selectedId === 'claude') {
          claudeSubIdx = (claudeSubIdx + 1) % CLAUDE_MODELS.length;
        }
        selectedId = id;
        syncDomMeta();
        if (changed || allowCycle) replayOrch();
        if (isReduced()) paintOnce(performance.now());
      };

      for (const r of ROWS) {
        flows[r.id] = 0;
        const row = document.createElement('div');
        row.className = 'fx-pv-row';
        row.dataset.rowId = r.id;
        row.dataset.selected = String(r.id === selectedId);
        const nameBtn = document.createElement('button');
        nameBtn.type = 'button';
        nameBtn.className = 'fx-pv-row-name';
        nameBtn.dataset.fxPreview = 'row';
        const dot = document.createElement('span');
        dot.className = 'fx-pv-row-dot';
        const lbl = document.createElement('span');
        lbl.textContent = r.label;
        nameBtn.append(dot, lbl);
        nameBtn.addEventListener('click', () => selectRow(r.id, true));

        const track = document.createElement('div');
        track.className = 'fx-pv-track';
        track.setAttribute('role', 'slider');
        track.setAttribute('tabindex', '0');
        track.setAttribute('aria-label', r.label);
        track.setAttribute('aria-valuemin', '0');
        track.setAttribute('aria-valuemax', '100');
        const canvas = document.createElement('canvas');
        canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
        const ticksWrap = document.createElement('span');
        ticksWrap.className = 'fx-pv-ticks';
        const ticks = TICK_STOPS.map(pos => {
          const tk = document.createElement('span');
          tk.className = 'fx-pv-tick';
          tk.style.left = 'calc(10px + (100% - 20px) * ' + pos.toFixed(4) + ')';
          ticksWrap.append(tk);
          return tk;
        });
        const knob = document.createElement('span');
        knob.className = 'fx-pv-knob';
        track.append(canvas, ticksWrap, knob);

        let downX = 0;
        let downPct = targetPct;
        let moved = false;
        let activePointer = null;
        track.addEventListener('pointerdown', event => {
          if (event.button !== 0) return;
          event.preventDefault();
          activePointer = event.pointerId;
          track.setPointerCapture?.(event.pointerId);
          dragging = true;
          moved = false;
          downX = event.clientX;
          downPct = pctFromClientX(track, event.clientX);
          track.dataset.dragging = 'true';
          if (selectedId !== r.id) selectRow(r.id, false);
        });
        track.addEventListener('pointermove', event => {
          if (activePointer !== event.pointerId) return;
          if (!moved && Math.abs(event.clientX - downX) > 3) moved = true;
          if (!moved) return;
          const p = pctFromClientX(track, event.clientX);
          targetPct = p;
          smoothPct = p;
          smoothEnergy = energyForPct(p);
          if (isReduced()) paintOnce(performance.now());
        });
        const endDrag = event => {
          if (activePointer !== event.pointerId) return;
          activePointer = null;
          dragging = false;
          delete track.dataset.dragging;
          const rawPct = moved ? smoothPct : downPct;
          if (event.type === 'pointerup') {
            targetPct = Math.round(rawPct * 3) / 3;
          }
          if (isReduced()) {
            smoothPct = targetPct;
            smoothEnergy = energyForPct(targetPct);
            paintOnce(performance.now());
          }
        };
        track.addEventListener('pointerup', endDrag);
        track.addEventListener('pointercancel', endDrag);
        track.addEventListener('keydown', event => {
          const curIdx = Math.max(0, Math.min(3, Math.round(targetPct * 3)));
          let nextIdx = curIdx;
          if (event.key === 'ArrowRight' || event.key === 'ArrowUp') nextIdx = Math.min(3, curIdx + 1);
          else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') nextIdx = Math.max(0, curIdx - 1);
          else if (event.key === 'Home') nextIdx = 0;
          else if (event.key === 'End') nextIdx = 3;
          else return;
          event.preventDefault();
          targetPct = TICK_STOPS[nextIdx];
          if (isReduced()) {
            smoothPct = targetPct;
            smoothEnergy = energyForPct(targetPct);
            paintOnce(performance.now());
          }
        });

        row.append(nameBtn, track);
        rowsHost.append(row);
        rowNodes[r.id] = { row, nameBtn, dot, track, canvas, ticksWrap, ticks, knob };
      }

      stageBtn.addEventListener('click', () => {
        orchOn = !orchOn;
        orchFrom = orchAnimP;
        orchStart = performance.now();
        syncDomMeta();
        if (isReduced()) {
          orchAnimP = orchOn ? 1 : 0;
          orchStart = 0;
          paintOnce(performance.now());
        }
      });

      const syncPreviewVisibility = () => {
        if (isSidebarVisible()) start();
        else stop();
      };
      window.addEventListener('resize', syncPreviewVisibility);
      document.addEventListener('visibilitychange', syncPreviewVisibility);

      return {
        setActive(next) {
          const flag = next && prefs.modelEffortPicker === true;
          previewCard.inert = prefs.modelEffortPicker !== true;
          if (next && !flag) paintOnce(performance.now());
          if (flag === active) return;
          active = flag;
          if (active) start();
          else stop();
        },
        syncPrefs(nextPrefs) {
          const sig = JSON.stringify([
            nextPrefs.effortMotion,
            nextPrefs.effortTheme,
            nextPrefs.geminiTheme,
            nextPrefs.claudeTheme,
            nextPrefs.codexTheme,
            nextPrefs.orchestratorMode,
            nextPrefs.orchestrator3dStyle,
          ]);
          const changed = fxPrefsSig !== '' && fxPrefsSig !== sig;
          fxPrefsSig = sig;
          syncDomMeta();
          if (active && changed) replayOrch();
          if (active && isReduced()) paintOnce(performance.now());
        },
      };
    })();
    document.getElementById('row-cached').addEventListener('mouseenter', () => {
      if (lastData) document.getElementById('row-cached').title = presentation.cacheTooltip(lastData, labels, Date.now(), prefs);
    });
    for (const setting of document.querySelectorAll('.metric-setting')) {
      const resetHelp = () => {
        for (const other of document.querySelectorAll('.metric-setting')) other.dataset.helpDismissed = 'true';
        const help = setting.querySelector('.metric-help');
        if (help) {
          const roomAbove = setting.getBoundingClientRect().top - document.querySelector('.sidebar-nav').getBoundingClientRect().bottom;
          const below = roomAbove < help.getBoundingClientRect().height + 8;
          help.style.top = below ? 'calc(100% + 5px)' : 'auto';
          help.style.bottom = below ? 'auto' : 'calc(100% + 5px)';
        }
        setting.removeAttribute('data-help-dismissed');
      };
      setting.addEventListener('mouseenter', resetHelp);
      setting.addEventListener('focusin', resetHelp);
    }
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') for (const setting of document.querySelectorAll('.metric-setting')) setting.dataset.helpDismissed = 'true';
    });
    let activeBgKey = '';
    function applySettings(next, forceInputs = false) {
      prefs = { ...prefs, ...next };
      prefsSig = JSON.stringify(prefs);
      labels = presentation.apply(document.body, prefs);
      settingsLabels = presentation.dictionaries[prefs.settingsLanguage] || presentation.dictionaries['zh-CN'];
      versionPanel.sync(prefs, settingsLabels);
      sidebarTabs.lang = prefs.settingsLanguage;
      sidebarTabs.setAttribute('aria-label', settingsLabels.sidebarNavigation);
      document.getElementById('sidebar-tab-stats').textContent = settingsLabels.sidebarStats;
      document.getElementById('sidebar-tab-settings').textContent = settingsLabels.sidebarSettings;
      document.getElementById('sidebar-tab-fx').textContent = settingsLabels.sidebarFx;
      document.getElementById('sidebar-stats').lang = document.body.dataset.language;
      document.getElementById('sidebar-settings').lang = prefs.settingsLanguage;
      fxSection.lang = prefs.settingsLanguage;
      fxSection.dataset.nativeCapsule = String(prefs.modelEffortPicker !== true);
      for (const select of document.querySelectorAll('.settings select[name]')) select.value = prefs[select.name];
      for (const checkbox of document.querySelectorAll('.settings input[type="checkbox"][name]')) {
        const checked = (prefs[checkbox.name] === true) !== (checkbox.name === 'modelEffortPicker');
        checkbox.checked = checked;
        const card = checkbox.closest('[data-setting-card]');
        if (card) card.dataset.checked = String(checked);
      }
      for (const range of document.querySelectorAll('.settings input[type="range"][name]')) {
        if (forceInputs || document.activeElement !== range) range.value = String(prefs[range.name] ?? range.min);
      }
      for (const numInput of document.querySelectorAll('.settings input[type="number"][name]')) {
        if (forceInputs || document.activeElement !== numInput) numInput.value = String(prefs[numInput.name] ?? '');
        numInput.style.setProperty('--digits', String(Math.max(1, Math.min(4, String(numInput.value || '').length))));
        const tip = settingsLabels[numInput.name] || numInput.name;
        numInput.setAttribute('aria-label', tip);
        const wrap = numInput.closest('.setting-num');
        if (wrap) wrap.title = tip;
      }
      const customLatinVal = String(prefs.customLatinFont || '').trim();
      const customCjkVal = String(prefs.customCjkFont || '').trim();
      const customSummary = [customLatinVal, customCjkVal].filter(Boolean).join(' + ');
      const fontLabel = document.getElementById('setting-font-label');
      if (fontLabel) {
        const presetLabelMap = {
          sourceHan: settingsLabels.fontSourceHan || 'Noto Sans SC / Source Han',
          googleSans: settingsLabels.fontGoogleSans || 'Google Sans',
          system: settingsLabels.fontSystem || 'System',
        };
        fontLabel.textContent = prefs.fontFamily === 'custom'
          ? (customSummary || settingsLabels.fontCustom || 'Custom')
          : (presetLabelMap[prefs.fontFamily] || presetLabelMap.sourceHan);
      }
      for (const chip of document.querySelectorAll('[data-font-family-preset]')) {
        const active = String(prefs.fontFamily === chip.dataset.fontFamilyPreset);
        chip.dataset.active = active;
        chip.setAttribute('aria-pressed', active);
      }
      const customLatinInput = document.getElementById('setting-custom-latin-font');
      if (customLatinInput) {
        if (forceInputs || document.activeElement !== customLatinInput) customLatinInput.value = customLatinVal;
        customLatinInput.placeholder = settingsLabels.customLatinFontPlaceholder || '';
      }
      const customCjkInput = document.getElementById('setting-custom-cjk-font');
      if (customCjkInput) {
        if (forceInputs || document.activeElement !== customCjkInput) customCjkInput.value = customCjkVal;
        customCjkInput.placeholder = settingsLabels.customCjkFontPlaceholder || '';
      }
      for (const chip of document.querySelectorAll('[data-custom-font-preset]')) {
        const roleVal = chip.dataset.customFontRole === 'cjk' ? customCjkVal : customLatinVal;
        const active = String(prefs.fontFamily === 'custom' && roleVal.toLowerCase() === chip.dataset.customFontPreset.toLowerCase());
        chip.dataset.active = active;
        chip.setAttribute('aria-pressed', active);
      }
      const { warnMin, coldMin } = presentation.cacheThresholds(prefs);
      const pvFresh = document.querySelector('[data-cache-pv="fresh"]');
      const pvWarn = document.querySelector('[data-cache-pv="warn"]');
      const pvCold = document.querySelector('[data-cache-pv="cold"]');
      if (pvFresh) pvFresh.textContent = '<' + warnMin + 'm';
      if (pvWarn) pvWarn.textContent = warnMin + 'm+';
      if (pvCold) pvCold.textContent = coldMin + 'm+';
      const { warnPct, criticalPct } = presentation.contextThresholds(prefs);
      const pvCtxWarn = document.querySelector('[data-ctx-pv="warn"]');
      const pvCtxCrit = document.querySelector('[data-ctx-pv="critical"]');
      if (pvCtxWarn) pvCtxWarn.textContent = warnPct + '%';
      if (pvCtxCrit) pvCtxCrit.textContent = criticalPct + '%';
      const pvQueue = document.querySelector('[data-queue-pv]');
      if (pvQueue) pvQueue.textContent = '×2 ' + (prefs.queueWarnSec ?? 30) + 's';
      const pvSubagent = document.querySelector('[data-subagent-pv]');
      if (pvSubagent) pvSubagent.textContent = (prefs.subagentStallMin ?? 5) + 'm';
      const pvCacheHit = document.querySelector('[data-cache-hit-pv]');
      if (pvCacheHit) pvCacheHit.textContent = prefs.cacheHitDecimal === true ? '78.5%' : '78%';
      const bubbleColorOn = prefs.customBubbleColorEnabled === true;
      const themeColorVal = prefs.themeColor || 'blue';
      const bubbleHexMap = ${JSON.stringify(Object.fromEntries(BUBBLE_COLOR_PRESETS.map(p => [p.id, p.hex])))};
      const themeHex = bubbleHexMap[themeColorVal] || '#3b82f6';
      document.documentElement.style.setProperty('--agy-theme-accent', themeHex);
      for (const btn of document.querySelectorAll('[data-pick-setting="themeColor"]')) {
        const active = String(btn.dataset.pickValue === themeColorVal);
        btn.dataset.active = active;
        btn.setAttribute('aria-checked', active);
      }
      const bubblePreview = document.getElementById('pv-bubble-preview');
      if (bubblePreview) {
        bubblePreview.dataset.colored = String(bubbleColorOn);
        if (bubbleColorOn) bubblePreview.style.setProperty('--pv-bubble-accent', themeHex);
        else bubblePreview.style.removeProperty('--pv-bubble-accent');
      }
      const panelTrPct = Number.isFinite(Number(prefs.panelTransparency)) ? Number(prefs.panelTransparency) : 0;
      const panelTrVal = document.getElementById('panel-transparency-val');
      if (panelTrVal) panelTrVal.textContent = panelTrPct + '%';
      for (const [key, wrapId, btnId, resetId] of [
        ['panelBgLight', 'setting-panel-bg-light-wrap', 'setting-panel-bg-light', 'setting-panel-bg-light-reset'],
        ['panelBgDark', 'setting-panel-bg-dark-wrap', 'setting-panel-bg-dark', 'setting-panel-bg-dark-reset'],
      ]) {
        const val = typeof prefs[key] === 'string' && /^#[0-9a-f]{6}$/i.test(prefs[key]) ? prefs[key].toLowerCase() : '';
        const wrap = document.getElementById(wrapId);
        const btn = document.getElementById(btnId);
        const resetBtn = document.getElementById(resetId);
        if (wrap) {
          wrap.dataset.custom = String(Boolean(val));
          if (val) wrap.style.setProperty('--pv-bg-dot', val);
          else wrap.style.removeProperty('--pv-bg-dot');
        }
        if (btn) btn.setAttribute('aria-expanded', String(activeBgKey === key));
        if (resetBtn) {
          resetBtn.hidden = !val;
          resetBtn.title = settingsLabels.panelBgReset || 'Reset to default';
          resetBtn.setAttribute('aria-label', settingsLabels.panelBgReset || 'Reset to default');
        }
      }
      const bgHexEl = document.getElementById('pv-bg-hex');
      if (bgHexEl && settingsLabels.panelBgColor) bgHexEl.setAttribute('aria-label', settingsLabels.panelBgColor);
      const bgApplyEl = document.getElementById('setting-panel-bg-apply');
      if (bgApplyEl) bgApplyEl.setAttribute('aria-label', settingsLabels.panelBgColor ? settingsLabels.panelBgColor + ': ✓' : 'Apply');
      const launchInfoTrPct = Number.isFinite(Number(prefs.launchInfoTransparency)) ? Number(prefs.launchInfoTransparency) : 40;
      const launchInfoTrVal = document.getElementById('launch-info-transparency-val');
      if (launchInfoTrVal) launchInfoTrVal.textContent = launchInfoTrPct + '%';
      const petOptions = document.getElementById('setting-pet-options');
      if (petOptions) petOptions.hidden = prefs.inputPet !== true;
      const petCustom = document.getElementById('setting-pet-custom');
      if (petCustom) petCustom.hidden = prefs.inputPetKind !== 'custom';
      for (const button of document.querySelectorAll('[data-pet-remove]')) button.hidden = !(prefs.inputPetImages || []).includes(button.dataset.petRemove);
      const launchOptions = document.getElementById('setting-launch-options');
      if (launchOptions) launchOptions.hidden = prefs.launchPanel !== true;
      const launchInfoRow = document.querySelector('[data-setting-card="launchInfoWidth"]');
      if (launchInfoRow) launchInfoRow.hidden = prefs.launchArrangement === 'horizontal-fill' || (prefs.launchArrangement === 'horizontal-compact' && prefs.launchStyle !== 'split');
      const launchEdgeRow = document.querySelector('[data-setting-card="launchImageEdge"]');
      if (launchEdgeRow) launchEdgeRow.hidden = prefs.launchStyle !== 'split';
      const launchModelsStyleSelect = document.querySelector('.settings select[name="launchModelsStyle"]');
      if (launchModelsStyleSelect) {
        launchModelsStyleSelect.disabled = prefs.launchShowModels === false;
        if (settingsLabels.launchModelsStyle) launchModelsStyleSelect.setAttribute('aria-label', settingsLabels.launchModelsStyle);
      }
      const headerSelect = document.querySelector('.settings select[name="launchHeaderStyle"]');
      if (headerSelect) {
        const isLeft = prefs.launchLayout === 'top-left' || prefs.launchLayout === 'bottom-left';
        const isTop = prefs.launchLayout === 'top-left' || prefs.launchLayout === 'top-right';
        const isSplitStyle = prefs.launchStyle === 'split';
        const isVertical = prefs.launchArrangement === 'vertical';
        const setOpt = (val, key) => {
          const opt = headerSelect.querySelector('option[value="' + val + '"]');
          if (opt && settingsLabels[key]) opt.textContent = settingsLabels[key];
        };
        setOpt('poster', isLeft && (isVertical || isSplitStyle) ? 'launchHeaderPosterTopRight' : 'launchHeaderPoster');
        setOpt('poster-bottom', isLeft && (isVertical || isSplitStyle) ? 'launchHeaderPosterBottomRight' : 'launchHeaderPosterBottom');
        const pillKey = isSplitStyle
          ? 'launchHeaderInfoTop'
          : (isLeft ? (isTop ? 'launchHeaderPillTopLeft' : 'launchHeaderPill') : (isTop ? 'launchHeaderPillTopRight' : 'launchHeaderPillBottomRight'));
        setOpt('pill', pillKey);
      }
      const launchGreetingInput = document.querySelector('.settings textarea[name="launchGreeting"], .settings input[name="launchGreeting"]');
      if (launchGreetingInput) {
        launchGreetingInput.placeholder = settingsLabels.launchGreetingHint || '';
        launchGreetingInput.setAttribute('aria-label', settingsLabels.launchGreeting || 'Greeting');
        if (forceInputs || document.activeElement !== launchGreetingInput) launchGreetingInput.value = String(prefs.launchGreeting || '');
      }
      const sshOptions = document.getElementById('setting-ssh-bridge-options');
      if (sshOptions) sshOptions.hidden = prefs.sshBridgeEnabled !== true && lastData?.sshBridge?.isRemoteHost !== true;
      const sshTargetsInput = document.querySelector('.settings input[name="sshBridgeTargets"]');
      if (sshTargetsInput) {
        sshTargetsInput.placeholder = settingsLabels.sshBridgeTargetsHint || '';
        sshTargetsInput.setAttribute('aria-label', settingsLabels.sshBridgeTargets || 'SSH hosts');
        if (forceInputs || document.activeElement !== sshTargetsInput) sshTargetsInput.value = String(prefs.sshBridgeTargets || '');
      }
      renderSshBridgeStatus();
      const launchNote = document.getElementById('setting-launch-wallpaper-note');
      // The note only appears for an upload error; the Remove button already shows a picture is set.
      if (launchNote) launchNote.hidden = launchNote.dataset.error !== 'true';
      const launchCropBtn = document.getElementById('setting-launch-wallpaper-crop');
      const itemsList = Array.isArray(launchGalleryItems) ? launchGalleryItems : [];
      const activeGalleryItem = itemsList.find(item => item.id === prefs.launchWallpaper || (prefs.launchWallpaper === 'custom' && item === itemsList[0]));
      if (launchCropBtn) launchCropBtn.hidden = !prefs.launchWallpaper || prefs.launchWallpaper === 'none' || activeGalleryItem?.kind === 'html';
      renderLaunchGallery();
      if (prefs.launchPanel === true && !launchGalleryLoaded && typeof postApi === 'function') void loadLaunchGallery();
      const bgOptions = document.getElementById('setting-bg-wallpaper-options');
      if (bgOptions) bgOptions.hidden = prefs.bgWallpaperEnabled !== true;
      const bgNote = document.getElementById('setting-bg-wallpaper-note');
      if (bgNote) bgNote.hidden = bgNote.dataset.error !== 'true';
      const bgCropBtn = document.getElementById('setting-bg-wallpaper-crop');
      if (bgCropBtn) bgCropBtn.hidden = !prefs.bgWallpaper || prefs.bgWallpaper === 'none';
      const innerPct = Number.isFinite(Number(prefs.bgInnerOpacity)) ? Number(prefs.bgInnerOpacity) : 20;
      const outerPct = Number.isFinite(Number(prefs.bgOuterOpacity)) ? Number(prefs.bgOuterOpacity) : 35;
      const blurPx = Number.isFinite(Number(prefs.bgBlur)) ? Number(prefs.bgBlur) : 0;
      const bgInnerVal = document.getElementById('bg-inner-opacity-val');
      if (bgInnerVal) bgInnerVal.textContent = innerPct + '%';
      const bgOuterVal = document.getElementById('bg-outer-opacity-val');
      if (bgOuterVal) bgOuterVal.textContent = outerPct + '%';
      const bgBlurVal = document.getElementById('bg-blur-val');
      if (bgBlurVal) bgBlurVal.textContent = blurPx + 'px';
      const activeBgPreset = innerPct > 0 && outerPct === 0 ? 'inner'
        : (innerPct === 0 && outerPct > 0 ? 'outer'
        : (innerPct > 0 && outerPct > 0 ? 'all' : ''));
      for (const btn of document.querySelectorAll('[data-bg-preset]')) {
        btn.dataset.active = String(btn.dataset.bgPreset === activeBgPreset);
      }
      renderBgGallery();
      if (prefs.bgWallpaperEnabled === true && !bgGalleryLoaded && typeof postApi === 'function') void loadBgGallery();
      const speedCard = document.querySelector('[data-setting-card="showSpeed"]');
      if (speedCard) speedCard.dataset.speedFx = String(prefs.showSpeed !== false && prefs.speedAnimation === true);
      const speedAnimCard = document.querySelector('[data-setting-card="speedAnimation"]');
      if (speedAnimCard) speedAnimCard.dataset.parentOff = String(prefs.showSpeed === false);
      const modelPickerCard = fxSection.querySelector('.setting-model-card');
      if (modelPickerCard) {
        modelPickerCard.dataset.hideModelTags = String(prefs.hideModelTags === true);
        modelPickerCard.dataset.hideDefaultEffort = String(prefs.hideDefaultEffort === true);
        modelPickerCard.dataset.showModelDots = String(prefs.showModelDots !== false);
        modelPickerCard.dataset.effortBar = String(prefs.showEffortBar === true);
      }
      renderModelList();
      for (const card of document.querySelectorAll('.setting-option-card')) card.dataset.layout = prefs[card.dataset.layoutKey] === 'rows' ? 'rows' : 'columns';
      const contextPreview = document.querySelector('[data-preview-group="context"]');
      if (contextPreview) {
        contextPreview.dataset.open = String(prefs.showContextBreakdown !== false);
        contextPreview.dataset.layout = prefs.contextLayout === 'rows' ? 'rows' : 'columns';
      }
      renderFields();
      const turnPreview = document.querySelector('[data-preview-group="turn"]');
      if (turnPreview) turnPreview.dataset.open = String(prefs.showTurnMetrics !== false);
      const fxGeminiCard = document.getElementById('fx-gemini-card');
      if (fxGeminiCard) fxGeminiCard.hidden = !(prefs.effortTheme === 'auto' || prefs.effortTheme === 'gemini');
      const fxClaudeCard = document.getElementById('fx-claude-card');
      if (fxClaudeCard) fxClaudeCard.hidden = !(prefs.effortTheme === 'auto' || prefs.effortTheme === 'claude');
      const fxSliderThemes = document.getElementById('fx-slider-themes-card');
      if (fxSliderThemes) fxSliderThemes.hidden = prefs.effortTheme === 'codex';
      const fxOrchCustom3dCard = document.getElementById('fx-orch-custom3d-card');
      if (fxOrchCustom3dCard) fxOrchCustom3dCard.hidden = prefs.orchestratorMode !== 'custom3d';
      fxPreview.syncPrefs(prefs);
      fxPreview.setActive(sidebarView === 'fx');
      updateControlState();
      for (const swatch of document.querySelectorAll('[data-pick-setting]')) {
        const active = String(prefs[swatch.dataset.pickSetting] === swatch.dataset.pickValue);
        swatch.dataset.active = active;
        swatch.setAttribute('aria-pressed', active);
        const label = settingsLabels[swatch.dataset.pickLabel] || ({ en: 'English', 'zh-CN': '简体中文', 'zh-TW': '繁體中文' })[swatch.dataset.pickValue] || swatch.dataset.pickValue;
        const name = settingsLabels[swatch.dataset.pickSetting] + ': ' + label;
        swatch.setAttribute('aria-label', name);
        swatch.removeAttribute('title');
      }
      syncCollapsedSections();
      syncSurfaceControls();
      syncConversation();
      renderUsage();
      if (sidebarView === 'stats') replayStats();
      if (lastData) renderHealthNotice();
    }
    const SURFACE_SCOPES = {
      session: { capsule: 'showSessionCapsule', sidebar: 'showSessionSidebar' },
      quota: { capsule: 'showQuotaCapsule', sidebar: 'showQuotaSidebar' },
      usage: { capsule: 'showUsageCapsule', sidebar: 'showUsageSidebar' },
      alert: { capsule: 'showAlertCapsule', sidebar: 'showAlertSidebar' },
    };
    function syncSurfaceControls() {
      for (const btn of document.querySelectorAll('[data-surface-toggle]')) {
        const key = btn.dataset.surfaceToggle;
        const active = prefs[key] === true;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
        const tipKey = key === 'showUsageCapsule' ? 'showUsageCapsuleTip'
          : btn.dataset.surfaceKind === 'capsule' ? 'surfaceCapsuleTip' : 'surfaceSidebarTip';
        btn.title = settingsLabels[tipKey] || '';
      }
      const setDim = (key, dim) => {
        const card = document.querySelector('#sidebar-settings [data-setting-card="' + key + '"]');
        if (card) card.dataset.surfaceDim = String(Boolean(dim));
      };
      const sessCap = prefs.showSessionCapsule !== false;
      const sessSide = prefs.showSessionSidebar !== false;
      const sessBothOff = !sessCap && !sessSide;
      for (const k of ['showCacheHitInFooter', 'showSpeed']) setDim(k, !sessCap);
      for (const k of ['cacheIndicator', 'showCacheWarnings', 'showContextWarnings', 'showCompactionCount', 'showContextBreakdown', 'showRequestMetrics', 'showTurnMetrics', 'showConversationUsage']) setDim(k, sessBothOff);
      const quotaBothOff = prefs.showQuotaCapsule === false && prefs.showQuotaSidebar === false;
      setDim('showGeminiResets', prefs.showQuotaCapsule === false);
      for (const k of ['quotaIndicator', 'resetFormat', 'hideUnavailableQuota', 'highlightActiveModel']) setDim(k, quotaBothOff);
      const usageCap = prefs.showUsageCapsule === true;
      const usageSide = prefs.showUsageSidebar === true;
      for (const k of ['showUsageActivity', 'showModelUsage', 'showQuotaHistory']) setDim(k, !usageSide);
      setDim('usageTooltipDelay', !usageCap && !usageSide);
      const alertBothOff = prefs.showAlertCapsule === false && prefs.showAlertSidebar === false;
      for (const k of ['showRequestErrors', 'showQueueWarnings', 'showSubagentAlerts']) setDim(k, alertBothOff);

      const statsContextEl = document.getElementById('stats-context');
      if (statsContextEl) statsContextEl.hidden = !sessSide;
      const quotaRootEl = document.getElementById('quota-root');
      if (quotaRootEl) quotaRootEl.hidden = prefs.showQuotaSidebar === false;
      const alertEl = document.getElementById('sidebar-alert');
      if (alertEl && prefs.showAlertSidebar === false) alertEl.hidden = true;
      const emptyEl = document.getElementById('sidebar-empty');
      if (emptyEl) {
        const allOff = !sessSide && prefs.showQuotaSidebar === false && !usageEnabled() && prefs.showAlertSidebar === false;
        emptyEl.hidden = !allOff;
      }
    }
    function applyAutoCollapse(patch, scope, nextCapsule, nextSidebar) {
      const pair = SURFACE_SCOPES[scope];
      if (!pair) return;
      const wasBothOff = prefs[pair.capsule] !== true && prefs[pair.sidebar] !== true;
      const isBothOff = !nextCapsule && !nextSidebar;
      if (wasBothOff === isBothOff) return;
      const current = Array.isArray(prefs.collapsedSettingsSections) ? prefs.collapsedSettingsSections : [];
      if (isBothOff && !current.includes(scope)) patch.collapsedSettingsSections = [...current, scope];
      else if (!isBothOff && current.includes(scope)) patch.collapsedSettingsSections = current.filter(item => item !== scope);
    }
    function syncCollapsedSections() {
      const collapsed = new Set(Array.isArray(prefs.collapsedSettingsSections) ? prefs.collapsedSettingsSections : []);
      const container = document.getElementById('sidebar-settings');
      if (!container) return;
      for (const header of container.querySelectorAll(':scope > .settings-scope[data-settings-scope]')) {
        const scope = header.dataset.settingsScope;
        if (!scope) continue;
        const isCollapsed = collapsed.has(scope);
        header.setAttribute('role', 'button');
        header.setAttribute('tabindex', '0');
        header.dataset.collapsed = String(isCollapsed);
        header.setAttribute('aria-expanded', String(!isCollapsed));
        let sib = header.nextElementSibling;
        while (sib && !sib.classList.contains('settings-scope')) {
          sib.dataset.scopeHidden = String(isCollapsed);
          sib = sib.nextElementSibling;
        }
      }
    }
    function toggleSettingsSection(scope) {
      if (!scope) return;
      const current = Array.isArray(prefs.collapsedSettingsSections) ? prefs.collapsedSettingsSections : [];
      const next = current.includes(scope) ? current.filter(item => item !== scope) : [...current, scope];
      if (scope === 'appearance' && next.includes(scope)) {
        const fontPop = document.getElementById('pv-font-pop');
        const fontTrigger = document.getElementById('setting-font-family');
        if (fontPop && !fontPop.hidden) {
          fontPop.hidden = true;
          fontTrigger?.setAttribute('aria-expanded', 'false');
        }
        if (typeof setBgPopOpen === 'function') setBgPopOpen('');
      }
      void saveSettings({ collapsedSettingsSections: next });
    }
    {
      const settingsContainer = document.getElementById('sidebar-settings');
      for (const header of settingsContainer?.querySelectorAll(':scope > .settings-scope[data-settings-scope]') || []) {
        header.addEventListener('click', event => {
          if (event.target.closest('.scope-toggles')) return;
          toggleSettingsSection(header.dataset.settingsScope);
        });
        header.addEventListener('keydown', event => {
          if (event.target !== header) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            toggleSettingsSection(header.dataset.settingsScope);
          }
        });
      }
      for (const btn of settingsContainer?.querySelectorAll('[data-surface-toggle]') || []) {
        btn.addEventListener('click', event => {
          event.stopPropagation();
          const key = btn.dataset.surfaceToggle;
          const scope = btn.dataset.surfaceScope;
          const pair = SURFACE_SCOPES[scope];
          if (!key || !pair) return;
          const nextVal = !(prefs[key] === true);
          const patch = { [key]: nextVal };
          if (scope === 'usage' && key === 'showUsageSidebar' && nextVal && !prefs.showUsageActivity && !prefs.showModelUsage) {
            patch.showUsageActivity = true;
            patch.showModelUsage = true;
          }
          if (scope === 'alert' && nextVal && prefs.showRequestErrors === false && prefs.showQueueWarnings === false && prefs.showSubagentAlerts === false) {
            patch.showRequestErrors = true;
            patch.showQueueWarnings = true;
            patch.showSubagentAlerts = true;
          }
          const nextCapsule = key === pair.capsule ? nextVal : prefs[pair.capsule] === true;
          const nextSidebar = key === pair.sidebar ? nextVal : prefs[pair.sidebar] === true;
          applyAutoCollapse(patch, scope, nextCapsule, nextSidebar);
          void saveSettings(patch);
        });
      }
      const emptyAction = document.getElementById('sidebar-empty-action');
      if (emptyAction) emptyAction.addEventListener('click', () => selectSidebarView('settings', true));
    }
    applySettings(prefs);
    let panelLocked = false;
    async function postApi(path, data = {}, signal, isCurrent) {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token') || window.sidecar?.token || '';
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['X-Sidecar-Token'] = token;
      const res = await (window.sidecar?.fetch || fetch)(path, { method: 'POST', redirect: 'error', signal, headers, body: JSON.stringify(data) });
      if (isCurrent && !isCurrent()) return null;
      // Version actions report their own errors without locking statistics.
      if (path !== '${VERSION_ROUTE}' && path !== '${UPDATE_ROUTE}' && (res.status === 401 || res.status === 403)) {
        panelLocked = true;
        document.querySelector('.sidebar-content').style.display = 'none';
        const notice = document.getElementById('panel-auth-notice');
        notice.textContent = (sidebarView === 'stats' ? labels : settingsLabels).panelAuthFailed;
        notice.hidden = false;
      }
      if (!res.ok) throw new Error('Panel request failed: HTTP ' + res.status);
      return res;
    }
    let pendingPatch = null;
    let savedUsageTouched = false;
    function touchesUsageSetting(patch) { return patch != null && ('showUsageActivity' in patch || 'showModelUsage' in patch || 'showQuotaHistory' in patch || 'showUsageSidebar' in patch); }
    async function saveSettings(patch) {
        if (patch != null && !('showUsageSidebar' in patch) && (patch.showUsageActivity === true || patch.showModelUsage === true || patch.showQuotaHistory === true)) {
          patch = { ...patch, showUsageSidebar: true };
        }
        if (touchesUsageSetting(patch)) savedUsageTouched = true;
        if (savingSettings) {
          pendingPatch = { ...(pendingPatch || {}), ...patch };
          settingsEpoch++;
          applySettings(patch);
          return;
        }
        const previous = { ...prefs };
        savingSettings = true;
        settingsEpoch++;
        applySettings(patch);
        updateControlState();
        try {
          let nextPatch = patch;
          while (nextPatch) {
            const res = await postApi('/api/settings', nextPatch);
            const data = await res.json();
            if (!res.ok || data.error) throw new Error('Save failed');
            if (pendingPatch) {
              nextPatch = pendingPatch;
              pendingPatch = null;
              applySettings({ ...data, ...nextPatch }, true);
            } else {
              nextPatch = null;
              applySettings(data, true);
            }
          }
        } catch {
          pendingPatch = null;
          applySettings(previous, true);
          if (!panelLocked) window.alert(settingsLabels.saveFailed);
        } finally {
          const triggerUsage = savedUsageTouched;
          savedUsageTouched = false;
          settingsEpoch++;
          savingSettings = false;
          updateControlState();
          if (triggerUsage && usageEnabled()) {
            if (usageTokensEnabled()) {
              usageDueAt = 0;
              void refreshUsage();
            }
            if (usageBlocks().quotaHistory) {
              qhDueAt = 0;
              void refreshQuotaHistory();
            }
          }
        }
    }
    for (const select of document.querySelectorAll('.settings select[name], .settings input[name], .settings textarea[name]')) {
      if (select.type === 'number') {
        select.addEventListener('keydown', event => {
          if (['e', 'E', '+', '-', '.'].includes(event.key)) { event.preventDefault(); return; }
          if (event.key === 'Enter') select.blur();
        });
        select.addEventListener('input', () => {
          const max = Number(select.max) || 999;
          const digits = select.value.replace(/\D/g, '').replace(/^0+/, '');
          if (!digits) {
            if (select.value !== '') select.value = '';
            return;
          }
          const capped = Number(digits) > max ? String(max) : digits;
          if (select.value !== capped) select.value = capped;
        });
      }
      select.addEventListener('change', () => {
        if (select.type === 'number') {
          const parsed = Math.round(Number(select.value));
          const min = Number(select.min);
          const max = Number(select.max);
          if (!Number.isFinite(parsed) || select.value.trim() === '') {
            select.value = String(prefs[select.name]);
            return;
          }
          const clamped = Math.max(Number.isFinite(min) ? min : parsed, Math.min(Number.isFinite(max) ? max : parsed, parsed));
          select.value = String(clamped);
          if (clamped === prefs[select.name]) return;
          void saveSettings({ [select.name]: clamped });
          return;
        }
        if (select.type === 'range') {
          const picked = Math.round(Number(select.value));
          if (Number.isFinite(picked) && picked !== prefs[select.name]) void saveSettings({ [select.name]: picked });
          return;
        }
        const value = select.type === 'checkbox' ? select.checked !== (select.name === 'modelEffortPicker') : select.value;
        const patch = { [select.name]: value };
        if (select.name === 'showSpeed' && !value) patch.speedAnimation = false;
        if (select.name === 'showUsageActivity' || select.name === 'showModelUsage') {
          const nextAct = select.name === 'showUsageActivity' ? value : prefs.showUsageActivity === true;
          const nextMod = select.name === 'showModelUsage' ? value : prefs.showModelUsage === true;
          if (value && prefs.showUsageSidebar !== true) {
            patch.showUsageSidebar = true;
            applyAutoCollapse(patch, 'usage', prefs.showUsageCapsule === true, true);
          } else if (!nextAct && !nextMod && prefs.showUsageSidebar === true) {
            patch.showUsageSidebar = false;
            applyAutoCollapse(patch, 'usage', prefs.showUsageCapsule === true, false);
          }
        }
        if (select.name === 'showRequestErrors' || select.name === 'showQueueWarnings' || select.name === 'showSubagentAlerts') {
          const nextErr = select.name === 'showRequestErrors' ? value : prefs.showRequestErrors !== false;
          const nextQueue = select.name === 'showQueueWarnings' ? value : prefs.showQueueWarnings !== false;
          const nextSub = select.name === 'showSubagentAlerts' ? value : prefs.showSubagentAlerts !== false;
          if (value && prefs.showAlertCapsule === false && prefs.showAlertSidebar === false) {
            patch.showAlertCapsule = true;
            patch.showAlertSidebar = true;
            applyAutoCollapse(patch, 'alert', true, true);
          } else if (!nextErr && !nextQueue && !nextSub && (prefs.showAlertCapsule !== false || prefs.showAlertSidebar !== false)) {
            patch.showAlertCapsule = false;
            patch.showAlertSidebar = false;
            applyAutoCollapse(patch, 'alert', false, false);
          }
        }
        if (select.name === 'launchArrangement' || select.name === 'launchStyle') {
          const wasVertOverlay = prefs.launchArrangement === 'vertical' && prefs.launchStyle !== 'split';
          const nextArr = select.name === 'launchArrangement' ? value : prefs.launchArrangement;
          const nextStyle = select.name === 'launchStyle' ? value : prefs.launchStyle;
          const isVertOverlay = nextArr === 'vertical' && nextStyle !== 'split';
          if (isVertOverlay && !wasVertOverlay) patch.launchInfoWidth = 24;
        }
        void saveSettings(patch);
      });
    }
    // Wallpaper gallery: supports multiple static images and single-file HTML5 dynamic wallpapers.
    const launchFile = document.getElementById('setting-launch-wallpaper-file');
    const launchNoteEl = document.getElementById('setting-launch-wallpaper-note');
    const launchGridEl = document.getElementById('launch-wallpaper-grid');
    var launchGalleryItems;
    if (!Array.isArray(launchGalleryItems)) launchGalleryItems = [];
    var launchGalleryLoaded;
    const escWp = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const showLaunchError = key => {
      if (!launchNoteEl) return;
      launchNoteEl.dataset.error = 'true';
      launchNoteEl.textContent = settingsLabels[key] || key;
      launchNoteEl.title = launchNoteEl.textContent;
      launchNoteEl.hidden = false;
    };
    const clearLaunchError = () => {
      if (!launchNoteEl) return;
      delete launchNoteEl.dataset.error;
      launchNoteEl.hidden = true;
    };
    function renderLaunchGallery() {
      const gridEl = document.getElementById('launch-wallpaper-grid');
      const itemsList = Array.isArray(launchGalleryItems) ? launchGalleryItems : [];
      if (!gridEl) return;
      if (!itemsList.length) {
        gridEl.hidden = true;
        gridEl.innerHTML = '';
        return;
      }
      gridEl.hidden = false;
      const activeId = prefs.launchWallpaper === 'custom' ? (itemsList[0]?.id || 'none') : (prefs.launchWallpaper || 'none');
      const noneLabel = escWp(settingsLabels.launchWallpaperNone || 'None');
      const removeLabel = escWp(settingsLabels.launchWallpaperRemove || 'Remove');
      let html = '<button type="button" class="pv-wp-tile is-none' + (activeId === 'none' ? ' active' : '') + '" data-wp-select="none">' + noneLabel + '</button>';
      for (const item of itemsList) {
        const isActive = item.id === activeId;
        const safeId = escWp(item.id);
        const safeName = escWp(item.name || item.id);
        const body = item.kind === 'html'
          ? '<span class="pv-wp-badge">H5</span><span class="pv-wp-name">' + safeName + '</span>'
          : (item.thumb ? '<img class="pv-wp-thumb" src="' + item.thumb + '" alt="' + safeName + '" />' : '<span class="pv-wp-name">' + safeName + '</span>');
        html += '<div class="pv-wp-tile' + (item.kind === 'html' ? ' is-html' : '') + (isActive ? ' active' : '') + '" role="button" tabindex="0" title="' + safeName + '" data-wp-select="' + safeId + '">'
          + body
          + '<button type="button" class="pv-wp-del" data-wp-remove="' + safeId + '" aria-label="' + removeLabel + '">×</button>'
          + '</div>';
      }
      gridEl.innerHTML = html;
      const launchCropBtn = document.getElementById('setting-launch-wallpaper-crop');
      const activeItem = itemsList.find(item => item.id === activeId);
      if (launchCropBtn) launchCropBtn.hidden = activeId === 'none' || !activeItem || activeItem.kind === 'html';
    }
    async function loadLaunchGallery() {
      if (!launchGridEl) return;
      launchGalleryLoaded = true;
      try {
        const res = await postApi('/api/launch-wallpaper', { action: 'list' });
        const data = await res?.json();
        if (Array.isArray(data?.items)) {
          launchGalleryItems = data.items;
          renderLaunchGallery();
        }
      } catch { launchGalleryLoaded = false; }
    }
    if (prefs.launchPanel === true && !launchGalleryLoaded) void loadLaunchGallery();
    async function postLaunchWallpaper(body, openCropAfter = false) {
      try {
        const res = await postApi('/api/launch-wallpaper', body);
        const data = await res?.json();
        if (!res?.ok || data?.error) {
          const errKey = data?.error === 'limit' ? 'launchWallpaperLimit' : (data?.error === 'size' || data?.error === 'type' ? 'launchWallpaperUnreadable' : 'launchWallpaperFailed');
          showLaunchError(errKey);
          return;
        }
        clearLaunchError();
        if (Array.isArray(data.items)) {
          launchGalleryItems = data.items;
          launchGalleryLoaded = true;
        }
        applySettings(data, true);
        if (openCropAfter && body?.dataUrl && data?.item?.kind === 'image') openCropModal(body.dataUrl, data.item.id);
      } catch { showLaunchError('launchWallpaperFailed'); }
    }
    launchGridEl?.addEventListener('click', event => {
      const del = event.target.closest?.('[data-wp-remove]');
      if (del) {
        event.stopPropagation();
        void postLaunchWallpaper({ action: 'remove', id: del.dataset.wpRemove });
        return;
      }
      const tile = event.target.closest?.('[data-wp-select]');
      if (tile) void postLaunchWallpaper({ action: 'select', id: tile.dataset.wpSelect });
    });
    launchGridEl?.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const tile = event.target.closest?.('[data-wp-select]');
      if (!tile || event.target.closest?.('[data-wp-remove]')) return;
      event.preventDefault();
      void postLaunchWallpaper({ action: 'select', id: tile.dataset.wpSelect });
    });
    launchFile?.addEventListener('change', () => {
      const file = launchFile.files?.[0];
      launchFile.value = '';
      if (!file) return;
      const isHtmlFile = /\.html?$/i.test(file.name || '') || file.type === 'text/html';
      if (isHtmlFile) {
        void file.text().then(html => postLaunchWallpaper({ action: 'add', html, name: file.name }), () => showLaunchError('launchWallpaperUnreadable'));
        return;
      }
      void Promise.all([shrinkWallpaper(file, 1600), shrinkWallpaper(file, 200)])
        .then(([dataUrl, thumb]) => postLaunchWallpaper({ action: 'add', dataUrl, thumb, name: file.name }, true), () => showLaunchError('launchWallpaperUnreadable'));
    });

    // Background wallpaper gallery: separate image-only gallery (PNG/JPG/WebP/GIF) with independent inner/outer veils.
    const bgFile = document.getElementById('setting-bg-wallpaper-file');
    const bgNoteEl = document.getElementById('setting-bg-wallpaper-note');
    const bgGridEl = document.getElementById('bg-wallpaper-grid');
    var bgGalleryItems;
    if (!Array.isArray(bgGalleryItems)) bgGalleryItems = [];
    var bgGalleryLoaded;
    const showBgError = key => {
      if (!bgNoteEl) return;
      bgNoteEl.dataset.error = 'true';
      bgNoteEl.textContent = settingsLabels[key] || key;
      bgNoteEl.title = bgNoteEl.textContent;
      bgNoteEl.hidden = false;
    };
    const clearBgError = () => {
      if (!bgNoteEl) return;
      delete bgNoteEl.dataset.error;
      bgNoteEl.hidden = true;
    };
    function renderBgGallery() {
      const gridEl = document.getElementById('bg-wallpaper-grid');
      const itemsList = Array.isArray(bgGalleryItems) ? bgGalleryItems : [];
      if (!gridEl) return;
      if (!itemsList.length) {
        gridEl.hidden = true;
        gridEl.innerHTML = '';
        return;
      }
      gridEl.hidden = false;
      const activeId = prefs.bgWallpaper || 'none';
      const noneLabel = escWp(settingsLabels.launchWallpaperNone || 'None');
      const removeLabel = escWp(settingsLabels.launchWallpaperRemove || 'Remove');
      let html = '<button type="button" class="pv-wp-tile is-none' + (activeId === 'none' ? ' active' : '') + '" data-bg-wp-select="none">' + noneLabel + '</button>';
      for (const item of itemsList) {
        const isActive = item.id === activeId;
        const safeId = escWp(item.id);
        const safeName = escWp(item.name || item.id);
        const body = item.thumb
          ? '<img class="pv-wp-thumb" src="' + item.thumb + '" alt="' + safeName + '" />'
          : '<span class="pv-wp-name">' + safeName + '</span>';
        html += '<div class="pv-wp-tile' + (isActive ? ' active' : '') + '" role="button" tabindex="0" title="' + safeName + '" data-bg-wp-select="' + safeId + '">'
          + body
          + '<button type="button" class="pv-wp-del" data-bg-wp-remove="' + safeId + '" aria-label="' + removeLabel + '">×</button>'
          + '</div>';
      }
      gridEl.innerHTML = html;
      const bgCropBtn = document.getElementById('setting-bg-wallpaper-crop');
      const activeItem = itemsList.find(item => item.id === activeId);
      if (bgCropBtn) bgCropBtn.hidden = activeId === 'none' || !activeItem;
    }
    async function loadBgGallery() {
      if (!bgGridEl) return;
      bgGalleryLoaded = true;
      try {
        const res = await postApi('/api/bg-wallpaper', { action: 'list' });
        const data = await res?.json();
        if (Array.isArray(data?.items)) {
          bgGalleryItems = data.items;
          renderBgGallery();
        }
      } catch { bgGalleryLoaded = false; }
    }
    if (prefs.bgWallpaperEnabled === true && !bgGalleryLoaded) void loadBgGallery();
    async function postBgWallpaper(body, openCropAfter = false) {
      try {
        const res = await postApi('/api/bg-wallpaper', body);
        const data = await res?.json();
        if (!res?.ok || data?.error) {
          const errKey = data?.error === 'limit' ? 'launchWallpaperLimit' : (data?.error === 'size' || data?.error === 'type' ? 'launchWallpaperUnreadable' : 'launchWallpaperFailed');
          showBgError(errKey);
          return;
        }
        clearBgError();
        if (Array.isArray(data.items)) {
          bgGalleryItems = data.items;
          bgGalleryLoaded = true;
        }
        applySettings(data, true);
        if (openCropAfter && body?.dataUrl && data?.item?.id) openCropModal(body.dataUrl, data.item.id, 'bg');
      } catch { showBgError('launchWallpaperFailed'); }
    }
    bgGridEl?.addEventListener('click', event => {
      const del = event.target.closest?.('[data-bg-wp-remove]');
      if (del) {
        event.stopPropagation();
        void postBgWallpaper({ action: 'remove', id: del.dataset.bgWpRemove });
        return;
      }
      const tile = event.target.closest?.('[data-bg-wp-select]');
      if (tile) void postBgWallpaper({ action: 'select', id: tile.dataset.bgWpSelect });
    });
    bgGridEl?.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const tile = event.target.closest?.('[data-bg-wp-select]');
      if (!tile || event.target.closest?.('[data-bg-wp-remove]')) return;
      event.preventDefault();
      void postBgWallpaper({ action: 'select', id: tile.dataset.bgWpSelect });
    });
    bgFile?.addEventListener('change', () => {
      const file = bgFile.files?.[0];
      bgFile.value = '';
      if (!file) return;
      const isHtmlFile = /\\.html?$/i.test(file.name || '') || file.type === 'text/html';
      const allowedBgTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
      if (isHtmlFile || !allowedBgTypes.includes(String(file.type || '').toLowerCase())) {
        showBgError('launchWallpaperUnreadable');
        return;
      }
      const keepOriginal = (file.type === 'image/gif' && file.size <= 8 * 1024 * 1024)
        || ((file.type === 'image/png' || file.type === 'image/webp') && file.size <= 6 * 1024 * 1024);
      const readData = keepOriginal ? readAsDataUrl(file) : shrinkWallpaper(file, 2560);
      const readThumb = shrinkWallpaper(file, 200).catch(() => '');
      void Promise.all([readData, readThumb])
        .then(([dataUrl, thumb]) => postBgWallpaper({ action: 'add', dataUrl, thumb, name: file.name }, true), () => showBgError('launchWallpaperUnreadable'));
    });
    for (const btn of document.querySelectorAll('[data-bg-preset]')) {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.bgPreset;
        if (preset === 'inner') void saveSettings({ bgInnerOpacity: 25, bgOuterOpacity: 0 });
        else if (preset === 'outer') void saveSettings({ bgInnerOpacity: 0, bgOuterOpacity: 35 });
        else void saveSettings({ bgInnerOpacity: 20, bgOuterOpacity: 35 });
      });
    }
    const bgLiveReadout = (name, id, suffix) => {
      const el = document.querySelector('#setting-bg-wallpaper-options input[name="' + name + '"]');
      const out = document.getElementById(id);
      el?.addEventListener('input', () => { if (out) out.textContent = el.value + suffix; });
    };
    bgLiveReadout('bgInnerOpacity', 'bg-inner-opacity-val', '%');
    bgLiveReadout('bgOuterOpacity', 'bg-outer-opacity-val', '%');
    bgLiveReadout('bgBlur', 'bg-blur-val', 'px');
    const panelTrSlider = document.getElementById('setting-panel-transparency');
    const panelTrOut = document.getElementById('panel-transparency-val');
    panelTrSlider?.addEventListener('input', () => { if (panelTrOut) panelTrOut.textContent = panelTrSlider.value + '%'; });
    const launchInfoTrSlider = document.querySelector('#setting-launch-options input[name="launchInfoTransparency"]');
    const launchInfoTrOut = document.getElementById('launch-info-transparency-val');
    launchInfoTrSlider?.addEventListener('input', () => { if (launchInfoTrOut) launchInfoTrOut.textContent = launchInfoTrSlider.value + '%'; });
    const bgPop = document.getElementById('pv-bg-pop');
    const bgPopTitle = document.getElementById('pv-bg-pop-title');
    const bgPreviewDot = document.getElementById('pv-bg-preview-dot');
    const bgHexInp = document.getElementById('pv-bg-hex');
    const bgApplyBtn = document.getElementById('setting-panel-bg-apply');
    const bgSvPad = document.getElementById('pv-bg-sv');
    const bgSvThumb = document.getElementById('pv-bg-sv-thumb');
    const bgHueInp = document.getElementById('pv-bg-hue');
    const bgRInp = document.getElementById('pv-bg-r');
    const bgGInp = document.getElementById('pv-bg-g');
    const bgBInp = document.getElementById('pv-bg-b');
    const bgRVal = document.getElementById('pv-bg-r-val');
    const bgGVal = document.getElementById('pv-bg-g-val');
    const bgBVal = document.getElementById('pv-bg-b-val');
    let bgColorState = { h: 220, s: 0, v: 1 };
    const hexToRgb = hex => {
      const n = parseInt(hex.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    const rgbToHex = (r, g, b) => '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
    const rgbToHsv = (r, g, b) => {
      const rn = r / 255, gn = g / 255, bn = b / 255;
      const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), d = max - min;
      let h = 0;
      if (d > 0) {
        if (max === rn) h = ((gn - bn) / d) % 6;
        else if (max === gn) h = (bn - rn) / d + 2;
        else h = (rn - gn) / d + 4;
        h = Math.round(h * 60);
        if (h < 0) h += 360;
      }
      return [h, max === 0 ? 0 : d / max, max];
    };
    const hsvToRgb = (h, s, v) => {
      const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
      let rn = 0, gn = 0, bn = 0;
      if (h < 60) { rn = c; gn = x; }
      else if (h < 120) { rn = x; gn = c; }
      else if (h < 180) { gn = c; bn = x; }
      else if (h < 240) { gn = x; bn = c; }
      else if (h < 300) { rn = x; bn = c; }
      else { rn = c; bn = x; }
      return [Math.round((rn + m) * 255), Math.round((gn + m) * 255), Math.round((bn + m) * 255)];
    };
    const syncBgPopFromHsv = (h, s, v, updateHex = true) => {
      bgColorState = { h: Math.max(0, Math.min(360, h)), s: Math.max(0, Math.min(1, s)), v: Math.max(0, Math.min(1, v)) };
      const [r, g, b] = hsvToRgb(bgColorState.h, bgColorState.s, bgColorState.v);
      const hex = rgbToHex(r, g, b);
      if (bgSvPad) bgSvPad.style.setProperty('--pv-bg-hue', String(Math.round(bgColorState.h)));
      if (bgSvThumb) {
        bgSvThumb.style.left = (bgColorState.s * 100).toFixed(1) + '%';
        bgSvThumb.style.top = ((1 - bgColorState.v) * 100).toFixed(1) + '%';
      }
      if (bgHueInp) bgHueInp.value = String(Math.round(bgColorState.h));
      if (bgRInp) bgRInp.value = String(r);
      if (bgGInp) bgGInp.value = String(g);
      if (bgBInp) bgBInp.value = String(b);
      if (bgRVal) bgRVal.textContent = String(r);
      if (bgGVal) bgGVal.textContent = String(g);
      if (bgBVal) bgBVal.textContent = String(b);
      if (bgPreviewDot) bgPreviewDot.style.setProperty('--pv-bg-dot', hex);
      if (updateHex && bgHexInp) bgHexInp.value = hex;
      return hex;
    };
    const setBgPopOpen = (key, restoreFocus = false) => {
      const prevKey = activeBgKey;
      activeBgKey = key || '';
      if (!bgPop) return;
      bgPop.hidden = !activeBgKey;
      const lightBtn = document.getElementById('setting-panel-bg-light');
      const darkBtn = document.getElementById('setting-panel-bg-dark');
      lightBtn?.setAttribute('aria-expanded', String(activeBgKey === 'panelBgLight'));
      darkBtn?.setAttribute('aria-expanded', String(activeBgKey === 'panelBgDark'));
      if (!activeBgKey) {
        if (restoreFocus && prevKey) (prevKey === 'panelBgDark' ? darkBtn : lightBtn)?.focus?.();
        return;
      }
      const fallback = activeBgKey === 'panelBgDark' ? '#18181c' : '#ffffff';
      const cur = typeof prefs[activeBgKey] === 'string' && /^#[0-9a-f]{6}$/i.test(prefs[activeBgKey]) ? prefs[activeBgKey].toLowerCase() : fallback;
      if (bgPopTitle) bgPopTitle.textContent = (activeBgKey === 'panelBgDark' ? settingsLabels.panelBgDark : settingsLabels.panelBgLight) || '';
      const [r, g, b] = hexToRgb(cur);
      const [h, s, v] = rgbToHsv(r, g, b);
      syncBgPopFromHsv(s === 0 || v === 0 ? bgColorState.h : h, s, v, true);
    };
    const commitBgPop = (closeAfter = false, restoreFocus = false) => {
      if (!activeBgKey) return;
      const curFromState = rgbToHex(...hsvToRgb(bgColorState.h, bgColorState.s, bgColorState.v));
      const raw = String(bgHexInp?.value || '').trim().toLowerCase();
      const hex = /^#[0-9a-f]{6}$/.test(raw) ? raw : curFromState;
      if (hex !== curFromState) {
        const [r, g, b] = hexToRgb(hex);
        const [h, s, v] = rgbToHsv(r, g, b);
        syncBgPopFromHsv(s === 0 || v === 0 ? bgColorState.h : h, s, v, true);
      } else if (bgHexInp && bgHexInp.value !== hex) {
        bgHexInp.value = hex;
      }
      const key = activeBgKey;
      if (closeAfter) setBgPopOpen('', restoreFocus);
      if (prefs[key] !== hex) void saveSettings({ [key]: hex });
    };
    for (const [key, btnId, resetId] of [
      ['panelBgLight', 'setting-panel-bg-light', 'setting-panel-bg-light-reset'],
      ['panelBgDark', 'setting-panel-bg-dark', 'setting-panel-bg-dark-reset'],
    ]) {
      const btn = document.getElementById(btnId);
      const resetBtn = document.getElementById(resetId);
      btn?.addEventListener('click', () => setBgPopOpen(activeBgKey === key ? '' : key));
      resetBtn?.addEventListener('click', () => {
        if (activeBgKey === key) setBgPopOpen('', true);
        if (prefs[key]) void saveSettings({ [key]: '' });
      });
    }
    bgApplyBtn?.addEventListener('click', () => commitBgPop(true, true));
    bgHueInp?.addEventListener('input', () => syncBgPopFromHsv(Number(bgHueInp.value), bgColorState.s, bgColorState.v, true));
    bgHueInp?.addEventListener('change', () => commitBgPop(false));
    for (const slider of [bgRInp, bgGInp, bgBInp]) {
      slider?.addEventListener('input', () => {
        const [h, s, v] = rgbToHsv(Number(bgRInp.value), Number(bgGInp.value), Number(bgBInp.value));
        syncBgPopFromHsv(s === 0 || v === 0 ? bgColorState.h : h, s, v, true);
      });
      slider?.addEventListener('change', () => commitBgPop(false));
    }
    if (bgSvPad) {
      let draggingSv = false;
      const pickSv = event => {
        const rect = bgSvPad.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const s = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const v = Math.max(0, Math.min(1, 1 - (event.clientY - rect.top) / rect.height));
        syncBgPopFromHsv(bgColorState.h, s, v, true);
      };
      bgSvPad.addEventListener('pointerdown', event => {
        draggingSv = true;
        bgSvPad.setPointerCapture?.(event.pointerId);
        pickSv(event);
      });
      bgSvPad.addEventListener('pointermove', event => { if (draggingSv) pickSv(event); });
      const endSv = event => {
        if (!draggingSv) return;
        draggingSv = false;
        pickSv(event);
        commitBgPop(false);
      };
      bgSvPad.addEventListener('pointerup', endSv);
      bgSvPad.addEventListener('pointercancel', endSv);
    }
    bgHexInp?.addEventListener('input', () => {
      const raw = String(bgHexInp.value || '').trim().toLowerCase();
      if (/^#[0-9a-f]{6}$/.test(raw)) {
        const [r, g, b] = hexToRgb(raw);
        const [h, s, v] = rgbToHsv(r, g, b);
        syncBgPopFromHsv(s === 0 || v === 0 ? bgColorState.h : h, s, v, false);
      }
    });
    bgHexInp?.addEventListener('keydown', event => {
      if (event.key === 'Enter') { event.preventDefault(); commitBgPop(true, true); }
    });

    // Interactive pan & zoom framing modal for image wallpapers.
    const cropModal = document.getElementById('launch-crop-modal');
    const cropFrame = document.getElementById('launch-crop-frame');
    const cropPic = document.getElementById('launch-crop-pic');
    const cropSafe = document.getElementById('launch-crop-safe');
    const cropZoom = document.getElementById('launch-crop-zoom');
    const cropPct = document.getElementById('launch-crop-pct');
    let cropState = { target: 'launch', id: '', fx: 50, fy: 20, zoom: 100, natW: 16, natH: 9, dragging: false, startX: 0, startY: 0, startFx: 50, startFy: 20 };
    function updateCropPreview() {
      if (!cropPic) return;
      const z = cropState.zoom / 100;
      cropPic.style.backgroundPosition = cropState.fx.toFixed(2) + '% ' + cropState.fy.toFixed(2) + '%';
      cropPic.style.transform = 'scale(' + z.toFixed(3) + ')';
      cropPic.style.transformOrigin = cropState.fx.toFixed(2) + '% ' + cropState.fy.toFixed(2) + '%';
      if (cropZoom) cropZoom.value = String(Math.round(cropState.zoom));
      if (cropPct) cropPct.textContent = Math.round(cropState.zoom) + '%';
    }
    function openCropModal(dataUrl, id = '', target = 'launch') {
      if (!cropModal || !cropFrame || !cropPic || !dataUrl) return;
      cropState.target = target === 'bg' ? 'bg' : 'launch';
      if (cropState.target === 'bg') {
        cropFrame.style.aspectRatio = '1.600';
        cropFrame.style.width = '100%';
        if (cropSafe) cropSafe.hidden = true;
        cropState.id = id || prefs.bgWallpaper || '';
        cropState.fx = Number.isFinite(prefs.bgFocusX) ? prefs.bgFocusX : 50;
        cropState.fy = Number.isFinite(prefs.bgFocusY) ? prefs.bgFocusY : 50;
        cropState.zoom = Number.isFinite(prefs.bgImageZoom) ? prefs.bgImageZoom : 100;
      } else {
        const cardW = Number(prefs.launchPanelWidth) || 780;
        const cardH = Number(prefs.launchPanelHeight) || 380;
        const infoShare = (Number(prefs.launchInfoWidth) || 60) / 100;
        const imgShare = 1 - infoShare;
        const isOverlay = prefs.launchStyle !== 'split';
        const layout = prefs.launchLayout || 'bottom-right';
        const arr = prefs.launchArrangement || 'horizontal-fill';
        const isLeft = layout === 'top-left' || layout === 'bottom-left';
        const isTop = layout === 'top-left' || layout === 'top-right';
        let aspect = cardW / cardH;
        if (!isOverlay) {
          aspect = arr === 'horizontal-fill' ? (cardW / Math.max(150, cardH * 0.45)) : ((cardW * imgShare) / cardH);
        }
        cropFrame.style.aspectRatio = aspect.toFixed(3);
        cropFrame.style.width = aspect < 1 ? Math.round(Math.min(330, 240 * aspect)) + 'px' : '100%';
        if (cropSafe) {
          if (isOverlay) {
            cropSafe.hidden = false;
            if (arr === 'horizontal-fill') {
              cropSafe.style.cssText = isTop ? 'left:8px;right:8px;top:8px;height:38%;bottom:auto;width:auto' : 'left:8px;right:8px;bottom:8px;height:38%;top:auto;width:auto';
            } else if (arr === 'horizontal-compact') {
              cropSafe.style.cssText = (isLeft ? 'left:8px;right:auto;' : 'right:8px;left:auto;') + (isTop ? 'top:8px;bottom:auto;' : 'bottom:8px;top:auto;') + 'width:62%;height:36%';
            } else {
              cropSafe.style.cssText = (isLeft ? 'left:8px;right:auto;' : 'right:8px;left:auto;') + (isTop ? 'top:8px;bottom:auto;' : 'bottom:8px;top:auto;') + 'width:' + Math.round(infoShare * 92) + '%;height:56%';
            }
          } else {
            cropSafe.hidden = true;
          }
        }
        cropState.id = id || prefs.launchWallpaper || '';
        cropState.fx = Number.isFinite(prefs.launchFocusX) ? prefs.launchFocusX : 50;
        cropState.fy = Number.isFinite(prefs.launchFocusY) ? prefs.launchFocusY : 20;
        cropState.zoom = Number.isFinite(prefs.launchImageZoom) ? prefs.launchImageZoom : 100;
      }
      cropPic.style.backgroundImage = 'url(' + dataUrl + ')';
      const probe = new Image();
      probe.onload = () => { cropState.natW = probe.naturalWidth || 16; cropState.natH = probe.naturalHeight || 9; };
      probe.src = dataUrl;
      updateCropPreview();
      cropModal.hidden = false;
    }
    function closeCropModal() { if (cropModal) cropModal.hidden = true; cropState.dragging = false; cropFrame?.classList?.remove('dragging'); }
    document.getElementById('setting-launch-wallpaper-crop')?.addEventListener('click', async () => {
      try {
        const res = await postApi('/api/launch-wallpaper', { action: 'read' });
        const data = await res?.json();
        if (data?.dataUrl && data?.kind === 'image') openCropModal(data.dataUrl, data.id, 'launch');
      } catch {}
    });
    document.getElementById('setting-bg-wallpaper-crop')?.addEventListener('click', async () => {
      try {
        const res = await postApi('/api/bg-wallpaper', { action: 'read' });
        const data = await res?.json();
        if (data?.dataUrl && data?.kind === 'image') openCropModal(data.dataUrl, data.id, 'bg');
      } catch {}
    });
    cropFrame?.addEventListener('pointerdown', event => {
      cropState.dragging = true;
      cropState.startX = event.clientX;
      cropState.startY = event.clientY;
      cropState.startFx = cropState.fx;
      cropState.startFy = cropState.fy;
      cropFrame.classList?.add('dragging');
      cropFrame.setPointerCapture?.(event.pointerId);
    });
    cropFrame?.addEventListener('pointermove', event => {
      if (!cropState.dragging) return;
      const rect = cropFrame.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const natRatio = cropState.natW / cropState.natH;
      const boxRatio = rect.width / rect.height;
      const covW = natRatio > boxRatio ? rect.height * natRatio : rect.width;
      const covH = natRatio > boxRatio ? rect.height : rect.width / natRatio;
      const z = cropState.zoom / 100;
      const overX = Math.max(0, covW * z - rect.width);
      const overY = Math.max(0, covH * z - rect.height);
      const dx = event.clientX - cropState.startX;
      const dy = event.clientY - cropState.startY;
      if (overX > 1) cropState.fx = Math.max(0, Math.min(100, cropState.startFx - (dx / overX) * 100));
      if (overY > 1) cropState.fy = Math.max(0, Math.min(100, cropState.startFy - (dy / overY) * 100));
      updateCropPreview();
    });
    const endCropDrag = () => { cropState.dragging = false; cropFrame?.classList?.remove('dragging'); };
    cropFrame?.addEventListener('pointerup', endCropDrag);
    cropFrame?.addEventListener('pointercancel', endCropDrag);
    cropFrame?.addEventListener('wheel', event => {
      event.preventDefault();
      cropState.zoom = Math.max(100, Math.min(300, cropState.zoom - Math.sign(event.deltaY) * 10));
      updateCropPreview();
    }, { passive: false });
    cropZoom?.addEventListener('input', () => {
      cropState.zoom = Math.max(100, Math.min(300, Number(cropZoom.value) || 100));
      updateCropPreview();
    });
    document.getElementById('launch-crop-reset')?.addEventListener('click', () => {
      cropState.fx = 50; cropState.fy = cropState.target === 'bg' ? 50 : 20; cropState.zoom = 100;
      updateCropPreview();
    });
    document.getElementById('launch-crop-cancel')?.addEventListener('click', closeCropModal);
    cropModal?.addEventListener('click', event => { if (event.target === cropModal) closeCropModal(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && cropModal && cropModal.hidden === false) { event.preventDefault?.(); event.stopImmediatePropagation?.(); closeCropModal(); } });
    document.getElementById('launch-crop-save')?.addEventListener('click', () => {
      closeCropModal();
      const post = cropState.target === 'bg' ? postBgWallpaper : postLaunchWallpaper;
      void post({
        action: 'crop',
        id: cropState.id,
        focusX: Math.round(cropState.fx),
        focusY: Math.round(cropState.fy),
        zoom: Math.round(cropState.zoom),
      });
    });
    // The card never shows more than a few hundred pixels of the picture, so any image is scaled to
    // at most 1600px on its longest side and saved as WebP (transparency kept) before it is sent.
    async function shrinkWallpaper(file, maxSide = 1600) {
      const bitmap = await createImageBitmap(file);
      try {
        const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        for (const quality of [0.9, 0.8, 0.7]) {
          const dataUrl = canvas.toDataURL('image/webp', quality);
          if (dataUrl.startsWith('data:image/webp') && dataUrl.length < 7_500_000) return dataUrl;
        }
        return canvas.toDataURL('image/png');
      } finally { bitmap.close?.(); }
    }
    // Pet pictures: small animated files are sent untouched so they keep playing; anything else is
    // scaled to 256px and saved as WebP.
    async function postPetImage(state, body) {
      const note = document.querySelector('[data-pet-state="' + state + '"] .pv-launch-note');
      const fail = key => { if (note) { note.dataset.error = 'true'; note.textContent = settingsLabels[key] || key; note.title = note.textContent; note.hidden = false; } };
      try {
        const res = await postApi('/api/pet-image', { state, ...body });
        const data = await res.json();
        if (!res.ok || data.error) { fail(data.error === 'size' || data.error === 'type' ? 'launchWallpaperUnreadable' : 'launchWallpaperFailed'); return; }
        if (note) { delete note.dataset.error; note.hidden = true; }
        applySettings(data, true);
      } catch { fail('launchWallpaperFailed'); }
    }
    const readAsDataUrl = file => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result || '')); reader.onerror = reject; reader.readAsDataURL(file); });
    for (const input of document.querySelectorAll('[data-pet-file]')) {
      input.addEventListener('change', () => {
        const file = input.files?.[0];
        input.value = '';
        if (!file) return;
        const state = input.dataset.petFile;
        const keep = ['image/gif', 'image/png', 'image/webp'].includes(file.type) && file.size <= 1.5 * 1024 * 1024;
        void (keep ? readAsDataUrl(file) : shrinkWallpaper(file, 256)).then(dataUrl => postPetImage(state, { dataUrl }),
          () => postPetImage(state, { dataUrl: '' }));
      });
    }
    for (const button of document.querySelectorAll('[data-pet-remove]')) button.addEventListener('click', () => void postPetImage(button.dataset.petRemove, { remove: true }));
    var modelListSig = '';
    function formatModelListName(name) {
      const short = String(name || '').replace(/^(?:Gemini|Claude)\\s+/i, '').trim();
      return short || String(name || '');
    }
    function renderModelList() {
      const box = document.getElementById('setting-model-list');
      if (!box) return;
      box.hidden = prefs.customizeModelList !== true;
      const hidden = Array.isArray(prefs.hiddenModels) ? prefs.hiddenModels : [];
      const all = [...new Set(lastData?.availableModels || [])];
      const emptyLabel = settingsLabels?.modelPickerEmpty || 'Enable the footer capsule and open an existing conversation to list its models.';
      const sig = JSON.stringify([all, hidden, emptyLabel]);
      if (sig === modelListSig) return;
      modelListSig = sig;
      box.replaceChildren();
      if (!all.length) {
        const note = document.createElement('div');
        note.className = 'pv-model-empty';
        note.textContent = emptyLabel;
        box.append(note);
        return;
      }
      const hiddenSet = new Set(hidden);
      for (const name of all) {
        const active = !hiddenSet.has(name);
        const short = formatModelListName(name);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.disabled = savingSettings || prefs.modelEffortPicker !== true;
        btn.className = 'pv-swatch pv-model-item';
        btn.dataset.modelToggle = name;
        btn.dataset.active = String(active);
        btn.setAttribute('aria-pressed', String(active));
        btn.textContent = short;
        if (short !== name) btn.title = name;
        box.append(btn);
      }
    }
    const modelListEl = document.getElementById('setting-model-list');
    if (modelListEl) {
      modelListEl.addEventListener('click', event => {
        const btn = event.target.closest('button[data-model-toggle]');
        if (!btn || btn.disabled) return;
        const name = btn.dataset.modelToggle;
        const cur = new Set(Array.isArray(prefs.hiddenModels) ? prefs.hiddenModels : []);
        if (cur.has(name)) cur.delete(name);
        else cur.add(name);
        void saveSettings({ hiddenModels: [...cur] });
      });
    }
    const fieldEditor = document.querySelector('[data-field-editor]');
    const FIELD_KEYS = { label: 'columnLabel', value: 'columnValue', percent: 'columnPercent' };
    var fieldHtml = '';
    let draggedField = '';
    function renderFields() {
      const fieldEditor = document.querySelector('[data-field-editor]');
      if (!fieldEditor) return;
      const html = renderFieldEditor(prefs, settingsLabels);
      if (html === fieldHtml) return;
      // FLIP: animate rows from their old position so a moved row stays traceable.
      const before = new Map([...fieldEditor.children].map(row => [row.dataset.field, row.getBoundingClientRect().top]));
      fieldHtml = html;
      fieldEditor.innerHTML = html;
      for (const row of fieldEditor.children) {
        const delta = (before.get(row.dataset.field) ?? row.getBoundingClientRect().top) - row.getBoundingClientRect().top;
        if (!delta) continue;
        row.animate([{ transform: 'translateY(' + delta + 'px)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    }
    function fieldOrder() {
      return String(prefs.columnOrder || 'label,value,percent').split(',');
    }
    function visibleOrder(order) {
      return order.filter(field => prefs[FIELD_KEYS[field]] === true);
    }
    if (fieldEditor) {
      fieldEditor.addEventListener('click', event => {
        const toggle = event.target.closest('.pv-field-toggle');
        if (!toggle) return;
        const field = toggle.closest('.pv-field-row').dataset.field;
        const turnOn = prefs[FIELD_KEYS[field]] !== true;
        const order = fieldOrder().filter(f => f !== field);
        // Hidden lines drop to the end; a re-enabled line joins the end of the visible ones.
        order.splice(turnOn ? visibleOrder(order).length : order.length, 0, field);
        void saveSettings({ [FIELD_KEYS[field]]: turnOn, columnOrder: order.join(',') });
      });
      fieldEditor.addEventListener('dragstart', event => {
        const row = event.target.closest('.pv-field-row[draggable="true"]');
        if (!row) return;
        draggedField = row.dataset.field;
        row.dataset.dragging = 'true';
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', draggedField);
      });
      const clearDrop = () => { for (const row of fieldEditor.children) { delete row.dataset.drop; delete row.dataset.dragging; } };
      const dropTarget = event => {
        const row = event.target.closest('.pv-field-row[data-on="true"]');
        if (!row || !draggedField || row.dataset.field === draggedField) return null;
        const rect = row.getBoundingClientRect();
        return { row, place: event.clientY < rect.top + rect.height / 2 ? 'before' : 'after' };
      };
      fieldEditor.addEventListener('dragover', event => {
        const target = dropTarget(event);
        for (const row of fieldEditor.children) if (row !== target?.row) delete row.dataset.drop;
        if (!target) return;
        event.preventDefault();
        target.row.dataset.drop = target.place;
      });
      fieldEditor.addEventListener('dragend', () => { clearDrop(); draggedField = ''; });
      fieldEditor.addEventListener('drop', event => {
        const target = dropTarget(event);
        clearDrop();
        if (!target) return;
        event.preventDefault();
        const order = fieldOrder().filter(f => f !== draggedField);
        order.splice(order.indexOf(target.row.dataset.field) + (target.place === 'after' ? 1 : 0), 0, draggedField);
        draggedField = '';
        void saveSettings({ columnOrder: order.join(',') });
      });
    }
    for (const swatch of document.querySelectorAll('[data-pick-setting]')) {
      swatch.addEventListener('click', () => {
        const key = swatch.dataset.pickSetting;
        const value = swatch.dataset.pickValue;
        if (prefs[key] !== value) void saveSettings({ [key]: value });
      });
    }
    const editIconSvg = ${JSON.stringify(PV_SVG.edit)};
    const checkIconSvg = ${JSON.stringify(PV_SVG.check)};
    const setCardEditing = (card, editing) => {
      if (!card) return;
      card.dataset.editing = String(editing);
      const btn = card.querySelector('[data-threshold-edit]');
      if (btn) btn.innerHTML = editing ? checkIconSvg : editIconSvg;
    };
    const commitThresholdCard = (card) => {
      const patch = {};
      for (const inp of card.querySelectorAll('input[type="number"][name]')) {
        const min = Number(inp.min || 1), max = Number(inp.max || 999);
        const raw = Number.parseInt(inp.value, 10);
        const val = Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : (prefs[inp.name] ?? min);
        inp.value = String(val);
        inp.style.setProperty('--digits', String(Math.max(1, Math.min(4, inp.value.length))));
        if (prefs[inp.name] !== val) patch[inp.name] = val;
      }
      setCardEditing(card, false);
      if (Object.keys(patch).length > 0) void saveSettings(patch);
    };
    for (const btn of document.querySelectorAll('[data-threshold-edit]')) {
      btn.addEventListener('click', () => {
        const card = btn.closest('.setting-threshold-card');
        if (!card) return;
        if (card.dataset.editing === 'true') {
          commitThresholdCard(card);
        } else {
          setCardEditing(card, true);
          const first = card.querySelector('input[type="number"]');
          if (first) { first.focus(); first.select(); }
        }
      });
    }
    for (const numInput of document.querySelectorAll('.setting-threshold-card input[type="number"][name]')) {
      numInput.addEventListener('input', () => {
        numInput.style.setProperty('--digits', String(Math.max(1, Math.min(4, String(numInput.value || '').length))));
      });
      numInput.addEventListener('keydown', event => {
        const card = numInput.closest('.setting-threshold-card');
        if (!card) return;
        if (event.key === 'Enter') { event.preventDefault(); commitThresholdCard(card); }
        else if (event.key === 'Escape') {
          event.preventDefault();
          for (const inp of card.querySelectorAll('input[type="number"][name]')) {
            inp.value = String(prefs[inp.name] ?? inp.min ?? '');
            inp.style.setProperty('--digits', String(Math.max(1, Math.min(4, inp.value.length))));
          }
          setCardEditing(card, false);
        }
      });
    }
    const fontPop = document.getElementById('pv-font-pop');
    const fontTriggerBtn = document.getElementById('setting-font-family');
    const fontApplyBtn = document.getElementById('setting-custom-font-apply');
    const fontLatinInput = document.getElementById('setting-custom-latin-font');
    const fontCjkInput = document.getElementById('setting-custom-cjk-font');
    const cleanFont = value => String(value || '').replace(/[;{}\\r\\n]/g, '').trim().slice(0, 120);
    function setFontPopOpen(open) {
      if (!fontPop || !fontTriggerBtn) return;
      fontPop.hidden = !open;
      fontTriggerBtn.setAttribute('aria-expanded', String(open));
    }
    function commitCustomFonts() {
      const latin = cleanFont(fontLatinInput?.value);
      const cjk = cleanFont(fontCjkInput?.value);
      if (fontLatinInput) fontLatinInput.value = latin;
      if (fontCjkInput) fontCjkInput.value = cjk;
      setFontPopOpen(false);
      if (!latin && !cjk) {
        if (prefs.fontFamily === 'custom' || prefs.customLatinFont || prefs.customCjkFont) {
          void saveSettings({ fontFamily: 'sourceHan', customLatinFont: '', customCjkFont: '' });
        }
        return;
      }
      if (prefs.fontFamily !== 'custom' || prefs.customLatinFont !== latin || prefs.customCjkFont !== cjk) {
        void saveSettings({ fontFamily: 'custom', customLatinFont: latin, customCjkFont: cjk });
      }
    }
    if (fontTriggerBtn) fontTriggerBtn.addEventListener('click', () => setFontPopOpen(fontPop?.hidden));
    if (fontApplyBtn) fontApplyBtn.addEventListener('click', commitCustomFonts);
    for (const chip of document.querySelectorAll('[data-font-family-preset]')) {
      chip.addEventListener('click', () => {
        const preset = chip.dataset.fontFamilyPreset;
        setFontPopOpen(false);
        if (prefs.fontFamily !== preset) void saveSettings({ fontFamily: preset });
      });
    }
    for (const input of [fontLatinInput, fontCjkInput]) {
      if (!input) continue;
      input.addEventListener('keydown', event => {
        if (event.key === 'Enter') { event.preventDefault(); commitCustomFonts(); }
        else if (event.key === 'Escape') { event.preventDefault(); setFontPopOpen(false); }
      });
    }
    document.addEventListener('pointerdown', event => {
      if (fontPop && !fontPop.hidden && !event.target?.closest?.('[data-setting-card="fontFamily"]')) setFontPopOpen(false);
      if (activeBgKey && bgPop && !bgPop.hidden && !event.target?.closest?.('[data-setting-card="panelBgColor"]')) setBgPopOpen('');
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (activeBgKey && bgPop && !bgPop.hidden && cropModal?.hidden !== false) {
        event.preventDefault?.();
        event.stopPropagation?.();
        setBgPopOpen('', true);
      }
    });
    for (const chip of document.querySelectorAll('[data-custom-font-preset]')) {
      chip.addEventListener('click', () => {
        const preset = chip.dataset.customFontPreset;
        const isCjk = chip.dataset.customFontRole === 'cjk';
        if (isCjk && fontCjkInput) fontCjkInput.value = preset;
        if (!isCjk && fontLatinInput) fontLatinInput.value = preset;
        const latin = cleanFont(fontLatinInput?.value ?? prefs.customLatinFont);
        const cjk = cleanFont(fontCjkInput?.value ?? prefs.customCjkFont);
        if (prefs.fontFamily !== 'custom' || prefs.customLatinFont !== latin || prefs.customCjkFont !== cjk) {
          void saveSettings({ fontFamily: 'custom', customLatinFont: latin, customCjkFont: cjk });
        }
      });
    }
    function renderQuota(groups, now, staleAt, paused = false) {
      const root = document.getElementById('quota-root');
      const quotaGroups = presentation.quotaView(groups, prefs, labels, now);
      const useBar = presentation.appearance(prefs).quotaIndicator === 'bar';
      const staleNote = presentation.quotaStaleNote(staleAt, prefs, paused === true);
      const sig = JSON.stringify([prefs.language, useBar, quotaGroups, staleNote, paused === true]);
      if (sig === quotaSig) return;
      if (quotaGroups.length === 0 && !paused) {
        root.replaceChildren();
        quotaSig = sig;
        return;
      }
      let html = staleNote
        ? (paused
            ? '<small data-quota-retry="1" style="cursor:pointer" title="Click to retry">' + presentation.escapeHtml(staleNote) + '</small>'
            : '<small>' + presentation.escapeHtml(staleNote) + '</small>')
        : '';
      for (const g of quotaGroups) {
        html += '<div class="quota-group">';
        html += '<div class="quota-group-title">' + presentation.escapeHtml(g.title) + '</div>';
        for (const b of g.buckets) {
          html += '<div class="quota-bucket">';
          html += '  <div class="quota-line1" data-quota-tooltip="' + presentation.escapeHtml(JSON.stringify(b.tooltip)) + '">';
          const indicator = useBar
            ? '<span class="quota-meter"><span style="width:' + b.barWidth + '%;background:' + b.color + '"></span></span>'
            : presentation.makeRingSvg(b.remainingFraction, 18);
          html += '    <span class="quota-label">' + presentation.escapeHtml(b.label) + '</span>';
          html += '    <span class="quota-right"><span class="notranslate" translate="no">' + b.pctLeft + '%</span>' + indicator + '</span>';
          html += '    <span class="quota-mid notranslate" translate="no">' + presentation.escapeHtml(b.resetShort) + '</span>';
          html += '  </div>';
          html += '</div>';
        }
        html += '</div>';
      }
      root.innerHTML = html;
      const syncQuotaMidWidth = () => {
        if (!root.isConnected) return;
        root.style.removeProperty('--quota-mid-w');
        let maxMidW = 0;
        for (const el of root.querySelectorAll('.quota-mid')) {
          if (!el.textContent) continue;
          const w = el.getBoundingClientRect ? el.getBoundingClientRect().width : 0;
          if (w > maxMidW) maxMidW = w;
        }
        if (maxMidW > 0) root.style.setProperty('--quota-mid-w', Math.max(46, Math.ceil(maxMidW)) + 'px');
      };
      syncQuotaMidWidth();
      const retryEl = root.querySelector('[data-quota-retry]');
      if (retryEl) {
        retryEl.addEventListener('click', () => {
          void postApi('/api/quota/refresh', {}, AbortSignal.timeout(4000)).catch(() => {});
        });
      }
      presentation.applyQuotaTooltips(root, labels);
      quotaSig = sig;
    }

    let pollOnReopen = false;
    async function refresh() {
      if (panelLocked || !isSidebarVisible()) return;
      const convId = syncConversation();
      if (refreshing) return;
      refreshing = true;
      const requestedSettingsEpoch = settingsEpoch;
      const requestedConversationEpoch = conversationEpoch;
      const isCurrent = () => {
        if (pollOnReopen || !isSidebarVisible()) return false;
        syncConversation();
        return requestedConversationEpoch === conversationEpoch;
      };
      // The usage history keeps its own, slower pace and never holds up this poll.
      void refreshUsage();
      void refreshQuotaHistory();
      try {
        const projectId = window.sidecar?.projectId ?? new URLSearchParams(location.search).get('projectId');
        const res = await postApi('/api/context', { conversationId: convId, projectId }, AbortSignal.timeout(6000), isCurrent);
        if (!res) return;
        const d = await res.json();
        if (!isCurrent() || panelLocked) return;
        if (!d || d.error) throw new Error('Context unavailable');
        if (d.uiVersion && d.uiVersion !== ${PANEL_VERSION}) {
          window.location.reload();
          return;
        }
        refreshFailures = 0;
        lastData = d;
        const footerCode = ['missing', 'unreachable'].includes(lastData?.deckCdp) ? 'F1'
          : ({ unverified: 'F2', 'inject-failed': 'F4', 'no-anchor': 'F3' }[d.deckCdp] || '');
        const code = ['S3', 'S4'].includes(d.health?.code) ? d.health.code : footerCode;
        sampleCount = code === sampleCode ? sampleCount + 1 : 1;
        sampleCode = code;
        // F3/F4 and S4 already have thresholds in the backend.
        healthCode = code === healthCode || sampleCount >= 2 || !['S3', 'F1', 'F2'].includes(code) ? code : '';
        const nextPrefs = { ...prefs, ...d.prefs };
        if (!savingSettings && requestedSettingsEpoch === settingsEpoch && JSON.stringify(nextPrefs) !== prefsSig) {
          applySettings(nextPrefs);
        } else {
          // The settings tab still needs the model catalog and health updates.
          renderModelList();
          if (sidebarView === 'stats') replayStats();
          renderHealthNotice();
          renderSshBridgeStatus();
        }
        if (!savingSettings && requestedSettingsEpoch === settingsEpoch) void versionPanel.checkAutomatically();
      } catch {
        if (!panelLocked && isCurrent()) {
          refreshFailures++;
          sampleCount = 0;
          renderHealthNotice();
        }
      } finally {
        refreshing = false;
        if (pollOnReopen) {
          pollOnReopen = false;
          void refresh();
        }
      }
    }

    function renderData(d) {
      const now = Date.now();
      const generation = d.requestTimingAvailable === false ? null : d.generation;
      // Time can change what is shown even when the response is identical.
      const alert = presentation.alertView(d, prefs, labels, now, !!d.turnSpeed?.hasActiveStep);
      const alertEl = document.getElementById('sidebar-alert');
      if (alertEl) {
        const showAlert = prefs.showAlertSidebar !== false && alert.visible;
        alertEl.hidden = !showAlert;
        alertEl.dataset.alertMode = showAlert ? alert.mode : 'none';
        if (showAlert) {
          document.getElementById('sidebar-alert-heading').textContent = alert.heading || alert.label || '';
          document.getElementById('sidebar-alert-detail').textContent = alert.detail || '';
          document.getElementById('sidebar-alert-diag').textContent = alert.diagnostic || '';
        }
      }
      const elapsed = prefs.showTurnMetrics && d.turnMetrics
        ? presentation.turnMetricsText(d.turnMetrics, labels, now).elapsed : '';
      const sig = JSON.stringify([prefsSig, d.contextTokens, d.maxContextTokens, d.cachedIn, d.uncachedIn,
        d.turn0Tokens, d.totalOutputTokens, d.totalThinkingTokens, d.contextEstimate, generation, d.avgTps, d.tpsStdDev,
        d.compactionCount, d.conversationUsage, d.turnMetrics, d.subagentAlerts, alert.contextTone, alert.contextTip, elapsed]);
      if (sig !== statsSig) {
        presentation.renderContextTooltips(panel, d, labels);
        presentation.renderAlerts(document.body, d, prefs, labels, now);
        presentation.renderGeneration(panel, generation, labels, prefs, { avgTps: d.avgTps, tpsStdDev: d.tpsStdDev, measuredRequests: d.measuredSpeedRequests });
        presentation.renderTurnMetrics(panel, d.turnMetrics, labels, prefs, now);
        presentation.renderConversationUsage(panel, d.conversationUsage, labels, prefs);
        const ctx = presentation.contextBreakdown(d);
        panel.toggleAttribute('data-context-estimated', ctx.estimated);

        document.getElementById('used-pct').textContent = ctx.usedPct;
        document.getElementById('used-fraction').textContent = presentation.compactionPrefix(d.compactionCount, labels, prefs) + ctx.usedFrac;

        document.getElementById('seg-read').style.width = ctx.segReadW;
        document.getElementById('seg-out').style.width = ctx.segOutW;
        document.getElementById('seg-think').style.width = ctx.segThinkW;
        document.getElementById('seg-turn0').style.width = ctx.segTurn0W;
        document.getElementById('seg-estimate').style.width = ctx.segEstimateW;

        document.getElementById('val-turn0-k').textContent = ctx.turn0K;
        document.getElementById('val-read-k').textContent = ctx.readK;
        document.getElementById('val-think-k').textContent = ctx.thinkK;
        document.getElementById('val-out-k').textContent = ctx.outK;
        document.getElementById('val-turn0-pct').textContent = ctx.turn0Pct;
        document.getElementById('val-read-pct').textContent = ctx.readPct;
        document.getElementById('val-think-pct').textContent = ctx.thinkPct;
        document.getElementById('val-out-pct').textContent = ctx.outPct;
        statsSig = sig;
      }
      if (prefs.showSessionSidebar !== false) renderCache(d, now);
      if (prefs.showQuotaSidebar !== false) renderQuota(d.quotaGroups, now, d.quotaStaleAt, d.quotaPaused === true);
      else {
        const root = document.getElementById('quota-root');
        if (root && root.childElementCount) { root.replaceChildren(); quotaSig = ''; }
      }
    }

    function renderCache(d, now) {
      const cache = presentation.cacheView(d, prefs, now);
      const title = presentation.cacheTooltip(d, labels, now, prefs);
      const sig = JSON.stringify([cache.indicator, cache.iconSvg, cache.valColor, cache.valDeco,
        cache.valOp, cache.text, cache.countdown, title,
        cache.indicator === 'bar' ? [cache.progressPct, cache.progressColor] : null]);
      if (sig === cacheSig) return;
      const dotCachedEl = document.getElementById('dot-cached');
      const valCacheHitEl = document.getElementById('val-cache-hit');
      const valCacheHitKEl = document.getElementById('val-cache-hit-k');
      const cacheMeterEl = document.getElementById('cache-meter');
      const cacheMeterFillEl = document.getElementById('cache-meter-fill');
      dotCachedEl.innerHTML = cache.iconSvg;
      if (cacheMeterEl && cacheMeterFillEl) {
        cacheMeterEl.hidden = cache.indicator !== 'bar';
        if (!cacheMeterEl.hidden) {
          cacheMeterFillEl.style.width = cache.progressPct;
          cacheMeterFillEl.style.backgroundColor = cache.progressColor;
        }
      }
      valCacheHitEl.style.color = cache.valColor;
      valCacheHitEl.style.textDecoration = cache.valDeco;
      valCacheHitEl.style.opacity = cache.valOp;
      valCacheHitEl.textContent = cache.text;
      if (valCacheHitKEl) {
        valCacheHitKEl.style.color = cache.valColor || 'var(--muted-foreground, #8e8e93)';
        valCacheHitKEl.textContent = cache.countdown;
      }
      document.getElementById('row-cached').title = title;
      cacheSig = sig;
    }

    // Shown on both tabs; text follows the open tab's language.
    function renderSshBridgeStatus() {
      const statusEl = document.getElementById('setting-ssh-bridge-status');
      const restartBtn = document.getElementById('setting-ssh-bridge-restart');
      const targetsInput = document.querySelector('.settings input[name="sshBridgeTargets"]');
      if (!statusEl && !restartBtn) return;
      const info = lastData?.sshBridge || null;
      const isRemote = info?.isRemoteHost === true;
      if (targetsInput) targetsInput.disabled = isRemote;
      if (restartBtn) {
        restartBtn.disabled = restartingSshBridge || isRemote || prefs.sshBridgeEnabled !== true;
        restartBtn.textContent = restartingSshBridge
          ? (settingsLabels.sshBridgeRestarting || 'Restarting...')
          : (settingsLabels.sshBridgeRestart || 'Restart bridge');
      }
      if (!statusEl) return;
      if (isRemote) {
        statusEl.textContent = settingsLabels.sshBridgeStatusRemote || 'Remote host session';
        return;
      }
      const state = info?.state || (prefs.sshBridgeEnabled === true ? 'idle' : 'disabled');
      const targets = Array.isArray(info?.targets) ? info.targets : [];
      if (state === 'disabled') statusEl.textContent = settingsLabels.sshBridgeStatusDisabled || 'Disabled';
      else if (state === 'waiting-cdp') statusEl.textContent = settingsLabels.sshBridgeStatusWaitingCdp || 'Waiting for CDP';
      else if (state === 'running') {
        const summary = targets.filter(t => t.status === 'running').map(t => t.target + ':' + t.port).join(', ');
        statusEl.textContent = summary ? (settingsLabels.sshBridgeStatusRunning || 'Bridging') + ' (' + summary + ')' : (settingsLabels.sshBridgeStatusRunning || 'Bridging');
      } else if (state === 'reconnecting') {
        const err = targets.find(t => t.error)?.error || '';
        statusEl.textContent = err ? (settingsLabels.sshBridgeStatusReconnecting || 'Reconnecting') + ': ' + err : (settingsLabels.sshBridgeStatusReconnecting || 'Reconnecting');
      } else {
        statusEl.textContent = settingsLabels.sshBridgeStatusIdle || 'Idle';
      }
    }
    const sshBridgeRestartBtn = document.getElementById('setting-ssh-bridge-restart');
    if (sshBridgeRestartBtn) {
      sshBridgeRestartBtn.addEventListener('click', async () => {
        if (restartingSshBridge) return;
        restartingSshBridge = true;
        renderSshBridgeStatus();
        try {
          const res = await postApi('/api/ssh-bridge/restart');
          const result = await res.json();
          if (lastData && result && 'sshBridge' in result) lastData.sshBridge = result.sshBridge;
        } catch {}
        finally {
          restartingSshBridge = false;
          renderSshBridgeStatus();
        }
      });
    }
    const sshBridgeTargetsInput = document.querySelector('.settings input[name="sshBridgeTargets"]');
    if (sshBridgeTargetsInput) {
      sshBridgeTargetsInput.addEventListener('change', () => {
        void saveSettings({ sshBridgeTargets: sshBridgeTargetsInput.value });
      });
    }
    let fixingShortcut = false;
    let shortcutFixMessageKey = '';
    const cdpFixBtn = document.getElementById('cdp-fix-btn');
    if (cdpFixBtn) {
      cdpFixBtn.addEventListener('click', async () => {
        if (fixingShortcut) return;
        fixingShortcut = true;
        shortcutFixMessageKey = '';
        renderHealthNotice();
        try {
          const res = await postApi('/api/fix-cdp-shortcut');
          const result = await res.json();
          if (lastData?.deckCdpInfo && result?.shortcutState) {
            lastData.deckCdpInfo.shortcutState = result.shortcutState;
            lastData.deckCdpInfo.canFixShortcut = result.shortcutState === 'missing';
          }
          shortcutFixMessageKey = result?.ok ? 'cdpFixShortcutDone'
            : result?.reason === 'partial' ? 'cdpFixShortcutPartial'
            : result?.reason === 'not_found' ? 'cdpFixShortcutNotFound'
            : result?.reason === 'permission' ? 'cdpFixShortcutAdmin'
            : 'cdpFixShortcutError';
        } catch {
          shortcutFixMessageKey = 'cdpFixShortcutError';
        } finally {
          fixingShortcut = false;
          renderHealthNotice();
        }
      });
    }
    function renderHealthNotice() {
      const notice = document.getElementById('cdp-notice');
      const stale = refreshFailures >= 5;
      const stats = document.getElementById('sidebar-stats');
      if (stats.dataset.stale !== String(stale)) stats.dataset.stale = String(stale);
      const code = stale ? 'S2' : healthCode;
      const suppressed = code === 'F1' && prefs.dismissCdpNotice === true;
      notice.hidden = !code || suppressed || panelLocked;
      if (notice.hidden) return;
      const dict = sidebarView === 'stats' ? labels : settingsLabels;
      notice.lang = sidebarView === 'stats' ? document.body.dataset.language : prefs.settingsLanguage;
      const dismissBtn = document.getElementById('cdp-notice-dismiss');
      if (dismissBtn) {
        dismissBtn.hidden = code !== 'F1';
        const dismissLabel = dict.versionClose || 'Dismiss notice';
        dismissBtn.setAttribute('aria-label', dismissLabel);
        dismissBtn.title = dismissLabel;
      }
      const badge = document.getElementById('health-code');
      const badgeText = dict.healthCode + ' ' + code;
      if (badge.textContent !== badgeText) badge.textContent = badgeText;
      if (${Boolean(ide)} && code === 'F1') {
        notice.querySelector('details').hidden = true;
        document.getElementById('cdp-notice-actions').hidden = true;
        document.getElementById('cdp-notice-title').textContent = dict.healthFooterTitle;
        document.getElementById('cdp-notice-body').textContent = notice.lang.startsWith('zh')
          ? '请完全退出 Antigravity IDE，再从启用了本机调试端口的快捷方式启动。侧栏仍可使用。'
          : 'Quit Antigravity IDE and reopen it with the local debugging shortcut. This sidebar still works.';
        return;
      }
      notice.querySelector('details').hidden = code !== 'F1';
      if (code !== 'F1') {
        document.getElementById('cdp-notice-actions').hidden = true;
        const title = code.startsWith('S') ? dict.healthStatsTitle : dict.healthFooterTitle;
        const body = dict['health' + code];
        for (const [id, text] of [['cdp-notice-title', title], ['cdp-notice-body', body]]) {
          const node = document.getElementById(id);
          if (node.textContent === text) continue;
          // Keep hyphenated names such as Lumidarin/agy-capsule on one line.
          node.replaceChildren(...text.split(/((?:Lumidarin\\/)?agy-capsule)/).map((part, i) => {
            if (i % 2 === 0) return part;
            const span = document.createElement('span');
            span.className = 'nowrap';
            span.textContent = part;
            return span;
          }));
        }
        return;
      }
      const info = lastData?.deckCdpInfo || {};
      const hadBefore = info.hadBefore === true || lastData?.deckCdp === 'unreachable';
      const titleEl = document.getElementById('cdp-notice-title');
      const bodyEl = document.getElementById('cdp-notice-body');
      const howEl = document.getElementById('cdp-notice-how');
      if (titleEl) titleEl.dataset.cdpI18n = hadBefore ? 'cdpRestartTitle' : 'cdpTitle';
      if (bodyEl) {
        bodyEl.dataset.cdpI18n = !hadBefore ? 'cdpBody'
          : info.shortcutState === 'ok' ? 'cdpRestartBodyShortcutOk'
          : info.shortcutState === 'missing' ? 'cdpRestartBodyShortcutMissing'
          : 'cdpRestartBodyGeneric';
      }
      if (howEl) howEl.dataset.cdpI18n = hadBefore ? 'cdpRestartHow' : 'cdpHow';
      const actionsEl = document.getElementById('cdp-notice-actions');
      const statusEl = document.getElementById('cdp-fix-status');
      const showBtn = info.canFixShortcut === true;
      if (actionsEl) actionsEl.hidden = !showBtn && !shortcutFixMessageKey;
      if (cdpFixBtn) {
        cdpFixBtn.hidden = !showBtn;
        cdpFixBtn.disabled = fixingShortcut;
        cdpFixBtn.dataset.cdpI18n = fixingShortcut ? 'cdpFixShortcutBusy' : 'cdpFixShortcutBtn';
      }
      if (statusEl) statusEl.textContent = shortcutFixMessageKey ? (dict?.[shortcutFixMessageKey] || '') : '';
      for (const node of notice.querySelectorAll('[data-cdp-i18n]')) {
        const value = dict?.[node.dataset.cdpI18n];
        if (value && node.textContent !== value) node.textContent = value;
      }
    }
    const cdpNoticeDismiss = document.getElementById('cdp-notice-dismiss');
    if (cdpNoticeDismiss) {
      cdpNoticeDismiss.addEventListener('click', () => {
        void saveSettings({ dismissCdpNotice: true });
        document.querySelector('.sidebar-tabs [aria-selected="true"]')?.focus();
      });
    }

    function updateControlState() {
      for (const control of document.querySelectorAll('.settings select, .settings input, .settings button:not(.setting-help-dot):not([data-fx-preview])')) {
        const optionCard = control.closest('.setting-option-card');
        const thresholdCard = control.closest('.setting-threshold-card');
        const detailPop = control.closest('.pv-detail-pop');
        const parentDisabled = (control.name === 'speedAnimation' && prefs.showSpeed === false)
          || (control.name === 'showAvgTps' && prefs.showRequestMetrics === false)
          || (control.name === 'launchModelsStyle' && prefs.launchShowModels === false)
          || (prefs.modelEffortPicker !== true && control.name !== 'modelEffortPicker' && fxSection.contains(control))
          || (!!optionCard && !control.closest('.setting-head > .setting-check, .setting-pair-item') && optionCard.dataset.checked === 'false')
          || (!!thresholdCard && !control.closest('.setting-head > .setting-check, .setting-pair-item') && thresholdCard.dataset.checked === 'false')
          || (!!detailPop && detailPop.dataset.open === 'false');
        control.disabled = parentDisabled;
      }
    }
    let sidebarPollTimer = null;
    function updateSidebarPolling() {
      if (!isSidebarVisible()) {
        if (sidebarPollTimer !== null) clearInterval(sidebarPollTimer);
        sidebarPollTimer = null;
        pollOnReopen = false;
        return;
      }
      if (sidebarPollTimer !== null) return;
      sidebarPollTimer = setInterval(refresh, 1000);
      // Do not overlap an in-flight request from before the pane was closed.
      if (refreshing) pollOnReopen = true;
      else void refresh();
    }
    window.addEventListener('resize', updateSidebarPolling);
    document.addEventListener('visibilitychange', updateSidebarPolling);
    if (typeof MutationObserver === 'function' && document.documentElement) {
      new MutationObserver(() => { presentation.apply(document.body, prefs); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
    }
    if (typeof matchMedia === 'function') {
      matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { presentation.apply(document.body, prefs); });
    }
    updateSidebarPolling();
  </script>
</body>
</html>`;
}
