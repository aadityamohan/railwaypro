import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Plus } from 'lucide-react'
import { useAuditLogs, useCurrentUser, useIncidents, useProjects, useTasks, useWorkers } from '@/store'
import { AlertList, useAlerts } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/Button'
import { Empty, PageBar } from '@/components/ui/Page'
import { Schedule, Track } from '@/components/ui/TrackLine'
import { TaskForm } from '@/components/modals/TaskForm'
import { IncidentForm } from '@/components/modals/IncidentForm'
import { useFirstRun } from '@/hooks/useFirstRun'
import { byNeed, safeDays } from '@/lib/insights'
import { cn, daysUntil, formatCurrency, formatDateShort, plural } from '@/utils'
import type { Project } from '@/types'

export function DashboardPage() {
  const user = useCurrentUser()
  const projects = useProjects()
  const tasks = useTasks()
  const workers = useWorkers()
  const incidents = useIncidents()
  const logs = useAuditLogs()
  const alerts = useAlerts()
  const [form, setForm] = useState<'task' | 'incident' | null>(null)
  const [shown, setShown] = useState(() => (window.innerWidth < 1280 ? 3 : 6)) // where they stack, leave room for the lines

  const running = projects.filter((p) => p.status !== 'completed').sort(byNeed)
  const onSite = workers.filter((w) => w.status === 'active').length
  const safe = safeDays(incidents)
  const soon = tasks
    .filter((t) => t.status !== 'done' && t.dueDate && daysUntil(t.dueDate) >= 0 && daysUntil(t.dueDate) <= 7)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const used = running.reduce((a, p) => a + p.budgetUsedCr, 0)
  const budget = running.reduce((a, p) => a + p.budgetCr, 0)

  return (
    <>
      <PageBar
        facts={<>
          {workers.length ? `${onSite} of ${plural(workers.length, 'person', 'people')} on site.` : 'Start by adding your projects and your crew.'}
          {budget > 0 && ` ${formatCurrency(used)} of ${formatCurrency(budget)} spent on running work.`}
          {safe !== null && ` Last incident ${safe === 0 ? 'today' : `${plural(safe, 'day')} ago`}.`}
        </>}
      >
        <Button icon={<Plus size={18} />} onClick={() => setForm('task')}>New task</Button>
        <Button variant="secondary" icon={<AlertTriangle size={18} />} onClick={() => setForm('incident')}>Log incident</Button>
      </PageBar>

      <div className="grid items-start gap-5 xl:grid-cols-[300px_1fr]">
        <section className="sheet">
          <h2 className="border-b-2 border-ink px-5 py-3">{alerts.length ? `${alerts.length} need attention` : 'Nothing needs attention'}</h2>
          {alerts.length === 0 && <p className="px-5 py-4 text-muted">No late tasks, overspent projects, missed services or low stock.</p>}
          <AlertList alerts={alerts.slice(0, shown)} />
          {alerts.length > shown && (
            <button onClick={() => setShown(alerts.length)} className="min-h-12 w-full border-t border-rule px-5 text-left font-semibold underline underline-offset-4 hover:bg-ground">
              Show {alerts.length - shown} more
            </button>
          )}
        </section>

        {running.length ? <LineChart projects={running} /> : <Empty>No work is running. Projects you add show here as lines of track.</Empty>}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-2">Due in the next 7 days</h2>
          {soon.length === 0 && <p className="text-muted">Nothing is due this week.</p>}
          <ul>
            {soon.map((t) => (
              <li key={t.id} className="border-t border-rule">
                <Link to={`/tasks?open=${t.id}`} className="flex items-center justify-between gap-4 py-2.5 hover:bg-sheet">
                  <span className="min-w-0">
                    <span className="block font-semibold leading-5">{t.title}</span>
                    <span className="block text-[15px] text-muted">{t.projectName}, {t.assigneeName || 'unassigned'}</span>
                  </span>
                  <span className="flex-none text-[15px]">{daysUntil(t.dueDate) === 0 ? 'Today' : formatDateShort(t.dueDate)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {user?.role !== 'worker' && (
          <section>
            <h2 className="mb-2">What changed</h2>
            {logs.length === 0 && <p className="text-muted">Nothing yet. Work your team records shows here.</p>}
            <ul>
              {logs.slice(0, 5).map((log) => (
                <li key={log.id} className="flex items-center justify-between gap-4 border-t border-rule py-2.5">
                  <span className="min-w-0">
                    <span className="block font-semibold leading-5">{log.details || `${log.action} ${log.entity}`}</span>
                    <span className="block text-[15px] text-muted">{log.userName}</span>
                  </span>
                  <span className="flex-none text-[15px]">{log.timestamp ? formatDateShort(log.timestamp) : 'Just now'}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {form === 'task' && <TaskForm onClose={() => setForm(null)} />}
      {form === 'incident' && <IncidentForm onClose={() => setForm(null)} />}
    </>
  )
}

const DAY = 86_400_000
const row = 'grid grid-cols-[1fr_auto] gap-x-4 px-5 lg:grid-cols-[170px_1fr_150px]'

/**
 * After the control office chart: every line on one calendar, crossed by today.
 * Laid track that stops short of today is behind.
 */
function LineChart({ projects }: { projects: Project[] }) {
  const laying = useFirstRun('dashboard', 900)
  const dated = projects.filter((p) => p.startDate && p.targetDate)
  const now = Date.now()
  const from = Math.min(now - 30 * DAY, ...dated.map((p) => Date.parse(p.startDate)))
  const to = Math.max(now + 30 * DAY, ...dated.map((p) => Date.parse(p.targetDate)))
  const at = (time: number) => ((time - from) / (to - from)) * 100

  const months: Date[] = []
  const step = to - from > 900 * DAY ? 6 : 3
  for (let d = new Date(new Date(from).getFullYear(), 0, 1); d.getTime() < to; d = new Date(d.getFullYear(), d.getMonth() + step, 1)) {
    if (d.getTime() >= from) months.push(d)
  }

  const calendar = (
    <>
      {months.map((m) => <span key={m.getTime()} className="absolute inset-y-0 border-l border-rule" style={{ left: `${at(m.getTime())}%` }} />)}
      <span className="absolute inset-y-0 w-[5px] -translate-x-1/2 border-x border-ink bg-board" style={{ left: `${at(now)}%` }} />
    </>
  )

  return (
    <section className="sheet overflow-hidden">
      <h2 className="border-b-2 border-ink px-5 py-3">Work against time</h2>
      <div className={cn(row, 'text-sm text-muted')} aria-hidden>
        <div className="relative col-span-2 h-12 lg:col-span-1 lg:col-start-2">
          {months.map((m) => {
            const x = at(m.getTime())
            return x < 95 && (
              <span key={m.getTime()} className="absolute top-0.5 -translate-x-1/2 whitespace-nowrap first:translate-x-0" style={{ left: `${x}%` }}>
                {m.toLocaleDateString('en-IN', m.getMonth() === 0 ? { month: 'short', year: 'numeric' } : { month: 'short' })}
              </span>
            )
          })}
          <span className="absolute bottom-0 border border-ink bg-board px-1.5 text-[13px] font-semibold leading-5 text-ink" style={{ left: `${at(now)}%`, transform: `translateX(-${at(now)}%)` }}>
            Today
          </span>
        </div>
      </div>
      <ul className={cn(laying && 'laying')}>
        {projects.map((p, i) => (
          <li key={p.id} style={{ '--line': Math.min(i, 4) } as CSSProperties}>
            <Link to={`/projects?open=${p.id}`} className={cn(row, 'group relative hover:bg-ground')}>
              <span className="z-10 self-center pt-3 lg:py-4">
                <span className="block text-[17px] font-semibold leading-5 group-hover:underline">{p.name}</span>
                <span className="block text-[15px] text-muted">{p.zone}</span>
              </span>
              <span className="z-10 self-center pt-3 text-right lg:order-last lg:py-4">
                <span className="block text-[26px] font-extrabold leading-7">{p.progressPercent}%</span>
                <Schedule project={p} className="text-[15px] leading-5" />
              </span>
              <span className="relative col-span-2 h-14 lg:col-span-1 lg:h-auto lg:min-h-[92px]">
                {calendar}
                {p.startDate && p.targetDate && (
                  <span className="absolute top-1/2 -translate-y-1/2" style={{ left: `${at(Date.parse(p.startDate))}%`, width: `${at(Date.parse(p.targetDate)) - at(Date.parse(p.startDate))}%` }}>
                    <Track project={p} />
                  </span>
                )}
                {Date.parse(p.targetDate) < now && (
                  // running past its target
                  <span className="overrun absolute top-1/2 h-1.5 -translate-y-1/2 bg-stop" style={{ left: `${at(Date.parse(p.targetDate))}%`, width: `${at(now) - at(Date.parse(p.targetDate))}%` }} />
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="border-t border-rule px-5 py-3 text-[15px] text-muted">
        Track is laid as far as the work has got. If it stops short of today, the red stretch is how far behind it is.
      </p>
    </section>
  )
}
