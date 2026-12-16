import { fetchJson } from '../lib/http.js';
import { stripHtml } from '../lib/text.js';

/**
 * Hacker News front page via Algolia API.
 */
export async function fetchHackerNews(limit = 8) {
  const url = `https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=${limit}`;
  const data = await fetchJson(url);
  return (data.hits || [])
    .filter((h) => h.title || h.story_title)
    .map((h) => ({
      source: 'Hacker News',
      label: 'Hacker News',
      title: h.title || h.story_title,
      url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`,
      discussionUrl: `https://news.ycombinator.com/item?id=${h.objectID}`,
      description: h.story_text ? stripHtml(h.story_text) : '',
      score: Number(h.points || 0) + Number(h.num_comments || 0) * 0.5,
      publishedAt: h.created_at,
      extra: { points: h.points, comments: h.num_comments },
    }));
}
