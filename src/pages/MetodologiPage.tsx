import { DisclaimerBanner, PageHeader, PageMotion } from '../components/finance-ui'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'

const SECTIONS: { title: string; body: string[]; formula?: string }[] = [
  {
    title: '1. Bunga majemuk & nilai masa depan',
    body: [
      'Nilai masa depan setoran awal: FV = P × (1 + r/m)^(m×t), dengan r return tahunan, m frekuensi compounding per tahun, t tenor tahun.',
      'Nilai masa depan setoran berkala memakai anuitas DUE: setiap setoran bulanan diinvestasikan di awal bulan, lalu tumbuh selama bulan itu. FV = PMT × [((1+r)^n − 1)/r] × (1+r).',
      'Semua perhitungan uang memakai Decimal.js agar tidak ada galat pembulatan biner.',
    ],
    formula: 'FV = P(1 + r/m)^(m·t)  ·  setoran bulanan di awal bulan (annuity due)',
  },
  {
    title: '2. Proyeksi pertumbuhan tahunan (projectGrowth)',
    body: [
      'Simulasi berjalan per bulan: (1) tambah setoran bulanan, (2) pertumbuhan = saldo × return/12, (3) dividen = saldo × yield/12, (4) pajak = tarif × maks(0, pertumbuhan + dividen) — hanya atas keuntungan, tanpa kredit pajak atas kerugian, (5) biaya = saldo setelah tumbuh × fee/12.',
      'Nilai riil = nominal ÷ (1 + inflasi)^tahun — daya beli dalam rupiah hari ini.',
      'Kolom biaya, pajak, dividen, dan total disetor bersifat KUMULATIF sampai akhir tahun tersebut.',
    ],
    formula: 'Riil = Nominal ÷ (1 + inflasi)^tahun',
  },
  {
    title: '3. Inflasi & return riil',
    body: [
      'Return riil = (1 + return nominal) ÷ (1 + inflasi) − 1. Inflasi default 3% per tahun (dapat diubah di Simulator atau Pengaturan).',
      'Semua nilai “riil” di aplikasi memakai rumus ini — bukan sekadar nominal dikurangi inflasi.',
    ],
    formula: 'r_riil = (1 + r_nominal) ÷ (1 + inflasi) − 1',
  },
  {
    title: '4. Deposito & pajak',
    body: [
      'Bunga deposito sederhana: bunga = pokok × suku bunga × (tenor/12). PPh final 20% atas bunga, dibebaskan (0%) bila saldo ≤ Rp7.500.000 (PP 131/2000).',
      'Nilai jatuh tempo yang ditampilkan adalah NETTO setelah pajak.',
    ],
    formula: 'Bunga bersih = pokok × bunga × (tenor/12) × (1 − 20%)',
  },
  {
    title: '5. Obligasi',
    body: [
      'Harga teoretis obligasi = nilai kini seluruh kupon + nilai kini pokok, didiskonto pada yield yang diminta. Bila yield > kupon, harga di bawah par (diskon); bila yield < kupon, harga di atas par (premium).',
    ],
    formula: 'P = Σ kupon/(1+y)^t + pokok/(1+y)^n',
  },
  {
    title: '6. KPR (anuitas)',
    body: [
      'Cicilan bulanan anuitas: PMT = P × r ÷ (1 − (1+r)^−n), r = bunga tahunan/12. Setiap bulan: bunga = saldo × r, pokok = cicilan − bunga. Cicilan terakhir disesuaikan agar saldo akhir tepat Rp0.',
    ],
    formula: 'PMT = P·r ÷ (1 − (1+r)^−n)',
  },
  {
    title: '7. Tujuan keuangan',
    body: [
      'Setoran bulanan yang dibutuhkan untuk mencapai target memakai rumus anuitas due yang sama: setoran = (target − nilai masa depan modal awal) ÷ faktor anuitas. Bila modal awal saja sudah mencapai target, setoran = Rp0.',
    ],
  },
  {
    title: '8. FIRE & penghasilan pasif',
    body: [
      'FIRE number = pengeluaran tahunan ÷ tingkat penarikan (default 4% → 25× pengeluaran tahunan). Aturan 4% adalah patokan umum, BUKAN jaminan.',
      'Waktu menuju FIRE dihitung bulan demi bulan dengan setoran di awal bulan. Penghasilan pasif = pokok × yield asumsi (dividen + kupon + bunga + sewa bersih, sebelum pajak per aset).',
    ],
    formula: 'FIRE number = pengeluaran tahunan ÷ 4%',
  },
  {
    title: '9. Backtest',
    body: [
      'Backtest memakai return BULANAN (standar CAPITALENS). Kurva ekuitas dibangun tanpa lookahead. Total return, CAGR tahunan, max drawdown, dan volatilitas tahunan (simpangan baku return bulanan × √12) dihitung dari deret tersebut.',
      'Label: Historis (backtest) — hasil masa lalu bukan jaminan hasil masa depan.',
    ],
  },
  {
    title: '10. Monte Carlo (GBM)',
    body: [
      'Model Geometric Brownian Motion dengan langkah bulanan: S(t+dt) = S(t) × exp((μ − σ²/2)·dt + σ·√dt·Z), Z ~ Normal(0,1). Setoran bulanan ditambahkan di awal bulan.',
      'RNG memakai mulberry32 + Box-Muller dengan seed tetap (42) — setiap run dapat direproduksi persis. Hasil ditampilkan sebagai persentil p10/p25/p50/p75/p90.',
    ],
    formula: 'S(t+dt) = S(t) · exp((μ − σ²/2)·dt + σ·√dt·Z)',
  },
  {
    title: '11. Properti',
    body: [
      'Nilai properti tahun ke-y = harga × (1 + apresiasi)^y. Sewa tahun ke-y dihitung dari nilai awal tahun itu × rental yield. Arus kas bersih = sewa − biaya tahunan.',
      'Tidak ada feed harga properti live — apresiasi adalah asumsi pengguna.',
    ],
  },
]

const LABELS = [
  {
    label: 'Simulasi (asumsi)',
    desc: 'Angka dihitung dari asumsi yang dipilih pengguna (return, inflasi, biaya, pajak). Bukan data historis, bukan jaminan.',
  },
  {
    label: 'Ilustrasi',
    desc: 'Contoh perhitungan edukasi dengan angka contoh (mis. proyeksi contoh di Dashboard).',
  },
  {
    label: 'Historis (backtest)',
    desc: 'Dihitung dari deret harga yang diimpor/disediakan pengguna. Hasil masa lalu bukan jaminan hasil masa depan.',
  },
  {
    label: 'Proyeksi probabilistik',
    desc: 'Distribusi hasil Monte Carlo (p10–p90) dari ribuan skenario acak dengan seed tetap.',
  },
]

export function MetodologiPage() {
  return (
    <PageMotion>
      <PageHeader
        title="Metodologi"
        description="Rumus, asumsi, dan sumber yang dipakai setiap perhitungan — transparan dan bisa diverifikasi. Semua perhitungan berjalan lokal di perangkatmu."
      />
      <DisclaimerBanner />

      <Card>
        <CardHeader>
          <CardTitle>Aturan pelabelan angka</CardTitle>
          <CardDescription>
            Setiap angka di CAPITALENS AI harus dibaca bersama labelnya.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {LABELS.map((l) => (
              <li key={l.label} className="text-sm">
                <span className="font-semibold">{l.label} — </span>
                <span className="text-muted-foreground">{l.desc}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {SECTIONS.map((s) => (
        <Card key={s.title}>
          <CardHeader>
            <CardTitle className="text-base">{s.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {s.formula ? (
              <p className="rounded-lg bg-muted px-3 py-2 font-mono text-sm">{s.formula}</p>
            ) : null}
            {s.body.map((p) => (
              <p key={p.slice(0, 40)} className="text-sm text-muted-foreground">
                {p}
              </p>
            ))}
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle>Disclaimer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            CAPITALENS AI adalah alat simulasi dan edukasi finansial, bukan penasihat
            investasi dan bukan saran atau rekomendasi untuk membeli atau menjual produk
            keuangan apa pun.
          </p>
          <p>
            Return, inflasi, biaya, dan pajak yang dipakai adalah asumsi — sebagian
            ilustratif dari basis data lokal, sebagian diisi pengguna sendiri. Hasil nyata
            dapat berbeda secara signifikan, termasuk kemungkinan kerugian. Selalu verifikasi
            angka dengan sumber resmi (prospektus, bank, manajer investasi) sebelum mengambil
            keputusan keuangan.
          </p>
        </CardContent>
      </Card>
    </PageMotion>
  )
}
