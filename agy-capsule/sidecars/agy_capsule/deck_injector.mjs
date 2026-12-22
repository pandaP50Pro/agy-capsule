// Deck injector: mounts a compact metrics strip into the Antigravity composer
// footer (next to the model selector) via the local DevTools (CDP) endpoint.
import { isConversationId } from './desktop_pet.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import { loopbackFetch } from './loopback_fetch.mjs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
import { readPickerState, resolveInheritedLabel, resolveModelPanelLeft, syncModelPicker } from './model_picker.mjs';
import { AGENT_ENTRY_CSS, readAgentState, renderAgentEntry } from './agent_entry.mjs';
import { createMotionThemes, motionThemes } from './motion_themes.mjs';
import { EFFORT_BAR_CSS, effortEffects, mountEffortBar, mountOrchestratorSwitch } from './effort_bar.mjs';
import { BUBBLE_COLOR_CSS, BUBBLE_COLOR_PRESETS, createBubbleColorRuntime } from './bubble_colors.mjs';
import { TIMELINE_CSS, createTimelineRuntime } from './conversation_timeline.mjs';
import { LAUNCH_PANEL_CSS, createLaunchPanelRuntime } from './launch_panel.mjs';
import { BG_WALLPAPER_CSS, createBgWallpaperRuntime } from './bg_wallpaper.mjs';
import { INPUT_PET_CSS, PET_SPRITE_SVG, createInputPetRuntime } from './input_pet.mjs';
import { createUpstreamEffort } from './effort_upstream.mjs';
import { readCloudTrajectory } from './cloud_telemetry.mjs';
import { classifyQuotaFailure, createQuotaScheduler } from './quota_scheduler.mjs';
import { resetHeader } from './gemini_resets.mjs';
import { createPresentation, getPresentationScript } from './ui.mjs';
import { createUsagePresentation } from './usage_ui.mjs';
import { createQuotaHistoryPresentation, QUOTA_HISTORY_CSS } from './quota_history_ui.mjs';

export function usageChartOptions(prefs, quotaHistoryEnabled, requested) {
  const activity = prefs?.showUsageActivity === true;
  const quota = quotaHistoryEnabled === true;
  return {
    activity, quota,
    selected: quota && (!activity || requested === 'quota') ? 'quota' : 'activity',
    canSwitch: activity && quota,
  };
}

export function usageChartPicker(labels, selected, language, escapeHtml) {
  const next = selected === 'quota' ? 'activity' : 'quota';
  const prompt = ({ en: 'Switch to {name}', 'zh-CN': '切换到{name}', 'zh-TW': '切換到{name}' })[language] || 'Switch to {name}';
  const label = prompt.replace('{name}', () => labels[next]);
  return '<button type="button" class="dk-usage-view" data-usage-chart="' + next + '" aria-label="' + escapeHtml(label) + '">'
    + '<span class="usage-title" aria-hidden="true">' + escapeHtml(labels[selected]) + '</span>'
    + '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 5h10.75m-2.75-2.75L13.25 5 10.5 7.75M13.5 11H2.75m2.75-2.75L2.75 11l2.75 2.75"/></svg>'
    + '</button>';
}

const { escapeHtml, appearance, cacheView, contextBreakdown, quotaView, quotaStaleNote, makeRingSvg } = createPresentation();

const INTERVAL_MS = 1000;
const INSTANCE_TS = Date.now();
const PORT_FILE =
  process.platform === 'darwin'
    ? join(homedir(), 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort')
    : process.platform === 'win32'
      ? join(process.env.APPDATA || join(homedir(), 'AppData', 'Roaming'), 'Antigravity', 'DevToolsActivePort')
      : join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'Antigravity', 'DevToolsActivePort');

// Side panels reuse the native footer. Select all visible owning main views
// (including split panes), never the side-panel composers; geometry only tells
// us whether a candidate is on screen.
function findMainFooters(allowHidden = false) {
  const items = [];
  const nonMain = '[data-side-panel-composer], [data-testid="side-question-tab-content"], [data-testid="subagent-tab-composer"], [data-testid="voice-dock-composer"]';
  for (const el of document.querySelectorAll('.agy-composer-footer > div:first-child')) {
    if (el.closest(nonMain)) continue;
    const view = el.closest('[data-testid="conversation-view"]');
    // New-conversation surfaces have the host's input and media scope, but
    // no conversation-view until the conversation starts.
    if (!view && !el.closest('[data-testid="agent-input-box"]')?.closest('[data-media-drop-scope]')) continue;
    if (!allowHidden) {
      // Mount during the host's first fade-in frame, but skip parked transparent panes.
      if (!el.checkVisibility({ opacityProperty: !el.closest('.animate-fade-in'), visibilityProperty: true })) continue;
      const r = el.getBoundingClientRect();
      if (Math.min(r.bottom, innerHeight) <= Math.max(r.top, 0) ||
          Math.min(r.right, innerWidth) <= Math.max(r.left, 0)) continue;
    }
    const pane = view?.closest('[data-pane-id]') || el.closest('[data-pane-id]') || null;
    items.push({ footer: el, view: view || null, pane, hasView: Boolean(view), focused: !(pane && pane.hasAttribute('data-pane-unfocused')) });
  }
  if (!items.length) return [];
  const hasExplicitFocus = items.some(item => item.pane && !item.pane.hasAttribute('data-pane-unfocused'));
  let primaryIdx = hasExplicitFocus
    ? items.findIndex(item => item.pane && !item.pane.hasAttribute('data-pane-unfocused'))
    : items.findIndex(item => item.hasView);
  if (primaryIdx < 0) primaryIdx = 0;
  return items.map((item, idx) => ({ ...item, primary: idx === primaryIdx }));
}

function findFooterLeft(targetFooter = null) {
  const entries = findMainFooters();
  if (targetFooter) return entries.some(item => item.footer === targetFooter) ? targetFooter : null;
  return (entries.find(item => item.primary) || entries[0])?.footer ?? null;
}

function conversationIdOf(el) {
  const id = el?.getAttribute('data-cascade-id');
  return /^[0-9a-f-]{36}$/i.test(id || '') ? id : '';
}

// A split view can have a different checkout in every pane. Read only the
// provider for the visible composer's own conversation.
function readConversationState(footer, conversationId) {
  const key = Object.keys(footer).find(key => key.startsWith('__reactFiber$'));
  for (let fiber = key && footer[key], depth = 0; fiber && depth < 100; fiber = fiber.return, depth++) {
    const contexts = [fiber.memoizedProps?.value];
    for (let dep = fiber.dependencies?.firstContext; dep; dep = dep.next) contexts.push(dep.memoizedValue);
    for (const value of contexts) {
      const state = value?.getAgentStates?.()?.get?.(conversationId)?.provider?.getState?.();
      if (state?.conversationId === conversationId) return state;
    }
  }
  return null;
}

export function readCompactionEstimate(footer, conversationId, state = readConversationState(footer, conversationId)) {
  const usage = state?.contextWindowUsage;
  if (usage?.estimatedAfterCompaction !== true) return null;
  const { estimatedTokensUsed: tokens, maxContextTokens: limit, generatorMetadataIndex } = usage;
  if (Number.isSafeInteger(tokens) && tokens > 0 && Number.isSafeInteger(limit) && limit > 0
    && Number.isSafeInteger(generatorMetadataIndex) && generatorMetadataIndex >= 0) {
    return { tokens, limit, generatorMetadataIndex };
  }
  return null;
}

function conversationFolder(state) {
  const slice = state?.trajectorySlice;
  if (!slice || slice.conversationId !== state.conversationId) return null;
  const { workspaces, workspaceUris } = slice.metadata || {};
  if (workspaces?.length > 1 || workspaceUris?.length > 1) return null;
  // The Git root and the branch recorded at conversation creation can both
  // differ from the checkout the agent is actually working in.
  const uri = workspaces?.[0]?.workspaceFolderAbsoluteUri || workspaceUris?.[0];
  return typeof uri === 'string' && uri.startsWith('file:') ? uri : null;
}

// The child transcript and the child composer share a wrapper. The composer
// wrapper survives even when the host omits the input or native model button.
function findSubagentAnchors(mainEntries, includeSideChat = false) {
  const anchors = new Map();
  const visible = el => {
    if (!el?.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
    const r = el.getBoundingClientRect();
    return Math.min(r.right, innerWidth) > Math.max(r.left, 0) && Math.min(r.bottom, innerHeight) > Math.max(r.top, 0);
  };
  const add = (el, id) => { if (id && visible(el)) anchors.set(el, id); };
  const mainList = Array.isArray(mainEntries)
    ? mainEntries
    : (mainEntries ? [{ footer: mainEntries, view: mainEntries.closest('[data-testid="conversation-view"]') }] : []);
  const mainViews = new Set(mainList.map(item => item.view).filter(Boolean));
  const mainIds = new Set(mainList.map(item => conversationIdOf(item.view)).filter(Boolean));
  // Side chat tabs host a full (non-subagent) conversation with the same
  // transcript + composer sibling layout as subagent tabs.
  const transcripts = '[data-testid="subagent-tab-conversation"][data-cascade-id]'
    + (includeSideChat ? ', [data-testid="side-question-tab-conversation"][data-cascade-id]' : '');
  for (const transcript of document.querySelectorAll(transcripts)) {
    const composer = transcript.nextElementSibling;
    const id = conversationIdOf(transcript);
    const sideChat = transcript.matches('[data-testid="side-question-tab-conversation"]');
    if (id && !(sideChat && mainIds.has(id)) && composer?.matches('[data-testid="subagent-tab-composer"], [data-testid="side-question-tab-composer"]') && visible(transcript)) {
      // The wrapper can have zero height before we add the strip.
      if (composer.checkVisibility({ opacityProperty: true, visibilityProperty: true })) anchors.set(composer, id);
    }
  }
  for (const el of document.querySelectorAll('[data-testid="conversation-view"][data-cascade-id]')) {
    if (!mainViews.has(el)) add(el, conversationIdOf(el));
  }
  return anchors;
}

function pageMount(d, childAnchor = null, mainOptions = null) {
  if (window.__deckOwnerTs && d.instanceTs && d.instanceTs < window.__deckOwnerTs) {
    return 'superseded';
  }
  if (d.instanceTs) {
    window.__deckOwnerTs = d.instanceTs;
  }
  const footerLeft = childAnchor || mainOptions?.footer || findFooterLeft();
  if (!footerLeft) {
    if (!childAnchor && !mainOptions) window.__agyCapsuleCleanup?.();
    return 'no-footer';
  }
  const isMain = !childAnchor;
  const isPrimary = isMain && (mainOptions ? mainOptions.primary !== false : true);
  const childSidebar = childAnchor?.matches('[data-testid="subagent-tab-composer"], [data-testid="side-question-tab-composer"]');
  // Side chat: sit inside the native footer next to the model button, like the main composer.
  const sideAnchor = !!childAnchor?.matches('[data-testid="side-question-tab-composer"]');
  const sideFooter = sideAnchor ? childAnchor.querySelector('.agy-composer-footer > div:first-child') : null;
  const presentation = globalThis.__agyCapsulePresentation;

  const clearFooterLayout = (node) => {
    node._turboTarget?.removeAttribute('data-deck-turbo-collapsed');
    const footer = childAnchor ? null : node._observedFooterLeft || node.closest('.agy-composer-footer > div:first-child');
    if (!footer) return;
    const classes = ['dk-fl-squeezed', 'dk-model-squeezed', 'dk-model-squeezed-hard', 'dk-squeeze-box', 'dk-squeeze-item'];
    for (const element of [footer, ...footer.querySelectorAll(classes.map(c => '.' + c).join(','))]) element.classList.remove(...classes);
  };
  const release = (node) => {
    if (!node) return;
    document.removeEventListener('click', node._onOutsideClick, true);
    document.removeEventListener('keydown', node._onEscape);
    if (node._onResize) window.removeEventListener('resize', node._onResize);
    node._modelPicker?.dispose();
    node._modelObserver?.disconnect();
    node._resizeObserver?.disconnect();
    if (node._layoutRaf) cancelAnimationFrame(node._layoutRaf);
    node._layoutRaf = 0;
    if (node._usageState?.tipTimer) { clearTimeout(node._usageState.tipTimer); node._usageState.tipTimer = null; }
    clearFooterLayout(node);
  };
  // A late legacy injector may recreate its light-DOM strip after migration.
  // Remove it on every pass, not only when initializing the shadow host.
  const legacy = document.getElementById('deck-metrics-strip');
  if (legacy && isMain) { release(legacy); legacy.remove(); }
  let host = childAnchor
    ? childAnchor.querySelector(sideAnchor ? '[data-agy-capsule-subagent]' : ':scope > [data-agy-capsule-subagent]')
    : (mainOptions ? footerLeft.querySelector(':scope > [data-agy-capsule-main]') : (footerLeft.querySelector(':scope > [data-agy-capsule-main]') || document.getElementById('agy-capsule-host')));
  let root = host?.shadowRoot?.getElementById('deck-metrics-strip');
  if (!root) {
    if (isMain && !mainOptions) window.__agyCapsuleCleanup?.();
    host?.remove();
    host = document.createElement('div');
    if (childAnchor) {
      host.setAttribute('data-agy-capsule-subagent', '');
      host.style.cssText = 'display:block;align-self:center;width:100%;max-width:100%;box-sizing:border-box;flex:none;position:sticky;bottom:0;z-index:2';
    } else {
      host.setAttribute('data-agy-capsule-main', '');
      host.style.display = 'contents';
    }
    const shadow = host.attachShadow({ mode: 'open' });
    root = document.createElement('div');
    root.id = 'deck-metrics-strip';
    shadow.appendChild(root);
  }
  if (isMain) {
    if (!host.hasAttribute('data-agy-capsule-main')) host.setAttribute('data-agy-capsule-main', '');
    if (isPrimary) {
      for (const other of document.querySelectorAll('#agy-capsule-host')) {
        if (other !== host) other.removeAttribute('id');
      }
      if (host.id !== 'agy-capsule-host') host.id = 'agy-capsule-host';
    } else if (host.id === 'agy-capsule-host') {
      host.removeAttribute('id');
    }
  }
  // The capsule localizes this shadow tree itself, independently of the host.
  if (host.getAttribute('translate') !== 'no') host.setAttribute('translate', 'no');

  // Upgrade or initialize DOM structure in-place
  if (root.getAttribute('data-deck-ver') !== '157') {
    release(root);
    root._pinnedGroup = null;
    root.removeAttribute('data-pinned');
    root.setAttribute('data-deck-ver', '157');
    root._speedActivity = null;
    root._motionPrev = null;
    root.style.cssText = [
      'display: inline-flex',
      'align-items: center',
      'flex-shrink: 0',
      'gap: 0px',
      'margin-left: 6px',
      'margin-right: 6px',
      'font-size: 12.5px',
      // Match Noto Sans SC / Source Han Sans by default, with local-only cross-platform fallbacks.
      'font-family: var(--agy-font-family, "Noto Sans SC", "Source Han Sans CN", "思源黑体 CN", "Source Han Sans SC", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", Arial, sans-serif)',
      'font-weight: 400',
      'font-variation-settings: normal',
      'font-variant-ligatures: normal',
      'line-height: normal',
      'color: var(--secondary-foreground, var(--foreground, #3f3f46))',
      'user-select: none',
      'position: relative',
      '-webkit-font-smoothing: antialiased',
    ].join(';');

    root.innerHTML = `
      <style>
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"],
        .dk-model-options,
        .dk-model-sub,
        .dk-model-tiers,
        .dk-model-tip {
          font-family: "Google Sans Flex", "Google Sans", "Noto Sans SC", "Source Han Sans CN", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          font-size: 12px; font-weight: 350; line-height: 16px;
          font-variation-settings: "ROND" 0, "slnt" 0, "wdth" 92;
          -webkit-font-smoothing: auto;
        }
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"] {
          display: inline-flex; align-items: center; gap: 4px;
          max-width: 18em; padding: 3px 4px 3px 6px; margin-right: 6px; border-radius: 6px;
          cursor: pointer; white-space: nowrap;
          color: var(--secondary-foreground, var(--foreground, inherit));
        }
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"] .dk-mp-text {
          min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"] .dk-mp-name { color: inherit; }
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"] .dk-mp-effort { color: inherit; opacity: 0.7; font-weight: 350; }
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"] .dk-mp-orch-ico { width: 13px; height: 13px; flex-shrink: 0; display: block; opacity: 0.68; }
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"] .dk-mp-down { width: 14px; height: 14px; flex-shrink: 0; display: block; }
        #deck-metrics-strip .dk-vscode-row > [data-el="grpCtx"] { margin-right: auto; }
        #deck-metrics-strip:has(> .dk-vscode-row) button.dk-pill[data-el="modelPicker"] {
          min-width: 0; flex: 0 1 auto; margin-right: 0; overflow: hidden;
        }
        #deck-metrics-strip button[data-compact-effort] .dk-mp-effort { display: none; }
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"][data-compact-effort] {
          padding-inline: 2px; gap: 2px;
        }
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"]:hover,
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"]:focus-visible,
        #deck-metrics-strip button.dk-pill[data-el="modelPicker"][aria-expanded="true"] {
          background: var(--secondary, rgba(128, 128, 128, 0.12));
          color: var(--secondary-foreground, var(--foreground, #0a0a0c));
          outline: none;
        }
        :host {
          --dk-pop-shadow: 0 1px 0 color-mix(in srgb, var(--foreground, #fff) 8%, transparent) inset, 0 16px 36px -10px rgba(0, 0, 0, 0.28), 0 3px 10px -2px rgba(0, 0, 0, 0.16);
          --dk-pop-anim: dk-pop-in 0.16s cubic-bezier(0.16, 1, 0.3, 1);
        }
        :host([data-panel-shadow="none"]) { --dk-pop-shadow: none; }
        :host([data-panel-shadow="subtle"]) { --dk-pop-shadow: 0 4px 12px rgba(0, 0, 0, 0.10), 0 1px 3px rgba(0, 0, 0, 0.06); }
        :host([data-panel-animation="slow"]) { --dk-pop-anim: dk-pop-in 0.30s cubic-bezier(0.16, 1, 0.3, 1); }
        :host([data-panel-animation="none"]) { --dk-pop-anim: none; }
        #deck-metrics-strip[data-panel-contrast="dark"] :is(.dk-pop, .dk-model-options, .dk-model-sub, .dk-model-tiers, .dk-model-tip, .ces-set, .usage-calendar, .usage-tooltip),
        #deck-metrics-strip[data-menu-contrast="dark"] .dk-ae-list {
          --background: #141414;
          --card: #222225;
          --popover: #141414;
          --foreground: #ebebeb;
          --secondary-foreground: #e4e4e7;
          --muted-foreground: #a1a1aa;
          --border: rgba(255, 255, 255, 0.14);
          --secondary: rgba(255, 255, 255, 0.10);
        }
        #deck-metrics-strip[data-panel-contrast="light"] :is(.dk-pop, .dk-model-options, .dk-model-sub, .dk-model-tiers, .dk-model-tip, .ces-set, .usage-calendar, .usage-tooltip),
        #deck-metrics-strip[data-menu-contrast="light"] .dk-ae-list {
          --background: #ffffff;
          --card: #f4f4f5;
          --popover: #ffffff;
          --foreground: #18181b;
          --secondary-foreground: #27272a;
          --muted-foreground: #71717a;
          --border: rgba(20, 24, 32, 0.12);
          --secondary: rgba(20, 24, 32, 0.07);
        }
        #deck-metrics-strip[data-panel-contrast="dark"] .dk-pop,
        #deck-metrics-strip[data-panel-contrast="light"] .dk-pop {
          color: var(--muted-foreground);
        }
        @keyframes dk-pop-in {
          from { opacity: 0; transform: translate3d(0, 6px, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .dk-model-options,
        .dk-model-sub,
        .dk-model-tiers,
        .dk-model-tip {
          position: fixed; inset: auto; margin: 0; padding: 4px;
          border-radius: 12px;
          border: 1px solid color-mix(in srgb, var(--foreground, #fff) 11%, transparent);
          background: var(--agy-panel-bg, var(--card, rgb(19, 19, 23)));
          backdrop-filter: var(--agy-panel-blur, none);
          -webkit-backdrop-filter: var(--agy-panel-blur, none);
          box-shadow: var(--dk-pop-shadow);
          color: var(--foreground, CanvasText);
        }
        .dk-model-options:popover-open,
        .dk-model-sub:popover-open,
        .dk-model-tiers:popover-open {
          will-change: transform, opacity;
          animation: var(--dk-pop-anim);
        }
        .dk-model-options {
          min-width: 148px; width: max-content; max-width: min(320px, calc(100vw - 12px));
          overflow-y: auto; overflow-x: hidden; scrollbar-width: none;
        }
        .dk-model-options::-webkit-scrollbar { display: none; }
        .dk-model-options:has(> .agy-effort) { min-width: min(212px, calc(100vw - 12px)); }
        .dk-model-options > :is(.agy-effort, .dk-orch-slot) { contain: inline-size; }
        .dk-model-options > .agy-effort { margin: 5px 0 1px; }
        ${EFFORT_BAR_CSS}
        ${AGENT_ENTRY_CSS}
        .dk-model-list { display: flex; flex-direction: column; gap: 1px; }
        .dk-model-row,
        .dk-model-sub-item {
          width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 6px;
          padding: 4px 8px; min-height: 24px; border: 0; border-radius: 7px;
          background: transparent; color: var(--secondary-foreground, var(--foreground, CanvasText));
          font: inherit; text-align: left; cursor: pointer; outline: none;
          transition: background 0.1s ease, color 0.1s ease;
        }
        .dk-model-row.dk-model-disabled {
          opacity: 0.5; cursor: not-allowed;
        }
        .dk-model-sub-item { font-size: 13px; line-height: 18.57px; }
        .dk-model-row:not(.dk-model-disabled):hover:not(:disabled),
        .dk-model-row:not(.dk-model-disabled):focus-visible:not(:disabled),
        .dk-model-row[data-sub-open="true"],
        .dk-model-sub-item[data-sub-open="true"],
        .dk-model-sub-item:hover:not(:disabled),
        .dk-model-sub-item:focus-visible:not(:disabled) {
          background: var(--secondary, rgba(128, 128, 128, 0.14));
          color: var(--foreground, CanvasText);
        }
        .dk-model-row[aria-pressed="true"],
        .dk-model-sub-item[aria-pressed="true"] {
          color: var(--foreground, CanvasText);
        }
        .dk-model-options[data-effort-mode="true"] .dk-model-row[aria-pressed="true"] {
          background: var(--secondary, rgba(128, 128, 145, 0.14));
        }
        .dk-model-row:disabled,
        .dk-model-sub-item:disabled { opacity: 0.55; cursor: progress; }
        .dk-model-main { display: inline-flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }
        .dk-mp-dot { width: 5.5px; height: 5.5px; border-radius: 50%; flex-shrink: 0; opacity: 0.72; transition: opacity 0.12s ease, transform 0.12s ease; }
        .dk-model-row:hover .dk-mp-dot,
        .dk-model-row[aria-pressed="true"] .dk-mp-dot { opacity: 1; transform: scale(1.18); }
        .dk-model-main .dk-mp-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .dk-model-main .dk-mp-effort { flex-shrink: 0; color: inherit; opacity: 0.7; font-weight: 350; }
        .dk-mp-tier { display: inline-grid; white-space: nowrap; }
        .dk-mp-tier > span { grid-area: 1 / 1; }
        .dk-mp-tier > [data-size-tier] { visibility: hidden; }
        .dk-mp-tier > [data-size-tier]::before { content: attr(data-size-tier); }
        .dk-model-options[data-effort-mode="true"] [data-size-tier] { font-weight: 600; }
        .dk-model-main .dk-mp-orchestrator { flex-shrink: 0; }
        .dk-model-main .dk-mp-planner { flex-shrink: 1; min-width: 0; }
        .dk-mp-badge {
          display: inline-flex; align-items: center; gap: 4px;
          flex-shrink: 0; padding: 0 6px; border-radius: 999px;
          background: var(--secondary, rgba(128, 128, 128, 0.16));
          color: inherit; opacity: 0.7; font-size: 12px; font-weight: 350; line-height: 16px;
        }
        .dk-mp-info { display: inline-flex; align-items: center; flex-shrink: 0; color: inherit; opacity: 0.75; }
        .dk-mp-badge .dk-mp-info { opacity: 1; }
        .dk-mp-info:hover { opacity: 1; }
        .dk-mp-info-svg { width: 12px; height: 12px; display: block; }
        .dk-mp-end { display: inline-flex; align-items: center; flex-shrink: 0; color: var(--muted-foreground, #8e8e93); }
        .dk-model-row > .dk-mp-end { width: 14px; }
        .dk-model-row[aria-pressed="true"] .dk-mp-end,
        .dk-model-sub-item[aria-pressed="true"] .dk-mp-end { color: var(--foreground, CanvasText); }
        .dk-mp-check { width: 14px; height: 14px; display: block; }
        .dk-mp-chev { width: 14px; height: 14px; display: block; opacity: 0.7; }
        .dk-model-sub, .dk-model-tiers {
          min-width: min(160px, calc(100vw - 12px)); flex-direction: column; gap: 1px;
          max-width: calc(100vw - 12px);
        }
        .dk-model-sub:has([data-planner]) { min-width: min(205px, calc(100vw - 12px)); }
        .dk-model-sub:popover-open, .dk-model-tiers:popover-open { display: flex; }
        .dk-model-tip {
          max-width: 220px; padding: 6px 10px; border-radius: 10px;
          color: var(--secondary-foreground, var(--foreground, CanvasText));
          pointer-events: none; white-space: normal; overflow-wrap: break-word;
        }
        .dk-model-options [role="status"] { padding: 6px 8px 2px; color: #e06c75; font-size: 12px; }
        .dk-model-options [role="status"]:empty { display: none; }
        #deck-metrics-strip, #deck-metrics-strip * { box-sizing: border-box; }
        #deck-metrics-strip .dk-grp {
          display: inline-flex;
          align-items: center;
          /* Popovers are centered over their own capsule by JS and clamped to
             the visible container bounds. */
          position: relative;
        }
        #deck-metrics-strip .dk-pill {
          font: inherit;
          line-height: 16px;
          color: inherit;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 5px;
          border-radius: 6px;
          cursor: default;
          position: relative;
          background: transparent;
          border: none;
          white-space: nowrap;
          transition: background 0.12s ease, color 0.12s ease;
        }
        #deck-metrics-strip .dk-grp:hover .dk-pill,
        #deck-metrics-strip .dk-grp[data-pinned="true"] .dk-pill {
          background: var(--secondary, rgba(128, 128, 128, 0.12));
          color: var(--foreground, #0a0a0c);
        }
        #deck-metrics-strip .dk-grp:hover .dk-val,
        #deck-metrics-strip .dk-grp:hover .dk-svg,
        #deck-metrics-strip .dk-grp[data-pinned="true"] .dk-val,
        #deck-metrics-strip .dk-grp[data-pinned="true"] .dk-svg {
          color: var(--foreground, #0a0a0c);
        }
        #deck-metrics-strip .dk-pill-quota[data-stale] { opacity: .7; }
        #deck-metrics-strip .dk-pill-quota {
          gap: 10px;
        }
        #deck-metrics-strip .dk-q-pair[hidden] { display: none; }
        #deck-metrics-strip .dk-grp[hidden] { display: none; }
        #deck-metrics-strip .dk-git-name { max-width: 11em; overflow: hidden; text-overflow: ellipsis; }
        #deck-metrics-strip[data-git-fit="short"] .dk-git-name { max-width: 6em; }
        #deck-metrics-strip[data-git-fit="icon"] .dk-git-name,
        #deck-metrics-strip[data-git-fit="hidden"] [data-el="grpGit"] { display: none; }
        #deck-metrics-strip .dk-git-pop {
          width: max-content; min-width: min(210px, var(--dk-pop-max-width, 100vw));
          max-width: min(340px, var(--dk-pop-max-width, 100vw)); max-height: 60vh; overflow-y: auto;
          white-space: normal; text-align: left;
        }
        .dk-git-label { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 12px; }
        .dk-git-kind { padding: 1px 6px; background: var(--secondary, #8882); border-radius: 5px; font-size: 11px; }
        .dk-git-copy {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          width: 100%; padding: 3px 0; border: 0; background: none; cursor: pointer;
          color: var(--foreground, inherit); font: inherit; text-align: left; overflow-wrap: anywhere;
        }
        .dk-git-copy + .dk-git-label { border-top: 1px solid var(--border, #8883); padding-top: 6px; margin-top: 4px; }
        .dk-git-copy svg { opacity: .5; flex: none; }
        .dk-git-copy:is(:hover, :focus-visible) svg { opacity: 1; }
        .dk-git-copy span { user-select: text; }
        #deck-metrics-strip[data-child-turn-only] .dk-ctx-pop :is(.dk-cache-bar, .dk-summary-row, .dk-track, .dk-list, [data-generation-block]) { display: none; }
        #deck-metrics-strip [data-el="childModel"] { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        #deck-metrics-strip [data-el="childModel"][hidden] { display: none; }
        #deck-metrics-strip [data-el="grpError"] .dk-pill,
        #deck-metrics-strip [data-el="grpError"] .dk-val,
        #deck-metrics-strip [data-el="grpError"] .dk-svg { color: #e06c75; }
        #deck-metrics-strip [data-el="grpError"][data-alert-mode="queue"] .dk-pill,
        #deck-metrics-strip [data-el="grpError"][data-alert-mode="queue"] .dk-val,
        #deck-metrics-strip [data-el="grpError"][data-alert-mode="queue"] .dk-svg { color: light-dark(#d97706, #d4940a); }
        #deck-metrics-strip [data-el="grpError"] [data-alert-icon] { display: none; }
        #deck-metrics-strip [data-el="grpError"][data-alert-mode="error"] [data-alert-icon="error"],
        #deck-metrics-strip [data-el="grpError"][data-alert-mode="queue"] [data-alert-icon="queue"] { display: inline-block; }
        #deck-metrics-strip .dk-error-pop { width: 240px; max-height: min(60vh, 420px); overflow-y: auto; }
        #deck-metrics-strip .dk-error-heading { font-weight: 600; margin-bottom: 8px; color: var(--foreground, #ddd); }
        #deck-metrics-strip .dk-error-diagnostic { margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--border, #444); white-space: pre-wrap; }
        #deck-metrics-strip .dk-error-diagnostic:empty { display: none; }
        #deck-metrics-strip.dk-hide-error-label [data-el="grpError"] .dk-val,
        #deck-metrics-strip.dk-hide-update-label [data-el="grpUpdate"] .dk-val,
        #deck-metrics-strip.dk-hide-ctx [data-el="grpCtx"] { display: none; }
        #deck-metrics-strip [data-el="grpUpdate"] .dk-pill,
        #deck-metrics-strip [data-el="grpUpdate"] .dk-val,
        #deck-metrics-strip [data-el="grpUpdate"] .dk-svg { color: light-dark(#2563eb, #60a5fa); }
        #deck-metrics-strip [data-el="grpUpdate"]:is([data-update-state="error"], [data-update-state="check-error"]) .dk-pill,
        #deck-metrics-strip [data-el="grpUpdate"]:is([data-update-state="error"], [data-update-state="check-error"]) .dk-val,
        #deck-metrics-strip [data-el="grpUpdate"]:is([data-update-state="error"], [data-update-state="check-error"]) .dk-svg { color: #e06c75; }
        #deck-metrics-strip [data-el="grpUpdate"]:is([data-update-state="updated"], [data-update-state="current"]) .dk-pill,
        #deck-metrics-strip [data-el="grpUpdate"]:is([data-update-state="updated"], [data-update-state="current"]) .dk-val,
        #deck-metrics-strip [data-el="grpUpdate"]:is([data-update-state="updated"], [data-update-state="current"]) .dk-svg { color: light-dark(#15803d, #4ade80); }
        #deck-metrics-strip .dk-update-pop { width: 320px; }
        #deck-metrics-strip .dk-upd-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        #deck-metrics-strip .dk-upd-head-main { display: flex; align-items: baseline; flex-wrap: wrap; gap: 5px; min-width: 0; font-size: 12.5px; line-height: 1.35; }
        #deck-metrics-strip .dk-upd-title { font-weight: 600; color: var(--foreground, #ddd); font-variant-numeric: tabular-nums; }
        #deck-metrics-strip .dk-upd-release-wrap { font-size: 12px; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .dk-upd-release-wrap[hidden] { display: none; }
        #deck-metrics-strip .dk-upd-dismiss { all: unset; display: inline-grid; place-items: center; width: 22px; height: 22px; flex: none; border-radius: 6px; color: var(--muted-foreground, #8e8e93); cursor: pointer; }
        #deck-metrics-strip .dk-upd-dismiss:hover:not(:disabled) { color: var(--foreground, #ddd); background: var(--secondary, rgba(128,128,128,.14)); }
        #deck-metrics-strip .dk-upd-dismiss:disabled { opacity: .45; cursor: default; }
        #deck-metrics-strip .dk-upd-dismiss svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
        #deck-metrics-strip .dk-upd-progress { display: none; height: 2px; overflow: hidden; margin-top: 8px; border-radius: 99px; background: color-mix(in srgb, var(--foreground, #ddd) 12%, transparent); }
        #deck-metrics-strip .dk-upd-fork-notice { margin-top: 7px; padding: 6px 8px; border-radius: 7px; border: 1px solid color-mix(in srgb, #d4940a 42%, var(--border, #555)); background: color-mix(in srgb, #d4940a 12%, var(--card, #222225)); color: var(--foreground, #ddd); font-size: 11px; line-height: 1.45; }
        #deck-metrics-strip .dk-upd-fork-notice[hidden] { display: none; }
        #deck-metrics-strip .dk-upd-progress::before { content: ""; display: block; width: 35%; height: 100%; border-radius: inherit; background: var(--muted-foreground, #8e8e93); animation: dk-upd-progress 1.1s linear infinite alternate; }
        #deck-metrics-strip [data-el="grpUpdate"]:is([data-update-state="checking"], [data-update-state="updating"]) .dk-upd-progress { display: block; }
        @keyframes dk-upd-progress { to { transform: translateX(185%); } }
        @media(prefers-reduced-motion: reduce) { #deck-metrics-strip .dk-upd-progress::before { animation: none; } }
        #deck-metrics-strip .dk-upd-summary { margin-top: 7px; }
        #deck-metrics-strip .dk-upd-summary[hidden] { display: none; }
        #deck-metrics-strip .dk-upd-list { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 6px; max-height: 196px; overflow-y: auto; scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--foreground, #888) 22%, transparent) transparent; }
        #deck-metrics-strip .dk-upd-list::-webkit-scrollbar { width: 4px; }
        #deck-metrics-strip .dk-upd-list::-webkit-scrollbar-track { background: transparent; }
        #deck-metrics-strip .dk-upd-list::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--foreground, #888) 22%, transparent); border-radius: 99px; }
        #deck-metrics-strip .dk-upd-item { display: flex; flex-direction: column; gap: 2px; font-size: 12px; line-height: 1.45; overflow-wrap: anywhere; }
        #deck-metrics-strip .dk-upd-item-title { font-weight: 550; color: var(--foreground, #eee); }
        #deck-metrics-strip .dk-upd-item-detail { color: var(--muted-foreground, #8e8e93); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        #deck-metrics-strip .dk-upd-status { margin-top: 8px; font-size: 12px; line-height: 1.45; color: var(--muted-foreground, #a2a2a9); overflow-wrap: anywhere; }
        #deck-metrics-strip .dk-upd-status:empty { display: none; }
        #deck-metrics-strip .dk-upd-primary { border: 1px solid transparent; border-radius: 5px; padding: 0 10px; height: 22px; font: inherit; font-size: 12px; font-weight: 500; line-height: 1; color: var(--background, #141414); background: var(--foreground, #ebebeb); cursor: pointer; white-space: nowrap; flex: none; transition: opacity .12s ease, transform .08s ease; }
        #deck-metrics-strip .dk-upd-primary:hover:not(:disabled) { opacity: .86; }
        #deck-metrics-strip .dk-upd-primary:active:not(:disabled) { transform: scale(.97); }
        #deck-metrics-strip .dk-upd-primary:disabled { opacity: .55; cursor: default; }
        #deck-metrics-strip .dk-upd-primary[hidden] { display: none; }
        #deck-metrics-strip .dk-upd-link { border: 0; padding: 0; background: transparent; font: inherit; font-size: 12px; color: light-dark(#2563eb, #60a5fa); text-decoration: none; cursor: pointer; }
        #deck-metrics-strip .dk-upd-link:hover { text-decoration: underline; text-underline-offset: 2px; }
        #deck-metrics-strip .dk-upd-link[hidden] { display: none; }
        #deck-metrics-strip .dk-upd-diag-links { display: flex; flex-wrap: wrap; gap: 6px 12px; margin-top: 6px; }
        #deck-metrics-strip .dk-upd-diag-links:not(:has(:not([hidden]))) { display: none; }
        #deck-metrics-strip .dk-upd-copy-status { margin-top: 4px; font-size: 11px; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .dk-upd-copy-status:empty { display: none; }
        #deck-metrics-strip .dk-upd-diag-field { display: block; box-sizing: border-box; width: 100%; margin-top: 6px; padding: 6px; border-radius: 6px; border: 1px solid color-mix(in srgb, var(--foreground, #ddd) 16%, transparent); background: var(--secondary, rgba(128,128,128,.12)); color: inherit; font: 11px/1.4 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; resize: vertical; }
        #deck-metrics-strip .dk-upd-diag-field[hidden] { display: none; }
        #deck-metrics-strip .dk-upd-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 9px; }
        #deck-metrics-strip .dk-upd-foot-left { display: inline-flex; align-items: center; gap: 2px; min-width: 0; }
        #deck-metrics-strip .dk-upd-toggle,
        #deck-metrics-strip .dk-upd-check { display: inline-flex; align-items: center; gap: 4px; border: 0; padding: 0 7px; height: 26px; border-radius: 6px; background: transparent; color: var(--muted-foreground, #8e8e93); font: inherit; font-size: 12px; line-height: 1; cursor: pointer; white-space: nowrap; transition: background .12s ease, color .12s ease, opacity .12s ease, transform .08s ease; }
        #deck-metrics-strip .dk-upd-toggle:hover:not(:disabled),
        #deck-metrics-strip .dk-upd-check:hover:not(:disabled) { background: var(--secondary, rgba(128,128,128,.14)); color: var(--foreground, #ddd); }
        #deck-metrics-strip .dk-upd-toggle:active:not(:disabled),
        #deck-metrics-strip .dk-upd-check:active:not(:disabled) { transform: scale(.97); }
        #deck-metrics-strip .dk-upd-toggle:disabled,
        #deck-metrics-strip .dk-upd-check:disabled { opacity: .5; cursor: default; }
        #deck-metrics-strip .dk-upd-toggle[data-active="false"] { opacity: .65; }
        #deck-metrics-strip .dk-upd-toggle svg { width: 13px; height: 13px; flex: none; fill: none; stroke: currentColor; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; }
        #deck-metrics-strip .dk-upd-toggle[data-active="true"] .dk-upd-ico-off,
        #deck-metrics-strip .dk-upd-toggle[data-active="false"] .dk-upd-ico-on { display: none; }
        #deck-metrics-strip[data-context-tone="warning"] [data-k="pillCtx"] { color: #d4940a !important; }
        #deck-metrics-strip[data-context-tone="error"] [data-k="pillCtx"] { color: #e06c75 !important; }
        #deck-metrics-strip .dk-pill-cache { flex: none; display: inline-flex; align-items: center; gap: 5px; font-variant-numeric: tabular-nums; }
        #deck-metrics-strip .dk-pill-cache::before { content: '·'; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1; }
        #deck-metrics-strip .dk-pill-cache[hidden],
        #deck-metrics-strip.dk-hide-cache-hit .dk-pill-cache { display: none; }
        #deck-metrics-strip .dk-speed { padding-left: 2px; font-variant-numeric: tabular-nums; }
        #deck-metrics-strip > .dk-speed { flex: none; padding: 3px 5px; white-space: nowrap; }
        #deck-metrics-strip .dk-speed-dot { display: none; }
        #deck-metrics-strip .dk-speed[data-motion] { display: inline-flex; align-items: center; gap: 4px; transition: color .35s ease; }
        #deck-metrics-strip .dk-speed[data-motion] .dk-speed-dot { display: inline-block; width: 5px; height: 5px; flex-shrink: 0; border-radius: 50%; background: currentColor; }
        #deck-metrics-strip .dk-speed[data-tier="green"] { color: light-dark(#16a34a, #4ea84e); }
        #deck-metrics-strip .dk-speed[data-tier="yellow"] { color: light-dark(#d97706, #d4940a); }
        #deck-metrics-strip .dk-speed[data-tier="red"] { color: light-dark(#dc2626, #e06c75); }
        #deck-metrics-strip .dk-speed[data-motion="idle"] { color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .dk-pill:hover .dk-speed[data-motion="idle"],
        #deck-metrics-strip .dk-grp[data-pinned="true"] .dk-speed[data-motion="idle"] { color: var(--foreground, #ebebeb); }
        #deck-metrics-strip .dk-speed[data-motion="active"] .dk-speed-dot { animation: dk-speed-breathe 1.2s ease-in-out infinite; }
        #deck-metrics-strip .dk-speed[data-motion="recent"] .dk-speed-dot { opacity: .9; }
        #deck-metrics-strip .dk-speed[data-motion="idle"] .dk-speed-dot { opacity: .48; }
        /* Same motion language as the settings previews: colors ease over .18s. */
        #deck-metrics-strip [data-k="pillCtx"], #deck-metrics-strip [data-el="ctxIconSvg"],
        #deck-metrics-strip .dk-cache-pct, #deck-metrics-strip .dk-cache-k { transition: color .18s ease, opacity .18s ease; }
        @keyframes dk-speed-breathe { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .35; transform: scale(.78); } }
        @media (prefers-reduced-motion: reduce) {
          #deck-metrics-strip .dk-speed[data-motion="active"] .dk-speed-dot { animation: none; }
          #deck-metrics-strip .dk-speed[data-motion] { transition: none; }
          #deck-metrics-strip [data-k="pillCtx"], #deck-metrics-strip [data-el="ctxIconSvg"],
          #deck-metrics-strip .dk-cache-pct, #deck-metrics-strip .dk-cache-k, #deck-metrics-strip .dk-cache-meter > span, #deck-metrics-strip .dk-q-group, #deck-metrics-strip .dk-q-active { transition: none; }
        }
        #deck-metrics-strip .dk-speed[hidden],
        #deck-metrics-strip.dk-hide-speed .dk-speed { display: none; }
        #deck-metrics-strip .dk-generation { margin-top: 10px; padding-top: 9px; border-top: 1px solid var(--border, rgba(142,142,147,.24)); font-variant-numeric: tabular-nums; }
        #deck-metrics-strip .generation-grid { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--agy-row-gap, 5px) 10px; align-items: baseline; }
        #deck-metrics-strip .generation-row { display: inline-flex; align-items: baseline; gap: 4px; min-width: 0; font-size: 13.5px; font-weight: 400; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip [data-generation-row="speed"] { justify-self: end; }
        #deck-metrics-strip .generation-row > :first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        #deck-metrics-strip .generation-row > :last-child { flex-shrink: 0; white-space: nowrap; font-weight: 500; color: var(--foreground, #18181b); color: color-mix(in srgb, var(--foreground, #18181b) 88%, transparent); }
        #deck-metrics-strip [data-generation-row="timing"] > :last-child { font-weight: 400; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .generation-heading { margin-bottom: 8px; font-size: 13.5px; font-weight: 500; color: var(--foreground, #18181b); color: color-mix(in srgb, var(--foreground, #18181b) 88%, transparent); }
        #deck-metrics-strip .generation-row[hidden], #deck-metrics-strip [data-generation-group][hidden] { display: none; }
        #deck-metrics-strip.dk-hide-wk [data-el="pairWk"],
        #deck-metrics-strip.dk-hide-5h [data-el="pair5h"] {
          display: none;
        }
        #deck-metrics-strip.dk-hide-wk .dk-pill-quota,
        #deck-metrics-strip.dk-hide-5h .dk-pill-quota {
          gap: 0;
        }
        #deck-metrics-strip.dk-hide-qval [data-el="grpQuota"] .dk-val {
          display: none;
        }
        #deck-metrics-strip.dk-hide-qval [data-el="grpQuota"] .dk-q-pair {
          gap: 0;
        }
        #deck-metrics-strip.dk-hide-cval [data-el="grpCtx"] .dk-val {
          display: none;
        }
        #deck-metrics-strip.dk-hide-cval [data-el="grpCtx"] .dk-pill {
          gap: 0;
        }
        #deck-metrics-strip.dk-hide-quota [data-el="grpQuota"] {
          display: none;
        }
        #deck-metrics-strip.dk-hide-usage [data-el="grpUsage"] {
          display: none;
        }
        #deck-metrics-strip.dk-hide-all {
          display: none !important;
        }
        #deck-metrics-strip .dk-q-pair {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        #deck-metrics-strip .dk-svg {
          width: 13px;
          height: 13px;
          color: var(--muted-foreground, rgba(142, 142, 147, 0.85));
          flex-shrink: 0;
          transition: color 0.12s ease;
        }
        #deck-metrics-strip .dk-val {
          font-weight: 500;
          color: var(--muted-foreground, #71717a);
          font-variant-numeric: tabular-nums;
          transition: color 0.12s ease;
        }
        #deck-metrics-strip .dk-pop {
          display: none;
          position: absolute;
          bottom: calc(100% + 8px);
          left: 0;
          background: var(--agy-panel-bg, var(--card, rgb(19, 19, 23)));
          backdrop-filter: var(--agy-panel-blur, none);
          -webkit-backdrop-filter: var(--agy-panel-blur, none);
          border: 1px solid color-mix(in srgb, var(--foreground, #fff) 11%, transparent);
          border-radius: 10px;
          padding: var(--agy-pad-y, 10px) var(--agy-pad-x, 12px);
          max-width: var(--dk-pop-max-width, calc(100vw - 16px));
          overflow-wrap: anywhere;
          box-shadow: var(--dk-pop-shadow);
          z-index: 999999;
          color: var(--muted-foreground, #8e8e93);
          font-size: 13.5px;
          line-height: 1.35;
          pointer-events: none;
        }
        #deck-metrics-strip .dk-grp:hover .dk-pop,
        #deck-metrics-strip .dk-grp[data-pinned="true"] .dk-pop,
        #deck-metrics-strip .dk-grp .dk-pop[popover]:popover-open {
          will-change: transform, opacity;
          animation: var(--dk-pop-anim);
        }
        @media (prefers-reduced-motion: reduce) {
          :host { --dk-pop-anim: none; }
        }
        #deck-metrics-strip .dk-grp:hover .dk-pop {
          display: block;
        }
        #deck-metrics-strip .dk-grp[data-pinned="true"] .dk-pop { display: block; pointer-events: auto; }
        #deck-metrics-strip[data-pinned] .dk-grp:not([data-pinned="true"]):hover .dk-pop { display: none; }
        #deck-metrics-strip .dk-grp[data-dismissed="true"] .dk-pop { display: none; }
        #deck-metrics-strip .dk-pop[hidden] { display: none !important; }
        #deck-metrics-strip .dk-grp .dk-pop[popover] { position: fixed; inset: auto; margin: 0; }
        #deck-metrics-strip .dk-grp .dk-pop[popover]:not(:popover-open) { display: none; }
        /* Context Popover (matches plugin UI) */
        #deck-metrics-strip .dk-ctx-pop {
          width: 228px;
        }
        #deck-metrics-strip .dk-cache-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
          font-size: 13.5px;
          line-height: 1.35;
          padding-bottom: 5px;
          margin-bottom: 7.5px;
          border-bottom: 1px solid var(--border, rgba(142, 142, 147, 0.24));
        }
        #deck-metrics-strip .dk-cache-left {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-weight: 500;
          color: var(--foreground, #18181b);
          color: color-mix(in srgb, var(--foreground, #18181b) 88%, transparent);
          white-space: nowrap;
        }
        #deck-metrics-strip .dk-cache-left > .dk-dot {
          width: 10px;
          height: 10px;
          flex-shrink: 0;
        }
        #deck-metrics-strip[data-cache-indicator="ring"] .dk-cache-left > .dk-dot {
          width: 14px;
          height: 14px;
        }
        #deck-metrics-strip .dk-cache-left > .dk-dot:empty {
          display: none !important;
        }
        #deck-metrics-strip .dk-cache-meter {
          flex: 1;
          min-width: 32px;
          height: 4px;
          border-radius: 999px;
          background: rgba(142, 142, 147, 0.24);
          overflow: hidden;
        }
        #deck-metrics-strip .dk-cache-meter[hidden] {
          display: none;
        }
        #deck-metrics-strip .dk-cache-meter > span {
          display: block;
          height: 100%;
          width: 0%;
          border-radius: inherit;
          transition: width 0.35s linear, background-color 0.25s ease;
        }
        #deck-metrics-strip .dk-cache-pct {
          margin-left: 0;
          font-variant-numeric: tabular-nums;
          font-size: 13.5px;
          white-space: nowrap;
        }
        #deck-metrics-strip .dk-cache-k {
          text-align: right;
          color: var(--muted-foreground, #8e8e93);
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
          font-size: 13.5px;
          font-weight: 400;
        }
        #deck-metrics-strip .dk-cache-k:empty {
          display: none;
        }
        #deck-metrics-strip .dk-summary-row {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          gap: 6px;
          margin-bottom: 6.5px;
        }
        #deck-metrics-strip .dk-used-pct {
          font-size: 13.5px;
          font-weight: 400;
          color: var(--muted-foreground, #8e8e93);
        }
        #deck-metrics-strip .dk-used-pct > [data-k="usedPctText"] {
          font-weight: 500;
          color: var(--foreground, #18181b);
          color: color-mix(in srgb, var(--foreground, #18181b) 88%, transparent);
        }
        #deck-metrics-strip .dk-used-frac {
          font-size: 13.5px;
          font-weight: 400;
          color: var(--muted-foreground, #8e8e93);
          font-variant-numeric: tabular-nums;
        }
        #deck-metrics-strip .dk-track {
          position: relative;
          width: 100%;
          height: 4px;
          background: rgba(142, 142, 147, 0.24);
          border-radius: 999px;
          display: flex;
          gap: 1.5px;
          overflow: hidden;
          margin-bottom: 8.5px;
        }
        #deck-metrics-strip .dk-seg {
          height: 100%;
          border-radius: 999px;
          transition: width 0.25s ease;
        }
        #deck-metrics-strip .dk-list,
        #deck-metrics-strip .turn-bar-list {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          align-items: start;
          gap: 4px;
        }
        #deck-metrics-strip .turn-bar-list {
          grid-template-columns: minmax(calc((100% - 12px) / 4), max-content) minmax(0, 1fr) calc((100% - 12px) / 4) calc((100% - 12px) / 4);
        }
        #deck-metrics-strip .dk-item-row,
        #deck-metrics-strip .turn-bar-item {
          display: grid;
          grid-template-columns: auto minmax(0, 1fr);
          align-items: center;
          column-gap: 5px;
          row-gap: 2px;
          min-width: 0;
        }
        #deck-metrics-strip .dk-item-body {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        #deck-metrics-strip .dk-item-label,
        #deck-metrics-strip .turn-bar-label,
        #deck-metrics-strip .turn-bar-short {
          color: var(--muted-foreground, #8e8e93);
          font-size: 13.5px;
          line-height: 1.25;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        #deck-metrics-strip .turn-bar-item[data-turn-row="requests"] {
          container-type: inline-size;
        }
        #deck-metrics-strip .turn-bar-short {
          display: none;
        }
        @container (max-width: 39px) {
          #deck-metrics-strip .turn-bar-item[data-turn-row="requests"] .turn-bar-label {
            display: none;
          }
          #deck-metrics-strip .turn-bar-item[data-turn-row="requests"] .turn-bar-short {
            display: block;
          }
        }
        #deck-metrics-strip .dk-item-row > .dk-dot,
        #deck-metrics-strip .turn-bar-line {
          grid-row: 1 / span 2;
          align-self: stretch;
          width: 2.5px;
          margin: 2px 0;
          border-radius: 99px;
          flex-shrink: 0;
        }
        #deck-metrics-strip .turn-bar-line {
          background: rgba(142, 142, 147, 0.42);
          background: color-mix(in srgb, var(--muted-foreground, #8e8e93) 55%, transparent);
        }
        #deck-metrics-strip .dk-item-row > .dk-dot { grid-row: 1; }
        #deck-metrics-strip .dk-item-k,
        #deck-metrics-strip .dk-item-pct,
        #deck-metrics-strip .turn-bar-val {
          grid-column: 2;
          color: var(--muted-foreground, #8e8e93);
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
          font-size: 13.5px;
          font-weight: 400;
          line-height: 1.25;
        }
        /* Quota Popover (matches plugin UI) */
        #deck-metrics-strip .dk-quota-pop {
          width: max-content;
        }
        #deck-metrics-strip[data-quota-indicator="bar"] .dk-quota-pop {
          min-width: min(228px, var(--dk-pop-max-width, calc(100vw - 16px)));
        }
        /* One grid for the whole popover; groups, rows and the pct+indicator
           cell are subgrids, so every column lines up across all groups. */
        #deck-metrics-strip .dk-quota-pop > .dk-panel-content {
          display: grid;
          grid-template-columns: minmax(54px, max-content) max-content max-content minmax(0, max-content);
          column-gap: 8px;
          align-content: start;
        }
        #deck-metrics-strip[data-quota-indicator="bar"] .dk-quota-pop > .dk-panel-content {
          grid-template-columns: minmax(54px, max-content) max-content minmax(48px, 1fr) minmax(0, max-content);
        }
        #deck-metrics-strip[data-language^="zh"] .dk-quota-pop > .dk-panel-content {
          grid-template-columns: minmax(42px, max-content) max-content max-content minmax(0, max-content);
        }
        #deck-metrics-strip[data-language^="zh"][data-quota-indicator="bar"] .dk-quota-pop > .dk-panel-content {
          grid-template-columns: minmax(42px, max-content) max-content minmax(48px, 1fr) minmax(0, max-content);
        }
        #deck-metrics-strip .dk-reset-news {
          grid-column: 1 / -1;
          /* Let the quota rows alone size the popover. */
          contain: inline-size;
          min-width: 0;
          overflow-wrap: anywhere;
          text-align: left;
          white-space: normal;
          font-size: 12px;
          line-height: 1.5;
          padding-bottom: 6px;
          margin-bottom: 6px;
          border-bottom: 1px solid color-mix(in srgb, currentColor 25%, transparent);
        }
        #deck-metrics-strip .dk-reset-news a { color: var(--link, #508cde); text-decoration: none; cursor: pointer; }
        #deck-metrics-strip .dk-reset-news a:hover { text-decoration: underline; }
        #deck-metrics-strip .dk-reset-news .dk-reset-source { color: inherit; font-size: 11px; }
        #deck-metrics-strip .dk-q-group,
        #deck-metrics-strip .dk-q-row {
          grid-column: 1 / -1;
          display: grid;
          grid-template-columns: subgrid;
          align-items: center;
        }
        #deck-metrics-strip .dk-q-title {
          grid-column: 1 / -1;
          font-size: 13.5px;
          font-weight: 500;
          line-height: 1.25;
          color: var(--foreground, #18181b);
          color: color-mix(in srgb, var(--foreground, #18181b) 88%, transparent);
        }
        #deck-metrics-strip .dk-q-row {
          font-size: 13.5px;
          font-variant-numeric: tabular-nums;
        }
        #deck-metrics-strip .dk-q-label {
          color: var(--muted-foreground, #8e8e93);
        }
        #deck-metrics-strip .dk-q-mid {
          grid-column: 4;
          text-align: left;
          color: var(--muted-foreground, #8e8e93);
        }
        #deck-metrics-strip .dk-q-right {
          grid-column: 2 / 4;
          display: grid;
          grid-template-columns: subgrid;
          align-items: center;
          column-gap: 5px;
          color: var(--muted-foreground, #8e8e93);
          white-space: nowrap;
        }
        /* Optional presentation inspired by z21100644/agy-capsule PR #1.
           Both styles use the existing four-category telemetry, unchanged. */
        #deck-metrics-strip .dk-q-group { transition: opacity .2s ease; }
        #deck-metrics-strip[data-highlight-active-model="true"] .dk-q-group[data-active="false"] { opacity: .7; }
        #deck-metrics-strip .dk-q-pct { justify-self: end; }
        #deck-metrics-strip .dk-q-meter { min-width: 24px; height: 4px; border-radius: 99px; overflow: hidden; background: rgba(142,142,147,.24); }
        #deck-metrics-strip .dk-q-meter > span { display: block; height: 100%; border-radius: inherit; }
        #deck-metrics-strip .dk-q-active { display: inline-block; width: 0; height: 4px; flex-shrink: 0; border-radius: 50%; background: currentColor; margin-left: 0; vertical-align: middle; align-self: center; opacity: 0; transform: scale(.5); transition: opacity .2s ease, transform .2s ease, width .2s ease, margin-left .2s ease; }
        #deck-metrics-strip[data-highlight-active-model="true"] .dk-q-group[data-active="true"] .dk-q-active { width: 4px; margin-left: 4px; opacity: 1; transform: scale(1); }
        /* Shared spacing rules; indicator and marker are independent. */
        #deck-metrics-strip .dk-list { row-gap: var(--agy-row-gap); }
        #deck-metrics-strip .dk-cache-bar { padding-bottom: var(--agy-section-gap); margin-bottom: var(--agy-section-gap); }
        #deck-metrics-strip .dk-generation { margin-top: var(--agy-section-gap); padding-top: var(--agy-section-gap); }
        #deck-metrics-strip .generation-avg-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: var(--agy-row-gap); font-size: 13.5px; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .generation-avg-row[hidden] { display: none; }
        #deck-metrics-strip .generation-avg-row > span:last-child { color: color-mix(in srgb, var(--foreground, #18181b) 88%, transparent); font-weight: 500; font-variant-numeric: tabular-nums; }
        #deck-metrics-strip .conv-usage-block { margin-top: var(--agy-section-gap); padding-top: var(--agy-section-gap); border-top: 1px solid color-mix(in srgb, var(--border, rgba(142,142,147,.22)) 65%, transparent); font-size: 13.5px; }
        #deck-metrics-strip .conv-usage-block[hidden] { display: none; }
        #deck-metrics-strip .conv-usage-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
        #deck-metrics-strip .conv-usage-label { color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .conv-usage-total { font-weight: 500; font-variant-numeric: tabular-nums; }
        #deck-metrics-strip .conv-usage-bar { display: flex; gap: 1px; height: 4px; border-radius: 99px; overflow: hidden; background: rgba(142,142,147,.18); }
        #deck-metrics-strip .cu-seg { height: 100%; }
        #deck-metrics-strip .cu-read { background: #93c5fd; }
        #deck-metrics-strip .cu-uncached { background: #1d4ed8; }
        #deck-metrics-strip .cu-out { background: #e86a24; }
        /* Usage Capsule Popover */
        #deck-metrics-strip .dk-usage-pop { width: 320px; overflow: visible; font-size: 12.5px; }
        #deck-metrics-strip .dk-usage-pop[data-usage-cols="2"] { width: 620px; }
        #deck-metrics-strip .dk-usage-scroll { max-height: min(520px, calc(100vh - 96px)); overflow-y: auto; overflow-x: hidden; scrollbar-width: none; container-type: inline-size; container-name: usage-pop; }
        #deck-metrics-strip .dk-usage-scroll::-webkit-scrollbar { display: none; }
        #deck-metrics-strip .dk-usage-panels { display: grid; grid-template-columns: minmax(0, 1fr); align-items: stretch; gap: 14px; min-width: 0; }
        #deck-metrics-strip .dk-usage-pop[data-usage-cols="2"] .dk-usage-panels { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
        #deck-metrics-strip .dk-usage-pop[data-usage-cols="2"] .usage-block[data-usage-block="models"] { padding-left: 14px; border-left: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.24)) 70%, transparent); }
        @container usage-pop (width < 480px) {
          #deck-metrics-strip .dk-usage-pop[data-usage-cols="2"] .dk-usage-panels { grid-template-columns: minmax(0, 1fr); }
          #deck-metrics-strip .dk-usage-pop[data-usage-cols="2"] .usage-block[data-usage-block="models"] { padding-left: 0; border-left: 0; padding-top: 12px; border-top: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.24)) 70%, transparent); }
        }
        #deck-metrics-strip .usage-block[hidden] { display: none; }
        #deck-metrics-strip .usage-block { display: flex; flex-direction: column; gap: var(--agy-section-gap, 6px); min-width: 0; height: 100%; container-type: inline-size; container-name: usage; font-variant-numeric: tabular-nums; }
        #deck-metrics-strip .usage-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        #deck-metrics-strip .usage-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; color: var(--foreground, #ebebeb); color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
        ${QUOTA_HISTORY_CSS}
        #deck-metrics-strip .dk-usage-view { display: inline-flex; align-items: center; gap: 3px; min-width: 0; min-height: 26px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
        #deck-metrics-strip .dk-usage-view svg { width: 14px; height: 14px; flex: none; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .dk-usage-view:focus-visible { outline: 2px solid var(--agy-theme-accent, #3b82f6); outline-offset: 2px; }
        #deck-metrics-strip .dk-usage-view:hover svg { color: var(--foreground, #ebebeb); }
        #deck-metrics-strip .usage-seg { display: inline-flex; flex-shrink: 0; gap: 2px; padding: 2px; border-radius: 6px; background: color-mix(in srgb, var(--foreground, #ebebeb) 6%, transparent); border: 1px solid color-mix(in srgb, var(--foreground, #ebebeb) 12%, transparent); }
        #deck-metrics-strip .usage-seg button { padding: 1px 7px; border: 0; border-radius: 4px; background: transparent; color: var(--muted-foreground, #8e8e93); font: inherit; font-size: 11.5px; cursor: pointer; }
        #deck-metrics-strip .usage-seg button:hover, #deck-metrics-strip .usage-seg button[aria-pressed="true"] { color: var(--foreground, #ebebeb); }
        #deck-metrics-strip .usage-seg button[aria-pressed="true"] { background: color-mix(in srgb, var(--foreground, #ebebeb) 14%, var(--card, #222225)); }
        #deck-metrics-strip .usage-note, #deck-metrics-strip .usage-foot, #deck-metrics-strip .usage-total > span { font-size: 11.5px; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .usage-totals { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
        #deck-metrics-strip .usage-total { display: flex; flex-direction: column; min-width: 0; }
        #deck-metrics-strip .usage-total > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        #deck-metrics-strip .usage-total > b { overflow: hidden; text-overflow: ellipsis; font-weight: 500; white-space: nowrap; color: var(--foreground, #ebebeb); color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
        #deck-metrics-strip .usage-heat { --usage-cell: 9px; display: flex; justify-content: space-between; gap: 2px; width: 100%; max-width: 100%; margin: auto 0; padding: 14px 2px 2px 2px; overflow: hidden; }
        #deck-metrics-strip .usage-heat-col { position: relative; flex: none; display: flex; flex-direction: column; gap: 2px; }
        #deck-metrics-strip .usage-heat-month { position: absolute; left: 0; top: -14px; font-size: 10px; line-height: 12px; white-space: nowrap; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .usage-heat-col:nth-last-child(-n+2) .usage-heat-month { left: auto; right: 0; }
        #deck-metrics-strip .usage-cell { display: block; flex: none; width: var(--usage-cell, 9px); height: var(--usage-cell, 9px); border-radius: 2px; background: color-mix(in srgb, var(--foreground, #ebebeb) 9%, transparent); }
        #deck-metrics-strip .usage-heat[data-scale="week"] .usage-cell { height: calc(7 * var(--usage-cell) + 12px); }
        #deck-metrics-strip .usage-cell[data-level="1"] { background: color-mix(in srgb, #388bfd 30%, transparent); }
        #deck-metrics-strip .usage-cell[data-level="2"] { background: color-mix(in srgb, #388bfd 52%, transparent); }
        #deck-metrics-strip .usage-cell[data-level="3"] { background: color-mix(in srgb, #388bfd 76%, transparent); }
        #deck-metrics-strip .usage-cell[data-level="4"] { background: #388bfd; }
        #deck-metrics-strip .usage-cell[data-future] { visibility: hidden; }
        @container usage (width < 580px) { #deck-metrics-strip .usage-heat-col:nth-last-child(n+40) { display: none; } }
        @container usage (width < 440px) { #deck-metrics-strip .usage-heat-col:nth-last-child(n+27) { display: none; } }
        @container usage (width < 310px) { #deck-metrics-strip .usage-heat-col:nth-last-child(n+24) { display: none; } }
        @container usage (width < 260px) { #deck-metrics-strip .usage-heat-col:nth-last-child(n+20) { display: none; } }
        #deck-metrics-strip .usage-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; }
        #deck-metrics-strip .usage-foot > :first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        #deck-metrics-strip .usage-legend { display: inline-flex; flex-shrink: 0; align-items: center; gap: 3px; }
        #deck-metrics-strip .usage-nav { display: flex; align-items: center; gap: 4px; min-height: 20px; font-size: 11.5px; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .usage-nav button[data-usage-shift] { flex: none; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; font-size: 14px; line-height: 1; cursor: pointer; }
        #deck-metrics-strip .usage-nav button[data-usage-shift]:hover:enabled { color: var(--foreground, #ebebeb); background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); }
        #deck-metrics-strip .usage-nav button[data-usage-shift]:disabled { opacity: .35; cursor: default; }
        #deck-metrics-strip .usage-range { flex: 0 1 auto; min-width: 0; display: inline-flex; align-items: center; height: 20px; padding: 0 5px; font-size: 11.5px; line-height: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        #deck-metrics-strip button.usage-range { gap: 3px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
        #deck-metrics-strip button.usage-range:hover, #deck-metrics-strip button.usage-range[aria-expanded="true"] { color: var(--foreground, #ebebeb); background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); }
        #deck-metrics-strip .usage-range-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        #deck-metrics-strip .usage-range-caret { flex: none; font-size: 9px; opacity: .7; transition: transform .14s ease; }
        #deck-metrics-strip .usage-range[aria-expanded="true"] .usage-range-caret { transform: rotate(180deg); }
        #deck-metrics-strip .usage-nav-total { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; margin-left: auto; white-space: nowrap; color: var(--foreground, #ebebeb); color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
        #deck-metrics-strip .usage-bars { display: flex; gap: 3px; height: 72px; margin-bottom: 14px; border-bottom: 1px solid var(--border, rgba(142, 142, 147, 0.24)); }
        #deck-metrics-strip .usage-bar { position: relative; flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; }
        #deck-metrics-strip .usage-bar-stack { display: flex; flex-direction: column-reverse; width: 100%; max-width: 16px; min-height: 2px; border-radius: 2px 2px 0 0; overflow: hidden; }
        #deck-metrics-strip .usage-bar-x { position: absolute; top: 100%; left: 50%; transform: translateX(-50%); font-size: 9.5px; line-height: 14px; white-space: nowrap; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .usage-models { display: flex; flex-direction: column; gap: var(--agy-row-gap, 4px); }
        #deck-metrics-strip .usage-model { display: grid; grid-template-columns: 10px minmax(0, 1fr) auto auto; align-items: center; column-gap: 8px; }
        #deck-metrics-strip .usage-dot { width: 10px; height: 10px; border-radius: 3px; }
        #deck-metrics-strip .usage-model-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        #deck-metrics-strip .usage-model-share { min-width: 30px; text-align: right; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .usage-model-tokens { min-width: 40px; text-align: right; white-space: nowrap; font-weight: 500; color: var(--foreground, #ebebeb); color: color-mix(in srgb, var(--foreground, #ebebeb) 88%, transparent); }
        #deck-metrics-strip .usage-title[data-usage-tip] { cursor: help; }
        #deck-metrics-strip .usage-total[data-usage-tip], #deck-metrics-strip .usage-model[data-usage-tip], #deck-metrics-strip .usage-nav-total[data-usage-tip] { border-radius: 4px; transition: background .1s ease; }
        #deck-metrics-strip .usage-total[data-usage-tip]:hover, #deck-metrics-strip .usage-total[data-usage-tip][data-tip-active],
        #deck-metrics-strip .usage-model[data-usage-tip]:hover, #deck-metrics-strip .usage-model[data-usage-tip][data-tip-active],
        #deck-metrics-strip .usage-nav-total[data-usage-tip]:hover, #deck-metrics-strip .usage-nav-total[data-usage-tip][data-tip-active] { background: color-mix(in srgb, var(--foreground, #ebebeb) 6%, transparent); }
        #deck-metrics-strip .usage-cell[data-usage-tip]:hover, #deck-metrics-strip .usage-cell[data-usage-tip][data-tip-active] { position: relative; z-index: 1; box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--foreground, #ebebeb) 72%, transparent); }
        #deck-metrics-strip .usage-bar[data-usage-tip] { border-radius: 3px 3px 0 0; transition: background .1s ease; }
        #deck-metrics-strip .usage-bar[data-usage-tip]:hover, #deck-metrics-strip .usage-bar[data-usage-tip][data-tip-active] { background: color-mix(in srgb, var(--foreground, #ebebeb) 7%, transparent); }
        #deck-metrics-strip .usage-calendar { position: fixed; inset: auto; margin: 0; top: 0; left: 0; z-index: 1000002; box-sizing: border-box; width: 224px; max-width: calc(100vw - 16px); padding: 8px; border-radius: 8px; border: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.32)) 90%, transparent); background: var(--agy-panel-bg, color-mix(in srgb, var(--card, #222225) 97%, var(--background, #141414))); color: var(--foreground, #ebebeb); box-shadow: 0 8px 24px rgba(0, 0, 0, .38), 0 1px 3px rgba(0, 0, 0, .22); font-size: 11.5px; font-variant-numeric: tabular-nums; backdrop-filter: var(--agy-panel-blur, blur(8px)); -webkit-backdrop-filter: var(--agy-panel-blur, blur(8px)); }
        #deck-metrics-strip .usage-calendar[hidden], #deck-metrics-strip .usage-calendar[popover]:not(:popover-open) { display: none; }
        #deck-metrics-strip .usage-cal-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 6px; }
        #deck-metrics-strip .usage-cal-title { font-weight: 600; font-size: 12px; color: var(--foreground, #ebebeb); }
        #deck-metrics-strip .usage-cal-nav { flex: none; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 4px; background: transparent; color: var(--muted-foreground, #8e8e93); font: inherit; font-size: 14px; line-height: 1; cursor: pointer; }
        #deck-metrics-strip .usage-cal-nav:hover:enabled { color: var(--foreground, #ebebeb); background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); }
        #deck-metrics-strip .usage-cal-nav:disabled { opacity: .3; cursor: default; }
        #deck-metrics-strip .usage-cal-weekdays { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; margin-bottom: 3px; text-align: center; font-size: 10px; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .usage-cal-days { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
        #deck-metrics-strip .usage-cal-months { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
        #deck-metrics-strip .usage-cal-cell { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 26px; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--foreground, #ebebeb); font: inherit; font-size: 11px; line-height: 1; cursor: pointer; }
        #deck-metrics-strip .usage-cal-month { height: 30px; font-size: 11.5px; }
        #deck-metrics-strip .usage-cal-cell:hover:enabled { background: color-mix(in srgb, var(--foreground, #ebebeb) 10%, transparent); }
        #deck-metrics-strip .usage-cal-cell[data-outside] { color: var(--muted-foreground, #8e8e93); opacity: .55; }
        #deck-metrics-strip .usage-cal-cell[data-in-range] { background: color-mix(in srgb, #388bfd 16%, transparent); }
        #deck-metrics-strip .usage-cal-cell[data-today] { box-shadow: inset 0 0 0 1px color-mix(in srgb, #388bfd 65%, transparent); }
        #deck-metrics-strip .usage-cal-cell[data-selected] { background: #388bfd; color: #fff; font-weight: 600; opacity: 1; }
        #deck-metrics-strip .usage-cal-cell:disabled { opacity: .28; cursor: default; }
        #deck-metrics-strip .usage-cal-dot { width: 4px; height: 4px; border-radius: 50%; background: #388bfd; margin-top: 2px; flex: none; }
        #deck-metrics-strip .usage-cal-cell[data-selected] .usage-cal-dot { background: #fff; }
        #deck-metrics-strip .usage-cal-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 6px; padding-top: 6px; border-top: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.24)) 70%, transparent); font-size: 10.5px; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .usage-cal-legend { display: inline-flex; align-items: center; gap: 4px; }
        #deck-metrics-strip .usage-cal-legend .usage-cal-dot { margin-top: 0; }
        #deck-metrics-strip .usage-cal-today { padding: 2px 6px; border: 0; border-radius: 4px; background: color-mix(in srgb, var(--foreground, #ebebeb) 8%, transparent); color: var(--foreground, #ebebeb); font: inherit; font-size: 10.5px; cursor: pointer; }
        #deck-metrics-strip .usage-cal-today:hover:enabled { background: color-mix(in srgb, var(--foreground, #ebebeb) 14%, transparent); }
        #deck-metrics-strip .usage-cal-today:disabled { opacity: .35; cursor: default; }
        #deck-metrics-strip .usage-tooltip { position: fixed; inset: auto; margin: 0; top: 0; left: 0; z-index: 1000003; pointer-events: none; box-sizing: border-box; width: max-content; max-width: min(296px, calc(100vw - 16px)); padding: 8px 10px; border-radius: 8px; border: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.32)) 90%, transparent); background: var(--agy-panel-bg, color-mix(in srgb, var(--card, #222225) 96%, var(--background, #141414))); color: var(--foreground, #ebebeb); box-shadow: 0 6px 20px rgba(0, 0, 0, .38), 0 1px 3px rgba(0, 0, 0, .22); font-size: 11.5px; line-height: 1.45; font-variant-numeric: tabular-nums; backdrop-filter: var(--agy-panel-blur, blur(8px)); -webkit-backdrop-filter: var(--agy-panel-blur, blur(8px)); }
        #deck-metrics-strip .usage-tooltip[hidden], #deck-metrics-strip .usage-tooltip[popover]:not(:popover-open) { display: none; }
        #deck-metrics-strip .usage-tip-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
        #deck-metrics-strip .usage-tip-title { font-weight: 600; color: var(--foreground, #ebebeb); white-space: nowrap; }
        #deck-metrics-strip .usage-tip-meta { font-size: 11px; color: var(--muted-foreground, #8e8e93); white-space: nowrap; }
        #deck-metrics-strip .usage-tip-total { margin-top: 2px; font-size: 12.5px; font-weight: 600; color: var(--foreground, #ebebeb); }
        #deck-metrics-strip .usage-tip-rows { display: flex; flex-direction: column; gap: 2px; margin-top: 6px; padding-top: 6px; border-top: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.24)) 70%, transparent); }
        #deck-metrics-strip .usage-tip-rows:first-child { margin-top: 0; padding-top: 0; border-top: 0; }
        #deck-metrics-strip .usage-tip-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        #deck-metrics-strip .usage-tip-k { display: inline-flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted-foreground, #8e8e93); }
        #deck-metrics-strip .usage-tip-dot { width: 7px; height: 7px; border-radius: 2px; flex: none; }
        #deck-metrics-strip .usage-tip-v { flex: none; font-weight: 500; color: color-mix(in srgb, var(--foreground, #ebebeb) 92%, transparent); white-space: nowrap; }
        #deck-metrics-strip .usage-tip-foot { margin-top: 6px; padding-top: 5px; border-top: 1px solid color-mix(in srgb, var(--border, rgba(142, 142, 147, 0.24)) 70%, transparent); font-size: 10.5px; color: var(--muted-foreground, #8e8e93); overflow-wrap: anywhere; }
        #deck-metrics-strip .usage-tip-prose { color: color-mix(in srgb, var(--foreground, #ebebeb) 90%, transparent); overflow-wrap: anywhere; }
        #deck-metrics-strip [data-generation-block]:not([hidden]) + [data-turn-metrics-block] { border-top: 0; padding-top: 0; margin-top: var(--agy-section-gap); }
        #deck-metrics-strip .generation-heading { margin-bottom: var(--agy-row-gap); }
        #deck-metrics-strip .dk-q-group { margin: 0; }
        #deck-metrics-strip .dk-q-group + .dk-q-group { margin-top: calc(var(--agy-section-gap) + 4px); padding-top: 0; border-top: 0; }
        #deck-metrics-strip .dk-q-title { margin-bottom: var(--agy-row-gap); }
        #deck-metrics-strip .dk-q-row { margin-bottom: var(--agy-row-gap); }
        #deck-metrics-strip .dk-q-row:last-child { margin-bottom: 0; }
        #deck-metrics-strip[data-panel-layout="matched"] .dk-ctx-pop > .dk-panel-content { height: 100%; display: flex; flex-direction: column; justify-content: space-between; }
        #deck-metrics-strip[data-panel-layout="matched"] .dk-quota-pop > .dk-panel-content { height: 100%; align-content: space-between; }
        #deck-metrics-strip[data-label-case="lowercase"] .dk-cache-left,
        #deck-metrics-strip[data-label-case="lowercase"] .dk-used-pct,
        #deck-metrics-strip[data-label-case="lowercase"] .dk-item-label,
        #deck-metrics-strip[data-label-case="lowercase"] .turn-bar-label,
        #deck-metrics-strip[data-label-case="lowercase"] .turn-bar-short,
        #deck-metrics-strip[data-label-case="lowercase"] .dk-q-label { text-transform: lowercase; }
        /* Context breakdown / turn metrics: columns (vertical lines) or rows (marker + label + values). */
        #deck-metrics-strip:not([data-context-layout="rows"]) .dk-item-pct { display: none; }
        #deck-metrics-strip[data-column-percent="true"]:not([data-context-layout="rows"]) .dk-item-pct { display: block; }
        #deck-metrics-strip[data-column-label="false"]:not([data-context-layout="rows"]) .dk-item-label,
        #deck-metrics-strip[data-column-value="false"]:not([data-context-layout="rows"]) .dk-item-k { display: none; }
        #deck-metrics-strip[data-context-layout="rows"] .dk-list { grid-template-columns: auto minmax(0, 1fr) auto auto; column-gap: 8px; align-items: center; }
        #deck-metrics-strip[data-context-layout="rows"] .dk-item-row,
        #deck-metrics-strip[data-turn-layout="rows"] .turn-bar-item { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; }
        #deck-metrics-strip[data-context-layout="rows"] .dk-item-body { grid-column: 2 / -1; display: grid; grid-template-columns: subgrid; align-items: center; }
        #deck-metrics-strip[data-context-layout="rows"] .dk-item-label { grid-column: 1; grid-row: 1; }
        #deck-metrics-strip[data-context-layout="rows"] .dk-item-pct { grid-column: 2; grid-row: 1; justify-self: end; }
        #deck-metrics-strip[data-context-layout="rows"] .dk-item-k { grid-column: 3; grid-row: 1; justify-self: end; }
        #deck-metrics-strip[data-turn-layout="rows"] .turn-bar-list { grid-template-columns: auto minmax(0, 1fr) auto; column-gap: 8px; row-gap: var(--agy-row-gap); align-items: center; }
        #deck-metrics-strip[data-turn-layout="rows"] .turn-bar-label { grid-column: 2; grid-row: 1; display: block; }
        #deck-metrics-strip[data-turn-layout="rows"] .turn-bar-short { display: none; }
        #deck-metrics-strip[data-turn-layout="rows"] .turn-bar-item[data-turn-row="requests"] { container-type: normal; }
        #deck-metrics-strip[data-context-layout="rows"] .dk-item-pct { margin-right: 4px; }
        #deck-metrics-strip[data-turn-layout="rows"] .turn-bar-val { grid-column: 3; grid-row: 1; justify-self: end; }
        #deck-metrics-strip[data-context-layout="rows"] .dk-item-row > .dk-dot,
        #deck-metrics-strip[data-turn-layout="rows"] .turn-bar-line { grid-column: 1; grid-row: 1; align-self: center; width: 10px; height: 10px; margin: 0; border-radius: 3px; }
        #deck-metrics-strip[data-context-marker="dot"][data-context-layout="rows"] .dk-item-row > .dk-dot,
        #deck-metrics-strip[data-turn-marker="dot"][data-turn-layout="rows"] .turn-bar-line { border-radius: 50%; }
        #deck-metrics-strip[data-show-context-breakdown="false"] .dk-list { display: none; }
        #deck-metrics-strip[data-context-estimated] :is(.dk-cache-bar, .dk-list) { display: none; }
        #deck-metrics-strip .dk-item-label { order: var(--agy-order-label, 0); }
        #deck-metrics-strip .dk-item-k { order: var(--agy-order-value, 1); }
        #deck-metrics-strip .dk-item-pct { order: var(--agy-order-percent, 2); }
      </style>

      ${childAnchor ? '<span class="dk-pill" data-el="childModel" hidden></span>' : ''}
      ${childAnchor || mainOptions?.vscodeSidebar ? '' : `
      <div class="dk-grp" data-el="grpGit" hidden>
        <button type="button" class="dk-pill" aria-expanded="false">
          <svg class="dk-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 3v12m12-6a9 9 0 0 1-9 9"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/></svg>
          <span class="dk-val dk-git-name" data-k="gitName"></span>
        </button>
        <div class="dk-pop dk-git-pop">
          <div class="dk-git-label"><span data-k="gitLabel"></span><span class="dk-git-kind" data-k="gitKind"></span></div>
          <button class="dk-git-copy" type="button"><span data-k="gitRef"></span></button>
          <div class="dk-git-label"><span data-i18n="gitPath"></span><span role="status"></span></div>
          <button class="dk-git-copy" type="button"><span data-k="gitPath"></span></button>
        </div>
      </div>`}
      <!-- Context Capsule + Popover -->
      <div class="dk-grp" data-el="grpCtx">
        <button type="button" class="dk-pill" aria-expanded="false">
          <svg class="dk-svg" data-el="ctxIconSvg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3"/></svg>
          <span class="dk-val" data-k="pillCtx">--%</span>
          <span class="dk-pill-cache" data-el="pillCacheHit" hidden><span><span data-i18n="cache"></span> <span data-k="pillCacheHitPct"></span></span></span>
          <span class="dk-speed" data-el="pillSpeed" hidden><span class="dk-speed-dot" aria-hidden="true"></span><span data-generation="speed"></span></span>
        </button>
        <div class="dk-pop dk-ctx-pop">
          <div class="dk-panel-content">
          <div class="dk-cache-bar" data-el="rowCacheHit">
            <div class="dk-cache-left"><span data-i18n="cache">Cache</span><span class="dk-cache-pct" data-k="valCacheHit" data-el="valCacheHitEl">0%</span><span class="dk-dot" data-el="dotCached" style="display:inline-flex;align-items:center;justify-content:center;background:transparent"></span></div>
            <span class="dk-cache-meter" data-el="cacheMeter" hidden><span data-el="cacheMeterFill"></span></span>
            <div class="dk-cache-k" data-k="valCacheHitK"></div>
          </div>
          <div class="dk-summary-row">
            <div class="dk-used-pct" data-context-tip="overview"><span data-k="usedPctText">0%</span> <span data-i18n="used">used</span></div>
            <div class="dk-used-frac" data-k="usedFrac" data-context-tip="overview">0 / --</div>
          </div>
          <div class="dk-track" data-context-tip="overview">
            <div class="dk-seg" data-el="segTurn0" style="width: 0%; background: #d4940a"></div>
            <div class="dk-seg" data-el="segRead" style="width: 0%; background: #388bfd"></div>
            <div class="dk-seg" data-el="segThink" style="width: 0%; background: #00b386"></div>
            <div class="dk-seg" data-el="segOut" style="width: 0%; background: #e86a24"></div>
            <div class="dk-seg" data-el="segEstimate" style="width: 0%; background: #8b949e"></div>
          </div>
          <div class="dk-list">
            <div class="dk-item-row" data-context-tip="turn0">
              <span class="dk-dot" style="background:#d4940a"></span>
              <div class="dk-item-body"><span class="dk-item-label" data-i18n="turn0">Turn0</span><span class="dk-item-k" data-k="valTurn0K">0</span><span class="dk-item-pct" data-k="valTurn0Pct">0%</span></div>
            </div>
            <div class="dk-item-row" data-context-tip="read">
              <span class="dk-dot" style="background:#388bfd"></span>
              <div class="dk-item-body"><span class="dk-item-label" data-i18n="read">Read</span><span class="dk-item-k" data-k="valReadK">0</span><span class="dk-item-pct" data-k="valReadPct">0%</span></div>
            </div>
            <div class="dk-item-row" data-context-tip="think">
              <span class="dk-dot" style="background:#00b386"></span>
              <div class="dk-item-body"><span class="dk-item-label" data-i18n="think">Think</span><span class="dk-item-k" data-k="valThinkK">0</span><span class="dk-item-pct" data-k="valThinkPct">0%</span></div>
            </div>
            <div class="dk-item-row" data-context-tip="write">
              <span class="dk-dot" style="background:#e86a24"></span>
              <div class="dk-item-body"><span class="dk-item-label" data-i18n="write">Write</span><span class="dk-item-k" data-k="valOutK">0</span><span class="dk-item-pct" data-k="valOutPct">0%</span></div>
            </div>
          </div>
          <div class="dk-generation" data-generation-block>
            ${presentation.generationMarkup()}
          </div>
          ${presentation.turnMetricsMarkup('dk-generation')}
          ${presentation.conversationUsageMarkup()}
          </div>
        </div>
      </div>

      <!-- Merged Quota Capsule (5h + Weekly) + Popover -->
      <div class="dk-grp" data-el="grpQuota">
        <button type="button" class="dk-pill dk-pill-quota" aria-expanded="false">
          <span class="dk-q-pair" data-el="pair5h">
            <svg class="dk-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
            <span class="dk-val" data-k="pill5h">--%</span>
          </span>
          <span class="dk-q-pair" data-el="pairWk">
            <svg class="dk-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            <span class="dk-val" data-k="pillWk">--%</span>
          </span>
        </button>
        <div class="dk-pop dk-quota-pop" data-el="quotaPop"></div>
      </div>
      <!-- Optional Usage Capsule + Popover -->
      <div class="dk-grp" data-el="grpUsage" hidden>
        <button type="button" class="dk-pill dk-pill-usage" aria-expanded="false">
          <svg class="dk-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19V11"/><path d="M12 19V5"/><path d="M19 19V14"/></svg>
          <span class="dk-val" data-k="pillUsage">--</span>
        </button>
        <div class="dk-pop dk-usage-pop" data-el="usagePop" hidden>
          <div class="dk-usage-scroll" data-el="usageScroll">
            <div class="dk-panel-content dk-usage-panels">
              <div class="usage-block" data-usage-block="activity" hidden></div>
              <div class="usage-block" data-usage-block="models" hidden></div>
            </div>
          </div>
        </div>
      </div>
      <div class="dk-grp" data-el="grpError" data-alert-mode="none" hidden>
        <button type="button" class="dk-pill" aria-expanded="false">
          <svg class="dk-svg" data-alert-icon="error" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>
          <svg class="dk-svg" data-alert-icon="queue" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
          <span class="dk-val" data-request-error="label"></span>
        </button>
        <div class="dk-pop dk-error-pop">
          <div class="dk-error-heading" data-request-error="heading"></div>
          <div data-request-error="detail"></div>
          <div class="dk-error-diagnostic" data-request-error="diagnostic"></div>
        </div>
      </div>
      <!-- Update Reminder Capsule + Popover (logically rightmost) -->
      <div class="dk-grp" data-el="grpUpdate" data-update-state="none" hidden>
        <button type="button" class="dk-pill dk-pill-update" aria-expanded="false">
          <svg class="dk-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 16V8"/><path d="m8.5 11.5 3.5-3.5 3.5 3.5"/></svg>
          <span class="dk-val" data-k="pillUpdate"></span>
        </button>
        <div class="dk-pop dk-update-pop" data-el="updatePop">
          <div class="dk-panel-content">
            <div class="dk-upd-head">
              <div class="dk-upd-head-main">
                <span class="dk-upd-title" data-upd="title"></span>
                <span class="dk-upd-release-wrap" data-upd="release-wrap" hidden>(<a class="dk-upd-link" data-upd="release" target="_blank" rel="noopener noreferrer">Release</a>)</span>
              </div>
              <button type="button" class="dk-upd-dismiss" data-upd="dismiss"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
            </div>
            <div class="dk-upd-progress" aria-hidden="true"></div>
            <div class="dk-upd-fork-notice" data-upd="fork-notice" role="note" hidden></div>
            <div class="dk-upd-summary" data-upd="summary" hidden>
              <ul class="dk-upd-list" data-upd="summary-list"></ul>
            </div>
            <div class="dk-upd-status" data-upd="status"></div>
            <div class="dk-upd-diag-links">
              <a class="dk-upd-link" data-upd="release-fallback" target="_blank" rel="noopener noreferrer" hidden></a>
              <button type="button" class="dk-upd-link" data-upd="copy-diagnostics" hidden></button>
              <button type="button" class="dk-upd-link" data-upd="copy-prompt" hidden></button>
            </div>
            <div class="dk-upd-copy-status" data-upd="copy-status"></div>
            <textarea class="dk-upd-diag-field" data-upd="diagnostics" rows="5" readonly hidden></textarea>
            <div class="dk-upd-foot">
              <div class="dk-upd-foot-left">
                <button type="button" class="dk-upd-toggle" data-upd="notify" data-active="true" aria-pressed="true"><span data-upd="notify-label"></span><svg class="dk-upd-ico-on" viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg><svg class="dk-upd-ico-off" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
                <button type="button" class="dk-upd-check" data-upd="check"></button>
              </div>
              <button type="button" class="dk-upd-primary" data-upd="update" hidden></button>
            </div>
          </div>
        </div>
      </div>
      <div class="usage-tooltip" data-el="usageTip" role="tooltip" hidden></div>
      <div class="usage-calendar" data-el="usageCal" role="dialog" aria-modal="false" hidden></div>
    `;

    // Keep the optional replacement model picker at the native trigger position.
    // Only the metrics get their own row above the VS Code composer toolbar.
    if (mainOptions?.vscodeSidebar) {
      const row = document.createElement('div');
      row.className = 'dk-vscode-row';
      row.style.cssText = 'position:absolute;inset:0 4px auto;display:flex;align-items:center;height:26px';
      row.append(...root.querySelectorAll(':scope > .dk-grp'));
      root.append(row);
      root.style.display = 'contents';
    }

    // Only native layout integration stays outside the shadow boundary.
    let nativeStyle = null;
    if (!childAnchor) {
    nativeStyle = document.getElementById('agy-capsule-native-layout');
    if (!nativeStyle) {
      nativeStyle = document.createElement('style');
      nativeStyle.id = 'agy-capsule-native-layout';
      document.head.appendChild(nativeStyle);
    }
    nativeStyle.textContent = `
        .agy-composer-footer:has(> div:first-child > [data-agy-metrics-row]) {
          position: relative; padding-top: 26px !important; height: auto !important;
        }
        .agy-composer-footer > div:first-child:has(> [data-agy-metrics-row]) {
          position: static !important; overflow: visible !important;
        }
        .agy-composer-footer button[data-deck-model-bubble="bubble"] {
          position: relative; width: 22px !important; min-width: 22px !important; max-width: 22px !important;
          overflow: hidden; padding: 0 !important; font-size: 0 !important; border-radius: 999px;
        }
        .agy-composer-footer button[data-deck-model-bubble="bubble"] > * { opacity: 0 !important; }
        [data-deck-agent-tag="on"] [data-testid="selected-agent-chip"] { display: none !important; }
        .agy-composer-footer button[data-deck-model-bubble="bubble"]::after { content: '⋯'; position: absolute; inset: 0; display: grid; place-items: center; font-size: 14px; pointer-events: none; }
        .agy-composer-footer button[data-deck-model-bubble="hidden"] {
          position: absolute !important; width: 0 !important; min-width: 0 !important; max-width: 0 !important;
          height: 0 !important; overflow: hidden !important; padding: 0 !important; margin: 0 !important;
          border: 0 !important; opacity: 0 !important; pointer-events: none !important;
        }
        .agy-composer-footer button[data-deck-turbo-collapsed="true"] {
          width: 28px !important; min-width: 28px !important; max-width: 28px !important;
          padding: 6px !important; gap: 0 !important; justify-content: center !important;
        }
        .agy-composer-footer button[data-deck-turbo-collapsed="true"] > :not(:first-child) { display: none !important; }
        .agy-composer-footer button[data-deck-turbo-collapsed="true"] > svg:first-child { width: 16px !important; height: 16px !important; flex-shrink: 0 !important; }
        .agy-composer-footer .dk-fl-squeezed {
          min-width: 0 !important;
          flex-shrink: 1 !important;
        }
        .agy-composer-footer .dk-model-squeezed {
          min-width: 0 !important;
          flex: 0 1 auto !important;
          overflow: hidden !important;
          max-width: 100% !important;
        }
        .agy-composer-footer .dk-model-squeezed .dk-squeeze-box,
        .agy-composer-footer .dk-model-squeezed .dk-squeeze-item {
          min-width: 0 !important;
          max-width: 100% !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          white-space: nowrap !important;
        }
        .agy-composer-footer .dk-model-squeezed .dk-squeeze-box,
        .agy-composer-footer .dk-model-squeezed-hard .dk-squeeze-item {
          flex-shrink: 1 !important;
        }
        .agy-composer-footer .dk-model-squeezed svg {
          flex-shrink: 0 !important;
        }
    `;
    }
    root._dispose = () => {
      release(root);
      host.remove();
      if (isMain && !document.querySelector('[data-agy-capsule-main]')) {
        document.getElementById('agy-capsule-native-layout')?.remove();
      }
      if (window.__agyCapsuleCleanup === root._dispose) delete window.__agyCapsuleCleanup;
    };
    host._dispose = root._dispose;
    if (!childAnchor && !mainOptions) window.__agyCapsuleCleanup = root._dispose;

    const groups = [...root.querySelectorAll('.dk-grp')];
    const overlays = groups.map(grp => grp.querySelector('.dk-pop')).filter(Boolean);
    const useTopLayer = overlays.length > 0 && overlays.every(pop => typeof pop.showPopover === 'function');
    if (useTopLayer) {
      for (const pop of overlays) pop.popover = 'manual';
    }
    const closePinned = root._closePinned = (dismiss = false) => {
      const pinned = root._pinnedGroup;
      if (pinned) {
        pinned.removeAttribute('data-pinned');
        if (dismiss) pinned.dataset.dismissed = 'true';
        pinned.querySelector('.dk-pill').setAttribute('aria-expanded', 'false');
        const pop = pinned.querySelector('.dk-pop');
        if (useTopLayer && pop.matches(':popover-open')) pop.hidePopover();
      }
      root._hideUsageOverlays?.();
      root._pinnedGroup = null;
      root.removeAttribute('data-pinned');
    };
    root._layoutPopovers = (grp = root._pinnedGroup || root.querySelector('.dk-grp:hover')) => {
      const candidate = grp && !grp.hidden && !grp.dataset.dismissed && !root.classList.contains('dk-hide-all')
        ? grp.querySelector('.dk-pop') : null;
      const pop = candidate && !candidate.hidden ? candidate : null;
      // Composer strips can sit in a stacking context below sibling overlays
      // such as the native Queued Messages tray or sidebar composer. Promote
      // the open panel into the browser's top layer so it renders above them.
      if (useTopLayer) {
        for (const overlay of overlays) {
          if (overlay !== pop && overlay.matches(':popover-open')) overlay.hidePopover();
        }
      }
      if (!pop && root.dataset.panelLayout !== 'matched') {
        root._fitPanelHeights?.();
        return;
      }
      // Constrain width before measuring heights or positioning; moving a panel
      // alone cannot make it fit inside a narrower clipping ancestor.
      let minLeft = 8;
      let maxRight = window.innerWidth - 8;
      for (let el = root; el && el !== document.documentElement; el = el.parentElement || el.getRootNode().host) {
        const cs = getComputedStyle(el);
        if (cs.overflowX === 'visible' && !/paint|strict|content/.test(cs.contain)) continue;
        const innerLeft = el.getBoundingClientRect().left + el.clientLeft;
        minLeft = Math.max(minLeft, innerLeft + 4);
        maxRight = Math.min(maxRight, innerLeft + el.clientWidth - 4);
      }
      const limit = `${Math.max(0, maxRight - minLeft)}px`;
      if (root.style.getPropertyValue('--dk-pop-max-width') !== limit) root.style.setProperty('--dk-pop-max-width', limit);
      root._fitPanelHeights?.();
      if (pop && useTopLayer && !pop.matches(':popover-open')) pop.showPopover();
      const width = pop?.getBoundingClientRect().width;
      if (!width) return;
      const pill = grp.querySelector('.dk-pill').getBoundingClientRect();
      const centeredLeft = pill.left + (pill.width - width) / 2;
      const left = Math.max(minLeft, Math.min(centeredLeft, maxRight - width));
      pop.style.left = Math.round(useTopLayer ? left : left - grp.getBoundingClientRect().left) + 'px';
      if (useTopLayer) pop.style.bottom = (innerHeight - pill.top + 8) + 'px';
    };
    for (const grp of groups) {
      grp.addEventListener('mouseenter', () => {
        root._refreshCacheTooltip?.();
        grp.removeAttribute('data-dismissed');
        const pop = grp.querySelector('.dk-pop');
        if (pop?.hidden) return;
        if (!root._pinnedGroup || root._pinnedGroup === grp) grp.querySelector('.dk-pill').setAttribute('aria-expanded', 'true');
        root._layoutPopovers(root._pinnedGroup || grp);
      });
      grp.addEventListener('mouseleave', () => {
        grp.removeAttribute('data-dismissed');
        if (root._pinnedGroup === grp) return;
        grp.querySelector('.dk-pill').setAttribute('aria-expanded', 'false');
        const pop = grp.querySelector('.dk-pop');
        if (pop) {
          if (useTopLayer && pop.matches(':popover-open')) pop.hidePopover();
          pop.style.left = '';
          pop.style.bottom = '';
        }
      });
      grp.querySelector('.dk-pill').addEventListener('click', (event) => {
        event.stopPropagation();
        root._refreshCacheTooltip?.();
        if (grp.dataset.el === 'grpQuota') {
          try { window.__agyCapsuleQuotaManualRefresh?.(); } catch {}
        }
        const pop = grp.querySelector('.dk-pop');
        if (pop?.hidden) return;
        const wasPinned = root._pinnedGroup === grp;
        closePinned();
        if (wasPinned) {
          grp.dataset.dismissed = 'true';
          root._layoutPopovers(grp);
        } else {
          grp.removeAttribute('data-dismissed');
          grp.dataset.pinned = 'true';
          root.dataset.pinned = 'true';
          root._pinnedGroup = grp;
          grp.querySelector('.dk-pill').setAttribute('aria-expanded', 'true');
          root._layoutPopovers(grp);
        }
      });
    }
    const gitPop = root.querySelector('.dk-git-pop');
    for (const button of root.querySelectorAll('.dk-git-copy')) {
      button.insertAdjacentHTML('beforeend', '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/></svg>');
      button.addEventListener('click', async () => {
        const status = gitPop.querySelector('[role="status"]');
        const labels = presentation.dictionaries[root.dataset.language];
        try {
          await navigator.clipboard.writeText(button.querySelector('span').textContent);
          status.textContent = labels.gitCopied;
        } catch { status.textContent = labels.gitCopyFailed; }
        clearTimeout(gitPop._feedback);
        gitPop._feedback = setTimeout(() => { status.textContent = ''; }, 1500);
      });
    }
    root._updateUi = { copyState: '', copyKind: '', copiedInstallKey: '', copyRequest: 0, latestData: null, latestLabels: null };
    const grpUpdateInit = root.querySelector('[data-el="grpUpdate"]');
    if (grpUpdateInit) {
      const updGet = name => grpUpdateInit.querySelector(`[data-upd="${name}"]`);
      const copyUpdateFailure = async (kind) => {
        const ui = root._updateUi;
        const u = ui.latestData;
        const t = ui.latestLabels || {};
        const install = u?.install;
        const upd = u?.update;
        if (!install || install.status !== 'error' || !upd) return;
        const req = ++ui.copyRequest;
        const installKey = JSON.stringify(install);
        const { step = 'footer-request', code, path, restored } = install.diagnostics || {};
        const diagnostics = 'agy-capsule update diagnostics\n' + JSON.stringify({
          system: u.diagnosticSystem, currentVersion: upd.currentVersion, targetVersion: upd.latestVersion,
          reason: install.reason, step, code, path, restored,
        }, null, 2);
        let text = diagnostics;
        if (kind === 'prompt') {
          const script = u.diagnosticSystem?.startsWith('win32') ? 'update.bat' : 'sh update.sh';
          const prompt = (t.versionUpdatePrompt || '')
            .replace('{release}', upd.releaseUrl || u.releasesUrl || '')
            .replace('{script}', script);
          const handoff = install.reason === 'locked' ? (t.versionPromptLocked || '').replace('{script}', script) : '';
          text = [prompt, handoff, diagnostics].filter(Boolean).join('\n\n');
        }
        let nextState = 'copied';
        try { await navigator.clipboard.writeText(text); }
        catch { nextState = 'manual'; }
        if (req !== ui.copyRequest) return;
        ui.copiedInstallKey = installKey;
        ui.copyKind = kind;
        ui.copyState = nextState;
        root._renderUpdateCopy?.(text);
      };
      updGet('update')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const state = grpUpdateInit.dataset.updateState;
        const u = root._updateUi.latestData;
        if (state === 'check-error') window.__agyCapsuleUpdateAction?.({ type: 'check' });
        else if (u?.update?.latestVersion) window.__agyCapsuleUpdateAction?.({ type: 'install', version: u.update.latestVersion });
      });
      updGet('dismiss')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const u = root._updateUi.latestData;
        window.__agyCapsuleUpdateAction?.({ type: 'dismiss', version: u?.update?.latestVersion || '' });
        closePinned(true);
      });
      updGet('check')?.addEventListener('click', (e) => {
        e.stopPropagation();
        window.__agyCapsuleUpdateAction?.({ type: 'check' });
      });
      updGet('notify')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const enabled = root._updateUi.latestData?.notifyUpdates === true;
        window.__agyCapsuleUpdateAction?.({ type: 'toggleNotify', enabled: !enabled });
      });
      updGet('copy-diagnostics')?.addEventListener('click', (e) => { e.stopPropagation(); void copyUpdateFailure('diagnostics'); });
      updGet('copy-prompt')?.addEventListener('click', (e) => { e.stopPropagation(); void copyUpdateFailure('prompt'); });
    }
    const usageUi = createUsagePresentation(presentation.formatTokens, presentation.escapeHtml);
    const quotaHistoryUi = createQuotaHistoryPresentation(presentation.formatGroupTitle, presentation.escapeHtml);
    const usageState = root._usageState = {
      chart: 'activity', quotaHistoryEnabled: false, quotaData: null, quotaWindow: '5h', quotaPool: '', quotaShift: 0,
      ui: usageUi, scale: 'day', period: 'day', anchor: null, calendarOpen: false, calendarCursor: null,
      keys: { activity: '', models: '' }, tipTarget: null, tipPending: null, tipTimer: null, data: null, prefs: null, language: 'en',
    };
    const usagePopEl = root.querySelector('[data-el="usagePop"]');
    const usageScrollEl = root.querySelector('[data-el="usageScroll"]');
    const usageTipEl = root.querySelector('[data-el="usageTip"]');
    const usageCalEl = root.querySelector('[data-el="usageCal"]');
    if (useTopLayer) {
      if (usageTipEl) usageTipEl.popover = 'manual';
      if (usageCalEl) usageCalEl.popover = 'manual';
    }
    const clearUsageTipTimer = () => {
      if (usageState.tipTimer) { clearTimeout(usageState.tipTimer); usageState.tipTimer = null; }
      usageState.tipPending = null;
    };
    const hideUsageTip = () => {
      clearUsageTipTimer();
      if (usageState.tipTarget) {
        usageState.tipTarget.removeAttribute('data-tip-active');
        usageState.tipTarget = null;
      }
      if (usageTipEl) {
        if (useTopLayer && usageTipEl.matches(':popover-open')) usageTipEl.hidePopover();
        usageTipEl.hidden = true;
      }
    };
    const positionUsageTip = (target) => {
      if (!usageTipEl || usageTipEl.hidden) return;
      const anchor = target.getBoundingClientRect();
      const box = usageTipEl.getBoundingClientRect();
      const pad = 8, gap = 8;
      const vw = window.innerWidth || 320, vh = window.innerHeight || 500;
      let top = anchor.top - box.height - gap;
      if (top < pad && anchor.bottom + gap + box.height <= vh - pad) top = anchor.bottom + gap;
      top = Math.max(pad, Math.min(vh - box.height - pad, top));
      let left = anchor.left + anchor.width / 2 - box.width / 2;
      left = Math.max(pad, Math.min(vw - box.width - pad, left));
      usageTipEl.style.left = Math.round(left) + 'px';
      usageTipEl.style.top = Math.round(top) + 'px';
    };
    const showUsageTip = (target) => {
      if (!usageTipEl) return;
      const raw = target.getAttribute('data-usage-tip');
      if (!raw) { hideUsageTip(); return; }
      if (usageState.tipTarget !== target) {
        if (usageState.tipTarget) usageState.tipTarget.removeAttribute('data-tip-active');
        usageState.tipTarget = target;
        target.setAttribute('data-tip-active', '');
        usageTipEl.innerHTML = usageUi.tooltipHtml(raw);
      }
      usageTipEl.hidden = false;
      if (useTopLayer && !usageTipEl.matches(':popover-open')) usageTipEl.showPopover();
      positionUsageTip(target);
    };
    const scheduleUsageTip = (target) => {
      if (usageState.prefs?.usageTooltipDelay !== true) {
        clearUsageTipTimer();
        showUsageTip(target);
        return;
      }
      if (target === usageState.tipTarget && usageTipEl && !usageTipEl.hidden) {
        positionUsageTip(target);
        return;
      }
      if (target === usageState.tipPending) return;
      hideUsageTip();
      usageState.tipPending = target;
      usageState.tipTimer = setTimeout(() => {
        usageState.tipTimer = null;
        if (usageState.tipPending === target) {
          usageState.tipPending = null;
          showUsageTip(target);
        }
      }, 1000);
    };
    const positionUsageCal = () => {
      const anchor = usagePopEl?.querySelector('[data-usage-calendar-toggle]');
      if (!usageCalEl || usageCalEl.hidden || !anchor) return;
      const rect = anchor.getBoundingClientRect();
      const box = usageCalEl.getBoundingClientRect();
      const pad = 8, gap = 6;
      const vw = window.innerWidth || 320, vh = window.innerHeight || 500;
      let top = rect.bottom + gap;
      if (top + box.height > vh - pad && rect.top - gap - box.height >= pad) top = rect.top - box.height - gap;
      top = Math.max(pad, Math.min(vh - box.height - pad, top));
      let left = rect.left;
      left = Math.max(pad, Math.min(vw - box.width - pad, left));
      usageCalEl.style.left = Math.round(left) + 'px';
      usageCalEl.style.top = Math.round(top) + 'px';
    };
    const renderUsageCal = () => {
      if (!usageCalEl) return;
      if (!usageState.calendarOpen || !usageState.data || usageState.prefs?.showModelUsage !== true || usageState.period === 'month') {
        if (useTopLayer && usageCalEl.matches(':popover-open')) usageCalEl.hidePopover();
        usageCalEl.hidden = true;
        return;
      }
      usageCalEl.innerHTML = usageUi.calendarHtml(usageState.data, {
        today: usageUi.localDay(Date.now()),
        period: usageState.period,
        anchor: usageState.anchor,
        cursor: usageState.calendarCursor,
        language: usageState.language,
      });
      usageCalEl.hidden = false;
      if (useTopLayer && !usageCalEl.matches(':popover-open')) usageCalEl.showPopover();
      positionUsageCal();
    };
    const closeUsageCal = (redraw = true) => {
      if (!usageState.calendarOpen) return;
      usageState.calendarOpen = false;
      usageState.calendarCursor = null;
      if (usageCalEl) {
        if (useTopLayer && usageCalEl.matches(':popover-open')) usageCalEl.hidePopover();
        usageCalEl.hidden = true;
      }
      if (redraw) root._renderUsagePanels?.();
    };
    root._hideUsageOverlays = () => {
      hideUsageTip();
      closeUsageCal(false);
    };
    root._renderUsagePanels = () => {
      if (!usagePopEl) return;
      const charts = usageChartOptions(usageState.prefs, usageState.quotaHistoryEnabled, usageState.chart);
      const showActivity = charts.activity || charts.quota;
      const showModels = usageState.prefs?.showModelUsage === true;
      const hasPop = showActivity || showModels;
      usagePopEl.hidden = !hasPop;
      usagePopEl.dataset.usageCols = showActivity && showModels ? '2' : '1';
      if (!hasPop) {
        hideUsageTip();
        closeUsageCal(false);
        return;
      }
      if (!showModels) closeUsageCal(false);
      const common = { today: usageUi.localDay(Date.now()), language: usageState.language };
      const titleControl = charts.canSwitch ? usageChartPicker({
        activity: (usageUi.dictionaries[common.language] || usageUi.dictionaries.en).usageActivity,
        quota: (quotaHistoryUi.dictionaries[common.language] || quotaHistoryUi.dictionaries.en).title,
      }, charts.selected, common.language, presentation.escapeHtml) : '';
      const views = {
        activity: { ...common, scale: usageState.scale, titleControl },
        models: { ...common, period: usageState.period, anchor: usageState.anchor, calendarOpen: usageState.calendarOpen, showUnread: !showActivity },
      };
      for (const [name, enabled] of [['activity', showActivity], ['models', showModels]]) {
        const block = usagePopEl.querySelector(`[data-usage-block="${name}"]`);
        if (!block) continue;
        if (block.hidden === enabled) block.hidden = !enabled;
        if (!enabled) continue;
        const quotaChart = name === 'activity' && charts.selected === 'quota';
        const quotaView = { language: common.language, titleControl, canClear: false, pool: usageState.quotaPool,
          window: usageState.quotaWindow, shift: usageState.quotaShift, nowSec: usageState.quotaData?.nowSec };
        const key = JSON.stringify(quotaChart ? ['quota', usageState.quotaData, quotaView] : [usageState.data, views[name]]);
        if (key === usageState.keys[name]) continue;
        usageState.keys[name] = key;
        hideUsageTip();
        const focused = root.getRootNode().activeElement;
        const restorePicker = focused?.matches('[data-usage-chart]') && block.contains(focused);
        block.innerHTML = quotaChart ? quotaHistoryUi.quotaHistoryHtml(usageState.quotaData, quotaView)
          : name === 'activity' ? usageUi.activityHtml(usageState.data, views.activity) : usageUi.modelsHtml(usageState.data, views.models);
        if (restorePicker) block.querySelector('[data-usage-chart]')?.focus();
      }
      if (usageState.calendarOpen) renderUsageCal();
    };
    usageCalEl?.addEventListener('click', (event) => {
      event.stopPropagation();
      const calControl = event.target?.closest?.('[data-usage-cal-nav], [data-usage-cal-pick], [data-usage-cal-today]');
      if (!calControl || calControl.disabled) return;
      const today = usageUi.localDay(Date.now());
      const earliest = (usageState.data?.days || []).find(item => item?.date && item.date <= today)?.date || '2000-01-01';
      if (calControl.dataset.usageCalNav) {
        const delta = Number(calControl.dataset.usageCalNav) || 0;
        if (usageState.period === 'week') {
          const maxYear = Number(today.slice(0, 4));
          const minYear = Math.min(maxYear, Number(earliest.slice(0, 4)));
          const cur = Number(String(usageState.calendarCursor || (usageState.anchor || today).slice(0, 4)).slice(0, 4));
          usageState.calendarCursor = String(Math.max(minYear, Math.min(maxYear, cur + delta)));
        } else {
          const maxYm = today.slice(0, 7);
          const minYm = earliest.slice(0, 7) < maxYm ? earliest.slice(0, 7) : maxYm;
          const cur = usageState.calendarCursor || (usageState.anchor || today).slice(0, 7);
          const next = usageUi.addMonths(cur, delta);
          usageState.calendarCursor = next > maxYm ? maxYm : next < minYm ? minYm : next;
        }
        renderUsageCal();
        return;
      }
      if (calControl.dataset.usageCalPick) {
        const picked = calControl.dataset.usageCalPick;
        usageState.anchor = picked >= today ? null : picked;
        closeUsageCal(false);
        root._renderUsagePanels();
        return;
      }
      if ('usageCalToday' in calControl.dataset) {
        usageState.anchor = null;
        closeUsageCal(false);
        root._renderUsagePanels();
      }
    });
    usagePopEl?.addEventListener('click', (event) => {
      event.stopPropagation();
      const chart = event.target?.closest?.('[data-usage-chart]');
      if (chart) {
        usageState.chart = chart.dataset.usageChart;
        root._renderUsagePanels();
        root._layoutPopovers();
        return;
      }
      const qh = event.target?.closest?.('[data-qh-window], [data-qh-pool], [data-qh-shift]');
      if (qh && !qh.disabled) {
        const { qhWindow, qhPool, qhShift } = qh.dataset;
        if (qhWindow) { usageState.quotaWindow = qhWindow; usageState.quotaShift = 0; }
        if (qhPool) { usageState.quotaPool = qhPool; usageState.quotaShift = 0; }
        if (qhShift) usageState.quotaShift = Math.min(0, usageState.quotaShift + Number(qhShift));
        const key = qhWindow ? 'qhWindow' : qhPool ? 'qhPool' : 'qhShift';
        const attr = qhWindow ? 'window' : qhPool ? 'pool' : 'shift';
        root._renderUsagePanels();
        root._layoutPopovers();
        const buttons = [...usagePopEl.querySelectorAll('[data-qh-' + attr + ']:enabled')];
        (buttons.find(el => el.dataset[key] === qh.dataset[key]) || buttons[0])?.focus();
        return;
      }
      const control = event.target?.closest?.('[data-usage-scale], [data-usage-period], [data-usage-shift], [data-usage-calendar-toggle]');
      if (!control || control.disabled) {
        if (usageState.calendarOpen) closeUsageCal();
        return;
      }
      if ('usageCalendarToggle' in control.dataset) {
        if (usageState.calendarOpen) closeUsageCal();
        else if (usageState.data && usageState.prefs?.showModelUsage === true && usageState.period !== 'month') {
          hideUsageTip();
          const today = usageUi.localDay(Date.now());
          const effective = usageState.anchor || today;
          usageState.calendarOpen = true;
          usageState.calendarCursor = usageState.period === 'week' ? effective.slice(0, 4) : effective.slice(0, 7);
          root._renderUsagePanels();
          renderUsageCal();
        }
        return;
      }
      const { usageScale: scale, usagePeriod: period, usageShift: shift } = control.dataset;
      if (scale) usageState.scale = scale;
      if (period) { usageState.period = period; usageState.anchor = null; closeUsageCal(false); }
      if (shift) {
        const today = usageUi.localDay(Date.now());
        const next = usageUi.stepAnchor(usageState.anchor || today, usageState.period, Number(shift), today);
        usageState.anchor = next >= today ? null : next;
        closeUsageCal(false);
      }
      root._renderUsagePanels();
      root._layoutPopovers();
    });
    usagePopEl?.addEventListener('pointerover', (event) => {
      const target = event.target?.closest?.('[data-usage-tip]');
      if (target) scheduleUsageTip(target);
      else hideUsageTip();
    });
    usagePopEl?.addEventListener('pointerleave', hideUsageTip);
    usageScrollEl?.addEventListener('scroll', () => {
      hideUsageTip();
      if (usageState.calendarOpen) closeUsageCal();
    }, { passive: true });
    root._onOutsideClick = (event) => { if (!event.composedPath().includes(root)) closePinned(); };
    root._onEscape = (event) => {
      if (event.key !== 'Escape') return;
      closePinned(true);
      for (const grp of groups) {
        grp.dataset.dismissed = 'true';
        grp.querySelector('.dk-pill').setAttribute('aria-expanded', 'false');
      }
      root._layoutPopovers();
    };
    document.addEventListener('click', root._onOutsideClick, true);
    document.addEventListener('keydown', root._onEscape);
    root._onResize = () => root._scheduleLayout?.();
    window.addEventListener('resize', root._onResize);
    root.querySelector('[data-el="rowCacheHit"]').addEventListener('mouseenter', () => root._refreshCacheTooltip?.());
  }

  if (sideAnchor) {
    const mountAt = sideFooter || footerLeft;
    if (host.parentElement !== mountAt) mountAt.appendChild(host);
    if (sideFooter) host.style.cssText = host.hidden ? 'display:none' : 'display:contents';
  } else if (!footerLeft.contains(host)) {
    footerLeft.appendChild(host);
  }
  const labels = presentation.apply(root, d.prefs);
  if (!childAnchor && typeof presentation.panelSurface === 'function') {
    const surface = presentation.panelSurface(d.prefs, undefined, root);
    const docStyle = document.documentElement?.style;
    if (docStyle) {
      for (const [prop, val] of [
        ['--agy-panel-bg', surface.bg],
        ['--agy-panel-bg-solid', surface.bgSolid],
        ['--agy-panel-bg-menu', surface.bgMenu],
        ['--agy-panel-blur', surface.blur],
        ['--agy-panel-fg', surface.fg],
      ]) {
        if (val) docStyle.setProperty(prop, val);
        else docStyle.removeProperty(prop);
      }
    }
  }
  const showSessionCapsule = d.prefs?.showSessionCapsule !== false;
  const grpGit = root.querySelector('[data-el="grpGit"]');
  if (grpGit) grpGit.hidden = !d.git;
  const grpCtx = root.querySelector('[data-el="grpCtx"]');
  const contextPill = grpCtx.querySelector('.dk-pill');
  const showPillCacheHit = showSessionCapsule && (!childAnchor || !!sideFooter) && d.prefs?.showCacheHitInFooter === true
    && !d.contextEstimated && d.cache.contextTokens > 0 && Number.isFinite(d.cache.cachedIn);
  contextPill.querySelector('[data-el="pillCacheHit"]').hidden = !showPillCacheHit;
  const pillSpeed = root.querySelector('[data-el="pillSpeed"]');
  const tps = d.turnSpeed?.generation?.tps;
  const hasSpeed = Number.isFinite(tps) && tps >= 0;
  const motionEnabled = d.prefs?.speedAnimation === true;
  const cancelBtnVisible = !!(sideFooter || (!childAnchor && footerLeft))?.parentElement?.querySelector('[data-testid="input-cancel-button"]');
  const running = !!d.turnSpeed?.hasActiveStep || cancelBtnVisible;
  const showPillSpeed = showSessionCapsule && d.requestTimingAvailable !== false && d.prefs?.showSpeed !== false
    && (childAnchor && !sideFooter ? hasSpeed || (running && motionEnabled) : !!d.turnSpeed || running);
  pillSpeed.hidden = !showPillSpeed;
  const childTurnOnly = !!(childAnchor && showSessionCapsule && !d.hasContext && d.turnMetrics && d.prefs?.showTurnMetrics !== false);
  let childContext;
  if (childAnchor) {
    root.style.maxWidth = sideFooter ? '' : 'calc(100% - 12px)';
    const model = root.querySelector('[data-el="childModel"]');
    const modelName = d.subagent?.model || '';
    model.hidden = !modelName;
    if (model.textContent !== modelName) model.textContent = modelName;
    model.title = labels.childRequestModel + ': ' + modelName;
    childContext = contextPill.parentElement;
    childContext.hidden = !showSessionCapsule || (!d.hasContext && !childTurnOnly);
    root.toggleAttribute('data-child-turn-only', childTurnOnly);
    // Speed alone needs no context button or empty popover.
    const speedParent = childContext.hidden ? root : contextPill;
    if (pillSpeed.parentElement !== speedParent) {
      if (speedParent === root) root.insertBefore(pillSpeed, childContext);
      else contextPill.appendChild(pillSpeed);
    }
  } else {
    grpCtx.hidden = !showSessionCapsule;
    effortEffects().applySidecarPrefs(d.prefs, window);
    syncModelPicker(root, footerLeft, d.prefs, labels, findFooterLeft,
      presentation.dictionaries[d.prefs?.settingsLanguage] || labels);
  }
  root.toggleAttribute('data-context-estimated', d.contextEstimated);
  presentation.renderContextTooltips(root, d.contextData, labels);
  const now = Date.now();
  const alerts = presentation.renderAlerts(root, { ...d.contextData, requestError: d.requestError, turnQueue: d.turnQueue, subagentAlerts: d.subagentAlerts }, d.prefs, labels, now, cancelBtnVisible || !!d.turnQueue?.hasPendingPlanner);
  const showQuotaCapsule = d.prefs?.showQuotaCapsule !== false;
  root.querySelector('[data-el="grpQuota"]').hidden = !showQuotaCapsule || (!!childAnchor && !sideFooter) || d.cloudPaygo || d.hideQuota;
  const grpUsage = root.querySelector('[data-el="grpUsage"]');
  const showUsageCapsule = !(!!childAnchor && !sideFooter) && d.prefs?.showUsageCapsule === true;
  if (grpUsage) {
    grpUsage.hidden = !showUsageCapsule;
    const uState = root._usageState;
    if (uState) {
      uState.data = d.usageData ?? null;
      uState.quotaHistoryEnabled = d.usageQuotaHistoryEnabled === true;
      uState.quotaData = d.usageQuotaData ?? null;
      uState.prefs = d.prefs || null;
      uState.language = root.dataset.language || d.prefs?.language || 'en';
      if (showUsageCapsule) {
        const pillUsageText = uState.data && Array.isArray(uState.data.days)
          ? presentation.formatTokens(uState.ui.usageTotals(uState.data, uState.ui.localDay(now)).today)
          : '--';
        const pillUsageEl = root.querySelector('[data-k="pillUsage"]');
        if (pillUsageEl && pillUsageEl.textContent !== pillUsageText) pillUsageEl.textContent = pillUsageText;
        const usagePill = grpUsage.querySelector('.dk-pill');
        usagePill?.setAttribute('aria-label', labels.usageCapsule + (pillUsageText !== '--' ? ': ' + pillUsageText : ''));
        root._renderUsagePanels?.();
      } else {
        root._hideUsageOverlays?.();
      }
    }
  }
  if (childAnchor) host.hidden = !alerts.visible && childContext.hidden && !showPillSpeed && root.querySelector('[data-el="childModel"]').hidden
    && root.querySelector('[data-el="grpQuota"]').hidden && (!grpUsage || grpUsage.hidden);
  if (childAnchor) host.style.display = host.hidden ? 'none' : sideFooter ? 'contents' : 'block';
  const grpUpdate = root.querySelector('[data-el="grpUpdate"]');
  let updateCapsuleVisible = false;
  if (grpUpdate) {
    const u = !childAnchor ? d.updateState : null;
    const uUi = root._updateUi;
    if (uUi) { uUi.latestData = u; uUi.latestLabels = labels; }
    const showUpdateCapsule = d.prefs?.notifyUpdates === true && d.prefs?.showUpdateCapsule !== false;
    const showUpdate = Boolean(u?.update);
    const install = u?.install || null;
    const checkResult = u?.checkResult || null;
    const uState = showUpdate ? (install?.status || 'available')
      : u?.checking ? 'checking'
      : checkResult?.status === 'error' ? 'check-error'
      : checkResult?.status === 'current' ? 'current' : '';
    updateCapsuleVisible = Boolean(!childAnchor && showUpdateCapsule && uState);
    grpUpdate.hidden = !updateCapsuleVisible;
    grpUpdate.dataset.updateState = updateCapsuleVisible ? (uState || 'none') : 'none';
    if (updateCapsuleVisible) {
      const updGet = name => grpUpdate.querySelector(`[data-upd="${name}"]`);
      const setTxt = (el, val) => { if (el && el.textContent !== val) el.textContent = val; };
      const busy = ['updating', 'updated'].includes(install?.status);
      const installFailed = uState === 'error';
      const checkFailed = uState === 'check-error';
      const lang = root.dataset.language || d.prefs?.language || 'en';
      const rateLimitMsg = retryAt => {
        if (!Number.isFinite(retryAt)) return labels.versionRateLimit || '';
        const time = new Intl.DateTimeFormat(lang, {
          hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
        }).format(retryAt);
        return (labels.versionRateLimitUntil || '').replace('{time}', time);
      };
      const pillText = uState === 'updating' ? (labels.versionUpdating || 'Updating…')
        : uState === 'updated' ? (labels.versionUpdate || 'Updated')
        : uState === 'checking' ? (labels.versionChecking || 'Checking…')
        : uState === 'check-error' ? (labels.versionCheckFailed || 'Check failed')
        : uState === 'error' ? (labels.versionUpdateFailed || 'Update failed')
        : uState === 'current' ? (labels.versionUpToDate || 'Up to date')
        : ('v' + (u.update?.latestVersion || ''));
      setTxt(grpUpdate.querySelector('[data-k="pillUpdate"]'), pillText);
      const updPill = grpUpdate.querySelector('.dk-pill');
      const downloadFailed = ['timeout', 'download', 'redirect'].includes(install?.reason);
      const titleText = ({
        checking: labels.versionChecking,
        current: labels.versionUpToDate,
        'check-error': labels.versionCheckFailed,
        updating: labels.versionUpdating,
        updated: labels.versionUpdated,
        error: downloadFailed ? labels.versionDownloadFailed : labels.versionUpdateFailed,
        available: showUpdate ? `${u.update.currentVersion} → ${u.update.latestVersion}` : '',
      })[uState] || '';
      setTxt(updGet('title'), titleText);
      updPill?.setAttribute('aria-label', titleText || pillText);
      const forkNoticeEl = updGet('fork-notice');
      if (forkNoticeEl) {
        const fm = u?.forkMeta;
        const showForkNotice = Boolean(fm?.forkRepo && fm?.upstreamVersion && labels.versionForkNotice);
        forkNoticeEl.hidden = !showForkNotice;
        if (showForkNotice) {
          const text = String(labels.versionForkNotice).replace(/\{(fork|upstreamRepo|upstream)\}/g, (_, key) => ({
            fork: fm.forkRepo || '',
            upstreamRepo: fm.upstreamRepo || '',
            upstream: fm.upstreamVersion || '',
          })[key]);
          setTxt(forkNoticeEl, text);
        }
      }
      const summaryBox = updGet('summary');
      const summaryList = updGet('summary-list');
      const summaryMap = u.update?.releaseSummary;
      const summaryItems = summaryMap && typeof summaryMap === 'object'
        ? (lang === 'zh-TW' ? (summaryMap['zh-TW'] || summaryMap.zh || summaryMap.default || summaryMap.en)
          : String(lang).startsWith('zh') ? (summaryMap.zh || summaryMap['zh-TW'] || summaryMap.default || summaryMap.en)
          : (summaryMap.en || summaryMap.default || summaryMap.zh || summaryMap['zh-TW'])) || []
        : [];
      const showSummary = Boolean(showUpdate && Array.isArray(summaryItems) && summaryItems.length > 0);
      if (summaryBox && summaryList) {
        summaryBox.hidden = !showSummary;
        if (showSummary) {
          const html = summaryItems.map(item => {
            const titlePart = item.title ? `<span class="dk-upd-item-title">${escapeHtml(item.title)}</span>` : '';
            const detailPart = item.detail ? `<span class="dk-upd-item-detail">${escapeHtml(item.detail)}</span>` : '';
            return `<li class="dk-upd-item">${titlePart}${detailPart}</li>`;
          }).join('');
          if (summaryList.innerHTML !== html) summaryList.innerHTML = html;
        }
      }
      const updateErrorMap = {
        busy: labels.versionUpdateBusy, timeout: labels.versionUpdateTimeout, releaseChanged: labels.versionUpdateChanged,
        releaseCheck: labels.versionUpdateRelease, download: labels.versionUpdateDownload, redirect: labels.versionUpdateRedirect,
        size: labels.versionUpdateSize, archive: labels.versionUpdateArchive, version: labels.versionUpdateArchive,
        incomplete: labels.versionUpdateArchive, notInstalled: labels.versionUpdateNotInstalled,
        permission: labels.versionUpdatePermission, locked: labels.versionUpdateLocked, pathConflict: labels.versionUpdatePathConflict,
        recovery: labels.versionUpdateRecovery, sidecar: labels.versionSidecar,
      };
      const installReason = install?.reason === 'rateLimit' ? rateLimitMsg(install.retryAt) : (updateErrorMap[install?.reason] || labels.versionUpdateInstall);
      const restored = install?.diagnostics?.restored === true ? ' ' + (labels.versionUpdateRestored || '') : '';
      const checkLimited = checkFailed && checkResult?.reason === 'rateLimit';
      const checkReason = checkLimited ? rateLimitMsg(checkResult.retryAt) : ({
        timeout: labels.versionTimeout, noRelease: labels.versionNoRelease,
        invalidRelease: labels.versionInvalidRelease, localVersion: labels.versionLocalMissing, sidecar: labels.versionSidecar,
        http: (labels.versionHttp || '').replace('{status}', checkResult?.httpStatus),
      }[checkResult?.reason] || labels.versionNetwork);
      setTxt(updGet('status'), checkFailed ? checkReason : installFailed ? installReason + restored : '');
      const updBtn = updGet('update');
      if (updBtn) {
        updBtn.hidden = !checkFailed && !['available', 'updating', 'error'].includes(uState);
        updBtn.disabled = busy;
        setTxt(updBtn, uState === 'updating' ? labels.versionUpdating : (checkFailed || installFailed) ? labels.versionRetry : labels.versionUpdate);
      }
      const relWrap = updGet('release-wrap');
      const relLink = updGet('release');
      const relFallback = updGet('release-fallback');
      const linkUrl = checkLimited ? (u.releasesUrl || '') : (uState === 'available' || installFailed) ? (u.update?.releaseUrl || '') : '';
      const inlineLink = Boolean(uState === 'available' && linkUrl);
      if (relWrap && relLink) {
        relWrap.hidden = !inlineLink;
        setTxt(relLink, 'Release');
        if (inlineLink) relLink.href = linkUrl;
        else relLink.removeAttribute('href');
      }
      if (relFallback) {
        const showFallback = Boolean(linkUrl && !inlineLink);
        relFallback.hidden = !showFallback;
        setTxt(relFallback, (checkLimited || installFailed) ? labels.versionUpdateManual : labels.versionRelease);
        if (showFallback) relFallback.href = linkUrl;
        else relFallback.removeAttribute('href');
      }
      const dismissBtn = updGet('dismiss');
      if (dismissBtn) {
        dismissBtn.disabled = busy || u.checking === true;
        dismissBtn.setAttribute('aria-label', uState === 'available' ? (labels.versionDismiss || 'Not now') : (labels.versionClose || 'Dismiss'));
      }
      const notifyBtn = updGet('notify');
      if (notifyBtn) {
        notifyBtn.disabled = busy;
        setTxt(updGet('notify-label'), labels.notifyUpdates || 'Update alerts');
        notifyBtn.title = labels.notifyUpdatesHelp || '';
        notifyBtn.dataset.active = String(u.notifyUpdates === true);
        notifyBtn.setAttribute('aria-pressed', String(u.notifyUpdates === true));
      }
      const checkBtn = updGet('check');
      if (checkBtn) {
        checkBtn.disabled = u.checking === true || busy;
        setTxt(checkBtn, labels[u.checking ? 'versionChecking' : 'versionCheck'] || 'Check updates');
      }
      const copyBtn = updGet('copy-diagnostics');
      const promptBtn = updGet('copy-prompt');
      if (copyBtn) { copyBtn.hidden = !installFailed; setTxt(copyBtn, labels.versionCopyDiagnostics || ''); }
      if (promptBtn) { promptBtn.hidden = !installFailed; setTxt(promptBtn, labels.versionCopyPrompt || ''); }
      const installKey = install ? JSON.stringify(install) : '';
      if (uUi && (!installFailed || uUi.copiedInstallKey !== installKey)) uUi.copyState = '';
      root._renderUpdateCopy = (manualText) => {
        const copyStatus = updGet('copy-status');
        const diagField = updGet('diagnostics');
        const st = uUi?.copyState || '';
        const copiedMsg = uUi?.copyKind === 'prompt' ? labels.versionPromptCopied : labels.versionDiagnosticsCopied;
        setTxt(copyStatus, st === 'copied' ? (copiedMsg || '') : st === 'manual' ? (labels.versionDiagnosticsManual || '') : '');
        if (diagField) {
          diagField.hidden = st !== 'manual';
          if (diagField.hidden) diagField.value = '';
          else if (typeof manualText === 'string') {
            diagField.value = manualText;
            diagField.focus();
            diagField.select();
          }
        }
      };
      root._renderUpdateCopy();
    }
  }
  const metricsRow = root.querySelector('.dk-vscode-row');
  if (!childAnchor) {
    if (metricsRow) {
      const visible = Array.from(metricsRow.children).some(el => !el.hidden);
      metricsRow.style.display = visible ? 'flex' : 'none';
      metricsRow.hidden = !visible;
      host.toggleAttribute('data-agy-metrics-row', visible);
    }
    const anyVisible = Array.from(root.children).some(el => el.tagName !== 'STYLE' && !el.hidden);
    host.hidden = !anyVisible;
    host.style.display = host.hidden ? 'none' : 'contents';
  }
  if (root._pinnedGroup?.hidden || root._pinnedGroup?.querySelector('.dk-pop')?.hidden) root._closePinned();
  root._refreshCacheTooltip = () => {
    root.querySelector('[data-el="rowCacheHit"]').title = presentation.cacheTooltip(d.cache, labels, Date.now(), d.prefs);
  };
  root._refreshCacheTooltip();
  const ctxPop = root.querySelector('.dk-ctx-pop');
  presentation.renderGeneration(ctxPop, d.generation, labels, d.prefs, { avgTps: d.avgTps, tpsStdDev: d.tpsStdDev, measuredRequests: d.measuredSpeedRequests });
  presentation.renderTurnMetrics(root, d.turnMetrics, labels, d.prefs);
  presentation.renderConversationUsage(ctxPop, d.conversationUsage, labels, d.prefs);
  // A child can execute again without changing either the URL or transcript.
  // Activity and the last completed request's speed are independent signals.
  const turnKey = location.pathname + ':' + ((childAnchor && !sideFooter ? d.turnSpeed?.executionId : d.turnSpeed?.userStepIndex) ?? 'none');
  const requestIndex = d.turnSpeed?.generation?.requestIndex ?? null;
  const speedValue = pillSpeed.querySelector('[data-generation="speed"]');
  const speedText = hasSpeed ? tps.toFixed(1) + ' tok/s' : '—';
  if (speedValue.textContent !== speedText) speedValue.textContent = speedText;
  let activity = root._speedActivity;
  if (!activity || activity.turnKey !== turnKey) {
    activity = root._speedActivity = { turnKey, running: false, requestIndex: null, coolUntil: 0 };
  }
  if (running) activity.coolUntil = 0;
  else if (activity.running) activity.coolUntil = now + 15000;
  else if (requestIndex !== null && requestIndex !== activity.requestIndex) {
    // Use response completion time, not unrelated tool activity.
    const recordedAt = d.turnSpeed?.completedAtMs || 0;
    if (recordedAt > 0 && recordedAt <= now) activity.coolUntil = Math.max(activity.coolUntil, recordedAt + 15000);
  }
  activity.running = running;
  activity.requestIndex = requestIndex;
  if (motionEnabled && !pillSpeed.hidden) {
    pillSpeed.dataset.motion = running ? 'active' : activity.coolUntil > now ? 'recent' : 'idle';
    pillSpeed.dataset.tier = hasSpeed ? (tps >= 25 ? 'green' : tps >= 10 ? 'yellow' : 'red') : 'unknown';
  } else {
    pillSpeed.removeAttribute('data-motion');
    pillSpeed.removeAttribute('data-tier');
  }
  for (const node of [contextPill, ...contextPill.querySelectorAll('[title]')]) node.removeAttribute('title');
  const quotaPill = root.querySelector('[data-el="grpQuota"] .dk-pill');
  quotaPill.setAttribute('aria-label', [labels.quota, d.staleNote].filter(Boolean).join(' · '));
  quotaPill.toggleAttribute('data-stale', !!d.staleNote);

  const setK = (k, val) => {
    const el = root.querySelector(`[data-k="${k}"]`);
    if (el && el.textContent !== val) el.textContent = val;
  };

  if (grpGit && d.git) {
    const { ref, path, worktree, detached } = d.git;
    const label = detached ? labels.gitCommit : labels.gitBranch;
    setK('gitName', detached ? ref.slice(0, 8) : ref);
    setK('gitLabel', label);
    setK('gitKind', worktree ? labels.gitWorktree : labels.gitLocal);
    setK('gitRef', ref);
    setK('gitPath', path);
    grpGit.querySelector('.dk-pill').setAttribute('aria-label', label + ' ' + ref);
    for (const button of grpGit.querySelectorAll('.dk-git-copy')) button.title = labels.gitCopy;
  }
  setK('pillCtx', childTurnOnly ? labels.turnLabel : d.pillCtx);
  setK('pillCacheHitPct', d.valCacheHit);
  setK('usedPctText', d.pillCtx);
  setK('usedFrac', presentation.compactionPrefix(d.compactionCount, labels, d.prefs) + d.usedFrac);
  setK('valCacheHit', d.valCacheHit);
  setK('valCacheHitK', d.valCacheHitK || '');
  setK('valTurn0K', d.valTurn0K);
  setK('valReadK', d.valReadK);
  setK('valThinkK', d.valThinkK);
  setK('valOutK', d.valOutK);
  setK('valTurn0Pct', d.valTurn0Pct);
  setK('valReadPct', d.valReadPct);
  setK('valThinkPct', d.valThinkPct);
  setK('valOutPct', d.valOutPct);

  // Match active model to quota pills
  root._deckQuotas = d;
  // Reveals reserve their final width before fitting the footer. Animating layout
  // width from zero lets the fit check pass too early and overlap native buttons.
  // Leaving items may shrink; they never need more room than the fitted layout.
  const motion = (key, el, restore) => {
    const state = root._motionPrev || (root._motionPrev = {});
    // Still collapsing: a later re-render hiding it again must not cut the animation short.
    if (el._leaving) {
      if (el.hidden) { el.hidden = false; return; }
      el._leaving.cancel(); el._leaving = null;
    }
    const visible = !el.hidden;
    const text = el.textContent;
    const width = visible ? el.getBoundingClientRect().width : 0;
    const p = state[key];
    state[key] = { visible, text, width };
    if (!p || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (visible === p.visible && (!visible || text === p.text)) return;
    for (const a of el.getAnimations()) a.cancel();
    const gap = parseFloat(getComputedStyle(el.parentElement).columnGap) || 0;
    // Cancel the gap on the side that has a neighbour, so a leading item doesn't slide outside its capsule.
    const prevSib = el.previousElementSibling;
    const side = prevSib && !prevSib.hidden && getComputedStyle(prevSib).display !== 'none' ? 'marginLeft' : 'marginRight';
    const box = (w, o, m) => ({ overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: w + 'px', minWidth: Math.min(w, width || w) + 'px', opacity: o, [side]: m + 'px' });
    const timing = { duration: 220, easing: 'ease' };
    if (visible && !p.visible) {
      el.animate([{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0)' }], timing);
    } else if (!visible && p.visible) {
      el.hidden = false;
      restore?.(p.text); // collapse what was shown, not the cleared value
      const out = el.animate([{ ...box(p.width, 1, 0), minWidth: '0px' }, { ...box(0, 0, -gap), minWidth: '0px' }], { ...timing, fill: 'forwards' });
      el._leaving = out;
      out.onfinish = () => { el._leaving = null; el.hidden = true; out.cancel(); root._scheduleLayout?.(); };
    } else if (Math.abs(width - p.width) > 0.5) {
      el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 180, easing: 'ease' });
    }
  };
  const applyModelQuota = () => {
    let mt = '';
    for (const child of (sideFooter || footerLeft).children) {
      if (child !== host && child.textContent) {
        mt += ' ' + child.textContent.trim();
      }
    }
    mt = mt.trim().toLowerCase();
    const q = root._deckQuotas || d;
    const groups = q.quotaSummaryGroups || [];

    let matched = null;
    // 1. Match specific non-generic group titles (e.g. "Gemini 4 Argon", "Gemini 4 Carbon", "Claude and GPT models")
    for (const g of groups) {
      if (g.title === 'Gemini') continue;
      if (
        (g.rawName.includes('claude') || g.rawName.includes('gpt')) &&
        (mt.includes('claude') || mt.includes('sonnet') || mt.includes('opus') || mt.includes('gpt'))
      ) {
        matched = g;
        break;
      }
      const tokens = g.rawName
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 3 && !['gemini', 'model', 'models', 'and', 'the', 'for'].includes(t));
      if (tokens.some((t) => mt.includes(t))) {
        matched = g;
        break;
      }
    }

    // 2. Match explicit "Models within this group: ..." description list
    if (!matched) {
      const modelKeys = ['carbon', 'argon', 'hydrogen', 'flash', 'claude', 'sonnet', 'opus', 'gpt'];
      const activeKeys = modelKeys.filter((k) => mt.includes(k));
      if (activeKeys.length > 0) {
        matched = groups.find((g) => activeKeys.some((k) => g.modelsInGroup && g.modelsInGroup.includes(k))) || null;
      }
    }

    // 3. Fallback to main Gemini group (handles Ultra where Argon is part of Gemini Models)
    if (!matched) {
      matched = groups.find((g) => g.title === 'Gemini') || groups[0] || null;
    }
    for (const group of root.querySelectorAll('.dk-q-group')) {
      group.dataset.active = group.dataset.pool === matched?.rawName ? 'true' : 'false';
    }

    const q5hVal = matched ? matched.q5h || '--%' : '--%';
    const qWkVal = matched ? matched.qWk || '--%' : '--%';
    setK('pill5h', q5hVal);
    setK('pillWk', qWkVal);
    const hideAbsent = q.prefs?.hideUnavailableQuota === true;
    const pair5h = root.querySelector('[data-el="pair5h"]');
    const pairWk = root.querySelector('[data-el="pairWk"]');
    pair5h.hidden = hideAbsent && q5hVal === '--%' && qWkVal !== '--%';
    pairWk.hidden = hideAbsent && qWkVal === '--%' && q5hVal !== '--%';
    motion('pair5h', pair5h);
    motion('pairWk', pairWk);
    root.dataset.preferWkOnly = q5hVal === '--%' && qWkVal !== '--%' ? '1' : '0';
    return mt;
  };
  root._applyModelQuota = applyModelQuota;
  const modelText = childAnchor ? '' : applyModelQuota();

  const getNativeVisualInfo = (el) => {
    let maxR = -Infinity;
    let svgClipped = false;
    const walk = (node, parentClip) => {
      const cs = getComputedStyle(node);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      if (cs.display === 'contents') {
        for (const child of node.children) walk(child, parentClip);
        return;
      }
      if (node.hasAttribute?.('data-deck-model-bubble')) {
        const r = node.getBoundingClientRect();
        if (r.width > 0 || r.height > 0) {
          const visR = Math.min(r.right, parentClip);
          if (visR > maxR) maxR = visR;
        }
        return;
      }
      const tag = node.tagName ? node.tagName.toLowerCase() : '';
      const r = node.getBoundingClientRect();
      if (r.width > 0 || r.height > 0) {
        if (tag === 'svg') {
          if (parentClip < Infinity && r.width > 0 && r.right > parentClip + 1) {
            svgClipped = true;
          }
          const visR = Math.min(r.right, parentClip);
          if (visR > maxR) maxR = visR;
          return;
        }
        const visR = Math.min(r.right, parentClip);
        if (visR > maxR) maxR = visR;
        const ownClip = cs.overflowX === 'hidden' || cs.overflowX === 'clip' ? r.right : Infinity;
        const nextClip = Math.min(parentClip, ownClip);
        if (cs.overflowX === 'visible' && node.scrollWidth > node.clientWidth + 1) {
          const overflowR = Math.min(r.left + node.scrollWidth, parentClip);
          if (overflowR > maxR) maxR = overflowR;
        }
        for (const child of node.children) walk(child, nextClip);
      } else {
        for (const child of node.children) walk(child, parentClip);
      }
    };
    walk(el, Infinity);
    return { maxR, svgClipped };
  };

  const isClippedEl = (el) => {
    if (el instanceof SVGElement) return false;
    if (el.closest('[data-deck-model-bubble]')) return false;
    const overflow = getComputedStyle(el).overflowX;
    if (overflow !== 'hidden' && overflow !== 'clip') return false;
    if (el.scrollWidth <= el.clientWidth + 2) return false;
    const r = el.getBoundingClientRect();
    return r.height > 0 && el.getClientRects().length > 0;
  };

  const adjustLayout = () => {
    if (root._adjustingLayout) return;
    root._adjustingLayout = true;
    try {
    const footer = footerLeft.parentElement;
    if (!footer || footer.getBoundingClientRect().width <= 0) return;
    root._modelPicker?.setBubble(true);
    if (metricsRow) {
      // The picker still shares its own row with the native add, voice and send controls.
      const picker = root.querySelector('[data-el="modelPicker"]');
      const caption = picker?.querySelector('.dk-mp-text');
      if (caption) {
        const prefix = caption.querySelector('.dk-mp-prefix');
        if (prefix) prefix.hidden = false;
        picker.removeAttribute('data-compact-effort');
        if (caption.scrollWidth > caption.clientWidth) {
          if (prefix) prefix.hidden = true;
          if (caption.scrollWidth > caption.clientWidth) picker.setAttribute('data-compact-effort', '');
          picker.title = caption.textContent.trim();
        } else picker.removeAttribute('title');
      }
      const steps = ['dk-hide-cache-hit', 'dk-hide-speed', 'dk-hide-usage', 'dk-hide-error-label',
        'dk-hide-update-label', root.dataset.preferWkOnly === '1' ? 'dk-hide-5h' : 'dk-hide-wk',
        'dk-hide-qval', 'dk-hide-cval'];
      root.classList.remove(...steps, 'dk-hide-5h', 'dk-hide-wk');
      for (const cls of steps) {
        if (metricsRow.scrollWidth <= metricsRow.clientWidth + 1) break;
        root.classList.add(cls);
      }
      return;
    }
    const visible = el => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
    };
    const children = Array.from(footerLeft.children);
    const nativeChildren = children.slice(0, children.indexOf(host)).filter(el => visible(el) || el.classList.contains('dk-model-squeezed'));
    const modelTargets = nativeChildren.filter((c) => c.textContent && c.textContent.trim().length > 0 && !c.hasAttribute('data-deck-model-bubble') && !c.querySelector('[data-deck-model-bubble]'));
    const turbo = footer.querySelector('[data-testid="permissions-selector-trigger"]');
    if (root._turboTarget && root._turboTarget !== turbo) root._turboTarget.removeAttribute('data-deck-turbo-collapsed');
    root._turboTarget = turbo;

    const isNativeSqueezed = () => {
      for (const c of nativeChildren) {
        if (isClippedEl(c)) return true;
        for (const node of c.querySelectorAll('*')) {
          if (isClippedEl(node)) return true;
        }
      }
      return false;
    };

    const syncSqueezeClasses = (compress) => {
      footerLeft.classList.toggle('dk-fl-squeezed', !!compress);
      for (const mt of modelTargets) {
        mt.classList.toggle('dk-model-squeezed', !!compress);
        mt.classList.toggle('dk-model-squeezed-hard', compress === 'hard');
        if (!compress) {
          mt.classList.remove('dk-squeeze-box', 'dk-squeeze-item');
          for (const el of mt.querySelectorAll('.dk-squeeze-box, .dk-squeeze-item')) {
            el.classList.remove('dk-squeeze-box', 'dk-squeeze-item');
          }
          continue;
        }
        const tag = (el) => {
          const txt = el.textContent ? el.textContent.trim() : '';
          if (!txt) {
            el.classList.remove('dk-squeeze-box', 'dk-squeeze-item');
            return;
          }
          const isBoxOrLong = el.children.length > 0 || txt.length > 5;
          el.classList.toggle('dk-squeeze-box', isBoxOrLong);
          el.classList.toggle('dk-squeeze-item', !isBoxOrLong);
        };
        tag(mt);
        for (const el of mt.querySelectorAll('div, span, button, a, p, label')) tag(el);
      }
    };

    const compactCls = root.dataset.preferWkOnly === '1' ? 'dk-hide-5h' : 'dk-hide-wk';
    const modeClasses = ['dk-hide-speed', 'dk-hide-usage', 'dk-hide-wk', 'dk-hide-5h', 'dk-hide-qval', 'dk-hide-cval', 'dk-hide-quota', 'dk-hide-error-label', 'dk-hide-update-label', 'dk-hide-ctx', 'dk-hide-all'];
    const terse = [compactCls, 'dk-hide-usage', 'dk-hide-qval', 'dk-hide-error-label', 'dk-hide-update-label', 'dk-hide-cval'];
    const gitSteps = grpGit && !grpGit.hidden ? ['short', 'icon', 'hidden'] : [];
    const modes = [
      { classes: [], compress: '' },
      ...gitSteps.map(git => ({ classes: [], compress: '', git })),
      ...(showPillCacheHit ? [{ classes: [], compress: '' }] : []),
      // After dropping the cache rate, collapse the native Turbo selector to its shield.
      // Keep it collapsed through ALL capsule stages, never alternate priorities.
      ...(turbo ? [{ classes: [], compress: '' }] : []),
      { classes: ['dk-hide-speed'], compress: '' },
      ...(showUsageCapsule ? [{ classes: ['dk-hide-usage'], compress: '' }] : []),
      ...((alerts.visible || updateCapsuleVisible) ? [{ classes: ['dk-hide-usage', 'dk-hide-error-label', 'dk-hide-update-label'], compress: '' }] : []),
      { classes: [compactCls, 'dk-hide-usage', 'dk-hide-error-label', 'dk-hide-update-label'], compress: '' },
      { classes: [compactCls, 'dk-hide-usage', 'dk-hide-qval', 'dk-hide-error-label', 'dk-hide-update-label'], compress: '' },
      { classes: terse, compress: '' },
      { classes: terse, compress: 'soft' },
      { classes: terse, compress: 'hard' },
      { classes: ['dk-hide-usage', 'dk-hide-cval', 'dk-hide-quota', 'dk-hide-error-label', 'dk-hide-update-label'], compress: 'hard' },
      ...((alerts.visible || updateCapsuleVisible) ? [{ classes: ['dk-hide-usage', 'dk-hide-ctx', 'dk-hide-quota', 'dk-hide-error-label', 'dk-hide-update-label'], compress: 'hard' }] : []),
      { classes: ['dk-hide-all'], compress: '' },
    ];

    for (const [modeIndex, mode] of modes.entries()) {
      if (gitSteps.length) root.dataset.gitFit = mode.git || (modeIndex ? 'hidden' : 'full');
      const step = modeIndex - gitSteps.length;
      root.classList.toggle('dk-hide-cache-hit', showPillCacheHit && step > 0);
      if (turbo) {
        if (step > (showPillCacheHit ? 1 : 0)) turbo.setAttribute('data-deck-turbo-collapsed', 'true');
        else turbo.removeAttribute('data-deck-turbo-collapsed');
      }
      const classes = mode.classes.length > 0 && !mode.classes.includes('dk-hide-speed') ? ['dk-hide-speed', ...mode.classes] : mode.classes;
      for (const cls of modeClasses) {
        root.classList.toggle(cls, classes.includes(cls));
      }
      syncSqueezeClasses(mode.compress);
      if (mode.classes.includes('dk-hide-all')) break;

      const rootRect = root.getBoundingClientRect();
      if (rootRect.width <= 0) continue;

      const rightControls = footer
        ? Array.from(footer.children).filter((el) => {
            if (el === footerLeft || !visible(el) || !(el.textContent.trim() || el.querySelector('button, svg, img, input, a, [role="button"]'))) return false;
            const rect = el.getBoundingClientRect();
            const left = footerLeft.getBoundingClientRect();
            return rect.bottom > left.top + 2 && rect.top < left.bottom - 2;
          })
        : [];
      const rightMinLeft =
        rightControls.length > 0
          ? Math.min(...rightControls.map((el) => el.getBoundingClientRect().left))
          : Infinity;
      const footerCs = footer ? getComputedStyle(footer) : null;
      const footerRightEdge = footer
        ? footer.getBoundingClientRect().right - (parseFloat(footerCs.paddingRight) || 0)
        : Infinity;
      const flCs = getComputedStyle(footerLeft);
      const flClipRight = flCs.overflowX !== 'visible' ? footerLeft.getBoundingClientRect().right + 1 : Infinity;
      const minRightBound = Math.min(rightMinLeft, footerRightEdge, flClipRight);

      let nativeMaxRight = -Infinity;
      let anySvgClipped = false;
      for (const c of nativeChildren) {
        const info = getNativeVisualInfo(c);
        if (info.maxR > nativeMaxRight) nativeMaxRight = info.maxR;
        if (info.svgClipped) anySvgClipped = true;
      }

      const fitsRight =
        rootRect.right <= rightMinLeft - 4 &&
        rootRect.right <= footerRightEdge + 1 &&
        rootRect.right <= flClipRight;
      const fitsLeft = nativeMaxRight === -Infinity || rootRect.left >= nativeMaxRight - 0.5;
      const crowdedModel = !mode.compress && minRightBound - rootRect.right < 24 && isNativeSqueezed();
      if (fitsRight && fitsLeft && !(mode.compress && anySvgClipped) && !crowdedModel) break;
    }
    if (root.dataset.gitFit === 'hidden' && root._pinnedGroup === grpGit) root._closePinned();
    if (root.classList.contains('dk-hide-all')) root._modelPicker?.setBubble(false);
    } finally {
      root._adjustingLayout = false;
    }
  };
  root._adjustLayout = () => {
    if (childAnchor) {
      root.classList.remove('dk-hide-all', 'dk-hide-speed', 'dk-hide-cache-hit');
      const model = root.querySelector('[data-el="childModel"]');
      // Allow a readable ellipsis, but don't show a sliver of the model or
      // clip the non-shrinking pills when the host splits the sidebar again.
      const overflows = () => root.scrollWidth > root.clientWidth + 1 ||
        (!model.hidden && model.clientWidth < Math.min(24, model.scrollWidth));
      if (showPillCacheHit && !host.hidden) {
        const nativeModel = sideFooter.querySelector('[data-testid="model-selector-trigger"]');
        const row = sideFooter.parentElement;
        const clipsModel = nativeModel && [nativeModel, ...nativeModel.querySelectorAll('*')].some(isClippedEl);
        const intrudesOnRight = root.getBoundingClientRect().right > sideFooter.getBoundingClientRect().right + 1;
        if (overflows() || clipsModel || intrudesOnRight || row.scrollWidth > row.clientWidth + 1) {
          root.classList.add('dk-hide-cache-hit');
        }
      }
      if (!host.hidden && overflows() && showPillSpeed && (!childContext.hidden || !model.hidden || alerts.visible)) {
        root.classList.add('dk-hide-speed');
      }
      if (!host.hidden && overflows()) {
        root._closePinned();
        root.classList.add('dk-hide-all');
      }
    } else adjustLayout();
    const contextLabel = childTurnOnly ? labels.turnMetrics : labels.context;
    const cacheVisible = showPillCacheHit && !root.classList.contains('dk-hide-cache-hit');
    contextPill.setAttribute('aria-label', cacheVisible ? `${contextLabel}, ${labels.cacheHitRate} ${d.valCacheHit}` : contextLabel);
    root._layoutPopovers();
  };
  root._scheduleLayout = () => {
    if (root._layoutRaf) return;
    root._layoutRaf = requestAnimationFrame(() => {
      root._layoutRaf = 0;
      if (root.isConnected) root._adjustLayout();
    });
  };

  if (root._observedFooterLeft !== footerLeft) {
    if (root._observedFooterLeft) clearFooterLayout(root);
    if (root._modelObserver) root._modelObserver.disconnect();
    if (root._resizeObserver) root._resizeObserver.disconnect();
    root._observedFooterLeft = footerLeft;

    const obs = new MutationObserver((mutations) => {
      if (mutations.every((m) => root.contains(m.target))) return;
      const lateLegacy = document.getElementById('deck-metrics-strip');
      if (lateLegacy) {
        release(lateLegacy);
        lateLegacy.remove();
        if (globalThis.__agyCapsuleDeck) window.__deckOwnerTs = globalThis.__agyCapsuleDeck.owner;
      }
      root._modelPicker?.sync?.();
      if (root._applyModelQuota) root._applyModelQuota();
      root._scheduleLayout?.();
    });
    if (!childAnchor) {
      obs.observe(footerLeft, { subtree: true, characterData: true, childList: true });
      root._modelObserver = obs;
    }

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        root._scheduleLayout?.();
      });
      if (footerLeft.parentElement) ro.observe(footerLeft.parentElement);
      ro.observe(footerLeft);
      root._resizeObserver = ro;
    }
  }

  // Update progress bar & cache cooling indicator
  const segRead = root.querySelector('[data-el="segRead"]');
  const segOut = root.querySelector('[data-el="segOut"]');
  const segThink = root.querySelector('[data-el="segThink"]');
  const segTurn0 = root.querySelector('[data-el="segTurn0"]');
  const dotCached = root.querySelector('[data-el="dotCached"]');
  const ctxIconSvg = root.querySelector('[data-el="ctxIconSvg"]');

  if (segRead) segRead.style.width = d.segReadW;
  if (segOut) segOut.style.width = d.segOutW;
  if (segThink) segThink.style.width = d.segThinkW;
  if (segTurn0) segTurn0.style.width = d.segTurn0W;
  root.querySelector('[data-el="segEstimate"]').style.width = d.segEstimateW;
  if (ctxIconSvg) ctxIconSvg.style.color = d.contextEstimated ? '' : d.ctxIconColor || '';
  if (dotCached && dotCached.innerHTML !== d.cacheIconSvg) {
    dotCached.innerHTML = d.cacheIconSvg;
  }
  const cacheMeter = root.querySelector('[data-el="cacheMeter"]');
  const cacheMeterFill = root.querySelector('[data-el="cacheMeterFill"]');
  if (cacheMeter && cacheMeterFill) {
    cacheMeter.hidden = d.cacheIndicator !== 'bar';
    if (!cacheMeter.hidden) {
      cacheMeterFill.style.width = d.cacheProgressPct || '0%';
      cacheMeterFill.style.backgroundColor = d.cacheProgressColor || '';
    }
  }
  const valCacheHitEl = root.querySelector('[data-el="valCacheHitEl"]');
  if (valCacheHitEl) {
    valCacheHitEl.style.color = d.cacheValColor;
    valCacheHitEl.style.textDecoration = d.cacheValDeco;
    valCacheHitEl.style.opacity = d.cacheValOp;
  }
  const valCacheHitKEl = root.querySelector('[data-k="valCacheHitK"]');
  if (valCacheHitKEl) {
    valCacheHitKEl.style.color = d.cacheValColor;
  }

  // The child value must clear immediately rather than animate old execution text out.
  if (!childAnchor) motion('speed', pillSpeed, text => { speedValue.textContent = text.trim(); });
  motion('error', root.querySelector('[data-el="grpError"]'));

  // Update Quota Popover HTML
  const quotaPop = root.querySelector('[data-el="quotaPop"]');
  if (quotaPop && quotaPop.innerHTML !== d.quotaHtml) {
    quotaPop.innerHTML = d.quotaHtml;
  }
  presentation.apply(root, d.prefs);
  host.dataset.panelShadow = root.dataset.panelShadow || 'rich';
  host.dataset.panelAnimation = root.dataset.panelAnimation || 'fast';
  if (!childAnchor || sideFooter) applyModelQuota();

  root._fitPanelHeights = () => {
    // Only visible capsules participate in matched panel height.
    const errorPop = root.querySelector('.dk-error-pop');
    const contextPop = root.querySelector('.dk-ctx-pop');
    const pops = contextPop.closest('.dk-grp').hidden ? [] : [contextPop];
    if (!pops.length) contextPop.style.height = '';
    if (!quotaPop.closest('.dk-grp').hidden) pops.push(quotaPop);
    else quotaPop.style.height = '';
    if (errorPop && !errorPop.closest('.dk-grp').hidden) pops.push(errorPop);
    else if (errorPop) errorPop.style.height = '';
    if (root.dataset.panelLayout !== 'matched') {
      for (const pop of pops) pop.style.height = '';
      root._heightKey = '';
      return;
    }
    const key = JSON.stringify(d.prefs) + pops.map(pop => pop.textContent).join('|') + root.style.getPropertyValue('--dk-pop-max-width');
    if (key === root._heightKey) return;
    const previous = pops.map(pop => ({ display: pop.style.display, visibility: pop.style.visibility }));
    root.dataset.panelLayout = 'natural';
    for (const pop of pops) { pop.style.height = ''; pop.style.display = 'block'; pop.style.visibility = 'hidden'; }
    const heights = pops.map(pop => pop.getBoundingClientRect().height);
    root.dataset.panelLayout = 'matched';
    for (const [index, pop] of pops.entries()) {
      pop.style.display = previous[index].display;
      pop.style.visibility = previous[index].visibility;
      if (heights.every(height => height > 0)) pop.style.height = Math.max(...heights) + 'px';
    }
    if (heights.every(height => height > 0)) root._heightKey = key;
  };
  root._adjustLayout();

  return 'ok:' + modelText;
}

function toView(d) {
  const ctx = contextBreakdown(d);
  const cache = cacheView(d, d.prefs);
  const { iconSvg: cacheIconSvg, valColor: cacheValColor, valDeco: cacheValDeco, valOp: cacheValOp, text: valCacheHit, countdown: valCacheHitK, ctxIconColor, indicator: cacheIndicator, progressPct: cacheProgressPct, progressColor: cacheProgressColor } = cache;

  const quotaGroups = d.subagent && !d.subagent.side ? [] : quotaView(d.quotaGroups, d.prefs);
  const quotaSummaryGroups = quotaGroups.map(({ title, rawName, modelsInGroup, q5h, qWk }) => ({ title, rawName, modelsInGroup, q5h, qWk }));
  const useBar = appearance(d.prefs).quotaIndicator === 'bar';
  let quotaHtml = '<div class="dk-panel-content">';
  if (d.prefs?.showGeminiResets && quotaGroups.length) {
    const lang = ['en', 'zh-CN', 'zh-TW'].includes(d.prefs.language) ? d.prefs.language :
      globalThis.__agyCapsulePresentation?.systemLocale(d.prefs) || 'en';
    quotaHtml += resetHeader(d.geminiResets, lang, escapeHtml, Date.now(), d.prefs.showGeminiResetsSource);
  }
  const staleNote = quotaStaleNote(d.quotaStaleAt, d.prefs, d.quotaPaused === true);
  if (staleNote) quotaHtml += '<small>' + escapeHtml(staleNote) + '</small>';
  for (const g of quotaGroups) {
    quotaHtml += '<div class="dk-q-group" data-pool="' + escapeHtml(g.rawName) + '">';
    quotaHtml += '<div class="dk-q-title">' + escapeHtml(g.title) + '<span class="dk-q-active" style="color:' + g.activeColor + '" aria-hidden="true"></span></div>';
    for (const b of g.buckets) {
      quotaHtml += '<div class="dk-q-row" data-quota-tooltip="' + escapeHtml(JSON.stringify(b.tooltip)) + '">';
      const indicator = useBar
        ? '<span class="dk-q-meter"><span style="width:' + b.barWidth + '%;background:' + b.color + '"></span></span>'
        : makeRingSvg(b.remainingFraction);
      quotaHtml += '  <span class="dk-q-label"' + (b.labelKey ? ' data-i18n="' + b.labelKey + '"' : '') + '>' + escapeHtml(b.label) + '</span>';
      quotaHtml += '  <span class="dk-q-right"><span class="dk-q-pct notranslate" translate="no">' + b.pctLeft + '%</span>' + indicator + '</span>';
      quotaHtml += '  <span class="dk-q-mid notranslate" translate="no">' + escapeHtml(b.resetShort) + '</span>';
      quotaHtml += '</div>';
    }
    quotaHtml += '</div>';
  }

  quotaHtml += '</div>';
  return {
    subagent: d.subagent,
    hasContext: Number.isFinite(ctx.ctx) && ctx.ctx > 0 && Number.isFinite(ctx.maxCtx) && ctx.maxCtx > 0,
    contextEstimated: ctx.estimated,
    prefs: d.prefs || { language: 'en' },
    git: d.prefs?.showGitBranch && !d.subagent ? d.git : null,
    requestTimingAvailable: d.requestTimingAvailable !== false,
    generation: d.requestTimingAvailable === false ? null : (d.generation || null),
    avgTps: d.avgTps ?? null,
    tpsStdDev: d.tpsStdDev ?? null,
    measuredSpeedRequests: d.measuredSpeedRequests || 0,
    compactionCount: d.compactionCount || 0,
    conversationUsage: d.conversationUsage || null,
    turnSpeed: d.turnSpeed || null,
    turnQueue: d.turnQueue || null,
    turnMetrics: d.turnMetrics || null,
    subagentAlerts: d.subagentAlerts || null,
    requestError: d.requestError || { kind: 'none' },
    cloudPaygo: d.cloudPaygo === true,
    hideQuota: d.hideQuota === true,
    cache: { contextTokens: d.contextTokens, cachedIn: d.cachedIn, lastStepEpochMs: d.lastStepEpochMs || 0 },
    contextData: { contextTokens: d.contextTokens, maxContextTokens: d.maxContextTokens, cachedIn: d.cachedIn, uncachedIn: d.uncachedIn, turn0Tokens: d.turn0Tokens, totalOutputTokens: d.totalOutputTokens, totalThinkingTokens: d.totalThinkingTokens, contextEstimate: d.contextEstimate },
    pillCtx: d.contextPending ? '--%' : ctx.usedPct,
    ctxIconColor,
    usedPctText: ctx.usedPct + ' used',
    usedFrac: ctx.usedFrac,
    segReadW: ctx.segReadW,
    segOutW: ctx.segOutW,
    segThinkW: ctx.segThinkW,
    segTurn0W: ctx.segTurn0W,
    segEstimateW: ctx.segEstimateW,
    cacheIndicator,
    cacheProgressPct,
    cacheProgressColor,
    cacheIconSvg,
    cacheValColor,
    cacheValDeco,
    cacheValOp,
    valCacheHit,
    valCacheHitK,
    valTurn0Pct: ctx.turn0Pct,
    valTurn0K: ctx.turn0K,
    valReadPct: ctx.readPct,
    valReadK: ctx.readK,
    valThinkPct: ctx.thinkPct,
    valThinkK: ctx.thinkK,
    valOutPct: ctx.outPct,
    valOutK: ctx.outK,
    valRead: ctx.readPct + ' · ' + ctx.readK,
    valOut: ctx.outPct + ' · ' + ctx.outK,
    valThink: ctx.thinkPct + ' · ' + ctx.thinkK,
    valTurn0: ctx.turn0Pct + ' · ' + ctx.turn0K,
    quotaSummaryGroups,
    staleNote, quotaHtml,
    usageData: d.usageData ?? null,
    usageQuotaHistoryEnabled: d.usageQuotaHistoryEnabled === true,
    usageQuotaData: d.usageQuotaData ?? null,
    updateState: d.updateState ?? null,
    instanceTs: INSTANCE_TS,
  };
}

// The IDE's model selector already has an authenticated quota client. Keep
// that client in its own renderer and retain only the displayed quota fields.
export function createQuotaSnapshot(now = Date.now) {
  let last = null;
  return {
    observe(sample) {
      if (sample && Array.isArray(sample.groups) && Number.isFinite(sample.at)) {
        last = { ...sample, stale: Boolean(sample.stale), paused: Boolean(sample.paused) }; // An authoritative empty list clears any former paid quotas.
      } else if (sample && sample.paused) {
        last = last
          ? { ...last, stale: true, paused: true }
          : { groups: [], at: 0, billingMode: 'unknown', stale: true, paused: true };
      } else if (last) {
        last = { ...last, stale: true, paused: Boolean(sample?.paused) };
      }
    },
    read() {
      if (!last) return null;
      if (last.paused) return { ...last, stale: true, paused: true };
      // With 60s +/- 15s jitter and background pause, do not drop valid data
      // after 2 minutes; only mark stale on explicit errors or prolonged age.
      if (last.at > 0 && now() - last.at >= 10 * 60_000) return { ...last, stale: true };
      return last;
    },
  };
}

export async function readComposerQuota(footer) {
  const button = footer.querySelector('button[data-testid="model-selector-trigger"]');
  const key = button && Object.keys(button).find(k => k.startsWith('__reactFiber$'));
  let client;
  for (let f = key && button[key]; f && !client; f = f.return) {
    const props = f.memoizedProps;
    const candidates = [props?.value, props];
    for (let dep = f.dependencies?.firstContext; dep; dep = dep.next) candidates.push(dep.memoizedValue);
    client = candidates.find(v => typeof v?.retrieveUserQuotaSummary === 'function');
    // The VS Code sidebar now provides quota access through the shared core.
    client ??= candidates.find(v => typeof v?.core?.cloudCodeService?.retrieveUserQuotaSummary === 'function')?.core.cloudCodeService;
  }
  if (!client) return null;
  let timer;
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('quota timeout')), 6000); });
  let reply;
  try { reply = await Promise.race([client.retrieveUserQuotaSummary(), timeout]); }
  finally { clearTimeout(timer); }
  const groups = reply?.response?.groups ?? reply?.groups;
  if (!Array.isArray(groups)) return null;
  const measured = groups.flatMap(g => {
    const buckets = (g.buckets || []).flatMap(b => {
      if (!['5h', 'weekly'].includes(b.window)) return [];
      const fraction = b.remaining?.case === 'remainingFraction' ? b.remaining.value : b.remainingFraction;
      if (!Number.isFinite(fraction) || fraction < 0 || fraction > 1) return [];
      const seconds = Number(b.resetTime?.seconds);
      const ms = typeof b.resetTime === 'string' ? Date.parse(b.resetTime) : seconds * 1000;
      return [{ window: b.window, displayName: b.displayName, remainingFraction: fraction,
        resetTime: ms > 0 && ms < 4e12 ? new Date(ms).toISOString() : undefined }];
    });
    return buckets.length ? [{ displayName: g.displayName, description: g.description, buckets }] : [];
  });
  return groups.length && !measured.length ? null : measured;
}

// Installed once in each renderer. Clocks/layout keep updating without a CDP
// payload, and navigation clears old data before the next server snapshot.
function installRuntime(owner, hash, vscodeSidebar) {
  const previous = globalThis.__agyCapsuleDeck;
  if (previous?.owner > owner) return 'superseded';
  previous?.dispose();
  window.__deckOwnerTs = owner;
  // Pushed by the sidecar on every readState, so it applies even without a main footer.
  let sideChatEnabled = false;
  let nextPaneId = 1;
  const mainHosts = new Map();
  let footerDefaults = null;
  let footerObserver = null;
  const recentContexts = new Map();
  const quotas = createQuotaSnapshot();
  const composerTurnState = new Map();
  let usageCapsuleState = { data: null, sig: '', quotaEnabled: false, quotaData: null };
  let updateCapsuleState = { state: null, sig: '' };
  let pendingUpdateAction = null;
  let pendingUpdateActionRev = 0;
  let disposed = false;
  let manualQuotaRefreshSeq = 0;
  let activeQuotaEntry = null;
  let hostWindowFocused = false;
  // In VS Code, clicking the editor or dragging the sidebar sash moves focus
  // out of the iframe without putting its window in the background.
  const isPageActive = () => !document.hidden && (vscodeSidebar ? hostWindowFocused :
    typeof document.hasFocus !== 'function' || document.hasFocus());
  const composerQuotaScheduler = createQuotaScheduler({
    initialActive: false,
    fetcher: async () => {
      const entry = activeQuotaEntry;
      if (!entry || !entry.footer?.isConnected) return { ok: false, kind: 'transient' };
      const billingMode = readBillingMode?.(entry.footer) || 'unknown';
      try {
        const groups = await readComposerQuota(entry.footer);
        if (!groups) {
          quotas.observe({ stale: true, paused: false });
          return { ok: false, kind: 'transient' };
        }
        quotas.observe({ groups, at: Date.now(), billingMode });
        return { ok: true };
      } catch (error) {
        const kind = classifyQuotaFailure({ error });
        quotas.observe({ stale: true, paused: kind === 'rate_limited' });
        return { ok: false, kind, error };
      }
    },
    onUpdate: () => { if (!disposed) sync(true); },
  });
  const syncPageActivity = () => {
    if (disposed) return;
    composerQuotaScheduler.setActive(Boolean(activeQuotaEntry) && isPageActive());
  };
  const onPageActivityChange = () => syncPageActivity();
  document.addEventListener?.('visibilitychange', onPageActivityChange);
  window.addEventListener?.('blur', onPageActivityChange);
  window.addEventListener?.('focus', onPageActivityChange);
  const triggerManualQuotaRefresh = () => {
    if (disposed) return;
    manualQuotaRefreshSeq += 1;
    if (activeQuotaEntry) composerQuotaScheduler.requestManualRefresh();
  };
  window.__agyCapsuleQuotaManualRefresh = triggerManualQuotaRefresh;
  const dispatchUpdateAction = (action) => {
    if (disposed || !action || typeof action !== 'object') return;
    pendingUpdateAction = action;
    pendingUpdateActionRev += 1;
  };
  window.__agyCapsuleUpdateAction = dispatchUpdateAction;
  const bubbleColors = createBubbleColorRuntime(BUBBLE_COLOR_PRESETS, BUBBLE_COLOR_CSS);
  const timeline = createTimelineRuntime(TIMELINE_CSS);
  const launchPanel = createLaunchPanelRuntime(LAUNCH_PANEL_CSS, findMainFooters);
  const bgWallpaper = createBgWallpaperRuntime(BG_WALLPAPER_CSS);
  const inputPet = createInputPetRuntime(INPUT_PET_CSS, PET_SPRITE_SVG);
  const children = new Map();
  const childHosts = new Map();
  const removeMain = (footer, entry) => {
    entry.observer?.disconnect();
    footer.querySelector(':scope > [data-agy-capsule-main]')?._dispose?.();
    mainHosts.delete(footer);
  };
  const removeChild = (anchor, entry) => {
    entry.observer.disconnect();
    entry.host._dispose?.();
    childHosts.delete(anchor);
  };
  const cleanupAllMain = () => {
    for (const [footer, entry] of [...mainHosts]) removeMain(footer, entry);
    for (const host of document.querySelectorAll('[data-agy-capsule-main], #agy-capsule-host')) host._dispose?.();
  };
  // A composer can be replaced between two sidecar samples. Mutation observers
  // run before paint, so the native button stays usable until we can replace it.
  const rememberFooter = (id, data) => {
    if (vscodeSidebar) return;
    if (!data?.prefs?.modelEffortPicker) {
      footerObserver?.disconnect();
      footerObserver = null;
      footerDefaults = null;
      recentContexts.clear();
      return;
    }
    if (data.subagent) return;
    const { prefs, quotaGroups, quotaStaleAt, quotaPaused, hideQuota, cloudPaygo, geminiResets } = data;
    footerDefaults = { prefs, quotaGroups, quotaStaleAt, quotaPaused, hideQuota, cloudPaygo, geminiResets };
    if (id) {
      const { contextTokens, maxContextTokens, contextEstimate, cachedIn, uncachedIn, cacheMissCount,
        lastStepEpochMs, turn0Tokens, totalOutputTokens, totalThinkingTokens, compactionCount } = data;
      recentContexts.delete(id);
      recentContexts.set(id, { contextTokens, maxContextTokens, contextEstimate, cachedIn, uncachedIn, cacheMissCount,
        lastStepEpochMs, turn0Tokens, totalOutputTokens, totalThinkingTokens, compactionCount });
      if (recentContexts.size > 8) recentContexts.delete(recentContexts.keys().next().value);
    }
    if (footerObserver) return;
    const selector = '.agy-composer-footer, button[data-testid="model-selector-trigger"]';
    footerObserver = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node.nodeType === 1 && (node.matches(selector) || node.querySelector(selector))) {
            sync(true);
            return;
          }
        }
      }
    });
    footerObserver.observe(document.body, { childList: true, subtree: true });
  };
  const previewFooter = entry => {
    if (!footerDefaults || !entry.footer.querySelector('button[data-testid="model-selector-trigger"]')) return null;
    const context = recentContexts.get(entry.conversationId);
    return { ...footerDefaults, ...context, contextPending: !!entry.conversationId && !context };
  };
  const observeView = view => {
    if (!view) return null;
    const observer = new MutationObserver(() => sync(!!footerDefaults));
    observer.observe(view, { attributes: true, attributeFilter: ['data-cascade-id'] });
    return observer;
  };
  const sync = (render = false) => {
    const detected = findMainFooters();
    const path = location.pathname;
    const pathId = path.match(/\/c\/([0-9a-f-]{36})/i)?.[1] || '';
    const activeFooters = new Set(detected.map(item => item.footer));
    for (const [footer, entry] of mainHosts) {
      if (!activeFooters.has(footer) || !footer.isConnected) removeMain(footer, entry);
    }
    let primaryEntry = null;
    for (const item of detected) {
      const domId = conversationIdOf(item.view);
      const conversationId = domId || (!vscodeSidebar && item.primary && item.hasView ? pathId : '');
      let entry = mainHosts.get(item.footer);
      if (!entry) {
        const observer = observeView(item.view);
        entry = { key: 'main-' + (nextPaneId++), footer: item.footer, view: item.view, primary: item.primary, focused: item.focused, conversationId, dataPath: path, data: null, observer };
        mainHosts.set(item.footer, entry);
      } else {
        if (entry.view !== item.view) {
          entry.observer?.disconnect();
          entry.observer = observeView(item.view);
          entry.view = item.view;
        }
        if (entry.conversationId !== conversationId || (!domId && entry.dataPath !== path)) entry.data = null;
        entry.primary = item.primary;
        entry.focused = item.focused;
        entry.conversationId = conversationId;
        entry.dataPath = path;
      }
      if (item.primary) primaryEntry = entry;
    }
    const primaryHost = primaryEntry?.footer?.querySelector(':scope > [data-agy-capsule-main]') || null;
    for (const other of document.querySelectorAll('#agy-capsule-host')) {
      if (other !== primaryHost) other.removeAttribute('id');
    }
    if (primaryHost && primaryHost.id !== 'agy-capsule-host') primaryHost.id = 'agy-capsule-host';
    // Installed runtimes own the page; one-off legacy mounts must not strand
    // this runtime behind a newer timestamp while leaving two visible strips.
    window.__deckOwnerTs = owner;
    window.__agyCapsuleCleanup = cleanupAllMain;
    const anchors = findSubagentAnchors(detected, sideChatEnabled);
    const ids = new Set(anchors.values());
    for (const id of children.keys()) if (!ids.has(id)) children.delete(id);
    const snapshots = new Map(anchors);
    const boxData = new Map();
    for (const entry of mainHosts.values()) {
      const box = entry.footer.parentElement?.parentElement;
      if (box && entry.data?.subagent) {
        snapshots.set(box, null);
        boxData.set(box, entry.data);
      }
    }
    for (const [anchor, entry] of childHosts) {
      if (!snapshots.has(anchor) || snapshots.get(anchor) !== entry.id || !entry.host.isConnected) {
        removeChild(anchor, entry);
      }
    }
    if (render) {
      const candidates = [...mainHosts.values()].filter(entry => entry.data?.useComposerQuota && !entry.data.subagent);
      const quotaEntry = candidates.find(entry => entry.primary && entry.footer.querySelector('button[data-testid="model-selector-trigger"]'))
        || candidates.find(entry => entry.footer.querySelector('button[data-testid="model-selector-trigger"]'))
        || candidates.find(entry => entry.primary)
        || candidates[0]
        || null;
      activeQuotaEntry = quotaEntry;
      syncPageActivity();
      if (quotaEntry?.data?.turnSpeed) {
        const key = quotaEntry.conversationId || quotaEntry.key;
        const isActiveTurn = quotaEntry.data.turnSpeed.hasActiveStep === true;
        const completedAtMs = Number(quotaEntry.data.turnSpeed.completedAtMs || 0);
        const prev = composerTurnState.get(key);
        if (prev && ((prev.active && !isActiveTurn) || (!isActiveTurn && completedAtMs > prev.completedAtMs))) {
          composerQuotaScheduler.notifyCompletion();
        }
        if (composerTurnState.size > 32 && !composerTurnState.has(key)) composerTurnState.clear();
        composerTurnState.set(key, { active: isActiveTurn, completedAtMs });
      }
    }
    for (const entry of mainHosts.values()) {
      // Render only. Keep entry.data null so readState still requests a fresh
      // sample, even when switching back to a previously loaded conversation.
      const data = entry.data || previewFooter(entry);
      if (!data || data.subagent) {
        entry.footer.querySelector(':scope > [data-agy-capsule-main]')?._dispose?.();
      } else if (render) {
        const sample = data.useComposerQuota && quotas.read();
        const paused = data.useComposerQuota ? Boolean(sample?.paused) : data.quotaPaused === true;
        pageMount(toView({ ...(data.useComposerQuota ? { ...data, quotaGroups: sample?.groups ?? [],
          quotaStaleAt: sample?.stale && sample.at > 0 ? sample.at : null, quotaPaused: paused,
          hideQuota: !paused && !sample?.groups.length } : data), usageData: usageCapsuleState.data, usageQuotaHistoryEnabled: usageCapsuleState.quotaEnabled, usageQuotaData: usageCapsuleState.quotaData, updateState: updateCapsuleState.state }),
          null, { footer: entry.footer, primary: entry.primary, vscodeSidebar });
        window.__agyCapsuleCleanup = cleanupAllMain;
      }
    }
    if (render) for (const [anchor, id] of snapshots) {
      const next = id === null ? boxData.get(anchor) : children.get(id);
      const entry = childHosts.get(anchor);
      if (!next?.subagent) {
        if (entry) removeChild(anchor, entry);
        continue;
      }
      pageMount(toView({ ...next, usageData: usageCapsuleState.data, usageQuotaHistoryEnabled: usageCapsuleState.quotaEnabled, usageQuotaData: usageCapsuleState.quotaData }), anchor);
      if (!entry) {
        const host = anchor.querySelector(anchor.matches('[data-testid="side-question-tab-composer"]') ? '[data-agy-capsule-subagent]' : ':scope > [data-agy-capsule-subagent]');
        if (!host) continue;
        const transcript = anchor.matches('[data-testid="subagent-tab-composer"], [data-testid="side-question-tab-composer"]')
          ? anchor.previousElementSibling : anchor.closest('[data-testid="conversation-view"]');
        const observer = new MutationObserver(() => sync());
        if (transcript) observer.observe(transcript, { attributes: true, attributeFilter: ['data-cascade-id'] });
        if (anchor.parentElement) observer.observe(anchor.parentElement, { childList: true });
        childHosts.set(anchor, { id, observer, host });
      }
    }
    const sideIds = [...anchors].filter(([el]) => el.matches('[data-testid="side-question-tab-composer"]')).map(([, id]) => id);
    if (render) bubbleColors.sync();
    if (render) { try { timeline.sync(); } catch {} }
    if (render) { try { launchPanel.sync(detected); } catch {} }
    if (render) { try { bgWallpaper.sync(); } catch {} }
    if (render) { try { inputPet.sync(primaryEntry); } catch {} }
    return { primaryEntry, panes: [...mainHosts.values()], ids, sideIds, hasKnownChildAnchor: [...anchors.keys()].some(el => el.matches('[data-testid="subagent-tab-composer"], [data-testid="side-question-tab-composer"]')) };
  };
  const readPaneMeta = (entry, includeGit = false) => {
    let modelConversationId = null, modelFamilies = null, contextEstimate = null;
    let workspaceUri = null;
    try {
      const trigger = entry.footer.querySelector('button[data-testid="model-selector-trigger"]');
      const pickerState = trigger && readPickerState(trigger);
      if (pickerState?.families?.length) {
        modelConversationId = pickerState.conversationId;
        modelFamilies = pickerState.families;
      }
    } catch {}
    try {
      if (entry.view && conversationIdOf(entry.view) === entry.conversationId && entry.conversationId) {
        const state = readConversationState(entry.footer, entry.conversationId);
        contextEstimate = readCompactionEstimate(entry.footer, entry.conversationId, state);
        if (includeGit && !entry.data?.subagent) workspaceUri = conversationFolder(state);
      }
    } catch {}
    return { modelConversationId, modelFamilies, contextEstimate, ...(workspaceUri && { workspaceUri }) };
  };
  // VS Code retains Google's webview when the user opens our own stats view.
  // Its one structurally identified composer can still supply the exact
  // conversation; do not render into it or choose among hidden composers.
  const readHiddenMain = () => {
    if (!vscodeSidebar) return null;
    const entries = findMainFooters(true);
    if (entries.length !== 1) return null;
    const entry = entries[0], conversationId = conversationIdOf(entry.view);
    return conversationId ? { ...entry, conversationId } : null;
  };
  const timer = setInterval(() => sync(true), 1000);
  const api = {
    owner, hash,
    readState(caller, opts) {
      if (caller < owner) return 'superseded';
      if (typeof opts?.sideChat === 'boolean') sideChatEnabled = opts.sideChat;
      if (vscodeSidebar && typeof opts?.hostWindowFocused === 'boolean') {
        hostWindowFocused = opts.hostWindowFocused;
        syncPageActivity();
      }
      const { primaryEntry, panes, ids, sideIds, hasKnownChildAnchor } = sync();
      const hiddenMain = primaryEntry ? null : readHiddenMain();
      const paneStates = panes.map(entry => ({
        key: entry.key,
        primary: entry.primary,
        focused: entry.focused,
        conversationId: entry.conversationId,
        loaded: !!entry.data,
        ...readPaneMeta(entry, opts?.gitBranch === true && !vscodeSidebar),
      }));
      const primaryMeta = primaryEntry
        ? (paneStates.find(item => item.key === primaryEntry.key) || { modelConversationId: null, modelFamilies: null, contextEstimate: null })
        : hiddenMain ? readPaneMeta(hiddenMain) : { modelConversationId: null, modelFamilies: null, contextEstimate: null };
      let effortSync = null;
      try { effortSync = effortEffects().readPendingPatch(); } catch {}
      let bubbleColorSync = null;
      try { bubbleColorSync = bubbleColors.readPendingPatches(); } catch {}
      return { owner, hash, path: location.pathname, hasFooter: !!primaryEntry,
        pageActive: isPageActive(),
        quotaVisible: panes.some(p => p.footer?.querySelector(':scope > [data-agy-capsule-main]')?.shadowRoot
          ?.querySelector('[data-el="grpQuota"] .dk-pill[aria-expanded="true"]')),
        manualQuotaRefreshSeq,
        modelConversationId: primaryMeta.modelConversationId,
        modelFamilies: primaryMeta.modelFamilies,
        effortSync,
        bubbleColorSync,
        launch: launchPanel.state(),
        bgWallpaper: bgWallpaper.state(),
        pet: inputPet.state(),
        usage: { sig: usageCapsuleState.sig, quotaHistoryVisible: isPageActive() && usageCapsuleState.quotaEnabled && [...mainHosts.values(), ...childHosts.values()].some(entry => {
          const shadow = (entry.host || entry.footer?.querySelector(':scope > [data-agy-capsule-main]'))?.shadowRoot;
          const group = shadow?.querySelector('[data-el="grpUsage"]:not([hidden])');
          const state = shadow?.getElementById('deck-metrics-strip')?._usageState;
          return group?.querySelector('.dk-pill[aria-expanded="true"]') &&
            usageChartOptions(state?.prefs, state?.quotaHistoryEnabled, state?.chart).selected === 'quota';
        }) },
        update: { sig: updateCapsuleState.sig },
        updateAction: pendingUpdateAction ? { rev: pendingUpdateActionRev, action: pendingUpdateAction } : null,
        contextEstimate: primaryMeta.contextEstimate,
        ...(opts?.includeQuota && { quotaSnapshot: quotas.read() }),
        conversationId: primaryEntry?.conversationId || hiddenMain?.conversationId || '',
        loadedMain: !!primaryEntry?.data,
        panes: paneStates,
        hasKnownChildAnchor, subagentIds: [...ids], sideIds, loadedSubagentIds: [...children.keys()] };
    },
    ackEffortSync(caller, rev) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      try { effortEffects().ackPendingPatch(rev); } catch {}
      return true;
    },
    ackBubbleColorSync(caller, rev) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      try { bubbleColors.ackPendingPatches(rev); } catch {}
      return true;
    },
    applyBubbleColors(convId, colorObj, caller, defaultColor) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      try { bubbleColors.applyServerColors(convId, colorObj, defaultColor); } catch {}
      return true;
    },
    applyTimeline(convId, turns, enabled, accentHex, caller) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      try { timeline.applyServerTimeline(convId, turns, enabled, accentHex); } catch {}
      return true;
    },
    applyInputPet(view, images, sig, caller) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      try { inputPet.apply(view, images, sig); sync(true); return true; } catch { return false; }
    },
    applyLaunchPanel(view, sig, caller) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      try { return launchPanel.apply(view, sig); } catch { return false; }
    },
    applyLaunchWallpaper(key, url, caller) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      try { return launchPanel.applyWallpaper(key, url); } catch { return false; }
    },
    applyBgWallpaper(view, sig, caller) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      try { return bgWallpaper.apply(view, sig); } catch { return false; }
    },
    applyBgWallpaperImage(key, url, caller) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      try { return bgWallpaper.applyWallpaper(key, url); } catch { return false; }
    },
    applyUsageData(data, sig, caller, quotaEnabled = false, quotaData = null) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      usageCapsuleState = { data: data && typeof data === 'object' ? data : null, sig: String(sig || ''), quotaEnabled: quotaEnabled === true, quotaData };
      sync(true);
      return true;
    },
    ackUpdateAction(caller, rev) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      if (rev === pendingUpdateActionRev) pendingUpdateAction = null;
      return true;
    },
    applyUpdateState(nextState, sig, caller) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed) return false;
      updateCapsuleState = { state: nextState && typeof nextState === 'object' ? nextState : null, sig: String(sig || '') };
      sync(true);
      return true;
    },
    readCloudTelemetry(caller, path, convId) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed || path !== location.pathname || !convId) return false;
      const { panes } = sync();
      const matching = panes.filter(entry => entry.conversationId === convId);
      if (!panes.length && readHiddenMain()?.conversationId === convId) {
        try { return readCloudTrajectory(convId); } catch { return null; }
      }
      if (!matching.length) return false;
      if (!matching.some(entry => entry.view && conversationIdOf(entry.view) === convId)) return null;
      try { return readCloudTrajectory(convId); } catch { return null; }
    },
    apply(next, path, caller, id, paneKey) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed || path !== location.pathname) return false;
      const current = sync();
      const target = paneKey !== undefined
        ? current.panes.find(entry => entry.key === paneKey)
        : (id !== undefined
            ? (current.primaryEntry?.conversationId === id ? current.primaryEntry : current.panes.find(entry => entry.conversationId === id))
            : current.primaryEntry);
      if (!target) return false;
      if (id !== undefined && target.conversationId !== id) return false;
      target.data = next;
      rememberFooter(target.conversationId, next);
      sync(true);
      return true;
    },
    applySubagent(next, path, caller, id) {
      if (caller < owner) return 'superseded';
      if (caller !== owner || disposed || path !== location.pathname || !sync().ids.has(id)) return false;
      if (next?.subagent) children.set(id, next);
      else children.delete(id);
      sync(true);
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      footerObserver?.disconnect();
      clearInterval(timer);
      document.removeEventListener?.('visibilitychange', onPageActivityChange);
      window.removeEventListener?.('blur', onPageActivityChange);
      window.removeEventListener?.('focus', onPageActivityChange);
      composerQuotaScheduler.dispose();
      if (window.__agyCapsuleQuotaManualRefresh === triggerManualQuotaRefresh) {
        delete window.__agyCapsuleQuotaManualRefresh;
      }
      if (window.__agyCapsuleUpdateAction === dispatchUpdateAction) {
        delete window.__agyCapsuleUpdateAction;
      }
      bubbleColors.dispose();
      timeline.dispose();
      launchPanel.dispose();
      bgWallpaper.dispose();
      inputPet.dispose();
      for (const prop of ['--agy-panel-bg', '--agy-panel-bg-solid', '--agy-panel-bg-menu', '--agy-panel-blur', '--agy-panel-fg']) document.documentElement?.style?.removeProperty(prop);
      for (const [footer, entry] of [...mainHosts]) removeMain(footer, entry);
      for (const [anchor, entry] of [...childHosts]) removeChild(anchor, entry);
      if (globalThis.__agyCapsuleDeck === api) {
        cleanupAllMain();
        if (window.__agyCapsuleCleanup === cleanupAllMain) delete window.__agyCapsuleCleanup;
        delete globalThis.__agyCapsuleDeck;
      }
    },
  };
  globalThis.__agyCapsuleDeck = api;
  return true;
}

export function buildRuntimeBundle(owner = INSTANCE_TS, readBilling, vscodeSidebar = false) {
  const functions = [toView, resetHeader, createUsagePresentation, createQuotaHistoryPresentation, usageChartOptions, usageChartPicker, findMainFooters, findFooterLeft, conversationIdOf, readConversationState, readCompactionEstimate, conversationFolder, findSubagentAnchors, resolveModelPanelLeft, resolveInheritedLabel, readPickerState, readAgentState, renderAgentEntry, createMotionThemes, motionThemes, createUpstreamEffort, effortEffects, mountEffortBar, mountOrchestratorSwitch, createBubbleColorRuntime, createTimelineRuntime, createLaunchPanelRuntime, createBgWallpaperRuntime, createInputPetRuntime, syncModelPicker, readCloudTrajectory, classifyQuotaFailure, createQuotaScheduler, createQuotaSnapshot, readComposerQuota, pageMount, installRuntime].map(fn => fn.toString()).join('\n');
  const effortBar = `const QUOTA_HISTORY_CSS=${JSON.stringify(QUOTA_HISTORY_CSS)};const EFFORT_BAR_CSS=${JSON.stringify(EFFORT_BAR_CSS)};const AGENT_ENTRY_CSS=${JSON.stringify(AGENT_ENTRY_CSS)};const BUBBLE_COLOR_CSS=${JSON.stringify(BUBBLE_COLOR_CSS)};const BUBBLE_COLOR_PRESETS=${JSON.stringify(BUBBLE_COLOR_PRESETS)};const TIMELINE_CSS=${JSON.stringify(TIMELINE_CSS)};const LAUNCH_PANEL_CSS=${JSON.stringify(LAUNCH_PANEL_CSS)};const BG_WALLPAPER_CSS=${JSON.stringify(BG_WALLPAPER_CSS)};const INPUT_PET_CSS=${JSON.stringify(INPUT_PET_CSS)};const PET_SPRITE_SVG=${JSON.stringify(PET_SPRITE_SVG)};`;
  const source = getPresentationScript() + '\n' + effortBar + '\nconst readBillingMode=' + (readBilling?.toString() || 'null') + ';\n' + functions;
  const hash = createHash('sha256').update(source).update(String(vscodeSidebar)).digest('hex').slice(0, 16);
  const code = `(()=>{const INSTANCE_TS=${Number(owner)};if(globalThis.__agyCapsuleDeck?.owner>INSTANCE_TS)return 'superseded';${source}\nconst {escapeHtml,appearance,cacheView,contextBreakdown,quotaView,quotaStaleNote,makeRingSvg}=globalThis.__agyCapsulePresentation;\nreturn installRuntime(INSTANCE_TS,${JSON.stringify(hash)},${Boolean(vscodeSidebar)});})()`;
  return { code, hash };
}

export { pageMount, toView };

// The host publishes its HTTP (language server, and composer on Desktop 2.40+)
// and HTTPS (composer on earlier Desktop builds) ports together. Match the
// current session, not the newest record on disk. Local desktop hosts write
// daemon/hub_<httpPort>.json; SSH remote hubs write daemon/ls_<hash>.json with
// the same httpPort/httpsPort fields.
const isValidPort = port => Number.isInteger(port) && port >= 1 && port <= 65535;

function readDaemonHub(root, httpPort) {
  const daemonDir = join(root, 'daemon');
  const parseValid = file => {
    try {
      const hub = JSON.parse(readFileSync(join(daemonDir, file), 'utf8'));
      if (hub?.httpPort === httpPort && isValidPort(hub.httpPort)) {
        return hub;
      }
    } catch {}
    return null;
  };
  const direct = parseValid('hub_' + httpPort + '.json');
  if (direct) return direct;
  let files;
  try { files = readdirSync(daemonDir).filter(name => /^ls_[0-9a-f]+\.json$/i.test(name)).sort(); }
  catch { return null; }
  for (const name of files) {
    const hub = parseValid(name);
    if (hub) return hub;
  }
  return null;
}

function toOriginSet(value) {
  if (typeof value === 'string') return value ? new Set([value]) : null;
  if (!value || typeof value[Symbol.iterator] !== 'function') return null;
  const set = new Set([...value].filter(item => typeof item === 'string' && item));
  return set.size ? set : null;
}

export function createComposerOriginResolver(productRoots = [], env = process.env, now = Date.now) {
  let session;
  return async function composerOrigin() {
    const address = env.ANTIGRAVITY_LS_ADDRESS, token = env.ANTIGRAVITY_CSRF_TOKEN;
    const match = /^(127\.0\.0\.1|localhost):([1-9]\d{0,4})$/.exec(address || '');
    if (!match || +match[2] > 65535 || !token) { session = null; return null; }
    const httpPort = +match[2];
    for (const root of productRoots) {
      const hub = readDaemonHub(root, httpPort);
      if (!hub) continue;
      const origins = Object.freeze([
        new URL('http://127.0.0.1:' + hub.httpPort).origin,
        ...(isValidPort(hub.httpsPort) ? [new URL('https://127.0.0.1:' + hub.httpsPort).origin] : []),
      ]);
      const originKey = origins.join('|');
      if (!session || session.address !== address || session.token !== token || session.originKey !== originKey || session.pid !== hub.pid) {
        session = { address, token, originKey, origins, pid: hub.pid, verified: false, retryAt: 0, delay: 4000 };
      }
      if (session.verified) return session.origins;
      if (now() < session.retryAt) return null;
      // The hub and the sidecar use distinct credentials. Ask the LS itself;
      // never send the sidecar credential to a redirected or non-loopback URL.
      try {
        const res = await loopbackFetch('http://' + match[1] + ':' + match[2] + '/exa.language_server_pb.LanguageServerService/RetrieveUserQuotaSummary', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-codeium-csrf-token': token },
          body: '{}', redirect: 'error', signal: AbortSignal.timeout(3000),
        });
        await res.body?.cancel();
        if (res.ok) { session.verified = true; return session.origins; }
      } catch { /* A starting or unavailable LS is not proof of identity. */ }
      session.retryAt = now() + session.delay;
      session.delay = Math.min(60_000, session.delay * 2);
      return null;
    }
    session = null;
    return null;
  };
}

// Native/explicit port files still work. SSH bridges publish one record per
// tunnel instead of overwriting the native file or another desktop's record.
function readCdpPorts(portFile) {
  const files = [portFile];
  try {
    const records = portFile + '.d';
    for (const name of readdirSync(records).sort()) {
      if (/^[1-9]\d{0,4}\.\d+$/.test(name)) files.push(join(records, name));
    }
  } catch {}
  const ports = new Set();
  let foundFile = false;
  for (const file of files) {
    try {
      const port = readFileSync(file, 'utf8').split(/\r?\n/)[0].trim();
      foundFile = true;
      if (/^\d{1,5}$/.test(port) && +port >= 1 && +port <= 65535) ports.add(String(+port));
    } catch {}
  }
  return { ports: [...ports], foundFile };
}

export function startDeckInjector(inspect, options = {}) {
  const owner = options.instanceTs ?? INSTANCE_TS;
  const bundle = buildRuntimeBundle(owner, options.readBillingMode, options.vscodeSidebar);
  const sockets = new Map();
  let cachedPages = [];
  let lastListAt = 0;
  let lastErr = '';
  let stopped = false;
  let busy = false;
  // 'unknown' until the first lookup; the sidebar explains 'missing' / 'unreachable'.
  let cdpState = 'unknown';
  let availableModels = new Map();
  let availableEstimates = new Map();
  let currentConversation = '';
  let discovery = 'unknown', noAnchorSince = null, failedRounds = 0;
  const now = options.now || Date.now;
  const composerOrigin = options.composerOrigin ?? createComposerOriginResolver(options.productRoots, options.env, now);
  const logOnce = message => {
    if (lastErr !== message) { lastErr = message; console.error('[deck]', message); }
  };
  const retire = (entry, id) => {
    if (entry.closed) return;
    entry.closed = true;
    for (const callback of entry.pending.values()) callback(undefined);
    entry.pending.clear();
    try { entry.ws.close(); } catch {}
    if (sockets.get(id) === entry) sockets.delete(id);
  };
  const connect = async target => {
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    const entry = { ws, debuggerUrl: target.webSocketDebuggerUrl, pending: new Map(), nextId: 1, lastPayload: '', lastPath: '', origin: new URL(target.url).origin };
    await new Promise((resolve, reject) => {
      const fail = message => { clearTimeout(timer); retire(entry, target.id); reject(new Error(message)); };
      const timer = setTimeout(() => fail('ws timeout'), 3000);
      ws.onopen = () => { clearTimeout(timer); resolve(); };
      ws.onerror = () => fail('ws error');
    });
    if (stopped) { retire(entry, target.id); throw new Error('injector stopped'); }
    ws.onmessage = event => {
      try {
        const message = JSON.parse(event.data);
        // Browser-issued, document-specific IDs cannot be reused across navigation.
        if (message.method === 'Runtime.executionContextCreated') {
          const ctx = message.params.context;
          if (ctx.auxData?.isDefault && ctx.auxData.frameId === entry.frameId) {
            entry.context = ctx.origin === entry.origin ? ctx.uniqueId : null;
            entry.lastPayload = '';
            entry.lastPanePayloads?.clear();
          }
        } else if (message.method === 'Runtime.executionContextsCleared' ||
                   (message.method === 'Runtime.executionContextDestroyed' && message.params.executionContextUniqueId === entry.context)) {
          entry.context = null;
        }
        const callback = entry.pending.get(message.id);
        if (callback) { entry.pending.delete(message.id); callback(message); }
      } catch {}
    };
    ws.onerror = ws.onclose = () => retire(entry, target.id);
    sockets.set(target.id, entry);
    const tree = await command(entry, 'Page.getFrameTree', {});
    entry.frameId = tree?.frameTree?.frame?.id;
    if (!entry.frameId || !await command(entry, 'Runtime.enable', {})) {
      retire(entry, target.id);
      throw new Error('could not identify composer document');
    }
    return entry;
  };
  const command = (entry, method, params) => new Promise(resolve => {
    if (entry.ws.readyState !== 1) return resolve(undefined);
    const id = entry.nextId++;
    const timer = setTimeout(() => { entry.pending.delete(id); resolve(undefined); }, 3000);
    entry.pending.set(id, message => { clearTimeout(timer); resolve(message?.result); });
    try { entry.ws.send(JSON.stringify({ id, method, params })); }
    catch { clearTimeout(timer); entry.pending.delete(id); resolve(undefined); }
  });
  const evaluate = async (entry, context, expression) => {
    if (!context || context !== entry.context) return;
    return (await command(entry, 'Runtime.evaluate', { uniqueContextId: context, expression, returnByValue: true }))?.result?.value;
  };
  const pages = async () => {
    if (lastListAt && now() - lastListAt < 4000) return cachedPages;
    const { ports, foundFile } = readCdpPorts(options.portFile || PORT_FILE);
    if (!ports.length) {
      discovery = foundFile ? 'unreachable' : 'missing';
      logOnce(foundFile ? 'CDP list failed: invalid CDP port' : 'DevToolsActivePort not found');
      return [];
    }
    try {
      // Probe together so a stale tunnel cannot delay every live desktop in turn.
      const results = await Promise.allSettled(ports.map(async port => {
        const response = await loopbackFetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(3000), redirect: 'error' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const targets = await response.json();
        if (!Array.isArray(targets)) throw new Error('invalid CDP target list');
        return { targets, wsOrigin: new URL('ws://127.0.0.1:' + port).origin };
      }));
      const reachable = results.filter(result => result.status === 'fulfilled').map(result => result.value);
      if (!reachable.length) throw results[0].reason;
      const allowed = toOriginSet(await composerOrigin());
      cachedPages = [];
      for (const { targets, wsOrigin } of reachable) {
        let matched = targets.filter(t => {
          if (!allowed || (options.isComposerTarget ? !options.isComposerTarget(t) : t?.type !== 'page') || typeof t.id !== 'string' || !t.id || !URL.canParse(t.url) || !allowed.has(new URL(t.url).origin) || !URL.canParse(t.webSocketDebuggerUrl)) return false;
          const ws = new URL(t.webSocketDebuggerUrl);
          return ws.origin === wsOrigin && ws.pathname === '/devtools/page/' + t.id && !ws.username && !ws.password && !ws.search && !ws.hash;
        });
        if (options.filterWindowTargets && matched.length) matched = await options.filterWindowTargets(matched, targets, wsOrigin);
        if (matched.length) { cachedPages = matched; break; }
      }
      if (allowed && cachedPages.length > 0) lastListAt = now();
      discovery = allowed ? 'ok' : 'unverified';
      if (!allowed) logOnce('composer origin not verified for this host session; footer paused');
      const targetsById = new Map(cachedPages.map(t => [t.id, t]));
      for (const [id, entry] of sockets) {
        const target = targetsById.get(id);
        if (target?.webSocketDebuggerUrl !== entry.debuggerUrl || !allowed?.has(entry.origin) || (target && new URL(target.url).origin !== entry.origin)) retire(entry, id);
      }
      return cachedPages;
    } catch (error) { discovery = 'unreachable'; logOnce('CDP list failed: ' + error.message); return []; }
  };
  const openConversation = async (id, anchor) => {
    if (stopped || !isConversationId(id)) return false;
    const entries = [...sockets.values()].filter(entry => entry.lastPath && entry.context && !entry.closed);
    const onChat = (entry, conversationId) => entry.lastPath.endsWith('/c/' + conversationId);
    const entry = entries.find(item => onChat(item, id)) || entries.find(item => anchor && onChat(item, anchor)) ||
      (entries.length === 1 ? entries[0] : null);
    if (!entry) return false;
    const context = entry.context;
    const path = await evaluate(entry, context, 'location.pathname');
    if (path !== entry.lastPath || context !== entry.context) return false;
    const route = path.match(/^(.*\/c\/)[a-f\d-]{36}$/i)?.[1] ?? (path === '/' ? '/c/' : null);
    if (!route) return false;

    // Some Electron builds expose native window bounds through CDP. Restore a
    // minimized window when available, and ask the verified composer to focus.
    const window = await command(entry, 'Browser.getWindowForTarget', {});
    if (window?.bounds?.windowState === 'minimized') {
      await command(entry, 'Browser.setWindowBounds', { windowId: window.windowId, bounds: { windowState: 'normal' } });
    }
    if (stopped || context !== entry.context) return false;
    const destination = route + id;
    const url = new URL(destination, entry.origin);
    if (url.origin !== entry.origin || url.pathname !== destination) return false;
    const activation = await command(entry, 'Page.bringToFront', {});
    if (stopped || !activation || context !== entry.context) return false;
    if (path === destination) return true;
    return await evaluate(entry, context, `(() => {
      if (location.origin !== ${JSON.stringify(entry.origin)} || location.pathname !== ${JSON.stringify(path)}) return false;
      location.assign(${JSON.stringify(url.href)});
      return true;
    })()`) === true;
  };
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    availableModels.clear();
    availableEstimates.clear();
    clearInterval(timer);
    await Promise.all([...sockets].map(async ([id, entry]) => {
      try { await evaluate(entry, entry.context, `globalThis.__agyCapsuleDeck?.owner===${owner}&&globalThis.__agyCapsuleDeck.dispose()`); }
      finally { retire(entry, id); }
    }));
  };
  const supersede = async () => {
    await stop();
    (options.onSuperseded || (() => process.exit(0)))();
  };
  const tick = async () => {
    if (busy || stopped) return;
    busy = true;
    const nextModels = new Map();
    const nextEstimates = new Map();
    let nextConversation = '';
    try {
      const list = await pages();
      let noAnchor = 0, failed = 0, mounted = false, anyPageActive = false;
      let windowQuota = null;
      for (const target of list) {
        if (stopped) break;
        try {
          const entry = sockets.get(target.id) || await connect(target);
          const context = entry.context;
          const run = expression => evaluate(entry, context, expression);
          const readOpts = JSON.stringify({
            sideChat: options.sideChatEnabled?.() === true,
            ...(options.gitBranchEnabled?.() && { gitBranch: true }),
            ...(options.onQuota && { includeQuota: true }),
            ...(options.vscodeSidebar && { hostWindowFocused: options.isHostWindowFocused?.() === true }),
          });
          let state = await run(`globalThis.__agyCapsuleDeck?.readState(${owner},${readOpts})??null`);
          if (state === undefined || stopped) { failed++; continue; }
          if (state === 'superseded') return await supersede();
          if (state?.owner !== owner || state.hash !== bundle.hash) {
            const installed = await run(bundle.code);
            if (installed === 'superseded') return await supersede();
            if (!installed || stopped) { failed++; continue; }
            entry.lastPayload = '';
            entry.lastPanePayloads = new Map();
            entry.lastChildPayloads = new Map();
            state = await run(`globalThis.__agyCapsuleDeck?.readState(${owner},${readOpts})??null`);
          }
          if (state === 'superseded') return await supersede();
          if (state?.owner !== owner || !state.path) { failed++; continue; }
          if (state.pageActive === true) anyPageActive = true;
          if (state.pageActive && state.hasFooter) options.onResetActivity?.(state.quotaVisible);
          const refreshSeq = Number(state.manualQuotaRefreshSeq) || 0;
          if (refreshSeq > (entry.lastManualQuotaRefreshSeq || 0)) {
            entry.lastManualQuotaRefreshSeq = refreshSeq;
            try { options.onManualQuotaRefresh?.(); } catch {}
          }
          // The desktop pet opens chats in the page whose current path it last saw.
          entry.lastPath = state.path;
          if (options.onMounted && state.hasFooter && state.loadedMain && !mounted) {
            mounted = await run(`!!document.getElementById('agy-capsule-host')?.shadowRoot?.querySelector('[data-el="grpCtx"] button')?.getClientRects().length`) === true;
          }
          if (state.quotaSnapshot && (state.hasFooter || (options.vscodeSidebar && state.conversationId))) windowQuota = state.quotaSnapshot;
          if (state.effortSync?.patch && typeof state.effortSync.patch === 'object') {
            try { options.onEffortSettingsPatch?.(state.effortSync.patch); } catch {}
            const acked = await run(`globalThis.__agyCapsuleDeck?.ackEffortSync(${owner},${Number(state.effortSync.rev) || 0})??false`);
            if (acked === 'superseded') return await supersede();
            if (stopped) break;
          }
          if (state.bubbleColorSync?.patches?.length) {
            try { options.onBubbleColorPatch?.(state.bubbleColorSync.patches); } catch {}
            const acked = await run(`globalThis.__agyCapsuleDeck?.ackBubbleColorSync(${owner},${Number(state.bubbleColorSync.rev) || 0})??false`);
            if (acked === 'superseded') return await supersede();
            if (stopped) break;
          }
          if (state.updateAction?.action && typeof state.updateAction.action === 'object') {
            try { options.onUpdateAction?.(state.updateAction.action); } catch {}
            const acked = await run(`globalThis.__agyCapsuleDeck?.ackUpdateAction(${owner},${Number(state.updateAction.rev) || 0})??false`);
            if (acked === 'superseded') return await supersede();
            if (stopped) break;
          }
          const childIds = Array.isArray(state.subagentIds) ? state.subagentIds.filter(id => typeof id === 'string' && /^[0-9a-f-]{36}$/i.test(id)) : [];
          const panes = Array.isArray(state.panes)
            ? state.panes
            : (state.hasFooter === true
                ? [{ key: null, primary: true, focused: true,
                    conversationId: state.conversationId || state.path.match(/\/c\/([0-9a-f-]{36})/i)?.[1] || '',
                    loaded: state.loadedMain, modelConversationId: state.modelConversationId,
                    modelFamilies: state.modelFamilies, contextEstimate: state.contextEstimate }]
                : []);
          if (!panes.length && options.vscodeSidebar && list.length === 1 && isConversationId(state.conversationId)) {
            const id = state.conversationId;
            if (options.needsCloudTelemetry?.(id)) {
              const cloud = await run(`globalThis.__agyCapsuleDeck?.readCloudTelemetry(${owner},${JSON.stringify(state.path)},${JSON.stringify(id)})`);
              if (cloud === 'superseded') return await supersede();
              if (stopped || entry.closed || context !== entry.context || cloud === false) continue;
              if (cloud === null || cloud?.conversationId === id) options.onCloudTelemetry?.(id, cloud);
            }
            nextConversation = id;
            if (state.modelConversationId === id && Array.isArray(state.modelFamilies)) nextModels.set(id, state.modelFamilies);
            if (state.contextEstimate) nextEstimates.set(id, state.contextEstimate);
          }
          if (!panes.length && !childIds.length) { if (!nextConversation) noAnchor++; continue; }
          const panePayloads = entry.lastPanePayloads ??= new Map();
          const paneKeys = new Set(panes.map(pane => pane.key ?? '__single__'));
          for (const key of panePayloads.keys()) if (!paneKeys.has(key)) panePayloads.delete(key);
          // Data-source failures belong to the sidebar health path, not to CDP.
          let pageFailed = false, contextInvalidated = false;
          const cloudRead = new Set();
          for (const pane of panes) {
            const mainId = pane.conversationId || '';
            if (mainId && options.readBubbleColors) {
              const colorMap = options.readBubbleColors(mainId) || {};
              const defaultColor = options.readDefaultBubbleColor?.() || 'none';
              const colorJson = JSON.stringify({ colorMap, defaultColor });
              const colorCache = entry.lastBubbleColors ??= new Map();
              if (colorCache.get(mainId) !== colorJson) {
                const pushed = await run(`globalThis.__agyCapsuleDeck?.applyBubbleColors(${JSON.stringify(mainId)},${JSON.stringify(colorMap)},${owner},${JSON.stringify(defaultColor)})??false`);
                if (pushed === 'superseded') return await supersede();
                if (pushed) colorCache.set(mainId, colorJson);
              }
            }
            if (options.readTimeline) {
              const tl = options.readTimeline(mainId) || { enabled: false, accentHex: '#3b82f6', turns: [] };
              const tlKey = mainId || '__none__';
              const tlJson = JSON.stringify(tl);
              const tlCache = entry.lastTimeline ??= new Map();
              if (tlCache.get(tlKey) !== tlJson) {
                const pushed = await run(`globalThis.__agyCapsuleDeck?.applyTimeline(${JSON.stringify(mainId)},${JSON.stringify(tl.turns || [])},${Boolean(tl.enabled)},${JSON.stringify(tl.accentHex || '#3b82f6')},${owner})??false`);
                if (pushed === 'superseded') return await supersede();
                if (pushed) tlCache.set(tlKey, tlJson);
              }
            }
            if (mainId && pane.modelConversationId === mainId && Array.isArray(pane.modelFamilies) && pane.modelFamilies.length > 0) {
              nextModels.set(mainId, pane.modelFamilies);
            }
            if (mainId && !cloudRead.has(mainId) && options.needsCloudTelemetry?.(mainId)) {
              cloudRead.add(mainId);
              const cloud = await run(`globalThis.__agyCapsuleDeck?.readCloudTelemetry(${owner},${JSON.stringify(state.path)},${JSON.stringify(mainId)})`);
              if (cloud === 'superseded') return await supersede();
              if (stopped) break;
              if (entry.closed || context !== entry.context || cloud === false) { contextInvalidated = true; break; }
              if (cloud === null || cloud?.conversationId === mainId) options.onCloudTelemetry?.(mainId, cloud);
            }
            const estimate = mainId ? pane.contextEstimate ?? null : null;
            if (estimate) nextEstimates.set(mainId, estimate);
            const exactMode = pane.primary !== false ? true : 'pane';
            const data = await Promise.resolve().then(() => estimate
              ? inspect(mainId, exactMode, false, estimate) : inspect(mainId, exactMode)).catch(() => null);
            if (data && !data.error && !stopped) {
              const cacheKey = pane.key ?? '__single__';
              const prev = panePayloads.get(cacheKey);
              const workspaceUri = mainId && data.prefs?.showGitBranch && !data.subagent ? pane.workspaceUri : null;
              const git = workspaceUri && options.readGitBranch
                ? (state.pageActive === false && prev?.conversationId === mainId && prev.workspaceUri === workspaceUri
                  ? prev.git : options.readGitBranch(workspaceUri))
                : null;
              const payload = JSON.stringify(git ? { ...data, git } : data);
              if (!prev || prev.payload !== payload || prev.path !== state.path || prev.conversationId !== mainId || pane.loaded === false) {
                const applyArgs = pane.key === null
                  ? `${payload},${JSON.stringify(state.path)},${owner},${JSON.stringify(mainId)}`
                  : `${payload},${JSON.stringify(state.path)},${owner},${JSON.stringify(mainId)},${JSON.stringify(pane.key)}`;
                const applied = await run(`globalThis.__agyCapsuleDeck?.apply(${applyArgs})??false`);
                if (applied === 'superseded') return await supersede();
                if (applied) panePayloads.set(cacheKey, { payload, path: state.path, conversationId: mainId, workspaceUri, git });
                else { panePayloads.delete(cacheKey); pageFailed = true; }
              }
            }
          }
          if (contextInvalidated) continue;
          // Sent while any conversation is open too, so the panel is ready the moment New Conversation opens.
          if (options.readInputPet) {
            const pet = await Promise.resolve().then(() => options.readInputPet()).catch(() => null);
            if (stopped) break;
            const sig = pet?.sig || '';
            if ((state.pet?.sig || '') !== sig) {
              const applied = await run(`globalThis.__agyCapsuleDeck?.applyInputPet(${JSON.stringify(pet?.view ?? null)},${JSON.stringify(pet?.images ?? {})},${JSON.stringify(sig)},${owner})??false`);
              if (applied === 'superseded') return await supersede();
            }
          }
          if (options.readUsageData) {
            const usage = await Promise.resolve().then(() => options.readUsageData({ quotaHistoryVisible: state.usage?.quotaHistoryVisible === true })).catch(() => null);
            if (stopped) break;
            const sig = usage?.sig || '';
            if ((state.usage?.sig || '') !== sig) {
              const applied = await run(`globalThis.__agyCapsuleDeck?.applyUsageData(${JSON.stringify(usage?.data ?? null)},${JSON.stringify(sig)},${owner},${usage?.quotaEnabled === true},${JSON.stringify(usage?.quotaData ?? null)})??false`);
              if (applied === 'superseded') return await supersede();
            }
          }
          if (options.readUpdateState) {
            const upd = await Promise.resolve().then(() => options.readUpdateState()).catch(() => null);
            if (stopped) break;
            const sig = upd?.sig || '';
            if ((state.update?.sig || '') !== sig) {
              const applied = await run(`globalThis.__agyCapsuleDeck?.applyUpdateState(${JSON.stringify(upd?.state ?? null)},${JSON.stringify(sig)},${owner})??false`);
              if (applied === 'superseded') return await supersede();
            }
          }
          if (options.readLaunchPanel) {
            const launch = await Promise.resolve().then(() => options.readLaunchPanel()).catch(() => null);
            if (stopped) break;
            if (!launch?.pending) {
              const wallpaperKey = launch?.wallpaper?.key || '';
              if (launch && (state.launch?.wallpaperKey || '') !== wallpaperKey) {
                const applied = await run(`globalThis.__agyCapsuleDeck?.applyLaunchWallpaper(${JSON.stringify(wallpaperKey)},${JSON.stringify(launch.wallpaper?.dataUrl || '')},${owner})??false`);
                if (applied === 'superseded') return await supersede();
              }
              const sig = launch?.sig || '';
              if ((state.launch?.sig || '') !== sig) {
                const applied = await run(`globalThis.__agyCapsuleDeck?.applyLaunchPanel(${JSON.stringify(launch?.view ?? null)},${JSON.stringify(sig)},${owner})??false`);
                if (applied === 'superseded') return await supersede();
              }
            }
          }
          if (options.readBgWallpaper) {
            const bgWp = await Promise.resolve().then(() => options.readBgWallpaper()).catch(() => null);
            if (stopped) break;
            const wallpaperKey = bgWp?.wallpaper?.key || '';
            if ((state.bgWallpaper?.wallpaperKey || '') !== wallpaperKey) {
              const applied = await run(`globalThis.__agyCapsuleDeck?.applyBgWallpaperImage(${JSON.stringify(wallpaperKey)},${JSON.stringify(bgWp?.wallpaper?.dataUrl || '')},${owner})??false`);
              if (applied === 'superseded') return await supersede();
            }
            const sig = bgWp?.sig || '';
            if ((state.bgWallpaper?.sig || '') !== sig) {
              const applied = await run(`globalThis.__agyCapsuleDeck?.applyBgWallpaper(${JSON.stringify(bgWp?.view ?? null)},${JSON.stringify(sig)},${owner})??false`);
              if (applied === 'superseded') return await supersede();
            }
          }
          const childPayloads = entry.lastChildPayloads ??= new Map();
          const loaded = new Set(state.loadedSubagentIds);
          let hasChild = state.hasKnownChildAnchor === true;
          for (const id of childPayloads.keys()) if (!childIds.includes(id)) childPayloads.delete(id);
          for (const id of childIds) {
            const side = Array.isArray(state.sideIds) && state.sideIds.includes(id);
            const result = await Promise.resolve().then(() => inspect(id, true, side ? 'side' : true)).catch(() => null);
            if (stopped) break;
            const child = result?.subagent && !result.error ? result : null;
            if (child) hasChild = true;
            const payload = JSON.stringify(child);
            if (child ? loaded.has(id) && childPayloads.get(id) === payload : !loaded.has(id)) continue;
            const applied = await run(`globalThis.__agyCapsuleDeck?.applySubagent(${payload},${JSON.stringify(state.path)},${owner},${JSON.stringify(id)})??false`);
            if (applied === 'superseded') return await supersede();
            if (applied) childPayloads.set(id, payload);
            // A child tab can close while its DB is being read. Its stale
            // response is rejected without counting as an injector failure.
          }
          if (!panes.length && !hasChild && !nextConversation) noAnchor++;
          const primary = panes.find(pane => pane.primary === true);
          if (list.length === 1 && !pageFailed && primary && isConversationId(primary.conversationId) &&
            !entry.closed && context === entry.context) nextConversation = primary.conversationId;
          if (pageFailed) failed++;
          lastErr = '';
        } catch (error) {
          if (stopped) return;
          failed++;
          const entry = sockets.get(target.id);
          if (entry) retire(entry, target.id);
          logOnce('page ' + target.id + ': ' + error.message);
        }
      }
      if (stopped) return;
      noAnchorSince = list.length && noAnchor === list.length ? (noAnchorSince ?? now()) : null;
      failedRounds = list.length && failed === list.length ? failedRounds + 1 : 0;
      cdpState = discovery !== 'ok' ? discovery : failedRounds >= 3 ? 'inject-failed'
        : noAnchorSince !== null && now() - noAnchorSince >= 60_000 ? 'no-anchor' : 'ok';
      options.onStatus?.(cdpState);
      options.onMounted?.(mounted);
      options.onQuota?.(windowQuota);
      options.onActivityState?.(anyPageActive);
    } finally {
      if (!stopped) {
        currentConversation = nextConversation;
        availableModels = nextModels;
        availableEstimates = nextEstimates;
      }
      busy = false;
    }
  };
  const timer = setInterval(tick, INTERVAL_MS);
  console.log('[deck] injector started, port file:', options.portFile || PORT_FILE);
  return { tick, stop, openConversation, status: () => cdpState, models: conversationId => availableModels.get(conversationId) ?? [],
    currentConversation: () => stopped ? '' : currentConversation,
    contextEstimate: conversationId => availableEstimates.get(conversationId) ?? null };
}
