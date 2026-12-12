/**
 * Tests for the AI provider stubs (Mode B Gemini + Mode C Ollama).
 * No real API keys, no real network calls to Google — Gemini is
 * disabled by design; Ollama is only probed against an unroutable
 * local port so the test stays offline.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  GEMINI_DISABLED_MESSAGE,
  getGeminiStatus,
  getOllamaStatus,
  isValidOllamaEndpoint,
  requestGeminiAnalysis,
  requestOllamaAnalysis,
} from '../index'

describe('Gemini (Mode B — disabled)', () => {
  it('reports disabled with a clear reason', () => {
    const status = getGeminiStatus()
    expect(status.enabled).toBe(false)
    expect(status.reason).toBe(GEMINI_DISABLED_MESSAGE)
    expect(status.reason).toMatch(/tidak aktif/)
    expect(status.reason).toMatch(/kunci API/i)
    expect(status.reason).toMatch(/persetujuan Karina/)
  })

  it('requestGeminiAnalysis always rejects with the disabled message', async () => {
    await expect(requestGeminiAnalysis('analisis portofolioku')).rejects.toThrow(
      GEMINI_DISABLED_MESSAGE,
    )
    await expect(requestGeminiAnalysis()).rejects.toThrow(/tidak aktif/)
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

  it('isValidOllamaEndpoint hanya menerima http/https', () => {
    expect(isValidOllamaEndpoint('http://localhost:11434')).toBe(true)
    expect(isValidOllamaEndpoint('https://ollama.example.com')).toBe(true)
    expect(isValidOllamaEndpoint('javascript:alert(1)')).toBe(false)
    expect(isValidOllamaEndpoint('file:///etc/passwd')).toBe(false)
    expect(isValidOllamaEndpoint('localhost:11434')).toBe(false)
    expect(isValidOllamaEndpoint('')).toBe(false)
    expect(isValidOllamaEndpoint('bukan url')).toBe(false)
  })

  it('endpoint tidak valid ditolak sebelum ada request', async () => {
    const status = await getOllamaStatus({ endpoint: 'javascript:alert(1)' })
    expect(status.reachable).toBe(false)
    expect(status.error).toMatch(/tidak valid/)
    await expect(
      requestOllamaAnalysis({ endpoint: 'file:///etc/passwd' }, 'halo'),
    ).rejects.toThrow(/tidak valid/)
  })
})

describe('Ollama analysis (fetch di-mock, tanpa jaringan)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('meminta analisis ke /api/generate dan mengembalikan teksnya', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith('/api/tags')) {
        return {
          ok: true,
          json: async () => ({ models: [{ name: 'llama3.1' }] }),
        }
      }
      return {
        ok: true,
        json: async () => ({ response: 'Penjelasan singkat.' }),
      }
    })
    vi.stubGlobal('fetch', fetchMock)
    const text = await requestOllamaAnalysis(
      { endpoint: 'http://localhost:11434' },
      'Jelaskan simulasi ini.',
    )
    expect(text).toBe('Penjelasan singkat.')
    const generateCall = fetchMock.mock.calls.find(([url]) =>
      String(url).endsWith('/api/generate'),
    )
    expect(generateCall).toBeTruthy()
  })

  it('menolak bila server menjawab error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })),
    )
    await expect(
      requestOllamaAnalysis(
        { endpoint: 'http://localhost:11434' },
        'halo',
        { model: 'llama3.1' },
      ),
    ).rejects.toThrow(/HTTP 500/)
  })
})
