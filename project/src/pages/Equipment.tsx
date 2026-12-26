import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useCan, useCurrentUser, useEquipment } from '@/store'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input } from '@/components/ui/Input'
import { Empty, PageBar, useOpenItem } from '@/components/ui/Page'
import { Status } from '@/components/ui/Status'
import { EquipmentForm } from '@/components/modals/EquipmentForm'
import { updateEquipment } from '@/lib/firestore'
import { cn, daysUntil, formatDate, humanize, localDate, plural } from '@/utils'
import type { Equipment } from '@/types'

const overdue = (e: Equipment) => (e.nextServiceDate && e.status !== 'in_repair' ? Math.max(0, -daysUntil(e.nextServiceDate)) : 0)

export function EquipmentPage() {
  const equipment = useEquipment()
  const can = useCan()
  const { item, open, close } = useOpenItem(equipment)
  const [adding, setAdding] = useState(false)
  const [servicing, setServicing] = useState<Equipment | null>(null)

  const late = equipment.filter(overdue).length
  const count = (status: string) => equipment.filter((e) => e.status === status).length
  // what needs a mechanic first
  const sorted = [...equipment].sort((a, b) => overdue(b) - overdue(a) || (a.nextServiceDate || '9').localeCompare(b.nextServiceDate || '9'))

  return (
    <>
      <PageBar facts={<>
        {count('operational')} of {plural(equipment.length, 'machine')} working, {count('in_repair')} in repair.
        {late > 0 && <span className="font-semibold text-stop"> {plural(late, 'service')} overdue.</span>}
      </>}>
        {can.edit && <Button icon={<Plus size={18} />} onClick={() => setAdding(true)}>Add equipment</Button>}
      </PageBar>

      {equipment.length === 0 ? <Empty>No equipment yet.</Empty> : (
        <div className="sheet">
          <table className="data">
            <thead><tr><th>Machine</th><th>Status</th><th className="num">Hours today</th><th>Last service</th><th>Next service</th>{can.edit && <th><span className="sr-only">Actions</span></th>}</tr></thead>
            <tbody>
              {sorted.map((e) => (
                <tr key={e.id} className={cn(can.edit && 'hover:bg-[#F6F8F7]')}>
                  <td>
                    <span className="flex items-center gap-3">
                      {e.imageUrl && <img src={e.imageUrl} alt="" className="h-12 w-16 flex-none rounded object-cover" />}
                      <span>
                        {can.edit
                          ? <button onClick={() => open(e.id)} className="text-left font-semibold after:absolute after:inset-0">{e.name}</button>
                          : <span className="font-semibold">{e.name}</span>}
                        <span className="block text-[15px] leading-5 text-muted">{humanize(e.type)}, {e.zone}</span>
                      </span>
                    </span>
                  </td>
                  <td><Status value={overdue(e) ? 'service_overdue' : e.status} /></td>
                  <td data-label="Hours today" className="num">{e.hoursToday ?? 0}</td>
                  <td data-label="Last service">{formatDate(e.lastServiceDate)}</td>
                  <td data-label="Next service">
                    <span>
                      {formatDate(e.nextServiceDate)}
                      {overdue(e) > 0 && <span className="block text-[15px] font-semibold leading-5 text-stop">{plural(overdue(e), 'day')} overdue</span>}
                    </span>
                  </td>
                  {can.edit && (
                    <td className="max-lg:col-span-2 lg:text-right">
                      <Button variant="secondary" className="relative z-10 max-lg:w-full" onClick={() => setServicing(e)}>Log service<span className="sr-only"> for {e.name}</span></Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adding && <EquipmentForm onClose={() => setAdding(false)} />}
      {can.edit && item && <EquipmentForm key={item.id} existing={item} onClose={close} />}
      {servicing && <ServiceForm equipment={servicing} onClose={() => setServicing(null)} />}
    </>
  )
}

function ServiceForm({ equipment: e, onClose }: { equipment: Equipment; onClose: () => void }) {
  const user = useCurrentUser()!
  const [next, setNext] = useState(localDate(new Date(Date.now() + 90 * 86_400_000)))
  return (
    <Dialog
      title={`${e.name} serviced today`}
      onClose={onClose}
      submit={{
        label: 'Log service',
        run: async () => {
          await updateEquipment(e.id, { lastServiceDate: localDate(), nextServiceDate: next, status: 'operational' }, user)
          return 'Service logged'
        },
      }}
    >
      <Input label="Next service" type="date" required min={localDate()} value={next} onChange={(ev) => setNext(ev.target.value)} hint="Set 90 days from today. Change it if the maker says otherwise." />
      <p className="text-muted">The last service becomes {formatDate(new Date())} and the machine is marked as working.</p>
    </Dialog>
  )
}
