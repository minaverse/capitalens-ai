import { useState } from 'react'
import { Upload } from 'lucide-react'
import { getAssets, getDatabaseMeta } from '../lib/data/assumptions'
import { parseHistoricalCsv } from '../lib/data/csvImport'
import { backtest, formatPct } from '../lib/finance'
import { saveDataset } from '../lib/storage/db'
import { ProjectionChart } from '../components/ProjectionChart'
import { PageHeader, PageMotion, StatCard } from '../components/finance-ui'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import demoGoldCsv from '../data/demo/demo-gold-monthly.csv?raw'
import demoIhsgCsv from '../data/demo/demo-ihsg-monthly.csv?raw'

const STATUS_LABEL: Record<string, string> = {
  verified: 'Sumber resmi',
  illustrative: 'Perkiraan',
  unverified: 'Belum pasti',
}

interface BacktestView {
  name: string
  rows: { date: string; close: number }[]
  equity: number[]
  totalReturn: number
  cagr: number
  maxDrawdown: number
  volatility: number
  errors: string[]
}

function computeBacktest(name: string, rows: { date: string; close: number }[]): BacktestView | null {
  if (rows.length < 2) return null
  const returns: number[] = []
  for (let i = 1; i < rows.length; i++) {
    returns.push(rows[i].close / rows[i - 1].close - 1)
  }
  try {
    const res = backtest(returns, rows[0].close)
    return {
      name,
      rows,
      equity: res.equityCurve,
      totalReturn: res.totalReturn,
      cagr: res.cagr,
      maxDrawdown: res.maxDrawdown,
      volatility: res.volatility,
      errors: [],
    }
  } catch {
    return null
  }
}

export function SumberDataPage() {
  const assets = getAssets()
  const meta = getDatabaseMeta()
  const [view, setView] = useState<BacktestView | null>(null)
  const [importErrors, setImportErrors] = useState<string[]>([])
  const [status, setStatus] = useState<string | null>(null)

  function loadCsvText(name: string, text: string) {
    const parsed = parseHistoricalCsv(text)
    setImportErrors(parsed.errors)
    if (parsed.rows.length < 2) {
      setView(null)
      setStatus(
        `File "${name}" tidak punya cukup data (minimal 2 baris).`,
      )
      return
    }
    const bt = computeBacktest(name, parsed.rows)
    if (!bt) {
      setView(null)
      setStatus(`Data "${name}" gagal dihitung.`)
      return
    }
    setView({ ...bt, errors: parsed.errors })
    setStatus(
      `Berhasil memuat ${parsed.rows.length} baris dari "${name}". Hasil masa lalu bukan jaminan.`,
    )
  }

  async function handleFile(file: File) {
    const text = await file.text()
    loadCsvText(file.name, text)
  }

  async function handleSaveDataset() {
    if (!view) return
    try {
      await saveDataset({ name: view.name, source: 'Impor CSV', rows: view.rows })
      setStatus(`Data "${view.name}" tersimpan di perangkatmu.`)
    } catch (e) {
      setStatus('Gagal menyimpan data. Coba lagi.')
    }
  }

  return (
    <PageMotion>
      <PageHeader
        title="Sumber Data"
        description="Perkiraan imbal hasil, biaya, dan pajak yang dipakai aplikasi ini."
      />

      <Card>
        <CardHeader>
          <CardTitle>Perkiraan tiap aset</CardTitle>
          <CardDescription>
Terakhir diperbarui {meta.lastUpdated} · Inflasi awal {meta.inflationDefault}%/thn
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">{meta.disclaimer}</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-2">Aset</th>
                  <th className="py-2 pr-2">Kategori</th>
                  <th className="py-2 pr-2 text-right">Imbal hasil</th>
                  <th className="py-2 pr-2 text-right">Risiko</th>
                  <th className="py-2 pr-2">Sumber</th>
                  <th className="py-2">Diperbarui</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((a) => (
                  <tr key={a.id} className="border-b align-top last:border-0">
                    <td className="py-2 pr-2 font-medium">
                      {a.name}
                      {a.isDemo ? (
                        <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold">Demo</span>
                      ) : null}
                      <span className="block text-xs font-normal text-muted-foreground">
                        {a.description}
                      </span>
                    </td>
                    <td className="py-2 pr-2">{a.category}</td>
                    <td className="py-2 pr-2 text-right">
                      {a.scenarios.base.annualReturn}%/thn
                      <span className="block text-xs text-muted-foreground">
                        Rendah {a.scenarios.pessimistic.annualReturn}% · Tinggi{' '}
                        {a.scenarios.optimistic.annualReturn}%
                      </span>
                    </td>
                    <td className="py-2 pr-2 text-right">
                      {a.riskLevel}/5 ({a.riskLabel})
                    </td>
                    <td className="py-2 pr-2">
                      <ul className="space-y-1">
                        {a.sources.map((s) => (
                          <li key={s.name} className="text-xs">
                            {s.url ? (
                              <a
                                href={s.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-primary underline"
                              >
                                {s.name}
                              </a>
                            ) : (
                              s.name
                            )}{' '}
                            · {STATUS_LABEL[s.status] ?? s.status}
                            {s.note ? <span className="text-muted-foreground"> — {s.note}</span> : null}
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="py-2 text-xs">{a.lastUpdated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" aria-hidden />
            Impor data harga lama (CSV)
          </CardTitle>
          <CardDescription>
            File harus punya kolom <code>date</code> dan <code>close</code> (tanggal
            YYYY-MM-DD dan harga). Maksimal 10.000 baris.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-5 py-2 text-sm font-semibold shadow-soft">
              <Upload className="h-4 w-4" aria-hidden />
              Pilih file CSV
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                aria-label="Pilih file CSV"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void handleFile(f)
                  e.target.value = ''
                }}
              />
            </label>
            <Button variant="outline" size="sm" onClick={() => loadCsvText('Contoh IHSG', demoIhsgCsv)}>
              Contoh IHSG
            </Button>
            <Button variant="outline" size="sm" onClick={() => loadCsvText('Contoh Emas', demoGoldCsv)}>
              Contoh Emas
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
Data contoh ini buatan, hanya untuk mencoba fitur — bukan data harga asli.
          </p>
          {status ? (
            <p className="text-sm" role="status">
              {status}
            </p>
          ) : null}
          {importErrors.length > 0 ? (
            <div className="rounded-3xl border border-sun/60 bg-sun/25 p-4 text-sm dark:bg-sun/10">
              <p className="font-medium">Baris bermasalah ({importErrors.length}):</p>
              <ul className="mt-1 max-h-40 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs">
                {importErrors.slice(0, 50).map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
                {importErrors.length > 50 ? <li>…dan {importErrors.length - 50} lagi.</li> : null}
              </ul>
            </div>
          ) : null}
          {view ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Total keuntungan" value={formatPct(view.totalReturn)} hint={`${view.rows.length} bulan data`} accent />
                <StatCard label="Rata-rata tumbuh per tahun" value={formatPct(view.cagr)} />
                <StatCard label="Penurunan terbesar" value={formatPct(view.maxDrawdown)} hint="Dari titik tertinggi ke terendah" />
                <StatCard label="Naik-turun harga" value={formatPct(view.volatility)} hint="Makin besar, makin bergejolak" />
              </div>
              <ProjectionChart
                title={`Pergerakan nilai — ${view.name}`}
                xLabels={view.rows.map((r) => r.date)}
                series={[{ name: 'Nilai', data: view.equity }]}
                yAxisLabel="Harga (IDR)"
              />
              <Button variant="outline" size="sm" onClick={() => void handleSaveDataset()}>
                Simpan data ini
              </Button>
            </>
          ) : null}
        </CardContent>
      </Card>
    </PageMotion>
  )
}
