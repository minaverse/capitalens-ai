import * as echarts from 'echarts'
import { useEffect, useRef, useState } from 'react'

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

const PALETTE = ['#d9a40a', '#f4704f', '#2a2822', '#b3a284', '#7d9b76', '#c2703d']
const PALETTE_DARK = ['#ffd23f', '#f4704f', '#f5f0e6', '#b3a284', '#9db894', '#e0955a']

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
  const [dark, setDark] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'),
  )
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

  // Ikuti pergantian tema terang/gelap.
  useEffect(() => {
    const observer = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains('dark')),
    )
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
    return () => observer.disconnect()
  }, [])

  // Perbarui opsi setiap kali data berubah.
  useEffect(() => {
    const fmtY = yAxisFormat ?? compactIdr
    const chartSeries: echarts.SeriesOption[] = []

    if (band) {
      const bandColor = band.color ?? (dark ? '#ffd23f' : '#d9a40a')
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

    const palette = dark ? PALETTE_DARK : PALETTE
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
          color: s.color ?? palette[i % palette.length],
          type: s.dashed ? 'dashed' : 'solid',
        },
        itemStyle: { color: s.color ?? palette[i % palette.length] },
        areaStyle: s.area
          ? { color: s.color ?? palette[i % palette.length], opacity: 0.08 }
          : undefined,
      } as echarts.SeriesOption)
    })

    const labelColor = dark ? '#b4ac9c' : '#6f6a5e'
    const gridColor = dark ? '#38332b' : '#e9e1d2'
    const option: echarts.EChartsOption = {
      title: title
        ? {
            text: title,
            left: 0,
            textStyle: {
              fontSize: 13,
              fontWeight: 700,
              color: dark ? '#f5f0e6' : '#1c1b18',
            },
          }
        : undefined,
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#23211c',
        borderColor: 'transparent',
        textStyle: { color: '#f7f2e7' },
        extraCssText: 'border-radius:16px;box-shadow:0 12px 32px -12px rgb(40 32 16 / .45);',
        axisPointer: { lineStyle: { color: gridColor } },
        valueFormatter: (v) => (typeof v === 'number' ? fullIdr(v) : String(v ?? '')),
      },
      legend: {
        top: title ? 24 : 0,
        type: 'scroll',
        icon: 'roundRect',
        itemWidth: 18,
        itemHeight: 10,
        itemGap: 14,
        textStyle: { color: labelColor, fontSize: 11 },
      },
      grid: { left: 8, right: 30, top: title ? 60 : 46, bottom: 8, containLabel: true },
      xAxis: {
        type: 'category',
        data: xLabels,
        boundaryGap: false,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { hideOverlap: true, color: labelColor },
      },
      yAxis: {
        type: 'value',
        name: yAxisLabel,
        nameTextStyle: { color: labelColor },
        splitLine: { lineStyle: { color: gridColor, type: 'dashed' } },
        axisLabel: { formatter: (v: number) => fmtY(v), color: labelColor },
      },
      series: chartSeries,
    }
    optionRef.current = option
    chartRef.current?.setOption(option, true)
  }, [xLabels, series, band, title, yAxisLabel, yAxisFormat, dark])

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
