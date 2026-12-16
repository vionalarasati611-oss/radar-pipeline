# radar-pipeline

Pipeline otomasi **Prompt Studio Radar**: ambil data publik → skor → filter niche → dedup → ringkas (LLM) → susun digest → tulis `latest.json` → (opsional) publish ke Blogger sebagai draft.

## Alur

```
Sumber publik (HN, GitHub, Reddit RSS, YouTube, Dev.to, Google Trends)
      │
      ▼
GitHub Actions (cron tiap 3 jam)
  ambil → skor → filter niche → buang spam/NSFW → dedup (hash URL)
        → ringkas (LLM) → susun digest
      │                          │
      ▼                          ▼
docs/latest.json            Blogger API v3 (posts.insert, draft)
(disajikan GitHub Pages)     → post nyata, bisa diindeks Google
```

## Prasyarat

- Akun GitHub
- Node.js 20+ (untuk uji lokal)
- Kredensial Blogger OAuth (lihat `../DELIVERABLE-6-OAUTH-BLOGGER.md`)
- API key YouTube (opsional)
- API key LLM (opsional; tanpa key dipakai ringkasan fallback dari deskripsi)

## Setup lokal

```bash
npm install
cp .env.example .env      # isi kredensial (jangan commit .env)
npm run dry              # uji tanpa mengirim ke Blogger
```

`npm run dry` mencetak HTML digest ke terminal dan tidak membutuhkan kredensial Blogger.

## Secrets di GitHub

Repo → **Settings → Secrets and variables → Actions**.

### Secrets

| Nama | Fungsi |
| --- | --- |
| `BLOGGER_BLOG_ID` | ID blog tujuan (angka panjang di URL dashboard Blogger) |
| `GOOGLE_CLIENT_ID` | OAuth2 client untuk Blogger API |
| `GOOGLE_CLIENT_SECRET` | OAuth2 client secret |
| `GOOGLE_REFRESH_TOKEN` | Untuk mendapat access token tanpa login ulang |
| `YOUTUBE_API_KEY` | YouTube Data API v3 (opsional) |
| `LLM_API_KEY` | Pembuat ringkasan (opsional) |

`GITHUB_TOKEN` otomatis tersedia di Actions.

### Variables (bukan secret)

| Nama | Contoh |
| --- | --- |
| `LLM_BASE_URL` | `https://generativelanguage.googleapis.com/v1beta/openai` |
| `LLM_MODEL` | `gemini-2.0-flash` |

> Semua kunci **hanya** di GitHub Secrets. Jangan pernah menaruhnya di template Blogger atau kode sisi klien.

## GitHub Pages untuk `latest.json`

1. Repo → **Settings → Pages**
2. Source: **Deploy from a branch**
3. Branch: `main`, folder: **/docs**
4. URL jadi: `https://vionalarasati611-oss.github.io/radar-pipeline/latest.json`

Widget di `template.xml` sudah memakai URL itu (`CONFIG.DATA_URL`), jadi tidak perlu diubah lagi.

## Aturan pengaman (built-in)

| Aturan | Implementasi |
| --- | --- |
| Batas posting per hari | `MAX_POSTS_PER_DAY` (default 3) dihitung dari `data/posted.json` |
| Jam tayang | `PUBLISH_HOURS_WIB` (default `7,13,19`), di luar itu hanya update `latest.json` |
| Mode draft | `BLOGGER_DRAFT=true` → post masuk daftar Draft untuk ditinjau |
| Sumber gagal | `Promise.allSettled` → sumber dilewati, proses lanjut |
| Dedup | Hash URL (SHA-256, 16 char) terhadap `data/posted.json` |
| Notifikasi gagal | Aktifkan email notifikasi workflow di GitHub Actions |

## Format `latest.json` (dipakai widget)

```json
{
  "generatedAt": "2026-12-16T09:00:00.000Z",
  "trending": [{ "title": "...", "url": "https://...", "source": "Hacker News" }],
  "hn":     [{ "title": "...", "url": "https://...", "source": "Hacker News", "summary": "..." }],
  "github": [{ "title": "owner/repo", "url": "https://github.com/...", "source": "GitHub Trending" }],
  "reddit": [{ "title": "...", "url": "https://...", "sub": "LocalLLaMA" }],
  "youtube":[{ "title": "...", "url": "https://...", "channel": "..." }],
  "devto":  [{ "title": "...", "url": "https://dev.to/...", "source": "Dev.to" }]
}
```

## Struktur repo

```
radar-pipeline/
  .github/workflows/radar.yml   # cron tiap 3 jam
  src/
    index.js                   # orkestrasi satu siklus
    config.js                  # env + default
    sources/                   # hn, github, reddit, youtube, devto, trends
    score.js                   # skor + filter niche
    dedup.js                   # hash URL
    summarize.js               # prompt sistem + panggil LLM
    digest.js                  # susun judul/HTML/label
    publish.js                 # Blogger API v3
    lib/                       # http (timeout+retry), log, text
  data/posted.json             # riwayat hash + jumlah post per hari
  docs/latest.json             # data widget (GitHub Pages)
```

## Uji lokal tanpa kredensial

```bash
npm run dry
```

## Troubleshooting

| Gejala | Penyebab / solusi |
| --- | --- |
| `Reddit: 0 item` | Reddit memblokir IP datacenter. Pipeline tetap jalan; kurangi subreddit atau biarkan kosong. |
| `LLM gagal ...` | API key / model salah. Digest tetap dibuat dengan ringkasan fallback. |
| `Kredensial Blogger belum lengkap` | Isi 4 secret Blogger, atau jalankan `npm run dry`. |
| Post tidak muncul meski pipeline sukses | Di luar jam tayang atau batas harian tercapai. Cek log Actions. |
| `HTTP 401` dari Google | Refresh token kedaluwarsa/dicabut. Ulangi OAuth (Deliverable 6). |
| Widget tidak menampilkan data | `CONFIG.DATA_URL` di template masih placeholder `USERNAME`, atau GitHub Pages belum aktif. |
