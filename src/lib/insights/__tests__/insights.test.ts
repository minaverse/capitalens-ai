/**
 * Tests for the Smart Insight Engine (Mode A, rule-based).
 * Insights are derived from `projectGrowth` output — never from an LLM.
 */
import { describe, expect, it } from 'vitest'
import { projectGrowth } from '../../finance'
import type { ProjectionParams } from '../../finance'
import { generateInsights } from '../index'

const BASE_PARAMS: ProjectionParams = {
  principal: 10_000_000,
  monthlyContribution: 1_000_000,
  annualRate: 0.1,
  years: 10,
  inflationRate: 0.03,
  annualFeeRate: 0.005,
  taxRate: 0.1,
}

describe('generateInsights', () => {
  it('returns non-empty, deterministic insights for a normal projection', () => {
    const params = { ...BASE_PARAMS }
    const points = projectGrowth(params)
    const input = {
      params,
      points,
      assetName: 'Reksa Dana Saham',
      riskLevel: 4,
    }
    const first = generateInsights(input)
    const second = generateInsights(input)
    expect(first.length).toBeGreaterThan(0)
    // Deterministic: same input -> identical output.
    expect(second).toEqual(first)
    // Insight bodies stay plain: no repeated footer, no technical jargon.
    for (const insight of first) {
      expect(insight.body).not.toContain('rule-based')
      expect(insight.body).not.toContain('Monte Carlo')
      expect(insight.body.length).toBeGreaterThan(0)
      expect(['success', 'info', 'warning', 'alert']).toContain(
        insight.severity,
      )
      expect(insight.id).toBeTruthy()
      expect(insight.category).toBeTruthy()
      expect(insight.title).toBeTruthy()
    }
    // Summary insight is always first and states invested vs projected.
    expect(first[0].id).toBe('summary')
    expect(first[0].metric).toBeTruthy()
  })

  it('raises an inflation warning/alert when inflation exceeds return', () => {
    const params: ProjectionParams = {
      principal: 10_000_000,
      monthlyContribution: 1_000_000,
      annualRate: 0.03, // return 3%/tahun
      years: 10,
      inflationRate: 0.06, // inflasi 6%/tahun — di atas return
    }
    const points = projectGrowth(params)
    const insights = generateInsights({
      params,
      points,
      assetName: 'Deposito',
      riskLevel: 2,
    })
    const inflation = insights.find((i) => i.id === 'inflation')
    expect(inflation).toBeDefined()
    expect(['warning', 'alert']).toContain(inflation?.severity)
    expect(inflation?.body).toMatch(/inflasi/i)
    expect(inflation?.body).toMatch(/daya beli/i)
  })

  it('raises a goal-gap insight when the target exceeds the projection', () => {
    const params = { ...BASE_PARAMS }
    const points = projectGrowth(params)
    const finalNominal = points[points.length - 1].nominal
    const insights = generateInsights({
      params,
      points,
      assetName: 'Reksa Dana Saham',
      riskLevel: 4,
      goalTarget: finalNominal * 2, // target dua kali lipat proyeksi
    })
    const gap = insights.find((i) => i.id === 'goal-gap')
    expect(gap).toBeDefined()
    expect(['warning', 'alert']).toContain(gap?.severity)
    expect(gap?.body).toMatch(/belum tercapai/i)
    expect(gap?.body).toMatch(/kurang/i)
    // Mentions the extra monthly contribution needed.
    expect(gap?.body).toMatch(/tambah/i)
  })

  it('reports goal success when the projection reaches the target', () => {
    const params = { ...BASE_PARAMS }
    const points = projectGrowth(params)
    const finalNominal = points[points.length - 1].nominal
    const insights = generateInsights({
      params,
      points,
      assetName: 'Reksa Dana Saham',
      riskLevel: 4,
      goalTarget: finalNominal / 2, // target setengah proyeksi
    })
    const gap = insights.find((i) => i.id === 'goal-gap')
    expect(gap).toBeDefined()
    expect(gap?.severity).toBe('success')
  })

  it('raises a fee warning with a high fee rate', () => {
    const params: ProjectionParams = {
      principal: 10_000_000,
      monthlyContribution: 1_000_000,
      annualRate: 0.08,
      years: 10,
      inflationRate: 0.03,
      annualFeeRate: 0.03, // biaya 3%/tahun — tinggi vs return 8%
      taxRate: 0,
    }
    const points = projectGrowth(params)
    const insights = generateInsights({
      params,
      points,
      assetName: 'Reksa Dana Saham',
      riskLevel: 4,
    })
    const fees = insights.find((i) => i.id === 'fees')
    expect(fees).toBeDefined()
    expect(['warning', 'alert']).toContain(fees?.severity)
    expect(fees?.body).toMatch(/biaya/i)
  })

  it('warns on high risk with low return', () => {
    const params: ProjectionParams = {
      principal: 10_000_000,
      monthlyContribution: 500_000,
      annualRate: 0.04,
      years: 5,
      inflationRate: 0.03,
    }
    const points = projectGrowth(params)
    const insights = generateInsights({
      params,
      points,
      assetName: 'Saham Volatil',
      riskLevel: 5,
    })
    const risk = insights.find((i) => i.id === 'risk-return')
    expect(risk).toBeDefined()
    expect(risk?.severity).toBe('warning')
  })

  it('warns on a short horizon with a risky profile', () => {
    const params: ProjectionParams = {
      principal: 5_000_000,
      monthlyContribution: 500_000,
      annualRate: 0.1,
      years: 2,
      inflationRate: 0.03,
    }
    const points = projectGrowth(params)
    const insights = generateInsights({
      params,
      points,
      assetName: 'Saham',
      riskLevel: 4,
    })
    const horizon = insights.find((i) => i.id === 'horizon')
    expect(horizon).toBeDefined()
    expect(horizon?.severity).toBe('warning')
  })

  it('notes the scenario when one is provided', () => {
    const params = { ...BASE_PARAMS }
    const points = projectGrowth(params)
    const insights = generateInsights({
      params,
      points,
      assetName: 'Reksa Dana Saham',
      riskLevel: 3,
      scenario: 'pessimistic',
    })
    const scenario = insights.find((i) => i.id === 'scenario')
    expect(scenario).toBeDefined()
    expect(scenario?.severity).toBe('warning')
    expect(scenario?.body).toMatch(/rendah/i)
  })

  it('always includes the generic diversification note', () => {
    const params = { ...BASE_PARAMS }
    const points = projectGrowth(params)
    const insights = generateInsights({
      params,
      points,
      assetName: 'Reksa Dana Saham',
      riskLevel: 3,
    })
    const div = insights.find((i) => i.id === 'diversification')
    expect(div).toBeDefined()
    expect(div?.severity).toBe('info')
  })

  it('returns a single info insight when there are no projection points', () => {
    const insights = generateInsights({
      params: { ...BASE_PARAMS },
      points: [],
      assetName: 'Reksa Dana Saham',
      riskLevel: 3,
    })
    expect(insights).toHaveLength(1)
    expect(insights[0].id).toBe('no-projection')
    expect(insights[0].severity).toBe('info')
  })
})
