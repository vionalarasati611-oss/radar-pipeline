import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { config } from './config.js';
import { log } from './lib/log.js';
import { wibDateKey, wibHour } from './lib/text.js';
import { fetchHackerNews } from './sources/hn.js';
import { fetchGitHubTrending } from './sources/github.js';
import { fetchReddit } from './sources/reddit.js';
import { fetchYouTube } from './sources/youtube.js';
import { fetchDevTo } from './sources/devto.js';
import { fetchGoogleTrends } from './sources/trends.js';
import { isSpam, matchesNiche, rank } from './score.js';
import { dedupe, pruneHashes } from './dedup.js';
import { summarize } from './summarize.js';
import { fetchOgImage } from './lib/og.js';
import { buildDigest, buildLatest } from './digest.js';
import { publishToBlogger } from './publish.js';

const POSTED_PATH = 'data/posted.json';
const LATEST_PATH = 'docs/latest.json';
const MAX_ITEMS = 5;

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

async function writeJson(file, value) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function collectSources() {
  const tasks = [
    ['Hacker News', () => fetchHackerNews(8)],
    ['GitHub', () => fetchGitHubTrending({ token: config.github.token })],
    ['Reddit', () => fetchReddit(config.reddit.subreddits)],
    ['YouTube', () => fetchYouTube(config.youtube)],
    ['Dev.to', () => fetchDevTo()],
    ['Google Trends', () => fetchGoogleTrends('ID')],
  ];

  const results = await Promise.allSettled(tasks.map(([, fn]) => fn()));
  const items = [];
  results.forEach((result, i) => {
    const [name] = tasks[i];
    if (result.status === 'fulfilled') {
      items.push(...result.value);
      log.info(`${name}: ${result.value.length} item`);
    } else {
      // Satu sumber gagal: lewati, jangan hentikan seluruh proses.
      log.warn(`${name} gagal: ${result.reason?.message || result.reason}`);
    }
  });
  return items;
}

function isPublishWindow() {
  if (config.dryRun || config.blogger.forcePublish) return true;
  return config.blogger.publishHoursWib.includes(wibHour());
}

async function main() {
  const dateKey = wibDateKey();
  const posted = await readJson(POSTED_PATH, { hashes: {}, postsByDate: {} });

  log.info(`Siklus mulai untuk ${dateKey} (WIB ${wibHour()}:00), mode ${config.dryRun ? 'DRY RUN' : 'normal'}`);

  const raw = await collectSources();
  log.info(`Total item mentah: ${raw.length}`);

  const filtered = raw.filter((item) => matchesNiche(item) && !isSpam(item));
  const fresh = dedupe(filtered, posted.hashes);
  const ranked = rank(fresh);
  log.info(`Setelah filter niche/spam/dedup: ${ranked.length}`);

  // latest.json selalu diperbarui (widget live), terlepas dari jadwal posting.
  await writeJson(LATEST_PATH, buildLatest(ranked, ranked.slice(0, 8)));
  log.info(`latest.json ditulis (${ranked.length} kandidat).`);

  const postsToday = Number(posted.postsByDate?.[dateKey] || 0);
  if (!isPublishWindow()) {
    log.info('Di luar jam tayang. Hanya latest.json yang diperbarui.');
    return;
  }
  if (!config.dryRun && postsToday >= config.blogger.maxPostsPerDay) {
    log.info(`Batas harian tercapai (${postsToday}/${config.blogger.maxPostsPerDay}). Berhenti.`);
    return;
  }

  const picked = ranked.slice(0, MAX_ITEMS);
  if (!picked.length) {
    log.info('Tidak ada kandidat baru. Tidak ada post.');
    return;
  }

  // Lengkapi gambar preview untuk item yang masuk digest.
  for (const item of picked) {
    if (!item.extra?.image || item.extra.image.includes('favicons')) {
      const image = await fetchOgImage(item.url);
      if (image) item.extra = { ...(item.extra || {}), image };
    }
  }

  const summaries = [];
  for (const item of picked) {
    summaries.push(await summarize(item, { llm: config.llm, logger: log }));
  }

  const digest = buildDigest(picked, summaries, dateKey);
  log.info(`Digest siap: "${digest.title}" (${digest.labels.join(', ')})`);

  if (config.dryRun) {
    log.info('DRY RUN: post tidak dikirim ke Blogger. HTML:');
    console.log('\n' + digest.html + '\n');
    return;
  }

  const result = await publishToBlogger(digest, config.blogger);
  log.info(`Berhasil: post ${result.status} id=${result.id} url=${result.url || '(draft)'}`);

  posted.postsByDate = posted.postsByDate || {};
  posted.postsByDate[dateKey] = postsToday + 1;
  posted.hashes = posted.hashes || {};
  for (const item of picked) {
    posted.hashes[item.hash] = { url: item.url, title: item.title, date: dateKey };
  }
  posted.hashes = pruneHashes(posted.hashes, 180);
  await writeJson(POSTED_PATH, posted);
  log.info(`posted.json diperbarui (${Object.keys(posted.hashes).length} hash).`);
}

main().catch((err) => {
  log.error(err.stack || err.message || err);
  process.exitCode = 1;
});
