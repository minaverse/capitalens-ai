/**
 * CAPITALENS AI — financial engine: NPV & IRR.
 *
 * Port of the validated Python oracle:
 *   custom-skills/capitalens-financial-math/reference/financial_math.py
 *   (npv / irr via numpy-financial semantics).
 *
 * NPV = sum(CF_t / (1+r)^t), t = 0..n.
 * IRR is the rate where NPV = 0, solved numerically (Newton with an
 * analytic derivative, bisection fallback). Returns null when no root
 * exists in (-1, 10] or no convergence — never a fabricated number
 * (FINANCIAL_METHODOLOGY §11).
 */

/** NPV = sum(CF_t / (1+r)^t). */
export function npv(rate: number, cashFlows: number[]): number {
  if (rate <= -1) throw new Error('rate must be > -1')
  let total = 0
  for (let t = 0; t < cashFlows.length; t++) {
    total += cashFlows[t] / (1 + rate) ** t
  }
  return total
}

/** Analytic derivative dNPV/dr = -sum(t * CF_t / (1+r)^(t+1)). */
function npvDerivative(rate: number, cashFlows: number[]): number {
  let total = 0
  for (let t = 0; t < cashFlows.length; t++) {
    total += (-t * cashFlows[t]) / (1 + rate) ** (t + 1)
  }
  return total
}

/**
 * IRR via Newton iteration from `guess`, with a bisection fallback on
 * [-0.9999, 10]. Returns null when the cash flows have a single sign
 * (no root can exist) or when neither method converges.
 */
export function irr(cashFlows: number[], guess = 0.1): number | null {
  if (cashFlows.length < 2) return null
  const hasPositive = cashFlows.some((cf) => cf > 0)
  const hasNegative = cashFlows.some((cf) => cf < 0)
  if (!hasPositive || !hasNegative) return null

  // Newton with analytic derivative. Converge on the step size so the
  // returned rate is accurate to ~1e-12, not just to a loose NPV check.
  const scale =
    cashFlows.reduce((s, cf) => s + Math.abs(cf), 0) || 1
  const tol = 1e-12 * scale
  let r = guess
  for (let i = 0; i < 100; i++) {
    if (r <= -0.9999 || r > 100 || !Number.isFinite(r)) break
    const value = npv(r, cashFlows)
    if (Math.abs(value) < tol) return r
    const deriv = npvDerivative(r, cashFlows)
    if (deriv === 0 || !Number.isFinite(deriv)) break
    const next = r - value / deriv
    if (!Number.isFinite(next)) break
    if (Math.abs(next - r) < 1e-13) {
      r = next
      if (Math.abs(npv(r, cashFlows)) < tol) return r
      break
    }
    r = next
  }
  if (Number.isFinite(r) && Math.abs(npv(r, cashFlows)) < tol) return r

  // Bisection fallback on [-0.9999, 10].
  let lo = -0.9999
  let hi = 10
  let fLo = npv(lo, cashFlows)
  const fHi = npv(hi, cashFlows)
  if (fLo === 0) return lo
  if (fHi === 0) return hi
  if (Math.sign(fLo) === Math.sign(fHi)) return null
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    const fMid = npv(mid, cashFlows)
    if (Math.abs(fMid) < tol || hi - lo < 1e-12) {
      return mid
    }
    if (Math.sign(fMid) === Math.sign(fLo)) {
      lo = mid
      fLo = fMid
    } else {
      hi = mid
    }
  }
  return null
}
