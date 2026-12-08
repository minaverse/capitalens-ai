/**
 * Tipe entitas yang disimpan di IndexedDB (Dexie) — CAPITALENS AI.
 *
 * Semua data hanya di perangkat pengguna (guest-first): tanpa akun,
 * tanpa sinkronisasi cloud. `createdAt`/`updatedAt` memakai ISO string.
 */

export interface Simulation {
  id: string
  /** Nama simulasi yang diberikan pengguna. */
  name: string
  /** Id aset asumsi yang dipakai (atau 'custom' untuk asumsi pengguna). */
  assetId: string
  /** Parameter simulasi (bebas — disimpan apa adanya, mis. modal awal, tenor, kontribusi). */
  params: Record<string, unknown>
  /** Hasil simulasi (bebas — disimpan apa adanya). */
  result: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export interface Preference {
  key: string
  value: unknown
  updatedAt: string
}

export interface RiskAssessment {
  id: string
  /** Skor profil risiko (mis. 1–5) bila ada. */
  score: number | null
  /** Label profil (mis. 'Konservatif', 'Moderat', 'Agresif'). */
  profile: string
  /** Jawaban kuesioner mentah. */
  answers: Record<string, unknown>
  createdAt: string
}

export interface Goal {
  id: string
  name: string
  /** Target dana (IDR). */
  targetAmount: number
  /** Dana yang sudah terkumpul (IDR). */
  currentAmount: number
  /** Tenggat target (ISO date) bila ada. */
  targetDate: string | null
  createdAt: string
  updatedAt: string
}

export interface CustomAssumption {
  id: string
  /** Nama aset buatan pengguna. */
  name: string
  category: string
  pessimistic: number
  base: number
  optimistic: number
  volatility: number
  createdAt: string
  updatedAt: string
}

export interface Portfolio {
  id: string
  name: string
  /** Alokasi: id aset -> bobot persen (total ideal 100). */
  allocations: Record<string, number>
  createdAt: string
  updatedAt: string
}

export interface Dataset {
  id: string
  name: string
  /** Asal data (mis. 'CSV import', 'Demo'). */
  source: string
  /** Baris data harga (tanggal ISO + close). */
  rows: { date: string; close: number }[]
  createdAt: string
}

/** Kunci tabel yang dipakai export/import backup. */
export type TableName =
  | 'simulations'
  | 'preferences'
  | 'riskAssessments'
  | 'goals'
  | 'customAssumptions'
  | 'portfolios'
  | 'datasets'

export interface BackupData {
  version: number
  app: string
  exportedAt: string
  data: Partial<Record<TableName, unknown[]>>
}
