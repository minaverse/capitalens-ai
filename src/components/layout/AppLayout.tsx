import {
  BookOpen,
  Calculator,
  ChevronsLeft,
  ChevronsRight,
  Database,
  FolderOpen,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Moon,
  Scale,
  Settings,
  ShieldAlert,
  Sun,
  Target,
  TrendingUp,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { cn } from '../../lib/utils'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/simulator', label: 'Simulator', icon: Calculator },
  { to: '/perbandingan', label: 'Perbandingan', icon: Scale },
  { to: '/risiko', label: 'Profil Risiko', icon: ShieldAlert },
  { to: '/tujuan', label: 'Tujuan Keuangan', icon: Target },
  { to: '/wawasan', label: 'Wawasan', icon: Lightbulb },
  { to: '/simulasi', label: 'Simulasi Tersimpan', icon: FolderOpen },
  { to: '/metodologi', label: 'Cara Hitung', icon: BookOpen },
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

/** Sidebar desktop bisa dikecilkan jadi rail ikon; preferensi tersimpan. */
function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true
    return window.localStorage.getItem('capitalens-sidebar') !== 'expanded'
  })

  useEffect(() => {
    window.localStorage.setItem(
      'capitalens-sidebar',
      collapsed ? 'collapsed' : 'expanded',
    )
  }, [collapsed])

  return { collapsed, toggle: () => setCollapsed((c) => !c) }
}

function Brand({ expanded }: { expanded: boolean }) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 px-3 pb-2 pt-5',
        expanded ? 'justify-start' : 'justify-center',
      )}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-charcoal text-sun shadow-soft dark:bg-sun dark:text-charcoal">
        <TrendingUp className="h-6 w-6" aria-hidden />
      </span>
      {expanded ? (
        <div className="min-w-0">
          <p className="truncate text-base font-extrabold leading-none tracking-tight">
            CAPITALENS AI
          </p>
          <p className="mt-1 truncate text-xs text-muted-foreground">
            Simulasi Investasi Indonesia
          </p>
        </div>
      ) : null}
    </div>
  )
}

function NavList({
  expanded,
  onNavigate,
}: {
  expanded: boolean
  onNavigate?: () => void
}) {
  return (
    <nav
      className="flex flex-col gap-1.5 px-3 py-3"
      aria-label="Navigasi utama"
    >
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          aria-label={label}
          title={expanded ? undefined : label}
          className={({ isActive }) =>
            cn(
              'flex h-12 items-center text-sm font-semibold transition-all',
              expanded
                ? 'w-full gap-3 rounded-full px-4'
                : 'mx-auto w-12 justify-center rounded-full',
              isActive
                ? 'bg-charcoal text-cream shadow-soft dark:bg-sun dark:text-charcoal'
                : 'text-muted-foreground hover:bg-secondary/80 hover:text-foreground',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={cn(
                  'h-5 w-5 shrink-0',
                  isActive && 'text-sun dark:text-charcoal',
                )}
                aria-hidden
              />
              {expanded ? <span className="truncate">{label}</span> : null}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export function AppLayout() {
  const { dark, toggle } = useDarkMode()
  const { collapsed, toggle: toggleSidebar } = useSidebarCollapsed()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const expanded = !collapsed

  // Drawer mobile terbuka: kunci scroll halaman di belakangnya.
  // Overflow saja yang diubah (tanpa position fixed), jadi posisi
  // scroll halaman tidak lompat saat drawer ditutup.
  useEffect(() => {
    if (!sidebarOpen) return
    const html = document.documentElement
    const { body } = document
    const prev = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverscroll: body.style.overscrollBehavior,
    }
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    html.style.overscrollBehavior = 'none'
    body.style.overscrollBehavior = 'none'
    return () => {
      html.style.overflow = prev.htmlOverflow
      body.style.overflow = prev.bodyOverflow
      html.style.overscrollBehavior = prev.htmlOverscroll
      body.style.overscrollBehavior = prev.bodyOverscroll
    }
  }, [sidebarOpen])

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar — desktop: rail ikon, bisa di-expand */}
      <aside
        className={cn(
          'sticky top-4 ml-4 hidden h-[calc(100vh-2rem)] shrink-0 flex-col self-start overflow-hidden rounded-[2rem] border border-border/60 bg-card shadow-soft transition-[width] duration-300 ease-in-out md:flex',
          expanded ? 'w-64' : 'w-[84px]',
        )}
      >
        <Brand expanded={expanded} />
        <div className="scrollbar-hidden flex-1 overflow-y-auto overflow-x-hidden">
          <NavList expanded={expanded} />
        </div>
        <div className="px-3 pb-4 pt-2">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-expanded={expanded}
            aria-label={expanded ? 'Kecilkan menu' : 'Perbesar menu'}
            title={expanded ? 'Kecilkan menu' : 'Perbesar menu'}
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary/80 text-foreground transition-colors hover:bg-secondary"
          >
            {expanded ? (
              <ChevronsLeft className="h-5 w-5 shrink-0" aria-hidden />
            ) : (
              <ChevronsRight className="h-5 w-5 shrink-0" aria-hidden />
            )}
          </button>
        </div>
      </aside>

      {/* Sidebar — mobile drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 overscroll-none md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
        >
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 bg-charcoal/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="absolute bottom-0 left-0 top-0 flex h-dvh w-[80vw] max-w-80 flex-col overflow-hidden border-r border-border/60 bg-card shadow-lift">
            <div className="relative">
              <Brand expanded />
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setSidebarOpen(false)}
                className="absolute right-4 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-secondary/80 text-foreground"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <div className="scrollbar-hidden min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3">
              <NavList expanded onNavigate={() => setSidebarOpen(false)} />
            </div>
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col px-4 md:px-6">
        {/* Mobile: top bar tersendiri berlatar (seperti SolSafe) agar judul
            halaman tidak pernah tertimpa header. Desktop: header transparan
            seperti sebelumnya. */}
        <header className="sticky top-0 z-40 -mx-4 flex h-16 items-center gap-3 border-b border-border/60 bg-background/95 px-4 backdrop-blur md:top-4 md:mx-0 md:h-14 md:border-b-0 md:bg-transparent md:px-0 md:backdrop-blur-none">
          <button
            type="button"
            aria-label="Buka menu"
            onClick={() => setSidebarOpen(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card shadow-soft md:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-charcoal text-sun shadow-soft dark:bg-sun dark:text-charcoal md:hidden">
            <TrendingUp className="h-5 w-5" aria-hidden />
          </span>
          <p className="truncate text-sm font-extrabold tracking-tight md:hidden">
            CAPITALENS AI
          </p>
          <div className="flex-1" />
          <button
            type="button"
            aria-label="Ganti tema"
            onClick={toggle}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border/60 bg-card shadow-soft transition-colors hover:bg-secondary/70"
          >
            {dark ? (
              <Sun className="h-5 w-5" aria-hidden />
            ) : (
              <Moon className="h-5 w-5" aria-hidden />
            )}
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 py-4 md:py-6">
          <Outlet />
        </main>

        <footer className="px-4 pb-6 pt-2 text-center text-xs text-muted-foreground">
          CAPITALENS AI · Simulasi investasi — bukan saran keuangan.
        </footer>
      </div>
    </div>
  )
}
