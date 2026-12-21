// All three history consumers share one cache. The per-conversation usage counter
// is independent and does not require historical data.
export function hasSidebarUsageConsumer(prefs) {
  return prefs.showUsageSidebar !== false && (prefs.showUsageActivity === true || prefs.showModelUsage === true);
}

export function hasQuotaHistoryConsumer(prefs) {
  return prefs.showUsageSidebar !== false && prefs.showQuotaHistory === true;
}

export function hasLaunchUsageConsumer(prefs) {
  return prefs.launchPanel === true &&
    (prefs.launchShowUsage !== false || prefs.launchShowHeatmap !== false || prefs.launchShowModels !== false);
}

// Only deck/launch consumers pre-warm the cache at startup. Sidebar-only usage
// remains demand-driven, even though it keeps the shared cache alive.
export function hasDeckUsageConsumers(prefs) {
  return prefs.showUsageCapsule === true || hasLaunchUsageConsumer(prefs);
}

export function hasUsageConsumers(prefs) {
  return hasSidebarUsageConsumer(prefs) || hasDeckUsageConsumers(prefs);
}

export function hasAlertItemsEnabled(prefs) {
  return prefs.showRequestErrors !== false || prefs.showQueueWarnings !== false || prefs.showSubagentAlerts !== false;
}

export function hasDeckAlertConsumer(prefs) {
  return prefs.showAlertCapsule !== false && hasAlertItemsEnabled(prefs);
}

export function hasSidebarAlertConsumer(prefs) {
  return prefs.showAlertSidebar !== false && hasAlertItemsEnabled(prefs);
}

export function hasDeckQuotaConsumer(prefs) {
  return prefs.showQuotaCapsule !== false || (prefs.launchPanel === true && prefs.launchShowQuota !== false);
}

export function hasSidebarQuotaConsumer(prefs) {
  return prefs.showQuotaSidebar !== false;
}

export function hasBackgroundQuotaConsumer(prefs) {
  return prefs.exportQuotaJson === true;
}

export function hasActiveQuotaConsumer(prefs, { deckPageActive = false, sidebarActive = false } = {}) {
  return hasBackgroundQuotaConsumer(prefs)
    || (sidebarActive && (hasSidebarQuotaConsumer(prefs) || hasQuotaHistoryConsumer(prefs)))
    || (deckPageActive && (hasDeckQuotaConsumer(prefs) || hasQuotaHistoryConsumer(prefs)));
}

export function hasDeckConversationConsumer(prefs) {
  return prefs.showSessionCapsule !== false || hasDeckAlertConsumer(prefs) || prefs.inputPet === true;
}

export function hasSidebarConversationConsumer(prefs) {
  return prefs.showSessionSidebar !== false || hasSidebarAlertConsumer(prefs);
}

export function createUsageLifecycle({ history, now = Date.now, onFirstScan = () => {} }) {
  const launch = { at: 0, data: null, sig: '', scanning: false };
  let enabled = false, generation = 0;
  function sync(prefs) {
    const next = hasUsageConsumers(prefs);
    if (enabled && !next) {
      generation++;
      history.clear();
      Object.assign(launch, { at: 0, data: null, sig: '', scanning: false });
    }
    enabled = next;
  }
  function refresh() {
    if (!enabled || launch.scanning || (launch.at && now() - launch.at < 30_000)) return;
    const revision = generation, firstScan = launch.data === null;
    launch.scanning = true;
    history.read().then(data => {
      if (revision !== generation) return;
      launch.data = data;
      launch.sig = JSON.stringify(data);
    }, () => {}).finally(() => {
      // A scan interrupted by disabling usage cannot repopulate a cleared cache or
      // reset the TTL / scanning flag of a later re-enabled consumer.
      if (revision !== generation) return;
      launch.at = now();
      launch.scanning = false;
      if (firstScan) onFirstScan();
    });
  }
  return { sync, refresh, launch };
}
