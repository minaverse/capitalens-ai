/**
 * CAPITALENS AI — financial engine: FIRE & passive income.
 *
 * FINANCIAL_METHODOLOGY §15–16. The 4% rule is a rule of thumb, NOT a
 * guarantee — the UI must label it as such. `yearsToFire` iterates
 * month by month with the same annuity-due semantics as the rest of
 * the engine (contribution at the start of the month, then growth).
 */
import Decimal from 'decimal.js'
import { dec } from './compound'

export const DEFAULT_WITHDRAWAL_RATE = 0.04
const MAX_MONTHS = 100 * 12

/** FIRE number = annual expenses / withdrawal rate (default 4% -> x25). */
export function fireNumber(
  annualExpenses: number,
  withdrawalRate = DEFAULT_WITHDRAWAL_RATE,
): number {
  if (annualExpenses < 0) throw new Error('annualExpenses must be >= 0')
  if (withdrawalRate <= 0) throw new Error('withdrawalRate must be > 0')
  return dec(annualExpenses).div(dec(withdrawalRate)).toNumber()
}

export interface YearsToFireParams {
  currentSavings: number
  monthlyContribution: number
  annualRate: number
  annualExpenses: number
  withdrawalRate?: number
}

/**
 * Years until the FIRE number is reached (fractional years, months/12).
 * Returns 0 when already there, null when unreachable within 100 years
 * (e.g. no contribution and no growth, or target never met).
 */
export function yearsToFire(params: YearsToFireParams): number | null {
  const {
    currentSavings,
    monthlyContribution,
    annualRate,
    annualExpenses,
    withdrawalRate = DEFAULT_WITHDRAWAL_RATE,
  } = params
  if (currentSavings < 0 || monthlyContribution < 0) {
    throw new Error('currentSavings and monthlyContribution must be >= 0')
  }
  const target = dec(fireNumber(annualExpenses, withdrawalRate))
  if (dec(currentSavings).gte(target)) return 0
  if (monthlyContribution === 0 && annualRate <= 0) return null

  const rM = dec(annualRate).div(12)
  let balance = dec(currentSavings)
  for (let month = 1; month <= MAX_MONTHS; month++) {
    balance = balance.plus(monthlyContribution)
    balance = balance.mul(Decimal(1).plus(rM))
    if (balance.gte(target)) return month / 12
  }
  return null
}

export interface PassiveIncomeParams {
  principal: number
  yieldRate: number
}

/**
 * Passive income from a principal at an assumed yield
 * (dividend + coupon + deposit interest + net rent, before per-asset
 * tax — see FINANCIAL_METHODOLOGY §16; yields are assumptions).
 */
export function passiveIncomeEstimate(
  params: PassiveIncomeParams,
): { monthly: number; annual: number } {
  const { principal, yieldRate } = params
  if (principal < 0) throw new Error('principal must be >= 0')
  const annual = dec(principal).mul(dec(yieldRate)).toNumber()
  return { monthly: annual / 12, annual }
}
