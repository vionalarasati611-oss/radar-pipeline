import { fetchJson } from '../lib/http.js';

/**
 * YouTube Data API v3 (butuh API key; kuota 10.000 unit/hari, search = 100 unit).
 */
export async function fetchYouTube({ apiKey, query = 'AI prompt engineering', maxResults = 5 } = {}) {
  if (!apiKey) return [];
  const url = 'https://www.googleapis.com/youtube/v3/search'
    + `?part=snippet&type=video&order=date&maxResults=${maxResults}`
    + `&q=${encodeURIComponent(query)}&key=${apiKey}`;
  const data = await fetchJson(url);
  return (data.items || [])
    .filter((i) => i?.id?.videoId)
    .map((i) => ({
      source: 'YouTube',
      label: 'YouTube',
      title: i.snippet?.title || '',
      url: `https://www.youtube.com/watch?v=${i.id.videoId}`,
      description: i.snippet?.description || '',
      score: 10,
      publishedAt: i.snippet?.publishedAt,
      extra: { channel: i.snippet?.channelTitle, image: `https://i.ytimg.com/vi/${i.id.videoId}/hqdefault.jpg` },
    }));
}
