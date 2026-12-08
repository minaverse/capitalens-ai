import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, Lightbulb, OctagonAlert, PlugZap } from 'lucide-react'
import { DEFAULT_OLLAMA_ENDPOINT, getGeminiStatus, getOllamaStatus } from '../lib/ai'
import { getAsset } from '../lib/data/assumptions'
import { formatIDR, formatPct, projectGrowth } from '../lib/finance'
import { generateInsights, type Insight } from '../lib/insights'
import { ProjectionChart } from '../components/ProjectionChart'
import { DisclaimerBanner, PageHeader, PageMotion, StatCard } from '../components/finance-ui'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'

const SEVERITY_ICON = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  alert: OctagonAlert,
} as const

const SEVERITY_STYLE: Record<Insight['severity'], string> = {
  success: 'border-success/40 bg-success/10',
  info: 'border-info/40 bg-info/10',
  warning: 'border-warning/40 bg-warning/10',
  alert: 'border-destructive/40 bg-destructive/10',
}

const SEVERITY_LABEL: Record<Insight['severity'], string> = {
  success: 'Baik',
  info: 'Info',
  warning: 'Perhatian',
  alert: 'Siaga',
}

export function WawasanPage() {
  const asset = getAsset('sbn-ori')
  const params = useMemo(
    () => ({
      principal: 10_000_000,
      monthlyContribution: 1_000_000,
      annualRate: (asset?.scenarios.base.annualReturn ?? 6.25) / 100,
      years: 10,
      inflationRate: 0.03,
      annualFeeRate: 0,
      taxRate: 0.1,
    }),
    [asset],
  )
  const points = useMemo(() => projectGrowth(params), [params])
  const last = points[points.length - 1]

  // Smart Insight Engine (Mode A, rule-based) — terintegrasi statis.
  const insights = useMemo(
    () =>
      generateInsights({
        params,
        points,
        assetName: asset?.name ?? 'SBN Ritel',
        riskLevel: asset?.riskLevel ?? 1,
        scenario: 'base',
      }),
    [params, points, asset],
  )

  const grouped = useMemo(() => {
    const map = new Map<string, Insight[]>()
    for (const ins of insights) {
      const list = map.get(ins.category) ?? []
      list.push(ins)
      map.set(ins.category, list)
    }
    return map
  }, [insights])

  // ---- Gemini (Mode B — DISABLED) ----
  const geminiStatus = useMemo(() => getGeminiStatus(), [])

  // ---- Ollama (Mode C — opsional, lokal) ----
  const [ollamaEndpoint, setOllamaEndpoint] = useState(DEFAULT_OLLAMA_ENDPOINT)
  const [ollamaStatus, setOllamaStatus] = useState<string | null>(null)
  const [ollamaBusy, setOllamaBusy] = useState(false)

  async function testOllama() {
    setOllamaBusy(true)
    setOllamaStatus(null)
    const res = await getOllamaStatus({ endpoint: ollamaEndpoint })
    if (res.reachable) {
      const names = res.models ?? []
      setOllamaStatus(
        names.length > 0
          ? `Terhubung ke Ollama. Model tersedia: ${names.slice(0, 5).join(', ')}${names.length > 5 ? ` (+${names.length - 5} lagi)` : ''}.`
          : 'Terhubung ke Ollama, tetapi belum ada model yang diunduh (jalankan `ollama pull <model>`).',
      )
    } else {
      setOllamaStatus(
        `Tidak dapat terhubung ke Ollama. Pastikan Ollama berjalan di perangkatmu dan endpoint-nya benar. ` +
          `Ini normal bila Ollama belum diinstal — fitur inti CAPITALENS tetap berjalan tanpa LLM. ` +
          `(${res.error ?? 'koneksi gagal'})`,
      )
    }
    setOllamaBusy(false)
  }

  return (
    <PageMotion>
      <PageHeader
        title="Wawasan Cerdas"
        description="Smart Insight Engine berbasis aturan: wawasan otomatis dari datamu, tanpa LLM berbayar (Gemini/Ollama opsional dan nonaktif secara default)."
      />
      <div className="rounded-lg border border-info/40 bg-info/10 px-4 py-3 text-sm">
        <span className="font-semibold">
          Analisis berbasis aturan (rule-based), bukan AI generatif.
        </span>{' '}
        Wawasan di halaman ini dihitung dari angka &amp; aturan yang transparan — bukan dari
        model bahasa. LLM hanya opsional, eksplisit atas permintaanmu, dan tidak pernah
        memengaruhi perhitungan.
      </div>
      <DisclaimerBanner />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5" aria-hidden />
            Wawasan dari proyeksi contoh
          </CardTitle>
          <CardDescription>
            Proyeksi dasar: {asset?.name ?? 'SBN Ritel'} — modal awal{' '}
            {formatIDR(params.principal)}, setoran {formatIDR(params.monthlyContribution)}
            /bulan, {params.years} tahun, skenario basis{' '}
            {formatPct(params.annualRate)}/thn, inflasi {formatPct(params.inflationRate)}.
            Wawasan dihitung langsung oleh generateInsights — deterministik dan offline.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Nilai akhir nominal" value={formatIDR(last.nominal)} accent />
            <StatCard label="Nilai akhir riil" value={formatIDR(last.real)} hint="Daya beli hari ini" />
            <StatCard label="Biaya + pajak kumulatif" value={formatIDR(last.feesPaid + last.taxPaid)} hint={`Biaya ${formatIDR(last.feesPaid)} · Pajak ${formatIDR(last.taxPaid)}`} />
          </div>
          <ProjectionChart
            xLabels={points.map((p) => `Tahun ${p.year}`)}
            series={[
              { name: 'Nominal', data: points.map((p) => p.nominal), area: true },
              { name: 'Riil (daya beli)', data: points.map((p) => p.real) },
              { name: 'Total disetor', data: points.map((p) => p.invested), dashed: true },
            ]}
            yAxisLabel="Rupiah"
          />
          <div className="space-y-4">
            {[...grouped.entries()].map(([category, list]) => (
              <div key={category} className="space-y-2">
                <h3 className="text-sm font-semibold capitalize">{category}</h3>
                {list.map((ins) => {
                  const Icon = SEVERITY_ICON[ins.severity]
                  return (
                    <div
                      key={ins.id}
                      className={`rounded-lg border p-4 ${SEVERITY_STYLE[ins.severity]}`}
                    >
                      <p className="flex items-center gap-2 text-sm font-medium">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden />
                        {ins.title}
                        <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                          {SEVERITY_LABEL[ins.severity]}
                          {ins.metric ? ` · ${ins.metric}` : ''}
                        </span>
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">{ins.body}</p>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gemini (Google AI) — NONAKTIF</CardTitle>
          <CardDescription>
            Status: <strong>dinonaktifkan secara default</strong>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>{geminiStatus.reason}</p>
          <p className="text-muted-foreground">
            Untuk mengaktifkan Gemini (free tier) di masa depan dibutuhkan desain proxy
            server-side yang aman, tinjauan keamanan, dan persetujuan eksplisit — bukan
            bagian dari MVP zero-cost ini.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PlugZap className="h-5 w-5" aria-hidden />
            Ollama (LLM lokal, opsional)
          </CardTitle>
          <CardDescription>
            Bila kamu menjalankan Ollama di perangkatmu sendiri, kamu bisa menguji
            koneksinya di sini. Ollama tidak pernah dipakai otomatis dan tidak memengaruhi
            perhitungan. Jangan ekspos Ollama ke internet publik tanpa autentikasi.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="ollamaEndpoint">Endpoint Ollama</Label>
            <Input
              id="ollamaEndpoint"
              value={ollamaEndpoint}
              onChange={(e) => setOllamaEndpoint(e.target.value)}
              placeholder="http://localhost:11434"
            />
          </div>
          <Button onClick={() => void testOllama()} disabled={ollamaBusy}>
            {ollamaBusy ? 'Menguji…' : 'Tes koneksi'}
          </Button>
          {ollamaStatus ? (
            <p className="text-sm" role="status">
              {ollamaStatus}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </PageMotion>
  )
}
