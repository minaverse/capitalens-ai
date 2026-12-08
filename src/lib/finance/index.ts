/**
 * CAPITALENS AI — financial engine (public API).
 *
 * Deterministic, client-side only. All money math via Decimal.js;
 * Monte Carlo is seeded (mulberry32) and reproducible. No network,
 * no API keys, no LLM involved in any calculation.
 *
 * Labelling rule (FINANCIAL_METHODOLOGY §20): every number produced
 * here must be shown with its label — Simulasi (asumsi), Ilustrasi,
 * Historis (backtest), or Proyeksi probabilistik — plus its
 * assumptions. Nothing here is a forecast or a guarantee.
 */
export {
  dec,
  futureValueLumpSum,
  futureValueSeries,
  goalRequiredMonthly,
} from './compound'
export { inflationAdjusted, realRate } from './inflation'
export { irr, npv } from './npvIrr'
export {
  amortizationSchedule,
  mortgagePayment,
} from './mortgage'
export type { AmortizationRow } from './mortgage'
export {
  bondPrice,
  depositMaturity,
  DEPOSIT_TAX_FREE_BALANCE,
  DEPOSIT_TAX_RATE,
} from './depositBond'
export { projectGrowth } from './projection'
export type { ProjectionParams, YearlyPoint } from './projection'
export { propertyProjection } from './property'
export type {
  PropertyProjectionParams,
  PropertyYear,
} from './property'
export {
  DEFAULT_WITHDRAWAL_RATE,
  fireNumber,
  passiveIncomeEstimate,
  yearsToFire,
} from './fire'
export type { PassiveIncomeParams, YearsToFireParams } from './fire'
export { backtest } from './backtest'
export type { BacktestResult } from './backtest'
export {
  monteCarlo,
  mulberry32,
  makeNormalGenerator,
  runMonteCarloInWorker,
} from './monteCarlo'
export type { MonteCarloParams, MonteCarloResult } from './monteCarlo'
export { formatIDR, formatPct } from './format'
