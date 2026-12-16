import { fetchJson } from './lib/http.js';

/**
 * OAuth2 refresh token -> access token.
 * https://developers.google.com/identity/protocols/oauth2
 */
export async function getAccessToken({ clientId, clientSecret, refreshToken }) {
  const data = await fetchJson('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }).toString(),
  }, { retries: 1, timeoutMs: 20000 });

  if (!data.access_token) throw new Error('Token OAuth tidak diterima: ' + JSON.stringify(data));
  return data.access_token;
}

/**
 * Publish ke Blogger API v3.
 * isDraft=true -> post masuk Daftar Draft untuk ditinjau manual.
 */
export async function publishToBlogger({ title, html, labels }, cfg) {
  if (!cfg.blogId || !cfg.clientId || !cfg.clientSecret || !cfg.refreshToken) {
    throw new Error('Kredensial Blogger belum lengkap (BLOGGER_BLOG_ID, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN).');
  }
  const token = await getAccessToken(cfg);
  const url = `https://www.googleapis.com/blogger/v3/blogs/${encodeURIComponent(cfg.blogId)}/posts/`
    + (cfg.draft ? '?isDraft=true' : '');

  const post = await fetchJson(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ title, content: html, labels }),
  }, { retries: 1, timeoutMs: 30000 });

  return { id: post.id, url: post.url, status: post.status };
}
