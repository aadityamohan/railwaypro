import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Select } from '@/components/ui/Input'
import { createProject, updateProject } from '@/lib/firestore'
import { localDate, statusOptions } from '@/utils'
import { useCurrentUser } from '@/store'
import type { Project } from '@/types'

const TYPES: [string, string][] = [
  ['track_laying', 'Track laying'], ['bridgework', 'Bridgework'], ['tunneling', 'Tunnelling'],
  ['electrical', 'Electrical'], ['signaling', 'Signalling'], ['civil', 'Civil works'],
]

export function ProjectForm({ existing: p, onClose }: { existing?: Project; onClose: () => void }) {
  const user = useCurrentUser()!
  const [form, setForm] = useState({
    name: p?.name ?? '', zone: p?.zone ?? '', type: p?.type ?? 'track_laying', status: p?.status ?? 'on_track',
    progressPercent: p?.progressPercent ?? 0, budgetCr: p?.budgetCr ?? 0, budgetUsedCr: p?.budgetUsedCr ?? 0,
    workerCount: p?.workerCount ?? 0, startDate: localDate(p?.startDate ?? ''), targetDate: localDate(p?.targetDate ?? ''),
  })
  const text = (key: keyof typeof form) => ({
    value: form[key], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })
  const number = (key: keyof typeof form) => ({ type: 'number', min: 0, step: 'any', required: true, inputMode: 'decimal' as const, ...text(key) })

  async function run() {
    if (form.startDate && form.targetDate && form.targetDate <= form.startDate) throw new Error('The target date must be after the start date.')
    const data = {
      ...form,
      name: form.name.trim(),
      progressPercent: Number(form.progressPercent), budgetCr: Number(form.budgetCr),
      budgetUsedCr: Number(form.budgetUsedCr), workerCount: Number(form.workerCount),
    }
    if (p) await updateProject(p.id, data, user)
    else await createProject(data, user)
    return p ? 'Project saved' : 'Project created'
  }

  return (
    <Dialog title={p ? `Edit ${p.name}` : 'New project'} onClose={onClose} submit={{ label: p ? 'Save project' : 'Create project', run }}>
      <Input label="Project name" placeholder="e.g. Nagpur–Wardha third line" required {...text('name')} />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Zone" placeholder="e.g. Zone 3" required {...text('zone')} />
        <Select label="Type" options={TYPES} {...text('type')} />
        <Select label="Status" options={statusOptions('on_track', 'at_risk', 'delayed', 'completed')} {...text('status')} />
        <Input label="Work done (%)" {...number('progressPercent')} max={100} />
        <Input label="Start date" type="date" {...text('startDate')} />
        <Input label="Target date" type="date" {...text('targetDate')} />
        <Input label="Budget (₹ Cr)" {...number('budgetCr')} />
        <Input label="Used so far (₹ Cr)" {...number('budgetUsedCr')} />
        <Input label="Workers" {...number('workerCount')} />
      </div>
    </Dialog>
  )
}
