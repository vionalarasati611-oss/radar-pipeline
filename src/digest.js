import { escapeHtml, formatDateId, truncate } from './lib/text.js';

const TIPS = [
  'Tips prompt: minta model menunjukkan asumsinya dulu, lalu minta alternatif jawaban. Hasilnya jarang sekali jalan.',
  'Tips prompt: sertakan contoh output yang diinginkan. Satu contoh pendek biasanya lebih efektif daripada satu paragraf instruksi.',
  'Tips prompt: pecah tugas besar menjadi langkah kecil dan minta verifikasi di tiap langkah.',
  'Tips prompt: untuk coding, minta penjelasan singkat sebelum patch agar kamu bisa menilai perubahannya.',
  'Tips prompt: minta model menyebutkan bagian yang tidak pasti, bukan hanya jawaban yang yakin.',
  'Tips prompt: simpan prompt yang berhasil ke Prompt Library dan beri nama versi, supaya mudah dibandingkan.',
];

function fmtNumber(n) {
  return new Intl.NumberFormat('id-ID').format(Number(n) || 0);
}

function reason(item) {
  const e = item.extra || {};
  switch (item.source) {
    case 'GitHub Trending': {
      const parts = ['Repo baru yang sedang naik di GitHub'];
      if (e.stars) parts.push(`dengan ${fmtNumber(e.stars)} stars`);
      if (e.language) parts.push(`ditulis dengan ${e.language}`);
      return `${parts.join(' ')}. Layak dibaca source code atau README-nya.`;
    }
    case 'Hacker News': {
      const det = [];
      if (e.points) det.push(`${fmtNumber(e.points)} poin`);
      if (e.comments) det.push(`${fmtNumber(e.comments)} komentar`);
      return `Ramai dibahas di Hacker News${det.length ? ` (${det.join(', ')})` : ''}. Bagian komentarnya sering berisi pengalaman praktis.`;
    }
    case 'Reddit':
      return `Sedang dibahas di komunitas r/${e.subreddit || 'reddit'}. Cocok untuk melihat pengalaman pengguna nyata.`;
    case 'YouTube':
      return `Video dari channel ${e.channel || 'YouTube'}. Enak ditonton sambil mengerjakan hal lain.`;
    case 'Dev.to':
      return `Ditulis oleh ${e.author || 'developer'} di Dev.to${e.reactions ? ` (${fmtNumber(e.reactions)} reaksi)` : ''}.`;
    default:
      return 'Menarik untuk diikuti perkembangan diskusinya.';
  }
}

function joinId(list) {
  if (!list.length) return 'berbagai sumber';
  if (list.length === 1) return list[0];
  return `${list.slice(0, -1).join(', ')} dan ${list[list.length - 1]}`;
}

function opener(items, dateKey) {
  const labels = [...new Set(items.map((i) => i.label))].slice(0, 3);
  return [
    `Ini radar singkat untuk ${formatDateId(dateKey)}: ${items.length} temuan dari ${joinId(labels)} yang paling menonjol.`,
    'Semua ringkasan dibuat singkat, dan tautan ke sumber asli selalu disertakan.',
    'Pilih yang relevan dengan pekerjaanmu, lalu baca detailnya di sumber.',
  ].join(' ');
}

export function buildDigest(items, summaries, dateKey) {
  const pairs = items.map((item, i) => ({ item, summary: summaries[i] })).filter((p) => p.summary?.layak !== false);

  const title = `${pairs.length} Temuan AI & Dev Tools Pilihan Hari Ini (${formatDateId(dateKey)})`;

  const itemsHtml = pairs.map(({ item, summary }, i) => `
    <h2>${i + 1}. <a href="${escapeHtml(item.url)}" rel="noopener nofollow" target="_blank">${escapeHtml(item.title)}</a></h2>
    ${item.extra?.image ? `<p><img alt="" loading="lazy" src="${escapeHtml(item.extra.image)}" style="max-width:480px;border-radius:10px"/></p>` : ''}
    <p><strong>Ringkasan:</strong> ${escapeHtml(summary.ringkasan)}</p>
    <p><strong>Kenapa menarik:</strong> ${escapeHtml(reason(item))}</p>
    <p><a href="${escapeHtml(item.url)}" rel="noopener nofollow" target="_blank">Sumber asli</a> · <span>${escapeHtml(item.source)}</span></p>
  `).join('\n');

  const tip = TIPS[Math.floor(Date.now() / 864e5) % TIPS.length];

  const html = `
    <p>${escapeHtml(opener(pairs.map((p) => p.item), dateKey))}</p>
    ${itemsHtml}
    <h2>Analisis singkat</h2>
    <p>Pola yang terlihat hari ini: proyek AI yang praktis dan mudah dicoba lebih cepat naik daripada yang hanya berisi konsep. Repo kecil dengan README jelas dan contoh penggunaan sering mengalahkan proyek besar yang dokumentasinya tipis.</p>
    <p>${escapeHtml(tip)}</p>
    <p><em>Ringkasan dibuat dengan bantuan AI dari judul dan deskripsi publik, ditinjau manusia sebelum terbit. Sumber asli ditautkan di setiap item.</em></p>
  `.trim();

  const labels = [...new Set([
    ...pairs.map((p) => p.summary.kategori),
    'AI & Tech',
  ])].slice(0, 8);

  return { title, html, labels };
}

function slim(item) {
  return {
    title: item.title,
    url: item.url,
    source: item.source,
    summary: truncate(item.description || '', 140),
    image: item.extra?.image || '',
    ...(item.extra?.subreddit ? { sub: item.extra.subreddit } : {}),
    ...(item.extra?.channel ? { channel: item.extra.channel } : {}),
  };
}

export function buildLatest(ranked, trending) {
  const by = (source) => ranked.filter((i) => i.source === source).slice(0, 5).map(slim);
  return {
    generatedAt: new Date().toISOString(),
    trending: trending.slice(0, 8).map((i) => ({ title: i.title, url: i.url, source: i.source })),
    hn: by('Hacker News'),
    github: by('GitHub Trending'),
    reddit: by('Reddit'),
    youtube: by('YouTube'),
    devto: by('Dev.to'),
  };
}
