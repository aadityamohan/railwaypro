import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { createTask, updateTask } from '@/lib/firestore'
import { localDate } from '@/utils'
import { useCurrentUser, useProjects, useWorkers } from '@/store'
import type { Task } from '@/types'

const CATEGORIES: [string, string][] = [
  ['general', 'General'], ['track', 'Track laying'], ['civil', 'Civil works'], ['electrical', 'Electrical'],
  ['inspection', 'Inspection'], ['safety', 'Safety'],
]

export function TaskForm({ existing: t, onClose }: { existing?: Task; onClose: () => void }) {
  const user = useCurrentUser()!
  const projects = useProjects()
  const workers = useWorkers()
  // Older tasks hold only the name of the person
  const assigned = t?.assigneeId || workers.find((w) => w.name === t?.assigneeName)?.id || ''
  const [form, setForm] = useState({
    title: t?.title ?? '', projectId: t?.projectId ?? '', priority: t?.priority ?? 'medium', assigneeId: assigned,
    dueDate: localDate(t?.dueDate ?? ''), notes: t?.notes ?? '', category: t?.category ?? 'general',
  })
  const field = (key: keyof typeof form) => ({
    value: form[key], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })

  async function run() {
    const data = {
      ...form,
      title: form.title.trim(),
      projectName: projects.find((p) => p.id === form.projectId)?.name ?? t?.projectName ?? '',
      assigneeName: workers.find((w) => w.id === form.assigneeId)?.name ?? (form.assigneeId === assigned ? t?.assigneeName ?? '' : ''),
    }
    if (t) await updateTask(t.id, data, user)
    else await createTask({ ...data, status: 'todo' }, user)
    return t ? 'Task saved' : 'Task added'
  }

  return (
    <Dialog title={t ? 'Edit task' : 'New task'} onClose={onClose} submit={{ label: t ? 'Save task' : 'Add task', run }}>
      <Input label="What needs doing" placeholder="e.g. Lay track km 42 to 47" required {...field('title')} />
      <Select label="Project" required options={[['', 'Choose a project'], ...projects.map((p): [string, string] => [p.id, p.name])]} {...field('projectId')} />
      <Select label="Who" options={[['', 'Unassigned'], ...workers.map((w): [string, string] => [w.id, w.name])]} {...field('assigneeId')} />
      <Input label="Due date" type="date" {...field('dueDate')} />
      <div className="grid grid-cols-2 gap-4">
        <Select label="Priority" options={[['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['urgent', 'Urgent']]} {...field('priority')} />
        <Select label="Kind of work" options={CATEGORIES} {...field('category')} />
      </div>
      <Textarea label="Notes" {...field('notes')} />
    </Dialog>
  )
}
