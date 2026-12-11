import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { getPreference, listDatasets, listGoals, listRiskAssessments, listSimulations, savePreference } from '../lib/storage/db'
import { DataManager } from '../components/DataManager'
import { Field, NumberField, PageHeader, PageMotion, StatCard } from '../components/finance-ui'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'

type ScenarioPref = 'pessimistic' | 'base' | 'optimistic'

export function PengaturanPage() {
  const [inflation, setInflation] = useState(3)
  const [scenario, setScenario] = useState<ScenarioPref>('base')
  const [counts, setCounts] = useState<{ sims: number; goals: number; risks: number; datasets: number } | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [deferredPrompt, setDeferredPrompt] = useState<unknown>(null)

  useEffect(() => {
    let cancelled = false
    void getPreference<number>('defaultInflation').then((v) => {
      if (!cancelled && typeof v === 'number') setInflation(v)
    })
    void getPreference<string>('defaultScenario').then((v) => {
      if (!cancelled && (v === 'pessimistic' || v === 'base' || v === 'optimistic')) {
        setScenario(v)
      }
    })
    void Promise.all([
      listSimulations(),
      listGoals(),
      listRiskAssessments(),
      listDatasets(),
    ])
      .then(([s, g, r, d]) => {
        if (!cancelled) setCounts({ sims: s.length, goals: g.length, risks: r.length, datasets: d.length })
      })
      .catch(() => {
        if (!cancelled) setCounts({ sims: 0, goals: 0, risks: 0, datasets: 0 })
      })
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () => {
      cancelled = true
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
    }
  }, [])

  async function handleSavePrefs() {
    try {
      await savePreference('defaultInflation', inflation)
      await savePreference('defaultScenario', scenario)
      setStatus('Tersimpan. Simulator akan memakai nilai ini.')
    } catch (e) {
      setStatus('Gagal menyimpan. Coba lagi.')
    }
  }

  async function handleInstall() {
    const promptEvent = deferredPrompt as { prompt?: () => Promise<void> } | null
    if (promptEvent?.prompt) {
      await promptEvent.prompt()
      setDeferredPrompt(null)
    } else {
      setStatus(
        'Belum bisa diinstal dari sini. Di menu browser, pilih “Instal aplikasi” atau “Tambahkan ke layar utama”.',
      )
    }
  }

  return (
    <PageMotion>
      <PageHeader
        title="Pengaturan"
        description="Atur nilai awal simulasi dan kelola datamu."
      />

      <Card>
        <CardHeader>
          <CardTitle>Nilai awal simulasi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField
              id="prefInflation"
              label="Inflasi awal (% per tahun)"
              value={inflation}
              onChange={setInflation}
              min={0}
              max={30}
              step={0.1}
              
            />
            <Field id="prefScenario" label="Perkiraan imbal hasil awal">
              <select
                id="prefScenario"
                value={scenario}
                onChange={(e) => setScenario(e.target.value as ScenarioPref)}
                className="flex h-11 w-full rounded-full border border-input bg-background/70 px-4 py-1 text-sm"
              >
                <option value="pessimistic">Rendah</option>
                <option value="base">Sedang</option>
                <option value="optimistic">Tinggi</option>
              </select>
            </Field>
          </div>
          <Button onClick={() => void handleSavePrefs()}>Simpan</Button>
          {status ? (
            <p className="text-sm" role="status">
              {status}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data kamu</CardTitle>
          <CardDescription>
            Semua data hanya tersimpan di perangkat ini. Tidak ada akun.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {counts ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Simulasi tersimpan" value={String(counts.sims)} />
              <StatCard label="Tujuan" value={String(counts.goals)} />
              <StatCard label="Penilaian risiko" value={String(counts.risks)} />
              <StatCard label="File data" value={String(counts.datasets)} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Memuat…</p>
          )}
          <div className="rounded-3xl border border-sun/60 bg-sun/25 px-5 py-3.5 text-sm dark:bg-sun/10">
            <span className="font-semibold">Hati-hati: </span>
            data bisa hilang bila data browser dihapus atau kamu ganti perangkat. Unduh
            cadangan secara berkala di bawah.
          </div>
        </CardContent>
      </Card>

      <DataManager />

      <Card>
        <CardHeader>
          <CardTitle>Instal aplikasi</CardTitle>
          <CardDescription>
            Pasang di perangkatmu agar bisa dibuka seperti aplikasi biasa.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => void handleInstall()}>
            <Download className="h-4 w-4" aria-hidden /> Instal aplikasi
          </Button>
        </CardContent>
      </Card>
    </PageMotion>
  )
}
