import { jsPDF } from 'jspdf'
import Papa from 'papaparse'
import { useEffect, useMemo, useState } from 'react'
import { Calculator, Download, FileText, Play, Save, Table2 } from 'lucide-react'
import {
  bondPrice,
  depositMaturity,
  fireNumber,
  formatIDR,
  formatPct,
  goalRequiredMonthly,
  mortgagePayment,
  amortizationSchedule,
  passiveIncomeEstimate,
  projectGrowth,
  propertyProjection,
  runMonteCarloInWorker,
  yearsToFire,
  type MonteCarloResult,
  type YearlyPoint,
} from '../lib/finance'
import { getAsset, getAssets, type AssetAssumption } from '../lib/data/assumptions'
import { getPreference, saveSimulation } from '../lib/storage/db'
import { ProjectionChart } from '../components/ProjectionChart'
import {
  DisclaimerBanner,
  Field,
  NumberField,
  PageHeader,
  PageMotion,
  StatCard,
} from '../components/finance-ui'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'

type ScenarioKey = 'pessimistic' | 'base' | 'optimistic' | 'custom'

const SCENARIO_LABEL: Record<ScenarioKey, string> = {
  pessimistic: 'Pesimistis',
  base: 'Basis',
  optimistic: 'Optimistis',
  custom: 'Kustom',
}

const PREFILL_KEY = 'capitalens:prefill'

interface Prefill {
  assetId?: string
  principal?: number
  monthlyContribution?: number
  years?: number
  inflationRate?: number
  annualFeeRate?: number
  taxRate?: number
  customRatePct?: number
}

function readPrefill(): Prefill | null {
  try {
    const raw = sessionStorage.getItem(PREFILL_KEY)
    if (!raw) return null
    sessionStorage.removeItem(PREFILL_KEY)
    return JSON.parse(raw) as Prefill
  } catch {
    return null
  }
}

export function SimulatorPage() {
  const assets = useMemo(() => getAssets(), [])
  const prefill = useMemo(() => readPrefill(), [])
  const [assetId, setAssetId] = useState(prefill?.assetId ?? 'sbn-ori')
  const asset: AssetAssumption = getAsset(assetId) ?? assets[0]
  const [scenario, setScenario] = useState<ScenarioKey>('base')
  const [customRatePct, setCustomRatePct] = useState(prefill?.customRatePct ?? 8)
  const [principal, setPrincipal] = useState(prefill?.principal ?? 10_000_000)
  const [monthly, setMonthly] = useState(prefill?.monthlyContribution ?? 1_000_000)
  const [years, setYears] = useState(prefill?.years ?? 10)
  const [inflationPct, setInflationPct] = useState(prefill?.inflationRate ?? 3)
  const [feePct, setFeePct] = useState(
    prefill?.annualFeeRate ?? asset.fees.managementFee,
  )
  const [taxPct, setTaxPct] = useState(prefill?.taxRate ?? asset.tax.rate ?? 0)
  const [simName, setSimName] = useState('')
  const [saveMsg, setSaveMsg] = useState<string | null>(null)

  // Preferensi default (inflasi & skenario) bila pernah disimpan di Pengaturan.
  useEffect(() => {
    let cancelled = false
    void getPreference<number>('defaultInflation').then((v) => {
      if (!cancelled && typeof v === 'number' && !prefill) setInflationPct(v)
    })
    void getPreference<string>('defaultScenario').then((v) => {
      if (!cancelled && (v === 'pessimistic' || v === 'base' || v === 'optimistic') && !prefill) {
        setScenario(v)
      }
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function applyAsset(id: string) {
    const a = getAsset(id)
    if (!a) return
    setAssetId(id)
    setFeePct(a.fees.managementFee)
    setTaxPct(a.tax.rate ?? 0)
    setInflationPct(a.inflationDefault)
  }

  const rate =
    scenario === 'custom' ? customRatePct / 100 : asset.scenarios[scenario].annualReturn / 100
  const volatility =
    scenario === 'custom'
      ? asset.scenarios.base.volatility / 100
      : asset.scenarios[scenario].volatility / 100

  const safeYears = Math.min(50, Math.max(1, Math.floor(years) || 10))
  const points: YearlyPoint[] = useMemo(() => {
    try {
      return projectGrowth({
        principal: Math.max(0, principal),
        monthlyContribution: Math.max(0, monthly),
        annualRate: rate,
        years: safeYears,
        inflationRate: inflationPct / 100,
        annualFeeRate: feePct / 100,
        taxRate: taxPct / 100,
      })
    } catch {
      return []
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [principal, monthly, rate, safeYears, inflationPct, feePct, taxPct])

  const last = points[points.length - 1]
  const netGain = last ? last.nominal - last.invested : 0

  // ---- Monte Carlo ----
  const [mcIterations, setMcIterations] = useState(1000)
  const [mcResult, setMcResult] = useState<MonteCarloResult | null>(null)
  const [mcRunning, setMcRunning] = useState(false)
  const [mcError, setMcError] = useState<string | null>(null)

  async function runMonteCarlo() {
    setMcRunning(true)
    setMcError(null)
    try {
      const res = await runMonteCarloInWorker({
        initial: Math.max(1, principal),
        monthlyContribution: Math.max(0, monthly),
        meanReturn: rate,
        volatility,
        years: safeYears,
        iterations: mcIterations,
        seed: 42,
      })
      setMcResult(res)
    } catch (e) {
      setMcError(e instanceof Error ? e.message : 'Monte Carlo gagal dijalankan.')
    } finally {
      setMcRunning(false)
    }
  }

  async function handleSave() {
    if (!last) return
    const name =
      simName.trim() || `${asset.name} — ${safeYears} tahun (${SCENARIO_LABEL[scenario]})`
    try {
      await saveSimulation({
        name,
        assetId: asset.id,
        params: {
          principal,
          monthlyContribution: monthly,
          annualRate: rate,
          years: safeYears,
          inflationRate: inflationPct / 100,
          annualFeeRate: feePct / 100,
          taxRate: taxPct / 100,
          scenario,
        },
        result: {
          finalNominal: last.nominal,
          finalReal: last.real,
          invested: last.invested,
          netGain,
          feesPaid: last.feesPaid,
          taxPaid: last.taxPaid,
          dividends: last.dividends,
        },
      })
      setSaveMsg(`Simulasi "${name}" tersimpan di perangkatmu.`)
    } catch (e) {
      setSaveMsg(`Gagal menyimpan: ${e instanceof Error ? e.message : 'kesalahan tak dikenal'}`)
    }
  }

  function exportCsv() {
    const csv = Papa.unparse(
      points.map((p) => ({
        tahun: p.year,
        total_disetor: Math.round(p.invested),
        nominal: Math.round(p.nominal),
        riil: Math.round(p.real),
        biaya_kumulatif: Math.round(p.feesPaid),
        pajak_kumulatif: Math.round(p.taxPaid),
        dividen_kumulatif: Math.round(p.dividends),
      })),
    )
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `capitalens-simulasi-${asset.id}-${safeYears}thn.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function exportPdf() {
    if (!last) return
    const doc = new jsPDF()
    let y = 16
    doc.setFontSize(16)
    doc.text('CAPITALENS AI — Ringkasan Simulasi Investasi', 14, y)
    y += 10
    doc.setFontSize(11)
    const lines = [
      `Aset: ${asset.name} (${asset.category})`,
      `Skenario: ${SCENARIO_LABEL[scenario]} — imbal hasil asumsi ${formatPct(rate)} per tahun`,
      `Modal awal: ${formatIDR(principal)} | Setoran bulanan: ${formatIDR(monthly)} | Tenor: ${safeYears} tahun`,
      `Inflasi: ${inflationPct}% | Biaya: ${feePct}% | Pajak: ${taxPct}%`,
      '',
      `Total disetor: ${formatIDR(last.invested)}`,
      `Nilai akhir nominal: ${formatIDR(last.nominal)}`,
      `Nilai akhir riil (daya beli hari ini): ${formatIDR(last.real)}`,
      `Keuntungan bersih: ${formatIDR(netGain)}`,
      `Biaya kumulatif: ${formatIDR(last.feesPaid)} | Pajak kumulatif: ${formatIDR(last.taxPaid)}`,
      '',
      'Label: Simulasi (asumsi) — ilustrasi, bukan jaminan hasil dan bukan saran investasi.',
    ]
    for (const line of lines) {
      doc.text(line, 14, y)
      y += 7
    }
    y += 4
    doc.setFontSize(12)
    doc.text('Perkembangan tahunan', 14, y)
    y += 7
    doc.setFontSize(10)
    doc.text('Thn | Disetor | Nominal | Riil', 14, y)
    y += 6
    for (const p of points) {
      if (y > 280) {
        doc.addPage()
        y = 16
      }
      doc.text(
        `${p.year} | ${formatIDR(p.invested)} | ${formatIDR(p.nominal)} | ${formatIDR(p.real)}`,
        14,
        y,
      )
      y += 6
    }
    doc.save(`capitalens-simulasi-${asset.id}-${safeYears}thn.pdf`)
  }

  const xLabels = points.map((p) => `Tahun ${p.year}`)

  return (
    <PageMotion>
      <PageHeader
        title="Simulator Investasi"
        description="Simulasikan pertumbuhan dana: setoran awal, setoran berkala, horizon, dan asumsi imbal hasil — dengan perhitungan Decimal.js yang presisi."
      />
      <DisclaimerBanner />

      <Tabs defaultValue="investasi">
        <TabsList className="flex h-auto flex-wrap">
          <TabsTrigger value="investasi">Investasi</TabsTrigger>
          <TabsTrigger value="properti">Properti</TabsTrigger>
          <TabsTrigger value="fire">FIRE &amp; Pasif</TabsTrigger>
          <TabsTrigger value="deposito">Deposito &amp; Obligasi</TabsTrigger>
        </TabsList>

        <TabsContent value="investasi" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" aria-hidden /> Parameter simulasi
              </CardTitle>
              <CardDescription>
                Pilih aset &amp; skenario dari basis data asumsi lokal. Kontribusi bulanan
                diinvestasikan di awal bulan (annuity due).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="asset" label="Aset (basis data asumsi)">
                  <select
                    id="asset"
                    value={assetId}
                    onChange={(e) => applyAsset(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                  >
                    {assets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} — {a.category} (risiko {a.riskLevel}/5)
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">{asset.description}</p>
                </Field>
                <Field id="scenario" label="Skenario imbal hasil">
                  <select
                    id="scenario"
                    value={scenario}
                    onChange={(e) => setScenario(e.target.value as ScenarioKey)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
                  >
                    {(Object.keys(SCENARIO_LABEL) as ScenarioKey[]).map((k) => (
                      <option key={k} value={k}>
                        {SCENARIO_LABEL[k]} (
                        {k === 'custom'
                          ? `${customRatePct}%/thn`
                          : `${asset.scenarios[k].annualReturn}%/thn`}
                        )
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground">
                    Volatilitas asumsi: {formatPct(volatility)} per tahun (dipakai Monte Carlo).
                  </p>
                </Field>
              </div>
              {scenario === 'custom' ? (
                <NumberField
                  id="customRate"
                  label="Imbal hasil kustom (% per tahun)"
                  value={customRatePct}
                  onChange={setCustomRatePct}
                  hint="Asumsimu sendiri — beri label jelas saat membagikan hasil."
                />
              ) : null}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <NumberField
                  id="principal"
                  label="Modal awal (Rp)"
                  value={principal}
                  onChange={setPrincipal}
                  min={0}
                  prefix="Rp"
                />
                <NumberField
                  id="monthly"
                  label="Setoran bulanan (Rp)"
                  value={monthly}
                  onChange={setMonthly}
                  min={0}
                  prefix="Rp"
                  hint="Diinvestasikan di awal setiap bulan."
                />
                <NumberField
                  id="years"
                  label="Tenor (tahun)"
                  value={years}
                  onChange={setYears}
                  min={1}
                  max={50}
                  hint="1–50 tahun."
                />
                <NumberField
                  id="inflation"
                  label="Inflasi (% per tahun)"
                  value={inflationPct}
                  onChange={setInflationPct}
                  min={0}
                  max={30}
                  step={0.1}
                />
                <NumberField
                  id="fee"
                  label="Biaya pengelolaan (% per tahun)"
                  value={feePct}
                  onChange={setFeePct}
                  min={0}
                  max={10}
                  step={0.1}
                  hint={`Default aset: ${asset.fees.managementFee}%. ${asset.fees.note}`}
                />
                <NumberField
                  id="tax"
                  label="Pajak atas keuntungan (% )"
                  value={taxPct}
                  onChange={setTaxPct}
                  min={0}
                  max={50}
                  step={0.1}
                  hint={asset.tax.note}
                />
              </div>
            </CardContent>
          </Card>

          {last ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard label="Total disetor" value={formatIDR(last.invested)} />
                <StatCard
                  label="Nilai akhir nominal"
                  value={formatIDR(last.nominal)}
                  hint={`Setelah ${safeYears} tahun`}
                  accent
                />
                <StatCard
                  label="Nilai akhir riil (daya beli hari ini)"
                  value={formatIDR(last.real)}
                  hint={`Inflasi ${inflationPct}%/thn`}
                />
                <StatCard
                  label="Keuntungan bersih"
                  value={formatIDR(netGain)}
                  hint={netGain >= 0 ? 'Di atas total setoran' : 'Di bawah total setoran'}
                />
                <StatCard
                  label="Biaya kumulatif"
                  value={formatIDR(last.feesPaid)}
                  hint={`Biaya ${feePct}%/thn`}
                />
                <StatCard
                  label="Pajak kumulatif"
                  value={formatIDR(last.taxPaid)}
                  hint={`Pajak ${taxPct}% atas keuntungan`}
                />
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Proyeksi pertumbuhan</CardTitle>
                  <CardDescription>
                    Nominal vs riil vs total disetor — {asset.name}, skenario{' '}
                    {SCENARIO_LABEL[scenario]} ({formatPct(rate)}/thn).
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ProjectionChart
                    xLabels={xLabels}
                    series={[
                      { name: 'Nominal', data: points.map((p) => p.nominal), area: true },
                      { name: 'Riil (daya beli)', data: points.map((p) => p.real) },
                      {
                        name: 'Total disetor',
                        data: points.map((p) => p.invested),
                        dashed: true,
                      },
                    ]}
                    yAxisLabel="Rupiah"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Table2 className="h-5 w-5" aria-hidden /> Perkembangan tahunan
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th className="py-2 pr-2">Tahun</th>
                          <th className="py-2 pr-2 text-right">Disetor</th>
                          <th className="py-2 pr-2 text-right">Nominal</th>
                          <th className="py-2 pr-2 text-right">Riil</th>
                          <th className="py-2 text-right">Biaya kum.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {points.map((p) => (
                          <tr key={p.year} className="border-b last:border-0">
                            <td className="py-2 pr-2">{p.year}</td>
                            <td className="py-2 pr-2 text-right">{formatIDR(p.invested)}</td>
                            <td className="py-2 pr-2 text-right font-medium">
                              {formatIDR(p.nominal)}
                            </td>
                            <td className="py-2 pr-2 text-right">{formatIDR(p.real)}</td>
                            <td className="py-2 text-right">{formatIDR(p.feesPaid)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Simpan &amp; ekspor</CardTitle>
                  <CardDescription>
                    Simpan simulasi ini di perangkatmu, atau unduh sebagai PDF/CSV.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      value={simName}
                      onChange={(e) => setSimName(e.target.value)}
                      placeholder={`${asset.name} — ${safeYears} tahun (${SCENARIO_LABEL[scenario]})`}
                      aria-label="Nama simulasi"
                    />
                    <Button onClick={() => void handleSave()}>
                      <Save className="h-4 w-4" aria-hidden /> Simpan simulasi
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={exportPdf}>
                      <FileText className="h-4 w-4" aria-hidden /> Ekspor PDF
                    </Button>
                    <Button variant="outline" size="sm" onClick={exportCsv}>
                      <Download className="h-4 w-4" aria-hidden /> Ekspor CSV
                    </Button>
                  </div>
                  {saveMsg ? (
                    <p className="text-sm" role="status">
                      {saveMsg}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Periksa parameter — tenor harus 1–50 tahun dan angka tidak boleh negatif.
            </p>
          )}

          <MonteCarloSection
            principal={principal}
            monthly={monthly}
            rate={rate}
            volatility={volatility}
            years={safeYears}
            iterations={mcIterations}
            setIterations={setMcIterations}
            result={mcResult}
            running={mcRunning}
            error={mcError}
            onRun={() => void runMonteCarlo()}
          />
        </TabsContent>

        <TabsContent value="properti">
          <PropertyTab />
        </TabsContent>
        <TabsContent value="fire">
          <FireTab />
        </TabsContent>
        <TabsContent value="deposito">
          <DepositBondTab />
        </TabsContent>
      </Tabs>
    </PageMotion>
  )
}

/* ---------------- Monte Carlo ---------------- */

function MonteCarloSection(props: {
  principal: number
  monthly: number
  rate: number
  volatility: number
  years: number
  iterations: number
  setIterations: (n: number) => void
  result: MonteCarloResult | null
  running: boolean
  error: string | null
  onRun: () => void
}) {
  const { principal, monthly, rate, volatility, years, iterations, setIterations, result, running, error, onRun } = props
  return (
    <Card>
      <CardHeader>
        <CardTitle>Simulasi Monte Carlo</CardTitle>
        <CardDescription>
          Uji ketahanan rencanamu terhadap ribuan skenario pasar acak (model GBM, seed tetap
          42 — hasil dapat direproduksi). Dijalankan di Web Worker agar UI tidak membeku;
          otomatis memakai thread utama bila Worker tidak tersedia. Label: Proyeksi
          probabilistik.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field id="mcIterations" label="Jumlah iterasi">
            <select
              id="mcIterations"
              value={iterations}
              onChange={(e) => setIterations(Number(e.target.value))}
              className="flex h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
            >
              {[500, 1000, 2000, 5000].map((n) => (
                <option key={n} value={n}>
                  {n.toLocaleString('id-ID')}
                </option>
              ))}
            </select>
          </Field>
          <Button onClick={onRun} disabled={running || principal <= 0}>
            <Play className="h-4 w-4" aria-hidden />
            {running ? 'Menjalankan…' : 'Jalankan Monte Carlo'}
          </Button>
          {principal <= 0 ? (
            <p className="text-xs text-muted-foreground">
              Isi modal awal lebih dari Rp0 untuk menjalankan Monte Carlo.
            </p>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          Parameter: modal awal {formatIDR(principal)}, setoran {formatIDR(monthly)}/bulan,
          return rata-rata {formatPct(rate)}, volatilitas {formatPct(volatility)}, tenor{' '}
          {years} tahun.
        </p>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {result ? (
          <>
            <ProjectionChart
              title="Kipas persentil Monte Carlo (p10–p90)"
              testId="monte-carlo-chart"
              xLabels={result.p50.map((_, i) => `Tahun ${i + 1}`)}
              series={[{ name: 'Median (p50)', data: result.p50 }]}
              band={{ name: 'p10–p90', lower: result.p10, upper: result.p90 }}
              yAxisLabel="Rupiah"
            />
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label="Hasil akhir p10 (pesimistis)"
                value={formatIDR(result.p10[result.p10.length - 1])}
                hint="10% skenario berakhir di bawah angka ini"
              />
              <StatCard
                label="Hasil akhir p50 (median)"
                value={formatIDR(result.p50[result.p50.length - 1])}
                hint="Separuh skenario di atas, separuh di bawah"
                accent
              />
              <StatCard
                label="Hasil akhir p90 (optimistis)"
                value={formatIDR(result.p90[result.p90.length - 1])}
                hint="10% skenario berakhir di atas angka ini"
              />
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  )
}

/* ---------------- Tab Properti ---------------- */

function PropertyTab() {
  const [price, setPrice] = useState(800_000_000)
  const [appreciation, setAppreciation] = useState(5)
  const [years, setYears] = useState(10)
  const [rentalYield, setRentalYield] = useState(4)
  const [annualCosts, setAnnualCosts] = useState(10_000_000)
  const [kprPrincipal, setKprPrincipal] = useState(500_000_000)
  const [kprRate, setKprRate] = useState(7)
  const [kprMonths, setKprMonths] = useState(240)

  const rows = useMemo(() => {
    try {
      return propertyProjection({
        price,
        appreciationRate: appreciation / 100,
        years: Math.min(50, Math.max(1, Math.floor(years) || 10)),
        rentalYield: rentalYield / 100,
        annualCosts,
      })
    } catch {
      return []
    }
  }, [price, appreciation, years, rentalYield, annualCosts])

  const lastRow = rows[rows.length - 1]
  const payment = useMemo(() => {
    try {
      return mortgagePayment(kprPrincipal, kprRate / 100, kprMonths)
    } catch {
      return 0
    }
  }, [kprPrincipal, kprRate, kprMonths])
  const schedule = useMemo(() => {
    try {
      return amortizationSchedule(kprPrincipal, kprRate / 100, Math.min(kprMonths, 360)).slice(0, 12)
    } catch {
      return []
    }
  }, [kprPrincipal, kprRate, kprMonths])

  return (
    <div className="space-y-6">
      <DisclaimerBanner />
      <Card>
        <CardHeader>
          <CardTitle>Proyeksi properti</CardTitle>
          <CardDescription>
            Apresiasi harga dan sewa adalah asumsi pengguna — tidak ada feed harga properti
            live. Arus kas bersih = sewa tahunan − biaya tahunan.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <NumberField id="propPrice" label="Harga properti (Rp)" value={price} onChange={setPrice} min={0} prefix="Rp" />
            <NumberField id="propApp" label="Apresiasi (% per tahun)" value={appreciation} onChange={setAppreciation} step={0.5} />
            <NumberField id="propYears" label="Tenor (tahun)" value={years} onChange={setYears} min={1} max={50} />
            <NumberField id="propYield" label="Rental yield (% per tahun)" value={rentalYield} onChange={setRentalYield} step={0.5} />
            <NumberField id="propCosts" label="Biaya tahunan (Rp)" value={annualCosts} onChange={setAnnualCosts} min={0} prefix="Rp" hint="Pajak, perawatan, asuransi, dll." />
          </div>
          {lastRow ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label={`Nilai properti tahun ${years}`} value={formatIDR(lastRow.value)} accent />
              <StatCard label="Sewa tahun terakhir" value={formatIDR(lastRow.rentalIncome)} />
              <StatCard label="Arus kas bersih / tahun" value={formatIDR(lastRow.netCashFlow)} hint={lastRow.netCashFlow >= 0 ? 'Positif' : 'Negatif — biaya melebihi sewa'} />
            </div>
          ) : null}
          {rows.length > 0 ? (
            <ProjectionChart
              xLabels={rows.map((r) => `Tahun ${r.year}`)}
              series={[
                { name: 'Nilai properti', data: rows.map((r) => r.value), area: true },
                { name: 'Sewa tahunan', data: rows.map((r) => r.rentalIncome) },
              ]}
              yAxisLabel="Rupiah"
            />
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>KPR — cicilan anuitas</CardTitle>
          <CardDescription>
            Metode anuitas (standar bank Indonesia). Tabel menampilkan 12 bulan pertama;
            cicilan terakhir menyesuaikan agar saldo akhir tepat Rp0.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <NumberField id="kprPrincipal" label="Pokok KPR (Rp)" value={kprPrincipal} onChange={setKprPrincipal} min={0} prefix="Rp" />
            <NumberField id="kprRate" label="Bunga (% per tahun)" value={kprRate} onChange={setKprRate} step={0.1} />
            <NumberField id="kprMonths" label="Tenor (bulan)" value={kprMonths} onChange={setKprMonths} min={1} max={360} />
          </div>
          <StatCard label="Cicilan bulanan" value={formatIDR(payment)} hint={`Total bayar ± ${formatIDR(payment * kprMonths)}`} accent />
          {schedule.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2 pr-2">Bulan</th>
                    <th className="py-2 pr-2 text-right">Cicilan</th>
                    <th className="py-2 pr-2 text-right">Bunga</th>
                    <th className="py-2 pr-2 text-right">Pokok</th>
                    <th className="py-2 text-right">Sisa saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {schedule.map((r) => (
                    <tr key={r.month} className="border-b last:border-0">
                      <td className="py-2 pr-2">{r.month}</td>
                      <td className="py-2 pr-2 text-right">{formatIDR(r.payment)}</td>
                      <td className="py-2 pr-2 text-right">{formatIDR(r.interest)}</td>
                      <td className="py-2 pr-2 text-right">{formatIDR(r.principal)}</td>
                      <td className="py-2 text-right">{formatIDR(r.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------------- Tab FIRE & Pasif ---------------- */

function FireTab() {
  const [annualExpenses, setAnnualExpenses] = useState(120_000_000)
  const [withdrawal, setWithdrawal] = useState(4)
  const [currentSavings, setCurrentSavings] = useState(100_000_000)
  const [monthly, setMonthly] = useState(5_000_000)
  const [ratePct, setRatePct] = useState(8)
  const [yieldPct, setYieldPct] = useState(6)

  const target = fireNumber(annualExpenses, withdrawal / 100)
  const years = yearsToFire({
    currentSavings,
    monthlyContribution: monthly,
    annualRate: ratePct / 100,
    annualExpenses,
    withdrawalRate: withdrawal / 100,
  })
  const passive = passiveIncomeEstimate({ principal: currentSavings, yieldRate: yieldPct / 100 })
  const neededMonthly = goalRequiredMonthly(target, 10, ratePct / 100, currentSavings)

  return (
    <div className="space-y-6">
      <DisclaimerBanner />
      <Card>
        <CardHeader>
          <CardTitle>FIRE &amp; penghasilan pasif</CardTitle>
          <CardDescription>
            Aturan 4% adalah patokan umum (rule of thumb), bukan jaminan — hasil
            bergantung pada return dan inflasi nyata. FIRE number = pengeluaran tahunan ÷
            tingkat penarikan.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <NumberField id="fireExpenses" label="Pengeluaran tahunan (Rp)" value={annualExpenses} onChange={setAnnualExpenses} min={0} prefix="Rp" />
            <NumberField id="fireWithdrawal" label="Tingkat penarikan (% per tahun)" value={withdrawal} onChange={setWithdrawal} min={0.5} max={10} step={0.5} hint="Umumnya 4%." />
            <NumberField id="fireSavings" label="Tabungan/investasi saat ini (Rp)" value={currentSavings} onChange={setCurrentSavings} min={0} prefix="Rp" />
            <NumberField id="fireMonthly" label="Setoran bulanan (Rp)" value={monthly} onChange={setMonthly} min={0} prefix="Rp" />
            <NumberField id="fireRate" label="Imbal hasil asumsi (% per tahun)" value={ratePct} onChange={setRatePct} step={0.5} />
            <NumberField id="fireYield" label="Yield pasif asumsi (% per tahun)" value={yieldPct} onChange={setYieldPct} step={0.5} hint="Dividen + kupon + bunga + sewa bersih." />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <StatCard label="FIRE number" value={formatIDR(target)} hint={`${formatPct(withdrawal / 100)} × pengeluaran tahunan`} accent />
            <StatCard
              label="Waktu menuju FIRE"
              value={years === null ? 'Tidak tercapai (100 thn)' : years === 0 ? 'Sudah tercapai' : `${years.toFixed(1)} tahun`}
              hint="Dengan setoran & return di atas"
            />
            <StatCard label="Penghasilan pasif (saat ini)" value={`${formatIDR(passive.monthly)}/bln`} hint={`${formatIDR(passive.annual)}/tahun dari ${formatIDR(currentSavings)}`} />
          </div>
          <p className="text-sm text-muted-foreground">
            Agar mencapai FIRE number dalam 10 tahun dengan return {ratePct}%/thn, setoran
            bulanan yang dibutuhkan: <strong>{formatIDR(neededMonthly)}</strong>.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------------- Tab Deposito & Obligasi ---------------- */

function DepositBondTab() {
  const [depPrincipal, setDepPrincipal] = useState(50_000_000)
  const [depRate, setDepRate] = useState(4.5)
  const [depMonths, setDepMonths] = useState(12)
  const [face, setFace] = useState(10_000_000)
  const [coupon, setCoupon] = useState(6.25)
  const [bondYears, setBondYears] = useState(5)
  const [yieldRate, setYieldRate] = useState(6)
  const [paymentsPerYear, setPaymentsPerYear] = useState(1)

  const maturity = useMemo(() => {
    try {
      return depositMaturity(depPrincipal, depRate / 100, depMonths)
    } catch {
      return 0
    }
  }, [depPrincipal, depRate, depMonths])
  const taxFree = depPrincipal <= 7_500_000
  const price = useMemo(() => {
    try {
      return bondPrice(face, coupon / 100, bondYears, yieldRate / 100, paymentsPerYear)
    } catch {
      return 0
    }
  }, [face, coupon, bondYears, yieldRate, paymentsPerYear])

  return (
    <div className="space-y-6">
      <DisclaimerBanner />
      <Card>
        <CardHeader>
          <CardTitle>Deposito berjangka</CardTitle>
          <CardDescription>
            Bunga sederhana, PPh final 20% atas bunga — dibebaskan bila saldo ≤
            Rp7.500.000 (PP 131/2000). Nilai jatuh tempo ditampilkan NETTO setelah pajak.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <NumberField id="depPrincipal" label="Pokok deposito (Rp)" value={depPrincipal} onChange={setDepPrincipal} min={0} prefix="Rp" />
            <NumberField id="depRate" label="Suku bunga (% per tahun)" value={depRate} onChange={setDepRate} step={0.1} />
            <NumberField id="depMonths" label="Tenor (bulan)" value={depMonths} onChange={setDepMonths} min={1} max={120} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard label="Nilai jatuh tempo (netto)" value={formatIDR(maturity)} accent />
            <StatCard
              label="Bunga bersih diterima"
              value={formatIDR(maturity - depPrincipal)}
              hint={taxFree ? 'PPh 0% — saldo ≤ Rp7.500.000' : 'Setelah PPh final 20%'}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Harga obligasi (teoretis, edukasi)</CardTitle>
          <CardDescription>
            Harga = nilai kini kupon + nilai kini pokok, didiskonto pada yield yang
            diminta. Bila yield &gt; kupon, harga di bawah par (dan sebaliknya).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <NumberField id="bondFace" label="Nilai nominal / face value (Rp)" value={face} onChange={setFace} min={0} prefix="Rp" />
            <NumberField id="bondCoupon" label="Kupon (% per tahun)" value={coupon} onChange={setCoupon} step={0.25} />
            <NumberField id="bondYears" label="Jatuh tempo (tahun)" value={bondYears} onChange={setBondYears} min={1} max={30} />
            <NumberField id="bondYield" label="Yield yang diminta (% per tahun)" value={yieldRate} onChange={setYieldRate} step={0.25} />
            <Field id="bondPayments" label="Pembayaran kupon per tahun">
              <select
                id="bondPayments"
                value={paymentsPerYear}
                onChange={(e) => setPaymentsPerYear(Number(e.target.value))}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
              >
                <option value={1}>1× (tahunan)</option>
                <option value={2}>2× (semesteran)</option>
                <option value={4}>4× (kuartalan)</option>
                <option value={12}>12× (bulanan)</option>
              </select>
            </Field>
          </div>
          <StatCard
            label="Harga wajar obligasi"
            value={formatIDR(price)}
            hint={
              price > face ? 'Di atas par (premium)' : price < face ? 'Di bawah par (diskon)' : 'Tepat par'
            }
            accent
          />
          <p className="text-xs text-muted-foreground">
            Rumus: P = Σ kupon/(1+y)^t + pokok/(1+y)^n. Lihat halaman Metodologi untuk
            penjelasan lengkap.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

// Re-export agar halaman lain bisa memakai kunci prefill yang sama.
export { PREFILL_KEY }
export type { Prefill }
