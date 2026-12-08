import { useState } from 'react'
import { Upload } from 'lucide-react'
import { getAssets, getDatabaseMeta } from '../lib/data/assumptions'
import { parseHistoricalCsv } from '../lib/data/csvImport'
import { backtest, formatIDR, formatPct } from '../lib/finance'
import { saveDataset } from '../lib/storage/db'
import { ProjectionChart } from '../components/ProjectionChart'
import { DisclaimerBanner, PageHeader, PageMotion, StatCard } from '../components/finance-ui'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import demoGoldCsv from '../data/demo/demo-gold-monthly.csv?raw'
import demoIhsgCsv from '../data/demo/demo-ihsg-monthly.csv?raw'

const STATUS_LABEL: Record<string, string> = {
  verified: 'Terverifikasi',
  illustrative: 'Ilustratif',
  unverified: 'Belum terverifikasi',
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
        `File "${name}" tidak punya cukup baris valid (butuh minimal 2). ${parsed.errors.length > 0 ? 'Lihat daftar error di bawah.' : ''}`,
      )
      return
    }
    const bt = computeBacktest(name, parsed.rows)
    if (!bt) {
      setView(null)
      setStatus(`Backtest "${name}" gagal dihitung.`)
      return
    }
    setView({ ...bt, errors: parsed.errors })
    setStatus(
      `Berhasil memuat ${parsed.rows.length} baris dari "${name}" (label: Historis (backtest) — hasil masa lalu bukan jaminan).`,
    )
  }

  async function handleFile(file: File) {
    const text = await file.text()
    loadCsvText(file.name, text)
  }

  async function handleSaveDataset() {
    if (!view) return
    try {
      await saveDataset({ name: view.name, source: 'CSV import / demo', rows: view.rows })
      setStatus(`Dataset "${view.name}" tersimpan di perangkatmu.`)
    } catch (e) {
      setStatus(`Gagal menyimpan dataset: ${e instanceof Error ? e.message : 'kesalahan tak dikenal'}`)
    }
  }

  return (
    <PageMotion>
      <PageHeader
        title="Sumber Data"
        description="Basis data asumsi lokal (JSON): imbal hasil, inflasi, pajak, dan biaya — lengkap dengan versi, tanggal pembaruan, dan status verifikasi tiap sumber."
      />
      <DisclaimerBanner />

      <Card>
        <CardHeader>
          <CardTitle>Basis data asumsi</CardTitle>
          <CardDescription>
            Versi {meta.version} · Terakhir diperbarui {meta.lastUpdated} · Mata uang{' '}
            {meta.currency} · Inflasi default {meta.inflationDefault}%/thn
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
                  <th className="py-2 pr-2 text-right">Basis</th>
                  <th className="py-2 pr-2 text-right">Risiko</th>
                  <th className="py-2 pr-2">Sumber</th>
                  <th className="py-2">Terakhir diperbarui</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((a) => (
                  <tr key={a.id} className="border-b align-top last:border-0">
                    <td className="py-2 pr-2 font-medium">
                      {a.name}
                      {a.isDemo ? (
                        <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs">Demo</span>
                      ) : null}
                      <span className="block text-xs font-normal text-muted-foreground">
                        {a.description}
                      </span>
                    </td>
                    <td className="py-2 pr-2">{a.category}</td>
                    <td className="py-2 pr-2 text-right">
                      {a.scenarios.base.annualReturn}%/thn
                      <span className="block text-xs text-muted-foreground">
                        Pesimis {a.scenarios.pessimistic.annualReturn}% · Optimis{' '}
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
            Impor CSV harga historis &amp; backtest
          </CardTitle>
          <CardDescription>
            Format: header <code>date,close</code> (tanggal YYYY-MM-DD, harga penutupan).
            Kolom tambahan (open/high/low/volume/symbol/source) diabaikan. Maksimal 10.000
            baris. Baris tidak valid ditolak dengan pesan — tanpa perbaikan diam-diam.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm">
              <Upload className="h-4 w-4" aria-hidden />
              Pilih file CSV
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                aria-label="Pilih file CSV harga historis"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void handleFile(f)
                  e.target.value = ''
                }}
              />
            </label>
            <Button variant="outline" size="sm" onClick={() => loadCsvText('Demo IHSG (sintetis)', demoIhsgCsv)}>
              Muat demo IHSG
            </Button>
            <Button variant="outline" size="sm" onClick={() => loadCsvText('Demo Emas (sintetis)', demoGoldCsv)}>
              Muat demo Emas
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Dataset demo adalah data SINTETIS (buatan tangan, seed tetap) untuk mencoba fitur
            impor &amp; grafik — JANGAN dipakai untuk backtest yang diklaim historis.
          </p>
          {status ? (
            <p className="text-sm" role="status">
              {status}
            </p>
          ) : null}
          {importErrors.length > 0 ? (
            <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
              <p className="font-medium">Baris yang ditolak ({importErrors.length}):</p>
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
                <StatCard label="Total return" value={formatPct(view.totalReturn)} hint={`${view.rows.length} titik bulanan`} accent />
                <StatCard label="CAGR" value={formatPct(view.cagr)} hint="Tahunan, dari return bulanan" />
                <StatCard label="Max drawdown" value={formatPct(view.maxDrawdown)} hint="Penurunan puncak-ke-lembah terbesar" />
                <StatCard label="Volatilitas" value={formatPct(view.volatility)} hint="Tahunan (σ bulanan × √12)" />
              </div>
              <ProjectionChart
                title={`Kurva ekuitas — ${view.name} (Historis/backtest)`}
                xLabels={view.rows.map((r) => r.date)}
                series={[{ name: 'Nilai', data: view.equity }]}
                yAxisLabel="Harga (IDR)"
              />
              <p className="text-xs text-muted-foreground">
                Ekuitas awal = harga pertama ({formatIDR(view.rows[0].close)}); kurva
                menunjukkan nilai yang tumbuh mengikuti return bulanan deret tersebut.
              </p>
              <Button variant="outline" size="sm" onClick={() => void handleSaveDataset()}>
                Simpan dataset ini
              </Button>
            </>
          ) : null}
        </CardContent>
      </Card>
    </PageMotion>
  )
}
