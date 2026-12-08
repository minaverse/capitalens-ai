# PROGRESS-ui.md — CAPITALENS AI Phase 2 (UI agent)

Log progres implementasi halaman MVP. `PROGRESS.md` tidak disentuh.

## 2026-12-08 — Implementasi halaman MVP (semua 10 rute)

### Yang dibangun

**Komponen bersama (`src/components/`)**
- `ProjectionChart.tsx` — satu komponen ECharts untuk seluruh aplikasi: init di
  `useEffect`, dispose saat unmount, ResizeObserver, tooltip format IDR, palet
  tetap (terang/gelap), dukungan pita persentil (p10–p90) untuk Monte Carlo.
- `finance-ui.tsx` — `PageMotion`, `PageHeader`, `StatCard`, `Field`,
  `NumberField`, `DisclaimerBanner` (label wajib "Simulasi (asumsi)"),
  helper unduh file.
- `DataManager.tsx` — ekspor JSON/CSV, impor backup JSON, hapus semua data
  (konfirmasi dua langkah); dipakai Simulasi Tersimpan + Pengaturan.

**Halaman (`src/pages/`, satu file per halaman; `other-pages.tsx` dihapus)**
- Dashboard — hitungan Dexie (simulasi & tujuan), contoh proyeksi SBN 10 thn
  + grafik, 4 tautan cepat.
- Simulator — tab Investasi / Properti / FIRE / Deposito & Obligasi:
  pemilih aset (13 aset, `getAssets`), skenario pesimis/basis/optimis/kustom,
  `projectGrowth` + grafik nominal/riil/disetor, statistik (disetor, nominal,
  riil, keuntungan, biaya, pajak), tabel tahunan, simpan ke Dexie, ekspor PDF
  (jsPDF) & CSV (Papa Parse). Properti: `propertyProjection` + KPR
  (`mortgagePayment`, 12 baris amortisasi). FIRE: `fireNumber`, `yearsToFire`,
  `passiveIncomeEstimate`, `goalRequiredMonthly` 10 thn. Deposito & Obligasi:
  `depositMaturity` (catatan bebas pajak ≤ Rp7.500.000) + `bondPrice`.
  Monte Carlo: `runMonteCarloInWorker` (fallback thread utama), tombol eksplisit,
  500–5000 iterasi, fan chart p10–p90 + kartu p10/p50/p90.
- Perbandingan — pilih 2–3 aset, parameter sama, grafik multi-aset + tabel
  (nominal/riil/disetor/keuntungan/risiko).
- Risiko — kuesioner 8 pertanyaan (skor 1–4) → Konservatif/Moderat/Agresif +
  alokasi contoh, simpan ke Dexie + riwayat.
- Tujuan — `goalRequiredMonthly`, grafik proyeksi vs garis target, simpan ke
  Dexie + daftar tujuan dengan progress bar.
- Wawasan — `generateInsights` dari `src/lib/insights` (terintegrasi statis,
  lihat catatan di bawah), kartu wawasan dikelompokkan per kategori; banner
  "Analisis berbasis aturan (rule-based), bukan AI generatif"; Gemini
  DISABLED via `getGeminiStatus()`; Ollama via `getOllamaStatus()` + input
  endpoint + "Tes koneksi" (gagal dengan pesan jelas).
- Simulasi Tersimpan — daftar simulasi Dexie, detail params/hasil, hapus,
  "Muat di Simulator" (handoff sessionStorage `capitalens:prefill`), DataManager.
- Metodologi — 11 bagian rumus berbahasa sederhana + aturan pelabelan angka +
  disclaimer.
- Sumber Data — tabel 13 aset (sumber + status terverifikasi/ilustratif +
  lastUpdated), impor CSV (`parseHistoricalCsv` → `backtest` + grafik kurva
  ekuitas + statistik), tombol demo (2 CSV sintetis via `?raw`), simpan dataset.
- Pengaturan — preferensi (inflasi default, skenario default → dipakai
  Simulator), info penyimpanan (hitungan per tabel), peringatan kehilangan data
  browser, DataManager, petunjuk instalasi PWA.

**Lainnya**
- `src/App.tsx` — impor per halaman. `AppLayout` — label nav `/simulasi`
  diubah "Simulasi Monte Carlo" → "Simulasi Tersimpan" (Monte Carlo tinggal di
  Simulator, sesuai brief).
- Tes: `src/pages/__tests__/simulator.test.tsx` (2 tes renderToStaticMarkup);
  `tests/e2e/smoke.spec.ts` ditulis ulang (4 tes: home, simulator + chart,
  navigasi dashboard → perbandingan → wawasan, kuesioner risiko).

### API / kontrak — yang ditemukan
- `AssetAssumption` memakai `scenarios: { pessimistic, base, optimistic }`
  (bukan field `pessimistic/base/optimistic` langsung); `fees` =
  `{ managementFee, transactionFee, note }`, `tax` = `{ rate, note }`,
  `riskLevel` 1–5 + `riskLabel`, `inflationDefault` per aset. Semua halaman
  memakai bentuk asli ini.
- **Insights SUDAH mendarat saat pembangunan** (modul paralel): `src/lib/insights`
  (`generateInsights`, `Insight`, `InsightInput` — cocok persis dengan kontrak)
  + `src/lib/ai` (`getGeminiStatus`, `getOllamaStatus`, `DEFAULT_OLLAMA_ENDPOINT`).
  Wawasan memakai impor statis — tidak ada fallback dinamis lagi.
- `InsightInput.params` bertipe `ProjectionParams` (sesuai kontrak).

### Perbaikan di luar halaman (minimal, dilaporkan)
- `vite.config.ts`: `workbox.maximumFileSizeToCacheInBytes` dinaikkan ke 3 MiB —
  build PWA gagal karena chunk utama 2,26 MB (ECharts + jsPDF) melebihi batas
  default 2 MiB. tsc + vite sebelumnya sudah lolos.

### Verifikasi (nyata, 2026-12-08)
- `npm run build` — **PASS** (tsc + vite + PWA precache 15 entri, 2636 KiB).
  Peringatan ukuran chunk >500 kB tetap ada (bundle 2,26 MB) — tidak memblokir.
- `npx vitest run` — **PASS: 19 file, 147 tes** (termasuk 10 tes insights dan
  4 tes ai dari agen paralel + 2 tes komponen Simulator baru).
- `npx playwright test` — **PASS: 4/4** (home, simulator + chart, navigasi,
  kuesioner risiko).
- Tes sementara (dihapus setelah jalan): Monte Carlo di browser — fan chart
  muncul; simpan simulasi → muncul di Simulasi Tersimpan — **keduanya PASS**.

### Placeholder
- Tidak ada halaman placeholder tersisa. Semua 10 rute terimplementasi penuh.
