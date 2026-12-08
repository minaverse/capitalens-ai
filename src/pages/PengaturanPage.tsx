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
      setStatus('Preferensi tersimpan di perangkatmu — Simulator akan memakai nilai ini sebagai default.')
    } catch (e) {
      setStatus(`Gagal menyimpan: ${e instanceof Error ? e.message : 'kesalahan tak dikenal'}`)
    }
  }

  async function handleInstall() {
    const promptEvent = deferredPrompt as { prompt?: () => Promise<void> } | null
    if (promptEvent?.prompt) {
      await promptEvent.prompt()
      setDeferredPrompt(null)
    } else {
      setStatus(
        'Prompt instalasi tidak tersedia di browser ini saat ini. Di Chrome/Edge desktop: menu ⋮ → “Instal CAPITALENS AI”. Di Android: menu browser → “Tambahkan ke layar utama”.',
      )
    }
  }

  return (
    <PageMotion>
      <PageHeader
        title="Pengaturan"
        description="Tema, mata uang tampilan, ekspor/impor data (CSV/JSON/PDF), dan pengelolaan data lokalmu."
      />

      <Card>
        <CardHeader>
          <CardTitle>Preferensi default</CardTitle>
          <CardDescription>
            Dipakai sebagai nilai awal di Simulator. Mata uang tampilan selalu Rupiah (IDR)
            — aplikasi ini Indonesia-first.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField
              id="prefInflation"
              label="Inflasi default (% per tahun)"
              value={inflation}
              onChange={setInflation}
              min={0}
              max={30}
              step={0.1}
              hint="Dipakai Simulator bila aset tidak punya inflasi default sendiri."
            />
            <Field id="prefScenario" label="Skenario default">
              <select
                id="prefScenario"
                value={scenario}
                onChange={(e) => setScenario(e.target.value as ScenarioPref)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm"
              >
                <option value="pessimistic">Pesimistis</option>
                <option value="base">Basis</option>
                <option value="optimistic">Optimistis</option>
              </select>
              <p className="text-xs text-muted-foreground">
                Tema gelap/terang diatur dari tombol di header — tersimpan di browser.
              </p>
            </Field>
          </div>
          <Button onClick={() => void handleSavePrefs()}>Simpan preferensi</Button>
          {status ? (
            <p className="text-sm" role="status">
              {status}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Penyimpanan lokal</CardTitle>
          <CardDescription>
            Semua data hanya ada di browser perangkat ini (IndexedDB, database
            “CapitalensDB”). Tidak ada akun, tidak ada sinkronisasi cloud.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {counts ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Simulasi tersimpan" value={String(counts.sims)} />
              <StatCard label="Tujuan" value={String(counts.goals)} />
              <StatCard label="Penilaian risiko" value={String(counts.risks)} />
              <StatCard label="Dataset" value={String(counts.datasets)} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Memuat info penyimpanan…</p>
          )}
          <div className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
            <span className="font-semibold">Peringatan kehilangan data: </span>
            data yang hanya tersimpan di browser ini akan hilang bila kamu menghapus data
            situs / cache browser, memakai mode privat, atau ganti perangkat. Unduh backup
            JSON secara berkala dari bagian di bawah.
          </div>
        </CardContent>
      </Card>

      <DataManager />

      <Card>
        <CardHeader>
          <CardTitle>Aplikasi (PWA)</CardTitle>
          <CardDescription>
            CAPITALENS AI adalah Progressive Web App: bisa diinstal dan dibuka offline
            (app shell di-cache; semua perhitungan tetap lokal).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={() => void handleInstall()}>
            <Download className="h-4 w-4" aria-hidden /> Instal aplikasi
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Bila tombol tidak memunculkan prompt, gunakan menu browser (“Instal aplikasi”
            / “Tambahkan ke layar utama”).
          </p>
        </CardContent>
      </Card>
    </PageMotion>
  )
}
