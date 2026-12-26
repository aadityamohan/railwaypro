import { useLayoutEffect, useRef, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useCan, useCurrentUser, useProjects, useTasks } from '@/store'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Segmented, Select } from '@/components/ui/Input'
import { DeleteButton, PageBar, useOpenItem } from '@/components/ui/Page'
import { TaskForm } from '@/components/modals/TaskForm'
import { deleteTask, updateTask } from '@/lib/firestore'
import { cn, daysUntil, formatDate, formatDateShort, humanize, motionOk, plural, STATUS } from '@/utils'
import type { Task, TaskStatus } from '@/types'

const COLUMNS: TaskStatus[] = ['todo', 'in_progress', 'blocked', 'done']

const isLate = (t: Task) => t.status !== 'done' && !!t.dueDate && daysUntil(t.dueDate) < 0

export function TasksPage() {
  const tasks = useTasks()
  const projects = useProjects()
  const user = useCurrentUser()!
  const can = useCan()
  const { item, open, close } = useOpenItem(tasks)
  const [form, setForm] = useState<{ existing?: Task } | null>(null)
  const [column, setColumn] = useState<TaskStatus>('todo') // one at a time on a phone
  const [project, setProject] = useState('')
  const [person, setPerson] = useState('')
  const [onlyLate, setOnlyLate] = useState(false)

  const late = tasks.filter(isLate).length
  const people = [...new Set(tasks.map((t) => t.assigneeName).filter(Boolean))].sort()
  const shown = tasks
    .filter((t) => (!project || t.projectId === project) && (!person || t.assigneeName === person) && (!onlyLate || isLate(t)))
    .sort((a, b) => (a.dueDate || '9').localeCompare(b.dueDate || '9'))
  const inColumn = (c: TaskStatus) => shown.filter((t) => t.status === c)

  // The panel covers the board, so a moved card runs to its new column when the panel closes
  const moved = useRef<{ id: string; from: DOMRect } | null>(null)
  const openId = item?.id
  useLayoutEffect(() => {
    if (openId || !moved.current) return
    const { id, from } = moved.current
    moved.current = null
    const card = document.getElementById(`task-${id}`)
    const to = card?.getBoundingClientRect()
    if (!card || !to?.width || !from.width) return // its column is not on screen, as on a phone
    card.querySelector('button')?.focus({ preventScroll: true }) // the button that opened the panel went with the old card
    if (!motionOk()) return
    card.animate(
      [{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)`, zIndex: 1 }, { transform: 'none', zIndex: 1 }],
      { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)' }
    )
  }, [openId])

  async function move(task: Task, status: TaskStatus) {
    const card = document.getElementById(`task-${task.id}`)
    if (card && moved.current?.id !== task.id) moved.current = { id: task.id, from: card.getBoundingClientRect() }
    try {
      await updateTask(task.id, { status }, user)
      toast.success(`Moved to ${STATUS[status][0].toLowerCase()}`)
    } catch {
      toast.error('Could not move the task. Try again.')
    }
  }

  return (
    <>
      <PageBar facts={<>{plural(tasks.filter((t) => t.status !== 'done').length, 'task')} open.{late > 0 && <span className="font-semibold text-stop"> {late} overdue.</span>}</>}>
        <Button icon={<Plus size={18} />} onClick={() => setForm({})}>New task</Button>
      </PageBar>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:flex lg:items-center">
        <Select label="Project" hideLabel value={project} onChange={(e) => setProject(e.target.value)} options={[['', 'All projects'], ...projects.map((p): [string, string] => [p.id, p.name])]} />
        <Select label="Person" hideLabel value={person} onChange={(e) => setPerson(e.target.value)} options={[['', 'Everyone'], ...people]} />
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 font-semibold">
          <input type="checkbox" checked={onlyLate} onChange={(e) => setOnlyLate(e.target.checked)} className="h-5 w-5 accent-ink" />
          Overdue only
        </label>
      </div>

      <Segmented
        label="Column"
        className="mb-4 !grid grid-cols-4 lg:!hidden [&>label]:min-h-14 [&>label]:flex-col [&>label]:justify-center [&>label]:gap-0 [&>label]:px-1 [&>label]:text-center [&>label]:text-sm [&>label]:leading-4"
        value={column}
        onChange={setColumn}
        options={COLUMNS.map((c) => [c, <><b className="text-lg leading-5">{inColumn(c).length}</b>{STATUS[c][0]}</>])}
      />

      <div className="grid gap-5 lg:grid-cols-4">
        {COLUMNS.map((c) => (
          <section key={c} className={cn('lg:block', c !== column && 'hidden')}>
            <h2 className="mb-3 hidden justify-between border-b-2 border-ink pb-2 lg:flex">{STATUS[c][0]} <span>{inColumn(c).length}</span></h2>
            {inColumn(c).length === 0 && <p className="py-6 text-muted">Nothing {c === 'blocked' ? 'is blocked' : 'here'}.</p>}
            <ul className="flex flex-col gap-2.5">
              {inColumn(c).map((t) => (
                <li key={t.id} id={`task-${t.id}`} className="sheet relative px-4 pb-3 pt-3.5 hover:border-ink">
                  <button onClick={() => open(t.id)} className="text-left text-[17px] font-semibold leading-5 after:absolute after:inset-0">{t.title}</button>
                  <p className="text-[15px] leading-5 text-muted">{t.projectName}</p>
                  <p className="mt-2.5 flex justify-between gap-2 border-t border-rule pt-2 text-[15px] leading-5">
                    <span>{t.assigneeName || 'Unassigned'}</span>
                    {isLate(t)
                      ? <span className="font-semibold text-stop">{plural(-daysUntil(t.dueDate), 'day')} overdue</span>
                      : t.dueDate && <span className="text-muted">{formatDateShort(t.dueDate)}</span>}
                  </p>
                  {t.priority === 'urgent' && t.status !== 'done' && <p className="text-[15px] font-semibold leading-5 text-caution">Urgent</p>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {item && !form && (
        <Dialog title={item.title} placement="side" onClose={close}>
          <Segmented
            label="Move this task to"
            className="!grid grid-cols-2 [&>label]:min-h-14 [&>label]:justify-center"
            value={item.status}
            onChange={(status) => move(item, status)}
            options={COLUMNS.map((c) => [c, STATUS[c][0]])}
          />
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-rule pt-4 [&>dd]:text-right [&>dt]:text-muted">
            <dt>Project</dt><dd>{item.projectName || 'None'}</dd>
            <dt>Who</dt><dd>{item.assigneeName || 'Unassigned'}</dd>
            <dt>Due</dt>
            <dd>
              {item.dueDate ? formatDate(item.dueDate) : 'No date'}
              {isLate(item) && <span className="block font-semibold text-stop">{plural(-daysUntil(item.dueDate), 'day')} overdue</span>}
            </dd>
            <dt>Priority</dt><dd>{humanize(item.priority)}</dd>
            <dt>Kind of work</dt><dd>{humanize(item.category) || 'General'}</dd>
          </dl>
          {item.notes && <p className="whitespace-pre-line border-t border-rule pt-4">{item.notes}</p>}
          {can.edit && <Button variant="secondary" icon={<Pencil size={16} />} onClick={() => setForm({ existing: item })}>Edit task</Button>}
          {can.remove && <DeleteButton name="this task" onDelete={() => deleteTask(item.id, user)} />}
        </Dialog>
      )}
      {form && <TaskForm existing={form.existing} onClose={() => setForm(null)} />}
    </>
  )
}
