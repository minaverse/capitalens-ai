import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Input } from './ui/input'
import { Label } from './ui/label'

/** Animasi masuk halaman yang konsisten (framer-motion, halus). */
export function PageMotion({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {children}
    </motion.div>
  )
}

export function PageHeader({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
      <p className="mt-1 text-sm text-muted-foreground md:text-base">{description}</p>
    </div>
  )
}

/** Kartu statistik kecil: label + nilai besar + keterangan. */
export function StatCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string
  value: string
  hint?: string
  accent?: boolean
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className={`text-xl font-bold tracking-tight md:text-2xl ${
            accent ? 'text-accent' : ''
          }`}
        >
          {value}
        </div>
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  )
}

/** Label + input angka + keterangan, dipakai di semua formulir kalkulator. */
export function Field({
  id,
  label,
  hint,
  children,
}: {
  id: string
  label: string
  hint?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

/** Input angka yang aman: string kosong / bukan angka -> fallback. */
export function NumberField({
  id,
  label,
  value,
  onChange,
  hint,
  min,
  max,
  step,
  prefix,
}: {
  id: string
  label: string
  value: number
  onChange: (v: number) => void
  hint?: string
  min?: number
  max?: number
  step?: number
  prefix?: string
}) {
  return (
    <Field id={id} label={label} hint={hint}>
      <div className="relative">
        {prefix ? (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
            {prefix}
          </span>
        ) : null}
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? String(value) : ''}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const v = Number(e.target.value)
            onChange(Number.isFinite(v) ? v : 0)
          }}
          className={prefix ? 'pl-11' : undefined}
        />
      </div>
    </Field>
  )
}

/**
 * Banner label wajib (FINANCIAL_METHODOLOGY §20): setiap angka yang
 * ditampilkan adalah simulasi/ilustrasi, bukan jaminan hasil.
 */
export function DisclaimerBanner({ label = 'Simulasi (asumsi)' }: { label?: string }) {
  return (
    <div className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
      <span className="font-semibold">Label: {label}.</span>{' '}
      Angka di halaman ini adalah ilustrasi berdasarkan asumsi yang kamu pilih — bukan
      proyeksi yang dijamin, bukan data historis, dan bukan saran atau rekomendasi
      investasi.
    </div>
  )
}

/** Unduh teks sebagai file (dipakai ekspor JSON/CSV/PDF). */
export function downloadText(filename: string, text: string, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
