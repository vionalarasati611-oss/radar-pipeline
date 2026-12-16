import { fetchJson } from './lib/http.js';
import { truncate } from './lib/text.js';

export const ALLOWED_CATEGORIES = [
  'GitHub Trending', 'Hacker News', 'Reddit', 'YouTube', 'AI & Tech', 'Tools',
];

export const SYSTEM_PROMPT = `Kamu editor teknologi untuk Prompt Studio Radar.
Tugas: meringkas satu item berita atau repo dalam Bahasa Indonesia.
Aturan:
1. Maksimal 2 kalimat, netral, faktual.
2. Hanya gunakan informasi yang ada pada data masukan. Jangan menambah klaim.
3. Pertahankan istilah teknis dalam Inggris.
4. Jangan menyalin kalimat asli. Tulis ulang dengan kata sendiri.
5. Jika data kurang jelas, tulis: "Detail belum jelas, lihat sumber."
6. Keluarkan JSON: {"ringkasan":"...","kategori":"...","layak":true/false,"alasan_tolak":"..."}
7. Setel layak=false untuk spam, NSFW, ujaran kebencian, atau klaim yang tampak hoaks.`;

function userPrompt(item) {
  return [
    `Judul: ${item.title}`,
    `Sumber: ${item.label} (${item.source})`,
    `URL: ${item.url}`,
    `Deskripsi: ${truncate(item.description || '(kosong)', 600)}`,
    item.extra ? `Metadata: ${JSON.stringify(item.extra)}` : '',
    '',
    'Kategori yang diizinkan: GitHub Trending, Hacker News, Reddit, YouTube, AI & Tech, Tools.',
  ].filter(Boolean).join('\n');
}

function parseJsonContent(content) {
  const text = String(content || '').trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try { return JSON.parse(text.slice(start, end + 1)); } catch { /* abaikan */ }
    }
    return null;
  }
}

function fallback(item) {
  return {
    ringkasan: truncate(item.description || 'Detail belum jelas, lihat sumber.', 220),
    kategori: ALLOWED_CATEGORIES.includes(item.label) ? item.label : 'AI & Tech',
    layak: true,
    alasanTolak: '',
  };
}

/**
 * Ringkas satu item via LLM (endpoint kompatibel OpenAI).
 * Gagal / tanpa key -> fallback deskripsi singkat.
 */
export async function summarize(item, { llm, logger }) {
  if (!llm.apiKey) return fallback(item);

  try {
    const data = await fetchJson(`${llm.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${llm.apiKey}`,
      },
      body: JSON.stringify({
        model: llm.model,
        temperature: 0.3,
        max_tokens: 300,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt(item) },
        ],
      }),
    }, { retries: 1, timeoutMs: 30000 });

    const content = data?.choices?.[0]?.message?.content;
    const parsed = parseJsonContent(content);
    if (!parsed) return fallback(item);

    return {
      ringkasan: truncate(parsed.ringkasan || '', 260) || fallback(item).ringkasan,
      kategori: ALLOWED_CATEGORIES.includes(parsed.kategori) ? parsed.kategori : fallback(item).kategori,
      layak: parsed.layak !== false,
      alasanTolak: parsed.layak === false ? String(parsed.alasan_tolak || 'Tidak layak') : '',
    };
  } catch (err) {
    logger?.warn?.(`LLM gagal untuk "${item.title}": ${err.message}`);
    return fallback(item);
  }
}
