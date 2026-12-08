/**
 * CAPITALENS AI — financial engine: Indonesian formatting.
 *
 * formatIDR matches the Python oracle's `fmt_idr` (e.g. "Rp16.105.100",
 * no space after Rp) using the id-ID locale grouping.
 * formatPct takes a decimal rate (0.0577 -> "5,77%").
 */

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

/** Format a number as Rupiah, e.g. 16105100 -> "Rp16.105.100". */
export function formatIDR(n: number): string {
  // Intl id-ID renders "Rp 16.105.100" (with a space); the CAPITALENS
  // oracle format has no space — strip whitespace to match it.
  return idrFormatter.format(n).replace(/\s/g, '')
}

/** Format a decimal rate as a percent, e.g. 0.057692 -> "5,77%". */
export function formatPct(n: number, digits = 2): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n)
}
