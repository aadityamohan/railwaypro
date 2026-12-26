import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn, humanize } from '@/utils'

interface FieldProps {
  label: string
  hint?: string
  /** keep the label for screen readers only, where the control explains itself */
  hideLabel?: boolean
}

function Field({ id, label, hint, hideLabel, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-[15px] font-semibold'}>{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="text-sm text-muted">{hint}</p>}
    </div>
  )
}

export function Input({ label, hint, hideLabel, className, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <Field {...{ id, label, hint, hideLabel }}>
      <input id={id} aria-describedby={hint && `${id}-hint`} className={cn('field', className)} {...props} />
    </Field>
  )
}

interface SelectProps extends FieldProps, SelectHTMLAttributes<HTMLSelectElement> {
  /** plain values, or [value, label] pairs */
  options: (string | [value: string, label: string])[]
}

export function Select({ label, hint, hideLabel, options, className, value, ...props }: SelectProps) {
  const id = useId()
  const pairs = options.map((o): [string, string] => (typeof o === 'string' ? [o, o] : o))
  // Older records hold values that are not in the list. Show them, so that saving does not change them.
  if (value && !pairs.some(([v]) => v === value)) pairs.push([String(value), humanize(String(value))])
  return (
    <Field {...{ id, label, hint, hideLabel }}>
      <select id={id} value={value} className={cn('field', className)} {...props}>
        {pairs.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
      </select>
    </Field>
  )
}

export function Textarea({ label, hint, hideLabel, className, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return (
    <Field {...{ id, label, hint, hideLabel }}>
      <textarea id={id} rows={3} className={cn('field resize-y', className)} {...props} />
    </Field>
  )
}

/** A choice of a few, all visible: big enough for a gloved thumb */
export function Segmented<T extends string>({ label, options, value, onChange, className }: {
  label: string
  options: [value: T, label: ReactNode][]
  value: T
  onChange: (value: T) => void
  className?: string
}) {
  const name = useId()
  return (
    <fieldset className={cn('flex flex-wrap gap-2', className)}>
      <legend className="sr-only">{label}</legend>
      {options.map(([v, text]) => (
        <label
          key={v}
          className="flex min-h-11 cursor-pointer items-center gap-2 rounded border border-[#7C888A] bg-sheet px-3 text-[15px] font-semibold hover:border-ink has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
        >
          <input type="radio" name={name} className="sr-only" checked={v === value} onChange={() => onChange(v)} />
          {text}
        </label>
      ))}
    </fieldset>
  )
}
