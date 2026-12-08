/**
 * Tests for format.ts — id-ID locale, Rp prefix, matching the Python
 * oracle's fmt_idr output (e.g. "Rp16.105.100").
 */
import { describe, expect, it } from 'vitest'
import { formatIDR, formatPct } from '../format'

describe('formatIDR', () => {
  it('formats the required vector without a space after Rp', () => {
    expect(formatIDR(16_105_100)).toBe('Rp16.105.100')
  })

  it('formats zero and small amounts', () => {
    expect(formatIDR(0)).toBe('Rp0')
    expect(formatIDR(500)).toBe('Rp500')
  })

  it('rounds to whole rupiah', () => {
    expect(formatIDR(1_000_000.5)).toBe('Rp1.000.001')
    expect(formatIDR(1_000_000.4)).toBe('Rp1.000.000')
  })

  it('handles large amounts', () => {
    expect(formatIDR(1_500_000_000)).toBe('Rp1.500.000.000')
  })
})

describe('formatPct', () => {
  it('formats the real-return vector with 2 digits', () => {
    expect(formatPct(0.0576923)).toBe('5,77%')
  })

  it('defaults to 2 digits', () => {
    expect(formatPct(0.1)).toBe('10,00%')
  })

  it('respects the digits parameter', () => {
    expect(formatPct(0.1, 0)).toBe('10%')
    expect(formatPct(0.08896, 4)).toBe('8,8960%')
  })

  it('handles negative rates', () => {
    expect(formatPct(-0.021)).toBe('-2,10%')
  })
})
