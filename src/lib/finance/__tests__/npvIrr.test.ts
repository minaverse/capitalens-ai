/**
 * Tests for npvIrr.ts — vectors from the Python oracle
 * (financial_math.py via numpy-financial).
 */
import { describe, expect, it } from 'vitest'
import { irr, npv } from '../npvIrr'

const CFS = [-100_000_000, 30_000_000, 40_000_000, 50_000_000]

describe('npv', () => {
  it('oracle vector: [-100jt, 30jt, 40jt, 50jt] @10% = -Rp2.103.681,44', () => {
    expect(npv(0.1, CFS)).toBeCloseTo(-2_103_681.44, 2)
  })

  it('rate 0 returns the plain sum', () => {
    expect(npv(0, CFS)).toBe(20_000_000)
  })

  it('empty cash flows give 0', () => {
    expect(npv(0.1, [])).toBe(0)
  })

  it('rejects rate <= -1', () => {
    expect(() => npv(-1, CFS)).toThrow()
  })
})

describe('irr', () => {
  it('oracle vector: IRR of [-100jt, 30jt, 40jt, 50jt] = 8,8963%', () => {
    const r = irr(CFS)
    expect(r).not.toBeNull()
    expect(r as number).toBeCloseTo(0.08896339469335035, 10)
  })

  it('NPV at the IRR is (approximately) zero', () => {
    const r = irr(CFS) as number
    expect(npv(r, CFS)).toBeCloseTo(0, 2)
  })

  it('simple case: -100 then +120 after 1 year = 20%', () => {
    expect(irr([-100, 120])).toBeCloseTo(0.2, 10)
  })

  it('returns null for single-sign cash flows (no root exists)', () => {
    expect(irr([100, 120])).toBeNull()
    expect(irr([-100, -120])).toBeNull()
  })

  it('returns null for fewer than 2 cash flows', () => {
    expect(irr([100])).toBeNull()
    expect(irr([])).toBeNull()
  })

  it('finds the root from a different starting guess', () => {
    expect(irr(CFS, 0.5)).toBeCloseTo(0.08896339469335035, 8)
    expect(irr(CFS, -0.5)).toBeCloseTo(0.08896339469335035, 8)
  })
})
