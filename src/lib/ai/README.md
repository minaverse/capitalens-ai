# src/lib/ai — Optional AI Providers (DISABLED by default)

> **Status: STUB TERIMPLEMENTASI (Fase 2). Gemini DINONAKTIFKAN, Ollama opsional lokal.**
> Tidak aktif secara default. Tidak ada kunci API di sini.

## Isi

- `gemini.ts` — Gemini free tier (Mode B): **DINONAKTIFKAN**. `getGeminiStatus()`
  selalu `{ enabled: false, reason }`; `requestGeminiAnalysis()` selalu
  reject dengan pesan penonaktifan. Tidak ada fetch ke Google, tidak ada kunci.
- `ollama.ts` — Ollama lokal (Mode C): opsional, `http://localhost:11434`.
  `getOllamaStatus(config)` memeriksa `${endpoint}/api/tags` dengan timeout
  3 detik dan tidak pernah throw; `requestOllamaAnalysis(config, prompt)`
  memanggil `${endpoint}/api/generate` hanya bila dipanggil eksplisit.
- `index.ts` — API publik modul.
- `__tests__/ai.test.ts` — Vitest: Gemini selalu disabled; Ollama
  `reachable: false` dengan tenang saat endpoint tidak terjangkau
  (port lokal yang tidak bisa di-route, `http://127.0.0.1:1`).

## Kenapa Gemini dinonaktifkan

CAPITALENS AI adalah aplikasi statis (client-side only, zero-cost first)
tanpa server dan tanpa proxy. Kunci API Gemini **tidak boleh** disimpan di
kode client-side — kunci itu akan terekspos ke semua pengguna aplikasi.
Satu-satunya cara yang aman adalah proxy server-side. Mengaktifkan Gemini
membutuhkan, berurutan: (a) desain proxy server-side, (b) tinjauan
keamanan, (c) persetujuan eksplisit Karina.

Pesan penonaktifan yang dipakai di mana-mana (`GEMINI_DISABLED_MESSAGE`):

> "Mode Gemini (Mode B) DINONAKTIFKAN: aplikasi statis ini tidak memiliki
> proxy server-side yang aman untuk menyimpan kunci API Gemini, sehingga
> kunci API tidak boleh dimasukkan ke kode client-side. Mengaktifkan Gemini
> membutuhkan desain proxy + tinjauan keamanan + persetujuan Karina.
> Gunakan Smart Insight Engine rule-based (Mode A) yang sudah aktif."

## Prinsip (TIDAK BOLEH DILANGGAR)

- **Nonaktif secara default.** Smart Insight Engine rule-based di
  `src/lib/insights/` adalah default dan tidak butuh modul ini.
- **Tidak ada kunci API di repo, di kode, atau di file .env yang di-commit.**
  Kunci hanya dari input pengguna di UI, disimpan lokal — dan untuk Gemini
  bahkan itu belum diizinkan sampai ada proxy.
- **Tidak ada panggilan AI otomatis.** Setiap panggilan AI harus dipicu
  eksplisit oleh pengguna.
- **Jangan pernah mengekspos Ollama ke internet publik tanpa autentikasi.**
  Biarkan Ollama hanya mendengarkan di localhost (127.0.0.1).
- Jika pengguna tidak pernah mengaktifkan AI, aplikasi tetap berfungsi penuh.
