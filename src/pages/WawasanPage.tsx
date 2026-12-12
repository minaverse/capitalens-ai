import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, Lightbulb, OctagonAlert, PlugZap } from 'lucide-react'
import {
  DEFAULT_OLLAMA_ENDPOINT,
  getGeminiStatus,
  getOllamaStatus,
  isValidOllamaEndpoint,
  requestOllamaAnalysis,
} from '../lib/ai'
import { getAsset } from '../lib/data/assumptions'
import { formatIDR, projectGrowth } from '../lib/finance'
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
  info: 'border-transparent bg-secondary/60',
  warning: 'border-sun/60 bg-sun/25 dark:bg-sun/10',
  alert: 'border-coral/50 bg-coral/15',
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
  // Alamat tersimpan di perangkat (pola yang sama dengan tema/sidebar)
  // agar tidak perlu diketik ulang; nilai tersimpan yang tidak valid
  // diabaikan dan kembali ke default.
  const [ollamaEndpoint, setOllamaEndpoint] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_OLLAMA_ENDPOINT
    const saved = window.localStorage.getItem('capitalens-ollama-endpoint')
    return saved && isValidOllamaEndpoint(saved)
      ? saved
      : DEFAULT_OLLAMA_ENDPOINT
  })
  useEffect(() => {
    window.localStorage.setItem('capitalens-ollama-endpoint', ollamaEndpoint)
  }, [ollamaEndpoint])
  const [ollamaStatus, setOllamaStatus] = useState<string | null>(null)
  const [ollamaBusy, setOllamaBusy] = useState(false)
  const [analysisBusy, setAnalysisBusy] = useState(false)
  const [analysisText, setAnalysisText] = useState<string | null>(null)
  const [analysisError, setAnalysisError] = useState<string | null>(null)

  async function testOllama() {
    setOllamaBusy(true)
    setOllamaStatus(null)
    const res = await getOllamaStatus({ endpoint: ollamaEndpoint })
    if (res.reachable) {
      const names = res.models ?? []
      setOllamaStatus(
        names.length > 0
          ? `Terhubung. Model tersedia: ${names.slice(0, 5).join(', ')}${names.length > 5 ? ` (+${names.length - 5} lagi)` : ''}.`
          : 'Terhubung, tetapi belum ada model yang diunduh.',
      )
    } else {
      setOllamaStatus(
`Tidak dapat terhubung. Pastikan Ollama berjalan di perangkatmu. (${res.error ?? 'koneksi gagal'})`,
      )
    }
    setOllamaBusy(false)
  }

  // Analisis hanya atas permintaan eksplisit pengguna (Mode C).
  // Prompt-nya edukasi: menjelaskan angka simulasi contoh di halaman
  // ini, tanpa saran beli/jual dan tanpa janji hasil.
  async function requestAnalysis() {
    setAnalysisBusy(true)
    setAnalysisText(null)
    setAnalysisError(null)
    const prompt = [
      'Kamu adalah asisten edukasi keuangan. Jelaskan hasil simulasi investasi berikut dengan bahasa Indonesia yang sederhana, untuk pemula.',
      'Jangan memberi saran untuk membeli atau menjual instrumen apa pun, dan jangan menjanjikan hasil. Cukup jelaskan apa arti angka-angkanya dan hal apa yang perlu diperhatikan.',
      '',
      `Simulasi: ${asset?.name ?? 'SBN Ritel'}`,
      `- Modal awal: ${formatIDR(params.principal)}`,
      `- Setoran bulanan: ${formatIDR(params.monthlyContribution)}`,
      `- Lama: ${params.years} tahun`,
      `- Perkiraan imbal hasil: ${(params.annualRate * 100).toFixed(2)}% per tahun`,
      `- Total disetor: ${formatIDR(last.invested)}`,
      `- Nilai akhir perkiraan: ${formatIDR(last.nominal)}`,
      `- Nilai akhir dalam daya beli hari ini: ${formatIDR(last.real)}`,
      `- Total biaya + pajak: ${formatIDR(last.feesPaid + last.taxPaid)}`,
      '',
      'Tulis penjelasan singkat, maksimal 5 poin, dengan bahasa yang mudah dipahami.',
    ].join('\n')
    try {
      const text = await requestOllamaAnalysis(
        { endpoint: ollamaEndpoint },
        prompt,
      )
      setAnalysisText(text.trim())
    } catch (e) {
      setAnalysisError(
        e instanceof Error
          ? e.message
          : 'Analisis gagal. Pastikan Ollama berjalan, lalu coba lagi.',
      )
    } finally {
      setAnalysisBusy(false)
    }
  }

  return (
    <PageMotion>
      <PageHeader
        title="Wawasan"
        description="Catatan otomatis dari contoh simulasi di bawah ini."
      />
      <DisclaimerBanner />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5" aria-hidden />
            Catatan dari contoh simulasi
          </CardTitle>
          <CardDescription>
            {asset?.name ?? 'SBN Ritel'} — modal {formatIDR(params.principal)}, setoran{' '}
            {formatIDR(params.monthlyContribution)}/bulan, {params.years} tahun.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Nilai akhir" value={formatIDR(last.nominal)} accent />
            <StatCard label="Nilai akhir (daya beli)" value={formatIDR(last.real)} hint="Daya beli hari ini" />
            <StatCard label="Total biaya + pajak" value={formatIDR(last.feesPaid + last.taxPaid)} hint={`Biaya ${formatIDR(last.feesPaid)} · Pajak ${formatIDR(last.taxPaid)}`} />
          </div>
          <ProjectionChart
            xLabels={points.map((p) => `Tahun ${p.year}`)}
            series={[
              { name: 'Nilai akhir', data: points.map((p) => p.nominal), area: true },
              { name: 'Daya beli hari ini', data: points.map((p) => p.real) },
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
                      className={`rounded-3xl border p-5 ${SEVERITY_STYLE[ins.severity]}`}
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
          <CardTitle>Gemini — tidak aktif</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>{geminiStatus.reason}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PlugZap className="h-5 w-5" aria-hidden />
            Ollama (opsional)
          </CardTitle>
          <CardDescription>
            Bila kamu menjalankan Ollama di perangkatmu, uji koneksinya di
            sini, lalu minta penjelasan simulasi contoh di atas dari model
            lokalmu. Tidak ada data yang dikirim ke pihak ketiga.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="ollamaEndpoint">Alamat Ollama</Label>
            <Input
              id="ollamaEndpoint"
              value={ollamaEndpoint}
              onChange={(e) => setOllamaEndpoint(e.target.value)}
              placeholder="http://localhost:11434"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => void testOllama()}
              disabled={ollamaBusy || analysisBusy}
              variant="outline"
            >
              {ollamaBusy ? 'Menguji…' : 'Tes koneksi'}
            </Button>
            <Button
              onClick={() => void requestAnalysis()}
              disabled={ollamaBusy || analysisBusy}
            >
              {analysisBusy ? 'Meminta analisis…' : 'Minta analisis'}
            </Button>
          </div>
          {ollamaStatus ? (
            <p className="text-sm" role="status">
              {ollamaStatus}
            </p>
          ) : null}
          {analysisError ? (
            <p className="text-sm text-destructive" role="alert">
              {analysisError}
            </p>
          ) : null}
          {analysisText ? (
            <div className="space-y-2 rounded-3xl border p-5">
              <p className="whitespace-pre-wrap text-sm">{analysisText}</p>
              <p className="text-xs text-muted-foreground">
                Penjelasan dari model Ollama di perangkatmu. Bersifat
                edukasi, bukan saran keuangan.
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </PageMotion>
  )
}
