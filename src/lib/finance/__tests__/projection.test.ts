/**
 * Tests for projection.ts.
 * Zero-fee/tax/dividend cases must reproduce the Python oracle
 * `project_portfolio` closed form exactly (investment_engine.py).
 */
import { describe, expect, it } from 'vitest'
import { futureValueLumpSum, futureValueSeries } from '../compound'
import { projectGrowth } from '../projection'

describe('projectGrowth', () => {
  it('matches the oracle closed form: Rp1jt/bln @10% 10y = Rp206.552.020,39', () => {
    const pts = projectGrowth({
      principal: 0,
      monthlyContribution: 1_000_000,
      annualRate: 0.1,
      years: 10,
    })
    expect(pts).toHaveLength(10)
    expect(pts[9].nominal).toBeCloseTo(206_552_020.39, 2)
    expect(pts[9].invested).toBe(120_000_000)
    expect(pts[9].feesPaid).toBe(0)
    expect(pts[9].taxPaid).toBe(0)
    expect(pts[9].dividends).toBe(0)
  })

  it('matches the oracle: Rp5jt + Rp1jt/bln @10% 5y = Rp86.308.925,78', () => {
    const pts = projectGrowth({
      principal: 5_000_000,
      monthlyContribution: 1_000_000,
      annualRate: 0.1,
      years: 5,
    })
    expect(pts[4].nominal).toBeCloseTo(86_308_925.78, 2)
    expect(pts[4].invested).toBe(65_000_000)
  })

  it('year-1 nominal equals the annuity-due series + lump sum', () => {
    const pts = projectGrowth({
      principal: 2_000_000,
      monthlyContribution: 500_000,
      annualRate: 0.12,
      years: 3,
    })
    const expected =
      futureValueLumpSum(2_000_000, 0.12, 1, 12) +
      futureValueSeries(500_000, 0.12, 1)
    expect(pts[0].nominal).toBeCloseTo(expected, 2)
    expect(pts[0].invested).toBe(8_000_000)
  })

  it('zero return: nominal == invested every year', () => {
    const pts = projectGrowth({
      principal: 5_000_000,
      monthlyContribution: 1_000_000,
      annualRate: 0,
      years: 3,
    })
    expect(pts[2].nominal).toBe(41_000_000)
    expect(pts[2].invested).toBe(41_000_000)
    expect(pts[2].real).toBe(41_000_000)
  })

  it('real value deflates nominal by cumulative inflation', () => {
    const pts = projectGrowth({
      principal: 10_000_000,
      monthlyContribution: 0,
      annualRate: 0.1,
      years: 5,
      inflationRate: 0.04,
    })
    // Monthly compounding: 10jt * (1 + 0,10/12)^60 = Rp16.453.089,35.
    expect(pts[4].nominal).toBeCloseTo(16_453_089.35, 2)
    // Real: nominal / 1,04^5 = Rp13.523.240,12.
    expect(pts[4].real).toBeCloseTo(13_523_240.12, 2)
  })

  it('fees reduce growth and accumulate in feesPaid', () => {
    const noFee = projectGrowth({
      principal: 0,
      monthlyContribution: 1_000_000,
      annualRate: 0.1,
      years: 10,
    })
    const withFee = projectGrowth({
      principal: 0,
      monthlyContribution: 1_000_000,
      annualRate: 0.1,
      years: 10,
      annualFeeRate: 0.01,
    })
    expect(withFee[9].nominal).toBeLessThan(noFee[9].nominal)
    expect(withFee[9].feesPaid).toBeGreaterThan(0)
  })

  it('tax reduces growth and accumulates in taxPaid', () => {
    const noTax = projectGrowth({
      principal: 10_000_000,
      monthlyContribution: 0,
      annualRate: 0.1,
      years: 5,
    })
    const withTax = projectGrowth({
      principal: 10_000_000,
      monthlyContribution: 0,
      annualRate: 0.1,
      years: 5,
      taxRate: 0.1,
    })
    expect(withTax[4].nominal).toBeLessThan(noTax[4].nominal)
    expect(withTax[4].taxPaid).toBeGreaterThan(0)
  })

  it('reinvested dividends compound; paid-out dividends leave the portfolio', () => {
    const base = {
      principal: 10_000_000,
      monthlyContribution: 0,
      annualRate: 0.08,
      years: 5,
      dividendYield: 0.04,
    }
    const reinvested = projectGrowth({ ...base, reinvestDividends: true })
    const paidOut = projectGrowth({ ...base, reinvestDividends: false })
    const noDividend = projectGrowth({ ...base, dividendYield: 0 })
    // Reinvested dividends earn further dividends, so their cumulative
    // total exceeds the paid-out total.
    expect(reinvested[4].dividends).toBeGreaterThan(paidOut[4].dividends)
    expect(paidOut[4].dividends).toBeGreaterThan(0)
    expect(reinvested[4].nominal).toBeGreaterThan(paidOut[4].nominal)
    // Paid-out dividends leave the portfolio: nominal == no-dividend case.
    expect(paidOut[4].nominal).toBeCloseTo(noDividend[4].nominal, 2)
  })

  it('rejects invalid years', () => {
    expect(() =>
      projectGrowth({
        principal: 0,
        monthlyContribution: 1,
        annualRate: 0.1,
        years: 0,
      }),
    ).toThrow()
    expect(() =>
      projectGrowth({
        principal: 0,
        monthlyContribution: 1,
        annualRate: 0.1,
        years: 2.5,
      }),
    ).toThrow()
  })
})
