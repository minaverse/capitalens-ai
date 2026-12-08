# VALIDATION.md — CAPITALENS AI Phase 2 (Zero-Cost First MVP)

> **Validasi akhir independen — 2026-12-08, ~08:30–08:45 WIB.**
> Dilakukan oleh agen validasi independen (bukan agen pembangun). Semua perintah
> dijalankan ulang dari nol; tidak ada klaim builder yang diterima tanpa bukti.
> Tidak ada deployment publik, repo GitHub, perubahan infrastruktur, atau secret
> yang dibuat. Tidak ada kode aplikasi yang diubah (tidak ada perbaikan yang
> diperlukan — semua tes lolos pada percobaan pertama).

## 1. Ringkasan hasil

| Pemeriksaan | Hasil |
|---|---|
| `npm run build` (`tsc -b && vite build`) | **PASS** — 3528 modul, built in 2.88s; PWA precache 15 entri (2636.41 KiB); `dist/sw.js` + workbox ter-generate |
| `npx vitest run` (suite penuh) | **PASS — 147/147, 19 file** (15.97s). Per-file: compound 14, monteCarlo 10, csvImport 10, db 10, insights 10, projection 9, fire 9, mortgage 9, depositBond 11, npvIrr 10, assumptions 8, ai 4, format 8, inflation 8, backtest 6, index 2, property 4, simulator (komponen) 2, smoke 3 |
| `npx playwright test` (suite bawaan, terhadap build produksi via `npm run preview`) | **PASS — 4/4** (home, simulator + chart, navigasi, kuesioner risiko) |
| Smoke test independen (skrip Playwright terpisah, 24 cek terhadap build produksi) | **PASS — 24/24**, 0 console/page error |
| Oracle independen (Python venv `~/workspace/capitalens/venv` vs engine TS) | **PASS — 4/4** (lihat §3) |
| Secrets sweep | **BERSIH** — tidak ada secret (lihat §5) |
| Cost audit re-check | **Terkonfirmasi** untuk konfigurasi default IDR 0; 2 catatan kecil (lihat §4) |

Catatan: 2 kegagalan `npvIrr.test.ts` yang sempat dicatat data agent pada
~08:20 WIB (toleransi `toBeCloseTo` terlalu ketat; selisih 2,8e-9 dan 4,2e-8)
**sudah tidak ada** pada validasi akhir ini — `npvIrr.test.ts` lolos 10/10
dalam suite penuh 147/147.

## 2. Smoke test browser (build produksi, `npm run preview` port 5173)

Skrip independen (Playwright Chromium, viewport 1280×900; file sementara,
dihapus setelah jalan) — semua PASS:

| # | Alur | Bukti |
|---|---|---|
| 1 | Home loads | Heading "Selamat datang di CAPITALENS AI" + navigasi utama terlihat |
| 2 | Simulator: proyeksi + chart | "Nilai akhir nominal" tampil; chart `projection-chart` 926×320 px; Monte Carlo p10/p50/p90 tampil setelah klik "Jalankan Monte Carlo" |
| 3 | Simpan simulasi → terdaftar | "Simulasi Tersimpan"; di `/simulasi` muncul "Validasi Akhir 2026-12-08", "Daftar simulasi (1)" |
| 4 | Perbandingan 2 aset | 13 checkbox aset; chart tampil; tabel ≥2 baris (3 baris ter-render) |
| 5 | Kuesioner risiko (8 pertanyaan, 32 radio) | Setelah jawab semua: "Profilmu: Agresif" (skor 4 di semua pertanyaan) |
| 6 | Goal planner | Target Rp500jt / 10 thn / 8% / dana awal Rp50jt → "Setoran bulanan yang dibutuhkan Rp2.112.326" — **cocok persis dengan hitungan Python independen** (§3) |
| 7 | Wawasan | Kartu rule-based tampil ("Proyeksi SBN Ritel… selama 10 tahun"); "Analisis berbasis aturan (rule-based), bukan AI generatif"; kartu "Gemini (Google AI) — NONAKTIF" |
| 8 | CSV import (Sumber Data) | "Muat demo IHSG" → "Berhasil memuat 12 baris dari \"Demo IHSG (sintetis)\"" + hasil backtest tampil |
| 9 | Pengaturan | "Peringatan kehilangan data" tampil; DataManager: Unduh backup (JSON), Unduh simulasi (CSV), Impor backup (JSON), "Hapus semua data" (konfirmasi dua langkah) |
| 10 | Metodologi + disclaimer | Halaman `/metodologi` memuat rumus/asumsi/label; footer home: "bukan saran keuangan" |
| 11 | Service worker (PWA) | `navigator.serviceWorker.getRegistration()` → `registered: http://localhost:5173/ active=true` |
| 12 | Offline (`context.setOffline(true)`) | App shell + navigasi tetap tampil; simulasi tersimpan "Validasi Akhir 2026-12-08" tetap terdaftar (IndexedDB lokal) |
| 13 | Console/page errors | **(none)** selama seluruh smoke test |

Semua 10 rute terverifikasi termuat: `/`, `/simulator`, `/perbandingan`,
`/risiko`, `/tujuan`, `/wawasan`, `/simulasi`, `/metodologi`, `/sumber-data`,
`/pengaturan`. Tidak ada halaman placeholder tersisa.

## 3. Verifikasi angka kunci (oracle independen)

Oracle Python (`~/workspace/capitalens/venv/bin/python`, Decimal presisi 28)
vs engine TypeScript (dijalankan lewat Vitest sementara, file dihapus setelah
jalan — 4/4 PASS):

| Perhitungan | Oracle Python | Engine TS | Status |
|---|---|---|---|
| Bunga majemuk Rp10jt @10%, 5 thn | Rp16.105.100 | `futureValueLumpSum(10jt, 0.10, 5)` = 16.105.100 | ✅ cocok |
| Real rate Fisher @10% nominal, 4% inflasi | 5,7692% | `realRate(0.10, 0.04)` = 0,0576923077 | ✅ cocok |
| FV disesuaikan inflasi Rp16.105.100 @4%, 5 thn | Rp13.237.218,25 | `inflationAdjusted(16.105.100, 0.04, 5)` = 13.237.218,25 | ✅ cocok |
| Setoran bulanan tujuan Rp500jt/10thn/8%/awal Rp50jt (annuity due) | Rp2.112.326 | `goalRequiredMonthly(500jt, 10, 0.08, 50jt)` = 2.112.326; tampil sama di UI `/tujuan` | ✅ cocok |

Catatan: dua percobaan pertama skrip oracle saya memakai nama/signatur fungsi
yang salah (`compoundFutureValue` tidak ada; `inflationAdjusted` adalah
`inflationAdjusted(value, inflationRate, years)` — mendiskon nilai nominal ke
daya beli hari ini). Itu kesalahan skrip validasi saya, bukan bug aplikasi;
setelah diperbaiki dengan signatur benar, keempat nilai cocok persis.

## 4. Cost audit re-check (2026-12-08)

Klaim di `~/workspace/capitalens/COST_AUDIT.md` dan `FREE_TIER_LIMITS.md`
dicek ulang terhadap sumber web saat ini (pencarian 2026-12-08). Hasil:

| Layanan | Klaim dokumen | Hasil re-check |
|---|---|---|
| **Cloudflare Pages Free** | $0, tanpa kartu; request & bandwidth statis unlimited; 500 build/bln; 1 konkuren; timeout 20 mnt; 20.000 file/deployment; 25 MiB/file; 100 proyek; 100 domain kustom | ✅ **Terkonfirmasi** (beberapa sumber independen, data Nov–Des 2026; Pages limits page terakhir di-update 5 Sep 2026). Catatan: Cloudflare kini mengarahkan proyek baru ke Workers Static Assets sebagai platform utama; Pages tetap tersedia. |
| **GitHub Free** | $0; repo unlimited; Actions ~2.000 mnt Linux/bln (privat), publik unlimited; storage 500 MB; file ≤100 MiB | ✅ **Terkonfirmasi**, dengan catatan: sejak 28 Okt 2026 kuota Actions dinyatakan dalam dolar (**$12/bln ≈ 2.000 menit Linux** @ $0,006/mnt), bukan menit. Nilai "~2.000 menit" tetap benar sebagai ekuivalen; disarankan memperbarui redaksi saat review berikutnya. Overage hanya terjadi bila billing diaktifkan. |
| **Gemini API free tier** | $0, tanpa billing; batas per model UNVERIFIED; kuota habis = 429; reset RPD tengah malam Pacific; data free tier dapat dipakai Google untuk meningkatkan produk | ✅ **Terkonfirmasi**. Lineup model sudah berganti (kini mis. Gemini 4 Hydrogen, 3.5 Flash-Lite; per-model tetap hanya tampil di AI Studio). Perubahan baru: sejak 28 Mei 2026 kunci baru hanya berlaku untuk Gemini API; kunci unrestricted lama ditolak/diblokir sejak 7 Mei 2026. Tidak berdampak pada MVP — Mode B **DISABLED** di aplikasi. |
| **Supabase Free** (ditunda, tidak dipakai) | $0; 2 proyek aktif; DB 500 MB; storage 1 GB; bandwidth 5 GB egress + 5 GB cached; 50.000 MAU; 500.000 Edge Function; auto-pause setelah 1 minggu tidak aktif | ✅ **Terkonfirmasi** (sumber Nov–Des 2026). Nuansa: sumber sekunder umumnya menulis "5 GB egress"; rincian "5 GB cached egress" tambahan berasal dari halaman pricing Supabase — total 10 GB tetap dapat dipertahankan, cek ulang saat review berikutnya. |
| **CoinGecko Demo** (opsional) | $0, tanpa kartu; 100 call/mnt; 10.000 kredit/bln; histori 365 hari; atribusi wajib; lisensi komersial TIDAK termasuk | ✅ **Terkonfirmasi** (pricing CoinGecko, dibaca 26 Nov 2026; Basic $29/bln tahunan / $35 bulanan — tidak dipakai). |
| **Ollama** (opsional, lokal) | $0 open source (Apache-2.0); batas = hardware sendiri | ✅ **Terkonfirmasi** untuk Ollama sendiri; lisensi per model tetap UNVERIFIED (sesuai dokumen). |
| **Vercel Hobby, TraderSpy, Netlify, Yahoo Finance** | UNVERIFIED | Tetap **UNVERIFIED** — tidak dicek ulang karena bukan deployment utama / tidak dipakai. |

**Kesimpulan biaya: target IDR 0 untuk konfigurasi default TERCAPAI dan
terkonfirmasi.** Aplikasi inti (kalkulator, simulasi, insight rule-based,
penyimpanan lokal, hosting statis) tidak memakai layanan berbayar apa pun.
Satu-satunya jalur menuju tagihan adalah aktivasi eksplisit layanan berbayar
di masa depan; tidak ada kartu kredit terikat, tidak ada auto-upgrade, dan
Gemini/Mode B dinonaktifkan di kode (`getGeminiStatus()` selalu
`{ enabled: false }`, `requestGeminiAnalysis()` selalu throw).
Tidak ada layanan yang diklaim "gratis selamanya" atau "unlimited" tanpa bukti
— dokumen sudah memakai label UNVERIFIED di tempat yang tepat.

## 5. Secrets sweep

| Pemeriksaan | Hasil |
|---|---|
| File `.env*` di repo (di luar `node_modules`) | **Tidak ada** |
| Pola kredensial entropi tinggi di `src/` + config (`AKIA…`, `ghp_…`, `sk-…`, `AIza…`, `xox…`, `BEGIN PRIVATE KEY`) | **Tidak ada** |
| Identifier `apiKey` / `api_key` / `API_KEY` / `accessToken` / `secret` / `password` di `src/` | **Tidak ada** |
| Assignment kunci di `dist/` | **Tidak ada** |
| `.gitignore` | Mencakup `node_modules`, `dist`, `*.local`, log — memadai |

Observasi (bukan temuan secret): bundle `dist/` mengandung URL
`https://cdnjs.cloudflare.com/ajax/libs/pdfobject/…` di dalam kode library
jsPDF — itu fallback library untuk mode output `pdfobjectnewwindow` yang
**tidak dipakai** aplikasi (aplikasi memakai `doc.save()`). Tidak ada request
jaringan ke host itu dari kode aplikasi. Satu-satunya `fetch()` di `src/`
adalah di `src/lib/ai/ollama.ts` ke endpoint lokal default
`http://localhost:11434` (opsional, nonaktif default). URL eksternal lain di
bundle (`ojk.go.id`, `bi.go.id`, `idx.co.id`, `kemenkeu.go.id`, `lps.go.id`,
`github.com`, `react.dev`) adalah string sitasi/tautan di data asumsi dan
dokumen, bukan pemanggilan jaringan.

## 6. Tabel 12 kriteria penerimaan

| # | Kriteria | Status | Bukti |
|---|---|---|---|
| 1 | Perhitungan inti bekerja tanpa internet | **PASS** | Offline test (§2 #12): app shell + simulasi tersimpan usable offline; semua perhitungan lokal (Decimal.js di browser); tidak ada `fetch` ke layanan eksternal kecuali Ollama localhost opsional |
| 2 | Simulator bekerja tanpa API key AI | **PASS** | Simulator penuh jalan tanpa kunci apa pun; Gemini `getGeminiStatus()` = disabled; tidak ada field input API key di UI |
| 3 | Bandingkan aset tanpa feed data berbayar | **PASS** | `/perbandingan`: 13 aset dari `src/data/assumptions.json` (data asumsi lokal + sitasi); chart + tabel tampil; tanpa panggilan API harga |
| 4 | Simulasi tersimpan tanpa database cloud | **PASS** | Dexie/IndexedDB lokal ("CapitalensDB"); simpan → terdaftar di `/simulasi`; 10 tes `db.test.ts` lolos; tanpa Supabase (ditunda) |
| 5 | Insight tetap tersedia saat kuota AI habis | **PASS** | Smart Insight Engine rule-based selalu aktif (Mode A); kartu insight tampil; Gemini NONAKTIF secara desain — tidak ada ketergantungan kuota |
| 6 | Data historis dapat diimpor via CSV | **PASS** | `/sumber-data`: demo IHSG ter-parse 12 baris + backtest tampil; `csvImport.test.ts` 10/10; validasi header/OHLCV di `csvImport.ts` |
| 7 | Proyeksi diberi label transparan | **PASS** | `DisclaimerBanner` ("Simulasi (asumsi)" — ilustrasi, bukan jaminan, bukan saran); `/metodologi` mendokumentasikan rumus, asumsi, dan 4 label (Simulasi/Ilustrasi/Historis/Proyeksi probabilistik); demo CSV berlabel "SINTETIS" |
| 8 | Akurasi perhitungan diuji independen | **PASS** | 147 tes Vitest lolos incl. test vector keuangan; oracle Python independen 4/4 cocok persis (§3); goal planner UI cocok dengan Python |
| 9 | Tidak ada langganan berbayar yang dibutuhkan | **PASS** | Cost audit re-check §4: konfigurasi default IDR 0 terkonfirmasi; tidak ada kata "langganan/bayar/upgrade" bermakna komersial di `src/` (hanya "harga properti", "harga historis", "biaya pengelolaan") |
| 10 | Tidak ada auto-upgrade berbayar | **PASS** | Tidak ada kode upgrade/pembayaran/checkout di `src/`; tidak ada kartu kredit terikat pada layanan wajib (Cloudflare Pages Free & GitHub Free tidak memintanya); layanan opsional gagal anggun (429 → fallback Mode A) |
| 11 | Data finansial sensitif dilindungi | **PASS** | Guest-first tanpa akun; data hanya di IndexedDB same-origin; tidak ada data yang dikirim keluar (sweep §5 + tidak ada fetch eksternal); tidak pernah meminta seed phrase/private key/password/API key; backup JSON + hapus-semua (konfirmasi dua langkah) tersedia di Pengaturan; peringatan kehilangan data tampil |
| 12 | Antarmuka premium, responsif, aksesibel | **PASS (dengan catatan)** | Mobile 390×844 (4 rute): **0 px horizontal overflow**; drawer menu "Buka menu"/"Tutup menu" tersedia; cek a11y dasar di `/simulator`: 0 img tanpa alt, 0 button tanpa nama, 0 input tanpa label, `lang="id"`, judul halaman benar; dark-mode toggle + palet navy/emerald/amber. **Catatan:** audit WCAG formal (axe) belum dijalankan — lihat §7. |

## 7. Celah & observasi yang tersisa (bukan kegagalan)

1. **Bundle utama besar (observasi performa, bukan fungsional).** `dist/assets/index-*.js`
   2.265,61 kB (gzip 743,34 kB) — Vite memperingatkan chunk >500 kB. Penyebab:
   ECharts + jsPDF dalam satu chunk. Workaround sudah diterapkan UI agent
   (`maximumFileSizeToCacheInBytes: 3 MiB` agar precache PWA tidak gagal).
   Perbaikan: code-splitting via `import()` dinamis (mis. muat ECharts/jsPDF
   lazy) — disarankan sebelum rilis publik, tidak memblokir MVP.
2. **Audit aksesibilitas formal belum ada.** Cek a11y di sini hanya dasar
   (label, nama tombol, alt, `lang`, overflow mobile). Jalankan axe-core /
   Playwright `axe` sebelum rilis publik untuk klaim WCAG yang kuat.
3. **Offline di perangkat nyata belum diuji.** Offline di sini diuji via
   Playwright `context.setOffline(true)` (berhasil). Instalasi PWA +
   pemakaian offline di perangkat/Chrome nyata belum diverifikasi.
4. **Deployment masih blocker (di luar validasi ini).** Sesuai
   `DEVELOPMENT_CHECKLIST.md` / AGENTS.md: repo GitHub aplikasi + persetujuan
   deployment Karina belum ada. Aplikasi hanya berjalan lokal (`npm run
   preview`); tidak ada yang di-deploy oleh validasi ini.
5. **Redaksi kecil untuk review dokumen berikutnya:** kuota GitHub Actions
   kini dinyatakan $12/bln (≈2.000 menit Linux) sejak 28 Okt 2026; rincian
   egress Supabase (5 GB + 5 GB cached) layak dicek ulang saat review 3-bulanan.
6. **Tarif pajak/regulasi UNVERIFIED tetap ditandai benar** di
   `assumptions.json` (saham 0,1%, properti 2,5%, kripto, dividen AS 15%,
   emas) — jangan dipakai sebagai fakta sebelum dicek ke peraturan terbaru.

## 8. Artefak validasi

- Laporan ini: `~/workspace/capitalens-app/VALIDATION.md`
- Log progres: `~/workspace/capitalens-app/PROGRESS.md` (bagian "Validasi akhir")
- Skrip smoke sementara (`validate-smoke.tmp.mjs`, `goal-check.tmp.mjs`,
  `mobile-check.tmp.mjs`) dan test oracle sementara
  (`oracle-check.tmp.test.ts`) **dihapus setelah jalan** — tidak ada file
  sementara yang tersisa di repo. Satu-satunya perubahan persisten di repo:
  laporan ini + entri PROGRESS.md + hasil `dist/` dari `npm run build`.

## 9. Putusan

**MVP Phase 2 LULUS validasi akhir.** 12/12 kriteria penerimaan PASS
(1 dengan catatan audit a11y formal). Build, 147 tes unit, 4 tes e2e, dan
24 cek smoke browser semuanya lolos; angka kunci cocok persis dengan oracle
Python independen; tidak ada secret; target biaya IDR 0 terkonfirmasi ulang
terhadap sumber vendor per 2026-12-08. Siap untuk langkah berikutnya
(repo GitHub + deployment) setelah Karina menyetujui — keduanya di luar
cakupan validasi ini.
