import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_SETTINGS, createSettingsStore, normalizeSettings } from '../agy-capsule/sidecars/agy_capsule/settings.mjs';
import {
  hasActiveQuotaConsumer,
  hasDeckAlertConsumer,
  hasDeckConversationConsumer,
  hasQuotaHistoryConsumer,
  hasSidebarAlertConsumer,
  hasSidebarConversationConsumer,
  hasSidebarUsageConsumer,
  hasUsageConsumers,
} from '../agy-capsule/sidecars/agy_capsule/usage_lifecycle.mjs';
import { createPresentation } from '../agy-capsule/sidecars/agy_capsule/ui.mjs';
import { UI_HTML } from '../agy-capsule/sidecars/agy_capsule/server.mjs';
import { buildRuntimeBundle } from '../agy-capsule/sidecars/agy_capsule/deck_injector.mjs';

test('surface toggle defaults, validation, and legacy migrations work cleanly', () => {
  assert.equal(DEFAULT_SETTINGS.showSessionCapsule, true);
  assert.equal(DEFAULT_SETTINGS.showSessionSidebar, true);
  assert.equal(DEFAULT_SETTINGS.showQuotaCapsule, true);
  assert.equal(DEFAULT_SETTINGS.showQuotaSidebar, true);
  assert.equal(DEFAULT_SETTINGS.showUsageCapsule, false);
  assert.equal(DEFAULT_SETTINGS.showUsageSidebar, false);
  assert.equal(DEFAULT_SETTINGS.showAlertCapsule, true);
  assert.equal(DEFAULT_SETTINGS.showAlertSidebar, true);

  // Legacy usage settings migrate showUsageSidebar to true when either sidebar chart was enabled.
  assert.equal(normalizeSettings({ showUsageActivity: true }).showUsageSidebar, true);
  assert.equal(normalizeSettings({ showModelUsage: true }).showUsageSidebar, true);
  assert.equal(normalizeSettings({ showQuotaHistory: true }).showUsageSidebar, true);
  assert.equal(normalizeSettings({ showUsageActivity: true, showUsageSidebar: false }).showUsageSidebar, false);

  // Legacy alert settings migrate showAlertCapsule to false only when both alert items were off.
  assert.equal(normalizeSettings({ showRequestErrors: false, showQueueWarnings: false }).showAlertCapsule, false);
  assert.equal(normalizeSettings({ showRequestErrors: false, showQueueWarnings: true }).showAlertCapsule, true);
  assert.equal(normalizeSettings({ showRequestErrors: false, showQueueWarnings: false, showSubagentAlerts: true }).showAlertCapsule, true);

  // Store update auto-enables showUsageSidebar when enabling a sidebar usage chart directly.
  const dir = mkdtempSync(join(tmpdir(), 'agy-surface-'));
  try {
    const store = createSettingsStore(join(dir, 'settings.json'));
    const updated = store.update({ showUsageActivity: true });
    assert.equal(updated.showUsageSidebar, true);
    const hidden = store.update({ showUsageSidebar: false });
    assert.equal(hidden.showUsageSidebar, false);
    assert.equal(hidden.showUsageActivity, true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('consumer predicates gate quota, usage, alert, and conversation polling accurately', () => {
  const allOff = {
    ...DEFAULT_SETTINGS,
    showSessionCapsule: false,
    showSessionSidebar: false,
    showQuotaCapsule: false,
    showQuotaSidebar: false,
    showUsageCapsule: false,
    showUsageSidebar: false,
    showUsageActivity: true,
    showModelUsage: true,
    showAlertCapsule: false,
    showAlertSidebar: false,
    launchPanel: false,
    exportQuotaJson: false,
    inputPet: false,
  };

  assert.equal(hasSidebarUsageConsumer(allOff), false);
  assert.equal(hasUsageConsumers(allOff), false);
  assert.equal(hasUsageConsumers({ ...allOff, showUsageSidebar: true }), true);
  assert.equal(hasUsageConsumers({ ...allOff, showUsageCapsule: true }), true);

  // Quota stays inactive when all quota consumers are off even if both deck and sidebar are open.
  assert.equal(hasActiveQuotaConsumer(allOff, { deckPageActive: true, sidebarActive: true }), false);
  // Opening sidebar with showQuotaSidebar activates quota; closing sidebar turns it off.
  assert.equal(hasActiveQuotaConsumer({ ...allOff, showQuotaSidebar: true }, { deckPageActive: true, sidebarActive: true }), true);
  assert.equal(hasActiveQuotaConsumer({ ...allOff, showQuotaSidebar: true }, { deckPageActive: true, sidebarActive: false }), false);
  // Deck quota capsule or launch quota activates only while deck is active.
  assert.equal(hasActiveQuotaConsumer({ ...allOff, showQuotaCapsule: true }, { deckPageActive: true, sidebarActive: false }), true);
  assert.equal(hasActiveQuotaConsumer({ ...allOff, showQuotaCapsule: true }, { deckPageActive: false, sidebarActive: false }), false);
  // Background JSON export keeps quota active regardless of page/sidebar visibility.
  assert.equal(hasActiveQuotaConsumer({ ...allOff, exportQuotaJson: true }, { deckPageActive: false, sidebarActive: false }), true);
  // Quota history activates existing scheduler while deck or sidebar is active, never in background.
  const historyOn = { ...allOff, showUsageSidebar: true, showQuotaHistory: true };
  assert.equal(hasQuotaHistoryConsumer(historyOn), true);
  assert.equal(hasActiveQuotaConsumer(historyOn, { deckPageActive: true, sidebarActive: false }), true);
  assert.equal(hasActiveQuotaConsumer(historyOn, { deckPageActive: false, sidebarActive: true }), true);
  assert.equal(hasActiveQuotaConsumer(historyOn, { deckPageActive: false, sidebarActive: false }), false);

  // Conversation & alert consumers stay off when surfaces are disabled, and wake when any consumer is on.
  assert.equal(hasDeckAlertConsumer(allOff), false);
  assert.equal(hasSidebarAlertConsumer(allOff), false);
  assert.equal(hasDeckConversationConsumer(allOff), false);
  assert.equal(hasSidebarConversationConsumer(allOff), false);
  assert.equal(hasDeckConversationConsumer({ ...allOff, showSessionCapsule: true }), true);
  assert.equal(hasDeckConversationConsumer({ ...allOff, showAlertCapsule: true }), true);
  assert.equal(hasDeckConversationConsumer({ ...allOff, inputPet: true }), true);
  assert.equal(hasSidebarConversationConsumer({ ...allOff, showSessionSidebar: true }), true);
  assert.equal(hasSidebarConversationConsumer({ ...allOff, showAlertSidebar: true }), true);
  assert.equal(hasDeckAlertConsumer({ ...allOff, showAlertCapsule: true, showRequestErrors: false, showQueueWarnings: false, showSubagentAlerts: true }), true);
  assert.equal(hasDeckAlertConsumer({ ...allOff, showAlertCapsule: true, showRequestErrors: false, showQueueWarnings: false, showSubagentAlerts: false }), false);
});

test('renderAlerts gates capsule pill on showAlertCapsule while preserving alertView for sidebar', () => {
  const ui = createPresentation();
  const data = { requestError: { kind: 'rate_limited', retryAfterSec: 12, diagnostic: 'HTTP 429' } };
  const pill = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, title: '' };
  const group = { hidden: true, dataset: {}, querySelector: () => pill };
  const root = { dataset: {}, querySelectorAll: () => [], querySelector: sel => sel === '[data-el="grpError"]' ? group : null };

  const suppressed = ui.renderAlerts(root, data, { ...DEFAULT_SETTINGS, showAlertCapsule: false }, ui.dictionaries.en);
  assert.equal(suppressed.visible, false);
  assert.equal(group.hidden, true);
  assert.equal(ui.alertView(data, { ...DEFAULT_SETTINGS, showAlertCapsule: false, showAlertSidebar: true }, ui.dictionaries.en).visible, true);

  const shown = ui.renderAlerts(root, data, { ...DEFAULT_SETTINGS, showAlertCapsule: true }, ui.dictionaries.en);
  assert.equal(shown.visible, true);
  assert.equal(group.hidden, false);
});

test('sidebar HTML ships header surface toggles, alert banner, empty state, and valid deck bundle', () => {
  for (const key of [
    'showSessionCapsule', 'showSessionSidebar',
    'showQuotaCapsule', 'showQuotaSidebar',
    'showUsageCapsule', 'showUsageSidebar',
    'showAlertCapsule', 'showAlertSidebar',
  ]) {
    assert.ok(UI_HTML.includes(`data-surface-toggle="${key}"`), `missing header surface toggle for ${key}`);
  }
  assert.ok(UI_HTML.includes('id="sidebar-alert"'));
  assert.ok(UI_HTML.includes('id="sidebar-empty"'));
  assert.ok(!UI_HTML.includes('data-setting-card="showUsageCapsule"'));

  const bundle = buildRuntimeBundle(1);
  assert.doesNotThrow(() => new vm.Script(bundle.code), 'deck runtime bundle compiles cleanly');
  assert.ok(bundle.code.includes('showSessionCapsule'));
  assert.ok(bundle.code.includes('showQuotaCapsule'));
});
