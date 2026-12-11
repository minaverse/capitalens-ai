import { useEffect, useState } from 'react'
import { listRiskAssessments, saveRiskAssessment } from '../lib/storage/db'
import { PageHeader, PageMotion, StatCard } from '../components/finance-ui'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import type { RiskAssessment } from '../lib/storage/types'

interface Question {
  id: string
  text: string
  options: { label: string; score: number }[]
}

const QUESTIONS: Question[] = [
  {
    id: 'horizon',
    text: 'Berapa lama uang ini bisa tidak kamu pakai?',
    options: [
      { label: 'Kurang dari 1 tahun', score: 1 },
      { label: '1–3 tahun', score: 2 },
      { label: '3–5 tahun', score: 3 },
      { label: 'Lebih dari 5 tahun', score: 4 },
    ],
  },
  {
    id: 'drop',
    text: 'Investasimu turun 20% dalam setahun. Apa yang kamu lakukan?',
    options: [
      { label: 'Jual semuanya agar tidak makin rugi', score: 1 },
      { label: 'Jual sebagian', score: 2 },
      { label: 'Diam saja, tunggu pulih', score: 3 },
      { label: 'Beli lagi karena harganya murah', score: 4 },
    ],
  },
  {
    id: 'goal',
    text: 'Apa tujuan utama investasimu?',
    options: [
      { label: 'Menjaga nilai uang (tidak berkurang)', score: 1 },
      { label: 'Mengalahkan inflasi sedikit', score: 2 },
      { label: 'Tumbuh moderat jangka menengah', score: 3 },
      { label: 'Tumbuh maksimal jangka panjang', score: 4 },
    ],
  },
  {
    id: 'income',
    text: 'Seberapa stabil penghasilanmu saat ini?',
    options: [
      { label: 'Tidak stabil / tidak ada penghasilan tetap', score: 1 },
      { label: 'Cukup stabil, tapi tanpa dana darurat', score: 2 },
      { label: 'Stabil, dana darurat 3 bulan tersedia', score: 3 },
      { label: 'Sangat stabil, dana darurat 6+ bulan tersedia', score: 4 },
    ],
  },
  {
    id: 'experience',
    text: 'Pengalamanmu dengan produk investasi berisiko (saham, reksa dana saham, kripto)?',
    options: [
      { label: 'Belum pernah', score: 1 },
      { label: 'Pernah coba sedikit', score: 2 },
      { label: 'Sudah beberapa tahun', score: 3 },
      { label: 'Sangat berpengalaman', score: 4 },
    ],
  },
  {
    id: 'knowledge',
    text: 'Seberapa paham kamu tentang risiko investasi?',
    options: [
      { label: 'Tidak paham — maunya yang aman saja', score: 1 },
      { label: 'Paham dasarnya', score: 2 },
      { label: 'Paham cukup baik', score: 3 },
      { label: 'Paham mendalam, termasuk naik-turun harga', score: 4 },
    ],
  },
  {
    id: 'loss',
    text: 'Kerugian terbesar yang masih bisa kamu terima dalam setahun?',
    options: [
      { label: 'Tidak mau rugi sama sekali', score: 1 },
      { label: 'Sampai 5%', score: 2 },
      { label: 'Sampai 15%', score: 3 },
      { label: 'Lebih dari 15% demi potensi untung besar', score: 4 },
    ],
  },
  {
    id: 'liquidity',
    text: 'Seberapa cepat kamu butuh uang ini bisa dicairkan?',
    options: [
      { label: 'Harus bisa cair kapan saja', score: 1 },
      { label: 'Dalam hitungan hari', score: 2 },
      { label: 'Dalam hitungan minggu', score: 3 },
      { label: 'Tidak masalah terkunci bertahun-tahun', score: 4 },
    ],
  },
]

const ALLOCATIONS: Record<string, { label: string; mix: { name: string; pct: number }[] }> = {
  Konservatif: {
    label: 'Fokus menjaga uang tetap aman dan mudah diambil.',
    mix: [
      { name: 'Deposito & SBN Ritel', pct: 60 },
      { name: 'Reksa Dana Pasar Uang / Pendapatan Tetap', pct: 30 },
      { name: 'Emas', pct: 10 },
    ],
  },
  Moderat: {
    label: 'Seimbang antara tumbuh dan aman.',
    mix: [
      { name: 'Deposito & SBN Ritel', pct: 35 },
      { name: 'Reksa Dana Campuran / Pendapatan Tetap', pct: 30 },
      { name: 'Saham / Reksa Dana Saham', pct: 25 },
      { name: 'Emas', pct: 10 },
    ],
  },
  Agresif: {
    label: 'Fokus tumbuh jangka panjang, siap menghadapi naik-turun besar.',
    mix: [
      { name: 'Saham / Reksa Dana Saham', pct: 50 },
      { name: 'Reksa Dana Campuran', pct: 20 },
      { name: 'SBN / Pendapatan Tetap', pct: 15 },
      { name: 'Emas & Kripto (porsi kecil)', pct: 15 },
    ],
  },
}

export function RisikoPage() {
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [result, setResult] = useState<{ score: number; profile: string } | null>(null)
  const [history, setHistory] = useState<RiskAssessment[]>([])
  const [saveMsg, setSaveMsg] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void listRiskAssessments()
      .then((rows) => {
        if (!cancelled) setHistory(rows)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  const answeredCount = Object.keys(answers).length
  const allAnswered = answeredCount === QUESTIONS.length

  function compute() {
    const total = QUESTIONS.reduce((sum, q) => sum + (answers[q.id] ?? 0), 0)
    const avg = total / QUESTIONS.length
    const profile = avg < 2 ? 'Konservatif' : avg < 3 ? 'Moderat' : 'Agresif'
    const score = Math.round(avg * 10) / 10
    setResult({ score, profile })
    return { score, profile }
  }

  async function handleSave() {
    const r = result ?? compute()
    try {
      await saveRiskAssessment({ score: r.score, profile: r.profile, answers })
      setSaveMsg(`Profil "${r.profile}" tersimpan di perangkatmu.`)
      const rows = await listRiskAssessments()
      setHistory(rows)
    } catch (e) {
      setSaveMsg(`Gagal menyimpan: ${e instanceof Error ? e.message : 'kesalahan tak dikenal'}`)
    }
  }

  const allocation = result ? ALLOCATIONS[result.profile] : null

  return (
    <PageMotion>
      <PageHeader
        title="Profil Risiko"
        description="Jawab 8 pertanyaan untuk tahu profil risikomu."
      />

      <Card>
        <CardHeader>
          <CardTitle>Kuesioner — {answeredCount}/{QUESTIONS.length} terjawab</CardTitle>
          <CardDescription>Jawab sesuai kondisimu saat ini.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {QUESTIONS.map((q, qi) => (
            <fieldset key={q.id} className="space-y-2">
              <legend className="text-sm font-medium">
                {qi + 1}. {q.text}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt.score
                  return (
                    <label
                      key={opt.label}
                      className={`flex cursor-pointer items-center gap-2 rounded-3xl border p-4 text-sm ${
                        selected ? 'border-charcoal bg-sun/20 dark:border-sun dark:bg-sun/10' : ''
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        checked={selected}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.score }))}
                      />
                      {opt.label}
                    </label>
                  )
                })}
              </div>
            </fieldset>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button onClick={compute} disabled={!allAnswered}>
              Lihat hasil profil risiko
            </Button>
            {result ? (
              <Button variant="outline" onClick={() => void handleSave()}>
                Simpan hasil
              </Button>
            ) : null}
          </div>
          {!allAnswered ? (
            <p className="text-xs text-muted-foreground">
              Jawab semua {QUESTIONS.length} pertanyaan untuk melihat hasil.
            </p>
          ) : null}
          {saveMsg ? (
            <p className="text-sm" role="status">
              {saveMsg}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {result && allocation ? (
        <Card>
          <CardHeader>
            <CardTitle>Profilmu: {result.profile}</CardTitle>
            <CardDescription>
              Skor {result.score} dari 4. {allocation.label}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {allocation.mix.map((m) => (
                <div key={m.name} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{m.name}</span>
                    <span className="font-medium">{m.pct}%</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-sun" style={{ width: `${m.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Contoh pembagian dana, bukan saran pribadi. Sesuaikan dengan tujuan dan
              kondisi keuanganmu.
            </p>
            <StatCard
              label="Skor risiko"
              value={`${result.score} / 4 — ${result.profile}`}
              
            />
          </CardContent>
        </Card>
      ) : null}

      {history.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Riwayat penilaian</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {history.slice(0, 10).map((h) => (
                <li key={h.id} className="flex justify-between border-b pb-2 last:border-0">
                  <span className="font-medium">{h.profile}</span>
                  <span className="text-muted-foreground">
                    Skor {h.score ?? '—'} ·{' '}
                    {new Date(h.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
    </PageMotion>
  )
}
