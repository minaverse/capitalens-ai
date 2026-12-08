# src/lib/insights — Smart Insight Engine

> **Status: IMPLEMENTED (Fase 2, Mode A — DEFAULT).**
> "Analisis berbasis aturan (rule-based), bukan AI generatif."

Mesin wawasan deterministik dan offline: membaca hasil `projectGrowth`
dan parameter pengguna, lalu menghasilkan daftar `Insight` lewat aturan
`if` yang transparan. Tidak ada LLM, tidak ada kunci API, tidak ada
jaringan, tidak ada acak — input yang sama selalu menghasilkan wawasan
yang sama.

## Isi

- `types.ts` — tipe publik: `InsightSeverity`, `Insight`, `InsightInput`,
  `InsightScenario`.
- `rules.ts` — `generateInsights(input)` + `RULE_BASED_FOOTER` (penanda
  wajib di akhir setiap body wawasan).
- `index.ts` — API publik modul.
- `__tests__/insights.test.ts` — Vitest: proyeksi normal, peringatan
  inflasi (inflasi > return), kesenjangan target, peringatan biaya,
  risiko vs return, jangka waktu, skenario, diversifikasi.

## Aturan (deterministik, berbahasa Indonesia, edukasi)

| id | Kategori | Pemicu |
| --- | --- | --- |
| `summary` | proyeksi | selalu — total setoran vs nilai akhir & keuntungan |
| `inflation` | inflasi | inflasi > 0; alert bila keuntungan riil ≤ 0, warning bila tipis |
| `fees` | biaya | biaya > 20% keuntungan → warning, > 50% → alert |
| `tax` | pajak | pajak > 25% keuntungan → warning |
| `goal-gap` | tujuan | `goalTarget` diisi; kurang → warning + tambahan bulanan via `goalRequiredMonthly` |
| `risk-return` | risiko | risiko tinggi + return rendah → warning; return tinggi + risiko tinggi → info |
| `horizon` | jangka-waktu | ≤ 3 thn + risiko ≥ 3 → warning; ≥ 10 thn → info compounding |
| `liquidity` | likuiditas | risiko ≥ 4 → dana darurat terpisah; skenario pesimis → cadangan likuid |
| `scenario` | skenario | pesimis → warning; optimis/dasar → info |
| `diversification` | diversifikasi | selalu — panduan edukasi generik |
| `dividends` | dividen | bila ada dividen dalam proyeksi |

## Prinsip

- **Rule-based adalah default.** Tidak butuh LLM, tidak butuh kunci API,
  tidak butuh jaringan.
- LLM (Gemini free tier / Ollama lokal) hanya opsional, eksplisit diminta
  pengguna, dan hidup di `src/lib/ai/` — bukan di sini.
- Setiap aturan harus bisa dijelaskan: wawasan selalu mencantumkan alasan
  dan angka yang mendasarinya, dan setiap body diakhiri penanda
  "Analisis berbasis aturan (rule-based), bukan AI generatif".
- Tidak ada saran finansial personal, rekomendasi beli/jual instrumen
  tertentu, atau jaminan hasil — edukasi saja.
