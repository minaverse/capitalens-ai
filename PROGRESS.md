# PROGRESS.md — CAPITALENS AI (Phase 2, Zero-Cost First MVP)

Log progres scaffold & verifikasi. Diperbarui setiap ada pekerjaan.

## 2026-12-08 ~08:05–08:12 WIB — Scaffold awal (scaffold agent)

### Yang dilakukan

1. **Scaffold Vite** — `npm create vite@latest . --template react-ts`
   (create-vite 9.4.0, non-interaktif). Berhasil langsung; tidak perlu scaffold manual.
2. **Install dependensi** (semua versi di-pin exact di `package.json`, tanpa `^`/`~`):
   - Runtime: react 19.3.1, react-dom 19.3.1, react-router-dom 7.18.7,
     tailwindcss 4.3.5, @tailwindcss/vite 4.3.5, clsx 2.1.1, tailwind-merge 3.7.3,
     class-variance-authority 0.7.1, lucide-react 1.88.0, framer-motion 15.0.1,
     echarts 6.1.0, decimal.js 10.6.0, dexie 4.4.7, papaparse 5.7.1,
     jspdf 4.2.1, simple-statistics 8.0.0, vite-plugin-pwa 2.0.0.
   - Radix UI (semua terinstal bersih): react-slot 1.5.3, react-label 2.1.20,
     react-select 2.4.4, react-dialog 1.3.4, react-tabs 1.2.4, react-slider 1.6.4,
     react-switch 1.4.4, react-progress 1.2.4, react-separator 1.2.3.
   - Dev: typescript 7.0.2, vite 8.4.0, @vitejs/plugin-react 6.3.0,
     vitest 5.1.2, @playwright/test 1.65.2, @types/react 19.3.0,
     @types/react-dom 19.3.0, @types/node 26.6.6, @types/papaparse 5.5.2,
     jsdom 31.0.1, oxlint 1.94.0.
   - Total: 442 + 51 paket terinstal (`npm install`, egress proxy
     `NODE_USE_ENV_PROXY=1`). Satu warning deprecated `glob@11.1.0` dari
     dependency transitif — tidak memblokir.
3. **Konfigurasi**
   - `vite.config.ts`: plugin react + tailwind + PWA (manifest `CAPITALENS`,
     `theme_color #0f2a4a`, service worker generateSW, precache app shell,
     runtime caching untuk `/data/*`; SW nonaktif di dev). Server/preview
     port 5173 strict.
   - `tsconfig.app.json`: ditambah `"strict": true` (template Vite tidak
     mengaktifkannya).
   - `vitest.config.ts`: environment jsdom, include `src/**/*.test.{ts,tsx}`.
   - `playwright.config.ts`: Chromium only, baseURL `http://localhost:5173`,
     webServer `npm run dev` (reuseExistingServer di luar CI).
   - `index.html`: `lang="id"`, judul & meta deskripsi CAPITALENS AI.
4. **shadcn/ui-style (tanpa CLI interaktif)**
   - `src/lib/utils.ts`: helper `cn()` (clsx + tailwind-merge).
   - `src/index.css`: Tailwind v4 `@import "tailwindcss"` + token shadcn-style
     (light/dark, `--radius 0.75rem`) + `@theme inline` mapping warna/semantik;
     palet premium fintech: navy `#0f2a4a` (primary), emerald (accent/gain),
     amber (warning).
   - Primitif di `src/components/ui/` (12): button, card, input, label, select,
     tabs, badge, separator, dialog, progress, slider, switch — memakai
     class-variance-authority + Radix UI (semua Radix terinstal bersih,
     tidak perlu fallback non-Radix).
5. **App shell** — `src/App.tsx` + `src/components/layout/AppLayout.tsx`:
   10 rute (react-router-dom), sidebar + topnav responsif (drawer di mobile),
   label Indonesia, toggle dark-mode (persist `localStorage`, hormati
   `prefers-color-scheme`), footer disclaimer "bukan saran keuangan".
   Dashboard berisi kartu ringkasan + tautan cepat; 9 halaman lain placeholder
   "Segera hadir" (`PlaceholderPage`, animasi framer-motion).
6. **Struktur `src/lib/` untuk agen berikutnya** — masing-masing dengan README
   berisi rencana isi & prinsip: `finance/` (engine), `data/` (basis data
   asumsi), `insights/` (Smart Insight Engine rule-based), `storage/` (Dexie),
   `ai/` (stub Gemini/Ollama — **nonaktif default, tanpa kunci**).
7. **Aset & bersih-bersih** — `public/pwa-icon.svg` (ikon SVG untuk manifest);
   file template Vite yang tak terpakai dihapus (`src/App.css`, `src/assets/`).
8. **Dokumen** — `README.md` (stack, cara jalan, prinsip zero-cost, struktur,
   rute) dan file ini.

### Verifikasi (nyata, dijalankan 2026-12-08 ~08:10 WIB)

- `npm run build` — **BERHASIL** (`tsc -b && vite build`).
  Output: `vite v8.4.1 building… ✓ 2675 modules transformed ✓ built in 1.88s`;
  `dist/index.html` 0.82 kB, JS 453.67 kB (gzip 148.06 kB), CSS 30.32 kB;
  PWA: `precache 10 entries (488.27 KiB)`, `dist/sw.js` + workbox ter-generate.
- `npx vitest run` — **3/3 LULUS** (`src/lib/__tests__/smoke.test.ts`):
  `1+1=2`, Decimal.js `0.1+0.2=0.3` (presisi), dan sanity check bunga majemuk
  `Rp10jt @10% 5thn = Rp16.105.100`. Durasi 2.29s.
- `npx playwright --version` — **1.65.2**. Browser Chromium sudah ter-cache
  (`chromium-1255`, Chrome for Testing 159.0.8154.6) — tidak perlu download.
- `npx playwright test --list` — **2 test** terdaftar di `tests/e2e/smoke.spec.ts`.
- `npx playwright test` — **2/2 LULUS** (Chromium): home page memuat shell
  CAPITALENS AI + navigasi; `/simulator` menampilkan "Segera hadir". 8.5s.

### Blocker

- **Tidak ada.** Semua verifikasi lolos di percobaan pertama setelah file
  ditulis (tidak ada kegagalan build/test yang perlu diperbaiki).

### Catatan / yang belum dilakukan

- Tidak ada deployment publik, tidak ada repo GitHub, tidak ada secret/API key
  — sesuai mandat.
- Mesin finansial, data asumsi, Insight Engine, dan Dexie DB masih placeholder
  (README penanda) — untuk agen berikutnya.
- ECharts, Dexie, Papa Parse, jsPDF, simple-statistics terinstal tapi belum
  dipakai di kode (akan dipakai agen berikutnya).
- PWA service worker hanya aktif di build produksi (`devOptions.enabled: false`
  di dev); belum diuji install/offline di browser nyata (perlu cek manual
  nanti via `npm run preview`).

## 2026-12-08 ~08:30–08:45 WIB — Validasi akhir (agen validasi independen)

Semua perintah dijalankan ulang dari nol; tidak ada klaim builder yang
diterima tanpa bukti. Tidak ada kode aplikasi yang diubah.

### Hasil tes (nyata)

- `npm run build` — **PASS** (`tsc -b && vite build`, 3528 modul, 2.88s;
  PWA precache 15 entri, 2636.41 KiB; `dist/sw.js` + workbox ter-generate).
- `npx vitest run` — **PASS: 147/147, 19 file** (15.97s). 2 kegagalan
  `npvIrr.test.ts` yang sempat dicatat data agent ~08:20 WIB sudah tidak ada
  (npvIrr 10/10).
- `npx playwright test` (suite bawaan, terhadap build produksi via
  `npm run preview`) — **PASS: 4/4**.
- Smoke test independen (Playwright, 24 cek terhadap build produksi) —
  **PASS: 24/24, 0 console/page error**: home; Simulator (proyeksi + chart
  926×320 + Monte Carlo p10/p50/p90); simpan simulasi → terdaftar di
  `/simulasi`; Perbandingan 2 aset (13 checkbox, tabel 3 baris);
  kuesioner risiko 8 pertanyaan → "Profilmu: Agresif"; Goal planner
  Rp500jt/10thn/8%/awal Rp50jt → Rp2.112.326; Wawasan (kartu rule-based +
  Gemini NONAKTIF); CSV demo IHSG 12 baris + backtest; Pengaturan
  (peringatan kehilangan data + backup JSON/CSV + hapus-semua 2 langkah);
  Metodologi + disclaimer; SW terdaftar (`active=true`); **offline
  (setOffline) app shell + simulasi tersimpan tetap usable**. Semua 10 rute
  termuat, tanpa placeholder tersisa.
- Oracle independen (Python venv `~/workspace/capitalens/venv` vs engine TS,
  4/4 PASS, cocok persis): FV Rp10jt @10% 5thn = Rp16.105.100; real rate
  Fisher = 5,7692%; FV disesuaikan inflasi = Rp13.237.218,25; setoran bulanan
  tujuan = Rp2.112.326 (cocok dengan UI `/tujuan`).
- Secrets sweep — **BERSIH**: tidak ada `.env`, tidak ada pola kredensial,
  tidak ada identifier `apiKey`/`secret`/`password` di `src/`, tidak ada
  assignment kunci di `dist/`. Satu-satunya `fetch()` di `src/` adalah
  Ollama ke `http://localhost:11434` (opsional, nonaktif default).
- Cost audit re-check (pencarian web 2026-12-08) — **IDR 0 terkonfirmasi**:
  Cloudflare Pages Free (unlimited request/bandwidth statis, 500 build/bln,
  20.000 file, 25 MiB/file); GitHub Free ($12/bln ≈ 2.000 mnt Linux sejak
  28 Okt 2026 — redaksi "~2.000 menit" tetap benar sebagai ekuivalen);
  Gemini free tier ($0, 429 saat kuota habis, data dapat dipakai Google);
  Supabase Free (2 proyek, 500 MB, auto-pause 1 minggu); CoinGecko Demo
  (10.000 kredit/bln, 100 call/mnt). Vercel/TraderSpy/Netlify tetap
  UNVERIFIED (bukan deployment utama / tidak dipakai).

### 12 kriteria penerimaan: 12/12 PASS

(1) kalkulasi offline, (2) simulator tanpa API key, (3) perbandingan tanpa
feed berbayar, (4) simpan lokal IndexedDB, (5) insight rule-based saat kuota
AI habis, (6) impor CSV + backtest, (7) label transparan
("Simulasi (asumsi)", Metodologi, demo "SINTETIS"), (8) akurasi diuji
independen (147 tes + oracle Python), (9) tanpa langganan berbayar,
(10) tanpa auto-upgrade, (11) data sensitif dilindungi (guest-first,
same-origin, tanpa pengiriman data keluar, backup + hapus-semua),
(12) premium/responsif/aksesibel — mobile 390px 0 px overflow, cek a11y
dasar lolos (0 img tanpa alt, 0 button tanpa nama, 0 input tanpa label,
`lang="id"`).

### Celah / observasi (bukan kegagalan)

- Bundle utama 2,27 MB (gzip 743 kB) — peringatan chunk Vite; code-splitting
  (lazy ECharts/jsPDF) disarankan sebelum rilis publik.
- Audit WCAG formal (axe) belum dijalankan — hanya cek a11y dasar.
- Offline di perangkat nyata + instalasi PWA belum diuji (hanya via
  Playwright `setOffline`).
- Deployment masih blocker: repo GitHub + persetujuan Karina belum ada;
  aplikasi hanya jalan lokal.
- Detail laporan lengkap: `VALIDATION.md` (di repo ini).
