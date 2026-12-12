import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { ErrorBoundary } from './components/ErrorBoundary'
import { DashboardPage } from './pages/DashboardPage'
import { MetodologiPage } from './pages/MetodologiPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PengaturanPage } from './pages/PengaturanPage'
import { PerbandinganPage } from './pages/PerbandinganPage'
import { RisikoPage } from './pages/RisikoPage'
import { SimulasiPage } from './pages/SimulasiPage'
import { SimulatorPage } from './pages/SimulatorPage'
import { SumberDataPage } from './pages/SumberDataPage'
import { TujuanPage } from './pages/TujuanPage'
import { WawasanPage } from './pages/WawasanPage'

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/simulator" element={<SimulatorPage />} />
          <Route path="/perbandingan" element={<PerbandinganPage />} />
          <Route path="/risiko" element={<RisikoPage />} />
          <Route path="/tujuan" element={<TujuanPage />} />
          <Route path="/wawasan" element={<WawasanPage />} />
          <Route path="/simulasi" element={<SimulasiPage />} />
          <Route path="/metodologi" element={<MetodologiPage />} />
          <Route path="/sumber-data" element={<SumberDataPage />} />
          <Route path="/pengaturan" element={<PengaturanPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
