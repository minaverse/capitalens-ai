# PROGRESS — Smart Insight Engine & AI Stubs (Fase 2)

Tanggal: 2026-12-08 (WIB)
Status: **SELESAI** — Smart Insight Engine (Mode A, rule-based) + stub AI (Mode B/C) terimplementasi, dites, dan build lolos.
Tidak menyentuh: `~/workspace/capitalens/` docs, `src/lib/finance/` (engine), `src/lib/data/`, `src/lib/storage/`, `PROGRESS.md`. Tidak ada deploy, repo baru, atau secrets.

## File yang dibuat/diubah

### Smart Insight Engine — `src/lib/insights/`
- `types.ts` (baru) — `InsightSeverity`, `Insight`, `InsightInput`, `InsightScenario`. Kontrak persis seperti brief: `InsightInput = { params, points, assetName, riskLevel, goalTarget?, scenario? }`.
- `rules.ts` (baru) — `generateInsights(input): Insight[]` + `RULE_BASED_FOOTER`.
- `index.ts` (baru) — API publik modul.
- `__tests__/insights.test.ts` (baru) — 10 tes Vitest.
- `README.md` (diperbarui dari scaffold) — status implemented + tabel aturan.

### AI stubs — `src/lib/ai/`
- `gemini.ts` (baru) — `getGeminiStatus()` → `{ enabled: false, reason }`; `requestGeminiAnalysis()` selalu reject dengan pesan DINONAKTIFKAN. Tanpa kunci, tanpa fetch ke Google.
- `ollama.ts` (baru) — `OllamaConfig`, `DEFAULT_OLLAMA_ENDPOINT` (`http://localhost:11434`), `getOllamaStatus()` (fetch `/api/tags`, timeout 3 detik, tidak pernah throw), `requestOllamaAnalysis()` (POST `/api/generate`, hanya bila dipanggil eksplisit).
- `index.ts` (baru) — API publik modul.
- `__tests__/ai.test.ts` (baru) — 4 tes Vitest.
- `README.md` (diperbarui dari scaffold) — alasan penonaktifan Gemini + prinsip keamanan Ollama.

## Aturan yang diimplementasi (`generateInsights`, deterministik, urutan tetap)

| id | Pemicu |
| --- | --- |
| `summary` | selalu — total setoran vs nilai akhir & keuntungan |
| `inflation` | inflasi > 0; alert bila keuntungan riil ≤ 0, warning bila < 10% setoran, info bila di atas inflasi |
| `fees` | biaya > 20% keuntungan → warning, > 50% → alert; 0 biaya → info |
| `tax` | pajak > 25% keuntungan → warning |
| `goal-gap` | `goalTarget` diisi; kurang → warning + tambahan bulanan via `goalRequiredMonthly`; tercapai → success |
| `risk-return` | risiko ≥ 4 + return < 6% → warning; return ≥ 12% + risiko ≥ 4 → info; risiko ≤ 2 + return < 4% → info |
| `horizon` | ≤ 3 thn + risiko ≥ 3 → warning; ≥ 10 thn → info compounding |
| `liquidity` | risiko ≥ 4 → dana darurat terpisah; skenario pesimis → cadangan likuid (generik, sesuai kontrak input) |
| `scenario` | pesimis → warning; optimis/dasar → info |
| `diversification` | selalu — panduan edukasi generik |
| `dividends` | bila ada dividen (reinvest vs payout) |
| `no-projection` | bila `points` kosong |

Setiap body wawasan diakhiri penanda wajib: "Analisis berbasis aturan (rule-based), bukan AI generatif — bersifat edukasi, bukan saran finansial personal, dan bukan jaminan hasil." Tidak ada saran beli/jual instrumen tertentu atau jaminan hasil di mana pun.

## Hasil tes — `npx vitest run` (2026-12-08)

- File baru: `insights.test.ts` 10/10 lolos, `ai.test.ts` 4/4 lolos (14 tes).
- Seluruh suite: **18 file, 145 tes, semuanya lolos** (131 tes lama tetap hijau).
- Kasus kunci terverifikasi: peringatan inflasi muncul saat inflasi 6% > return 3% (alert, "daya beli menurun"); insight goal-gap muncul saat target 2× proyeksi (warning + tambahan bulanan); peringatan biaya muncul dengan fee 3%/thn vs return 8% (warning/alert); output deterministik (dua panggilan identik).

## Hasil build — `npm run build` (2026-12-08)

- `tsc -b` lolos (strict, tanpa error) + `vite build` sukses.
- Output: `dist/assets/index-DsdR-og8.js` 453,67 kB (gzip 148,06 kB), CSS 31,79 kB, PWA generateSW 10 entries (489,70 KiB), built in 1,38 dtk.
- Catatan: modul insights/ai belum diimpor komponen UI (UI agent paralel), jadi belum masuk bundle — sudah ter-type-check oleh `tsc -b`.

## Wording penonaktifan Gemini (verbatim, `GEMINI_DISABLED_MESSAGE`)

> "Mode Gemini (Mode B) DINONAKTIFKAN: aplikasi statis ini tidak memiliki proxy server-side yang aman untuk menyimpan kunci API Gemini, sehingga kunci API tidak boleh dimasukkan ke kode client-side. Mengaktifkan Gemini membutuhkan desain proxy + tinjauan keamanan + persetujuan Karina. Gunakan Smart Insight Engine rule-based (Mode A) yang sudah aktif."

## Tindak lanjut (untuk parent / UI agent)

- UI dapat mengimpor langsung dari `src/lib/insights` (`generateInsights`, tipe `Insight`/`InsightInput`) dan `src/lib/ai` (`getGeminiStatus`, `getOllamaStatus`).
- Mengaktifkan Gemini di masa depan butuh: desain proxy server-side → tinjauan keamanan → persetujuan Karina (lihat `src/lib/ai/README.md`).
