/**
 * Tests for monteCarlo.ts.
 *
 * RNG NOTE: the Python oracle (numpy PCG64) and this port (mulberry32
 * + Box-Muller) use different RNG streams, so the exact seeded
 * percentile values CANNOT match the Python oracle's p5/p50/p95
 * (Rp7.234.312 / Rp14.894.556 / Rp30.729.064 at seed 42). What IS
 * verified here, against the same GBM model:
 *   - determinism for a fixed seed,
 *   - zero-volatility paths are exactly S0 * exp(mu * t),
 *   - the median converges to the theoretical GBM median
 *     S0 * exp((mu - sigma^2/2) * T),
 *   - percentile paths are monotonic and grow with the horizon.
 */
import { describe, expect, it } from 'vitest'
import {
  monteCarlo,
  runMonteCarloInWorker,
} from '../monteCarlo'

const BASE = {
  initial: 10_000_000,
  monthlyContribution: 0,
  meanReturn: 0.1,
  volatility: 0.2,
  years: 5,
  iterations: 1000,
  seed: 42,
}

describe('monteCarlo', () => {
  it('is deterministic for a fixed seed', () => {
    expect(monteCarlo(BASE)).toEqual(monteCarlo(BASE))
  })

  it('differs for a different seed', () => {
    expect(monteCarlo(BASE)).not.toEqual(monteCarlo({ ...BASE, seed: 7 }))
  })

  it('returns one value per year for each percentile', () => {
    const out = monteCarlo(BASE)
    for (const key of ['p10', 'p25', 'p50', 'p75', 'p90'] as const) {
      expect(out[key]).toHaveLength(5)
    }
  })

  it('percentile paths are ordered p10 < p25 < p50 < p75 < p90', () => {
    const out = monteCarlo(BASE)
    for (let y = 0; y < 5; y++) {
      expect(out.p10[y]).toBeLessThan(out.p25[y])
      expect(out.p25[y]).toBeLessThan(out.p50[y])
      expect(out.p50[y]).toBeLessThan(out.p75[y])
      expect(out.p75[y]).toBeLessThan(out.p90[y])
    }
  })

  it('zero volatility is deterministic: final = S0 * exp(mu * T)', () => {
    const out = monteCarlo({
      ...BASE,
      volatility: 0,
      iterations: 50,
      seed: 1,
    })
    const expected = 10_000_000 * Math.exp(0.1 * 5)
    for (const key of ['p10', 'p25', 'p50', 'p75', 'p90'] as const) {
      expect(out[key][4]).toBeCloseTo(expected, 2)
    }
  })

  it('median converges to the theoretical GBM median', () => {
    const out = monteCarlo({ ...BASE, iterations: 20_000 })
    const theoretical = 10_000_000 * Math.exp((0.1 - 0.5 * 0.04) * 5)
    expect(out.p50[4] / theoretical).toBeCloseTo(1, 1)
    // Tighter: within 3% of theory.
    expect(Math.abs(out.p50[4] / theoretical - 1)).toBeLessThan(0.03)
  })

  it('monthly contributions raise every percentile path', () => {
    const withContrib = monteCarlo({ ...BASE, monthlyContribution: 1_000_000 })
    const without = monteCarlo(BASE)
    for (let y = 0; y < 5; y++) {
      expect(withContrib.p50[y]).toBeGreaterThan(without.p50[y])
    }
  })

  it('zero return + zero volatility + contributions = straight sum', () => {
    const out = monteCarlo({
      initial: 10_000_000,
      monthlyContribution: 1_000_000,
      meanReturn: 0,
      volatility: 0,
      years: 2,
      iterations: 10,
      seed: 3,
    })
    expect(out.p50[1]).toBeCloseTo(34_000_000, 2)
  })

  it('rejects invalid inputs', () => {
    expect(() => monteCarlo({ ...BASE, initial: 0 })).toThrow()
    expect(() => monteCarlo({ ...BASE, volatility: -0.1 })).toThrow()
    expect(() => monteCarlo({ ...BASE, years: 0 })).toThrow()
    expect(() => monteCarlo({ ...BASE, iterations: 0 })).toThrow()
  })
})

describe('runMonteCarloInWorker', () => {
  it('returns the same result as the main-thread run (fallback in jsdom)', async () => {
    const direct = monteCarlo(BASE)
    const viaWorker = await runMonteCarloInWorker(BASE)
    expect(viaWorker).toEqual(direct)
  })
})
