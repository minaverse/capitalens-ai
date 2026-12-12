/**
 * CAPITALENS AI — financial engine: deposits & bonds.
 *
 * Deposit oracle:
 *   custom-skills/capitalens-indonesia-finance/reference/indonesia_finance.py
 *   (deposit_net_interest) + capitalens-tax-and-fees (deposit_interest_tax):
 *   bunga = pokok x suku bunga x (tenor/12); PPh final 20% atas bunga,
 *   0% bila saldo <= Rp7.500.000 (PP 131/2000). Maturity value shown NET
 *   of tax (FINANCIAL_METHODOLOGY §6: show after-tax returns).
 *
 * Bond oracle: FINANCIAL_METHODOLOGY §7 — textbook bond pricing
 *   P = sum(kupon/(1+y)^t) + pokok/(1+y)^n.
 */
import Decimal from 'decimal.js'
import { dec } from './compound'

export const DEPOSIT_TAX_FREE_BALANCE = 7_500_000
export const DEPOSIT_TAX_RATE = 0.2

/**
 * Deposit maturity value: principal + net interest (simple interest,
 * PPh final 20% on the interest, waived when principal <= Rp7.500.000).
 */
export function depositMaturity(
  principal: number,
  annualRate: number,
  months: number,
): number {
  if (principal < 0 || months <= 0) {
    throw new Error('principal >= 0 and months > 0 required')
  }
  if (annualRate < 0 || annualRate > 1) {
    throw new Error('annualRate must be between 0 and 1')
  }
  const grossInterest = dec(principal)
    .mul(dec(annualRate))
    .mul(months)
    .div(12)
  const taxRate = principal <= DEPOSIT_TAX_FREE_BALANCE ? 0 : DEPOSIT_TAX_RATE
  const netInterest = grossInterest.mul(Decimal(1).minus(taxRate))
  return dec(principal).plus(netInterest).toNumber()
}

/**
 * Bond price (theoretical, for education): P = sum over periods of
 * coupon/(1+y)^t + face/(1+y)^n, with per-period coupon =
 * face * couponRate / paymentsPerYear and per-period yield =
 * yieldRate / paymentsPerYear.
 */
export function bondPrice(
  faceValue: number,
  couponRate: number,
  years: number,
  yieldRate: number,
  paymentsPerYear = 1,
): number {
  if (faceValue < 0) throw new Error('faceValue must be >= 0')
  if (couponRate < 0) throw new Error('couponRate must be >= 0')
  if (years <= 0 || paymentsPerYear < 1) {
    throw new Error('years > 0 and paymentsPerYear >= 1 required')
  }
  if (yieldRate <= -1) throw new Error('yieldRate must be > -1')
  const n = Math.round(years * paymentsPerYear)
  const coupon = dec(faceValue).mul(dec(couponRate)).div(paymentsPerYear)
  const r = dec(yieldRate).div(paymentsPerYear)
  const onePlusR = Decimal(1).plus(r)
  let price = new Decimal(0)
  for (let t = 1; t <= n; t++) {
    price = price.plus(coupon.div(onePlusR.pow(t)))
  }
  price = price.plus(dec(faceValue).div(onePlusR.pow(n)))
  return price.toNumber()
}
