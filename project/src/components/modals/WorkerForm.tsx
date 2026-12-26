import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { DeleteButton } from '@/components/ui/Page'
import { Input, Select } from '@/components/ui/Input'
import { createWorker, deleteWorker, updateWorker } from '@/lib/firestore'
import { useCan, useCurrentUser } from '@/store'
import { getInitials, statusOptions } from '@/utils'
import type { Worker } from '@/types'

export function WorkerForm({ existing: w, onClose }: { existing?: Worker; onClose: () => void }) {
  const user = useCurrentUser()!
  const can = useCan()
  const [form, setForm] = useState({
    name: w?.name ?? '', role: w?.role ?? '', zone: w?.zone ?? '', phone: w?.phone ?? '', status: w?.status ?? 'active',
    hoursToday: w?.hoursToday ?? 0, certifications: w?.certifications?.join(', ') ?? '',
  })
  const field = (key: keyof typeof form) => ({
    value: form[key], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })

  async function run() {
    const data = {
      ...form,
      name: form.name.trim(),
      hoursToday: Number(form.hoursToday),
      initials: getInitials(form.name.trim()),
      certifications: form.certifications.split(',').map((c) => c.trim()).filter(Boolean),
    }
    if (w) await updateWorker(w.id, data, user)
    else await createWorker(data, user)
    return w ? `${data.name} saved` : `${data.name} added to the crew`
  }

  const today = (
    <div className="grid grid-cols-2 gap-4">
      <Select label="Today" options={statusOptions('active', 'on_break', 'absent')} {...field('status')} />
      <Input label="Hours today" type="number" min={0} max={24} step="0.5" required {...field('hoursToday')} />
    </div>
  )

  return (
    <Dialog title={w?.name ?? 'Add to crew'} onClose={onClose} submit={{ label: w ? 'Save' : 'Add to crew', run }}>
      {w && today /* what changes daily comes first */}
      <Input label="Full name" required {...field('name')} />
      <div className="grid grid-cols-2 gap-4">
        <Input label="Role" placeholder="e.g. Track foreman" required {...field('role')} />
        <Input label="Zone" placeholder="e.g. Zone 3" {...field('zone')} />
      </div>
      <Input label="Phone" type="tel" placeholder="+91 98100 00000" {...field('phone')} />
      <Input label="Certificates" hint="Separate them with commas" placeholder="e.g. First Aid, Welding" {...field('certifications')} />
      {!w && today}
      {w && can.remove && <DeleteButton name={w.name} note="Their tasks stay." onDelete={() => deleteWorker(w.id, user)} />}
    </Dialog>
  )
}
