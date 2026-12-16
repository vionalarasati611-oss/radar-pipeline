import { XMLParser } from 'fast-xml-parser';
import { fetchText } from '../lib/http.js';
import { stripHtml } from '../lib/text.js';

const UA = 'Mozilla/5.0 (compatible; PromptStudioRadar/1.0; +https://radar.promptstudio.my.id)';

function asArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function entryLink(entry) {
  const links = asArray(entry?.link);
  const alternate = links.find((l) => l && l['@_href'] && (l['@_rel'] === 'alternate' || !l['@_rel']));
  return alternate?.['@_href'] || links[0]?.['@_href'] || '';
}

function entryContent(entry) {
  const content = entry?.content;
  if (typeof content === 'string') return content;
  if (content && typeof content === 'object') return content['#text'] || '';
  return entry?.summary || '';
}

/**
 * Reddit via RSS (tidak perlu API key). Satu subreddit gagal -> lanjut.
 */
export async function fetchReddit(subreddits = []) {
  const parser = new XMLParser({ ignoreAttributes: false });
  const items = [];

  for (const sub of subreddits) {
    try {
      const xml = await fetchText(
        `https://www.reddit.com/r/${encodeURIComponent(sub)}/top/.rss?t=day&limit=10`,
        { headers: { 'User-Agent': UA, Accept: 'application/atom+xml' } },
        { retries: 1, timeoutMs: 12000 },
      );
      const feed = parser.parse(xml)?.feed;
      for (const entry of asArray(feed?.entry)) {
        const title = stripHtml(entry?.title || '');
        const link = entryLink(entry);
        if (!title || !link) continue;
        items.push({
          source: 'Reddit',
          label: 'Reddit',
          title,
          url: link,
          description: stripHtml(entryContent(entry)),
          score: 12,
          publishedAt: entry?.updated || entry?.published || '',
          extra: { subreddit: sub, image: 'https://www.google.com/s2/favicons?domain=reddit.com&sz=64' },
        });
      }
    } catch {
      // Subreddit diblokir / rate limit: lewati, jangan hentikan pipeline.
    }
  }
  return items;
}
