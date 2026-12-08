/**
 * CAPITALENS AI — Smart Insight Engine (Mode A — DEFAULT).
 *
 * "Analisis berbasis aturan (rule-based), bukan AI generatif."
 *
 * Mesin wawasan deterministik dan offline: setiap wawasan dihasilkan oleh
 * aturan `if` yang transparan dari angka proyeksi (`projectGrowth`) dan
 * parameter pengguna. Tidak ada LLM, tidak ada kunci API, tidak ada
 * jaringan, tidak ada acak — input yang sama selalu menghasilkan
 * wawasan yang sama.
 *
 * Semua wawasan bersifat EDUKASI: menjelaskan apa arti angka-angka
 * simulasi, bukan saran finansial personal, bukan rekomendasi untuk
 * membeli/menjual instrumen tertentu, dan bukan jaminan hasil.
 * Setiap body wawasan diakhiri `RULE_BASED_FOOTER` agar label ini
 * selalu terlihat di UI.
 */
import { formatIDR, formatPct, goalRequiredMonthly } from '../finance'
import type { Insight, InsightInput } from './types'

/** Penanda wajib di akhir setiap body wawasan. */
export const RULE_BASED_FOOTER =
  'Analisis berbasis aturan (rule-based), bukan AI generatif — ' +
  'bersifat edukasi, bukan saran finansial personal, dan bukan jaminan hasil.'

/** Ambang aturan (didokumentasikan agar mudah diaudit). */
const FEE_SHARE_WARNING = 0.2 // biaya > 20% dari total keuntungan -> peringatan
const FEE_SHARE_ALERT = 0.5 // biaya > 50% dari total keuntungan -> siaga
const TAX_SHARE_WARNING = 0.25 // pajak > 25% dari total keuntungan -> peringatan
const REAL_GAIN_THIN = 0.1 // keuntungan riil < 10% dari total setoran -> tipis
const HIGH_RISK = 4 // riskLevel >= 4 = agresif
const LOW_RISK = 2 // riskLevel <= 2 = konservatif
const SHORT_HORIZON_YEARS = 3 // horizon <= 3 tahun = jangka pendek
const LONG_HORIZON_YEARS = 10 // horizon >= 10 tahun = jangka panjang
const HIGH_RETURN = 0.12 // return >= 12%/tahun = tinggi (butuh risiko sepadan)

function withFooter(text: string): string {
  return `${text} ${RULE_BASED_FOOTER}`
}

function clampRiskLevel(riskLevel: number): number {
  if (!Number.isFinite(riskLevel)) return 3
  return Math.min(5, Math.max(1, Math.round(riskLevel)))
}

/**
 * Hasilkan daftar wawasan dari satu proyeksi.
 * Deterministik: urutan wawasan tetap (ringkasan, inflasi, biaya, pajak,
 * tujuan, risiko, jangka waktu, likuiditas, skenario, diversifikasi,
 * dividen). Jika `points` kosong, kembalikan satu wawasan info.
 */
export function generateInsights(input: InsightInput): Insight[] {
  const { params, points, assetName, goalTarget, scenario } = input
  const riskLevel = clampRiskLevel(input.riskLevel)

  if (points.length === 0) {
    return [
      {
        id: 'no-projection',
        severity: 'info',
        category: 'proyeksi',
        title: 'Belum ada proyeksi untuk dianalisis',
        body: withFooter(
          `Belum ada data proyeksi untuk ${assetName}. Jalankan simulasi terlebih dahulu agar mesin aturan dapat menganalisis angka-angkanya.`,
        ),
      },
    ]
  }

  const insights: Insight[] = []
  const last = points[points.length - 1]
  const years = params.years
  const invested = last.invested
  const nominal = last.nominal
  const real = last.real
  const gain = nominal - invested
  const realGain = real - invested
  const inflationGap = nominal - real
  const inflationRate = params.inflationRate ?? 0
  const annualRate = params.annualRate

  // 1. Ringkasan proyeksi — total setoran vs nilai akhir.
  insights.push({
    id: 'summary',
    severity: gain >= 0 ? 'success' : 'warning',
    category: 'proyeksi',
    title: `Proyeksi ${assetName} selama ${years} tahun`,
    body: withFooter(
      gain >= 0
        ? `Dari total setoran ${formatIDR(invested)}, simulasi memproyeksikan nilai akhir ${formatIDR(nominal)} — keuntungan ${formatIDR(gain)} (${formatPct(invested > 0 ? gain / invested : 0)} dari setoran). Nilai ini memakai asumsi return ${formatPct(annualRate)} per tahun dan BUKAN ramalan: hasil nyata bisa lebih rendah atau lebih tinggi.`
        : `Dari total setoran ${formatIDR(invested)}, simulasi memproyeksikan nilai akhir ${formatIDR(nominal)} — di bawah total setoran sebesar ${formatIDR(-gain)}. Dengan asumsi return ${formatPct(annualRate)} per tahun, proyeksi ini menunjukkan modal bisa menyusut; periksa kembali asumsi return, biaya, dan jangka waktunya.`,
    ),
    metric: formatIDR(nominal),
  })

  // 2. Dampak inflasi — selisih nominal vs riil.
  if (inflationRate > 0) {
    if (realGain <= 0) {
      insights.push({
        id: 'inflation',
        severity: 'alert',
        category: 'inflasi',
        title: 'Daya beli justru menurun setelah inflasi',
        body: withFooter(
          `Nilai nominal akhir ${formatIDR(nominal)} terlihat tumbuh, tetapi setelah dikoreksi inflasi ${formatPct(inflationRate)} per tahun, nilai riilnya hanya ${formatIDR(real)} — ${realGain === 0 ? 'sama dengan' : 'di bawah'} total setoran ${formatIDR(invested)}. Artinya daya beli uangmu tidak bertambah meski nominalnya naik; return ${formatPct(annualRate)} per tahun belum mengalahkan inflasi.`,
        ),
        metric: `-${formatIDR(inflationGap)}`,
      })
    } else if (realGain < REAL_GAIN_THIN * invested) {
      insights.push({
        id: 'inflation',
        severity: 'warning',
        category: 'inflasi',
        title: 'Keuntungan riil tipis setelah inflasi',
        body: withFooter(
          `Inflasi ${formatPct(inflationRate)} per tahun menggerus ${formatIDR(inflationGap)} dari nilai nominal akhir. Keuntungan riil (daya beli) hanya ${formatIDR(realGain)}, yaitu ${formatPct(invested > 0 ? realGain / invested : 0)} dari total setoran. Bandingkan selalu nilai riil, bukan hanya nominal, saat menilai hasil investasi.`,
        ),
        metric: formatIDR(realGain),
      })
    } else {
      insights.push({
        id: 'inflation',
        severity: 'info',
        category: 'inflasi',
        title: 'Return masih di atas inflasi',
        body: withFooter(
          `Setelah dikoreksi inflasi ${formatPct(inflationRate)} per tahun, nilai riil akhir ${formatIDR(real)} tetap di atas total setoran ${formatIDR(invested)} — keuntungan riil ${formatIDR(realGain)}. Inflasi menggerus ${formatIDR(inflationGap)} dari nilai nominal, jadi tetap pantau inflasi dari waktu ke waktu.`,
        ),
        metric: formatIDR(realGain),
      })
    }
  }

  // 3. Dampak biaya — biaya sebagai porsi keuntungan.
  if (last.feesPaid > 0) {
    const feeShare = gain > 0 ? last.feesPaid / gain : 1
    if (feeShare >= FEE_SHARE_ALERT) {
      insights.push({
        id: 'fees',
        severity: 'alert',
        category: 'biaya',
        title: 'Biaya memakan sebagian besar keuntungan',
        body: withFooter(
          `Total biaya yang dibayar selama ${years} tahun mencapai ${formatIDR(last.feesPaid)}, yaitu sekitar ${formatPct(feeShare)} dari keuntungan ${formatIDR(gain)}. Biaya tahunan ${formatPct(params.annualFeeRate ?? 0)} terlihat kecil per tahun, tetapi efeknya berlipat sepanjang waktu — bandingkan biaya antar produk sejenis sebelum memilih.`,
        ),
        metric: formatIDR(last.feesPaid),
      })
    } else if (feeShare >= FEE_SHARE_WARNING) {
      insights.push({
        id: 'fees',
        severity: 'warning',
        category: 'biaya',
        title: 'Biaya cukup besar dibanding keuntungan',
        body: withFooter(
          `Total biaya selama ${years} tahun mencapai ${formatIDR(last.feesPaid)}, sekitar ${formatPct(feeShare)} dari keuntungan ${formatIDR(gain)}. Biaya tahunan ${formatPct(params.annualFeeRate ?? 0)} terasa ringan per tahun, tetapi terakumulasi menjadi jumlah yang berarti — layak dibandingkan dengan alternatif berbiaya lebih rendah.`,
        ),
        metric: formatIDR(last.feesPaid),
      })
    } else {
      insights.push({
        id: 'fees',
        severity: 'info',
        category: 'biaya',
        title: 'Biaya relatif ringan',
        body: withFooter(
          `Total biaya selama ${years} tahun adalah ${formatIDR(last.feesPaid)}, sekitar ${formatPct(feeShare)} dari keuntungan ${formatIDR(gain)}. Pada level ini biaya tidak banyak menggerus hasil, tetapi tetap layak ditinjau berkala karena biaya bisa berubah.`,
        ),
        metric: formatIDR(last.feesPaid),
      })
    }
  } else {
    insights.push({
      id: 'fees',
      severity: 'info',
      category: 'biaya',
      title: 'Tidak ada biaya dalam simulasi ini',
      body: withFooter(
        'Simulasi ini memakai biaya tahunan 0%, jadi tidak ada biaya yang menggerus hasil. Di produk nyata, periksa biaya manajemen, biaya transaksi, dan biaya lain yang mungkin belum masuk simulasi.',
      ),
    })
  }

  // 4. Dampak pajak — pajak sebagai porsi keuntungan.
  if (last.taxPaid > 0) {
    const taxShare = gain > 0 ? last.taxPaid / gain : 1
    if (taxShare >= TAX_SHARE_WARNING) {
      insights.push({
        id: 'tax',
        severity: 'warning',
        category: 'pajak',
        title: 'Pajak mengambil porsi besar dari keuntungan',
        body: withFooter(
          `Total pajak atas keuntungan selama ${years} tahun mencapai ${formatIDR(last.taxPaid)}, sekitar ${formatPct(taxShare)} dari keuntungan ${formatIDR(gain)} (tarif pajak ${formatPct(params.taxRate ?? 0)} atas keuntungan). Ketentuan pajak bisa berbeda antar instrumen dan berubah mengikuti aturan yang berlaku — angka ini hanya ilustrasi berdasarkan tarif yang kamu masukkan.`,
        ),
        metric: formatIDR(last.taxPaid),
      })
    } else {
      insights.push({
        id: 'tax',
        severity: 'info',
        category: 'pajak',
        title: 'Pajak atas keuntungan tercatat',
        body: withFooter(
          `Total pajak atas keuntungan selama ${years} tahun adalah ${formatIDR(last.taxPaid)}, sekitar ${formatPct(taxShare)} dari keuntungan ${formatIDR(gain)} (tarif ${formatPct(params.taxRate ?? 0)}). Pajak dihitung dari keuntungan saja dalam simulasi ini; ketentuan nyata bisa berbeda antar instrumen.`,
        ),
        metric: formatIDR(last.taxPaid),
      })
    }
  }

  // 5. Kesenjangan target (goal funding gap).
  if (goalTarget !== undefined && goalTarget > 0) {
    const shortfall = goalTarget - nominal
    if (shortfall > 0) {
      const requiredMonthly = goalRequiredMonthly(
        goalTarget,
        years,
        annualRate,
        params.principal,
      )
      const extraMonthly = Math.max(
        0,
        requiredMonthly - params.monthlyContribution,
      )
      insights.push({
        id: 'goal-gap',
        severity: 'warning',
        category: 'tujuan',
        title: 'Proyeksi belum mencapai target dana',
        body: withFooter(
          `Target ${formatIDR(goalTarget)} belum tercapai: proyeksi akhir ${formatIDR(nominal)}, masih kurang ${formatIDR(shortfall)}. Dengan asumsi return ${formatPct(annualRate)} per tahun, setoran bulanan perlu sekitar ${formatIDR(requiredMonthly)} (tambahan ${formatIDR(extraMonthly)} dari setoran saat ini ${formatIDR(params.monthlyContribution)}) — atau target bisa dicapai dengan memperpanjang jangka waktu atau menyesuaikan targetnya.`,
        ),
        metric: `-${formatIDR(shortfall)}`,
      })
    } else {
      insights.push({
        id: 'goal-gap',
        severity: 'success',
        category: 'tujuan',
        title: 'Target dana tercapai dalam simulasi',
        body: withFooter(
          `Proyeksi akhir ${formatIDR(nominal)} mencapai target ${formatIDR(goalTarget)} dengan selisih ${formatIDR(-shortfall)}. Ingat, ini hasil simulasi berdasarkan asumsi — hasil nyata tetap bisa berbeda.`,
        ),
        metric: formatIDR(nominal),
      })
    }
  }

  // 6. Risiko vs return.
  if (riskLevel >= HIGH_RISK && annualRate < 0.06) {
    insights.push({
      id: 'risk-return',
      severity: 'warning',
      category: 'risiko',
      title: 'Risiko tinggi, return asumsi justru rendah',
      body: withFooter(
        `Profil risikomu ${riskLevel}/5 (agresif), tetapi asumsi return hanya ${formatPct(annualRate)} per tahun. Umumnya return yang lebih tinggi menuntut risiko yang lebih tinggi — dan sebaliknya, mengambil risiko tinggi tanpa return yang sepadan kurang seimbang. Periksa apakah asumsi return sudah sesuai dengan karakter aset ${assetName}.`,
      ),
      metric: formatPct(annualRate),
    })
  } else if (riskLevel >= HIGH_RISK && annualRate >= HIGH_RETURN) {
    insights.push({
      id: 'risk-return',
      severity: 'info',
      category: 'risiko',
      title: 'Return tinggi sejalan dengan risiko tinggi',
      body: withFooter(
        `Asumsi return ${formatPct(annualRate)} per tahun tergolong tinggi dan profil risikomu ${riskLevel}/5 (agresif). Return setinggi ini biasanya datang bersama fluktuasi yang besar — nilainya bisa turun tajam di tahun-tahun tertentu meski rata-rata jangka panjangnya sesuai asumsi.`,
      ),
      metric: formatPct(annualRate),
    })
  } else if (riskLevel <= LOW_RISK && annualRate < 0.04) {
    insights.push({
      id: 'risk-return',
      severity: 'info',
      category: 'risiko',
      title: 'Profil konservatif dengan return rendah',
      body: withFooter(
        `Profil risikomu ${riskLevel}/5 (konservatif) dan asumsi return ${formatPct(annualRate)} per tahun tergolong rendah. Itu wajar untuk aset yang stabil, tetapi perhatikan juga aturan inflasi di atas: return rendah lebih rentan tergerus inflasi dalam jangka panjang.`,
      ),
      metric: formatPct(annualRate),
    })
  }

  // 7. Jangka waktu (time horizon).
  if (years <= SHORT_HORIZON_YEARS && riskLevel >= 3) {
    insights.push({
      id: 'horizon',
      severity: 'warning',
      category: 'jangka-waktu',
      title: 'Jangka waktu pendek untuk aset berisiko',
      body: withFooter(
        `Jangka waktu hanya ${years} tahun, sedangkan profil risikomu ${riskLevel}/5. Aset dengan fluktuasi besar butuh waktu lebih panjang agar punya kesempatan pulih setelah penurunan. Untuk kebutuhan dana dalam ${years} tahun ke depan, umumnya aset yang lebih stabil lebih cocok — ini pertimbangan umum, bukan rekomendasi untuk aset tertentu.`,
      ),
      metric: `${years} tahun`,
    })
  } else if (years >= LONG_HORIZON_YEARS) {
    insights.push({
      id: 'horizon',
      severity: 'info',
      category: 'jangka-waktu',
      title: 'Jangka panjang memberi ruang bagi compounding',
      body: withFooter(
        `Jangka waktu ${years} tahun memberi waktu bagi bunga berbunga (compounding) untuk bekerja dan bagi fluktuasi jangka pendek untuk merata. Meski begitu, asumsi return ${formatPct(annualRate)} per tahun tetap perlu ditinjau berkala karena kondisi pasar berubah.`,
      ),
      metric: `${years} tahun`,
    })
  }

  // 8. Likuiditas — diturunkan dari profil risiko & skenario (tanpa data
  // kategori aset di kontrak input, komentar dibuat generik).
  if (riskLevel >= HIGH_RISK) {
    insights.push({
      id: 'liquidity',
      severity: 'info',
      category: 'likuiditas',
      title: 'Siapkan dana darurat terpisah dari investasi ini',
      body: withFooter(
        `Dengan profil risiko ${riskLevel}/5, nilai ${assetName} bisa berfluktuasi tajam dan tidak selalu mudah dicairkan pada harga yang diinginkan saat mendesak. Karena itu dana darurat sebaiknya disimpan terpisah di tempat yang mudah diakses dan stabil, agar kamu tidak terpaksa menjual investasi ini di saat nilainya sedang turun.`,
      ),
    })
  } else if (scenario === 'pessimistic') {
    insights.push({
      id: 'liquidity',
      severity: 'info',
      category: 'likuiditas',
      title: 'Dalam skenario pesimis, likuiditas makin penting',
      body: withFooter(
        'Skenario pesimis menggambarkan kondisi pasar yang sulit, saat harga aset bisa turun dan menjual menjadi kurang menguntungkan. Memiliki cadangan dana yang mudah diakses membantu melewati periode seperti itu tanpa harus menjual investasi di harga rendah.',
      ),
    })
  }

  // 9. Sensitivitas skenario.
  if (scenario === 'pessimistic') {
    insights.push({
      id: 'scenario',
      severity: 'warning',
      category: 'skenario',
      title: 'Skenario pesimis: hasil memakai asumsi konservatif',
      body: withFooter(
        `Proyeksi ini memakai skenario pesimis — asumsi return lebih rendah dari skenario dasar. Gunakan angka ini sebagai gambaran "jika keadaan kurang baik", lalu bandingkan dengan skenario dasar dan optimis untuk melihat rentang kemungkinan hasil.`,
      ),
    })
  } else if (scenario === 'optimistic') {
    insights.push({
      id: 'scenario',
      severity: 'info',
      category: 'skenario',
      title: 'Skenario optimis: hasil bisa lebih rendah dari ini',
      body: withFooter(
        'Proyeksi ini memakai skenario optimis — asumsi return lebih tinggi dari skenario dasar. Hasil nyata bisa lebih rendah, jadi jangan jadikan angka optimis sebagai satu-satunya patokan perencanaan.',
      ),
    })
  } else if (scenario === 'base') {
    insights.push({
      id: 'scenario',
      severity: 'info',
      category: 'skenario',
      title: 'Skenario dasar: hasil di tengah rentang asumsi',
      body: withFooter(
        'Proyeksi ini memakai skenario dasar. Coba juga skenario pesimis dan optimis untuk melihat seberapa sensitif hasil terhadap perubahan asumsi return.',
      ),
    })
  }

  // 10. Diversifikasi — panduan edukasi generik.
  insights.push({
    id: 'diversification',
    severity: 'info',
    category: 'diversifikasi',
    title: 'Diversifikasi: jangan bertumpu pada satu aset saja',
    body: withFooter(
      `Simulasi ini hanya memproyeksikan satu aset (${assetName}) dengan satu asumsi return. Dalam praktik umum, menyebar dana ke beberapa jenis aset yang berbeda karakter dapat mengurangi dampak jika satu aset berkinerja buruk — tetapi diversifikasi tidak menghilangkan risiko dan tidak menjamin keuntungan.`,
    ),
  })

  // 11. Dividen — hanya bila ada dividen dalam proyeksi.
  if (last.dividends > 0) {
    insights.push({
      id: 'dividends',
      severity: 'info',
      category: 'dividen',
      title: `Dividen tercatat ${formatIDR(last.dividends)}`,
      body: withFooter(
        params.reinvestDividends === false
          ? `Total dividen ${formatIDR(last.dividends)} dibayarkan keluar (tidak diinvestasikan kembali) dalam simulasi ini. Dividen yang diterima bisa menambah arus kas, tetapi tidak ikut compounding.`
          : `Total dividen ${formatIDR(last.dividends)} diinvestasikan kembali dalam simulasi ini, sehingga ikut menambah pertumbuhan nilai lewat compounding. Perlakuan pajak atas dividen mengikuti tarif pajak yang kamu masukkan.`,
      ),
      metric: formatIDR(last.dividends),
    })
  }

  return insights
}
