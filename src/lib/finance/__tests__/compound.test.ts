/**
 * Tests for compound.ts — vectors from the Python oracle
 * (financial_math.py / investment_engine.py test files + cross-check
 * run 2026-12-08 in ~/workspace/capitalens/venv).
 */
import { describe, expect, it } from 'vitest'
import {
  futureValueLumpSum,
  futureValueSeries,
  goalRequiredMonthly,
} from '../compound'

describe('futureValueLumpSum', () => {
  it('required vector: Rp10jt @10% 5y annual = Rp16.105.100', () => {
    expect(futureValueLumpSum(10_000_000, 0.1, 5)).toBe(16_105_100)
  })

  it('monthly compounding: Rp10jt @10% nom 5y = Rp16.453.089,35', () => {
    expect(futureValueLumpSum(10_000_000, 0.1, 5, 12)).toBeCloseTo(
      16_453_089.35,
      2,
    )
  })

  it('zero return returns the principal exactly', () => {
    expect(futureValueLumpSum(10_000_000, 0, 5)).toBe(10_000_000)
    expect(futureValueLumpSum(10_000_000, 0, 5, 12)).toBe(10_000_000)
  })

  it('zero years returns the principal', () => {
    expect(futureValueLumpSum(10_000_000, 0.1, 0)).toBe(10_000_000)
  })

  it('rejects invalid inputs', () => {
    expect(() => futureValueLumpSum(10_000_000, 0.1, -1)).toThrow()
    expect(() => futureValueLumpSum(10_000_000, 0.1, 5, 0)).toThrow()
  })
})

describe('futureValueSeries (annuity due)', () => {
  it('oracle vector: Rp1jt/bln @10% 10y = Rp206.552.020,39', () => {
    expect(futureValueSeries(1_000_000, 0.1, 10)).toBeCloseTo(
      206_552_020.39,
      2,
    )
  })

  it('annuity due Rp1jt/bln @1%/bln 12 bln = Rp12.809.328,04', () => {
    // Ordinary annuity 12.682.503,01 x 1,01 (Python oracle fv_annuity).
    expect(futureValueSeries(1_000_000, 0.12, 1)).toBeCloseTo(
      12_809_328.04,
      2,
    )
  })

  it('zero return returns contributions exactly', () => {
    expect(futureValueSeries(1_000_000, 0, 10)).toBe(120_000_000)
  })

  it('annual compounding path still works', () => {
    // 1 payment per year of Rp12jt, 10% annual, 5y, due:
    // 12jt * ((1,1^5 - 1)/0,1) * 1,1
    expect(futureValueSeries(12_000_000, 0.1, 5, 1)).toBeCloseTo(
      80_587_320,
      0,
    )
  })
})

describe('goalRequiredMonthly', () => {
  it('oracle vector: target Rp100jt, 5y, 10%, initial Rp10jt', () => {
    expect(goalRequiredMonthly(100_000_000, 5, 0.1, 10_000_000)).toBeCloseTo(
      1_069_984.16,
      2,
    )
  })

  it('target Rp100jt, 5y, 10%, no initial capital', () => {
    expect(goalRequiredMonthly(100_000_000, 5, 0.1, 0)).toBeCloseTo(
      1_280_698.65,
      2,
    )
  })

  it('zero rate divides the shortfall evenly', () => {
    expect(goalRequiredMonthly(50_000_000, 10, 0, 0)).toBeCloseTo(
      416_666.67,
      2,
    )
  })

  it('returns 0 when the initial capital already reaches the target', () => {
    expect(goalRequiredMonthly(10_000_000, 5, 0.1, 20_000_000)).toBe(0)
  })

  it('round-trip: contributing the required amount reaches the target', () => {
    const target = 100_000_000
    const monthly = goalRequiredMonthly(target, 5, 0.1, 10_000_000)
    const reached =
      futureValueLumpSum(10_000_000, 0.1, 5, 12) +
      futureValueSeries(monthly, 0.1, 5)
    // Lump sum uses monthly compounding here to match the series basis.
    expect(reached).toBeCloseTo(target, 0)
  })
})
