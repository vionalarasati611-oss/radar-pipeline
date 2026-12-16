import { hashUrl } from './lib/text.js';

/**
 * Buang duplikat berdasarkan hash URL.
 * @param {Array} items
 * @param {Object} postedHashes - riwayat dari data/posted.json
 */
export function dedupe(items, postedHashes = {}) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item.url) continue;
    const hash = hashUrl(item.url);
    if (postedHashes[hash] || seen.has(hash)) continue;
    seen.add(hash);
    out.push({ ...item, hash });
  }
  return out;
}

export function pruneHashes(postedHashes, maxAgeDays = 180) {
  const limit = Date.now() - maxAgeDays * 864e5;
  const out = {};
  for (const [hash, meta] of Object.entries(postedHashes || {})) {
    const t = Date.parse(`${meta?.date || ''}T00:00:00Z`);
    if (Number.isFinite(t) && t >= limit) out[hash] = meta;
  }
  return out;
}
