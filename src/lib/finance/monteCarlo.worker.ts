/**
 * CAPITALENS AI — Monte Carlo Web Worker (Vite `?worker` module).
 *
 * Receives MonteCarloParams via postMessage, runs the deterministic
 * GBM simulation on this thread, and posts the MonteCarloResult back.
 * No network, no state — same seed + same inputs = same output.
 */
import { monteCarlo } from './monteCarlo'
import type { MonteCarloParams, MonteCarloResult } from './monteCarlo'

self.onmessage = (event: MessageEvent<MonteCarloParams>) => {
  const result: MonteCarloResult = monteCarlo(event.data)
  self.postMessage(result)
}
