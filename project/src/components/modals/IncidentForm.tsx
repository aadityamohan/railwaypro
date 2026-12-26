import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { createIncident } from '@/lib/firestore'
import { useCurrentUser, useProjects } from '@/store'
import { localDate, statusOptions } from '@/utils'

const TYPES: [string, string][] = [
  ['near_miss', 'Near miss'], ['injury', 'Injury'], ['equipment_damage', 'Equipment damage'],
  ['environmental', 'Environmental'], ['fire', 'Fire'], ['other', 'Other'],
]

const now = () => `${localDate()}T${new Date().toTimeString().slice(0, 5)}`

export function IncidentForm({ onClose }: { onClose: () => void }) {
  const user = useCurrentUser()!
  const projects = useProjects()
  const [form, setForm] = useState({ type: 'near_miss', severity: 'medium', zone: '', projectId: '', description: '', occurredAt: now() })
  const field = (key: keyof typeof form) => ({
    value: form[key], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })

  async function run() {
    await createIncident({ ...form, reportedBy: user.name }, user)
    return 'Incident logged'
  }

  return (
    <Dialog title="Log an incident" onClose={onClose} submit={{ label: 'Log incident', run }}>
      <div className="grid grid-cols-2 gap-4">
        <Select label="What kind" options={TYPES} {...field('type')} />
        <Select label="How serious" options={statusOptions('low', 'medium', 'high', 'critical')} {...field('severity')} />
      </div>
      <Textarea label="What happened" rows={4} required {...field('description')} />
      <Input label="Zone" placeholder="e.g. Zone 3" required {...field('zone')} />
      <Select label="Project" options={[['', 'Not tied to a project'], ...projects.map((p): [string, string] => [p.id, p.name])]} {...field('projectId')} />
      <Input label="When" type="datetime-local" required max={now()} {...field('occurredAt')} />
    </Dialog>
  )
}
