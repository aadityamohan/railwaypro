import { useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { toast } from 'react-hot-toast'
import { X } from 'lucide-react'
import { cn } from '@/utils'
import { Button } from './Button'

interface DialogProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** centre: forms and questions. side: details, a panel at the right edge on a desk. Both are a bottom sheet on a phone. */
  placement?: 'centre' | 'side'
  /** Makes the dialog a form. Closes when run() resolves, showing the text it returns; stays open with the message when it throws. */
  submit?: { label: string; danger?: boolean; run: () => Promise<string | void> }
}

/**
 * Render it only while it should be open. The native element gives us Escape, focus kept inside,
 * the rest of the page inert, and focus back to where it was on close.
 */
export function Dialog({ title, onClose, children, placement = 'centre', submit }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    const first = submit && dialog.querySelector<HTMLElement>('input:not([type=file]):not([type=radio]), select, textarea')
    ;(first || dialog).focus()
    return () => dialog.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    e.stopPropagation() // React bubbles this from a dialog opened inside another form
    if (!submit || busy) return
    setBusy(true)
    setError('')
    try {
      const message = await submit.run()
      if (message) toast.success(message)
      onClose()
    } catch (err) {
      const code = (err as { code?: string }).code
      if (code) console.error(err) // the rest are messages for the person filling the form
      setError(
        code === 'permission-denied' ? 'Your role is not allowed to do this.'
        : code ? `Could not save (${code}). Try again.`
        : (err as Error).message
      )
      setBusy(false)
    }
  }

  const Body = submit ? 'form' : 'div'
  return createPortal(
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={(e) => { if (e.target === ref.current) { e.preventDefault(); onClose() } }}
      onMouseDown={(e) => { if (e.target === ref.current && !submit) onClose() }}
      className={cn(
        'm-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden border-t-4 border-board bg-sheet p-0 text-ink outline-none lg:border-0',
        placement === 'side'
          ? 'side lg:ml-auto lg:mt-0 lg:h-dvh lg:max-h-none lg:w-[480px] lg:border-l-4'
          : 'lg:m-auto lg:w-[520px] lg:rounded lg:border-t-4'
      )}
    >
      <Body
        onSubmit={submit ? handleSubmit : undefined}
        className={cn('flex max-h-[calc(92dvh-4px)] flex-col', placement === 'side' && 'lg:h-dvh lg:max-h-none')}
      >
        <header className="flex items-start justify-between gap-3 border-b border-rule py-2 pl-5 pr-2">
          <h2 id={titleId} className="min-w-0 break-words pt-2.5 text-xl leading-6">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-11 w-11 flex-none place-items-center rounded hover:bg-ground">
            <X size={22} />
          </button>
        </header>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
        {submit && (
          <footer className="border-t border-rule px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            {error && <p role="alert" className="mb-3 font-semibold text-stop">{error}</p>}
            <div className="flex gap-3 [&>*]:flex-1 lg:justify-end lg:[&>*]:flex-none">
              <Button variant="secondary" onClick={onClose}>Cancel</Button>
              <Button type="submit" variant={submit.danger ? 'danger' : 'primary'} loading={busy}>{submit.label}</Button>
            </div>
          </footer>
        )}
      </Body>
    </dialog>,
    document.body
  )
}
