/**
 * IndexedDB via Dexie — CAPITALENS AI.
 *
 * Database `CapitalensDB`, lokal saja (guest-first): tanpa akun,
 * tanpa sinkronisasi cloud. Semua fungsi mengembalikan Promise.
 */
import Dexie, { type Table } from 'dexie'
import type {
  BackupData,
  CustomAssumption,
  Dataset,
  Goal,
  Portfolio,
  Preference,
  RiskAssessment,
  Simulation,
  TableName,
} from './types'

export const DB_NAME = 'CapitalensDB'
export const DB_VERSION = 1

/** Batas ukuran file cadangan yang diterima saat memulihkan (10 MB). */
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024

const TABLE_NAMES: TableName[] = [
  'simulations',
  'preferences',
  'riskAssessments',
  'goals',
  'customAssumptions',
  'portfolios',
  'datasets',
]

class CapitalensDB extends Dexie {
  simulations!: Table<Simulation, string>
  preferences!: Table<Preference, string>
  riskAssessments!: Table<RiskAssessment, string>
  goals!: Table<Goal, string>
  customAssumptions!: Table<CustomAssumption, string>
  portfolios!: Table<Portfolio, string>
  datasets!: Table<Dataset, string>

  constructor() {
    super(DB_NAME)
    this.version(DB_VERSION).stores({
      simulations: 'id, assetId, createdAt',
      preferences: 'key',
      riskAssessments: 'id, createdAt',
      goals: 'id, createdAt',
      customAssumptions: 'id, createdAt',
      portfolios: 'id, createdAt',
      datasets: 'id, createdAt',
    })
  }
}

export const db = new CapitalensDB()

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function nowIso(): string {
  return new Date().toISOString()
}

type WithOptionalMeta<T extends { id: string; createdAt: string }> = Omit<
  T,
  'id' | 'createdAt' | 'updatedAt'
> &
  Partial<Pick<T, 'id' | 'createdAt'>> &
  Partial<{ updatedAt: string }>

function withMeta<T extends { id: string; createdAt: string }>(
  input: WithOptionalMeta<T>,
): T {
  return {
    ...input,
    id: input.id ?? newId(),
    createdAt: input.createdAt ?? nowIso(),
  } as T
}

/* ---------------- Simulasi ---------------- */

export async function saveSimulation(
  sim: WithOptionalMeta<Simulation>,
): Promise<string> {
  const record: Simulation = {
    ...withMeta<Simulation>(sim),
    updatedAt: nowIso(),
  }
  await db.simulations.put(record)
  return record.id
}

export async function listSimulations(): Promise<Simulation[]> {
  return db.simulations.orderBy('createdAt').reverse().toArray()
}

export async function getSimulation(
  id: string,
): Promise<Simulation | undefined> {
  return db.simulations.get(id)
}

export async function deleteSimulation(id: string): Promise<void> {
  await db.simulations.delete(id)
}

/* ---------------- Preferensi ---------------- */

export async function savePreference(
  key: string,
  value: unknown,
): Promise<void> {
  await db.preferences.put({ key, value, updatedAt: nowIso() })
}

export async function getPreference<T = unknown>(
  key: string,
): Promise<T | undefined> {
  const row = await db.preferences.get(key)
  return row ? (row.value as T) : undefined
}

/* ---------------- Profil risiko ---------------- */

export async function saveRiskAssessment(
  a: WithOptionalMeta<RiskAssessment>,
): Promise<string> {
  const record = withMeta<RiskAssessment>(a)
  await db.riskAssessments.put(record)
  return record.id
}

export async function listRiskAssessments(): Promise<RiskAssessment[]> {
  return db.riskAssessments.orderBy('createdAt').reverse().toArray()
}

/* ---------------- Tujuan (goals) ---------------- */

export async function saveGoal(g: WithOptionalMeta<Goal>): Promise<string> {
  const record: Goal = { ...withMeta<Goal>(g), updatedAt: nowIso() }
  await db.goals.put(record)
  return record.id
}

export async function listGoals(): Promise<Goal[]> {
  return db.goals.orderBy('createdAt').reverse().toArray()
}

/* ---------------- Asumsi kustom ---------------- */

export async function saveCustomAssumption(
  a: WithOptionalMeta<CustomAssumption>,
): Promise<string> {
  const record: CustomAssumption = {
    ...withMeta<CustomAssumption>(a),
    updatedAt: nowIso(),
  }
  await db.customAssumptions.put(record)
  return record.id
}

export async function listCustomAssumptions(): Promise<CustomAssumption[]> {
  return db.customAssumptions.orderBy('createdAt').reverse().toArray()
}

/* ---------------- Portofolio ---------------- */

export async function savePortfolio(
  p: WithOptionalMeta<Portfolio>,
): Promise<string> {
  const record: Portfolio = { ...withMeta<Portfolio>(p), updatedAt: nowIso() }
  await db.portfolios.put(record)
  return record.id
}

export async function listPortfolios(): Promise<Portfolio[]> {
  return db.portfolios.orderBy('createdAt').reverse().toArray()
}

/* ---------------- Dataset ---------------- */

export async function saveDataset(d: WithOptionalMeta<Dataset>): Promise<string> {
  const record = withMeta<Dataset>(d)
  await db.datasets.put(record)
  return record.id
}

export async function listDatasets(): Promise<Dataset[]> {
  return db.datasets.orderBy('createdAt').reverse().toArray()
}

/* ---------------- Backup / restore ---------------- */

export async function exportAllData(): Promise<string> {
  const data: BackupData['data'] = {}
  for (const table of TABLE_NAMES) {
    data[table] = await db.table(table).toArray()
  }
  const backup: BackupData = {
    version: DB_VERSION,
    app: 'CAPITALENS AI',
    exportedAt: nowIso(),
    data,
  }
  return JSON.stringify(backup, null, 2)
}

function isRecordArray(value: unknown): value is Record<string, unknown>[] {
  return (
    Array.isArray(value) &&
    value.every((v) => typeof v === 'object' && v !== null)
  )
}

export async function importAllData(
  json: string,
): Promise<{ imported: number; errors: string[] }> {
  if (json.length > MAX_BACKUP_BYTES) {
    return {
      imported: 0,
      errors: [
        `File cadangan terlalu besar (maksimal ${MAX_BACKUP_BYTES / (1024 * 1024)} MB).`,
      ],
    }
  }
  const errors: string[] = []
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    return { imported: 0, errors: ['File backup bukan JSON yang valid.'] }
  }
  if (typeof parsed !== 'object' || parsed === null) {
    return { imported: 0, errors: ['Struktur backup tidak valid: objek utama harus berupa object.'] }
  }
  const backup = parsed as Partial<BackupData>
  if (typeof backup.data !== 'object' || backup.data === null) {
    return { imported: 0, errors: ['Struktur backup tidak valid: field "data" tidak ditemukan.'] }
  }
  if (
    backup.version !== undefined &&
    typeof backup.version !== 'number'
  ) {
    errors.push('Field "version" pada backup bukan angka; versi diabaikan.')
  }

  // Validasi struktur SEBELUM menulis apa pun.
  const toWrite = new Map<TableName, Record<string, unknown>[]>()
  let total = 0
  for (const table of TABLE_NAMES) {
    const rows = backup.data[table]
    if (rows === undefined) continue
    if (!isRecordArray(rows)) {
      errors.push(`Tabel "${table}" bukan array objek yang valid; tabel ini dilewati.`)
      continue
    }
    const idField = table === 'preferences' ? 'key' : 'id'
    const bad = rows.filter(
      (r) => typeof r[idField] !== 'string' || r[idField] === '',
    )
    if (bad.length > 0) {
      errors.push(
        `Tabel "${table}": ${bad.length} baris tanpa ${idField === 'key' ? 'kunci' : 'id'} yang valid dilewati.`,
      )
    }
    const valid = rows.filter(
      (r) => typeof r[idField] === 'string' && r[idField] !== '',
    )
    toWrite.set(table, valid)
    total += valid.length
  }

  await db.transaction('rw', db.tables, async () => {
    for (const [table, rows] of toWrite) {
      await db.table(table).bulkPut(rows)
    }
  })
  return { imported: total, errors }
}

export async function deleteAllData(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of TABLE_NAMES) {
      await db.table(table).clear()
    }
  })
}

/* ---------------- Ekspor CSV simulasi ---------------- */

function csvCell(value: unknown): string {
  const s =
    value === null || value === undefined
      ? ''
      : typeof value === 'object'
        ? JSON.stringify(value)
        : String(value)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export async function exportSimulationsCsv(): Promise<string> {
  const sims = await listSimulations()
  const header = ['id', 'name', 'assetId', 'createdAt', 'params', 'result']
  const lines = [header.join(',')]
  for (const s of sims) {
    lines.push(
      [
        csvCell(s.id),
        csvCell(s.name),
        csvCell(s.assetId),
        csvCell(s.createdAt),
        csvCell(s.params),
        csvCell(s.result),
      ].join(','),
    )
  }
  return lines.join('\n')
}
