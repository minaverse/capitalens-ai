# src/lib/finance — Financial Engine

> **Status: PLACEHOLDER (Fase 2 scaffold).**
> Modul ini akan diisi oleh **engine agent** pada tahap berikutnya.

Rencana isi:

- `compound.ts` — bunga majemuk & nilai masa depan (validasi: Rp10jt @10% 5thn = Rp16.105.100)
- `inflation.ts` — penyesuaian inflasi / nilai riil (real 5,7692%)
- `dca.ts` — simulasi Dollar-Cost Averaging
- `monte-carlo.ts` — simulasi Monte Carlo (simple-statistics)
- `tax.ts` — pajak & biaya (PPh final deposito/SBN, biaya reksa dana)
- `format.ts` — format Rupiah & persentase (Intl.NumberFormat `id-ID`)

Prinsip:

- Semua perhitungan memakai **Decimal.js** — jangan pernah memakai `number` mentah
  untuk uang.
- Setiap fungsi wajib punya unit test di `src/lib/__tests__/` dengan angka
  yang bisa diverifikasi manual.
- Tidak ada panggilan jaringan. Tidak ada API key.
