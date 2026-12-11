import { useEffect, useState } from 'react'
import { Calculator, Scale, ShieldAlert, Target, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getAsset } from '../lib/data/assumptions'
import { formatIDR, formatPct, projectGrowth } from '../lib/finance'
import { listGoals, listSimulations } from '../lib/storage/db'
import { ProjectionChart } from '../components/ProjectionChart'
import { PageHeader, PageMotion, StatCard } from '../components/finance-ui'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'

const QUICK_LINKS = [
  {
    to: '/simulator',
    icon: Calculator,
    title: 'Simulator',
    desc: 'Hitung pertumbuhan uangmu.',
  },
  {
    to: '/perbandingan',
    icon: Scale,
    title: 'Perbandingan',
    desc: 'Bandingkan deposito, SBN, reksa dana, saham, dan emas.',
  },
  {
    to: '/risiko',
    icon: ShieldAlert,
    title: 'Profil Risiko',
    desc: 'Kenali seberapa besar risiko yang cocok untukmu.',
  },
  {
    to: '/tujuan',
    icon: Target,
    title: 'Tujuan Keuangan',
    desc: 'Rencanakan dana pendidikan, rumah, atau pensiun.',
  },
]

export function DashboardPage() {
  const [simCount, setSimCount] = useState<number | null>(null)
  const [goalCount, setGoalCount] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    void listSimulations()
      .then((s) => {
        if (!cancelled) setSimCount(s.length)
      })
      .catch(() => {
        if (!cancelled) setSimCount(0)
      })
    void listGoals()
      .then((g) => {
        if (!cancelled) setGoalCount(g.length)
      })
      .catch(() => {
        if (!cancelled) setGoalCount(0)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Contoh proyeksi cepat: SBN Ritel, skenario basis 6,25%/thn.
  const sampleAsset = getAsset('sbn-ori')
  const samplePoints = projectGrowth({
    principal: 10_000_000,
    monthlyContribution: 1_000_000,
    annualRate: (sampleAsset?.scenarios.base.annualReturn ?? 6.25) / 100,
    years: 10,
    inflationRate: 0.03,
    annualFeeRate: 0,
    taxRate: 0.1,
  })
  const sampleLast = samplePoints[samplePoints.length - 1]

  return (
    <PageMotion>
      <PageHeader
        title="Selamat datang"
        description="Simulasi investasi sederhana untuk Indonesia."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Simulasi tersimpan"
          value={simCount === null ? '…' : String(simCount)}
          hint="Di perangkat ini"
        />
        <StatCard
          label="Tujuan keuangan"
          value={goalCount === null ? '…' : String(goalCount)}
          
        />
        <StatCard
          label="Contoh: SBN 10 thn"
          value={formatIDR(sampleLast.nominal)}
          hint={`Dari total setor ${formatIDR(sampleLast.invested)}`}
          tone="dark"
        />
        <StatCard
          label="Privasi"
          value="Lokal"
          hint="Data tidak keluar dari perangkatmu"
          tone="beige"
        />
      </div>

      <Card className="relative overflow-hidden border-transparent bg-beige">
        {/* Blob organik lembut ala referensi */}
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-28 h-56 w-56 rounded-full bg-sun/55 blur-2xl md:-right-16 md:-top-24 md:h-72 md:w-72 md:bg-sun/70"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-28 right-24 h-44 w-44 rounded-full bg-coral/40 blur-2xl md:right-40 md:h-56 md:w-56 md:bg-coral/50"
        />
        <CardHeader className="relative">
          <CardTitle className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-charcoal text-sun dark:bg-sun dark:text-charcoal">
              <TrendingUp className="h-5 w-5" aria-hidden />
            </span>
            Contoh: SBN Ritel
          </CardTitle>
          <CardDescription>
            Modal Rp10.000.000 + Rp1.000.000/bulan selama 10 tahun, perkiraan imbal
            hasil {formatPct((sampleAsset?.scenarios.base.annualReturn ?? 6.25) / 100)} per
            tahun. Ini simulasi, bukan jaminan hasil.
          </CardDescription>
        </CardHeader>
        <CardContent className="relative">
          <div className="rounded-3xl bg-card/85 p-4 shadow-soft backdrop-blur-sm">
            <ProjectionChart
              xLabels={samplePoints.map((p) => `Tahun ${p.year}`)}
              series={[
                { name: 'Nilai akhir', data: samplePoints.map((p) => p.nominal), area: true },
                { name: 'Daya beli hari ini', data: samplePoints.map((p) => p.real) },
                {
                  name: 'Total disetor',
                  data: samplePoints.map((p) => p.invested),
                  dashed: true,
                },
              ]}
              yAxisLabel="Rupiah"
            />
          </div>
          <div className="mt-4">
            <Button asChild>
              <Link to="/simulator">Coba dengan angkamu sendiri</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_LINKS.map(({ to, icon: Icon, title, desc }) => (
          <Card key={to} className="flex flex-col transition-shadow hover:shadow-lift">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-base">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sun/45 text-foreground">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                {title}
              </CardTitle>
              <CardDescription>{desc}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <Button asChild variant="outline" size="sm">
                <Link to={to}>Buka</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

    </PageMotion>
  )
}
