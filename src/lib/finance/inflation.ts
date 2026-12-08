/**
 * CAPITALENS AI — financial engine: inflation & real returns.
 *
 * Port of the validated Python oracle:
 *   custom-skills/capitalens-financial-math/reference/financial_math.py
 *   (real_return, inflation_adjusted_fv) — Fisher equation, never the
 *   r_nom - inflation approximation for displayed results.
 */
import Decimal from 'decimal.js'
import { dec } from './compound'

/**
 * Real (inflation-adjusted) return — Fisher equation:
 * r_real = (1 + r_nom) / (1 + inflation) - 1.
 */
export function realRate(nominalRate: number, inflationRate: number): number {
  if (inflationRate <= -1) throw new Error('inflationRate must be > -1')
  return Decimal(1)
    .plus(dec(nominalRate))
    .div(Decimal(1).plus(dec(inflationRate)))
    .minus(1)
    .toNumber()
}

/**
 * Purchasing power of a future nominal value in today's rupiah:
 * value / (1 + inflation)^years.
 */
export function inflationAdjusted(
  value: number,
  inflationRate: number,
  years: number,
): number {
  if (years < 0) throw new Error('years >= 0 required')
  return dec(value)
    .div(Decimal(1).plus(dec(inflationRate)).pow(years))
    .toNumber()
}
