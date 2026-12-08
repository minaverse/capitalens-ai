/**
 * CAPITALENS AI — Smart Insight Engine: tipe publik (Mode A, rule-based).
 *
 * "Analisis berbasis aturan (rule-based), bukan AI generatif."
 * Modul ini tidak memanggil LLM, tidak memakai kunci API, dan tidak
 * memakai jaringan. Semua wawasan dihasilkan oleh aturan deterministik
 * yang transparan di `rules.ts`, murni dari angka proyeksi
 * `projectGrowth` dan parameter yang diberikan pengguna.
 *
 * Wawasan bersifat EDUKASI, bukan saran finansial personal, bukan
 * rekomendasi beli/jual instrumen tertentu, dan bukan jaminan hasil.
 */
import type { ProjectionParams, YearlyPoint } from '../finance'

export type InsightSeverity = 'success' | 'info' | 'warning' | 'alert'

export interface Insight {
  /** Id stabil per aturan, mis. "inflation", "fees", "goal-gap". */
  id: string
  severity: InsightSeverity
  /** Kategori wawasan, mis. "inflasi", "biaya", "tujuan", "risiko". */
  category: string
  title: string
  /**
   * Penjelasan dalam Bahasa Indonesia. Setiap body selalu diakhiri
   * penanda bahwa ini analisis berbasis aturan (rule-based) yang
   * bersifat edukasi — lihat `RULE_BASED_FOOTER` di rules.ts.
   */
  body: string
  /** Angka kunci wawasan, sudah diformat untuk tampil di UI (opsional). */
  metric?: string
}

export type InsightScenario = 'pessimistic' | 'base' | 'optimistic'

export interface InsightInput {
  params: ProjectionParams
  /** Hasil `projectGrowth(params)` — minimal 1 titik tahun. */
  points: YearlyPoint[]
  /** Nama aset/instrumen yang disimulasikan, mis. "Reksa Dana Saham". */
  assetName: string
  /** Profil risiko pengguna, skala 1 (sangat konservatif) – 5 (agresif). */
  riskLevel: number
  /** Target dana yang ingin dicapai (nominal, Rp). Opsional. */
  goalTarget?: number
  /** Skenario asumsi yang dipakai pada proyeksi ini. Opsional. */
  scenario?: InsightScenario
}
