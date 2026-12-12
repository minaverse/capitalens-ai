import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { NotFoundPage } from '../NotFoundPage'

describe('NotFoundPage', () => {
  it('menjelaskan halaman tidak ditemukan dan menawarkan jalan pulang', () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    )
    expect(html).toContain('Halaman tidak ditemukan')
    expect(html).toContain('Kembali ke halaman utama')
    expect(html).toContain('href="/"')
  })
})
