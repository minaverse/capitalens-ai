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
    title: 'Simulator Investasi',
    desc: 'Hitung pertumbuhan dana dengan asumsi yang transparan.',
  },
  {
    to: '/perbandingan',
    icon: Scale,
    title: 'Perbandingan Produk',
    desc: 'Bandingkan deposito, SBN, reksa dana, saham, dan emas.',
  },
  {
    to: '/risiko',
    icon: ShieldAlert,
    title: 'Profil Risiko',
    desc: 'Kenali toleransi risikomu sebelum memilih produk.',
  },
  {
    to: '/tujuan',
    icon: Target,
    title: 'Tujuan Keuangan',
    desc: 'Rencanakan dana pendidikan, DP rumah, atau pensiun.',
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
        title="Selamat datang di CAPITALENS AI"
        description="Simulasi investasi & kecerdasan finansial Indonesia-first — 100% client-side, data tersimpan lokal, tanpa biaya."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Simulasi tersimpan"
          value={simCount === null ? '…' : String(simCount)}
          hint="Di perangkat ini (IndexedDB)"
        />
        <StatCard
          label="Tujuan keuangan"
          value={goalCount === null ? '…' : String(goalCount)}
          hint="Tujuan yang sedang dilacak"
        />
        <StatCard
          label="Contoh: SBN 10 thn"
          value={formatIDR(sampleLast.nominal)}
          hint={`Dari total setor ${formatIDR(sampleLast.invested)}`}
          accent
        />
        <StatCard
          label="Mode aplikasi"
          value="Zero-Cost First"
          hint="Tanpa backend, tanpa VPS, tanpa DB berbayar"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" aria-hidden />
            Contoh proyeksi — SBN Ritel, skenario basis
          </CardTitle>
          <CardDescription>
            Modal awal Rp10.000.000 + Rp1.000.000/bulan, 10 tahun, imbal hasil asumsi{' '}
            {formatPct((sampleAsset?.scenarios.base.annualReturn ?? 6.25) / 100)} per tahun,
            inflasi 3%, pajak 10%. Label: Simulasi (asumsi) — ilustrasi, bukan jaminan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectionChart
            xLabels={samplePoints.map((p) => `Tahun ${p.year}`)}
            series={[
              { name: 'Nominal', data: samplePoints.map((p) => p.nominal), area: true },
              { name: 'Riil (daya beli)', data: samplePoints.map((p) => p.real) },
              {
                name: 'Total disetor',
                data: samplePoints.map((p) => p.invested),
                dashed: true,
              },
            ]}
            yAxisLabel="Rupiah"
          />
          <div className="mt-4">
            <Button asChild>
              <Link to="/simulator">Coba dengan angkamu sendiri</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_LINKS.map(({ to, icon: Icon, title, desc }) => (
          <Card key={to} className="flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Icon className="h-5 w-5 text-accent" aria-hidden />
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

      <p className="text-xs text-muted-foreground">
        CAPITALENS AI adalah alat simulasi &amp; edukasi — bukan saran keuangan. Semua angka
        adalah ilustrasi berdasarkan asumsi; hasil nyata bisa berbeda.
      </p>
    </PageMotion>
  )
}
