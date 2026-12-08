# Dataset Demo — CAPITALENS AI

> **DATASET DEMO — data ilustrasi, bukan data historis resmi.**
> Deret harga di folder ini SINTETIS (buatan tangan, seed tetap) dan hanya
> untuk mencoba fitur impor CSV & grafik. JANGAN dipakai untuk backtest yang
> diklaim sebagai hasil historis, dan jangan disajikan sebagai harga pasar.

Isi:

- `demo-ihsg-monthly.csv` — 12 baris harga bulanan ilustratif (proksi IHSG, IDR).
- `demo-gold-monthly.csv` — 12 baris harga bulanan ilustratif (emas, IDR/gram).

Format: header komentar `#` (diabaikan parser), lalu kolom `date,close`
(`date` format YYYY-MM-DD). Parser yang dipakai: `parseHistoricalCsv` di
`src/lib/data/csvImport.ts` (mendukung baris komentar `#`).
