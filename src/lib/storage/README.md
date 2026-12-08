# src/lib/storage — Dexie / IndexedDB

> **Status: PLACEHOLDER (Fase 2 scaffold).**
> Modul ini akan diisi oleh **storage agent** pada tahap berikutnya.

Rencana isi:

- `db.ts` — definisi `Dexie` database `capitalens` (tabel: scenarios, goals,
  riskProfiles, settings; versi skema + migrasi).
- `export.ts` — ekspor data pengguna (JSON/CSV) & impor kembali.
- `seed.ts` — dataset demo (opsional, hanya jika pengguna memilih demo).

Prinsip:

- Semua data pengguna **hanya di perangkat** (IndexedDB via Dexie).
- Tidak ada sinkronisasi cloud, tidak ada akun, tidak ada pelacakan.
- Pengguna bisa menghapus seluruh datanya dari halaman Pengaturan.
