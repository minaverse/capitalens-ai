/**
 * Tests for backtest.ts — values hand-verified from the definitions
 * (monthly returns, annualised CAGR/volatility).
 */
import { describe, expect, it } from 'vitest'
import { backtest } from '../backtest'

describe('backtest', () => {
  it('flat returns: zero return, zero CAGR, zero drawdown, zero vol', () => {
    const out = backtest(new Array(12).fill(0), 100_000_000)
    expect(out.equityCurve).toHaveLength(13)
    expect(out.equityCurve[0]).toBe(100_000_000)
    expect(out.equityCurve[12]).toBe(100_000_000)
    expect(out.totalReturn).toBe(0)
    expect(out.cagr).toBe(0)
    expect(out.maxDrawdown).toBe(0)
    expect(out.volatility).toBe(0)
  })

  it('+2%/mo for 12 months: total return = CAGR = 1,02^12 - 1, no drawdown', () => {
    const out = backtest(new Array(12).fill(0.02), 100_000_000)
    expect(out.totalReturn).toBeCloseTo(0.2682417945625457, 10)
    expect(out.cagr).toBeCloseTo(0.2682417945625457, 10)
    expect(out.maxDrawdown).toBe(0)
    expect(out.volatility).toBe(0)
    expect(out.equityCurve[12]).toBeCloseTo(126_824_179.46, 2)
  })

  it('drawdown: +10%, -20%, +10% -> max drawdown 20%', () => {
    const out = backtest([0.1, -0.2, 0.1], 100_000_000)
    // Equity: 100 -> 110 -> 88 -> 96,8. Peak 110, trough 88.
    expect(out.equityCurve[2]).toBeCloseTo(88_000_000, 2)
    expect(out.maxDrawdown).toBeCloseTo(0.2, 10)
    expect(out.totalReturn).toBeCloseTo(-0.032, 10)
  })

  it('volatility: sample std of [0,1, -0,2, 0,1] x sqrt(12) = 0,6', () => {
    const out = backtest([0.1, -0.2, 0.1], 100_000_000)
    expect(out.volatility).toBeCloseTo(0.6, 10)
  })

  it('CAGR annualises a 6-month run', () => {
    const out = backtest(new Array(6).fill(0.02), 100_000_000)
    // (1,02^6)^(12/6) - 1 = 1,02^12 - 1
    expect(out.cagr).toBeCloseTo(0.2682417945625457, 10)
    expect(out.totalReturn).toBeCloseTo(1.02 ** 6 - 1, 10)
  })

  it('rejects empty returns and non-positive initial capital', () => {
    expect(() => backtest([], 100_000_000)).toThrow()
    expect(() => backtest([0.01], 0)).toThrow()
    expect(() => backtest([-1.5], 100_000_000)).toThrow()
  })
})
