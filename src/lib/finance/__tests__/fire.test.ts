/**
 * Tests for fire.ts.
 * yearsToFire vector cross-checked with the Python oracle's monthly
 * iteration (2026-12-08 cross-check: 216 months = 18 years).
 */
import { describe, expect, it } from 'vitest'
import { fireNumber, passiveIncomeEstimate, yearsToFire } from '../fire'

describe('fireNumber', () => {
  it('4% rule: Rp60jt/yr expenses -> Rp1,5 M', () => {
    expect(fireNumber(60_000_000)).toBe(1_500_000_000)
  })

  it('custom withdrawal rate', () => {
    expect(fireNumber(60_000_000, 0.05)).toBe(1_200_000_000)
    expect(fireNumber(120_000_000, 0.03)).toBe(4_000_000_000)
  })

  it('rejects a zero withdrawal rate', () => {
    expect(() => fireNumber(60_000_000, 0)).toThrow()
  })
})

describe('yearsToFire', () => {
  it('oracle vector: Rp50jt + Rp2jt/bln @10%, expenses Rp60jt/yr -> 18 thn', () => {
    expect(
      yearsToFire({
        currentSavings: 50_000_000,
        monthlyContribution: 2_000_000,
        annualRate: 0.1,
        annualExpenses: 60_000_000,
      }),
    ).toBe(18)
  })

  it('returns 0 when already at the FIRE number', () => {
    expect(
      yearsToFire({
        currentSavings: 2_000_000_000,
        monthlyContribution: 0,
        annualRate: 0,
        annualExpenses: 60_000_000,
      }),
    ).toBe(0)
  })

  it('returns null when unreachable (no contribution, no growth)', () => {
    expect(
      yearsToFire({
        currentSavings: 10_000_000,
        monthlyContribution: 0,
        annualRate: 0,
        annualExpenses: 60_000_000,
      }),
    ).toBeNull()
  })

  it('growth alone can reach FIRE without contributions', () => {
    const years = yearsToFire({
      currentSavings: 1_000_000_000,
      monthlyContribution: 0,
      annualRate: 0.1,
      annualExpenses: 60_000_000,
    })
    expect(years).not.toBeNull()
    // Monthly compounding: ln(1,5)/ln(1 + 0,10/12) = 48,85 bln -> 49 bln
    // = 4,0833 thn (annual compounding would give ~4,25 thn).
    expect(years as number).toBeCloseTo(49 / 12, 10)
  })
})

describe('passiveIncomeEstimate', () => {
  it('Rp100jt @8% -> Rp8jt/thn, Rp666.666,67/bln', () => {
    const out = passiveIncomeEstimate({ principal: 100_000_000, yieldRate: 0.08 })
    expect(out.annual).toBe(8_000_000)
    expect(out.monthly).toBeCloseTo(666_666.67, 2)
  })

  it('zero yield gives zero income', () => {
    expect(passiveIncomeEstimate({ principal: 100_000_000, yieldRate: 0 })).toEqual({
      monthly: 0,
      annual: 0,
    })
  })
})
