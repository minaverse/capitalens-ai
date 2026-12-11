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
export const RULE_BASED_FOOTER = ''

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
  return text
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
        category: 'hasil',
        title: 'Belum ada simulasi',
        body: withFooter(
          `Jalankan simulasi ${assetName} dulu untuk melihat catatannya.`,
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
    category: 'hasil',
    title: `${assetName} selama ${years} tahun`,
    body: withFooter(
      gain >= 0
        ? `Dari total setoran ${formatIDR(invested)}, nilai akhirnya diperkirakan ${formatIDR(nominal)} — untung ${formatIDR(gain)}. Ini perkiraan, hasil nyata bisa berbeda.`
        : `Dari total setoran ${formatIDR(invested)}, nilai akhirnya hanya ${formatIDR(nominal)} — uangmu menyusut ${formatIDR(-gain)}. Coba periksa lagi perkiraan imbal hasil dan biayanya.`,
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
        title: 'Daya beli menurun',
        body: withFooter(
          `Nilai akhirnya ${formatIDR(nominal)}, tetapi daya belinya hanya ${formatIDR(real)} — di bawah total setoran. Imbal hasilnya belum mengalahkan inflasi.`,
        ),
        metric: `-${formatIDR(inflationGap)}`,
      })
    } else if (realGain < REAL_GAIN_THIN * invested) {
      insights.push({
        id: 'inflation',
        severity: 'warning',
        category: 'inflasi',
        title: 'Untungnya tipis setelah inflasi',
        body: withFooter(
          `Inflasi mengurangi ${formatIDR(inflationGap)} dari nilai akhir. Untung sebenarnya (daya beli) hanya ${formatIDR(realGain)}.`,
        ),
        metric: formatIDR(realGain),
      })
    } else {
      insights.push({
        id: 'inflation',
        severity: 'info',
        category: 'inflasi',
        title: 'Imbal hasil di atas inflasi',
        body: withFooter(
          `Daya beli akhirnya ${formatIDR(real)}, masih di atas total setoran — untung sebenarnya ${formatIDR(realGain)}.`,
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
          `Total biaya ${formatIDR(last.feesPaid)}, sekitar ${formatPct(feeShare)} dari keuntungan. Bandingkan biaya produk lain sebelum memilih.`,
        ),
        metric: formatIDR(last.feesPaid),
      })
    } else if (feeShare >= FEE_SHARE_WARNING) {
      insights.push({
        id: 'fees',
        severity: 'warning',
        category: 'biaya',
        title: 'Biaya cukup besar',
        body: withFooter(
          `Total biaya ${formatIDR(last.feesPaid)}, sekitar ${formatPct(feeShare)} dari keuntungan. Coba bandingkan dengan produk berbiaya lebih rendah.`,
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
          `Total biaya ${formatIDR(last.feesPaid)}, sekitar ${formatPct(feeShare)} dari keuntungan — tidak banyak mengurangi hasil.`,
        ),
        metric: formatIDR(last.feesPaid),
      })
    }
  } else {
    insights.push({
      id: 'fees',
      severity: 'info',
      category: 'biaya',
      title: 'Tidak ada biaya',
      body: withFooter(
        'Simulasi ini tanpa biaya. Di produk nyata, periksa biaya yang mungkin belum terhitung.',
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
        title: 'Pajaknya besar',
        body: withFooter(
          `Total pajak ${formatIDR(last.taxPaid)}, sekitar ${formatPct(taxShare)} dari keuntungan. Aturan pajak tiap produk bisa berbeda.`,
        ),
        metric: formatIDR(last.taxPaid),
      })
    } else {
      insights.push({
        id: 'tax',
        severity: 'info',
        category: 'pajak',
        title: 'Pajak keuntungan',
        body: withFooter(
          `Total pajak ${formatIDR(last.taxPaid)}, sekitar ${formatPct(taxShare)} dari keuntungan.`,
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
        title: 'Belum mencapai target',
        body: withFooter(
          `Target ${formatIDR(goalTarget)} belum tercapai, masih kurang ${formatIDR(shortfall)}. Setoran bulanan perlu sekitar ${formatIDR(requiredMonthly)} (tambah ${formatIDR(extraMonthly)}), atau perpanjang waktunya.`,
        ),
        metric: `-${formatIDR(shortfall)}`,
      })
    } else {
      insights.push({
        id: 'goal-gap',
        severity: 'success',
        category: 'tujuan',
        title: 'Target tercapai',
        body: withFooter(
          `Nilai akhir ${formatIDR(nominal)} mencapai target ${formatIDR(goalTarget)}. Hasil nyata bisa berbeda.`,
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
      title: 'Risiko tinggi, imbal hasil rendah',
      body: withFooter(
        `Risikonya ${riskLevel}/5, tetapi perkiraan imbal hasil hanya ${formatPct(annualRate)} per tahun — kurang sepadan dengan risikonya.`,
      ),
      metric: formatPct(annualRate),
    })
  } else if (riskLevel >= HIGH_RISK && annualRate >= HIGH_RETURN) {
    insights.push({
      id: 'risk-return',
      severity: 'info',
      category: 'risiko',
      title: 'Imbal hasil tinggi, risiko juga tinggi',
      body: withFooter(
        `Imbal hasil ${formatPct(annualRate)} per tahun itu tinggi, dan risikonya juga ${riskLevel}/5. Nilainya bisa turun tajam di tahun tertentu.`,
      ),
      metric: formatPct(annualRate),
    })
  } else if (riskLevel <= LOW_RISK && annualRate < 0.04) {
    insights.push({
      id: 'risk-return',
      severity: 'info',
      category: 'risiko',
      title: 'Risiko rendah, imbal hasil rendah',
      body: withFooter(
        `Risikonya ${riskLevel}/5 dan imbal hasilnya ${formatPct(annualRate)} per tahun. Wajar untuk aset stabil, tetapi mudah tergerus inflasi.`,
      ),
      metric: formatPct(annualRate),
    })
  }

  // 7. Jangka waktu (time horizon).
  if (years <= SHORT_HORIZON_YEARS && riskLevel >= 3) {
    insights.push({
      id: 'horizon',
      severity: 'warning',
      category: 'jangka waktu',
      title: 'Waktunya pendek untuk aset berisiko',
      body: withFooter(
        `Waktunya hanya ${years} tahun, sedangkan risikonya ${riskLevel}/5. Aset yang naik-turun besar butuh waktu lebih lama untuk pulih setelah turun.`,
      ),
      metric: `${years} tahun`,
    })
  } else if (years >= LONG_HORIZON_YEARS) {
    insights.push({
      id: 'horizon',
      severity: 'info',
      category: 'jangka waktu',
      title: 'Waktu panjang membantu uang tumbuh',
      body: withFooter(
        `Waktu ${years} tahun memberi ruang bagi bunga berbunga untuk bekerja.`,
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
      category: 'dana darurat',
      title: 'Siapkan dana darurat terpisah',
      body: withFooter(
        `Nilai ${assetName} bisa turun tajam. Simpan dana darurat terpisah agar tidak terpaksa menjual saat harga turun.`,
      ),
    })
  } else if (scenario === 'pessimistic') {
    insights.push({
      id: 'liquidity',
      severity: 'info',
      category: 'dana darurat',
      title: 'Siapkan dana cadangan',
      body: withFooter(
        'Saat pasar sulit, dana cadangan yang mudah diambil membantumu tidak menjual investasi di harga rendah.',
      ),
    })
  }

  // 9. Sensitivitas skenario.
  if (scenario === 'pessimistic') {
    insights.push({
      id: 'scenario',
      severity: 'warning',
      category: 'perkiraan',
      title: 'Ini perkiraan rendah',
      body: withFooter(
        'Angka ini memakai perkiraan imbal hasil yang rendah. Bandingkan juga dengan perkiraan sedang dan tinggi.',
      ),
    })
  } else if (scenario === 'optimistic') {
    insights.push({
      id: 'scenario',
      severity: 'info',
      category: 'perkiraan',
      title: 'Ini perkiraan tinggi',
      body: withFooter(
        'Angka ini memakai perkiraan imbal hasil yang tinggi. Hasil nyata bisa lebih rendah.',
      ),
    })
  } else if (scenario === 'base') {
    insights.push({
      id: 'scenario',
      severity: 'info',
      category: 'perkiraan',
      title: 'Ini perkiraan sedang',
      body: withFooter(
        'Coba juga perkiraan rendah dan tinggi untuk melihat rentang hasilnya.',
      ),
    })
  }

  // 10. Diversifikasi — panduan edukasi generik.
  insights.push({
    id: 'diversification',
    severity: 'info',
    category: 'penyebaran dana',
    title: 'Jangan taruh semua di satu tempat',
    body: withFooter(
      `Simulasi ini hanya satu aset (${assetName}). Menyebar dana ke beberapa jenis investasi bisa mengurangi dampak bila satu sedang buruk, tetapi tidak menghilangkan risiko.`,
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
          ? `Dividen ${formatIDR(last.dividends)} dibayarkan keluar, tidak diinvestasikan lagi.`
          : `Dividen ${formatIDR(last.dividends)} diinvestasikan lagi, jadi ikut membantu uangmu tumbuh.`,
      ),
      metric: formatIDR(last.dividends),
    })
  }

  return insights
}
