import { describe, expect, it } from 'vitest'
import {
  MAX_CSV_ROWS,
  parseAssumptionsCsv,
  parseHistoricalCsv,
} from '../csvImport'

describe('parseHistoricalCsv', () => {
  it('mem-parse file valid (dengan baris komentar #)', () => {
    const text = [
      '# DATASET DEMO — data ilustrasi',
      'date,close',
      '2025-01-31,7200',
      '2025-02-28,7350',
      '2025-03-31,7100',
    ].join('\n')
    const { rows, errors } = parseHistoricalCsv(text)
    expect(errors).toEqual([])
    expect(rows).toEqual([
      { date: '2025-01-31', close: 7200 },
      { date: '2025-02-28', close: 7350 },
      { date: '2025-03-31', close: 7100 },
    ])
  })

  it('melewati baris buruk dengan pesan berbahasa Indonesia', () => {
    const text = [
      'date,close',
      '2025-01-31,7200',
      '31-01-2025,7300',
      '2025-03-31,bukan-angka',
      ',7400',
      '2025-05-31,-100',
      '2025-13-01,7500',
      '2025-06-30,7600',
    ].join('\n')
    const { rows, errors } = parseHistoricalCsv(text)
    expect(rows).toEqual([
      { date: '2025-01-31', close: 7200 },
      { date: '2025-06-30', close: 7600 },
    ])
    expect(errors.length).toBe(5)
    expect(errors.every((e) => e.startsWith('Baris'))).toBe(true)
    expect(errors.join(' ')).toMatch(/tidak valid/)
    expect(errors.join(' ')).toMatch(/bukan angka/)
  })

  it('file kosong mengembalikan error', () => {
    const { rows, errors } = parseHistoricalCsv('')
    expect(rows).toEqual([])
    expect(errors).toEqual(['File CSV kosong.'])
  })

  it('header tanpa kolom wajib mengembalikan error', () => {
    const { rows, errors } = parseHistoricalCsv('tanggal,harga\n2025-01-01,100')
    expect(rows).toEqual([])
    expect(errors.join(' ')).toMatch(/date.*close|close.*date/)
  })

  it('membatasi 10.000 baris data', () => {
    const lines = ['date,close']
    for (let i = 0; i < MAX_CSV_ROWS + 5; i++) {
      lines.push(`2025-01-${String((i % 28) + 1).padStart(2, '0')},${1000 + i}`)
    }
    const { rows, errors } = parseHistoricalCsv(lines.join('\n'))
    expect(rows.length).toBe(MAX_CSV_ROWS)
    expect(errors.length).toBe(1)
    expect(errors[0]).toMatch(/10\.000/)
  })

  it('menerima kolom tambahan (open/high/low/volume/source)', () => {
    const text =
      'date,open,high,low,close,volume,symbol,source\n2025-01-31,7100,7250,7050,7200,1000,JKSE,broker'
    const { rows, errors } = parseHistoricalCsv(text)
    expect(errors).toEqual([])
    expect(rows).toEqual([{ date: '2025-01-31', close: 7200 }])
  })

  it('menolak angka ambigu "1,234" (desimal atau ribuan?)', () => {
    const text = 'date,close\n2025-01-31,"7,234"'
    const { rows, errors } = parseHistoricalCsv(text)
    expect(rows).toEqual([])
    expect(errors.join(' ')).toMatch(/ambigu/)
  })

  it('menerima format Indonesia dan desimal koma yang jelas', () => {
    const text = [
      'date,close',
      '2025-01-31,"7.200,50"',
      '2025-02-28,"7350,25"',
      '2025-03-31,"1,234,567"',
    ].join('\n')
    const { rows, errors } = parseHistoricalCsv(text)
    expect(errors).toEqual([])
    expect(rows).toEqual([
      { date: '2025-01-31', close: 7200.5 },
      { date: '2025-02-28', close: 7350.25 },
      { date: '2025-03-31', close: 1234567 },
    ])
  })

  it('nomor baris error memperhitungkan komentar dan baris kosong', () => {
    const text = [
      '# komentar 1',
      '# komentar 2',
      '',
      'date,close',
      '2025-01-31,7200',
      '',
      '# komentar tengah',
      '2025-02-28,bukan-angka',
    ].join('\n')
    const { rows, errors } = parseHistoricalCsv(text)
    expect(rows).toEqual([{ date: '2025-01-31', close: 7200 }])
    expect(errors).toEqual([
      "Baris 8: harga penutupan 'bukan-angka' bukan angka.",
    ])
  })
})

describe('parseAssumptionsCsv', () => {
  it('mem-parse file valid', () => {
    const text = [
      'name,pessimistic,base,optimistic,volatility',
      'Deposito,3.5,4.5,5.5,0.5',
      'Saham IDX,-2,9,16,20',
    ].join('\n')
    const { rows, errors } = parseAssumptionsCsv(text)
    expect(errors).toEqual([])
    expect(rows).toEqual([
      { name: 'Deposito', pessimistic: 3.5, base: 4.5, optimistic: 5.5, volatility: 0.5 },
      { name: 'Saham IDX', pessimistic: -2, base: 9, optimistic: 16, volatility: 20 },
    ])
  })

  it('menerima header "asset" dan kolom opsional kosong (default dipakai)', () => {
    const text = 'asset,base\nDeposito,4.5'
    const { rows, errors } = parseAssumptionsCsv(text)
    expect(errors).toEqual([])
    expect(rows).toEqual([
      { name: 'Deposito', pessimistic: -0.5, base: 4.5, optimistic: 9.5, volatility: 0 },
    ])
  })

  it('melewati baris buruk dengan pesan berbahasa Indonesia', () => {
    const text = [
      'name,pessimistic,base,optimistic,volatility',
      'Deposito,3.5,4.5,5.5,0.5',
      ',3,4,5,1',
      'Saham,10,9,16,20',
      'Emas,2,abc,10,12',
      'Kripto,-20,15,45,999',
    ].join('\n')
    const { rows, errors } = parseAssumptionsCsv(text)
    expect(rows).toEqual([
      { name: 'Deposito', pessimistic: 3.5, base: 4.5, optimistic: 5.5, volatility: 0.5 },
    ])
    expect(errors.length).toBe(4)
    expect(errors.join(' ')).toMatch(/nama aset kosong/)
    expect(errors.join(' ')).toMatch(/tidak konsisten/)
    expect(errors.join(' ')).toMatch(/bukan angka/)
    expect(errors.join(' ')).toMatch(/di luar rentang/)
  })

  it('file kosong dan header tidak valid mengembalikan error', () => {
    expect(parseAssumptionsCsv('').errors).toEqual(['File CSV kosong.'])
    const bad = parseAssumptionsCsv('foo,bar\nx,1')
    expect(bad.rows).toEqual([])
    expect(bad.errors.join(' ')).toMatch(/name.*base|base.*name/)
  })

  it('menolak return ambigu "1,234" dan menerima desimal koma yang jelas', () => {
    const ambiguous = parseAssumptionsCsv('name,base\nDeposito,"4,500"')
    expect(ambiguous.rows).toEqual([])
    expect(ambiguous.errors.join(' ')).toMatch(/ambigu/)

    const clear = parseAssumptionsCsv('name,base\nDeposito,"4,50"')
    expect(clear.errors).toEqual([])
    expect(clear.rows[0].base).toBe(4.5)
  })
})
