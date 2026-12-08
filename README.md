# CAPITALENS AI

Platform simulasi investasi & kecerdasan finansial **Indonesia-first** —
100% client-side, **Zero-Cost First**.

> Simulasi & edukasi investasi, bukan saran keuangan. Semua perhitungan
> berjalan di perangkat pengguna; data tidak pernah dikirim ke server mana pun.

## Prinsip Zero-Cost First

- **Tanpa backend Python, tanpa VPS, tanpa database berbayar, tanpa server
  yang selalu menyala.** Aplikasi ini statis: build → sajikan file statis.
- **Tanpa deployment publik** (sampai Karina menyetujui) dan **tanpa repo
  GitHub** (sampai Karina menyetujui).
- **Tanpa secret / API key di mana pun.** AI (Gemini free tier / Ollama)
  opsional, nonaktif secara default, kunci hanya dari input pengguna di UI.
- Data pengguna hanya di **IndexedDB (Dexie)** di perangkat sendiri.

## Stack

| Lapisan | Teknologi |
| --- | --- |
| Framework | React 19.3.1 + Vite 8.4.0 + TypeScript 7.0.2 (strict) |
| Routing | react-router-dom 7.18.7 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) + token shadcn/ui-style |
| UI | Primitif shadcn-style hand-written + Radix UI + class-variance-authority |
| Animasi & ikon | framer-motion (Motion) 15.0.1, lucide-react 1.88.0 |
| Grafik | Apache ECharts 6.1.0 |
| Angka presisi | Decimal.js 10.6.0 (jangan pakai `number` mentah untuk uang) |
| Storage lokal | Dexie 4.4.7 (IndexedDB) |
| Data | Papa Parse 5.7.1 (impor CSV), jsPDF 4.2.1 (ekspor PDF) |
| Statistik | simple-statistics 8.0.0 |
| PWA | vite-plugin-pwa 2.0.0 (offline shell, auto-update) |
| Test | Vitest 5.1.2 (jsdom), Playwright 1.65.2 (Chromium) |

Versi lengkap & ter-pin ada di `package.json` (semua versi exact, tanpa `^`/`~`).

## Menjalankan

```bash
# install (butuh egress proxy di mesin ini)
NODE_USE_ENV_PROXY=1 npm install

# dev server → http://localhost:5173
npm run dev

# build produksi (tsc strict + vite build) → dist/
npm run build

# preview build produksi
npm run preview

# unit test
npm test            # vitest run
npm run test:watch  # mode watch

# E2E test (Chromium; browser sudah ter-cache di ~/.cache/ms-playwright)
npm run test:e2e        # playwright test
npm run test:e2e:list   # daftar spec saja
```

Node v24.22.1, npm 10.9.4 (versi saat scaffold).

## Struktur

```
src/
  App.tsx                 # routing (10 rute)
  main.tsx
  index.css               # Tailwind v4 + design tokens (light/dark)
  components/
    ui/                   # primitif shadcn-style: button, card, input, label,
                          #   select, tabs, badge, separator, dialog, progress,
                          #   slider, switch
    layout/AppLayout.tsx  # sidebar + topnav (label Indonesia) + dark-mode toggle
  pages/
    DashboardPage.tsx     # dashboard (kartu ringkasan + tautan cepat)
    SimulatorPage.tsx     # simulator investasi (tab Investasi/Properti/FIRE/Deposito & Obligasi, Monte Carlo)
    PerbandinganPage.tsx  # perbandingan 2–3 aset berdampingan
    RisikoPage.tsx        # kuesioner profil risiko (8 pertanyaan)
    TujuanPage.tsx        # goal planner
    WawasanPage.tsx       # Smart Insight Engine + status Gemini/Ollama
    SimulasiPage.tsx      # simulasi tersimpan (daftar/muat/hapus/ekspor/impor)
    MetodologiPage.tsx    # metodologi & rumus
    SumberDataPage.tsx    # sumber data, tabel aset, impor CSV → backtest
    PengaturanPage.tsx    # preferensi, info penyimpanan, peringatan kehilangan data browser
  lib/
    utils.ts              # cn() — clsx + tailwind-merge
    finance/              # mesin finansial (20 fungsi deterministik, Decimal.js)
    data/                 # basis data asumsi lokal (13 aset, 7 kategori)
    insights/             # Smart Insight Engine (12 aturan deterministik)
    storage/              # Dexie DB (IndexedDB)
    ai/                   # STUB, nonaktif → AI agent (Gemini/Ollama opsional)
    __tests__/smoke.test.ts
tests/e2e/smoke.spec.ts   # smoke E2E Playwright
```

## Rute

| Rute | Halaman |
| --- | --- |
| `/` | Dashboard |
| `/simulator` | Simulator Investasi |
| `/perbandingan` | Perbandingan Produk |
| `/risiko` | Profil Risiko |
| `/tujuan` | Tujuan Keuangan |
| `/wawasan` | Wawasan Cerdas |
| `/simulasi` | Simulasi Tersimpan |
| `/metodologi` | Metodologi |
| `/sumber-data` | Sumber Data |
| `/pengaturan` | Pengaturan |

Semua 10 halaman sudah terimplementasi (Monte Carlo ada sebagai bagian dari Simulator).

## Status

MVP selesai & terverifikasi 2026-12-08 (lihat `PROGRESS.md` dan `VALIDATION.md`).
