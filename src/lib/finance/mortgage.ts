/**
 * CAPITALENS AI — financial engine: mortgage / KPR amortisation.
 *
 * Port of the validated Python oracle:
 *   custom-skills/capitalens-financial-math/reference/financial_math.py
 *   (pmt, amortization_schedule) and
 *   custom-skills/capitalens-property-calculator/reference/property_calculator.py
 *   (kpr_monthly_payment).
 *
 * Annuity (anuitas) method — the standard Indonesian bank KPR instalment.
 * Schedule rows are rounded to whole rupiah (half-up, IDR has no sen in
 * practice); the last payment is adjusted so the final balance is exactly 0.
 * `months` must be a positive integer: a fractional tenor cannot be closed
 * to exactly 0 (the loop runs whole months only), so it is rejected
 * instead of silently leaving a remainder.
 */
import Decimal from 'decimal.js'
import { dec } from './compound'

export interface AmortizationRow {
  month: number
  payment: number
  interest: number
  principal: number
  balance: number
}

/** Round a Decimal to whole rupiah, half-up. */
function roundIdr(x: Decimal): Decimal {
  return x.toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
}

/**
 * Monthly annuity payment: PMT = P * r / (1 - (1+r)^-n), r = annualRate/12.
 * rate = 0 returns P / months exactly.
 */
export function mortgagePayment(
  principal: number,
  annualRate: number,
  months: number,
): number {
  if (principal < 0) throw new Error('principal must be >= 0')
  if (!Number.isInteger(months) || months <= 0) {
    throw new Error('months must be a positive integer')
  }
  const p = dec(principal)
  const r = dec(annualRate).div(12)
  if (r.isZero()) return p.div(months).toNumber()
  return p
    .mul(r)
    .div(Decimal(1).minus(Decimal(1).plus(r).pow(-months)))
    .toNumber()
}

/**
 * Monthly amortisation schedule. Mirrors the Python oracle exactly:
 * payment rounded to whole Rp, interest per month rounded to whole Rp,
 * final row clears the balance to exactly 0.
 */
export function amortizationSchedule(
  principal: number,
  annualRate: number,
  months: number,
): AmortizationRow[] {
  if (principal < 0) throw new Error('principal must be >= 0')
  if (!Number.isInteger(months) || months <= 0) {
    throw new Error('months must be a positive integer')
  }
  const monthlyRate = dec(annualRate).div(12)
  let payment = roundIdr(dec(mortgagePayment(principal, annualRate, months)))
  let balance = dec(principal)
  const rows: AmortizationRow[] = []
  for (let month = 1; month <= months; month++) {
    const interest = roundIdr(balance.mul(monthlyRate))
    let principalPart = payment.minus(interest)
    if (month === months) {
      // Last row: clear the balance exactly.
      principalPart = balance
      payment = interest.plus(principalPart)
    }
    balance = balance.minus(principalPart)
    rows.push({
      month,
      payment: payment.toNumber(),
      interest: interest.toNumber(),
      principal: principalPart.toNumber(),
      balance: balance.toNumber(),
    })
  }
  return rows
}
