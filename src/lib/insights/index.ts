/**
 * CAPITALENS AI — Smart Insight Engine (Mode A, rule-based): public API.
 *
 * "Analisis berbasis aturan (rule-based), bukan AI generatif."
 * Default dan satu-satunya mode aktif. Offline, deterministik, tanpa kunci.
 */
export { generateInsights, RULE_BASED_FOOTER } from './rules'
export type {
  Insight,
  InsightInput,
  InsightScenario,
  InsightSeverity,
} from './types'
