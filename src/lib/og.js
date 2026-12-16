import { fetchWithTimeout } from './http.js';

/**
 * Ambil gambar preview (og:image / twitter:image) dari halaman sumber.
 * Dipakai hanya untuk item yang masuk digest, sebagai gambar tautan.
 */
export async function fetchOgImage(url, timeoutMs = 8000) {
  try {
    const res = await fetchWithTimeout(url, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PromptStudioRadar/1.0; +https://radar.promptstudio.my.id)',
        Accept: 'text/html',
      },
    }, timeoutMs);
    if (!res.ok) return '';
    const type = res.headers.get('content-type') || '';
    if (!type.includes('text/html')) return '';

    const html = (await res.text()).slice(0, 400000);
    const match = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)
      || html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
    if (!match) return '';

    const image = new URL(match[1], url).href;
    return /^https?:/i.test(image) ? image : '';
  } catch {
    return '';
  }
}
