import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useCan, useCurrentUser, useInventory } from '@/store'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Attachment, ImageUpload } from '@/components/ui/ImageUpload'
import { Input, Segmented, Select } from '@/components/ui/Input'
import { Empty, PageBar, SearchBox, useOpenItem } from '@/components/ui/Page'
import { Status } from '@/components/ui/Status'
import { adjustStock, createInventoryItem, updateInventoryItem } from '@/lib/firestore'
import { stockStatus } from '@/lib/insights'
import { uploadImage, inventoryBillPath } from '@/lib/storage'
import { cn, humanize, rupees } from '@/utils'
import type { AppUser, InventoryItem } from '@/types'

const CATEGORIES: [string, string][] = [
  ['', 'Choose a category'], ['track', 'Track'], ['civil', 'Civil'], ['electrical', 'Electrical'],
  ...['Rails', 'Fasteners', 'Sleepers', 'Ballast', 'Safety', 'Tools', 'Other'].map((c): [string, string] => [c, c]),
]
const UNITS: [string, string][] = [
  ['nos', 'nos (numbers)'], ['pcs', 'pcs'], ['sets', 'sets'], ['bags', 'bags'], ['rolls', 'rolls'],
  ['m', 'm'], ['kg', 'kg'], ['MT', 'MT (metric tonnes)'],
]

const statusOf = (i: InventoryItem) => stockStatus(i.quantity, i.reorderLevel)
const amount = (n: number, unit: string) => `${n.toLocaleString('en-IN')} ${unit}`

async function uploadBill(id: string, file: File, user: AppUser) {
  try {
    await updateInventoryItem(id, { billImageUrl: await uploadImage(file, inventoryBillPath(id, file.name)) }, user)
    return ''
  } catch (err) {
    console.error(err)
    return ' The bill did not upload. Open the item to try again.'
  }
}

export function InventoryPage() {
  const inventory = useInventory()
  const can = useCan()
  const { item, open, close } = useOpenItem(inventory)
  const [adding, setAdding] = useState(false)
  const [search, setSearch] = useState('')
  const [onlyLow, setOnlyLow] = useState(false)

  const short = inventory.filter((i) => statusOf(i) !== 'ok').length
  const value = inventory.reduce((sum, i) => sum + i.quantity * (i.pricePerUnit ?? 0), 0)
  const unpriced = inventory.filter((i) => !i.pricePerUnit).length
  const shown = inventory.filter((i) =>
    (!onlyLow || statusOf(i) !== 'ok') && `${i.name} ${i.category}`.toLowerCase().includes(search.toLowerCase()))

  return (
    <>
      <PageBar facts={<>
        Stock worth {rupees(value)}{unpriced > 0 && `, not counting ${unpriced} without a price`}.
        {short > 0 && <span className="font-semibold text-stop"> {short} to reorder.</span>}
      </>}>
        {can.edit && <Button icon={<Plus size={18} />} onClick={() => setAdding(true)}>Add item</Button>}
      </PageBar>

      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-1">
        <SearchBox label="Search by name or category" value={search} onChange={setSearch} />
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 font-semibold">
          <input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} className="h-5 w-5 accent-ink" />
          Only what to reorder
        </label>
      </div>

      {shown.length === 0 ? <Empty>{inventory.length ? 'No item matches.' : 'No items yet.'}</Empty> : (
        <div className="sheet">
          <table className="data">
            <thead><tr><th>Item</th><th>Status</th><th className="lg:w-[26%]">In stock</th><th className="num">Price</th><th className="num">Value</th></tr></thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i.id} className="hover:bg-[#F6F8F7]">
                  <td>
                    <button onClick={() => open(i.id)} className="text-left font-semibold after:absolute after:inset-0">{i.name}</button>
                    <span className="block text-[15px] leading-5 text-muted">{humanize(i.category)}</span>
                  </td>
                  <td><Status value={statusOf(i)} /></td>
                  <td className="max-lg:col-span-2"><StockGauge item={i} /></td>
                  <td data-label="Price" className="num">{i.pricePerUnit ? `${rupees(i.pricePerUnit)} / ${i.unit}` : 'Not set'}</td>
                  <td className="num max-lg:!hidden">{i.pricePerUnit ? rupees(i.quantity * i.pricePerUnit) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {item && <ItemDialog key={item.id} item={item} onClose={close} />}
      {adding && <AddItem onClose={() => setAdding(false)} />}
    </>
  )
}

/** The bar is full at twice the reorder level; the post in the middle is where to reorder */
function StockGauge({ item: i }: { item: InventoryItem }) {
  const status = statusOf(i)
  const full = i.reorderLevel ? Math.min(100, (i.quantity / (i.reorderLevel * 2)) * 100) : 100
  return (
    <div>
      <p className="flex justify-between gap-3 leading-5">
        <span className="whitespace-nowrap font-semibold">{amount(i.quantity, i.unit)}</span>
        <span className="text-[15px] text-muted">reorder at {i.reorderLevel.toLocaleString('en-IN')}</span>
      </p>
      <div aria-hidden className="relative mt-1.5 h-2 bg-rule">
        <div className={cn('gauge h-full', { ok: 'bg-ink', reorder_soon: 'bg-[#D98A00]', low_stock: 'bg-stop' }[status])} style={{ clipPath: `inset(0 ${100 - full}% 0 0)` }} />
        <div className="absolute -inset-y-1 left-1/2 w-0.5 bg-ink outline outline-1 outline-white" />
      </div>
    </div>
  )
}

function ItemDialog({ item: i, onClose }: { item: InventoryItem; onClose: () => void }) {
  const user = useCurrentUser()!
  const can = useCan()
  const [way, setWay] = useState<'in' | 'out'>('out')
  const [moved, setMoved] = useState('')
  const [reorderLevel, setReorderLevel] = useState(String(i.reorderLevel))
  const [price, setPrice] = useState(String(i.pricePerUnit || ''))
  const [bill, setBill] = useState<File | null>(null)

  const change = Number(moved || 0) * (way === 'in' ? 1 : -1)
  const after = i.quantity + change

  async function run() {
    if (after < 0) throw new Error(`Only ${amount(i.quantity, i.unit)} in stock.`)
    const status = stockStatus(after, Number(reorderLevel))
    const edits = { reorderLevel: Number(reorderLevel), pricePerUnit: Number(price) }
    if (edits.reorderLevel !== i.reorderLevel || edits.pricePerUnit !== (i.pricePerUnit ?? 0)) await updateInventoryItem(i.id, { ...edits, status }, user)
    if (change) await adjustStock(i.id, change, status, user)
    const problem = bill ? await uploadBill(i.id, bill, user) : ''
    return `${i.name}: ${amount(after, i.unit)} in stock.${problem}`
  }

  return (
    <Dialog title={i.name} placement="side" onClose={onClose} submit={can.edit ? { label: 'Save', run } : undefined}>
      <Status value={statusOf(i)} />
      <StockGauge item={i} />
      {can.edit ? (
        <>
          <Segmented label="Stock movement" className="!grid grid-cols-2 border-t border-rule pt-4 [&>label]:justify-center" value={way} onChange={setWay} options={[['out', 'Used on site'], ['in', 'Received']]} />
          <Input
            label={`How much (${i.unit})`} type="number" min={0} step="any" inputMode="decimal" value={moved} onChange={(e) => setMoved(e.target.value)}
            hint={after < 0 ? `Only ${amount(i.quantity, i.unit)} in stock` : `Leaves ${amount(after, i.unit)} in stock`}
          />
          <div className="grid grid-cols-2 items-end gap-4 border-t border-rule pt-4">
            <Input label={`Reorder at (${i.unit})`} type="number" min={0} step="any" required value={reorderLevel} onChange={(e) => setReorderLevel(e.target.value)} />
            <Input label={`₹ per ${i.unit}`} type="number" min={0} step="any" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <ImageUpload label="Bill" pdf saved={i.billImageUrl} file={bill} onChange={setBill} />
        </>
      ) : (
        <>
          {!!i.pricePerUnit && <p>{rupees(i.pricePerUnit)} per {i.unit}, {rupees(i.quantity * i.pricePerUnit)} in all.</p>}
          {i.billImageUrl && <Attachment url={i.billImageUrl} label="Bill" />}
        </>
      )}
    </Dialog>
  )
}

function AddItem({ onClose }: { onClose: () => void }) {
  const user = useCurrentUser()!
  const [bill, setBill] = useState<File | null>(null)
  const [form, setForm] = useState({ name: '', category: '', quantity: '', unit: 'nos', reorderLevel: '', pricePerUnit: '' })
  const field = (key: keyof typeof form) => ({
    value: form[key], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })

  async function run() {
    const quantity = Number(form.quantity), reorderLevel = Number(form.reorderLevel), name = form.name.trim()
    const id = await createInventoryItem(
      { ...form, name, quantity, reorderLevel, pricePerUnit: Number(form.pricePerUnit), status: stockStatus(quantity, reorderLevel) }, user)
    const problem = bill ? await uploadBill(id, bill, user) : ''
    return `${name} added.${problem}`
  }

  return (
    <Dialog title="Add item" onClose={onClose} submit={{ label: 'Add item', run }}>
      <Input label="Item" placeholder="e.g. Rail bolts M24" required {...field('name')} />
      <div className="grid grid-cols-2 gap-4">
        <Select label="Category" required options={CATEGORIES} {...field('category')} />
        <Select label="Unit" options={UNITS} {...field('unit')} />
        <Input label="In stock" type="number" min={0} step="any" required {...field('quantity')} />
        <Input label="Reorder at" type="number" min={0} step="any" required {...field('reorderLevel')} />
        <Input label={`₹ per ${form.unit}`} type="number" min={0} step="any" {...field('pricePerUnit')} />
      </div>
      <ImageUpload label="Bill" pdf file={bill} onChange={setBill} />
    </Dialog>
  )
}
