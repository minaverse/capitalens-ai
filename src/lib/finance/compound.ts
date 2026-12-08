/**
 * CAPITALENS AI — financial engine: compound growth & goals.
 *
 * Port of the validated Python oracle:
 *   custom-skills/capitalens-financial-math/reference/financial_math.py
 *   custom-skills/capitalens-investment-engine/reference/investment_engine.py
 *
 * Conventions (from FINANCIAL_METHODOLOGY.md):
 * - Money uses Decimal.js (never raw floats for money).
 * - Monthly contributions are invested at the START of each month
 *   (annuity due) — the CAPITALENS standard, matching `project_portfolio`
 *   and `simulate_dca` in the Python oracle.
 * - Rates are decimals (0.10 = 10% p.a.), not percents.
 */
import Decimal from 'decimal.js'

/** Convert a number to Decimal without binary-float noise. */
export function dec(x: number): Decimal {
  return new Decimal(String(x))
}

/**
 * Future value of a lump sum: FV = P * (1 + r/m)^(m*t).
 * rate = 0 returns the principal exactly (oracle: financial_math.fv).
 */
export function futureValueLumpSum(
  principal: number,
  annualRate: number,
  years: number,
  compoundsPerYear = 1,
): number {
  if (years < 0 || compoundsPerYear < 1) {
    throw new Error('years >= 0 and compoundsPerYear >= 1 required')
  }
  const p = dec(principal)
  const r = dec(annualRate)
  if (r.isZero()) return principal
  const m = dec(compoundsPerYear)
  return p.mul(Decimal(1).plus(r.div(m)).pow(m.mul(years))).toNumber()
}

/**
 * Future value of a series of equal contributions (annuity DUE — each
 * contribution is invested at the start of the period, CAPITALENS standard).
 *
 * FV = PMT * ((1+r)^n - 1)/r * (1+r),  r = annualRate/compoundsPerYear,
 * n = years * compoundsPerYear. Default compoundsPerYear = 12 (monthly
 * contributions, monthly compounding) — matches oracle `project_portfolio`.
 * rate = 0 returns PMT * n exactly.
 */
export function futureValueSeries(
  monthlyContribution: number,
  annualRate: number,
  years: number,
  compoundsPerYear = 12,
): number {
  if (years < 0 || compoundsPerYear < 1) {
    throw new Error('years >= 0 and compoundsPerYear >= 1 required')
  }
  const pmt = dec(monthlyContribution)
  const r = dec(annualRate).div(compoundsPerYear)
  const n = dec(compoundsPerYear).mul(years)
  if (r.isZero()) return pmt.mul(n).toNumber()
  const growth = Decimal(1).plus(r).pow(n)
  return pmt
    .mul(growth.minus(1).div(r))
    .mul(Decimal(1).plus(r))
    .toNumber()
}

/**
 * Monthly contribution needed to reach a nominal target in `years` at
 * `annualRate`, starting from `initial` (annuity due — contribution at the
 * start of each month, FINANCIAL_METHODOLOGY §8):
 *
 *   C = (FV_target - P*(1+r_m)^n) / [((1+r_m)^n - 1)/r_m * (1+r_m)]
 *
 * Returns 0 when the initial capital alone already reaches the target.
 */
export function goalRequiredMonthly(
  target: number,
  years: number,
  annualRate: number,
  initial = 0,
): number {
  if (years <= 0) throw new Error('years must be > 0')
  const n = years * 12
  const rM = dec(annualRate).div(12)
  const growth = Decimal(1).plus(rM).pow(n)
  const fvInitial = dec(initial).mul(growth)
  const shortfall = dec(target).minus(fvInitial)
  if (shortfall.lte(0)) return 0
  if (rM.isZero()) return shortfall.div(n).toNumber()
  const annuityFactor = growth
    .minus(1)
    .div(rM)
    .mul(Decimal(1).plus(rM))
  return shortfall.div(annuityFactor).toNumber()
}
