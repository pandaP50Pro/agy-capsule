import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createVersionChecker, compareVersions, parseVersion, CURRENT_VERSION, REPO, VERSION_ROUTE, parseReleaseSummary, selectReleaseSummary, parseReleasesAtom } from '../agy-capsule/sidecars/agy_capsule/version_check.mjs';
import { FORK_META, FORK_REPO, UPSTREAM_REPO, UPSTREAM_VERSION } from '../agy-capsule/sidecars/agy_capsule/fork_meta.mjs';
import { buildRuntimeBundle } from '../agy-capsule/sidecars/agy_capsule/deck_injector.mjs';
import { createVersionPanel } from '../agy-capsule/sidecars/agy_capsule/version_ui.mjs';
import { createSettingsStore } from '../agy-capsule/sidecars/agy_capsule/settings.mjs';
import { createPresentation } from '../agy-capsule/sidecars/agy_capsule/ui.mjs';
import { startPanel, UI_HTML } from '../agy-capsule/sidecars/agy_capsule/server.mjs';
import { UPDATE_ROUTE } from '../agy-capsule/sidecars/agy_capsule/version_update.mjs';

const release = tag => Response.json({ tag_name: tag, html_url: 'https://untrusted.example/' });

test('SemVer compares numbers, prereleases and v prefixes, ignoring build metadata', () => {
  const versions = ['1.0.0-alpha', '1.0.0-alpha.1', '1.0.0-alpha.beta', '1.0.0-beta',
    '1.0.0-beta.2', '1.0.0-beta.11', '1.0.0-rc.1', '1.0.0', '1.0.10', '1.10.0', '2.0.0'];
  for (let i = 1; i < versions.length; i++) {
    assert.equal(compareVersions(versions[i - 1], versions[i]), -1);
    assert.equal(compareVersions(versions[i], versions[i - 1]), 1);
  }
  assert.equal(compareVersions('v1.4.2+build.01', '1.4.2+other'), 0);
  assert.equal(compareVersions('9007199254740993.0.0', '9007199254740992.0.0'), 1);
  for (const invalid of ['latest', '1.2', '1.02.3', '1.2.3-01', '1.2.3-rc..1', '1.2.3+']) {
    assert.equal(compareVersions(invalid, '1.2.3'), null);
  }
  const manifest = JSON.parse(readFileSync(new URL('../agy-capsule/plugin.json', import.meta.url)));
  assert.equal(CURRENT_VERSION, manifest.version);
  assert.equal(REPO, FORK_REPO);
  assert.equal(FORK_REPO, 'pandaP50Pro/agy-capsule');
  assert.equal(UPSTREAM_REPO, 'Lumidarin/agy-capsule');
  const parsedUpstream = parseVersion(UPSTREAM_VERSION);
  assert.ok(parsedUpstream && parsedUpstream.pre.length === 0, 'UPSTREAM_VERSION is valid non-prerelease SemVer');
  assert.deepEqual(FORK_META, { forkRepo: FORK_REPO, upstreamRepo: UPSTREAM_REPO, upstreamVersion: UPSTREAM_VERSION });
});

test('automatic check is gated by saved prefs and shares the in-flight request and TTL', async () => {
  let enabled = false, now = 0, calls = 0, settle;
  const check = createVersionChecker({
    currentVersion: '1.2.3', now: () => now, successTtlMs: 100, failureTtlMs: 10,
    getPrefs: () => ({ notifyUpdates: enabled }),
    fetchImpl: () => { calls++; return new Promise(resolve => { settle = resolve; }); },
  });
  assert.equal((await check('auto')).status, 'disabled');
  assert.equal(calls, 0);
  enabled = true;
  const starting = [check('auto'), check('auto')];
  assert.equal(calls, 1);
  settle(release('v1.2.4'));
  assert.deepEqual((await Promise.all(starting)).map(x => x.status), ['update', 'update']);
  now = 99;
  assert.equal((await check('auto')).latestVersion, '1.2.4');
  assert.equal(calls, 1);
  now = 100;
  const pending = check('auto');
  assert.equal(calls, 2);
  enabled = false;
  settle(release('v1.2.5'));
  assert.equal((await pending).status, 'disabled', 'a response arriving after opt-out cannot prompt');
  now = 1000;
  assert.equal((await check('auto')).status, 'disabled');
  assert.equal(calls, 2);
  const immediate = check('manual');
  assert.equal(calls, 3, 'manual works even while disabled');
  settle(release('v1.2.6'));
  assert.equal((await immediate).latestVersion, '1.2.6');
});

test('manual checks bypass the normal TTL, identify versions and give safe error reasons', async () => {
  let calls = 0, now = 0, answer = () => release('v1.2.3');
  const check = createVersionChecker({
    currentVersion: '1.2.3', getPrefs: () => ({ notifyUpdates: true }), now: () => now, failureTtlMs: 10,
    fetchImpl: async (url, opts) => {
      assert.equal(url, `https://api.github.com/repos/${REPO}/releases/latest`);
      assert.equal(opts.redirect, 'error');
      assert.ok(opts.signal);
      calls++;
      return answer();
    },
  });
  const nextManual = () => { now += 5000; return check('manual'); };
  assert.equal((await check('manual')).status, 'current');
  answer = () => release('v1.10.0');
  assert.deepEqual(await nextManual(), {
    status: 'update', currentVersion: '1.2.3', latestVersion: '1.10.0', releaseTag: 'v1.10.0',
    releaseUrl: `https://github.com/${REPO}/releases/tag/v1.10.0`,
  });
  answer = () => { throw new Error('internal network details'); };
  assert.deepEqual(await nextManual(), { status: 'error', currentVersion: '1.2.3', reason: 'network' });
  assert.equal((await check('auto')).status, 'idle');
  assert.equal(calls, 3);
  now += 10;
  answer = () => new Response('', { status: 403, headers: { 'X-RateLimit-Remaining': '0' } });
  assert.equal((await check('auto')).status, 'idle');
  assert.equal(calls, 4);
  assert.equal((await check('manual')).reason, 'rateLimit');
  assert.equal(calls, 4, 'manual checks share the limit cooldown');
  now += 60_000;
  answer = () => new Response('', { status: 404 });
  assert.equal((await check('manual')).reason, 'noRelease');
  answer = () => new Response('', { status: 503 });
  assert.equal((await nextManual()).httpStatus, 503);
  answer = () => release('not-a-version');
  assert.equal((await nextManual()).reason, 'invalidRelease');
  answer = () => release('v2.0.0-rc.1');
  assert.equal((await nextManual()).reason, 'invalidRelease');
  answer = () => { throw new DOMException('test deadline', 'TimeoutError'); };
  assert.equal((await nextManual()).reason, 'timeout');
  assert.equal((await check()).reason, 'invalidMode');
});

test('manual checks reuse a completed check for five seconds without sliding the deadline', async () => {
  let now = 100, calls = 0;
  const check = createVersionChecker({
    currentVersion: '1.2.3', now: () => now, getPrefs: () => ({ notifyUpdates: true }),
    fetchImpl: async () => {
      calls++;
      if (calls === 3) throw new Error('network unavailable');
      return release('v1.2.' + (3 + calls));
    },
  });
  assert.equal((await check('auto')).latestVersion, '1.2.4');
  assert.equal((await check('manual')).latestVersion, '1.2.5', 'a recent background check alone does not suppress a manual check');
  now = 5099;
  assert.equal((await check('manual')).latestVersion, '1.2.5');
  assert.equal(calls, 2);
  now = 5100;
  assert.equal((await check('manual')).reason, 'network');
  now = 5101;
  assert.equal((await check('manual')).reason, 'network', 'immediate retries also reuse ordinary failures');
  assert.equal(calls, 3);
  now = 10100;
  assert.equal((await check('manual')).latestVersion, '1.2.7');
  assert.equal(calls, 4);
});

test('an expired rate limit does not linger in the manual reuse window', async () => {
  let now = 100, calls = 0;
  const check = createVersionChecker({
    currentVersion: '1.2.3', now: () => now,
    fetchImpl: async () => ++calls === 2 ? new Response('', { status: 429, headers: { 'Retry-After': '1' } }) : release('v1.2.4'),
  });
  assert.equal((await check('manual')).status, 'update');
  assert.equal((await check('manual', { fresh: true })).reason, 'rateLimit');
  now = 1099;
  assert.equal((await check('manual')).reason, 'rateLimit');
  assert.equal(calls, 2);
  now = 1100;
  assert.equal((await check('manual')).status, 'update');
  assert.equal(calls, 3);
});

test('manual and automatic checks wait for the later GitHub rate limit deadline', async () => {
  let now = 100_000, calls = 0;
  const check = createVersionChecker({
    currentVersion: '1.2.3', getPrefs: () => ({ notifyUpdates: true }), now: () => now,
    fetchImpl: async () => ++calls === 1 ? new Response('', {
      status: 403, headers: { 'Retry-After': '90', 'X-RateLimit-Remaining': '0', 'X-RateLimit-Reset': '220' },
    }) : release('v1.2.4'),
  });
  const limited = { status: 'error', currentVersion: '1.2.3', reason: 'rateLimit', retryAt: 220_000 };
  assert.deepEqual(await check('manual'), limited);
  now = 219_999;
  assert.deepEqual(await check('manual'), limited);
  assert.equal((await check('auto')).status, 'idle');
  assert.equal(calls, 1);
  now++;
  assert.deepEqual((await Promise.all([check('auto'), check('manual')])).map(r => r.status), ['update', 'update']);
  assert.equal(calls, 2);
});

test('GitHub rate limits without a usable deadline back off and eventually wait for a manual check', async () => {
  let now = 0, calls = 0, answer = () => Response.json({ message: 'You have exceeded a secondary rate limit.' }, {
    status: 403, headers: { 'X-RateLimit-Remaining': '37', 'X-RateLimit-Reset': '3600' },
  });
  const check = createVersionChecker({
    currentVersion: '1.2.3', getPrefs: () => ({ notifyUpdates: true }), now: () => now,
    fetchImpl: async () => { calls++; return answer(); },
  });
  for (const minutes of [1, 2, 4, 8]) {
    assert.equal((await check('auto')).status, 'idle');
    const limited = await check('manual');
    assert.equal(limited.reason, 'rateLimit');
    assert.equal(limited.retryAt, now + minutes * 60_000);
    now = limited.retryAt;
  }
  assert.equal((await check('auto')).status, 'idle');
  assert.equal(calls, 4);
  answer = () => new Response('', { status: 429, headers: { 'Retry-After': '5' } });
  assert.equal((await check('manual')).retryAt, now + 5_000);
  now += 5_000;
  answer = () => release('v1.2.3');
  assert.equal((await check('auto')).status, 'current');
  assert.equal(calls, 6);
});

test('the version notification defaults on for this fork release pipeline and persists only booleans', t => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-version-setting-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, 'settings.json');
  writeFileSync(path, '{"language":"zh-TW"}');
  const store = createSettingsStore(path);
  assert.equal(store.read().notifyUpdates, true);
  assert.equal(store.read().showUpdateCapsule, true);
  assert.equal(store.update({ notifyUpdates: false }).notifyUpdates, false);
  assert.equal(store.read().showUpdateCapsule, true, 'toggling notifyUpdates keeps showUpdateCapsule intact');
  assert.equal(store.update({ showUpdateCapsule: false }).showUpdateCapsule, false);
  const reopened = createSettingsStore(path);
  assert.equal(reopened.read().notifyUpdates, false);
  assert.equal(reopened.read().showUpdateCapsule, false);
  assert.equal(reopened.read().language, 'zh-TW');
  assert.equal(reopened.update({ notifyUpdates: 'true', showUpdateCapsule: 'true' }).notifyUpdates, false);
  assert.equal(reopened.read().showUpdateCapsule, false);
  assert.equal(reopened.update({ notifyUpdates: true }).notifyUpdates, true);
  assert.equal(reopened.read().showUpdateCapsule, false, 're-enabling notifyUpdates preserves footer capsule opt-out');
  assert.equal(reopened.update({ showUpdateCapsule: true }).showUpdateCapsule, true);
});

test('turning off update alerts hides every footer update state without changing the capsule choice', () => {
  const source = readFileSync(new URL('../agy-capsule/sidecars/agy_capsule/server.mjs', import.meta.url), 'utf8');
  const readStateSource = source.match(/function readUpdateState\(\) \{[\s\S]*?\n\}/)[0];
  const prefs = { notifyUpdates: true, showUpdateCapsule: true };
  const flow = {
    update: { manual: true, latestVersion: '2.0.0' },
    manualBusy: true,
    manualResult: { status: 'update' },
    installResult: { status: 'updating' },
    dismissedVersion: null,
  };
  let checks = 0;
  const readState = new Function('settingsStore', 'updateFlow', 'triggerAutoVersionCheck', 'isUpdateInstalling',
    'CURRENT_VERSION', 'RELEASES_URL', 'diagnosticSystem', 'FORK_META', `return (${readStateSource});`)(
    { read: () => prefs }, flow, () => { checks++; },
    () => ['updating', 'updated'].includes(flow.installResult?.status), '1.0.0', '', 'win32', FORK_META);
  const first = readState().state;
  assert.deepEqual(first.forkMeta, FORK_META);
  assert.equal(first.update, flow.update);
  assert.equal(checks, 1);
  prefs.notifyUpdates = false;
  for (const result of [{ status: 'updating' }, { status: 'updated' }, { status: 'error' }, null]) {
    flow.installResult = result;
    const { state } = readState();
    assert.equal(state.showUpdateCapsule, false);
    assert.equal(state.checking, false);
    assert.equal(state.checkResult, null);
    assert.equal(state.update, null);
    assert.equal(state.install, null);
    assert.equal(prefs.showUpdateCapsule, true);
  }
  assert.equal(checks, 1, 'turning alerts off must not start automatic checks');
  prefs.notifyUpdates = true;
  assert.equal(readState().state.update, flow.update, 're-enabling alerts restores the opted-in capsule');
  prefs.showUpdateCapsule = false;
  prefs.notifyUpdates = false;
  readState();
  prefs.notifyUpdates = true;
  assert.equal(readState().state.update, null, 're-enabling alerts keeps an opted-out capsule hidden');
  assert.equal(prefs.showUpdateCapsule, false);
});

test('sidebar renders all three languages, dismisses automatic prompts and reports manual results even after opt-out', async () => {
  const ids = ['check', 'notify', 'capsule', 'status', 'notice', 'available', 'release', 'dismiss', 'update',
    'copy-diagnostics', 'copy-prompt', 'copy-status', 'diagnostics', 'fork-badge', 'fork-warning'];
  const nodes = Object.fromEntries(ids.map(id => {
    assert.match(UI_HTML, new RegExp('id="version-' + id + '"'));
    return [id, {
      textContent: '', hidden: id === 'notice', dataset: {}, attributes: {},
      setAttribute(name, value) { this.attributes[name] = value; },
      addEventListener(_name, fn) { this.click = fn; },
      removeAttribute(name) { delete this[name]; },
      focus() { this.focused = true; },
      select() { this.selected = this.value; },
    }];
  }));
  nodes['fork-badge'].dataset = { ...FORK_META };
  assert.match(UI_HTML, new RegExp(`id="version-fork-badge"[^>]*data-upstream-version="${UPSTREAM_VERSION}"`));
  assert.doesNotMatch(UI_HTML, /setting-notify-updates|data-setting-card="notifyUpdates"|version-setting-help/);
  assert.ok(UI_HTML.includes(`id="version-number">v${CURRENT_VERSION}</strong>`));
  assert.match(UI_HTML, /class="pv-swatch" id="version-notify" aria-pressed="true" data-active="true"/);
  assert.match(UI_HTML, /class="pv-swatch" id="version-capsule" aria-pressed="true" data-active="true" data-toggle-setting="showUpdateCapsule"/);
  assert.match(UI_HTML, /class="version-head" role="status" aria-atomic="true">\s*<strong id="version-available"><\/strong>\s*<a class="version-link" id="version-release"[^>]*><\/a>\s*<p class="version-feedback" id="version-status">/);
  assert.match(UI_HTML, /id="version-release" target="_blank" rel="noopener noreferrer"/);
  nodes.release.dataset.releasesUrl = 'https://github.com/Lumidarin/agy-capsule/releases';
  assert.doesNotMatch(UI_HTML, /id="version-instructions"/);
  const copied = [];
  const root = {
    querySelector: key => nodes[key.slice('#version-'.length)],
    ownerDocument: { defaultView: { navigator: { clipboard: { writeText: async text => copied.push(text) } } } },
  };
  let now = 0;
  const calls = [];
  const saved = [];
  const installs = [];
  let resolveInstall;
  const update = { status: 'update', currentVersion: '1.0.0', latestVersion: '2.0.0', releaseUrl: 'https://github.com/Lumidarin/agy-capsule/releases/tag/v2.0.0' };
  let reply = update;
  const { dictionaries } = createPresentation();
  let language, notifyState = true, capsuleState = true;
  const setLanguage = (settingsLanguage, notifyUpdates, showUpdateCapsule = capsuleState) => {
    language = settingsLanguage;
    notifyState = notifyUpdates;
    capsuleState = showUpdateCapsule;
    panel.sync({ language: 'en', settingsLanguage, notifyUpdates, showUpdateCapsule }, dictionaries[settingsLanguage]);
  };
  const panel = createVersionPanel(root, async mode => { calls.push(mode); return reply; }, patch => {
    saved.push(patch);
    setLanguage(
      language,
      'notifyUpdates' in patch ? patch.notifyUpdates : notifyState,
      'showUpdateCapsule' in patch ? patch.showUpdateCapsule : capsuleState,
    );
  }, version => {
    installs.push(version);
    return new Promise(resolve => { resolveInstall = resolve; });
  }, () => now, 'win32 10.0.26100');
  setLanguage('en', true, true);
  assert.equal(nodes['fork-badge'].hidden, false, 'fork badge shows upstream base version');
  assert.match(nodes['fork-badge'].textContent, new RegExp(`Fork.*v${UPSTREAM_VERSION}`));
  assert.equal(nodes['fork-warning'].hidden, false, 'fork notice shows when update alerts are enabled');
  assert.match(nodes['fork-warning'].textContent, new RegExp(FORK_REPO));
  assert.match(nodes['fork-warning'].textContent, new RegExp(UPSTREAM_REPO));
  assert.match(nodes['fork-warning'].textContent, new RegExp(`v${UPSTREAM_VERSION}`));
  assert.equal(nodes.notify.textContent, 'Update alerts');
  assert.equal(nodes.notify.dataset.active, 'true');
  assert.equal(nodes.notify.attributes['aria-pressed'], 'true');
  assert.equal(nodes.capsule.textContent, 'Update capsule');
  assert.equal(nodes.capsule.dataset.active, 'true');
  assert.equal(nodes.capsule.attributes['aria-pressed'], 'true');
  for (const preference of [true, false]) {
    setLanguage('en', true, preference);
    assert.equal(nodes['fork-warning'].hidden, false);
    assert.equal(nodes.capsule.disabled, false);
    setLanguage('en', false);
    assert.equal(nodes['fork-warning'].hidden, true, 'fork notice hides when update alerts are off and no update card is shown');
    assert.equal(nodes.capsule.disabled, true);
    assert.equal(nodes.capsule.dataset.active, 'false');
    assert.equal(nodes.capsule.attributes['aria-pressed'], 'false');
    assert.equal(capsuleState, preference, 'disabling alerts preserves the saved capsule choice');
    nodes.capsule.click();
    assert.deepEqual(saved, [], 'the disabled capsule control cannot change the saved choice');
    setLanguage('zh-CN', true);
    assert.equal(nodes['fork-warning'].hidden, false);
    assert.match(nodes['fork-badge'].textContent, new RegExp(`原版 v${UPSTREAM_VERSION}`));
    assert.match(nodes['fork-warning'].textContent, /非源仓库/);
    assert.match(nodes['fork-warning'].textContent, new RegExp(FORK_REPO));
    setLanguage('zh-TW', true);
    assert.match(nodes['fork-badge'].textContent, new RegExp(`原版 v${UPSTREAM_VERSION}`));
    assert.match(nodes['fork-warning'].textContent, /非來源倉庫/);
    setLanguage('en', true);
    assert.equal(nodes.capsule.disabled, false);
    assert.equal(nodes.capsule.dataset.active, String(preference));
    assert.equal(nodes.capsule.attributes['aria-pressed'], String(preference));
  }
  setLanguage('en', true, true);
  await panel.checkAutomatically();
  assert.equal(nodes.available.textContent, '1.0.0 → 2.0.0');
  assert.equal(nodes.release.href, update.releaseUrl);
  assert.deepEqual(installs, [], 'a background version check does not start an install');
  nodes.capsule.click();
  assert.deepEqual(saved, [{ showUpdateCapsule: false }]);
  assert.equal(nodes.capsule.dataset.active, 'false');
  assert.equal(nodes.capsule.attributes['aria-pressed'], 'false');
  assert.equal(nodes.notify.dataset.active, 'true', 'hiding the footer capsule keeps automatic alerts enabled');
  assert.equal(nodes.notice.hidden, false, 'hiding the footer capsule keeps the sidebar update notice visible');
  saved.length = 0;
  nodes.capsule.click();
  assert.deepEqual(saved, [{ showUpdateCapsule: true }]);
  saved.length = 0;
  nodes.dismiss.click();
  assert.equal(nodes.notice.hidden, true);
  assert.equal(nodes.check.focused, true);
  await panel.checkAutomatically();
  assert.deepEqual(calls, ['auto']);
  now += 5 * 60_000;
  await panel.checkAutomatically();
  assert.equal(nodes.notice.hidden, true, 'the same automatic release stays dismissed');
  reply = { ...update, latestVersion: '2.0.1' };
  now += 5 * 60_000;
  await panel.checkAutomatically();
  assert.equal(nodes.notice.hidden, false, 'a newer release can prompt again');
  setLanguage('zh-CN', true);
  nodes.notify.click();
  assert.deepEqual(saved, [{ notifyUpdates: false }]);
  assert.equal(nodes.notify.dataset.active, 'false');
  assert.equal(nodes.notify.attributes['aria-pressed'], 'false');
  assert.equal(nodes.notify.textContent, '更新提醒');
  assert.match(nodes.notify.title, /关闭后不再后台检查/);
  assert.equal(nodes.check.textContent, '检查更新');
  assert.equal(nodes.notice.hidden, true);
  await panel.checkAutomatically();
  assert.deepEqual(calls, ['auto', 'auto', 'auto']);
  reply = update;
  const manual = nodes.check.click();
  assert.equal(nodes.check.disabled, true);
  assert.equal(nodes.check.textContent, '检查中…');
  await manual;
  assert.equal(nodes.check.textContent, '检查更新');
  assert.equal(nodes.notice.hidden, false);
  assert.equal(nodes.available.textContent, '1.0.0 → 2.0.0');
  assert.equal(nodes.update.textContent, '更新');
  setLanguage('zh-TW', false);
  assert.equal(root.lang, 'zh-TW');
  assert.equal(nodes.check.textContent, '檢查更新');
  assert.equal(nodes.notice.hidden, false, 'an explicit result is not an automatic prompt');
  for (const [locale, loading, checkLabel, latest] of [
    ['en', 'Checking…', 'Check updates', 'Up to date'], ['zh-CN', '检查中…', '检查更新', '已是最新版本'], ['zh-TW', '檢查中…', '檢查更新', '已是最新版本'],
  ]) {
    setLanguage(locale, false);
    reply = { status: 'current' };
    const pending = nodes.check.click();
    assert.equal(nodes.check.textContent, loading);
    assert.equal(nodes.notice.dataset.state, 'checking');
    assert.equal(nodes.notice.hidden, false);
    await pending;
    assert.equal(nodes.check.textContent, checkLabel);
    assert.equal(nodes.available.textContent, latest);
    assert.equal(nodes.notice.dataset.state, 'current');
    assert.equal(nodes.update.hidden, true);
    assert.equal(nodes.check.disabled, false);
  }
  for (const reason of ['timeout', 'network', 'sidecar', 'http', 'noRelease', 'invalidRelease', 'localVersion']) {
    reply = { status: 'error', reason, httpStatus: 503 };
    await nodes.check.click();
    assert.equal(nodes.notice.hidden, false);
    assert.equal(nodes.notice.dataset.state, 'check-error');
    assert.equal(nodes.available.textContent, '檢查失敗');
    assert.ok(nodes.status.textContent);
    if (reason === 'timeout') assert.equal(nodes.status.textContent, 'GitHub 回應逾時。');
    assert.equal(nodes.release.hidden, true);
    assert.equal(nodes['copy-diagnostics'].hidden, true);
  }
  reply = { status: 'error', reason: 'rateLimit', retryAt: new Date(2026, 0, 2, 9, 24, 30).getTime() };
  await nodes.check.click();
  assert.match(nodes.status.textContent, /09:24:30 後可重試/);
  assert.equal(nodes.release.hidden, false);
  assert.equal(nodes.release.textContent, '手動更新');
  assert.equal(nodes.release.href, nodes.release.dataset.releasesUrl);
  assert.equal(nodes.update.textContent, '重試');
  reply = { status: 'current' };
  await nodes.update.click();
  assert.equal(nodes.notice.dataset.state, 'current', 'retrying a check does not start an install');
  assert.deepEqual(installs, []);
  nodes.dismiss.click();
  assert.equal(nodes.notice.hidden, true);
  setLanguage('zh-TW', true);
  now += 5 * 60_000;
  reply = { status: 'error', reason: 'rateLimit' };
  await panel.checkAutomatically();
  assert.equal(nodes.notice.hidden, true, 'background failures stay quiet');
  const locked = { status: 'error', reason: 'locked', diagnostics: { step: 'replace', code: 'EBUSY', path: 'plugin.json', restored: true } };
  for (const [locale, label, progress, error, failure, retry, manual] of [
    ['en', 'Update', 'Updating…', { status: 'error', reason: 'size' }, /exceeds the size limit/, 'Retry', 'Manual update'],
    ['zh-CN', '更新', '更新中…', { status: 'error', reason: 'install' }, /^无法完成本地更新。$/, '重试', '手动更新'],
    ['zh-TW', '更新', '更新中…', locked, /使用中.*已還原/, '重試', '手動更新'],
  ]) {
    setLanguage(locale, false);
    reply = update;
    await nodes.check.click();
    assert.equal(nodes.update.textContent, label);
    const pending = nodes.update.click();
    assert.equal(nodes.update.textContent, progress);
    assert.equal(nodes.update.disabled, true);
    assert.equal(nodes.dismiss.disabled, true);
    assert.equal(nodes['copy-diagnostics'].hidden, true);
    const count = installs.length;
    await nodes.update.click();
    assert.equal(installs.length, count, 'duplicate clicks do not launch another install');
    resolveInstall(error);
    await pending;
    assert.match(nodes.status.textContent, failure);
    assert.equal(nodes.notice.dataset.state, 'error');
    assert.equal(nodes.update.disabled, false);
    assert.equal(nodes.update.textContent, retry);
    assert.equal(nodes.release.textContent, manual);
    assert.equal(nodes.release.href, update.releaseUrl);
  }
  assert.equal(nodes['copy-diagnostics'].hidden, false);
  assert.equal(nodes['copy-diagnostics'].textContent, '複製診斷資訊');
  await nodes['copy-diagnostics'].click();
  assert.equal(nodes['copy-status'].textContent, '已複製診斷資訊。');
  assert.equal(nodes.diagnostics.hidden, true);
  assert.equal(copied.length, 1);
  assert.deepEqual(JSON.parse(copied[0].slice(copied[0].indexOf('\n') + 1)), {
    system: 'win32 10.0.26100', currentVersion: '1.0.0', targetVersion: '2.0.0', reason: 'locked', ...locked.diagnostics,
  });
  delete root.ownerDocument.defaultView.navigator.clipboard;
  await nodes['copy-diagnostics'].click();
  assert.equal(nodes.diagnostics.hidden, false);
  assert.equal(nodes.diagnostics.focused, true);
  assert.equal(nodes.diagnostics.selected, copied[0]);
  const retry = nodes.update.click();
  assert.equal(nodes['copy-diagnostics'].hidden, true);
  assert.equal(nodes.diagnostics.hidden, true);
  assert.equal(nodes['copy-status'].textContent, '');
  resolveInstall({ status: 'updated', version: '2.0.0' });
  await retry;
  assert.deepEqual(installs, ['2.0.0', '2.0.0', '2.0.0', '2.0.0']);
  for (const [locale, success] of [
    ['en', 'Update complete. Reloading…'], ['zh-CN', '更新完成，正在重新加载…'], ['zh-TW', '更新完成，正在重新載入…'],
  ]) {
    setLanguage(locale, false);
    assert.equal(nodes.available.textContent, success);
    assert.equal(nodes.notice.dataset.state, 'updated');
    assert.equal(nodes.update.disabled, true);
  }
  const keys = Object.keys(dictionaries.en).filter(k => k.startsWith('version') || k.startsWith('notifyUpdates'));
  for (const lang of ['en', 'zh-CN', 'zh-TW']) for (const key of keys) {
    assert.ok(dictionaries[lang][key], lang + ' ' + key);
  }
});

const sendVersionRequest = (port, method, headers = {}, path = VERSION_ROUTE, body = { mode: 'manual' }) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, method, path,
    headers: { 'Content-Type': 'application/json', ...headers } }, res => {
    let body = '';
    res.setEncoding('utf8');
    res.on('data', chunk => { body += chunk; });
    res.on('end', () => resolve({ code: res.statusCode, headers: res.headers, body }));
  });
  req.on('error', reject);
  req.end(method === 'POST' ? JSON.stringify(body) : undefined);
});

const sdkPath = join(homedir(), '.gemini', 'antigravity', 'lib', 'node_modules', 'sidecar_sdk', 'index.mjs');
test('installed SDK serves version checks over loopback only and requires an authenticated POST', {
  skip: !existsSync(sdkPath) && 'Antigravity SDK is not installed',
}, async t => {
  const values = { ANTIGRAVITY_SIDECAR_UI_TOKEN: 'fixture', ANTIGRAVITY_LS_ADDRESS: '127.0.0.1:1',
    ANTIGRAVITY_CSRF_TOKEN: 'fixture', ANTIGRAVITY_SIDECAR_WEB_PORT: '0' };
  const old = Object.fromEntries(Object.keys(values).map(key => [key, process.env[key]]));
  Object.assign(process.env, values);
  let app, server, externalRequests = 0;
  t.after(async () => {
    try { await app?.close(); } finally {
      for (const [key, value] of Object.entries(old)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
      }
    }
  });
  t.mock.method(globalThis, 'fetch', async () => { externalRequests++; return release('v999.0.0'); });
  const sdk = await import(pathToFileURL(sdkPath));
  class SidecarApp extends sdk.SidecarApp {
    async run() { return server = await super.run(); }
  }
  app = await startPanel(() => ({ SidecarApp }));
  const { address, port } = server.address();
  assert.equal(address, '127.0.0.1');
  const token = { 'X-Sidecar-Token': 'fixture' };
  const send = (method, headers) => sendVersionRequest(port, method, headers);
  const host = `agy-capsule--agy_capsule-${port}`;
  const headerCases = [{}, { Host: host, Origin: `plugin://${host}` }, { Host: host, Origin: 'null' }];
  for (const headers of headerCases) {
    assert.equal((await send('POST', headers)).code, 401);
    assert.equal((await send('POST', { ...headers, 'X-Sidecar-Token': 'wrong' })).code, 401);
  }
  assert.equal((await send('GET', token)).code, 405);
  const install = (method, headers) => sendVersionRequest(port, method, headers, UPDATE_ROUTE, { version: '999.0.0' });
  assert.equal((await install('POST')).code, 401);
  assert.equal((await install('POST', { 'X-Sidecar-Token': 'wrong' })).code, 401);
  assert.equal((await install('GET', token)).code, 405);
  const checkout = await install('POST', token);
  assert.equal(checkout.code, 200);
  assert.deepEqual(JSON.parse(checkout.body), { status: 'error', reason: 'notInstalled', diagnostics: { step: 'inspect' } });
  assert.equal((await send('OPTIONS', { Origin: 'https://example.test' })).headers['access-control-allow-origin'], undefined);
  assert.equal(externalRequests, 0, 'unauthenticated POST and GET never trigger an upstream request');
  for (const headers of headerCases) {
    const response = await send('POST', { ...headers, ...token });
    assert.equal(response.code, 200, JSON.stringify(headers));
    assert.equal(response.headers['access-control-allow-origin'], undefined);
    assert.equal(JSON.parse(response.body).latestVersion, '999.0.0');
  }
  const requestFresh = await sendVersionRequest(port, 'POST', token, VERSION_ROUTE, { mode: 'manual', fresh: true });
  assert.equal(requestFresh.code, 200);
  assert.equal(externalRequests, 1, 'sequential manual requests share the short cache; only the installer can bypass it');
});

test('parseReleaseSummary extracts localized bilingual notes and attaches them to version results', async () => {
  const body = [
    '### 中文',
    '',
    '- **底部更新胶囊**：',
    '  - 在底栏最右新增更新提醒胶囊（f85360a）。',
    '- **启动加速**：预热缓存并消除分块闪烁。',
    '',
    '### English',
    '',
    '- **Footer update capsule**:',
    '  - Added an update reminder capsule at the rightmost end of the footer (f85360a).',
    '- **Faster launch**: Pre-warmed caches to prevent piecewise rendering.',
  ].join('\n');
  const summary = parseReleaseSummary(body);
  assert.equal(summary.zh.length, 2);
  assert.equal(summary.zh[0].title, '底部更新胶囊');
  assert.equal(summary.zh[0].detail, '在底栏最右新增更新提醒胶囊。');
  assert.equal(summary.en.length, 2);
  assert.equal(summary.en[0].title, 'Footer update capsule');
  assert.equal(summary.en[0].detail, 'Added an update reminder capsule at the rightmost end of the footer.');
  assert.deepEqual(selectReleaseSummary(summary, 'zh-CN'), summary.zh);
  assert.deepEqual(selectReleaseSummary(summary, 'zh-TW'), summary.zh);
  assert.deepEqual(selectReleaseSummary(summary, 'en'), summary.en);
  assert.equal(parseReleaseSummary(''), null);

  const check = createVersionChecker({
    currentVersion: '1.6.8', getPrefs: () => ({ notifyUpdates: true }),
    fetchImpl: async () => Response.json({ tag_name: 'v1.6.9', body }),
  });
  const res = await check('manual');
  assert.equal(res.status, 'update');
  assert.deepEqual(res.releaseSummary, summary);
});

test('runtime bundle places grpUpdate logically rightmost after grpError with sidebar-equivalent controls', () => {
  const { code } = buildRuntimeBundle(1);
  assert.doesNotThrow(() => new Function(code));
  const errIdx = code.indexOf('data-el="grpError"');
  const updIdx = code.indexOf('data-el="grpUpdate"');
  assert.ok(errIdx > 0 && updIdx > errIdx, 'grpUpdate is placed logically rightmost after grpError');
  for (const attr of ['data-upd="update"', 'data-upd="dismiss"', 'data-upd="check"', 'data-upd="notify"',
    'data-upd="release"', 'data-upd="copy-diagnostics"', 'data-upd="copy-prompt"', 'data-upd="summary-list"', 'data-upd="fork-notice"']) {
    assert.ok(code.includes(attr), 'footer update popover includes ' + attr);
  }
  assert.ok(code.includes('versionForkNotice'), 'footer update popover formats fork notice');
  assert.ok(code.includes('applyUpdateState'));
  assert.ok(code.includes('ackUpdateAction'));
  assert.ok(code.includes('showUpdateCapsule'));
  assert.match(code, /updateCapsuleVisible\s*=\s*Boolean\(!childAnchor\s*&&\s*showUpdateCapsule\s*&&\s*uState\)/);
});

test('version checker falls back to releases.atom when api.github.com is rate-limited', async () => {
  const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <link rel="alternate" type="text/html" href="https://github.com/Lumidarin/agy-capsule/releases/tag/v1.7.0-beta.1"/>
        <content type="html">&lt;p&gt;Prerelease&lt;/p&gt;</content>
      </entry>
      <entry>
        <link rel="alternate" type="text/html" href="https://github.com/Lumidarin/agy-capsule/releases/tag/v1.6.9"/>
        <content type="html">&lt;h3&gt;中文&lt;/h3&gt;&lt;ul&gt;&lt;li&gt;&lt;strong&gt;更新提醒&lt;/strong&gt;：&lt;ul&gt;&lt;li&gt;支持 Atom 回退（abc1234）。&lt;/li&gt;&lt;/ul&gt;&lt;/li&gt;&lt;/ul&gt;&lt;h3&gt;English&lt;/h3&gt;&lt;ul&gt;&lt;li&gt;&lt;strong&gt;Update alerts&lt;/strong&gt;:&lt;ul&gt;&lt;li&gt;Added Atom fallback (abc1234).&lt;/li&gt;&lt;/ul&gt;&lt;/li&gt;&lt;/ul&gt;</content>
      </entry>
    </feed>`;
  const parsed = parseReleasesAtom(atomXml);
  assert.equal(parsed.latest.version, '1.6.9');
  assert.equal(parsed.releaseSummary.zh[0].title, '更新提醒');
  assert.equal(parsed.releaseSummary.zh[0].detail, '支持 Atom 回退。');
  assert.equal(parsed.releaseSummary.en[0].title, 'Update alerts');
  assert.equal(parsed.releaseSummary.en[0].detail, 'Added Atom fallback.');

  const urls = [];
  const check = createVersionChecker({
    currentVersion: '1.6.8',
    getPrefs: () => ({ notifyUpdates: true }),
    atomFallback: true,
    fetchImpl: async url => {
      urls.push(url);
      if (url.includes('api.github.com')) return new Response('', { status: 403, headers: { 'X-RateLimit-Remaining': '0' } });
      return new Response(atomXml, { status: 200, headers: { 'Content-Type': 'application/atom+xml' } });
    },
  });
  const res = await check('auto');
  assert.equal(res.status, 'update');
  assert.equal(res.latestVersion, '1.6.9');
  assert.equal(res.releaseSummary.zh[0].title, '更新提醒');
  assert.equal(urls.length, 2);
  assert.ok(urls[1].endsWith('/releases.atom'));
});

test('createVersionPanel tolerates missing optional fork DOM nodes cleanly', () => {
  const reqIds = ['check', 'notify', 'status', 'notice', 'available', 'release', 'dismiss', 'update',
    'copy-diagnostics', 'copy-prompt', 'copy-status', 'diagnostics'];
  const nodes = Object.fromEntries(reqIds.map(id => [id, {
    textContent: '', hidden: false, dataset: {}, attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener() {},
    removeAttribute(name) { delete this[name]; },
    focus() {}, select() {},
  }]));
  const root = { querySelector: key => nodes[key.slice('#version-'.length)] || null, ownerDocument: {} };
  const panel = createVersionPanel(root, async () => ({ status: 'current' }), () => {}, async () => ({ status: 'updated' }));
  assert.doesNotThrow(() => panel.sync({ settingsLanguage: 'zh-CN', notifyUpdates: true, showUpdateCapsule: true }, createPresentation().dictionaries['zh-CN']));
});
