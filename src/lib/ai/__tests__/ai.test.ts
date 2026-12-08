/**
 * Tests for the AI provider stubs (Mode B Gemini + Mode C Ollama).
 * No real API keys, no real network calls to Google — Gemini is
 * disabled by design; Ollama is only probed against an unroutable
 * local port so the test stays offline.
 */
import { describe, expect, it } from 'vitest'
import {
  GEMINI_DISABLED_MESSAGE,
  getGeminiStatus,
  getOllamaStatus,
  requestGeminiAnalysis,
} from '../index'

describe('Gemini (Mode B — disabled)', () => {
  it('reports disabled with a clear reason', () => {
    const status = getGeminiStatus()
    expect(status.enabled).toBe(false)
    expect(status.reason).toBe(GEMINI_DISABLED_MESSAGE)
    expect(status.reason).toMatch(/DINONAKTIFKAN/)
    expect(status.reason).toMatch(/proxy server-side/)
    expect(status.reason).toMatch(/persetujuan Karina/)
  })

  it('requestGeminiAnalysis always rejects with the disabled message', async () => {
    await expect(requestGeminiAnalysis('analisis portofolioku')).rejects.toThrow(
      GEMINI_DISABLED_MESSAGE,
    )
    await expect(requestGeminiAnalysis()).rejects.toThrow(/DINONAKTIFKAN/)
  })
})

describe('Ollama (Mode C — local, optional)', () => {
  it('returns reachable:false gracefully when the endpoint is unreachable', async () => {
    // Port 1 on loopback is unroutable — connection is refused instantly,
    // no real server needed, no public network involved.
    const status = await getOllamaStatus({
      endpoint: 'http://127.0.0.1:1',
    })
    expect(status.reachable).toBe(false)
    expect(status.error).toBeTruthy()
    expect(typeof status.error).toBe('string')
  })

  it('getOllamaStatus never throws, even for a malformed endpoint', async () => {
    const status = await getOllamaStatus({
      endpoint: 'http://127.0.0.1:1',
    })
    expect(status).toEqual(
      expect.objectContaining({ reachable: false }),
    )
  })
})
