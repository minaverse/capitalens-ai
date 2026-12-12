/**
 * Tests for mortgage.ts — vectors from the Python oracle
 * (financial_math.py amortization_schedule + property_calculator.py).
 */
import { describe, expect, it } from 'vitest'
import { amortizationSchedule, mortgagePayment } from '../mortgage'

describe('mortgagePayment', () => {
  it('oracle vector: Rp100jt, 1%/bln, 12 bln = Rp8.884.878,87', () => {
    expect(mortgagePayment(100_000_000, 0.12, 12)).toBeCloseTo(8_884_878.87, 2)
  })

  it('KPR vector: Rp800jt, 9% p.a., 20 thn = Rp7.197.807,65/bln', () => {
    expect(mortgagePayment(800_000_000, 0.09, 240)).toBeCloseTo(7_197_807.65, 2)
  })

  it('zero rate divides the principal evenly', () => {
    expect(mortgagePayment(12_000_000, 0, 12)).toBe(1_000_000)
    expect(mortgagePayment(120_000_000, 0, 120)).toBe(1_000_000)
  })

  it('rejects months <= 0', () => {
    expect(() => mortgagePayment(100_000_000, 0.12, 0)).toThrow()
  })

  it('rejects non-integer months (regression: 12.5 months left Rp4.141.150 unpaid)', () => {
    expect(() => mortgagePayment(100_000_000, 0.12, 12.5)).toThrow(
      'months must be a positive integer',
    )
  })

  it('rejects negative principal (regression: -Rp100jt silently gave a negative payment)', () => {
    expect(() => mortgagePayment(-100_000_000, 0.07, 240)).toThrow(
      'principal must be >= 0',
    )
  })
})

describe('amortizationSchedule', () => {
  it('oracle first row: interest Rp1.000.000, payment Rp8.884.879, principal Rp7.884.879', () => {
    const sched = amortizationSchedule(100_000_000, 0.12, 12)
    expect(sched).toHaveLength(12)
    expect(sched[0]).toEqual({
      month: 1,
      payment: 8_884_879,
      interest: 1_000_000,
      principal: 7_884_879,
      balance: 92_115_121,
    })
  })

  it('ends at exactly zero and repays the full principal', () => {
    const sched = amortizationSchedule(100_000_000, 0.12, 12)
    expect(sched[11].balance).toBe(0)
    const principalSum = sched.reduce((s, r) => s + r.principal, 0)
    expect(principalSum).toBe(100_000_000)
  })

  it('total paid minus principal equals total interest (Rp6.618.545)', () => {
    const sched = amortizationSchedule(100_000_000, 0.12, 12)
    const totalPaid = sched.reduce((s, r) => s + r.payment, 0)
    const totalInterest = sched.reduce((s, r) => s + r.interest, 0)
    expect(totalPaid - 100_000_000).toBe(totalInterest)
    expect(totalInterest).toBe(6_618_545)
  })

  it('KPR schedule: 240 rows, ends at zero, repays Rp800jt', () => {
    const sched = amortizationSchedule(800_000_000, 0.09, 240)
    expect(sched).toHaveLength(240)
    expect(sched[239].balance).toBe(0)
    const principalSum = sched.reduce((s, r) => s + r.principal, 0)
    expect(principalSum).toBe(800_000_000)
    // Total interest ~ Rp927.473.671 (Python oracle, whole-rupiah rounding).
    const totalInterest = sched.reduce((s, r) => s + r.interest, 0)
    expect(totalInterest).toBeCloseTo(927_473_671, 0)
  })

  it('zero rate schedule is flat principal with no interest', () => {
    const sched = amortizationSchedule(12_000_000, 0, 12)
    expect(sched.every((r) => r.interest === 0)).toBe(true)
    expect(sched.every((r) => r.payment === 1_000_000)).toBe(true)
    expect(sched[11].balance).toBe(0)
  })

  it('rejects non-integer months (regression: 12.5 months left Rp4.141.150 unpaid)', () => {
    expect(() => amortizationSchedule(100_000_000, 0.12, 12.5)).toThrow(
      'months must be a positive integer',
    )
  })

  it('rejects negative principal', () => {
    expect(() => amortizationSchedule(-100_000_000, 0.07, 240)).toThrow(
      'principal must be >= 0',
    )
  })
})
