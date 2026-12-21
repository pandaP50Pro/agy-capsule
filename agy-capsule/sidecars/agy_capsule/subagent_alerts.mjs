import { DatabaseSync } from 'node:sqlite';
import { statSync } from 'node:fs';
import { VISIBLE_ERROR_KINDS } from './errors.mjs';

const VISIBLE_ERROR_SET = new Set(VISIBLE_ERROR_KINDS);
const RUNNING_STATUS = 'CASCADE_RUN_STATUS_RUNNING';
const MAX_CACHE_ENTRIES = 32;
const MAX_CHILD_ROWS = 32;

function parseTimestampMs(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value > 1e11 ? value : value * 1000;
  }
  const raw = String(value || '').trim();
  if (!raw) return 0;
  // Normalize Go/SQLite timestamps like "2026-12-21 02:46:59.146475+00:00" to ISO-8601.
  const iso = raw
    .replace(/^(\d{4}-\d{2}-\d{2})\s+/, '$1T')
    .replace(/(\.\d{3})\d+/, '$1');
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

function queryActiveChildRows(summariesDbPaths, parentId, preferredPath = '') {
  const candidates = preferredPath
    ? [preferredPath, ...summariesDbPaths.filter(path => path !== preferredPath)]
    : summariesDbPaths;
  let anySucceeded = false;
  let anyFailed = false;
  for (const path of candidates) {
    if (!path || !statSync(path, { throwIfNoEntry: false })?.isFile()) continue;
    let db;
    try {
      db = new DatabaseSync(path, { readOnly: true, timeout: 150 });
      db.exec('PRAGMA busy_timeout = 150');
      const rows = db.prepare(`
        SELECT conversation_id, agent_name, status, killed, last_modified_time, step_count
        FROM conversation_summaries
        WHERE parent_conversation_id = ? AND killed = 0
        ORDER BY last_modified_time DESC
        LIMIT ?
      `).all(parentId, MAX_CHILD_ROWS);
      anySucceeded = true;
      if (rows.length > 0 || (preferredPath && path === preferredPath)) return { ok: true, rows };
    } catch {
      anyFailed = true;
      if (preferredPath && path === preferredPath) return { ok: false, rows: [] };
    } finally {
      try { db?.close(); } catch {}
    }
  }
  if (anySucceeded) return { ok: true, rows: [] };
  if (anyFailed) return { ok: false, rows: [] };
  return { ok: true, rows: [] };
}

export function createSubagentAlertMonitor({
  summariesDbPaths = [],
  resolveDbPath,
  readSnapshot,
  now = Date.now,
  ttlMs = 2500,
  recentWindowMs = 30 * 60_000,
} = {}) {
  const cache = new Map();

  function clear() {
    cache.clear();
  }

  function read(parentId, { parentTurnStartMs = null, summariesDbPath = '' } = {}) {
    if (typeof parentId !== 'string' || !parentId) return null;
    const nowMs = now();
    const cached = cache.get(parentId);
    if (cached && cached.parentTurnStartMs === parentTurnStartMs && cached.summariesDbPath === summariesDbPath && nowMs - cached.at < ttlMs) {
      return cached.value;
    }

    const query = queryActiveChildRows(summariesDbPaths, parentId, summariesDbPath);
    if (!query.ok) {
      return cached?.value ?? null;
    }
    const rows = query.rows;
    const errors = [];
    const running = [];

    if (Array.isArray(rows) && rows.length > 0) {
      for (const row of rows) {
        const id = typeof row?.conversation_id === 'string' ? row.conversation_id : '';
        if (!id || Number(row.killed)) continue;
        const isRunning = row.status === RUNNING_STATUS;
        const modifiedAtMs = parseTimestampMs(row.last_modified_time);
        const inScope = isRunning
          || (parentTurnStartMs && modifiedAtMs >= parentTurnStartMs)
          || (!parentTurnStartMs && modifiedAtMs > 0 && nowMs - modifiedAtMs <= recentWindowMs);
        if (!inScope) continue;

        let snap = null;
        try {
          const childPath = resolveDbPath?.(id);
          if (childPath) snap = readSnapshot?.(childPath, false) || null;
        } catch {
          snap = null;
        }
        if (!snap) continue;

        const name = (typeof row.agent_name === 'string' && row.agent_name.trim()) || id.slice(0, 8);
        const kind = snap.requestError?.kind || 'none';
        if (VISIBLE_ERROR_SET.has(kind)) {
          errors.push({
            id,
            name,
            kind,
            diagnostic: snap.requestError?.diagnostic || '',
            stepIdx: snap.latestStepIdx ?? (Number.isInteger(row.step_count) ? row.step_count : null),
          });
          continue;
        }
        if (isRunning && snap.turnQueue?.turnTerminal !== true) {
          const lastActivityMs = snap.latestStepAtMs || modifiedAtMs || 0;
          if (lastActivityMs > 0) {
            running.push({
              id,
              name,
              lastActivityMs,
              lastStepIdx: snap.latestStepIdx ?? (Number.isInteger(row.step_count) ? row.step_count : null),
            });
          }
        }
      }
    }

    const value = errors.length || running.length ? { errors, running } : null;
    if (cache.size >= MAX_CACHE_ENTRIES && !cache.has(parentId)) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey !== undefined) cache.delete(oldestKey);
    }
    cache.set(parentId, { at: nowMs, parentTurnStartMs, summariesDbPath, value });
    return value;
  }

  return { read, clear };
}
