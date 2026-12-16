import { XMLParser } from 'fast-xml-parser';
import { fetchText } from '../lib/http.js';
import { stripHtml } from '../lib/text.js';

/**
 * Google Trends RSS harian (geo Indonesia). Kategori berita -> difilter niche di score.js.
 */
export async function fetchGoogleTrends(geo = 'ID') {
  try {
    const xml = await fetchText(`https://trends.google.com/trending/rss?geo=${geo}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PromptStudioRadar/1.0)' },
    });
    const parser = new XMLParser({ ignoreAttributes: false });
    const rss = parser.parse(xml)?.rss;
    const items = rss?.channel?.item;
    const list = Array.isArray(items) ? items : items ? [items] : [];
    return list.map((item) => ({
      source: 'Google Trends',
      label: 'AI & Tech',
      title: stripHtml(item.title || ''),
      url: typeof item.link === 'string' ? item.link : '',
      description: '',
      score: 5,
      publishedAt: item.pubDate || '',
    })).filter((i) => i.title && i.url);
  } catch {
    return [];
  }
}
