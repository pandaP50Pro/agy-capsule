import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createSubagentAlertMonitor } from '../agy-capsule/sidecars/agy_capsule/subagent_alerts.mjs';
import { createSqliteSnapshotCache } from '../agy-capsule/sidecars/agy_capsule/sqlite_cache.mjs';
import { toView } from '../agy-capsule/sidecars/agy_capsule/deck_injector.mjs';
import { readFileSync } from 'node:fs';

function makeSummariesDb(t) {
  const dir = mkdtempSync(join(tmpdir(), 'agy-subagent-alerts-'));
  const summariesPath = join(dir, 'conversation_summaries.db');
  const db = new DatabaseSync(summariesPath);
  t.after(() => {
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  db.exec(`
    CREATE TABLE conversation_summaries (
      conversation_id TEXT PRIMARY KEY,
      agent_name TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT '',
      killed NUMERIC NOT NULL DEFAULT 0,
      last_modified_time DATETIME NOT NULL,
      step_count INTEGER NOT NULL DEFAULT 0,
      parent_conversation_id TEXT NOT NULL DEFAULT ''
    );
  `);
  const insert = db.prepare(`
    INSERT OR REPLACE INTO conversation_summaries
      (conversation_id, agent_name, status, killed, last_modified_time, step_count, parent_conversation_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  return {
    dir,
    summariesPath,
    addChild({ id, name = '', status = 'CASCADE_RUN_STATUS_RUNNING', killed = 0, modified = '2026-12-21 02:46:59.000+00:00', steps = 10, parent = 'parent-1' }) {
      insert.run(id, name, status, killed, modified, steps, parent);
    },
  };
}

test('createSubagentAlertMonitor separates failing, actively running, idle swarm_wait, killed, and old children', t => {
  const fx = makeSummariesDb(t);
  const t0 = Date.parse('2026-12-21T02:50:00.000Z');
  const turnStart = Date.parse('2026-12-21T02:45:00.000Z');

  fx.addChild({ id: 'child-err', name: 'industry-zero-glue-scout', status: 'CASCADE_RUN_STATUS_RUNNING', killed: 0, modified: '2026-12-21 02:46:59.000+00:00', steps: 19 });
  fx.addChild({ id: 'child-run', name: 'deep-auditor', status: 'CASCADE_RUN_STATUS_RUNNING', killed: 0, modified: '2026-12-21 02:45:10.000+00:00', steps: 12 });
  fx.addChild({ id: 'child-wait', name: 'waiting-worker', status: 'CASCADE_RUN_STATUS_RUNNING', killed: 0, modified: '2026-12-21 02:45:20.000+00:00', steps: 22 });
  fx.addChild({ id: 'child-killed', name: 'old-killed', status: 'CASCADE_RUN_STATUS_IDLE', killed: 1, modified: '2026-12-21 02:47:00.000+00:00', steps: 30 });
  fx.addChild({ id: 'child-old-err', name: 'prior-turn-err', status: 'CASCADE_RUN_STATUS_IDLE', killed: 0, modified: '2026-12-21 02:30:00.000+00:00', steps: 9 });
  fx.addChild({ id: 'child-turn-err', name: 'this-turn-err', status: 'CASCADE_RUN_STATUS_IDLE', killed: 0, modified: '2026-12-21 02:48:00.000+00:00', steps: 15 });

  const snapshots = {
    '/db/child-err.db': {
      requestError: { kind: 'output_limit', diagnostic: 'output token limit exceeded', retryAfterSec: null },
      turnQueue: { turnTerminal: false },
      latestStepIdx: 19,
      latestStepAtMs: Date.parse('2026-12-21T02:46:59.000Z'),
    },
    '/db/child-run.db': {
      requestError: { kind: 'none', diagnostic: '', retryAfterSec: null },
      turnQueue: { turnTerminal: false },
      latestStepIdx: 12,
      latestStepAtMs: Date.parse('2026-12-21T02:45:10.000Z'),
    },
    '/db/child-wait.db': {
      requestError: { kind: 'none', diagnostic: '', retryAfterSec: null },
      turnQueue: { turnTerminal: true },
      latestStepIdx: 22,
      latestStepAtMs: Date.parse('2026-12-21T02:45:20.000Z'),
    },
    '/db/child-killed.db': {
      requestError: { kind: 'rate_limited', diagnostic: '429', retryAfterSec: 10 },
      turnQueue: { turnTerminal: false },
      latestStepIdx: 30,
      latestStepAtMs: Date.parse('2026-12-21T02:47:00.000Z'),
    },
    '/db/child-old-err.db': {
      requestError: { kind: 'network_error', diagnostic: 'ECONNRESET', retryAfterSec: null },
      turnQueue: { turnTerminal: true },
      latestStepIdx: 9,
      latestStepAtMs: Date.parse('2026-12-21T02:30:00.000Z'),
    },
    '/db/child-turn-err.db': {
      requestError: { kind: 'service_unavailable', diagnostic: '503', retryAfterSec: null },
      turnQueue: { turnTerminal: true },
      latestStepIdx: 15,
      latestStepAtMs: Date.parse('2026-12-21T02:48:00.000Z'),
    },
  };

  let now = t0;
  let readCalls = 0;
  const monitor = createSubagentAlertMonitor({
    summariesDbPaths: [fx.summariesPath],
    resolveDbPath: id => `/db/${id}.db`,
    readSnapshot: path => {
      readCalls++;
      return snapshots[path] || null;
    },
    now: () => now,
    ttlMs: 2500,
  });

  const res = monitor.read('parent-1', { parentTurnStartMs: turnStart });
  assert.ok(res);
  assert.deepEqual(res.errors.map(e => ({ id: e.id, name: e.name, kind: e.kind, stepIdx: e.stepIdx })), [
    { id: 'child-turn-err', name: 'this-turn-err', kind: 'service_unavailable', stepIdx: 15 },
    { id: 'child-err', name: 'industry-zero-glue-scout', kind: 'output_limit', stepIdx: 19 },
  ]);
  assert.deepEqual(res.running, [
    { id: 'child-run', name: 'deep-auditor', lastActivityMs: Date.parse('2026-12-21T02:45:10.000Z'), lastStepIdx: 12 },
  ]);

  const callsAfterFirst = readCalls;
  now += 1000;
  const cached = monitor.read('parent-1', { parentTurnStartMs: turnStart });
  assert.deepEqual(cached, res);
  assert.equal(readCalls, callsAfterFirst, 'within ttlMs reuses cached lookup');

  now += 2000;
  monitor.read('parent-1', { parentTurnStartMs: turnStart });
  assert.ok(readCalls > callsAfterFirst, 'after ttlMs refreshes child snapshots');
});

test('createSubagentAlertMonitor degrades cleanly on missing, corrupt, or unreadable databases', t => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-subagent-corrupt-'));
  const badPath = join(dir, 'conversation_summaries.db');
  writeFileSync(badPath, 'not-a-sqlite-db');
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const missingMonitor = createSubagentAlertMonitor({
    summariesDbPaths: [join(dir, 'does-not-exist.db')],
    resolveDbPath: () => null,
    readSnapshot: () => null,
  });
  assert.equal(missingMonitor.read('parent-1'), null);

  const corruptMonitor = createSubagentAlertMonitor({
    summariesDbPaths: [badPath],
    resolveDbPath: () => null,
    readSnapshot: () => { throw new Error('boom'); },
  });
  assert.equal(corruptMonitor.read('parent-1'), null);

  const fx = makeSummariesDb(t);
  fx.addChild({ id: 'child-boom', name: '', status: 'CASCADE_RUN_STATUS_RUNNING', killed: 0, modified: '2026-12-21 02:46:59.000+00:00', steps: 5 });
  const throwingReader = createSubagentAlertMonitor({
    summariesDbPaths: [fx.summariesPath],
    resolveDbPath: id => `/db/${id}.db`,
    readSnapshot: () => { throw new Error('locked'); },
    now: () => Date.parse('2026-12-21T02:50:00.000Z'),
  });
  assert.equal(throwingReader.read('parent-1'), null);
});

function vi(value) {
  let n = BigInt(value);
  const bytes = [];
  while (n >= 128n) { bytes.push(Number(n & 127n) | 128); n >>= 7n; }
  return Buffer.from([...bytes, Number(n)]);
}
const pbField = (n, data) => Buffer.concat([vi(n * 8 + 2), vi(data.length), data]);
const pbInt = (n, v) => Buffer.concat([vi(n * 8), vi(v)]);
const pbTs = (n, sec) => pbField(n, pbInt(1, sec));

test('server inspectConversation aggregates child step errors into parent payload and deck toView preserves subagentAlerts', async t => {
  const root = mkdtempSync(join(tmpdir(), 'agy-subagent-e2e-'));
  const convDir = join(root, 'conversations');
  mkdirSync(convDir, { recursive: true });
  const savedDir = process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR;
  const savedLs = process.env.ANTIGRAVITY_LS_ADDRESS;
  t.after(() => {
    if (savedDir === undefined) delete process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR;
    else process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR = savedDir;
    if (savedLs === undefined) delete process.env.ANTIGRAVITY_LS_ADDRESS;
    else process.env.ANTIGRAVITY_LS_ADDRESS = savedLs;
    rmSync(root, { recursive: true, force: true });
  });
  process.env.ANTIGRAVITY_EXECUTABLE_DATA_DIR = root;
  delete process.env.ANTIGRAVITY_LS_ADDRESS;

  const nowSec = Math.floor(Date.now() / 1000);
  const sumDb = new DatabaseSync(join(root, 'conversation_summaries.db'));
  sumDb.exec(`
    CREATE TABLE conversation_summaries (
      conversation_id TEXT PRIMARY KEY,
      agent_name TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT '',
      killed NUMERIC NOT NULL DEFAULT 0,
      last_modified_time DATETIME NOT NULL,
      step_count INTEGER NOT NULL DEFAULT 0,
      parent_conversation_id TEXT NOT NULL DEFAULT ''
    );
  `);
  sumDb.prepare(`
    INSERT INTO conversation_summaries VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run('child-scout', 'industry-zero-glue-scout', 'CASCADE_RUN_STATUS_RUNNING', 0, new Date(nowSec * 1000).toISOString(), 19, 'parent-main');
  sumDb.close();

  const parentDb = new DatabaseSync(join(convDir, 'parent-main.db'));
  parentDb.exec('CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, status INTEGER, metadata BLOB); CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB);');
  parentDb.prepare('INSERT INTO steps VALUES (?,?,?,?)').run(1, 14, 3, pbTs(1, nowSec - 60));
  parentDb.close();

  const childDb = new DatabaseSync(join(convDir, 'child-scout.db'));
  childDb.exec(`
    CREATE TABLE trajectory_metadata_blob (id TEXT PRIMARY KEY, data BLOB);
    CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, status INTEGER, metadata BLOB, error_details BLOB, step_payload BLOB);
    CREATE TABLE gen_metadata (idx INTEGER PRIMARY KEY, data BLOB);
  `);
  childDb.prepare('INSERT INTO trajectory_metadata_blob VALUES (?, ?)').run(
    'main',
    Buffer.concat([pbField(5, Buffer.from('parent-main')), pbField(8, Buffer.from('spec'))])
  );
  const childMeta = Buffer.concat([pbTs(1, nowSec - 10), pbField(12, Buffer.from('exec-1'))]);
  childDb.prepare('INSERT INTO steps VALUES (?,?,?,?,?,?)').run(
    18, 15, 7, childMeta, pbField(2, Buffer.from('response exceeded the output token limit')), null
  );
  childDb.prepare('INSERT INTO steps VALUES (?,?,?,?,?,?)').run(
    19, 17, 3, childMeta, null,
    pbField(24, pbField(3, pbField(2, Buffer.from('A response attempt was discarded because its combined reasoning and output exceeded the output token limit\nRetries remaining: 3'))))
  );
  childDb.close();

  const { inspectConversation } = await import('../agy-capsule/sidecars/agy_capsule/server.mjs?subagent-e2e');
  const parentRes = await inspectConversation('parent-main', true);
  assert.ok(parentRes?.subagentAlerts, 'parent snapshot includes subagentAlerts');
  assert.equal(parentRes.subagentAlerts.errors.length, 1);
  assert.equal(parentRes.subagentAlerts.errors[0].name, 'industry-zero-glue-scout');
  assert.equal(parentRes.subagentAlerts.errors[0].kind, 'output_limit');

  const childRes = await inspectConversation('child-scout', true, true);
  assert.equal(childRes?.subagentAlerts ?? null, null, 'child tab does not recursively aggregate subagentAlerts');

  const view = toView(parentRes);
  assert.deepEqual(view.subagentAlerts, parentRes.subagentAlerts);
});

test('review fixes: multi-DB fallback, transient error preserves last-good state without TTL suppression, bounded SQL projection, and >8 entry cache', t => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-subagent-fixes-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  // 1. Multi-DB fallback: first summaries DB is empty (wrong product), second has the child
  const emptySumPath = join(dir, 'empty-summaries.db');
  const emptyDb = new DatabaseSync(emptySumPath);
  emptyDb.exec('CREATE TABLE conversation_summaries (conversation_id TEXT PRIMARY KEY, agent_name TEXT, status TEXT, killed NUMERIC, last_modified_time DATETIME, step_count INTEGER, parent_conversation_id TEXT);');
  emptyDb.close();

  const realSumPath = join(dir, 'real-summaries.db');
  const realDb = new DatabaseSync(realSumPath);
  realDb.exec('CREATE TABLE conversation_summaries (conversation_id TEXT PRIMARY KEY, agent_name TEXT, status TEXT, killed NUMERIC, last_modified_time DATETIME, step_count INTEGER, parent_conversation_id TEXT);');
  realDb.prepare('INSERT INTO conversation_summaries VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    'child-2', 'ide-worker', 'CASCADE_RUN_STATUS_RUNNING', 0, '2026-12-21T02:49:00.000Z', 7, 'parent-ide'
  );
  realDb.close();

  let now = Date.parse('2026-12-21T02:50:00.000Z');
  const monitor = createSubagentAlertMonitor({
    summariesDbPaths: [emptySumPath, realSumPath],
    resolveDbPath: id => `/db/${id}.db`,
    readSnapshot: () => ({
      requestError: { kind: 'output_limit', diagnostic: 'limit hit', retryAfterSec: null },
      turnQueue: { turnTerminal: false },
      latestStepIdx: 7,
      latestStepAtMs: now - 10_000,
    }),
    now: () => now,
    ttlMs: 2500,
  });
  const found = monitor.read('parent-ide');
  assert.equal(found?.errors?.[0]?.name, 'ide-worker', 'continues to next summaries DB when earlier DB has no rows');

  // 2. Transient DB read failure retains last-good cached value and retries immediately on next call once recovered
  const badPath = join(dir, 'corrupt.db');
  writeFileSync(badPath, 'corrupt');
  now += 5000;
  const duringTransient = monitor.read('parent-ide', { summariesDbPath: badPath });
  assert.equal(duringTransient?.errors?.[0]?.name, 'ide-worker', 'retains last-good value on transient summaries DB error');
  now += 100; // still within ttlMs, but transient failure must NOT suppress immediate retry
  const recoveredEmpty = monitor.read('parent-ide', { summariesDbPath: emptySumPath });
  assert.equal(recoveredEmpty, null, 'retries immediately after transient error without waiting for ttlMs');

  // 3. Dedicated snapshot cache with maxEntries=32 retains >8 DB paths without evicting the first
  let calls = 0;
  const cache = createSqliteSnapshotCache(p => ({ p, n: ++calls }), { maxEntries: 32 });
  const paths = [];
  for (let i = 0; i < 12; i++) {
    const p = join(dir, `c${i}.db`);
    const d = new DatabaseSync(p);
    d.exec('CREATE TABLE t (x INTEGER); INSERT INTO t VALUES (1);');
    d.close();
    paths.push(p);
    cache.read(p, false);
  }
  const callsAfterWarm = calls;
  cache.read(paths[0], false);
  assert.equal(calls, callsAfterWarm, 'maxEntries=32 retains 12+ child DBs without evicting the first');

  // 4. Static invariants: conditional SQL CASE projection & busy_timeout in conversation_db.mjs / subagent_alerts.mjs
  const convSrc = readFileSync(new URL('../agy-capsule/sidecars/agy_capsule/conversation_db.mjs', import.meta.url), 'utf8');
  const subSrc = readFileSync(new URL('../agy-capsule/sidecars/agy_capsule/subagent_alerts.mjs', import.meta.url), 'utf8');
  assert.match(convSrc, /CASE WHEN step_type = 17 OR \(step_type = 15 AND status = 7\) THEN step_payload ELSE NULL END/);
  assert.match(convSrc, /timeout:\s*150/);
  assert.match(subSrc, /timeout:\s*150/);
});
