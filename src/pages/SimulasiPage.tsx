import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderOpen, Trash2 } from 'lucide-react'
import { deleteSimulation, listSimulations } from '../lib/storage/db'
import type { Simulation } from '../lib/storage/types'
import { DataManager } from '../components/DataManager'
import { PageHeader, PageMotion } from '../components/finance-ui'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { PREFILL_KEY } from './SimulatorPage'

export function SimulasiPage() {
  const navigate = useNavigate()
  const [sims, setSims] = useState<Simulation[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)

  async function refresh() {
    try {
      setSims(await listSimulations())
    } catch {
      setSims([])
    }
  }

  useEffect(() => {
    void refresh()
  }, [])

  async function handleDelete(id: string) {
    await deleteSimulation(id)
    if (selectedId === id) setSelectedId(null)
    setStatus('Simulasi dihapus.')
    await refresh()
  }

  function handleLoad(sim: Simulation) {
    // Handoff via sessionStorage — Simulator membaca & menghapusnya saat mount.
    const params = sim.params as Record<string, unknown>
    const prefill = {
      assetId: sim.assetId,
      principal: params.principal,
      monthlyContribution: params.monthlyContribution,
      years: params.years,
      inflationRate: params.inflationRate,
      annualFeeRate: params.annualFeeRate,
      taxRate: params.taxRate,
      customRatePct:
        typeof params.annualRate === 'number' ? params.annualRate * 100 : undefined,
    }
    try {
      sessionStorage.setItem(PREFILL_KEY, JSON.stringify(prefill))
    } catch {
      // sessionStorage tidak tersedia — tetap navigasi tanpa prefill.
    }
    navigate('/simulator')
  }

  const selected = sims.find((s) => s.id === selectedId)

  return (
    <PageMotion>
      <PageHeader
        title="Simulasi Tersimpan"
        description="Simulasi yang kamu simpan di perangkat ini."
      />
      {status ? (
        <p className="text-sm" role="status">
          {status}
        </p>
      ) : null}

      {sims.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5" aria-hidden />
              Belum ada simulasi tersimpan
            </CardTitle>
            <CardDescription>
Buat simulasi di Simulator, lalu tekan “Simpan simulasi”.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/simulator')}>Buka Simulator</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Daftar simulasi ({sims.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {sims.map((s) => (
                  <li
                    key={s.id}
                    className={`rounded-3xl border p-4 ${selectedId === s.id ? 'border-charcoal bg-sun/20 dark:border-sun dark:bg-sun/10' : ''}`}
                  >
                    <button
                      type="button"
                      className="w-full text-left"
                      onClick={() => setSelectedId(s.id)}
                    >
                      <span className="block font-medium">{s.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {new Date(s.createdAt).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </button>
                    <span className="mt-2 flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleLoad(s)}>
                        Buka di Simulator
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void handleDelete(s.id)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden /> Hapus
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Detail simulasi</CardTitle>
            </CardHeader>
            <CardContent>
              {selected ? (
                <div className="space-y-3 text-sm">
                  <p className="font-medium">{selected.name}</p>
                  <div>
                    <p className="font-medium text-muted-foreground">Angka yang dipakai</p>
                    <pre className="mt-1 overflow-x-auto rounded-3xl bg-muted/70 p-4 text-xs">
                      {JSON.stringify(selected.params, null, 2)}
                    </pre>
                  </div>
                  <div>
                    <p className="font-medium text-muted-foreground">Hasil</p>
                    <pre className="mt-1 overflow-x-auto rounded-3xl bg-muted/70 p-4 text-xs">
                      {JSON.stringify(selected.result, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Pilih simulasi untuk melihat detailnya.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <DataManager />
    </PageMotion>
  )
}
