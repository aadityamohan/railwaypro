import { useState } from 'react'
import { Phone, Plus } from 'lucide-react'
import { useCan, useWorkers } from '@/store'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Input'
import { Empty, PageBar, SearchBox, useOpenItem } from '@/components/ui/Page'
import { Status } from '@/components/ui/Status'
import { WorkerForm } from '@/components/modals/WorkerForm'
import { cn, plural, statusOptions } from '@/utils'

export function CrewPage() {
  const workers = useWorkers()
  const can = useCan()
  const { item, open, close } = useOpenItem(workers)
  const [adding, setAdding] = useState(false)
  const [search, setSearch] = useState('')
  const [show, setShow] = useState('')

  const count = (status: string) => workers.filter((w) => w.status === status).length
  const uncertified = workers.filter((w) => !w.certifications?.length)
  const shown = workers.filter((w) =>
    (!show || (show === 'uncertified' ? uncertified.includes(w) : w.status === show))
    && [w.name, w.role, w.zone, ...(w.certifications ?? [])].join(' ').toLowerCase().includes(search.toLowerCase()))

  return (
    <>
      <PageBar facts={<>
        {count('active')} of {workers.length} on site, {count('on_break')} on break, {count('absent')} absent.
        {uncertified.length > 0 && <span className="font-semibold text-stop"> {uncertified.length} without a certificate.</span>}
      </>}>
        {can.edit && <Button icon={<Plus size={18} />} onClick={() => setAdding(true)}>Add to crew</Button>}
      </PageBar>

      <div className="mb-4 flex flex-wrap gap-3">
        <SearchBox label="Search name, role, zone or certificate" value={search} onChange={setSearch} />
        <Select label="Show" hideLabel value={show} onChange={(e) => setShow(e.target.value)} options={[['', 'Everyone'], ...statusOptions('active', 'on_break', 'absent'), ['uncertified', 'No certificate']]} />
      </div>

      {shown.length === 0 ? <Empty>{workers.length ? 'Nobody matches.' : 'No crew yet.'}</Empty> : (
        <div className="sheet">
          <table className="data">
            <thead><tr><th>Name</th><th>Today</th><th className="num">Hours</th><th>Certificates</th><th>Phone</th></tr></thead>
            <tbody>
              {shown.map((w) => (
                <tr key={w.id} className={cn(can.edit && 'hover:bg-[#F6F8F7]')}>
                  <td>
                    {can.edit
                      ? <button onClick={() => open(w.id)} className="text-left font-semibold after:absolute after:inset-0">{w.name}</button>
                      : <span className="font-semibold">{w.name}</span>}
                    <span className="block text-[15px] leading-5 text-muted">{[w.role, w.zone].filter(Boolean).join(', ')}</span>
                  </td>
                  <td><Status value={w.status} /></td>
                  <td data-label="Hours today" className="num">{w.hoursToday}</td>
                  <td data-label="Certificates">{w.certifications?.length ? w.certifications.join(', ') : <span className="font-semibold text-stop">None</span>}</td>
                  <td className="max-lg:col-span-2">
                    {w.phone && (
                      <a href={`tel:${w.phone.replace(/[^+\d]/g, '')}`} className="link relative z-10 inline-flex min-h-11 items-center gap-2 whitespace-nowrap">
                        <Phone size={16} /> <span className="sr-only">Call {w.name} on</span> {w.phone}
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="sr-only" role="status">{plural(shown.length, 'person', 'people')} shown</p>

      {adding && <WorkerForm onClose={() => setAdding(false)} />}
      {can.edit && item && <WorkerForm key={item.id} existing={item} onClose={close} />}
    </>
  )
}
