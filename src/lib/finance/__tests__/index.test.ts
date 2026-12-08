/**
 * Smoke test: the public API in index.ts exports every function the UI
 * agent will import, with the exact names from the Phase-2 brief.
 */
import { describe, expect, it } from 'vitest'
import {
  amortizationSchedule,
  backtest,
  bondPrice,
  depositMaturity,
  fireNumber,
  formatIDR,
  formatPct,
  futureValueLumpSum,
  futureValueSeries,
  goalRequiredMonthly,
  inflationAdjusted,
  irr,
  monteCarlo,
  mortgagePayment,
  npv,
  passiveIncomeEstimate,
  projectGrowth,
  propertyProjection,
  realRate,
  runMonteCarloInWorker,
  yearsToFire,
} from '../index'

describe('public API (index.ts)', () => {
  it('exports all required functions', () => {
    for (const fn of [
      futureValueLumpSum,
      futureValueSeries,
      projectGrowth,
      inflationAdjusted,
      realRate,
      npv,
      irr,
      mortgagePayment,
      amortizationSchedule,
      depositMaturity,
      bondPrice,
      goalRequiredMonthly,
      propertyProjection,
      fireNumber,
      yearsToFire,
      passiveIncomeEstimate,
      backtest,
      monteCarlo,
      runMonteCarloInWorker,
      formatIDR,
      formatPct,
    ]) {
      expect(typeof fn).toBe('function')
    }
  })

  it('each function returns a sane value on a basic call', () => {
    expect(futureValueLumpSum(100, 0.1, 1)).toBeCloseTo(110, 10)
    expect(projectGrowth({ principal: 0, monthlyContribution: 100, annualRate: 0, years: 1 })).toHaveLength(1)
    expect(propertyProjection({ price: 100, appreciationRate: 0, years: 1 })).toHaveLength(1)
    expect(backtest([0.01], 100).equityCurve).toHaveLength(2)
    expect(monteCarlo({ initial: 100, monthlyContribution: 0, meanReturn: 0, volatility: 0, years: 1, iterations: 5 }).p50).toHaveLength(1)
  })
})
