import { useMemo, useState } from 'react'
import { getAssets } from '../lib/data/assumptions'
import { formatIDR, formatPct, projectGrowth } from '../lib/finance'
import { ProjectionChart } from '../components/ProjectionChart'
import { DisclaimerBanner, NumberField, PageHeader, PageMotion, StatCard } from '../components/finance-ui'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'

const RISK_LABEL: Record<number, string> = {
  1: 'Sangat Rendah',
  2: 'Rendah',
  3: 'Sedang',
  4: 'Tinggi',
  5: 'Sangat Tinggi',
}

export function PerbandinganPage() {
  const assets = useMemo(() => getAssets(), [])
  const [selected, setSelected] = useState<string[]>(['deposito-idr', 'sbn-ori', 'ihsg'])
  const [principal, setPrincipal] = useState(10_000_000)
  const [monthly, setMonthly] = useState(1_000_000)
  const [years, setYears] = useState(10)
  const [inflationPct, setInflationPct] = useState(3)

  function toggle(id: string) {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 3) return prev // maksimal 3 aset
      return [...prev, id]
    })
  }

  const safeYears = Math.min(30, Math.max(1, Math.floor(years) || 10))
  const results = useMemo(() => {
    return selected
      .map((id) => assets.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .map((a) => {
        const rate = a.scenarios.base.annualReturn / 100
        let points: ReturnType<typeof projectGrowth> = []
        try {
          points = projectGrowth({
            principal,
            monthlyContribution: monthly,
            annualRate: rate,
            years: safeYears,
            inflationRate: inflationPct / 100,
            annualFeeRate: a.fees.managementFee / 100,
            taxRate: (a.tax.rate ?? 0) / 100,
          })
        } catch {
          points = []
        }
        const last = points[points.length - 1]
        return { asset: a, rate, points, last }
      })
  }, [selected, assets, principal, monthly, safeYears, inflationPct])

  const xLabels = results[0]?.points.map((p) => `Tahun ${p.year}`) ?? []

  return (
    <PageMotion>
      <PageHeader
        title="Perbandingan"
        description="Bandingkan 2–3 pilihan investasi dengan angka yang sama."
      />
      <DisclaimerBanner />

      <Card>
        <CardHeader>
          <CardTitle>Pilih aset (maksimal 3)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {assets.map((a) => {
              const checked = selected.includes(a.id)
              const disabled = !checked && selected.length >= 3
              return (
                <label
                  key={a.id}
                  className={`flex cursor-pointer items-start gap-2 rounded-3xl border p-4 text-sm ${
                    checked ? 'border-charcoal bg-sun/20 dark:border-sun dark:bg-sun/10' : ''
                  } ${disabled ? 'opacity-50' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggle(a.id)}
                    className="mt-0.5"
                    aria-label={a.name}
                  />
                  <span>
                    <span className="font-medium">{a.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {a.category} · Imbal hasil {a.scenarios.base.annualReturn}%/thn · Risiko{' '}
                      {a.riskLevel}/5 ({RISK_LABEL[a.riskLevel]})
                    </span>
                  </span>
                </label>
              )
            })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <NumberField id="cmpPrincipal" label="Modal awal (Rp)" value={principal} onChange={setPrincipal} min={0} prefix="Rp" />
            <NumberField id="cmpMonthly" label="Setoran bulanan (Rp)" value={monthly} onChange={setMonthly} min={0} prefix="Rp" />
            <NumberField id="cmpYears" label="Lama investasi (tahun)" value={years} onChange={setYears} min={1} max={30} />
            <NumberField id="cmpInflation" label="Inflasi (% per tahun)" value={inflationPct} onChange={setInflationPct} min={0} max={30} step={0.1} />
          </div>
        </CardContent>
      </Card>

      {results.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Pilih minimal 2 aset untuk membandingkan.
        </p>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Perbandingan hasil</CardTitle>
              <CardDescription>
                {safeYears} tahun, modal {formatIDR(principal)} + {formatIDR(monthly)}/bulan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProjectionChart
                xLabels={xLabels}
                series={results.map((r) => ({
                  name: r.asset.name,
                  data: r.points.map((p) => p.nominal),
                }))}
                yAxisLabel="Rupiah"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tabel perbandingan</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-2">Aset</th>
                      <th className="py-2 pr-2 text-right">Imbal hasil/thn</th>
                      <th className="py-2 pr-2 text-right">Risiko</th>
                      <th className="py-2 pr-2 text-right">Nilai akhir</th>
                      <th className="py-2 pr-2 text-right">Daya beli</th>
                      <th className="py-2 pr-2 text-right">Total disetor</th>
                      <th className="py-2 text-right">Keuntungan bersih</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => {
                      if (!r.last) return null
                      return (
                        <tr key={r.asset.id} className="border-b last:border-0">
                          <td className="py-2 pr-2 font-medium">
                            {r.asset.name}
                            <span className="block text-xs font-normal text-muted-foreground">
                              {r.asset.category} · {r.asset.liquidity}
                            </span>
                          </td>
                          <td className="py-2 pr-2 text-right">{formatPct(r.rate)}</td>
                          <td className="py-2 pr-2 text-right">
                            {r.asset.riskLevel}/5 ({RISK_LABEL[r.asset.riskLevel]})
                          </td>
                          <td className="py-2 pr-2 text-right font-medium">
                            {formatIDR(r.last.nominal)}
                          </td>
                          <td className="py-2 pr-2 text-right">{formatIDR(r.last.real)}</td>
                          <td className="py-2 pr-2 text-right">{formatIDR(r.last.invested)}</td>
                          <td className="py-2 text-right">
                            {formatIDR(r.last.nominal - r.last.invested)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Biaya dan pajak sudah dihitung. Imbal hasil lebih tinggi biasanya berarti
                risiko lebih besar — lihat juga kolom risiko.
              </p>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-3">
            {results.map((r) =>
              r.last ? (
                <StatCard
                  key={r.asset.id}
                  label={r.asset.name}
                  value={formatIDR(r.last.nominal)}
                  hint={`Daya beli ${formatIDR(r.last.real)} · Total biaya ${formatIDR(r.last.feesPaid)}`}
                />
              ) : null,
            )}
          </div>
        </>
      )}
    </PageMotion>
  )
}
