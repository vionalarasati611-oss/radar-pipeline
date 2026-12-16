import { fetchJson } from '../lib/http.js';

/**
 * Repo GitHub baru dengan topik AI, urut stars.
 * Token opsional (longgarkan rate limit).
 */
export async function fetchGitHubTrending({ token = '', days = 14, limit = 8 } = {}) {
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const q = encodeURIComponent(`created:>${since} topic:ai stars:>10`);
  const url = `https://api.github.com/search/repositories?q=${q}&sort=stars&order=desc&per_page=${limit}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'prompt-studio-radar',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const data = await fetchJson(url, { headers });
  return (data.items || []).map((r) => ({
    source: 'GitHub Trending',
    label: 'GitHub Trending',
    title: r.full_name,
    url: r.html_url,
    description: r.description || '',
    score: Math.log10((r.stargazers_count || 0) + 10) * 10,
    publishedAt: r.created_at,
    extra: { stars: r.stargazers_count, forks: r.forks_count, language: r.language, image: `https://opengraph.githubassets.com/1/${r.full_name}` },
  }));
}
