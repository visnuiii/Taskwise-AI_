import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import {
  BookOpen,
  CheckSquare,
  Cpu,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/context/AuthContext'

interface AppShellProps {
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}

interface NavItem {
  to: string
  label: string
  icon: typeof LayoutDashboard
  badge?: string
  end?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'Tugas & SMART', icon: CheckSquare },
  { to: '/courses', label: 'Mata Kuliah', icon: BookOpen },
  { to: '/ai', label: 'Asisten AI', icon: Cpu, badge: 'Phase 8' },
]

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'TW'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function AppShell({ title, subtitle, actions, children }: AppShellProps) {
  const { user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    setLoggingOut(true)
    await logout()
    setLoggingOut(false)
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#0c1322]">
      <div>
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-600/40 bg-red-950/60 text-red-500">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-white">TaskWise AI</p>
              <p className="text-[11px] text-slate-400">Prioritas Akademik SMART</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-4" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'border border-red-700/50 bg-red-950/40 text-white'
                      : 'border border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 ${
                          isActive ? 'text-red-400' : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <Badge className="border-slate-700/80 bg-slate-900/90 px-1.5 py-0.5 text-[10px] text-slate-400">
                        {item.badge}
                      </Badge>
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="border-t border-slate-800/80 p-4">
        <div className="flex items-center gap-3 rounded-lg border border-slate-800/80 bg-[#111a2e] p-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-red-700/50 bg-red-950/60 text-xs font-semibold text-red-300">
            {getInitials(user?.name ?? 'TW')}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-100">{user?.name ?? '-'}</p>
            <p className="truncate text-xs text-slate-400">{user?.email ?? '-'}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          loading={loggingOut}
          onClick={() => {
            void handleLogout()
          }}
          className="mt-2 w-full justify-start text-slate-300 hover:bg-red-950/40 hover:text-red-300"
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </Button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#060a12] text-[#f1f5f9]">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-800/80 lg:block">
        {sidebarContent}
      </aside>

      {/* Drawer mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] border-r border-slate-800/80 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#060a12]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka menu navigasi"
                className="cursor-pointer rounded-lg border border-slate-800 bg-[#0c1322] p-2 text-slate-300 hover:border-slate-700 hover:text-white lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold tracking-tight text-white sm:text-xl">
                  {title}
                </h1>
                {subtitle && <p className="truncate text-xs text-slate-400 sm:text-sm">{subtitle}</p>}
              </div>
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  )
}
