import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus } from 'lucide-react'
import { useCan, useCurrentUser, useProjects, useRetailers, useTasks } from '@/store'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Segmented } from '@/components/ui/Input'
import { DeleteButton, Empty, PageBar, SearchBox, useOpenItem } from '@/components/ui/Page'
import { Status } from '@/components/ui/Status'
import { Schedule, TrackLine } from '@/components/ui/TrackLine'
import { ProjectForm } from '@/components/modals/ProjectForm'
import { deleteProject } from '@/lib/firestore'
import { balance, byNeed } from '@/lib/insights'
import { cn, daysUntil, formatCurrency, formatDate, humanize, plural, rupees, STATUS } from '@/utils'
import type { Project, ProjectStatus } from '@/types'

const FILTERS = ['all', 'on_track', 'at_risk', 'delayed', 'completed'] as const

export function ProjectsPage() {
  const projects = useProjects()
  const can = useCan()
  const { item, open, close } = useOpenItem(projects)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<ProjectStatus | 'all'>('all')
  const [form, setForm] = useState<{ existing?: Project } | null>(null)

  const q = search.toLowerCase()
  const shown = projects.filter((p) =>
    (filter === 'all' || p.status === filter) && `${p.name} ${p.zone}`.toLowerCase().includes(q))
    .sort(byNeed)
  const running = projects.filter((p) => p.status !== 'completed').length

  return (
    <>
      <PageBar facts={`${plural(running, 'project')} running, ${projects.length - running} completed.`}>
        {can.edit && <Button icon={<Plus size={18} />} onClick={() => setForm({})}>New project</Button>}
      </PageBar>

      <div className="mb-4 flex flex-wrap gap-3">
        <SearchBox label="Search by name or zone" value={search} onChange={setSearch} />
        <Segmented
          label="Show"
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((f) => [f, `${f === 'all' ? 'All' : STATUS[f][0]} ${f === 'all' ? projects.length : projects.filter((p) => p.status === f).length}`])}
        />
      </div>

      {shown.length === 0 && <Empty>{projects.length ? 'No project matches.' : 'No projects yet.'}</Empty>}
      <ul className={cn(shown.length > 0 && 'sheet')}>
        {shown.map((p) => (
          <li key={p.id} className="relative grid gap-x-8 gap-y-3 border-b border-rule px-5 py-5 last:border-0 hover:bg-[#F6F8F7] lg:grid-cols-[230px_1fr_190px] lg:items-center">
            <div className="flex justify-between gap-4 lg:block">
              <p>
                <button onClick={() => open(p.id)} className="text-left text-xl font-semibold leading-6 after:absolute after:inset-0">{p.name}</button>
                <span className="mb-2 block text-[15px] text-muted">{p.zone}, {humanize(p.type).toLowerCase()}</span>
              </p>
              <Status value={p.status} className="self-start" />
            </div>
            <TrackLine project={p} />
            <div className="flex items-end justify-between gap-4 lg:block lg:text-right">
              <p>
                <span className="block text-[32px] font-extrabold leading-8">{p.progressPercent}%</span>
                {p.status !== 'completed' && <Schedule project={p} />}
              </p>
              <Money project={p} className="text-right" />
            </div>
          </li>
        ))}
      </ul>

      {item && !form && <ProjectDetail project={item} onClose={close} onEdit={() => setForm({ existing: item })} />}
      {form && <ProjectForm existing={form.existing} onClose={() => setForm(null)} />}
    </>
  )
}

function Money({ project: p, className }: { project: Project; className?: string }) {
  const over = p.budgetUsedCr - p.budgetCr
  return (
    <p className={cn('text-[15px] leading-5', className)}>
      {formatCurrency(p.budgetUsedCr)} of {formatCurrency(p.budgetCr)}
      {over > 0 && <span className="block font-semibold text-stop">{formatCurrency(over)} over budget</span>}
    </p>
  )
}

function ProjectDetail({ project: p, onClose, onEdit }: { project: Project; onClose: () => void; onEdit: () => void }) {
  const user = useCurrentUser()!
  const can = useCan()
  const tasks = useTasks().filter((t) => t.projectId === p.id)
  const suppliers = useRetailers().filter((r) => r.projectId === p.id)
  const left = suppliers.reduce((sum, r) => sum + Math.max(0, balance(r)), 0)

  return (
    <Dialog title={p.name} placement="side" onClose={onClose}>
      <div className="flex items-center justify-between gap-3">
        <Status value={p.status} />
        {can.edit && <Button variant="secondary" icon={<Pencil size={16} />} onClick={onEdit}>Edit</Button>}
      </div>
      <div>
        <p className="mb-1 flex items-baseline justify-between"><span className="text-[40px] font-extrabold leading-10">{p.progressPercent}%</span><Schedule project={p} /></p>
        <TrackLine project={p} />
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 border-t border-rule pt-4 [&>dd]:text-right [&>dt]:text-muted">
        <dt>Zone</dt><dd>{p.zone}</dd>
        <dt>Work</dt><dd>{humanize(p.type)}</dd>
        <dt>Dates</dt><dd>{formatDate(p.startDate)} to {formatDate(p.targetDate)}</dd>
        <dt>Workers</dt><dd>{p.workerCount}</dd>
        <dt>Budget used</dt><dd><Money project={p} /></dd>
      </dl>

      <section className="border-t border-rule pt-4">
        <h2 className="mb-1">{tasks.length ? plural(tasks.length, 'task') : 'No tasks yet'}</h2>
        {tasks.map((t) => {
          const late = t.status !== 'done' && t.dueDate && daysUntil(t.dueDate) < 0
          return (
            <Link key={t.id} to={`/tasks?open=${t.id}`} className="flex min-h-11 items-center justify-between gap-3 border-t border-rule py-2 leading-5 hover:bg-ground">
              <span>{t.title}{late && <span className="block text-[15px] font-semibold text-stop">{plural(-daysUntil(t.dueDate), 'day')} overdue</span>}</span>
              <Status value={t.status} />
            </Link>
          )
        })}
      </section>

      <section className="border-t border-rule pt-4">
        <h2 className="mb-1">{left > 0 ? `${rupees(left)} due to suppliers` : suppliers.length ? 'Suppliers are paid' : 'No suppliers yet'}</h2>
        {suppliers.map((r) => (
          <Link key={r.id} to={`/payments?open=${r.id}`} className="flex min-h-11 items-center justify-between gap-3 border-t border-rule py-2 leading-5 hover:bg-ground">
            <span>{r.name}</span>
            <span>{balance(r) > 0 ? rupees(balance(r)) : balance(r) < 0 ? `${rupees(-balance(r))} overpaid` : 'Paid'}</span>
          </Link>
        ))}
      </section>

      {can.remove && (
        <DeleteButton
          name={p.name}
          note={tasks.length + suppliers.length ? `Its ${plural(tasks.length, 'task')} and ${plural(suppliers.length, 'supplier')} stay in the app.` : ''}
          onDelete={() => deleteProject(p.id, user)}
        />
      )}
    </Dialog>
  )
}
