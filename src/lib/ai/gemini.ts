/**
 * CAPITALENS AI — Gemini provider stub (Mode B — DISABLED).
 *
 * Mode B (Gemini free tier) DINONAKTIFKAN dengan sengaja dan tidak bisa
 * dipakai lewat modul ini. Alasannya bersifat arsitektural, bukan bug:
 *
 * 1. CAPITALENS AI adalah aplikasi statis (client-side only, zero-cost
 *    first). Tidak ada server, tidak ada backend, tidak ada proxy.
 * 2. Kunci API Gemini TIDAK BOLEH disimpan di kode client-side, di
 *    localStorage/IndexedDB yang bisa dibaca siapa pun, atau di file
 *    .env yang ikut ter-build — kunci itu akan terekspos ke semua
 *    pengguna aplikasi dan bisa disalahgunakan atas nama pemiliknya.
 * 3. Satu-satunya cara yang aman adalah proxy server-side: kunci
 *    disimpan di server, client hanya memanggil proxy. Itu butuh
 *    infrastruktur (dan biaya) yang bertentangan dengan prinsip
 *    Zero-Cost First saat ini.
 *
 * Untuk mengaktifkan Gemini di masa depan dibutuhkan, berurutan:
 *   a. desain proxy server-side (mis. Cloudflare Workers / Vercel
 *      Function free tier) dengan rate limiting dan pembatasan origin;
 *   b. tinjauan keamanan (security review) atas desain tersebut;
 *   c. persetujuan eksplisit Karina.
 *
 * Sampai saat itu, Smart Insight Engine rule-based di `src/lib/insights/`
 * adalah satu-satunya mode analisis yang aktif — dan aplikasi berfungsi
 * penuh tanpanya.
 *
 * Modul ini TIDAK berisi kunci API, TIDAK melakukan fetch ke Google,
 * dan TIDAK menyimpan kredensial apa pun.
 */

/**
 * Pesan penonaktifan yang sama dipakai di mana pun Mode B disebut,
 * agar UI dan log selalu konsisten.
 */
export const GEMINI_DISABLED_MESSAGE =
  'Mode Gemini (Mode B) DINONAKTIFKAN: aplikasi statis ini tidak memiliki ' +
  'proxy server-side yang aman untuk menyimpan kunci API Gemini, sehingga ' +
  'kunci API tidak boleh dimasukkan ke kode client-side. Mengaktifkan Gemini ' +
  'membutuhkan desain proxy + tinjauan keamanan + persetujuan Karina. ' +
  'Gunakan Smart Insight Engine rule-based (Mode A) yang sudah aktif.'

export interface GeminiStatus {
  enabled: false
  reason: string
}

/**
 * Status Mode B — selalu nonaktif.
 * Mengembalikan objek (bukan throw) agar UI bisa menampilkannya
 * sebagai keadaan normal, bukan error.
 */
export function getGeminiStatus(): GeminiStatus {
  return { enabled: false, reason: GEMINI_DISABLED_MESSAGE }
}

/**
 * Permintaan analisis ke Gemini — selalu ditolak.
 * Fungsi ini sengaja TIDAK PERNAH melakukan fetch: tidak ada kunci,
 * tidak ada endpoint, tidak ada kredensial.
 *
 * @throws Error dengan `GEMINI_DISABLED_MESSAGE`.
 */
export async function requestGeminiAnalysis(
  _prompt?: string,
): Promise<never> {
  throw new Error(GEMINI_DISABLED_MESSAGE)
}
