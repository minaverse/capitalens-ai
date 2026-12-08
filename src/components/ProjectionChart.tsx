import * as echarts from 'echarts'
import { useEffect, useRef } from 'react'

export interface ChartSeries {
  name: string
  /** Nilai per titik sumbu-x; `null` untuk titik kosong. */
  data: (number | null)[]
  color?: string
  /** Isi area di bawah garis. */
  area?: boolean
  dashed?: boolean
}

export interface ChartBand {
  name: string
  lower: number[]
  upper: number[]
  color?: string
}

export interface ProjectionChartProps {
  /** Label sumbu-x (mis. "Tahun 1" … atau tanggal). */
  xLabels: string[]
  series: ChartSeries[]
  /** Pita persentil (mis. p10–p90 Monte Carlo) di belakang garis utama. */
  band?: ChartBand
  height?: number
  /** Label sumbu-y, mis. "Rupiah". */
  yAxisLabel?: string
  /** Format angka sumbu-y; default ringkas Indonesia (Rp10 jt). */
  yAxisFormat?: (v: number) => string
  /** Judul kecil di atas grafik (opsional). */
  title?: string
  testId?: string
}

const PALETTE = ['#1d4e89', '#059669', '#d97706', '#0284c7', '#7c3aed', '#db2777']

function compactIdr(v: number): string {
  if (Math.abs(v) >= 1_000_000_000) return `Rp${(v / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`
  if (Math.abs(v) >= 1_000_000) return `Rp${(v / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
  if (Math.abs(v) >= 1_000) return `Rp${(v / 1_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })} rb`
  return `Rp${Math.round(v).toLocaleString('id-ID')}`
}

function fullIdr(v: number): string {
  return `Rp${Math.round(v).toLocaleString('id-ID')}`
}

/**
 * Satu komponen grafik ECharts untuk seluruh aplikasi (simulator,
 * perbandingan, backtest, Monte Carlo). ECharts di-init di `useEffect`,
 * di-dispose saat unmount, dan mengikuti ukuran container via
 * ResizeObserver — tidak ada grafik inline di halaman.
 */
export function ProjectionChart({
  xLabels,
  series,
  band,
  height = 320,
  yAxisLabel,
  yAxisFormat,
  title,
  testId = 'projection-chart',
}: ProjectionChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)
  const optionRef = useRef<echarts.EChartsOption | null>(null)

  // Init sekali + dispose saat unmount; resize mengikuti container.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const chart = echarts.init(el)
    chartRef.current = chart
    const ro = new ResizeObserver(() => chart.resize())
    ro.observe(el)
    if (optionRef.current) chart.setOption(optionRef.current, true)
    return () => {
      ro.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  // Perbarui opsi setiap kali data berubah.
  useEffect(() => {
    const fmtY = yAxisFormat ?? compactIdr
    const chartSeries: echarts.SeriesOption[] = []

    if (band) {
      const bandColor = band.color ?? '#1d4e89'
      chartSeries.push({
        name: `${band.name} (bawah)`,
        type: 'line',
        data: band.lower,
        stack: 'band',
        symbol: 'none',
        lineStyle: { opacity: 0 },
        itemStyle: { opacity: 0 },
        tooltip: { show: false },
      } as echarts.SeriesOption)
      chartSeries.push({
        name: band.name,
        type: 'line',
        data: band.upper.map((u, i) => u - band.lower[i]),
        stack: 'band',
        symbol: 'none',
        lineStyle: { opacity: 0 },
        itemStyle: { opacity: 0 },
        areaStyle: { color: bandColor, opacity: 0.14 },
        tooltip: { show: false },
      } as echarts.SeriesOption)
    }

    series.forEach((s, i) => {
      chartSeries.push({
        name: s.name,
        type: 'line',
        data: s.data,
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: xLabels.length <= 24,
        lineStyle: {
          width: 2.5,
          color: s.color ?? PALETTE[i % PALETTE.length],
          type: s.dashed ? 'dashed' : 'solid',
        },
        itemStyle: { color: s.color ?? PALETTE[i % PALETTE.length] },
        areaStyle: s.area
          ? { color: s.color ?? PALETTE[i % PALETTE.length], opacity: 0.08 }
          : undefined,
      } as echarts.SeriesOption)
    })

    const option: echarts.EChartsOption = {
      title: title
        ? { text: title, left: 0, textStyle: { fontSize: 13, fontWeight: 600 } }
        : undefined,
      tooltip: {
        trigger: 'axis',
        valueFormatter: (v) => (typeof v === 'number' ? fullIdr(v) : String(v ?? '')),
      },
      legend: { top: title ? 24 : 0, type: 'scroll' },
      grid: { left: 8, right: 12, top: title ? 56 : 36, bottom: 8, containLabel: true },
      xAxis: {
        type: 'category',
        data: xLabels,
        boundaryGap: false,
        axisLabel: { hideOverlap: true },
      },
      yAxis: {
        type: 'value',
        name: yAxisLabel,
        axisLabel: { formatter: (v: number) => fmtY(v) },
      },
      series: chartSeries,
    }
    optionRef.current = option
    chartRef.current?.setOption(option, true)
  }, [xLabels, series, band, title, yAxisLabel, yAxisFormat])

  return (
    <div
      ref={containerRef}
      data-testid={testId}
      role="img"
      aria-label={title ?? 'Grafik proyeksi'}
      style={{ width: '100%', height }}
    />
  )
}
