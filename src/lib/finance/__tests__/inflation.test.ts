/**
 * Tests for inflation.ts — Fisher equation vectors from the Python
 * oracle (financial_math.py: real_return, inflation_adjusted_fv).
 */
import { describe, expect, it } from 'vitest'
import { futureValueLumpSum } from '../compound'
import { inflationAdjusted, realRate } from '../inflation'

describe('realRate (Fisher)', () => {
  it('10% nominal / 4% inflation = 5,7692%', () => {
    expect(realRate(0.1, 0.04)).toBeCloseTo(0.05769230769230771, 12)
  })

  it('zero inflation returns the nominal rate', () => {
    expect(realRate(0.1, 0)).toBeCloseTo(0.1, 12)
  })

  it('equal nominal and inflation gives zero real return', () => {
    expect(realRate(0.05, 0.05)).toBeCloseTo(0, 12)
  })

  it('rejects inflation <= -1', () => {
    expect(() => realRate(0.1, -1)).toThrow()
  })
})

describe('inflationAdjusted', () => {
  it('required vector: Rp16.105.100 nominal deflated 4% x 5y = Rp13.237.218,25', () => {
    const nominalFv = futureValueLumpSum(10_000_000, 0.1, 5)
    expect(inflationAdjusted(nominalFv, 0.04, 5)).toBeCloseTo(13_237_218.25, 2)
  })

  it('zero inflation leaves the value unchanged', () => {
    expect(inflationAdjusted(10_000_000, 0, 5)).toBe(10_000_000)
  })

  it('zero years leaves the value unchanged', () => {
    expect(inflationAdjusted(10_000_000, 0.04, 0)).toBe(10_000_000)
  })

  it('composes with the real rate: P*(1+r_real)^t', () => {
    const rReal = realRate(0.1, 0.04)
    const viaReal = futureValueLumpSum(10_000_000, rReal, 5)
    expect(viaReal).toBeCloseTo(13_237_218.25, 2)
  })
})
