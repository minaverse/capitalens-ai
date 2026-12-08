# src/lib/data — Assumption Database

> **Status: PLACEHOLDER (Fase 2 scaffold).**
> Modul ini akan diisi oleh **data agent** pada tahap berikutnya.

Rencana isi:

- `assumptions.json` — basis data asumsi lokal (versi + tanggal pembaruan):
  imbal hasil historis per kelas aset (deposito, SBN, reksa dana, saham, emas),
  inflasi BI, pajak & biaya.
- `assumptions.ts` — loader + validasi skema + fallback ke dataset demo.
- `import.ts` — impor CSV (Papa Parse) untuk data historis dari pengguna.

Prinsip:

- Semua data asumsi **lokal** (file JSON di `public/data/` atau IndexedDB).
- Setiap asumsi mencantumkan sumber, periode, dan tanggal pembaruan.
- Tidak ada pengambilan data berbayar; IDX tidak punya API publik resmi —
  gunakan asumsi lokal + impor CSV + dataset demo.
