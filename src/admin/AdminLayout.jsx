import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Target, History, BookOpen, CalendarDays, FolderKanban, Settings, LogOut } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { ToastProvider } from './ToastContext.jsx'

const navigation = [
  { label: 'Dashboard', path: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Goals', path: '/admin/goals', icon: Target },
  { label: 'Journey', path: '/admin/journey', icon: History },
  { label: 'Events', path: '/admin/events', icon: CalendarDays },
  { label: 'Projects', path: '/admin/projects', icon: FolderKanban },
  { label: 'Journal', path: '/admin/journal', icon: BookOpen },
  { label: 'Settings', path: '/admin/settings', icon: Settings },
]

function AdminLayoutContent() {
  const navigate = useNavigate()

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="min-h-screen min-w-0 text-white md:flex">
      <aside className="min-w-0 border-b border-neutral-800 bg-[#101212] md:fixed md:inset-y-0 md:left-0 md:flex md:w-56 md:flex-col md:border-b-0 md:border-r">
        <div className="border-b border-neutral-800 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-red-500">
            Career Journal
          </p>
          <h1 className="mt-1.5 text-lg font-semibold">Admin Workspace</h1>
        </div>

        <nav className="grid grid-cols-2 gap-1 p-2 sm:grid-cols-3 md:flex md:flex-1 md:flex-col md:overflow-y-auto">
          {navigation.map(({ label, path, icon: Icon, end }) => (
            <NavLink
              key={path}
              to={path}
              end={end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded px-3 py-2.5 text-sm transition ${
                  isActive
                    ? 'bg-red-600/10 text-red-400'
                    : 'text-neutral-400 hover:bg-neutral-800 hover:text-white'
                }`
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-neutral-800 p-3 md:block">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded px-3 py-3 text-sm text-neutral-400 transition hover:bg-neutral-800 hover:text-white"
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-w-0 w-full flex-1 md:ml-56">
        <header className="flex min-w-0 items-center justify-between gap-3 border-b border-neutral-800 px-3 py-3 sm:px-5 md:px-6">
          <p className="text-xs uppercase tracking-[0.2em] text-neutral-500">
            Management
          </p>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-neutral-400 hover:text-white md:hidden"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </header>

        <main className="min-w-0 p-3 sm:p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}


export default function AdminLayout() {
  return (
    <ToastProvider>
      <AdminLayoutContent />
    </ToastProvider>
  )
}
