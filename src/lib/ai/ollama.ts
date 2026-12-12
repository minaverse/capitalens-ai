/**
 * CAPITALENS AI — Ollama provider stub (Mode C — OPSIONAL, lokal).
 *
 * Ollama adalah LLM yang berjalan di komputer pengguna sendiri
 * (http://localhost:11434 secara default). Tidak ada kunci API dan
 * tidak ada data yang dikirim ke pihak ketiga — tetapi modul ini
 * TIDAK aktif secara default: setiap panggilan harus dipicu eksplisit
 * oleh pengguna dari UI, dan hanya setelah pengguna memastikan
 * Ollama terpasang dan berjalan di mesinnya.
 *
 * PERINGATAN KEAMANAN:
 * Jangan pernah mengekspos Ollama ke internet publik tanpa autentikasi
 * (mis. membuka port 11434 ke dunia luar atau menaruhnya di balik
 * reverse proxy tanpa auth). Ollama tanpa auth yang terekspos publik
 * bisa dipakai siapa pun untuk menjalankan model di mesinmu.
 * Selalu biarkan Ollama hanya mendengarkan di localhost (127.0.0.1).
 *
 * Modul ini tidak menyimpan kunci apa pun. `getOllamaStatus` tidak
 * pernah throw — kegagalan jaringan dilaporkan sebagai
 * `{ reachable: false, error }` agar UI bisa menampilkannya dengan tenang.
 */

export interface OllamaConfig {
  /** Base URL server Ollama, mis. "http://localhost:11434". */
  endpoint: string
}

export const DEFAULT_OLLAMA_ENDPOINT = 'http://localhost:11434'

export interface OllamaStatus {
  reachable: boolean
  /** Nama model yang tersedia di server (hanya bila reachable). */
  models?: string[]
  /** Pesan error singkat bila tidak reachable. */
  error?: string
}

/** Timeout default untuk pengecekan status (ms) — singkat agar UI tidak menggantung. */
const STATUS_TIMEOUT_MS = 3000

function withTimeout(ms: number): {
  signal: AbortSignal
  cancel: () => void
} {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  return {
    signal: controller.signal,
    cancel: () => clearTimeout(timer),
  }
}

function normalizeEndpoint(endpoint: string): string {
  return endpoint.replace(/\/+$/, '')
}

/**
 * Alamat Ollama harus URL http/https yang valid. Endpoint ini diisi
 * bebas oleh pengguna dan dipakai untuk fetch, jadi skema lain
 * (mis. `javascript:`, `file:`) ditolak sebelum ada request apa pun.
 */
export function isValidOllamaEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint.trim())
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

const INVALID_ENDPOINT_MESSAGE =
  'Alamat Ollama tidak valid. Gunakan alamat http atau https, mis. http://localhost:11434.'

/**
 * Cek apakah server Ollama dapat dijangkau dan model apa yang tersedia.
 * Mengambil `${endpoint}/api/tags`. Tidak pernah throw: kegagalan apa
 * pun (server mati, timeout, respons bukan JSON) dikembalikan sebagai
 * `{ reachable: false, error }`.
 */
export async function getOllamaStatus(
  config: OllamaConfig = { endpoint: DEFAULT_OLLAMA_ENDPOINT },
): Promise<OllamaStatus> {
  if (!isValidOllamaEndpoint(config.endpoint)) {
    return { reachable: false, error: INVALID_ENDPOINT_MESSAGE }
  }
  const base = normalizeEndpoint(config.endpoint.trim())
  const { signal, cancel } = withTimeout(STATUS_TIMEOUT_MS)
  try {
    const res = await fetch(`${base}/api/tags`, { signal })
    if (!res.ok) {
      return {
        reachable: false,
        error: `Ollama menjawab dengan error (${res.status}).`,
      }
    }
    const data: unknown = await res.json()
    const models =
      data !== null &&
      typeof data === 'object' &&
      Array.isArray((data as { models?: unknown }).models)
        ? ((data as { models: { name?: unknown }[] }).models
            .map((m) => (typeof m.name === 'string' ? m.name : ''))
            .filter(Boolean) as string[])
        : []
    return { reachable: true, models }
  } catch {
    return {
      reachable: false,
      error: 'Tidak dapat terhubung ke Ollama.',
    }
  } finally {
    cancel()
  }
}

export interface OllamaAnalysisOptions {
  /** Nama model, mis. "llama3.1". Default: model pertama dari /api/tags. */
  model?: string
  /** Timeout generate (ms). Default 60 detik. */
  timeoutMs?: number
}

/**
 * Minta analisis dari model Ollama lokal.
 * Hanya dipanggil bila pengguna memintanya eksplisit dari UI.
 * Mengirim POST ke `${endpoint}/api/generate` (stream: false).
 *
 * @throws Error bila server tidak terjangkau, tidak ada model,
 *         atau respons tidak valid.
 */
export async function requestOllamaAnalysis(
  config: OllamaConfig,
  prompt: string,
  options: OllamaAnalysisOptions = {},
): Promise<string> {
  if (!isValidOllamaEndpoint(config.endpoint)) {
    throw new Error(INVALID_ENDPOINT_MESSAGE)
  }
  const base = normalizeEndpoint(config.endpoint.trim())
  const timeoutMs = options.timeoutMs ?? 60_000
  const { signal, cancel } = withTimeout(timeoutMs)
  try {
    let model = options.model
    if (!model) {
      const status = await getOllamaStatus(config)
      if (!status.reachable || !status.models || status.models.length === 0) {
        throw new Error(
          `Ollama tidak terjangkau atau belum ada model terpasang di ${base}. ` +
            'Pastikan Ollama berjalan dan sudah menarik (pull) sebuah model.',
        )
      }
      model = status.models[0]
    }
    const res = await fetch(`${base}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt, stream: false }),
      signal,
    })
    if (!res.ok) {
      throw new Error(`Ollama menjawab HTTP ${res.status}.`)
    }
    const data: unknown = await res.json()
    if (
      data === null ||
      typeof data !== 'object' ||
      typeof (data as { response?: unknown }).response !== 'string'
    ) {
      throw new Error('Respons Ollama tidak berisi teks hasil.')
    }
    return (data as { response: string }).response
  } finally {
    cancel()
  }
}
