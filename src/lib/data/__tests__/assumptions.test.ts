import { describe, expect, it } from 'vitest'
import {
  getAsset,
  getAssets,
  getAssetsByCategory,
  getDatabaseMeta,
  listCategories,
} from '../assumptions'

describe('assumptions loader', () => {
  it('memuat minimal 12 aset', () => {
    const assets = getAssets()
    expect(assets.length).toBeGreaterThanOrEqual(12)
  })

  it('mencakup aset Indonesia dan global', () => {
    const ids = new Set(getAssets().map((a) => a.id))
    for (const id of [
      'deposito-idr',
      'sbn-ori',
      'rdpu',
      'rdpt',
      'rds',
      'ihsg',
      'emas',
      'properti',
      'sp500',
      'obligasi-global',
      'btc',
      'eth',
    ]) {
      expect(ids.has(id)).toBe(true)
    }
  })

  it('listCategories mengembalikan kategori unik', () => {
    const cats = listCategories()
    expect(cats.length).toBeGreaterThanOrEqual(6)
    expect(new Set(cats).size).toBe(cats.length)
    expect(cats).toContain('Reksa Dana')
    expect(cats).toContain('Kripto')
  })

  it('getAsset mengembalikan aset berdasarkan id, undefined bila tidak ada', () => {
    const sbn = getAsset('sbn-ori')
    expect(sbn?.name).toContain('SBN')
    expect(getAsset('tidak-ada')).toBeUndefined()
  })

  it('getAssetsByCategory memfilter dengan benar', () => {
    const rd = getAssetsByCategory('Reksa Dana')
    expect(rd.length).toBe(4)
    expect(rd.every((a) => a.category === 'Reksa Dana')).toBe(true)
    expect(getAssetsByCategory('Tidak Ada')).toEqual([])
  })

  it('skenario konsisten: pesimistis ≤ base ≤ optimistis, volatilitas ≥ 0', () => {
    for (const a of getAssets()) {
      const { pessimistic, base, optimistic } = a.scenarios
      expect(pessimistic.annualReturn).toBeLessThanOrEqual(base.annualReturn)
      expect(base.annualReturn).toBeLessThanOrEqual(optimistic.annualReturn)
      for (const s of [pessimistic, base, optimistic]) {
        expect(s.volatility).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('setiap aset punya sumber, level risiko 1–5, dan lastUpdated 2026-12-08', () => {
    for (const a of getAssets()) {
      expect(a.sources.length).toBeGreaterThanOrEqual(1)
      expect(
        a.sources.every((s) =>
          ['verified', 'illustrative', 'unverified'].includes(s.status),
        ),
      ).toBe(true)
      expect(a.riskLevel).toBeGreaterThanOrEqual(1)
      expect(a.riskLevel).toBeLessThanOrEqual(5)
      expect(a.riskLabel.length).toBeGreaterThan(0)
      expect(a.liquidity.length).toBeGreaterThan(0)
      expect(a.lastUpdated).toBe('2026-12-08')
      expect(typeof a.inflationDefault).toBe('number')
    }
  })

  it('metadata berisi catatan perkiraan simulasi', () => {
    const meta = getDatabaseMeta()
    expect(meta.version).toBe('1.0.0')
    expect(meta.lastUpdated).toBe('2026-12-08')
    expect(meta.disclaimer).toMatch(/perkiraan untuk simulasi/i)
    expect(meta.disclaimer).toMatch(/bukan jaminan hasil/i)
  })
})
