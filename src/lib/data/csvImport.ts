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

type CsvNumberResult =
  | { ok: true; value: number }
  | { ok: false; ambiguous: boolean }

/**
 * Parse angka dari sel CSV. Format yang diterima:
 * - polos / desimal titik: `7200`, `6.25`
 * - desimal koma: `6,25`, `1,5`
 * - Indonesia lengkap (ribuan titik + desimal koma): `1.234.567,89`
 * - ribuan koma gaya Inggris (2+ grup): `1,234,567`
 * Koma tunggal diikuti tepat 3 digit (`1,234`) DITOLAK sebagai ambigu:
 * bisa berarti 1.234 (desimal) atau 1234 (ribuan) — menebak salah satu
 * berarti data rusak diam-diam, jadi pengguna diminta menulis ulang
 * dengan jelas. Prinsip fail-closed yang sama dengan sisa parser ini.
 */
function parseCsvNumber(value: unknown): CsvNumberResult {
  if (value === null || value === undefined) {
    return { ok: false, ambiguous: false }
  }
  const s = String(value).trim().replace(/\s/g, '')
  if (s === '') return { ok: false, ambiguous: false }
  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s)) {
    return { ok: true, value: Number(s.replace(/\./g, '').replace(',', '.')) }
  }
  if (/^-?\d{1,3}(,\d{3}){2,}$/.test(s)) {
    return { ok: true, value: Number(s.replace(/,/g, '')) }
  }
  if (/^-?\d+,\d{3}$/.test(s)) {
    return { ok: false, ambiguous: true }
  }
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n)
    ? { ok: true, value: n }
    : { ok: false, ambiguous: false }
}

function ambiguousMessage(raw: unknown): string {
  const shown = String(raw ?? '').trim()
  return `angka '${shown}' ambigu — koma bisa berarti desimal atau pemisah ribuan. Tulis tanpa pemisah ribuan bila maksudnya ribuan, atau pakai titik untuk desimal.`
}

/**
 * Nomor baris file (1-based) untuk baris berisi: header + data.
 * Baris kosong dan komentar `#` dilewati Papa Parse, jadi nomor baris
 * data ke-i bukan i+2 bila ada komentar/baris kosong. Bila jumlahnya
 * tidak cocok dengan hasil parse (mis. field berkutip multi-baris),
 * pemanggil jatuh kembali ke i+2.
 */
function contentLineNumbers(text: string): number[] {
  const nums: number[] = []
  const lines = text.split(/\r\n|\r|\n/)
  for (let idx = 0; idx < lines.length; idx++) {
    const t = lines[idx].trim()
    if (t === '' || t.startsWith('#')) continue
    nums.push(idx + 1)
  }
  return nums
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
    // e.row dari Papa tidak memetakan ke nomor baris file, jadi tidak
    // ditampilkan — nomor yang salah lebih membingungkan daripada tidak ada.
    errors.push(`File CSV tidak bisa dibaca dengan benar: ${e.message}`)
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
  const lineNos = contentLineNumbers(text)
  const lineNosUsable = lineNos.length === parsed.data.length + 1

  let dataRowCount = 0
  for (let i = 0; i < parsed.data.length; i++) {
    const record = parsed.data[i]
    const lineNo = lineNosUsable ? lineNos[i + 1] : i + 2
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
    const closeResult = parseCsvNumber(closeRaw)
    if (!closeResult.ok) {
      errors.push(
        closeResult.ambiguous
          ? `Baris ${lineNo}: harga penutupan ${ambiguousMessage(closeRaw)}`
          : `Baris ${lineNo}: harga penutupan '${String(closeRaw ?? '').trim()}' bukan angka.`,
      )
      continue
    }
    const close = closeResult.value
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
    errors.push(`File CSV tidak bisa dibaca dengan benar: ${e.message}`)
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
  const lineNos = contentLineNumbers(text)
  const lineNosUsable = lineNos.length === parsed.data.length + 1

  let dataRowCount = 0
  for (let i = 0; i < parsed.data.length; i++) {
    const record = parsed.data[i]
    const lineNo = lineNosUsable ? lineNos[i + 1] : i + 2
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
    const baseResult = parseCsvNumber(record[baseKey])
    if (!baseResult.ok) {
      errors.push(
        baseResult.ambiguous
          ? `Baris ${lineNo} ('${name}'): return base ${ambiguousMessage(record[baseKey])}`
          : `Baris ${lineNo} ('${name}'): return base '${String(record[baseKey] ?? '').trim()}' bukan angka.`,
      )
      continue
    }
    const base = baseResult.value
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
    // Kolom opsional: bila ada di header, isinya wajib angka valid.
    const optionalColumns: {
      key: string | undefined
      label: string
      min: number
      max: number
      apply: (v: number) => void
    }[] = [
      {
        key: pessKey,
        label: 'return pesimistis',
        min: -100,
        max: 500,
        apply: (v) => {
          pessimistic = v
        },
      },
      {
        key: optKey,
        label: 'return optimistis',
        min: -100,
        max: 500,
        apply: (v) => {
          optimistic = v
        },
      },
      {
        key: volKey,
        label: 'volatilitas',
        min: 0,
        max: 200,
        apply: (v) => {
          volatility = v
        },
      },
    ]
    for (const col of optionalColumns) {
      if (col.key === undefined) continue
      const result = parseCsvNumber(record[col.key])
      if (!result.ok) {
        errors.push(
          result.ambiguous
            ? `Baris ${lineNo} ('${name}'): ${col.label} ${ambiguousMessage(record[col.key])}`
            : `Baris ${lineNo} ('${name}'): ${col.label} '${String(record[col.key] ?? '').trim()}' bukan angka.`,
        )
        bad = true
      } else if (result.value < col.min || result.value > col.max) {
        errors.push(
          `Baris ${lineNo} ('${name}'): ${col.label} ${result.value}% di luar rentang yang wajar (${col.min} s.d. ${col.max}).`,
        )
        bad = true
      } else {
        col.apply(result.value)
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
