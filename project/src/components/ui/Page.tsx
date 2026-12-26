import { useState, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Dialog } from './Dialog'

/** First row of a page: the state of things in words, then what you can do */
export function PageBar({ facts, children }: { facts: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 print:hidden">
      <p className="max-w-[72ch] text-lg leading-6">{facts}</p>
      <div className="flex flex-wrap gap-2 empty:hidden">{children}</div>
    </div>
  )
}

export function SearchBox({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative min-w-0 flex-1 basis-60">
      <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input type="search" aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} className="field pl-10" />
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="sheet px-5 py-12 text-center text-muted">{children}</p>
}

/** The item named in ?open=, so alerts can link to it and the phone's back button closes it */
export function useOpenItem<T extends { id: string }>(items: T[]) {
  const [params, setParams] = useSearchParams()
  return {
    item: items.find((i) => i.id === params.get('open')),
    open: (id: string) => setParams({ open: id }),
    close: () => setParams({}, { replace: true }),
  }
}

/** Delete, with the question asked first */
export function DeleteButton({ name, note, onDelete, className }: { name: string; note?: string; onDelete: () => Promise<void>; className?: string }) {
  const [asking, setAsking] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setAsking(true)} className={`min-h-11 self-start font-semibold text-stop underline underline-offset-4 ${className ?? ''}`}>
        Delete {name}
      </button>
      {asking && (
        <Dialog
          title={`Delete ${name}?`}
          onClose={() => setAsking(false)}
          submit={{ label: 'Delete', danger: true, run: async () => { await onDelete(); return `${name} deleted` } }}
        >
          <p>{note} This cannot be undone.</p>
        </Dialog>
      )}
    </>
  )
}
