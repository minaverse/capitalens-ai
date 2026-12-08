import { useEffect, useMemo, useState } from 'react'
import { formatIDR, formatPct, goalRequiredMonthly, projectGrowth } from '../lib/finance'
import { listGoals, saveGoal } from '../lib/storage/db'
import type { Goal } from '../lib/storage/types'
import { ProjectionChart } from '../components/ProjectionChart'
import { DisclaimerBanner, NumberField, PageHeader, PageMotion, StatCard } from '../components/finance-ui'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'

export function TujuanPage() {
  const [name, setName] = useState('Dana pendidikan anak')
  const [target, setTarget] = useState(500_000_000)
  const [years, setYears] = useState(10)
  const [ratePct, setRatePct] = useState(8)
  const [initial, setInitial] = useState(50_000_000)
  const [goals, setGoals] = useState<Goal[]>([])
  const [saveMsg, setSaveMsg] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void listGoals()
      .then((rows) => {
        if (!cancelled) setGoals(rows)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  const safeYears = Math.min(40, Math.max(1, Math.floor(years) || 10))
  const required = useMemo(() => {
    try {
      return goalRequiredMonthly(target, safeYears, ratePct / 100, initial)
    } catch {
      return 0
    }
  }, [target, safeYears, ratePct, initial])

  const points = useMemo(() => {
    try {
      return projectGrowth({
        principal: initial,
        monthlyContribution: required,
        annualRate: ratePct / 100,
        years: safeYears,
        inflationRate: 0,
      })
    } catch {
      return []
    }
  }, [initial, required, ratePct, safeYears])

  async function handleSave() {
    const targetDate = new Date()
    targetDate.setFullYear(targetDate.getFullYear() + safeYears)
    try {
      await saveGoal({
        name: name.trim() || 'Tujuan keuangan',
        targetAmount: target,
        currentAmount: initial,
        targetDate: targetDate.toISOString().slice(0, 10),
      })
      setSaveMsg(`Tujuan "${name.trim() || 'Tujuan keuangan'}" tersimpan.`)
      setGoals(await listGoals())
    } catch (e) {
      setSaveMsg(`Gagal menyimpan: ${e instanceof Error ? e.message : 'kesalahan tak dikenal'}`)
    }
  }

  return (
    <PageMotion>
      <PageHeader
        title="Tujuan Keuangan"
        description="Tetapkan tujuan — dana pendidikan, DP rumah, dana pensiun — hitung setoran bulanan yang dibutuhkan, dan lacak progresnya dari waktu ke waktu."
      />
      <DisclaimerBanner />

      <Card>
        <CardHeader>
          <CardTitle>Perencana tujuan</CardTitle>
          <CardDescription>
            Setoran bulanan dihitung dengan asumsi imbal hasil tetap (annuity due — setoran
            di awal bulan). Angka ini adalah ilustrasi, bukan janji.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="goalName">Nama tujuan</Label>
            <Input
              id="goalName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="cth. Dana pendidikan anak"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <NumberField id="goalTarget" label="Target dana (Rp)" value={target} onChange={setTarget} min={0} prefix="Rp" />
            <NumberField id="goalYears" label="Jangka waktu (tahun)" value={years} onChange={setYears} min={1} max={40} />
            <NumberField id="goalRate" label="Imbal hasil asumsi (% per tahun)" value={ratePct} onChange={setRatePct} step={0.5} />
            <NumberField id="goalInitial" label="Dana yang sudah terkumpul (Rp)" value={initial} onChange={setInitial} min={0} prefix="Rp" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Setoran bulanan yang dibutuhkan" value={formatIDR(required)} hint={`${formatPct(ratePct / 100)}/thn selama ${safeYears} tahun`} accent />
            <StatCard label="Target dana" value={formatIDR(target)} />
            <StatCard label="Kekurangan saat ini" value={formatIDR(Math.max(0, target - initial))} hint="Sebelum pertumbuhan investasi" />
          </div>
          {points.length > 0 ? (
            <ProjectionChart
              title="Proyeksi vs target"
              xLabels={points.map((p) => `Tahun ${p.year}`)}
              series={[
                { name: 'Proyeksi dana', data: points.map((p) => p.nominal), area: true },
                { name: 'Target', data: points.map(() => target), dashed: true },
                { name: 'Total disetor', data: points.map((p) => p.invested), dashed: true },
              ]}
              yAxisLabel="Rupiah"
            />
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void handleSave()}>Simpan tujuan</Button>
          </div>
          {saveMsg ? (
            <p className="text-sm" role="status">
              {saveMsg}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {goals.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Tujuan tersimpan</CardTitle>
            <CardDescription>
              Progres = dana terkumpul ÷ target. Perbarui dana terkumpul lewat Simulator
              atau dengan menyimpan ulang tujuan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {goals.map((g) => {
                const pct = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0
                return (
                  <li key={g.id} className="space-y-1 border-b pb-4 last:border-0 last:pb-0">
                    <div className="flex flex-wrap justify-between gap-2 text-sm">
                      <span className="font-medium">{g.name}</span>
                      <span className="text-muted-foreground">
                        {formatIDR(g.currentAmount)} / {formatIDR(g.targetAmount)} ·{' '}
                        {pct.toFixed(1)}%
                        {g.targetDate ? ` · target ${g.targetDate}` : ''}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>
      ) : (
        <p className="text-sm text-muted-foreground">
          Belum ada tujuan tersimpan. Simpan tujuan pertamamu di atas.
        </p>
      )}
    </PageMotion>
  )
}
