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
      <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{title}</h1>
      <p className="mt-1.5 text-sm text-muted-foreground md:text-base">{description}</p>
    </div>
  )
}

/** Kartu statistik kecil: label + nilai besar + keterangan. */
export function StatCard({
  label,
  value,
  hint,
  accent,
  tone = 'default',
}: {
  label: string
  value: string
  hint?: string
  accent?: boolean
  /** 'dark' = kartu charcoal kontras, 'beige' = permukaan beige. */
  tone?: 'default' | 'dark' | 'beige'
}) {
  const dark = tone === 'dark'
  return (
    <Card
      className={
        dark
          ? 'border-transparent bg-charcoal text-cream dark:bg-card dark:text-card-foreground'
          : tone === 'beige'
            ? 'border-transparent bg-beige'
            : undefined
      }
    >
      <CardHeader className="pb-2">
        <CardTitle
          className={`text-sm font-semibold ${
            dark ? 'text-cream/60 dark:text-muted-foreground' : 'text-muted-foreground'
          }`}
        >
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div
          className={`text-xl font-extrabold tracking-tight md:text-2xl ${
            accent ? 'text-accent' : dark ? 'text-sun dark:text-foreground' : ''
          }`}
        >
          {value}
        </div>
        {hint ? (
          <p
            className={`mt-1 text-xs ${
              dark ? 'text-cream/60 dark:text-muted-foreground' : 'text-muted-foreground'
            }`}
          >
            {hint}
          </p>
        ) : null}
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
      <Label htmlFor={id} className="text-sm font-semibold">{label}</Label>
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
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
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
          className={prefix ? 'pl-12' : undefined}
        />
      </div>
    </Field>
  )
}

/**
 * Banner label wajib (FINANCIAL_METHODOLOGY §20): setiap angka yang
 * ditampilkan adalah simulasi/ilustrasi, bukan jaminan hasil.
 */
export function DisclaimerBanner({ label = 'Simulasi' }: { label?: string }) {
  return (
    <div className="rounded-3xl border border-sun/60 bg-sun/25 px-5 py-3.5 text-sm dark:bg-sun/10">
      <span className="font-semibold">{label}.</span> Berdasarkan perkiraan — bukan
      jaminan hasil, bukan saran investasi.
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
