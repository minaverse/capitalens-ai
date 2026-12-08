/**
 * CAPITALENS AI — financial engine: property projection.
 *
 * Follows FINANCIAL_METHODOLOGY §10 (rental yield, cash flow). No live
 * property price feed exists — appreciation is a user assumption and
 * results must be labelled as such (Simulasi (asumsi)).
 *
 * Per year y (1-based):
 *   value        = price * (1 + appreciationRate)^y
 *   rentalIncome = price * (1 + appreciationRate)^(y-1) * rentalYield
 *                  (rent for the year, based on the value at its start)
 *   netCashFlow  = rentalIncome - annualCosts
 */
import Decimal from 'decimal.js'
import { dec } from './compound'

export interface PropertyProjectionParams {
  price: number
  appreciationRate: number
  years: number
  rentalYield?: number
  annualCosts?: number
}

export interface PropertyYear {
  year: number
  value: number
  rentalIncome: number
  netCashFlow: number
}

export function propertyProjection(
  params: PropertyProjectionParams,
): PropertyYear[] {
  const {
    price,
    appreciationRate,
    years,
    rentalYield = 0,
    annualCosts = 0,
  } = params
  if (!Number.isInteger(years) || years <= 0) {
    throw new Error('years must be a positive integer')
  }
  if (price < 0) throw new Error('price must be >= 0')
  const app = dec(appreciationRate)
  const rows: PropertyYear[] = []
  for (let year = 1; year <= years; year++) {
    const value = dec(price).mul(Decimal(1).plus(app).pow(year))
    const rentBase = dec(price).mul(Decimal(1).plus(app).pow(year - 1))
    const rentalIncome = rentBase.mul(dec(rentalYield))
    rows.push({
      year,
      value: value.toNumber(),
      rentalIncome: rentalIncome.toNumber(),
      netCashFlow: rentalIncome.minus(annualCosts).toNumber(),
    })
  }
  return rows
}
