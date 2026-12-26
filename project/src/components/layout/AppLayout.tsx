import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AlertTriangle, Bell, CheckSquare, Home, LogOut, Menu, Route, ShieldCheck, WifiOff } from 'lucide-react'
import { useCurrentUser, useEquipment, useInventory, useLoaded, useProjects, useTasks } from '@/store'
import { useRealtimeData } from '@/hooks/useRealtimeData'
import { getAlerts, type Alert } from '@/lib/insights'
import { signOut } from '@/services/auth.service'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { cn, humanize } from '@/utils'

/** Every page, in line order. Station boards in India carry Hindi above English. */
const PAGES = [
  { path: '/', name: 'Dashboard', hindi: 'डैशबोर्ड', icon: Home },
  { path: '/projects', name: 'Projects', hindi: 'परियोजनाएँ', icon: Route },
  { path: '/tasks', name: 'Tasks', hindi: 'कार्य', icon: CheckSquare },
  { path: '/safety', name: 'Safety', hindi: 'सुरक्षा', icon: ShieldCheck },
  { path: '/crew', name: 'Crew', hindi: 'कर्मी दल' },
  { path: '/equipment', name: 'Equipment', hindi: 'उपकरण' },
  { path: '/inventory', name: 'Inventory', hindi: 'सामग्री' },
  { path: '/payments', name: 'Payments', hindi: 'भुगतान' },
  { path: '/reports', name: 'Reports', hindi: 'रिपोर्ट' },
  { path: '/settings', name: 'Settings', hindi: 'सेटिंग' },
]

export function useAlerts(): Alert[] {
  return getAlerts({ projects: useProjects(), tasks: useTasks(), equipment: useEquipment(), inventory: useInventory() })
}

function subscribeOnline(changed: () => void) {
  window.addEventListener('online', changed)
  window.addEventListener('offline', changed)
  return () => {
    window.removeEventListener('online', changed)
    window.removeEventListener('offline', changed)
  }
}

export function AppLayout() {
  useRealtimeData()
  const { pathname } = useLocation()
  const loaded = useLoaded()
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine)
  const alerts = useAlerts()
  const [open, setOpen] = useState<'menu' | 'alerts' | null>(null)
  const page = PAGES.find((p) => p.path === pathname) ?? PAGES[0]
  const inMore = !page.icon

  useEffect(() => {
    document.title = `${page.name} | RailBuild Pro`
    window.scrollTo(0, 0)
  }, [page])

  return (
    <div className="lg:grid lg:grid-cols-[232px_1fr] print:block">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-sheet focus:p-3">Skip to content</a>

      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-rule bg-sheet lg:flex print:hidden">
        <Link to="/" className="flex h-[92px] flex-none items-center border-b-[3px] border-ink bg-ink px-6 text-2xl font-extrabold leading-none text-board">
          RailBuild Pro
        </Link>
        <nav aria-label="Pages" className="flex-1 py-5"><RouteMap /></nav>
        <Account />
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center border-b-[3px] border-ink bg-board pl-4 pr-2 lg:h-[92px] lg:px-8 print:hidden">
          <h1 className="min-w-0 flex-1 font-extrabold leading-none">
            <span lang="hi" className="block text-[15px] font-semibold leading-5 lg:text-xl lg:leading-7">{page.hindi}</span>
            <span className="block text-[26px] leading-7 lg:text-[40px] lg:leading-10">{page.name}</span>
          </h1>
          <button
            onClick={() => setOpen('alerts')}
            aria-label={alerts.length ? `${alerts.length} things need attention` : 'Nothing needs attention'}
            className="flex h-12 min-w-12 items-center justify-center gap-1.5 rounded px-2.5 hover:bg-ink hover:text-board"
          >
            <Bell size={24} />
            {alerts.length > 0 && <span className="text-xl font-extrabold leading-none">{alerts.length}</span>}
          </button>
        </header>

        {!online && (
          <p role="status" className="flex items-center gap-2 bg-ink px-4 py-2 text-[15px] text-white lg:px-8 print:hidden">
            <WifiOff size={18} className="flex-none text-board" />
            No signal. Your changes are saved here and will sync by themselves.
          </p>
        )}

        <main id="content" className="mx-auto max-w-[1240px] px-4 pb-28 pt-5 lg:px-8 lg:pb-12 print:p-0">
          {loaded ? <Outlet /> : <p role="status" className="py-16 text-center text-muted">Getting your sites…</p>}
        </main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t-2 border-ink bg-sheet pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
        {PAGES.filter((p) => p.icon).map(({ path, name, icon: Icon }) => (
          <NavLink key={path} to={path} end className={({ isActive }) => cn('tab', isActive && 'tab-on')}>
            {Icon && <Icon size={22} />}
            {path === '/' ? 'Home' : name}
          </NavLink>
        ))}
        <button onClick={() => setOpen('menu')} aria-haspopup="dialog" className={cn('tab', inMore && 'tab-on')}>
          <Menu size={22} />
          More
        </button>
      </nav>

      {open === 'menu' && (
        <Dialog title="All pages" onClose={() => setOpen(null)}>
          <nav aria-label="Pages" className="-mx-5" onClick={() => setOpen(null)}><RouteMap /></nav>
          <div className="-mx-5 -mb-4"><Account /></div>
        </Dialog>
      )}
      {open === 'alerts' && (
        <Dialog title={alerts.length ? `${alerts.length} need attention` : 'Nothing needs attention'} placement="side" onClose={() => setOpen(null)}>
          {alerts.length ? (
            <div className="-mx-5 -my-4" onClick={() => setOpen(null)}><AlertList alerts={alerts} /></div>
          ) : (
            <p className="text-muted">No late tasks, overspent projects, missed services or low stock.</p>
          )}
        </Dialog>
      )}
    </div>
  )
}

/** Navigation as a route map: one line, a stop per page, the board on the stop you are at */
function RouteMap() {
  const { pathname } = useLocation()
  const stop = Math.max(0, PAGES.findIndex((p) => p.path === pathname))
  return (
    <ul className="relative before:absolute before:bottom-6 before:left-[31px] before:top-6 before:w-[3px] before:bg-ink">
      {/* the train: one row tall, moved whole rows down the line */}
      <li role="presentation" className="train pointer-events-none absolute left-6 top-0 z-20 flex h-12 items-center lg:h-11" style={{ transform: `translateY(${stop * 100}%)` }}>
        <span className="h-[17px] w-[17px] rounded-full bg-ink" />
      </li>
      {PAGES.map(({ path, name }) => (
        <li key={path}>
          <NavLink to={path} end className="group relative flex min-h-12 items-center pl-6 pr-4 text-[17px] font-semibold lg:min-h-11">
            <span className="z-10 mr-3 h-[17px] w-[17px] flex-none rounded-full border-[3px] border-ink bg-sheet group-hover:bg-ink" />
            <span className="flex-1 rounded px-2 py-1.5 leading-5 group-hover:bg-ground group-aria-[current=page]:bg-board">{name}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  )
}

function Account() {
  const user = useCurrentUser()
  if (!user) return null
  return (
    <div className="flex items-center gap-2 border-t border-rule py-3 pl-6 pr-3">
      <p className="min-w-0 flex-1 text-[15px] leading-5">
        <span className="block truncate font-semibold">{user.name}</span>
        <span className="block truncate text-sm text-muted">{humanize(user.role)}, {user.companyName}</span>
      </p>
      <button onClick={() => signOut()} aria-label="Sign out" title="Sign out" className="grid h-11 w-11 flex-none place-items-center rounded hover:bg-ground">
        <LogOut size={20} />
      </button>
    </div>
  )
}

export function AlertList({ alerts }: { alerts: Alert[] }) {
  return (
    <ul>
      {alerts.map((a) => (
        <li key={a.id} className="border-b border-rule last:border-0">
          <Link to={a.path} className="flex gap-3 px-5 py-3 hover:bg-ground">
            <AlertTriangle size={20} className={cn('mt-0.5 flex-none', a.level === 'danger' ? 'text-stop' : 'text-caution')} />
            <span className="min-w-0">
              <span className="block font-semibold leading-5">{a.title}</span>
              <span className={cn('block text-[15px]', a.level === 'danger' ? 'text-stop' : 'text-caution')}>{a.detail}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
