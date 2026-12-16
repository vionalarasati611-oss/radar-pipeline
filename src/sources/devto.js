import { fetchJson } from '../lib/http.js';

/**
 * Dev.to artikel populer 7 hari terakhir, tag ai.
 */
export async function fetchDevTo(limit = 8) {
  const data = await fetchJson(`https://dev.to/api/articles?tag=ai&top=7&per_page=${limit}`);
  return (data || []).map((a) => ({
    source: 'Dev.to',
    label: 'AI & Tech',
    title: a.title,
    url: a.url,
    description: a.description || '',
    score: 8 + Number(a.public_reactions_count || 0) * 0.1,
    publishedAt: a.published_at,
    extra: { author: a.user?.name, reactions: a.public_reactions_count, image: a.cover_image || a.social_image || '' },
  }));
}
