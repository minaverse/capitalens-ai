/**
 * Tests for depositBond.ts.
 * Deposit vectors: Python oracle indonesia_finance.deposit_net_interest
 * (net interest after 20% PPh final) + tax_and_fees threshold rule
 * (balance <= Rp7.500.000 -> 0% tax, PP 131/2000).
 * Bond vectors: computed with the Python oracle formula in the
 * 2026-12-08 cross-check run (bond_price closed form).
 */
import { describe, expect, it } from 'vitest'
import { bondPrice, depositMaturity } from '../depositBond'

describe('depositMaturity', () => {
  it('Rp10jt @6% 12 bln, net of 20% tax = Rp10.480.000', () => {
    // Gross interest Rp600.000, tax Rp120.000, net Rp480.000.
    expect(depositMaturity(10_000_000, 0.06, 12)).toBe(10_480_000)
  })

  it('balance <= Rp7.500.000 is tax-free: Rp5jt @6% 12 bln = Rp5.300.000', () => {
    expect(depositMaturity(5_000_000, 0.06, 12)).toBe(5_300_000)
  })

  it('exactly Rp7.500.000 is still tax-free', () => {
    expect(depositMaturity(7_500_000, 0.06, 12)).toBe(7_950_000)
  })

  it('just above the threshold is taxed: Rp7.500.001 @6% 12 bln', () => {
    // Gross 450.000,06 -> tax 90.000,012 -> net 360.000,048.
    expect(depositMaturity(7_500_001, 0.06, 12)).toBeCloseTo(7_860_001.05, 2)
  })

  it('6-month tenor earns half the annual interest', () => {
    expect(depositMaturity(10_000_000, 0.06, 6)).toBe(10_240_000)
  })

  it('zero rate returns the principal', () => {
    expect(depositMaturity(10_000_000, 0, 12)).toBe(10_000_000)
  })
})

describe('bondPrice', () => {
  it('Rp1jt, kupon 8%, 5 thn, yield 10%, tahunan = Rp924.184,26', () => {
    expect(bondPrice(1_000_000, 0.08, 5, 0.1)).toBeCloseTo(924_184.26, 2)
  })

  it('same bond, semiannual coupons = Rp922.782,65', () => {
    expect(bondPrice(1_000_000, 0.08, 5, 0.1, 2)).toBeCloseTo(922_782.65, 2)
  })

  it('yield == coupon rate prices at par', () => {
    expect(bondPrice(1_000_000, 0.08, 5, 0.08)).toBeCloseTo(1_000_000, 2)
  })

  it('zero-coupon bond prices at the discounted face value', () => {
    expect(bondPrice(1_000_000, 0, 5, 0.1)).toBeCloseTo(620_921.32, 2)
  })

  it('lower yield means a higher price', () => {
    expect(bondPrice(1_000_000, 0.08, 5, 0.06)).toBeGreaterThan(1_000_000)
  })

  it('rejects negative face value and coupon rate', () => {
    expect(() => bondPrice(-1_000_000, 0.08, 5, 0.1)).toThrow(
      'faceValue must be >= 0',
    )
    expect(() => bondPrice(1_000_000, -0.08, 5, 0.1)).toThrow(
      'couponRate must be >= 0',
    )
  })
})
