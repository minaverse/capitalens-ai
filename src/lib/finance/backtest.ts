/**
 * CAPITALENS AI — financial engine: backtesting metrics.
 *
 * `returns` are MONTHLY period returns (the CAPITALENS standard series
 * granularity — same as the DCA / investment-engine oracle). Metrics:
 *   equityCurve  — [initial, ...] one value per return, no lookahead
 *   totalReturn  — final/initial - 1
 *   cagr         — (final/initial)^(12/n) - 1, annualised from months
 *   maxDrawdown  — largest peak-to-trough fractional decline (>= 0)
 *   volatility   — sample std-dev of monthly returns * sqrt(12)
 *
 * Label: "Historis (backtest)" — backtest results are NOT a guarantee
 * of future results (FINANCIAL_METHODOLOGY §12).
 */
import { sampleStandardDeviation } from 'simple-statistics'

export interface BacktestResult {
  equityCurve: number[]
  totalReturn: number
  cagr: number
  maxDrawdown: number
  volatility: number
}

export function backtest(returns: number[], initial: number): BacktestResult {
  if (returns.length === 0) throw new Error('returns must not be empty')
  if (initial <= 0) throw new Error('initial must be > 0')
  if (returns.some((r) => !Number.isFinite(r) || r <= -1)) {
    throw new Error('each return must be finite and > -1')
  }

  const equityCurve: number[] = [initial]
  let peak = initial
  let maxDrawdown = 0
  for (const r of returns) {
    const value = equityCurve[equityCurve.length - 1] * (1 + r)
    equityCurve.push(value)
    if (value > peak) peak = value
    const dd = (peak - value) / peak
    if (dd > maxDrawdown) maxDrawdown = dd
  }

  const final = equityCurve[equityCurve.length - 1]
  const totalReturn = final / initial - 1
  const months = returns.length
  const cagr = (final / initial) ** (12 / months) - 1
  const volatility =
    months > 1
      ? sampleStandardDeviation(returns) * Math.sqrt(12)
      : 0

  return { equityCurve, totalReturn, cagr, maxDrawdown, volatility }
}
