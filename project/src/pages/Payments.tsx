import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useCan, useCurrentUser, useProjects, useRetailers } from '@/store'
import { createRetailer, deleteRetailer, recordPayment } from '@/lib/firestore'
import { amountPaid, balance } from '@/lib/insights'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Select } from '@/components/ui/Input'
import { DeleteButton, Empty, PageBar, useOpenItem } from '@/components/ui/Page'
import { Status } from '@/components/ui/Status'
import { formatDate, localDate, plural, rupees } from '@/utils'
import type { Retailer } from '@/types'

const CATEGORIES = ['Materials', 'Fuel', 'Labour', 'Equipment Rental', 'Services', 'Transport', 'Other']

function payStatus(r: Retailer) {
  if (balance(r) < 0) return 'overpaid'
  if (balance(r) === 0) return 'paid'
  return amountPaid(r) > 0 ? 'partial' : 'pending'
}

export function PaymentsPage() {
  const projects = useProjects()
  const retailers = useRetailers()
  const can = useCan()
  const { item, open, close } = useOpenItem(retailers)
  const [project, setProject] = useState('')
  const [adding, setAdding] = useState(false)
  const [paying, setPaying] = useState<Retailer | null>(null)

  const shown = retailers.filter((r) => !project || r.projectId === project).sort((a, b) => balance(b) - balance(a))
  const owing = shown.filter((r) => balance(r) > 0)
  const over = shown.filter((r) => balance(r) < 0).reduce((sum, r) => sum - balance(r), 0)

  return (
    <>
      <PageBar facts={<>
        {owing.length
          ? <><b className="font-semibold">{rupees(owing.reduce((sum, r) => sum + balance(r), 0))}</b> due to {plural(owing.length, 'supplier')}.</>
          : 'Nothing is due.'}
        {' '}{rupees(shown.reduce((sum, r) => sum + amountPaid(r), 0))} paid so far.
        {over > 0 && <span className="font-semibold text-caution"> {rupees(over)} overpaid.</span>}
      </>}>
        {can.edit && projects.length > 0 && <Button icon={<Plus size={18} />} onClick={() => setAdding(true)}>Add supplier</Button>}
      </PageBar>

      <div className="mb-4 lg:max-w-xs">
        <Select label="Project" hideLabel value={project} onChange={(e) => setProject(e.target.value)} options={[['', 'All projects'], ...projects.map((p): [string, string] => [p.id, p.name])]} />
      </div>

      {shown.length === 0 ? <Empty>{project ? 'No suppliers for this project.' : 'No suppliers yet.'}</Empty> : (
        <div className="sheet">
          <table className="data">
            <thead><tr><th>Supplier</th><th>Status</th><th className="num">Bill</th><th className="num">Paid</th><th className="num">Still due</th>{can.edit && <th><span className="sr-only">Actions</span></th>}</tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="hover:bg-[#F6F8F7]">
                  <td>
                    <button onClick={() => open(r.id)} className="text-left font-semibold after:absolute after:inset-0">{r.name}</button>
                    <span className="block text-[15px] leading-5 text-muted">{r.projectName}</span>
                  </td>
                  <td><Status value={payStatus(r)} /></td>
                  <td data-label="Bill" className="num">{rupees(r.totalDue)}</td>
                  <td data-label="Paid" className="num">{rupees(amountPaid(r))}</td>
                  <td data-label="Still due" className="num text-lg font-semibold"><Due retailer={r} /></td>
                  {can.edit && (
                    <td className="max-lg:col-span-2 lg:text-right">
                      {balance(r) > 0 && <Button variant="secondary" className="relative z-10 max-lg:w-full" onClick={() => setPaying(r)}>Record payment<span className="sr-only"> to {r.name}</span></Button>}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {item && !paying && <SupplierDetail retailer={item} onClose={close} onPay={() => setPaying(item)} />}
      {paying && <PaymentForm retailer={paying} onClose={() => setPaying(null)} />}
      {adding && <SupplierForm project={project} onClose={() => setAdding(false)} />}
    </>
  )
}

function Due({ retailer: r }: { retailer: Retailer }) {
  return balance(r) < 0 ? <span className="text-caution">{rupees(-balance(r))} over</span> : <>{rupees(balance(r))}</>
}

function SupplierDetail({ retailer: r, onClose, onPay }: { retailer: Retailer; onClose: () => void; onPay: () => void }) {
  const user = useCurrentUser()!
  const can = useCan()
  const payments = [...(r.payments ?? [])].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <Dialog title={r.name} placement="side" onClose={onClose}>
      <p className="text-muted">{r.category}, for {r.projectName}</p>
      <Status value={payStatus(r)} />
      {/* laid out as the foot of a bill */}
      <dl className="grid grid-cols-2 gap-y-1.5 border-y border-rule py-4 [&>dd]:text-right">
        <dt>Bill</dt><dd>{rupees(r.totalDue)}</dd>
        <dt>Paid</dt><dd>{rupees(amountPaid(r))}</dd>
        <dt className="border-t-2 border-ink pt-2 text-xl font-semibold">{balance(r) < 0 ? 'Overpaid' : 'Still due'}</dt>
        <dd className="border-t-2 border-ink pt-2 text-xl font-semibold">{rupees(Math.abs(balance(r)))}</dd>
      </dl>
      {can.edit && <Button onClick={onPay}>Record payment</Button>}
      <section>
        <h2 className="mb-1">{payments.length ? plural(payments.length, 'payment') : 'No payments yet'}</h2>
        {payments.map((p, i) => (
          <p key={p.id ?? i} className="flex justify-between gap-4 border-t border-rule py-2.5">
            <span>{formatDate(p.date)}{p.note && <span className="block text-[15px] leading-5 text-muted">{p.note}</span>}</span>
            <span className="font-semibold">{rupees(p.amount)}</span>
          </p>
        ))}
      </section>
      {can.remove && <DeleteButton name={r.name} note={payments.length ? `Its ${plural(payments.length, 'payment record')} will be lost.` : ''} onDelete={() => deleteRetailer(r.id, user)} />}
    </Dialog>
  )
}

function PaymentForm({ retailer: r, onClose }: { retailer: Retailer; onClose: () => void }) {
  const user = useCurrentUser()!
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(localDate())
  const [note, setNote] = useState('')
  const over = Number(amount) - Math.max(0, balance(r))

  async function run() {
    await recordPayment(r.id, { amount: Number(amount), date, note: note.trim() }, user)
    return `${rupees(Number(amount))} paid to ${r.name}`
  }

  return (
    <Dialog title={`Payment to ${r.name}`} onClose={onClose} submit={{ label: over > 0 ? 'Record anyway' : 'Record payment', run }}>
      <Input label="Amount (₹)" type="number" min={0.01} step="any" inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} hint={`${rupees(Math.max(0, balance(r)))} is still due`} />
      {over > 0 && (
        <p role="alert" className="border-l-4 border-[#D98A00] bg-[#FFF3D6] px-3 py-2 font-semibold text-caution">
          This is {rupees(over)} more than what is due. It will show as overpaid.
        </p>
      )}
      <Input label="Date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
      <Input label="Note (optional)" placeholder="e.g. Cheque 1023, NEFT" value={note} onChange={(e) => setNote(e.target.value)} />
    </Dialog>
  )
}

function SupplierForm({ project, onClose }: { project: string; onClose: () => void }) {
  const user = useCurrentUser()!
  const projects = useProjects()
  const [form, setForm] = useState({ projectId: project, name: '', category: CATEGORIES[0], totalDue: '' })
  const field = (key: keyof typeof form) => ({
    value: form[key], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })

  async function run() {
    const projectName = projects.find((p) => p.id === form.projectId)?.name ?? ''
    await createRetailer({ ...form, projectName, name: form.name.trim(), totalDue: Number(form.totalDue) }, user)
    return `${form.name.trim()} added`
  }

  return (
    <Dialog title="Add supplier" onClose={onClose} submit={{ label: 'Add supplier', run }}>
      <Input label="Supplier" placeholder="e.g. Kumar Steel Traders" required {...field('name')} />
      <Select label="Project" required options={[['', 'Choose a project'], ...projects.map((p): [string, string] => [p.id, p.name])]} {...field('projectId')} />
      <Select label="Supplies" options={CATEGORIES} {...field('category')} />
      <Input label="Bill amount (₹)" type="number" min={1} step="any" required {...field('totalDue')} />
    </Dialog>
  )
}
