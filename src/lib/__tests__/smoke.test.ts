import Decimal from 'decimal.js'
import { describe, expect, it } from 'vitest'

describe('smoke', () => {
  it('1 + 1 = 2', () => {
    expect(1 + 1).toBe(2)
  })

  it('Decimal.js loads and computes precisely', () => {
    // 0.1 + 0.2 must be exactly 0.3 with Decimal.js (never with float math).
    const result = new Decimal(0.1).plus(0.2)
    expect(result.toString()).toBe('0.3')
  })

  it('compound interest sanity check (Rp10jt @10% 5thn = Rp16.105.100)', () => {
    // P * (1 + r)^n = 10.000.000 * 1.1^5 = 16.105.100
    const future = new Decimal(10_000_000).times(new Decimal(1.1).pow(5))
    expect(future.toNumber()).toBe(16_105_100)
  })
})
