import { closeSync, openSync, readSync, statSync } from 'node:fs';

const SQLITE_MAGIC = Buffer.from('SQLite format 3\0');
const WAL_MAGIC_LE = 0x377f0682;
const WAL_MAGIC_BE = 0x377f0683;

export function fileStamp(path) {
  try {
    const s = statSync(path, { bigint: true });
    if (!s.isFile()) return null;
    return { size: s.size, mtimeMs: Number(s.mtimeNs / 1_000_000n), key: `${s.ino}:${s.size}:${s.mtimeNs}` };
  } catch {
    return null;
  }
}

function readPrefix(path, length) {
  let fd;
  try {
    fd = openSync(path, 'r');
    const buf = Buffer.allocUnsafe(length);
    const bytesRead = readSync(fd, buf, 0, length, 0);
    return bytesRead < length ? null : buf;
  } catch {
    return null;
  } finally {
    if (fd !== undefined) {
      try { closeSync(fd); } catch {}
    }
  }
}

function dbHeaderToken(path, size) {
  if (size < 28n) return '';
  const header = readPrefix(path, 28);
  if (!header || !header.subarray(0, 16).equals(SQLITE_MAGIC)) return '';
  // Offset 24..27: SQLite file change counter (big-endian uint32), bumped on every rollback-journal write.
  return String(header.readUInt32BE(24));
}

function walHeaderToken(path, size) {
  if (size < 32n) return '';
  const header = readPrefix(path, 32);
  if (!header) return '';
  const magic = header.readUInt32BE(0);
  if (magic !== WAL_MAGIC_LE && magic !== WAL_MAGIC_BE) return '';
  // Offset 12..23: checkpoint sequence number (4B) + salt-1 (4B) + salt-2 (4B).
  return header.subarray(12, 24).toString('hex');
}

function shmHeaderToken(path) {
  // Offset 0..95: two 48-byte WalIndexHdr copies containing iChange, mxFrame, aFrameCksum, and aSalt.
  // Detects WAL commits even when a non-TRUNCATE checkpoint lets new frames overwrite old -wal space
  // without changing -wal size, -wal salt, or mtimeNs. Read-only connections only touch read-marks after byte 96.
  const header = readPrefix(path, 96);
  return header ? header.toString('hex') : '';
}

export function sqlitePairStamp(path, { ignoreEmptyWal = false } = {}) {
  const db = fileStamp(path);
  if (!db || db.size === 0n) return null;
  const wal = fileStamp(path + '-wal');
  const activeWal = wal && (!ignoreEmptyWal || wal.size > 0n) ? wal : null;
  const dbToken = dbHeaderToken(path, db.size);
  const walKey = activeWal
    ? `${activeWal.key}:${walHeaderToken(path + '-wal', activeWal.size)}:${activeWal.size > 0n ? shmHeaderToken(path + '-shm') : ''}`
    : 'no-wal';
  return {
    key: `${db.key}:${dbToken}|${walKey}`,
    hasWal: Boolean(wal && wal.size > 0n),
    mtimeMs: Math.max(db.mtimeMs, activeWal?.mtimeMs || 0),
  };
}

// Cache database-derived values only; settings, quotas and local clocks remain live.
export function createSqliteSnapshotCache(readSnapshot, { maxEntries = 8 } = {}) {
  const entries = new Map();
  function remember(path, entry) {
    entries.delete(path);
    entries.set(path, entry);
    if (entries.size > maxEntries) entries.delete(entries.keys().next().value);
  }
  return {
    health(path) { return entries.get(path)?.failures >= 10 ? { code: 'S4' } : null; },
    read(path, includeTurnMetrics = true) {
      const stamp = sqlitePairStamp(path);
      if (!stamp) {
        entries.delete(path);
        return null;
      }
      const key = stamp.key;
      const cached = entries.get(path);
      const previous = cached?.includeTurnMetrics === includeTurnMetrics ? cached : null;
      if (!cached?.failures && previous?.key === key) return previous.value;
      try {
        const value = readSnapshot(path, includeTurnMetrics);
        // Stamp BEFORE reading: a concurrent write must be retried next poll,
        // not accidentally cached as already consumed.
        remember(path, { key, includeTurnMetrics, value, failures: 0 });
        return value;
      } catch {
        // An unready/temporarily busy DB may reuse only its own last good value for the same mode.
        // Do not advance the stamp, so the next poll retries it.
        remember(path, { ...cached, failures: (cached?.failures || 0) + 1 });
        return previous?.value ?? null;
      }
    },
  };
}
