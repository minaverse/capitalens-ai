/**
 * Tests for property.ts — appreciation / rental math per
 * FINANCIAL_METHODOLOGY §10 (no Python oracle for this exact yearly
 * shape; values verified by hand from the stated formulas).
 */
import { describe, expect, it } from 'vitest'
import { propertyProjection } from '../property'

describe('propertyProjection', () => {
  it('appreciates the value and bases rent on the start-of-year value', () => {
    const rows = propertyProjection({
      price: 1_000_000_000,
      appreciationRate: 0.05,
      years: 3,
      rentalYield: 0.06,
      annualCosts: 10_000_000,
    })
    expect(rows).toHaveLength(3)
    expect(rows[0]).toEqual({
      year: 1,
      value: 1_050_000_000,
      rentalIncome: 60_000_000,
      netCashFlow: 50_000_000,
    })
    expect(rows[1].value).toBeCloseTo(1_102_500_000, 2)
    expect(rows[1].rentalIncome).toBeCloseTo(63_000_000, 2)
    expect(rows[1].netCashFlow).toBeCloseTo(53_000_000, 2)
    expect(rows[2].value).toBeCloseTo(1_157_625_000, 2)
  })

  it('zero appreciation keeps value and rent flat', () => {
    const rows = propertyProjection({
      price: 500_000_000,
      appreciationRate: 0,
      years: 2,
      rentalYield: 0.05,
      annualCosts: 5_000_000,
    })
    expect(rows[0].value).toBe(500_000_000)
    expect(rows[1].value).toBe(500_000_000)
    expect(rows[1].rentalIncome).toBe(25_000_000)
    expect(rows[1].netCashFlow).toBe(20_000_000)
  })

  it('defaults to no rent and no costs', () => {
    const rows = propertyProjection({
      price: 1_000_000_000,
      appreciationRate: 0.03,
      years: 1,
    })
    expect(rows[0].rentalIncome).toBe(0)
    expect(rows[0].netCashFlow).toBe(0)
    expect(rows[0].value).toBeCloseTo(1_030_000_000, 2)
  })

  it('negative net cash flow when costs exceed rent', () => {
    const rows = propertyProjection({
      price: 1_000_000_000,
      appreciationRate: 0,
      years: 1,
      rentalYield: 0.02,
      annualCosts: 30_000_000,
    })
    expect(rows[0].netCashFlow).toBe(-10_000_000)
  })
})
