import { readFileSync } from 'node:fs';
import { FORK_REPO } from './fork_meta.mjs';

export const REPO = FORK_REPO;
export const RELEASES_URL = `https://github.com/${REPO}/releases`;
const LATEST_RELEASE_API = `https://api.github.com/repos/${REPO}/releases/latest`;
const RELEASES_ATOM_URL = `https://github.com/${REPO}/releases.atom`;
export const VERSION_ROUTE = '/api/version';
const maxUnspecifiedRateLimits = 4;
const manualDedupeMs = 5000;

function getRetryAt(headers, now) {
  const readDeadline = (name, offset = 0) => {
    const seconds = headers.get(name);
    if (!/^\d+$/.test(seconds)) return 0;
    const deadline = offset + Number(seconds) * 1000;
    return deadline > now && Number.isFinite(new Date(deadline).getTime()) ? deadline : 0;
  };
  const retryAt = readDeadline('retry-after', now);
  const resetAt = headers.get('x-ratelimit-remaining') === '0' ? readDeadline('x-ratelimit-reset') : 0;
  return Math.max(retryAt, resetAt) || null;
}

export function parseVersion(value) {
  if (typeof value !== 'string') return null;
  const match = /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/.exec(value.trim());
  if (!match) return null;
  const pre = match[4]?.split('.') || [];
  if (pre.some(id => /^0\d+$/.test(id))) return null;
  return { core: match.slice(1, 4), pre, version: match[0].replace(/^v/, '') };
}

const order = (a, b) => a === b ? 0 : a > b ? 1 : -1;
const digits = /^\d+$/;
const numericOrder = (a, b) => order(a.length, b.length) || order(a, b);

export function compareVersions(a, b) {
  const left = parseVersion(a), right = parseVersion(b);
  if (!left || !right) return null;
  for (let i = 0; i < 3; i++) {
    const cmp = numericOrder(left.core[i], right.core[i]);
    if (cmp) return cmp;
  }
  if (!left.pre.length || !right.pre.length) return order(!left.pre.length, !right.pre.length);
  for (let i = 0; i < Math.min(left.pre.length, right.pre.length); i++) {
    const x = left.pre[i], y = right.pre[i];
    const xn = digits.test(x), yn = digits.test(y);
    const cmp = xn && yn ? numericOrder(x, y) : xn !== yn ? order(yn, xn) : order(x, y);
    if (cmp) return cmp;
  }
  return order(left.pre.length, right.pre.length);
}

const MAX_SUMMARY_ITEMS = 5;
const MAX_SUMMARY_DETAIL = 160;

function cleanMarkdown(text) {
  return String(text || '')
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s*[（(][0-9a-f]{6,10}[)）](?=[。.!！;；,]|\s|$)/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateText(text, max) {
  if (text.length <= max) return text;
  return text.slice(0, max - 1).replace(/[，,；;、:\s]+$/, '') + '…';
}

function detectLanguageHeading(heading) {
  const clean = cleanMarkdown(heading);
  if (/繁體|繁体|zh[-_]?tw|zh[-_]?hk/i.test(clean)) return 'zh-TW';
  if (/中文|简体|zh[-_]?cn|\bzh\b/i.test(clean)) return 'zh';
  if (/\benglish\b|^en$/i.test(clean)) return 'en';
  return null;
}

export function parseReleaseSummary(body) {
  if (typeof body !== 'string' || !body.trim()) return null;
  const sections = new Map();
  let currentLang = 'default';
  let currentLevel = 0;
  const pushItem = (lang, item) => {
    let list = sections.get(lang);
    if (!list) { list = []; sections.set(lang, list); }
    if (list.length < MAX_SUMMARY_ITEMS) list.push(item);
  };
  const lines = body.replace(/\r\n?/g, '\n').split('\n');
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || /^---+$/.test(trimmed)) continue;
    const headingMatch = /^(#{1,4})\s+(.+?)\s*$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const detected = detectLanguageHeading(headingMatch[2]);
      if (detected) {
        currentLang = detected;
        currentLevel = level;
      } else if (currentLevel && level <= currentLevel) {
        currentLang = 'default';
        currentLevel = 0;
      }
      continue;
    }
    const subBullet = /^\s{2,}[-*•]\s+(.+)$/.exec(rawLine);
    if (subBullet) {
      const list = sections.get(currentLang);
      const last = list?.[list.length - 1];
      const text = cleanMarkdown(subBullet[1]);
      if (last && text) {
        const sep = currentLang.startsWith('zh') ? ' ' : ' ';
        const combined = last.detail ? `${last.detail}${sep}${text}` : text;
        last.detail = truncateText(combined, MAX_SUMMARY_DETAIL);
      }
      continue;
    }
    const bullet = /^[-*•]\s+(.+)$/.exec(trimmed);
    if (bullet) {
      const content = bullet[1].trim();
      const boldLead = /^\*\*([^*]+)\*\*\s*[:：]?\s*(.*)$/.exec(content);
      if (boldLead) {
        const title = cleanMarkdown(boldLead[1]).replace(/[:：]+$/, '').trim();
        const detail = truncateText(cleanMarkdown(boldLead[2]), MAX_SUMMARY_DETAIL);
        if (title || detail) pushItem(currentLang, { title, detail });
      } else {
        const detail = truncateText(cleanMarkdown(content), MAX_SUMMARY_DETAIL);
        if (detail) pushItem(currentLang, { title: '', detail });
      }
      continue;
    }
    const plain = truncateText(cleanMarkdown(trimmed), MAX_SUMMARY_DETAIL);
    if (plain) pushItem(currentLang, { title: '', detail: plain });
  }
  const out = {};
  for (const [lang, items] of sections) {
    const cleaned = items.filter(item => item.title || item.detail);
    if (cleaned.length) out[lang] = cleaned;
  }
  return Object.keys(out).length ? out : null;
}

export function selectReleaseSummary(summary, language = 'en') {
  if (!summary || typeof summary !== 'object') return [];
  if (language === 'zh-TW') return summary['zh-TW'] || summary.zh || summary.default || summary.en || [];
  if (String(language).startsWith('zh')) return summary.zh || summary['zh-TW'] || summary.default || summary.en || [];
  return summary.en || summary.default || summary.zh || summary['zh-TW'] || [];
}

function decodeHtmlEntities(text) {
  return String(text || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&#x2F;/gi, '/')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, '&');
}

function htmlToSummaryMarkdown(html) {
  let depth = 0;
  const tokenized = String(html || '')
    .replace(/<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, _lvl, inner) => `\n### ${inner}\n`)
    .replace(/<(strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<\/?(?:ul|ol)\b[^>]*>|<li\b[^>]*>|<\/li>|<br\s*\/?>|<\/p>/gi, tag => {
      const lower = tag.toLowerCase();
      if (lower.startsWith('<ul') || lower.startsWith('<ol')) { depth++; return '\n'; }
      if (lower.startsWith('</ul') || lower.startsWith('</ol')) { depth = Math.max(0, depth - 1); return '\n'; }
      if (lower.startsWith('<li')) return '\n' + '  '.repeat(Math.max(0, depth - 1)) + '- ';
      return '\n';
    })
    .replace(/<[^>]+>/g, '');
  return decodeHtmlEntities(tokenized);
}

export function parseReleasesAtom(xml) {
  if (typeof xml !== 'string' || !xml.includes('<entry')) return null;
  const entries = xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi);
  for (const [, entry] of entries) {
    const linkMatch = /<link\b[^>]*\bhref=["'][^"']*\/releases\/tag\/([^"'/?#]+)["']/i.exec(entry);
    const idMatch = /<id>[^<]*\/Repository\/\d+\/([^<]+)<\/id>/i.exec(entry);
    let rawTag = linkMatch?.[1] || idMatch?.[1] || '';
    try { rawTag = decodeURIComponent(rawTag); } catch {}
    const latest = parseVersion(rawTag);
    if (!latest || latest.pre.length) continue;
    const contentMatch = /<content\b[^>]*>([\s\S]*?)<\/content>/i.exec(entry);
    const decodedHtml = contentMatch ? decodeHtmlEntities(contentMatch[1]) : '';
    const releaseSummary = decodedHtml ? parseReleaseSummary(htmlToSummaryMarkdown(decodedHtml)) : null;
    return { latest, releaseTag: rawTag.trim(), releaseSummary };
  }
  return null;
}

function readLocalVersion() {
  try { return parseVersion(JSON.parse(readFileSync(new URL('../../plugin.json', import.meta.url), 'utf8')).version)?.version || ''; }
  catch { return ''; }
}

export const CURRENT_VERSION = readLocalVersion();

export function createVersionChecker({
  getPrefs, currentVersion = CURRENT_VERSION, fetchImpl, now = Date.now,
  successTtlMs = 6 * 60 * 60_000, failureTtlMs = 30 * 60_000, timeoutMs = 4000,
  atomFallback = fetchImpl === undefined,
} = {}) {
  const doFetch = fetchImpl || ((...args) => fetch(...args));
  let cached = null;
  let nextAutoAt = 0;
  let manualReuseUntil = 0;
  let inFlight = null;
  let unspecifiedRateLimits = 0;
  let apiRateLimitedUntil = 0;
  const result = (status, fields) => ({ status, currentVersion, ...fields });
  const error = (reason, fields) => result('error', { reason, ...fields });
  async function loadAtom() {
    const atomSignal = AbortSignal.timeout(Math.max(timeoutMs, 6000));
    try {
      const res = await doFetch(RELEASES_ATOM_URL, {
        headers: { Accept: 'application/atom+xml, application/xml;q=0.9, */*;q=0.8', 'User-Agent': 'agy-capsule' },
        redirect: 'error', signal: atomSignal,
      });
      if (!res.ok) return null;
      const parsed = parseReleasesAtom(await res.text());
      if (!parsed) return null;
      return result(compareVersions(parsed.latest.version, currentVersion) > 0 ? 'update' : 'current', {
        latestVersion: parsed.latest.version,
        releaseTag: parsed.releaseTag,
        releaseUrl: RELEASES_URL + '/tag/' + encodeURIComponent(parsed.releaseTag),
        ...(parsed.releaseSummary && { releaseSummary: parsed.releaseSummary }),
      });
    } catch { return null; }
  }
  async function load() {
    if (atomFallback && now() < apiRateLimitedUntil) {
      const fromAtom = await loadAtom();
      if (fromAtom) return fromAtom;
    }
    const signal = AbortSignal.timeout(timeoutMs);
    try {
      const res = await doFetch(LATEST_RELEASE_API, {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'agy-capsule' },
        redirect: 'error', signal,
      });
      if (!res.ok) {
        if (res.status === 429 || (res.status === 403 && (
          res.headers.get('retry-after') || res.headers.get('x-ratelimit-remaining') === '0'
          || /\bsecondary rate limit\b/i.test((await res.json().catch(() => null))?.message || '')
        ))) {
          const retryAt = getRetryAt(res.headers, now());
          if (atomFallback) {
            apiRateLimitedUntil = retryAt ?? (now() + 5 * 60_000);
            const fromAtom = await loadAtom();
            if (fromAtom) return fromAtom;
          }
          return error('rateLimit', { retryAt });
        }
        if (res.status === 404) return error('noRelease');
        return error('http', { httpStatus: res.status });
      }
      const data = await res.json();
      const latest = parseVersion(data?.tag_name);
      if (!latest || latest.pre.length || data.draft || data.prerelease) return error('invalidRelease');
      const releaseTag = data.tag_name.trim();
      const releaseSummary = parseReleaseSummary(data?.body);
      return result(compareVersions(latest.version, currentVersion) > 0 ? 'update' : 'current', {
        latestVersion: latest.version, releaseTag, releaseUrl: RELEASES_URL + '/tag/' + encodeURIComponent(releaseTag),
        ...(releaseSummary && { releaseSummary }),
      });
    } catch (err) {
      return error(signal.aborted || err?.name === 'TimeoutError' ? 'timeout' : err instanceof SyntaxError ? 'invalidRelease' : 'network');
    }
  }
  return async function check(mode, { fresh = false } = {}) {
    if (!['manual', 'auto'].includes(mode)) return error('invalidMode');
    const automatic = mode === 'auto';
    const enabled = () => getPrefs?.()?.notifyUpdates === true;
    if (automatic && !enabled()) return result('disabled');
    if (!parseVersion(currentVersion)) return automatic ? result('idle') : error('localVersion');
    if (cached?.reason === 'rateLimit' && (
      now() < cached.retryAt || (automatic && unspecifiedRateLimits >= maxUnspecifiedRateLimits)
    )) return automatic ? result('idle') : cached;
    const dedupeManual = !automatic && !fresh;
    // Reuse only a recent manual check, not the background cache. An in-flight
    // fetch may contain newer information, so prefer waiting for it.
    if (dedupeManual && !inFlight && cached && cached.reason !== 'rateLimit' && now() < manualReuseUntil) {
      return cached;
    }
    if (!inFlight && (!automatic || !cached || now() >= nextAutoAt)) {
      inFlight = load().then(value => {
        unspecifiedRateLimits = value.reason === 'rateLimit' && value.retryAt === null
          ? Math.min(unspecifiedRateLimits + 1, maxUnspecifiedRateLimits) : 0;
        if (value.reason === 'rateLimit') {
          const retryAt = value.retryAt ?? (now() + 60_000 * 2 ** (unspecifiedRateLimits - 1));
          value = { ...value, retryAt };
        }
        cached = value;
        nextAutoAt = value.retryAt ?? (now() + (value.status === 'error' ? failureTtlMs : successTtlMs));
        return value;
      }).finally(() => { inFlight = null; });
    }
    const value = await (inFlight || cached);
    if (dedupeManual && value.reason !== 'rateLimit') manualReuseUntil = now() + manualDedupeMs;
    if (automatic && !enabled()) return result('disabled');
    return automatic && value.status === 'error' ? result('idle') : value;
  };
}

