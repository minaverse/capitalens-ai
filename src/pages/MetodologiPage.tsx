import { PageHeader, PageMotion } from '../components/finance-ui'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'Pertumbuhan uang',
    body: [
      'Setoran bulanan masuk di awal bulan, lalu ikut tumbuh bersama saldo. Keuntungan tahun sebelumnya ikut menghasilkan keuntungan lagi (bunga berbunga).',
    ],
  },
  {
    title: 'Daya beli (inflasi)',
    body: [
      'Nilai akhir juga ditampilkan dalam daya beli hari ini: nilai akhir dibagi kenaikan harga selama masa investasi. Jadi kamu bisa melihat uangmu benar-benar bertambah atau hanya mengikuti harga.',
    ],
  },
  {
    title: 'Biaya dan pajak',
    body: [
      'Biaya dihitung dari saldo setiap bulan. Pajak hanya dihitung dari keuntungan, bukan dari modalmu.',
      'Deposito: pajak bunga 20%, bebas pajak bila saldo tidak lebih dari Rp7.500.000.',
    ],
  },
  {
    title: 'Obligasi dan KPR',
    body: [
      'Harga obligasi adalah perkiraan dari bunga kupon dan pokok yang akan diterima. Bila imbal hasil yang diminta lebih besar dari kupon, harganya di bawah nilai nominal.',
      'Cicilan KPR tetap setiap bulan: awalnya lebih banyak untuk bunga, lama-lama lebih banyak untuk pokok.',
    ],
  },
  {
    title: 'Target dana dan pensiun',
    body: [
      'Setoran bulanan dihitung agar target tercapai pada waktunya, dengan perkiraan imbal hasil yang kamu pilih.',
      'Target dana pensiun adalah dana yang perlu terkumpul agar pengeluaran tahunanmu tertutup dari hasil investasi. Angka 4% per tahun adalah patokan umum, bukan jaminan.',
    ],
  },
  {
    title: 'Simulasi banyak skenario',
    body: [
      'Komputer mencoba ribuan kemungkinan naik-turun pasar, lalu menampilkan hasil buruk, tengah, dan baik. Ini gambaran rentang hasil, bukan ramalan.',
    ],
  },
  {
    title: 'Data harga lama',
    body: [
      'Bila kamu memasukkan data harga lama, hasilnya dihitung dari data itu. Hasil masa lalu tidak menjamin hasil ke depan.',
    ],
  },
  {
    title: 'Properti',
    body: [
      'Nilai properti dan sewa memakai perkiraan yang kamu masukkan sendiri. Tidak ada data harga properti langsung.',
    ],
  },
]

const LABELS = [
  {
    label: 'Simulasi',
    desc: 'Angka dari perkiraan yang kamu pilih. Bukan jaminan hasil.',
  },
  {
    label: 'Contoh',
    desc: 'Angka contoh untuk mencoba, seperti contoh di halaman utama.',
  },
  {
    label: 'Data lama',
    desc: 'Dihitung dari data harga yang kamu masukkan. Hasil masa lalu bukan jaminan.',
  },
]

export function MetodologiPage() {
  return (
    <PageMotion>
      <PageHeader
        title="Cara Hitung"
        description="Cara angka-angka di aplikasi ini dihitung, dengan bahasa sederhana."
      />

      <Card>
        <CardHeader>
          <CardTitle>Arti label angka</CardTitle>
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
            Ini alat simulasi, bukan saran investasi. Semua angka berdasarkan perkiraan —
            hasil nyata bisa berbeda, termasuk rugi. Periksa angka resmi produknya sebelum
            memutuskan.
          </p>
        </CardContent>
      </Card>
    </PageMotion>
  )
}
