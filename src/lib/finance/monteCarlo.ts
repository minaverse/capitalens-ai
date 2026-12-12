/**
 * CAPITALENS AI — financial engine: Monte Carlo (GBM) simulation.
 *
 * Port of the Python oracle's GBM model
 * (capitalens-monte-carlo/reference/monte_carlo.py):
 *   S_t+dt = S_t * exp((mu - sigma^2/2)*dt + sigma*sqrt(dt)*Z), Z ~ N(0,1)
 * with monthly steps (dt = 1/12) and monthly contributions added at the
 * START of each month (annuity due, CAPITALENS standard).
 *
 * RNG NOTE: the Python oracle uses numpy's PCG64 (`default_rng`); this
 * port uses a small seeded mulberry32 + Box-Muller generator, so the
 * exact seeded percentile values differ from the Python oracle. The
 * MODEL is identical, results are fully reproducible for a given seed,
 * and statistical properties (zero-vol determinism, median vs the
 * theoretical GBM median) are verified against the oracle in tests.
 * NEVER use Math.random here — every run must be reproducible.
 */
import { quantileSorted } from 'simple-statistics'

export interface MonteCarloParams {
  initial: number
  monthlyContribution: number
  meanReturn: number
  volatility: number
  years: number
  iterations: number
  seed?: number
}

export interface MonteCarloResult {
  p10: number[]
  p25: number[]
  p50: number[]
  p75: number[]
  p90: number[]
}

/** mulberry32 — small, fast, seedable PRNG (deterministic). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Standard-normal draws from a uniform RNG via Box-Muller (with spare). */
export function makeNormalGenerator(uniform: () => number): () => number {
  let spare: number | null = null
  return () => {
    if (spare !== null) {
      const value = spare
      spare = null
      return value
    }
    let u1 = 0
    // Guard against log(0).
    while (u1 === 0) u1 = uniform()
    const u2 = uniform()
    const radius = Math.sqrt(-2 * Math.log(u1))
    const theta = 2 * Math.PI * u2
    spare = radius * Math.sin(theta)
    return radius * Math.cos(theta)
  }
}

/**
 * GBM Monte Carlo. Returns one percentile path per year (index 0 = end
 * of year 1, ..., index years-1 = end of year `years`) for p10/p25/p50/
 * p75/p90. `meanReturn` and `volatility` are ANNUAL.
 */
export function monteCarlo(params: MonteCarloParams): MonteCarloResult {
  const {
    initial,
    monthlyContribution,
    meanReturn,
    volatility,
    years,
    iterations,
    seed = 42,
  } = params
  if (initial <= 0) throw new Error('initial must be > 0')
  if (!Number.isInteger(years) || years <= 0) {
    throw new Error('years must be a positive integer')
  }
  if (!Number.isInteger(iterations) || iterations < 1) {
    throw new Error('iterations must be a positive integer')
  }
  if (volatility < 0) throw new Error('volatility must be >= 0')
  if (monthlyContribution < 0) {
    throw new Error('monthlyContribution must be >= 0')
  }

  const dt = 1 / 12
  const drift = (meanReturn - 0.5 * volatility * volatility) * dt
  const shockScale = volatility * Math.sqrt(dt)
  const months = years * 12
  const normal = makeNormalGenerator(mulberry32(seed))

  // values[yearIndex][iteration] = balance at end of that year.
  const values: number[][] = Array.from({ length: years }, () =>
    new Array<number>(iterations),
  )
  for (let i = 0; i < iterations; i++) {
    let balance = initial
    for (let m = 1; m <= months; m++) {
      balance += monthlyContribution
      balance *= Math.exp(drift + shockScale * normal())
      if (m % 12 === 0) {
        values[m / 12 - 1][i] = balance
      }
    }
  }

  const percentile = (sorted: number[], p: number): number =>
    quantileSorted(sorted, p)
  const result: MonteCarloResult = {
    p10: [],
    p25: [],
    p50: [],
    p75: [],
    p90: [],
  }
  for (let y = 0; y < years; y++) {
    const sorted = [...values[y]].sort((a, b) => a - b)
    result.p10.push(percentile(sorted, 0.1))
    result.p25.push(percentile(sorted, 0.25))
    result.p50.push(percentile(sorted, 0.5))
    result.p75.push(percentile(sorted, 0.75))
    result.p90.push(percentile(sorted, 0.9))
  }
  return result
}

/**
 * Run Monte Carlo in a Web Worker (Vite `?worker`) so the UI never
 * freezes; falls back to the main thread when Workers are unavailable
 * (e.g. SSR, jsdom tests, older environments) or the worker errors.
 * The fallback result is identical to `monteCarlo(params)` — same seed,
 * same model — only slower for very large iteration counts.
 *
 * Kontrak error: fungsi ini hanya reject bila fallback main-thread
 * sendiri throw, yaitu parameter tidak valid (lihat validasi
 * `monteCarlo`). UI sudah meng-clamp parameternya, jadi jalur error
 * di SimulatorPage adalah pengaman terakhir, bukan jalur normal.
 */
export async function runMonteCarloInWorker(
  params: MonteCarloParams,
): Promise<MonteCarloResult> {
  try {
    if (typeof Worker === 'undefined') return monteCarlo(params)
    const { default: MonteCarloWorker } = await import(
      './monteCarlo.worker?worker'
    )
    const worker = new MonteCarloWorker()
    try {
      const result = await new Promise<MonteCarloResult>(
        (resolve, reject) => {
          worker.onmessage = (event: MessageEvent<MonteCarloResult>) => {
            resolve(event.data)
          }
          worker.onerror = (event) => {
            reject(new Error(`Monte Carlo worker error: ${event.message}`))
          }
          worker.postMessage(params)
        },
      )
      return result
    } finally {
      worker.terminate()
    }
  } catch {
    return monteCarlo(params)
  }
}
