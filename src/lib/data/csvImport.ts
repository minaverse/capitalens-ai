/**
 * Impor CSV (Papa Parse) — CAPITALENS AI.
 *
 * Dua parser:
 * - parseHistoricalCsv: data harga historis pengguna (kolom wajib: date, close).
 * - parseAssumptionsCsv: asumsi return pengguna (kolom wajib: name, base).
 *
 * Prinsip: baris tidak valid DITOLAK dengan pesan berbahasa Indonesia —
 * tidak ada silent fix. Batas 10.000 baris data.
 */
import Papa from 'papaparse'

export const MAX_CSV_ROWS = 10_000

export interface HistoricalRow {
  /** Tanggal ISO (YYYY-MM-DD). */
  date: string
  /** Harga penutupan. */
  close: number
}

export interface HistoricalCsvResult {
  rows: HistoricalRow[]
  errors: string[]
}

export interface AssumptionCsvRow {
  name: string
  pessimistic: number
  base: number
  optimistic: number
  /** Volatilitas tahunan asumsi, dalam persen (0 bila tidak diisi). */
  volatility: number
}

export interface AssumptionsCsvResult {
  rows: AssumptionCsvRow[]
  errors: string[]
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null
  const s = String(value).trim().replace(/\s/g, '').replace(',', '.')
  if (s === '') return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

function normalizeHeaders(
  fields: string[] | null | undefined,
): Map<string, string> {
  const map = new Map<string, string>()
  for (const f of fields ?? []) {
    map.set(f.trim().toLowerCase(), f)
  }
  return map
}

/**
 * Parse CSV harga historis. Header wajib: `date,close`
 * (kolom tambahan seperti open/high/low/volume/symbol/source diabaikan).
 * Baris komentar diawali `#` diabaikan. Baris tidak valid dilewati dan
 * dilaporkan di `errors`. Maksimal 10.000 baris data.
 */
export function parseHistoricalCsv(text: string): HistoricalCsvResult {
  const rows: HistoricalRow[] = []
  const errors: string[] = []

  if (!text.trim()) {
    return { rows, errors: ['File CSV kosong.'] }
  }

  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    comments: '#',
    transformHeader: (h: string) => h.trim(),
  })

  for (const e of parsed.errors) {
    errors.push(`Baris ${e.row ?? '?'}: ${e.message}`)
  }

  const headers = normalizeHeaders(parsed.meta.fields)
  if (!headers.has('date') || !headers.has('close')) {
    errors.push(
      "Header tidak valid: kolom wajib 'date' dan 'close' tidak ditemukan. Format yang diharapkan: date,close (kolom tambahan open, high, low, volume, symbol, source diizinkan).",
    )
    return { rows, errors }
  }

  const dateKey = headers.get('date') as string
  const closeKey = headers.get('close') as string

  let dataRowCount = 0
  for (let i = 0; i < parsed.data.length; i++) {
    const record = parsed.data[i]
    const lineNo = i + 2 // baris 1 = header
    dataRowCount++
    if (dataRowCount > MAX_CSV_ROWS) {
      errors.push(
        `File melebihi batas ${MAX_CSV_ROWS.toLocaleString('id-ID')} baris; baris ke-${dataRowCount} dan seterusnya diabaikan.`,
      )
      break
    }
    const dateRaw = (record[dateKey] ?? '').trim()
    const closeRaw = record[closeKey]
    if (!dateRaw) {
      errors.push(`Baris ${lineNo}: tanggal kosong.`)
      continue
    }
    if (!isValidDate(dateRaw)) {
      errors.push(
        `Baris ${lineNo}: tanggal '${dateRaw}' tidak valid (gunakan format YYYY-MM-DD).`,
      )
      continue
    }
    const close = toNumber(closeRaw)
    if (close === null) {
      errors.push(
        `Baris ${lineNo}: harga penutupan '${String(closeRaw ?? '').trim()}' bukan angka.`,
      )
      continue
    }
    if (close < 0) {
      errors.push(`Baris ${lineNo}: harga penutupan tidak boleh negatif.`)
      continue
    }
    rows.push({ date: dateRaw, close })
  }

  if (rows.length === 0 && errors.length === 0) {
    errors.push('Tidak ada baris data yang valid di file CSV.')
  }
  return { rows, errors }
}

/**
 * Parse CSV asumsi pengguna. Header wajib: `name` (atau `asset`) dan `base`.
 * Kolom opsional: `pessimistic`, `optimistic`, `volatility`.
 * Bila kolom opsional kosong, dipakai nilai default: pessimistic = base - 5,
 * optimistic = base + 5, volatility = 0. Return harus dalam rentang
 * -100 s.d. 500 (persen); volatilitas 0 s.d. 200 (persen).
 */
export function parseAssumptionsCsv(text: string): AssumptionsCsvResult {
  const rows: AssumptionCsvRow[] = []
  const errors: string[] = []

  if (!text.trim()) {
    return { rows, errors: ['File CSV kosong.'] }
  }

  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    comments: '#',
    transformHeader: (h: string) => h.trim(),
  })

  for (const e of parsed.errors) {
    errors.push(`Baris ${e.row ?? '?'}: ${e.message}`)
  }

  const headers = normalizeHeaders(parsed.meta.fields)
  const nameKey = headers.get('name') ?? headers.get('asset')
  const baseKey = headers.get('base')
  if (!nameKey || !baseKey) {
    errors.push(
      "Header tidak valid: kolom wajib 'name' (atau 'asset') dan 'base' tidak ditemukan. Format yang diharapkan: name,pessimistic,base,optimistic,volatility.",
    )
    return { rows, errors }
  }
  const pessKey = headers.get('pessimistic')
  const optKey = headers.get('optimistic')
  const volKey = headers.get('volatility')

  let dataRowCount = 0
  for (let i = 0; i < parsed.data.length; i++) {
    const record = parsed.data[i]
    const lineNo = i + 2
    dataRowCount++
    if (dataRowCount > MAX_CSV_ROWS) {
      errors.push(
        `File melebihi batas ${MAX_CSV_ROWS.toLocaleString('id-ID')} baris; baris ke-${dataRowCount} dan seterusnya diabaikan.`,
      )
      break
    }
    const name = (record[nameKey] ?? '').trim()
    if (!name) {
      errors.push(`Baris ${lineNo}: nama aset kosong.`)
      continue
    }
    const base = toNumber(record[baseKey])
    if (base === null) {
      errors.push(
        `Baris ${lineNo} ('${name}'): return base '${String(record[baseKey] ?? '').trim()}' bukan angka.`,
      )
      continue
    }
    if (base < -100 || base > 500) {
      errors.push(
        `Baris ${lineNo} ('${name}'): return base ${base}% di luar rentang yang wajar (-100 s.d. 500).`,
      )
      continue
    }
    let pessimistic = base - 5
    let optimistic = base + 5
    let volatility = 0
    let bad = false
    if (pessKey !== undefined) {
      const v = toNumber(record[pessKey])
      if (v === null) {
        errors.push(
          `Baris ${lineNo} ('${name}'): return pesimistis '${String(record[pessKey] ?? '').trim()}' bukan angka.`,
        )
        bad = true
      } else if (v < -100 || v > 500) {
        errors.push(
          `Baris ${lineNo} ('${name}'): return pesimistis ${v}% di luar rentang yang wajar (-100 s.d. 500).`,
        )
        bad = true
      } else {
        pessimistic = v
      }
    }
    if (optKey !== undefined) {
      const v = toNumber(record[optKey])
      if (v === null) {
        errors.push(
          `Baris ${lineNo} ('${name}'): return optimistis '${String(record[optKey] ?? '').trim()}' bukan angka.`,
        )
        bad = true
      } else if (v < -100 || v > 500) {
        errors.push(
          `Baris ${lineNo} ('${name}'): return optimistis ${v}% di luar rentang yang wajar (-100 s.d. 500).`,
        )
        bad = true
      } else {
        optimistic = v
      }
    }
    if (volKey !== undefined) {
      const v = toNumber(record[volKey])
      if (v === null) {
        errors.push(
          `Baris ${lineNo} ('${name}'): volatilitas '${String(record[volKey] ?? '').trim()}' bukan angka.`,
        )
        bad = true
      } else if (v < 0 || v > 200) {
        errors.push(
          `Baris ${lineNo} ('${name}'): volatilitas ${v}% di luar rentang yang wajar (0 s.d. 200).`,
        )
        bad = true
      } else {
        volatility = v
      }
    }
    if (bad) continue
    if (pessimistic > base || base > optimistic) {
      errors.push(
        `Baris ${lineNo} ('${name}'): skenario tidak konsisten — pesimistis (${pessimistic}%) harus ≤ base (${base}%) ≤ optimistis (${optimistic}%).`,
      )
      continue
    }
    rows.push({ name, pessimistic, base, optimistic, volatility })
  }

  if (rows.length === 0 && errors.length === 0) {
    errors.push('Tidak ada baris data yang valid di file CSV.')
  }
  return { rows, errors }
}
