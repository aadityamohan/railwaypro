import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Select } from '@/components/ui/Input'
import { ImageUpload } from '@/components/ui/ImageUpload'
import { createEquipment, updateEquipment } from '@/lib/firestore'
import { uploadImage, equipmentImagePath } from '@/lib/storage'
import { useCurrentUser } from '@/store'
import { localDate, statusOptions } from '@/utils'
import type { Equipment } from '@/types'

const TYPES = ['Track Layer', 'Tamping Machine', 'Rail Grinder', 'Excavator', 'Crane', 'Concrete Mixer', 'Generator', 'Other']

export function EquipmentForm({ existing: e, onClose }: { existing?: Equipment; onClose: () => void }) {
  const user = useCurrentUser()!
  const [photo, setPhoto] = useState<File | null>(null)
  const [form, setForm] = useState({
    name: e?.name ?? '', type: e?.type ?? '', zone: e?.zone ?? '', status: e?.status ?? 'operational',
    hoursToday: e?.hoursToday ?? 0, lastServiceDate: localDate(e?.lastServiceDate ?? ''), nextServiceDate: localDate(e?.nextServiceDate ?? ''),
  })
  const field = (key: keyof typeof form) => ({
    value: form[key], onChange: (ev: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: ev.target.value })),
  })

  async function run() {
    const data = { ...form, name: form.name.trim(), hoursToday: Number(form.hoursToday) }
    let id = e?.id
    if (id) await updateEquipment(id, data, user)
    else id = await createEquipment(data, user)
    if (photo) {
      try {
        await updateEquipment(id, { imageUrl: await uploadImage(photo, equipmentImagePath(id, photo.name)) }, user)
      } catch (err) {
        console.error(err)
        return `${data.name} saved, but the photo did not upload. Open it to try again.`
      }
    }
    return e ? `${data.name} saved` : `${data.name} added`
  }

  return (
    <Dialog title={e?.name ?? 'Add equipment'} onClose={onClose} submit={{ label: e ? 'Save' : 'Add equipment', run }}>
      <Input label="Name" placeholder="e.g. Tamping machine TM-04" required {...field('name')} />
      <div className="grid grid-cols-2 gap-4">
        <Select label="Status" options={statusOptions('operational', 'service_due', 'in_repair')} {...field('status')} />
        <Input label="Hours today" type="number" min={0} max={24} step="0.1" required {...field('hoursToday')} />
        <Select label="Type" required options={[['', 'Choose a type'], ...TYPES]} {...field('type')} />
        <Input label="Zone" placeholder="e.g. Zone 3" {...field('zone')} />
        <Input label="Last service" type="date" {...field('lastServiceDate')} />
        <Input label="Next service" type="date" {...field('nextServiceDate')} />
      </div>
      <ImageUpload label="Photo" saved={e?.imageUrl} file={photo} onChange={setPhoto} />
    </Dialog>
  )
}
