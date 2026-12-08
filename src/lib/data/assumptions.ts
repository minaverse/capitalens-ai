/**
 * Loader database asumsi lokal (JSON) — CAPITALENS AI.
 *
 * Semua angka return/volatilitas di sini adalah ASUMSI ILUSTRATIF
 * (bukan data historis, bukan proyeksi yang dijamin). Lihat
 * `src/data/assumptions.json` dan `PROGRESS-data.md`.
 */
import rawData from '../../data/assumptions.json'

export interface Scenario {
  /** Return tahunan asumsi, dalam persen (mis. 6.25 = 6,25% per tahun). */
  annualReturn: number
  /** Volatilitas tahunan asumsi (simpangan baku), dalam persen. */
  volatility: number
}

export interface AssetSource {
  name: string
  url: string
  accessedAt: string
  /** 'verified' = terverifikasi di DATA_SOURCES.md; 'illustrative' = asumsi internal; 'unverified' = belum terverifikasi. */
  status: 'verified' | 'illustrative' | 'unverified'
  note: string
}

export interface AssetAssumption {
  id: string
  name: string
  category: string
  description: string
  scenarios: {
    pessimistic: Scenario
    base: Scenario
    optimistic: Scenario
  }
  fees: {
    /** Biaya pengelolaan per tahun, dalam persen. */
    managementFee: number
    /** Biaya transaksi (beli/jual), dalam persen. */
    transactionFee: number
    note: string
  }
  tax: {
    /** Tarif pajak yang berlaku, dalam persen; null bila tarif tidak dapat dinyatakan satu angka. */
    rate: number | null
    note: string
  }
  /** Inflasi default yang dipakai untuk aset ini, dalam persen. */
  inflationDefault: number
  /** Tingkat risiko 1 (sangat rendah) sampai 5 (sangat tinggi). */
  riskLevel: 1 | 2 | 3 | 4 | 5
  riskLabel: string
  liquidity: string
  sources: AssetSource[]
  lastUpdated: string
  /** true bila aset ini hanya contoh/demo. */
  isDemo: boolean
}

export interface AssumptionsDatabase {
  version: string
  lastUpdated: string
  currency: string
  inflationDefault: number
  disclaimer: string
  assets: AssetAssumption[]
}

const db = rawData as unknown as AssumptionsDatabase

/** Seluruh aset asumsi (salinan array; urutan sesuai file JSON). */
export function getAssets(): AssetAssumption[] {
  return [...db.assets]
}

/** Satu aset berdasarkan id, atau undefined bila tidak ada. */
export function getAsset(id: string): AssetAssumption | undefined {
  return db.assets.find((a) => a.id === id)
}

/** Semua aset dalam satu kategori (pencocokan persis, case-sensitive). */
export function getAssetsByCategory(category: string): AssetAssumption[] {
  return db.assets.filter((a) => a.category === category)
}

/** Daftar kategori unik, dalam urutan kemunculan pertama di file JSON. */
export function listCategories(): string[] {
  const seen = new Set<string>()
  for (const a of db.assets) {
    if (!seen.has(a.category)) seen.add(a.category)
  }
  return [...seen]
}

/** Metadata database asumsi (versi, tanggal pembaruan, disclaimer). */
export function getDatabaseMeta(): Pick<
  AssumptionsDatabase,
  'version' | 'lastUpdated' | 'currency' | 'inflationDefault' | 'disclaimer'
> {
  return {
    version: db.version,
    lastUpdated: db.lastUpdated,
    currency: db.currency,
    inflationDefault: db.inflationDefault,
    disclaimer: db.disclaimer,
  }
}
