/**
 * CAPITALENS AI — AI providers (opsional, nonaktif secara default).
 *
 * - Gemini (Mode B): DINONAKTIFKAN — lihat `gemini.ts`.
 * - Ollama (Mode C): opsional, lokal, hanya atas permintaan eksplisit
 *   pengguna — lihat `ollama.ts`.
 *
 * Smart Insight Engine rule-based di `src/lib/insights/` adalah default
 * dan tidak butuh modul ini.
 */
export {
  GEMINI_DISABLED_MESSAGE,
  getGeminiStatus,
  requestGeminiAnalysis,
} from './gemini'
export type { GeminiStatus } from './gemini'
export {
  DEFAULT_OLLAMA_ENDPOINT,
  getOllamaStatus,
  isValidOllamaEndpoint,
  requestOllamaAnalysis,
} from './ollama'
export type {
  OllamaAnalysisOptions,
  OllamaConfig,
  OllamaStatus,
} from './ollama'
