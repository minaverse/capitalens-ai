import {
  BarChart3,
  BookOpen,
  Calculator,
  Database,
  FolderOpen,
  LayoutDashboard,
  Lightbulb,
  Moon,
  Scale,
  Settings,
  ShieldAlert,
  Sun,
  Target,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { cn } from '../../lib/utils'
import { Button } from '../ui/button'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/simulator', label: 'Simulator Investasi', icon: Calculator },
  { to: '/perbandingan', label: 'Perbandingan Produk', icon: Scale },
  { to: '/risiko', label: 'Profil Risiko', icon: ShieldAlert },
  { to: '/tujuan', label: 'Tujuan Keuangan', icon: Target },
  { to: '/wawasan', label: 'Wawasan Cerdas', icon: Lightbulb },
  { to: '/simulasi', label: 'Simulasi Tersimpan', icon: FolderOpen },
  { to: '/metodologi', label: 'Metodologi', icon: BookOpen },
  { to: '/sumber-data', label: 'Sumber Data', icon: Database },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
]

function useDarkMode() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    const saved = window.localStorage.getItem('capitalens-theme')
    if (saved) return saved === 'dark'
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    window.localStorage.setItem('capitalens-theme', dark ? 'dark' : 'light')
  }, [dark])

  return { dark, toggle: () => setDark((d) => !d) }
}

export function AppLayout() {
  const { dark, toggle } = useDarkMode()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const nav = (
    <nav className="flex flex-col gap-1 px-3 py-4" aria-label="Navigasi utama">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setSidebarOpen(false)}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:bg-accent/10 hover:text-foreground',
            )
          }
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar — desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-card md:flex">
        <div className="flex items-center gap-2 border-b px-5 py-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <TrendingUp className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-base font-bold leading-none tracking-tight">CAPITALENS AI</p>
            <p className="mt-1 text-xs text-muted-foreground">Simulasi Investasi Indonesia</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <div className="border-t px-5 py-3">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden />
            100% client-side · Tanpa server · Tanpa biaya
          </p>
        </div>
      </aside>

      {/* Sidebar — mobile drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-label="Menu navigasi">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col bg-card shadow-xl">
            <div className="flex items-center gap-2 border-b px-5 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <TrendingUp className="h-5 w-5" aria-hidden />
              </span>
              <p className="text-base font-bold leading-none tracking-tight">CAPITALENS AI</p>
            </div>
            <div className="flex-1 overflow-y-auto">{nav}</div>
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur md:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label="Buka menu"
            onClick={() => setSidebarOpen(true)}
          >
            <LayoutDashboard className="h-5 w-5" aria-hidden />
          </Button>
          <p className="text-sm font-semibold md:hidden">CAPITALENS AI</p>
          <div className="flex-1" />
          <p className="hidden text-xs text-muted-foreground sm:block">
            Data tersimpan lokal di perangkatmu (IndexedDB)
          </p>
          <Button variant="ghost" size="icon" aria-label="Ganti tema" onClick={toggle}>
            {dark ? <Sun className="h-5 w-5" aria-hidden /> : <Moon className="h-5 w-5" aria-hidden />}
          </Button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-6">
          <Outlet />
        </main>

        <footer className="border-t px-4 py-4 text-center text-xs text-muted-foreground md:px-6">
          CAPITALENS AI · Simulasi &amp; edukasi investasi — bukan saran keuangan. Semua
          perhitungan berjalan di perangkatmu.
        </footer>
      </div>
    </div>
  )
}
