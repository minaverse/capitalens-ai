/**
 * Tests for ErrorBoundary — the last-resort fallback when a page
 * fails to render. Without it, one uncaught render error blanks
 * the whole app.
 */
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ErrorBoundary } from '../ErrorBoundary'

// React 19 `act` needs the act environment flag in jsdom.
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true

function Boom(): never {
  throw new Error('boom')
}

describe('ErrorBoundary', () => {
  let container: HTMLDivElement | null = null
  let root: Root | null = null

  afterEach(() => {
    if (root) {
      act(() => {
        root?.unmount()
      })
      root = null
    }
    container?.remove()
    container = null
    vi.restoreAllMocks()
  })

  function render(children: React.ReactNode): void {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    // React logs the caught error to console.error; silence it here.
    vi.spyOn(console, 'error').mockImplementation(() => {})
    act(() => {
      root?.render(children)
    })
  }

  it('menampilkan halaman kesalahan saat anaknya error, bukan layar kosong', () => {
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    )
    expect(container?.textContent).toContain('Terjadi kesalahan')
    expect(container?.textContent).toContain('Muat ulang halaman')
  })

  it('menampilkan anaknya bila tidak ada error', () => {
    render(
      <ErrorBoundary>
        <p>Halo</p>
      </ErrorBoundary>,
    )
    expect(container?.textContent).toContain('Halo')
    expect(container?.textContent).not.toContain('Terjadi kesalahan')
  })
})
