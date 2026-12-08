import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ProjectionChart } from '../../components/ProjectionChart'
import { SimulatorPage } from '../SimulatorPage'

describe('ProjectionChart', () => {
  it('renders a chart container with the default test id', () => {
    const html = renderToStaticMarkup(
      <ProjectionChart
        xLabels={['Tahun 1', 'Tahun 2']}
        series={[{ name: 'Nominal', data: [100, 200] }]}
      />,
    )
    expect(html).toContain('data-testid="projection-chart"')
    expect(html).toContain('role="img"')
  })
})

describe('SimulatorPage', () => {
  it('renders the investment inputs and the Monte Carlo section', () => {
    const html = renderToStaticMarkup(<SimulatorPage />)
    expect(html).toContain('Simulator Investasi')
    expect(html).toContain('Modal awal (Rp)')
    expect(html).toContain('Setoran bulanan (Rp)')
    expect(html).toContain('Tenor (tahun)')
    expect(html).toContain('Simulasi Monte Carlo')
    expect(html).toContain('Jalankan Monte Carlo')
    expect(html).toContain('Simpan simulasi')
    expect(html).toContain('Properti')
    expect(html).toContain('Deposito &amp; Obligasi')
    // Hasil default (SBN basis, 10 thn) ikut ter-render.
    expect(html).toContain('Nilai akhir nominal')
    expect(html).toContain('data-testid="projection-chart"')
  })
})
