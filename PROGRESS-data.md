# PROGRESS-data.md — Data Layer & Storage (Fase 2, Zero-Cost First MVP)

Log progres data agent. 2026-12-08 ~08:12–08:20 WIB. (Jangan edit PROGRESS.md.)

## Yang dibangun

### 1. Database asumsi lokal (JSON)
- `src/data/assumptions.json` — v1.0.0, `lastUpdated` 2026-12-08, mata uang IDR,
  inflasi default 3,0%, disclaimer "ASUMSI ILUSTRATIF" di level file.
- **13 aset, 7 kategori**: Deposito & Kas (deposito-idr); Obligasi & SBN
  (sbn-ori, obligasi-global); Reksa Dana (rdpu, rdpt, rd-campuran, rds);
  Saham (ihsg, sp500); Emas & Komoditas (emas); Properti (properti);
  Kripto (btc, eth).
- Setiap aset: id, name, category, description, skenario pesimistis/base/
  optimistis (annualReturn + volatility, %), fees {managementFee,
  transactionFee, note}, tax {rate, note}, inflationDefault, riskLevel 1–5 +
  riskLabel, liquidity, sources [{name, url, accessedAt, status, note}],
  lastUpdated 2026-12-08, isDemo (false untuk semua aset).
- Angka return KONSERVATIF & ILUSTRATIF: deposito base 4,5%, SBN 6,25%,
  RDPU 4,5%, RDPT 6%, RDS 9%, IHSG 9% (vol 20%), emas 6%, properti 6,5%,
  S&P 500 8%, obligasi global 4%, BTC 15% (vol 65%), ETH 18% (vol 75%).
- Sumber: setiap aset punya sumber "Asumsi internal CAPITALENS (ilustrasi)"
  (status `illustrative`) + sitasi resmi bila aturannya terverifikasi di
  DATA_SOURCES.md (LPS TBP 4,25% & penjaminan Rp2 miliar; SBN kupon 10%
  final & min. Rp1 juta; reksa dana investor 0% pajak; IDX 1 lot = 100 lembar,
  T+2) dengan status `verified`. Aturan pajak yang TIDAK ada di
  DATA_SOURCES.md (PPh saham 0,1%, PPh properti 2,5%, pajak kripto 0,1%,
  withholding dividen AS 15%, PPh emas) dicantumkan dengan status
  `unverified` + catatan "cek peraturan terbaru". Tidak ada scraping;
  tidak ada statistik resmi yang di-inventarisasi sebagai fakta.
- `src/lib/data/assumptions.ts` — loader dengan API persis sesuai mandat:
  `getAssets()`, `getAsset(id)`, `getAssetsByCategory(category)`,
  `listCategories()`, plus `getDatabaseMeta()` dan tipe `AssetAssumption`,
  `Scenario`, `AssetSource`, `AssumptionsDatabase`.

### 2. Dataset demo
- `src/data/demo/demo-ihsg-monthly.csv` (12 baris, Jan–Des 2025, sintetis)
  dan `src/data/demo/demo-gold-monthly.csv` (12 baris, sintetis), keduanya
  ber-header komentar "DATASET DEMO — data ilustrasi, bukan data historis
  resmi", plus `src/data/demo/README.md`. Terverifikasi ter-parse bersih
  oleh Papa Parse (12 baris, 0 error).

### 3. Impor CSV — `src/lib/data/csvImport.ts` (Papa Parse)
- `parseHistoricalCsv(text)` → `{ rows: {date, close}[], errors: string[] }`:
  header wajib `date,close` (kolom tambahan open/high/low/volume/symbol/
  source diizinkan), validasi tanggal YYYY-MM-DD kalender & close numerik
  ≥ 0, baris komentar `#` diabaikan, baris buruk dilewati dengan pesan
  berbahasa Indonesia bernomor baris, batas 10.000 baris.
- `parseAssumptionsCsv(text)` → `{ rows, errors }`: header wajib
  `name`/`asset` + `base`, opsional `pessimistic`/`optimistic`/`volatility`
  (default pesimistis = base−5, optimistis = base+5, volatilitas 0);
  validasi rentang return −100..500%, volatilitas 0..200%, dan konsistensi
  pesimistis ≤ base ≤ optimistis. Konstanta `MAX_CSV_ROWS = 10_000` diekspor.

### 4. Storage IndexedDB (Dexie) — `src/lib/storage/db.ts` + `types.ts`
- Database `CapitalensDB` v1, tabel: simulations, preferences,
  riskAssessments, goals, customAssumptions, portfolios, datasets.
- API persis sesuai mandat: `saveSimulation`, `listSimulations`,
  `getSimulation`, `deleteSimulation`, `savePreference`, `getPreference`,
  `saveRiskAssessment`, `listRiskAssessments`, `saveGoal`, `listGoals`,
  `saveCustomAssumption`, `listCustomAssumptions`, `savePortfolio`,
  `listPortfolios`, `saveDataset`, `listDatasets`, `exportAllData`,
  `importAllData`, `deleteAllData`, `exportSimulationsCsv`.
- `exportAllData()` → JSON backup `{version, app, exportedAt, data}`.
  `importAllData()` memvalidasi struktur SEBELUM menulis (JSON valid,
  field `data` ada, tiap tabel array objek dengan `id`/`key` string);
  baris tanpa id dilewati + dilaporkan; mengembalikan
  `{imported, errors}`. `exportSimulationsCsv()` dengan escaping CSV
  yang benar. `deleteAllData()` mengosongkan semua tabel dalam satu
  transaksi. Guest-first: tanpa akun, tanpa cloud sync.
- Tipe diekspor dari `src/lib/storage/types.ts` (Simulation, Preference,
  RiskAssessment, Goal, CustomAssumption, Portfolio, Dataset, BackupData,
  TableName). `db` (instance Dexie) juga diekspor untuk kebutuhan test/
  diagnostik.

### 5. Dependensi test
- `fake-indexeddb` 6.2.9 diinstal sebagai devDependency
  (`npm install -D fake-indexeddb --legacy-peer-deps`). Catatan: instalasi
  tanpa flag gagal dengan ERESOLVE karena konflik peer yang SUDAH ADA di
  scaffold (@vitejs/plugin-react 6.3.0 vs @babel/core 8) — bukan disebabkan
  fake-indexeddb. `--legacy-peer-deps` hanya memengaruhi resolusi install
  ini. Efek samping: `package-lock.json` ditulis ulang besar-besaran oleh
  npm saat re-resolusi; `package.json` hanya bertambah satu baris
  fake-indexeddb, dependensi lain tidak berubah.

## Verifikasi (nyata, dijalankan 2026-12-08)

- `npx vitest run` (file milik data agent saja, 01:14 WIB):
  **4 file, 31/31 LULUS** — assumptions 8, csvImport 10, db 10, smoke 3.
  Durasi 4,63 dtk. Dexie terverifikasi jalan dengan fake-indexeddb
  (bukan mock) — CRUD, backup/restore round-trip, import-invalid, dan
  CSV export semuanya lolos.
- `npm run build` — **BERHASIL** (`tsc -b && vite build`, 1,50 dtk):
  2675 modul, JS 453,67 kB (gzip 148,06 kB), CSS 30,40 kB; PWA precache
  10 entries (488,34 KiB). Tidak ada perubahan config scaffold yang
  diperlukan (impor JSON diterima tsc apa adanya).
- `npm run lint` (oxlint) — 0 error, 2 warning (keduanya di file scaffold
  `src/components/ui/button.tsx`, bukan file baru).
- Perbaikan selama build: 2 error tipe awal diperbaiki (input save*
  tidak lagi mewajibkan `updatedAt`; `e.row` Papa Parse yang opsional).
- Demo CSV terverifikasi ter-parse: masing-masing 12 baris, 0 error.

## Catatan / UNVERIFIED

- **Bukan dari pekerjaan ini, tapi ditemukan saat verifikasi akhir
  (~08:20 WIB):** `npx vitest run` penuh menunjukkan **2 test GAGAL di
  `src/lib/finance/__tests__/npvIrr.test.ts`** (milik finance agent,
  bukan data agent — saya tidak menyentuh file itu): IRR `-100,+120`
  menghasilkan 0,1999999972 vs ekspektasi 0,2 (toleransi `toBeCloseTo`
  10 desimal terlalu ketat; selisih 2,8e-9) dan IRR dari tebakan awal
  −0,5 menghasilkan 0,0889633530 vs 0,0889633947 (selisih 4,2e-8,
  toleransi 8 desimal). Ini soal presisi/toleransi solver IRR, bukan
  kesalahan logika besar. Total saat itu: 81/83 lolos, 1 file gagal
  (finance). Perlu ditindaklanjuti finance agent (longgarkan toleransi
  atau perketat iterasi solver).
- **UNVERIFIED (sengaja, sesuai aturan pelabelan):** tarif pajak saham
  0,1%, properti 2,5%, kripto PPh 22 0,1% + PPN 0,11%, withholding
  dividen AS 15%, dan PPh 22 emas — semuanya ditandai `unverified` di
  JSON dan harus dicek ke peraturan terbaru sebelum dipakai sebagai fakta.
  Indeks properti resmi (BI SHPR) juga `unverified` cakupannya.
- Dexie diuji dengan fake-indexeddb di jsdom (bukan browser nyata);
  perilaku IndexedDB di browser sungguhan belum diuji (perlu cek manual
  via `npm run preview` nanti).
- Tidak ada deployment, repo GitHub, atau secret yang dibuat/ditambah.
- Dokumen di `~/workspace/capitalens/` tidak disentuh; `PROGRESS.md`
  tidak disentuh.
