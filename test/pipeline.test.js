import test from 'node:test';
import assert from 'node:assert/strict';

import { escapeHtml, formatDateId, hashUrl, stripHtml, truncate, wibDateKey } from '../src/lib/text.js';
import { isSpam, matchesNiche, rank } from '../src/score.js';
import { dedupe, pruneHashes } from '../src/dedup.js';

test('stripHtml membuang tag dan entity', () => {
  assert.equal(stripHtml('<p>Halo <b>dunia</b> &amp; teman</p>'), 'Halo dunia teman');
  assert.equal(stripHtml('  spasi   berlebih  '), 'spasi berlebih');
});

test('truncate memotong dengan elipsis', () => {
  assert.equal(truncate('abcdef', 5), 'abcd…');
  assert.equal(truncate('abc', 5), 'abc');
});

test('hashUrl menormalkan host, kapital, dan trailing slash', () => {
  assert.equal(hashUrl('https://Example.com/a/'), hashUrl('https://example.com/a'));
  assert.notEqual(hashUrl('https://example.com/a'), hashUrl('https://example.com/b'));
});

test('escapeHtml meng-escape karakter XML/HTML', () => {
  assert.equal(escapeHtml('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});

test('wibDateKey memakai zona WIB (UTC+7)', () => {
  // 20:00 UTC = 03:00 WIB tanggal berikutnya
  assert.equal(wibDateKey(new Date('2026-12-16T20:00:00Z')), '2026-12-17');
  assert.equal(wibDateKey(new Date('2026-12-16T05:00:00Z')), '2026-12-16');
});

test('formatDateId', () => {
  assert.equal(formatDateId('2026-12-16'), '16 Des 2026');
});

test('matchesNiche: sumber AI lolos, HN umum harus mengandung AI/tech', () => {
  assert.equal(matchesNiche({ source: 'GitHub Trending', title: 'foo/bar', description: '' }), true);
  assert.equal(matchesNiche({ source: 'Hacker News', title: 'New LLM reasoning model released', description: '' }), true);
  assert.equal(matchesNiche({ source: 'Hacker News', title: 'Best pasta recipe in Rome', description: 'italian food' }), false);
});

test('isSpam menolak judi/NSFW', () => {
  assert.equal(isSpam({ title: 'Free casino betting bonus', description: '' }), true);
  assert.equal(isSpam({ title: 'NSFW content dump', description: '' }), true);
  assert.equal(isSpam({ title: 'Rilis model AI baru', description: 'open source' }), false);
});

test('rank mengurutkan berdasarkan finalScore', () => {
  const items = [
    { title: 'biasa', source: 'Hacker News', score: 1, publishedAt: new Date().toISOString() },
    { title: 'LLM populer', source: 'Hacker News', score: 20, publishedAt: new Date().toISOString() },
  ];
  const ranked = rank(items);
  assert.equal(ranked[0].title, 'LLM populer');
});

test('dedupe membuang duplikat batch dan yang sudah pernah diposting', () => {
  const items = [
    { url: 'https://a.com/x' },
    { url: 'https://a.com/x/' },
    { url: 'https://a.com/y' },
  ];
  const out = dedupe(items);
  assert.equal(out.length, 2);

  const posted = { [hashUrl('https://a.com/y')]: { date: '2026-12-01' } };
  assert.equal(dedupe(items, posted).length, 1);
});

test('pruneHashes menghapus riwayat lama', () => {
  const old = { date: '2020-01-01' };
  const recent = { date: new Date().toISOString().slice(0, 10) };
  const out = pruneHashes({ h1: old, h2: recent }, 180);
  assert.deepEqual(Object.keys(out), ['h2']);
});
