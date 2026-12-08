/**
 * CAPITALENS AI — financial engine: yearly portfolio projection.
 *
 * Monthly simulation, consistent with the Python oracle
 * `project_portfolio` / `simulate_dca` (investment_engine.py):
 * contributions are invested at the START of each month (annuity due)
 * and each month's return is then applied. With zero fee / tax /
 * dividend the final nominal value equals the closed-form
 * `project_portfolio` value exactly.
 *
 * Monthly order of operations (per month):
 *   1. add monthly contribution (invested += contribution)
 *   2. growth gain = balance * annualRate/12
 *   3. dividend = balance * dividendYield/12 (on the post-contribution
 *      balance); added to the balance only when reinvestDividends,
 *      otherwise paid out (still reported in `dividends`)
 *   4. tax = taxRate * max(0, gain + dividend) — tax on gains only,
 *      no tax credit on losses
 *   5. fee = balance * annualFeeRate/12 (on the post-growth balance)
 *   balance += gain + (reinvested ? dividend : 0) - tax - fee
 *
 * `feesPaid`, `taxPaid`, `dividends` and `invested` are CUMULATIVE totals
 * to the end of that year; `nominal` is the point-in-time balance and
 * `real` is the balance deflated by cumulative inflation
 * (nominal / (1 + inflationRate)^year).
 */
import Decimal from 'decimal.js'
import { dec } from './compound'

export interface ProjectionParams {
  principal: number
  monthlyContribution: number
  annualRate: number
  years: number
  inflationRate?: number
  annualFeeRate?: number
  taxRate?: number
  dividendYield?: number
  reinvestDividends?: boolean
}

export interface YearlyPoint {
  year: number
  nominal: number
  real: number
  invested: number
  feesPaid: number
  taxPaid: number
  dividends: number
}

export function projectGrowth(params: ProjectionParams): YearlyPoint[] {
  const {
    principal,
    monthlyContribution,
    annualRate,
    years,
    inflationRate = 0,
    annualFeeRate = 0,
    taxRate = 0,
    dividendYield = 0,
    reinvestDividends = true,
  } = params
  if (!Number.isInteger(years) || years <= 0) {
    throw new Error('years must be a positive integer')
  }
  if (principal < 0 || monthlyContribution < 0) {
    throw new Error('principal and monthlyContribution must be >= 0')
  }

  const rM = dec(annualRate).div(12)
  const feeM = dec(annualFeeRate).div(12)
  const divM = dec(dividendYield).div(12)
  const tax = dec(taxRate)

  let balance = dec(principal)
  let invested = dec(principal)
  let feesPaid = new Decimal(0)
  let taxPaid = new Decimal(0)
  let dividends = new Decimal(0)

  const points: YearlyPoint[] = []
  for (let year = 1; year <= years; year++) {
    for (let m = 0; m < 12; m++) {
      // 1. Contribution at the start of the month (annuity due).
      balance = balance.plus(monthlyContribution)
      invested = invested.plus(monthlyContribution)
      // 2. Growth on the post-contribution balance.
      const gain = balance.mul(rM)
      // 3. Dividend on the post-contribution balance.
      const div = balance.mul(divM)
      dividends = dividends.plus(div)
      // 4. Tax on gains (gain + dividend), only when positive.
      const taxable = gain.plus(div)
      const taxDue = taxable.gt(0) ? taxable.mul(tax) : new Decimal(0)
      taxPaid = taxPaid.plus(taxDue)
      // 5. Fee on the post-growth balance.
      const balanceAfterGrowth = balance.plus(gain)
      const fee = balanceAfterGrowth.mul(feeM)
      feesPaid = feesPaid.plus(fee)
      // Apply.
      balance = balanceAfterGrowth
        .plus(reinvestDividends ? div : new Decimal(0))
        .minus(taxDue)
        .minus(fee)
    }
    const real = balance.div(
      Decimal(1).plus(dec(inflationRate)).pow(year),
    )
    points.push({
      year,
      nominal: balance.toNumber(),
      real: real.toNumber(),
      invested: invested.toNumber(),
      feesPaid: feesPaid.toNumber(),
      taxPaid: taxPaid.toNumber(),
      dividends: dividends.toNumber(),
    })
  }
  return points
}
