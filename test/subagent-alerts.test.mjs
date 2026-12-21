import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createSubagentAlertMonitor } from '../agy-capsule/sidecars/agy_capsule/subagent_alerts.mjs';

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
