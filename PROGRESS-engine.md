# PROGRESS — Financial Engine (Phase 2, Zero-Cost First MVP)

> Owner: engine agent. Date: 2026-12-08. Scaffold untouched except
> `src/lib/finance/` (no config changes; `~/workspace/capitalens/` docs
> untouched; `PROGRESS.md` untouched — coordinator owns it).

## Implemented

All in `~/workspace/capitalens-app/src/lib/finance/`, deterministic
TypeScript + Decimal.js, no network, no LLM in any calculation.
Public API in `index.ts` (exact names/signatures from the brief).

| File | Functions |
|---|---|
| `compound.ts` | `futureValueLumpSum`, `futureValueSeries` (annuity due), `goalRequiredMonthly`, `dec` helper |
| `inflation.ts` | `realRate` (Fisher), `inflationAdjusted` |
| `npvIrr.ts` | `npv`, `irr` (Newton + bisection fallback, `null` on no root) |
| `mortgage.ts` | `mortgagePayment`, `amortizationSchedule` (+ `AmortizationRow`) |
| `depositBond.ts` | `depositMaturity`, `bondPrice` (+ `DEPOSIT_TAX_FREE_BALANCE` / `DEPOSIT_TAX_RATE`) |
| `projection.ts` | `projectGrowth` (+ `ProjectionParams`, `YearlyPoint`) |
| `property.ts` | `propertyProjection` (+ `PropertyProjectionParams`, `PropertyYear`) |
| `fire.ts` | `fireNumber`, `yearsToFire`, `passiveIncomeEstimate` |
| `backtest.ts` | `backtest` (+ `BacktestResult`) |
| `monteCarlo.ts` | `monteCarlo`, `runMonteCarloInWorker`, `mulberry32`, `makeNormalGenerator` (+ param/result types) |
| `monteCarlo.worker.ts` | Vite `?worker` module (postMessage in → result out) |
| `format.ts` | `formatIDR`, `formatPct` |
| `index.ts` | Re-exports everything above |

## Semantics decisions (documented in code — UI agent, please read)

- **Monthly contributions = annuity due** (invested at the start of the
  month, then that month's return applies) — the CAPITALENS standard,
  matching oracle `project_portfolio` / `simulate_dca`.
- **`projectGrowth` monthly order:** contribution → growth gain →
  dividend (on post-contribution balance) → tax on `max(0, gain +
  dividend)` → fee on post-growth balance. `feesPaid` / `taxPaid` /
  `dividends` / `invested` are **cumulative** to year-end; `nominal` is
  point-in-time; `real = nominal / (1+inflation)^year`. One point per
  year (year 1..N, no year-0 row).
- **`depositMaturity` returns the NET maturity value**: simple interest
  minus PPh final 20%, waived when principal ≤ Rp7.500.000 (PP 131/2000,
  per oracle `tax_and_fees.deposit_interest_tax`).
- **`backtest` assumes MONTHLY returns**; CAGR and volatility are
  annualised with 12 periods/year; volatility is sample std × √12.
- **`monteCarlo`**: GBM, monthly steps, `meanReturn`/`volatility` are
  ANNUAL; contributions added at month start. Returns one percentile
  value per year (index 0 = end of year 1). Percentiles p10/p25/p50/
  p75/p90 (the Python oracle reports p5/p25/p50/p75/p95 — see mismatch
  note below).
- **`runMonteCarloInWorker`**: dynamic `?worker` import, falls back to
  the main-thread `monteCarlo` (identical result, same seed) when
  Workers are unavailable or the worker errors.
- **`formatIDR`** strips the space Intl inserts (`Rp 16.105.100` →
  `Rp16.105.100`) to match the oracle's `fmt_idr`.

## Test results

- `npx vitest run src/lib/finance`: **100/100 pass** (12 files).
- `npx vitest run` (whole app): **131/131 pass** (16 files).
- `npm run build` (`tsc -b && vite build`): **passes**; `dist/` built
  in 1.71s.
- Worker verified separately: a temporary entry importing
  `runMonteCarloInWorker` built with the Vite API emits a real worker
  chunk (`monteCarlo.worker-*.js` with the `onmessage` handler + a
  `new Worker` loader chunk). Temp files removed afterwards.
- Python oracle suites re-run in `~/workspace/capitalens/venv` — all
  OK: financial-math, investment-engine, monte-carlo,
  property-calculator, tax-and-fees, indonesia-finance.

### Verified oracle vectors (exact matches)

- FV Rp10jt @10% 5y annual = **Rp16.105.100**; monthly comp. = **Rp16.453.089,35**
- Zero return: FV == principal; zero-return series == contributions
- Real return 10%/4% = **5,7692%**; inflation-adjusted FV = **Rp13.237.218,25**
- PMT Rp100jt 1%/bln 12 bln = **Rp8.884.878,87**; KPR Rp800jt 9% 20y = **Rp7.197.807,65/bln**
- Amortisation: row 1 interest Rp1.000.000 / payment Rp8.884.879 /
  principal Rp7.884.879; ends at 0; total interest Rp6.618.545
- NPV [-100jt, 30jt, 40jt, 50jt] @10% = **-Rp2.103.681,44**; IRR = **8,8963%**; `npv(irr) ≈ 0`
- Projection Rp1jt/bln @10% 10y = **Rp206.552.020,39**; Rp5jt + Rp1jt/bln @10% 5y = **Rp86.308.925,78**
- Goal: target Rp100jt 5y 10% initial Rp10jt → **Rp1.069.984,16/bln** (init 0 → Rp1.280.698,65)
- Deposit Rp10jt @6% 12 bln net = **Rp10.480.000**; Rp5jt (tax-free) = **Rp5.300.000**
- Bond Rp1jt 8% 5y y10% annual = **Rp924.184,26**; semiannual **Rp922.782,65**; at par when y == coupon
- FIRE: Rp60jt/yr @4% → **Rp1,5 M**; years-to-FIRE Rp50jt + Rp2jt/bln @10% → **18 thn**
- Backtest +2%/mo × 12: total return = CAGR = **26,8242%**, maxDD 0, vol 0; [0,1, −0,2, 0,1] → maxDD **20%**, vol **0,6**

## Mismatches vs the Python oracle

1. **Monte Carlo seeded percentiles — EXPECTED, by design (not a bug).**
   The Python oracle uses numpy PCG64 (`default_rng`); this port uses
   mulberry32 + Box-Muller. Same GBM model, different RNG stream, so
   exact seeded values differ. Same inputs (S0 Rp10jt, μ 10%, σ 20%,
   5y, 10.000 paths, seed 42), year-5 percentiles:
   | pct | TS (mulberry32) | Python (PCG64) | diff |
   |---|---|---|---|
   | p10 | Rp8.459.518,63 | Rp8.401.746,11 | +0,69% |
   | p25 | Rp11.071.710,98 | Rp10.960.562,36 | +1,01% |
   | p50 | Rp14.947.248,84 | Rp14.894.556,43 | +0,35% |
   | p75 | Rp20.124.951,73 | Rp19.993.747,75 | +0,66% |
   | p90 | Rp26.561.462,02 | Rp26.286.533,31 | +1,05% |
   Both sit within ~0,2% of the theoretical GBM median
   (Rp14.918.246,98). Zero-volatility paths are exact in both
   (S0·exp(μ·T)). Percentile sets also differ by API design: TS
   returns p10/p25/p50/p75/p90, the Python oracle p5/p25/p50/p75/p95.
   If the UI ever needs byte-identical seeded values to the oracle, a
   PCG64 port would be required — flagged here, not implemented.
2. **No other mismatches.** Every other function reproduces the oracle
   vectors above to the stated precision (2 decimals on Rp amounts,
   10 decimals on IRR).

## Notes / open items for the coordinator

- During development, 6 test failures were found and fixed — all were
  wrong expectations in my own tests (IRR tolerance too loose;
  monthly vs annual compounding in two hand-written expectations;
  a false dividend invariant), never an engine error vs the oracle.
  The IRR solver tolerance was tightened (Newton converges on step
  size < 1e-13, NPV tolerance 1e-12 × Σ|CF|).
- `yearsToFire` returns fractional years (months/12); `projectGrowth`
  requires integer years; `monteCarlo` requires integer years and
  iterations.
- Not implemented (out of scope for this brief): XIRR, portfolio
  optimisation, bootstrap Monte Carlo, risk-profiling questionnaire —
  those live in the Python skill references and can be ported later
  if the UI needs them.
