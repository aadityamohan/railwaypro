export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ')
}

/** For the few movements that CSS cannot start by itself */
export const motionOk = () => matchMedia('(prefers-reduced-motion: no-preference)').matches

export function formatDate(date: string | Date): string {
  if (!date) return '—'
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatDateShort(date: string | Date): string {
  if (!date) return '—'
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

/** YYYY-MM-DD on this device. toISOString() gives the UTC day, which is yesterday in India until 05:30. */
export function localDate(date: Date | string = new Date()): string {
  if (!date) return ''
  const d = new Date(date)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Whole days from today to the date; negative once it has passed. */
export function daysUntil(date: string): number {
  return Math.round((Date.parse(localDate(date)) - Date.parse(localDate())) / 86_400_000)
}

export function formatCurrency(cr: number): string {
  return `₹${cr.toLocaleString('en-IN', { maximumFractionDigits: 1 })} Cr`
}

/** 1234567 -> ₹12,34,567 */
export function rupees(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`
}

/** 'near_miss' or 'Near Miss' -> 'Near miss' */
export function humanize(key = ''): string {
  const s = key.replace(/_/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export type Aspect = 'stop' | 'caution' | 'proceed' | 'off'

/** Every status in the app, shown as the signal a driver would see. */
export const STATUS: Record<string, [label: string, aspect: Aspect]> = {
  on_track: ['On track', 'proceed'],
  at_risk: ['At risk', 'caution'],
  delayed: ['Delayed', 'stop'],
  completed: ['Completed', 'off'],

  todo: ['To do', 'off'],
  in_progress: ['In progress', 'proceed'],
  blocked: ['Blocked', 'stop'],
  done: ['Done', 'off'],

  active: ['On site', 'proceed'],
  on_break: ['On break', 'caution'],
  absent: ['Absent', 'stop'],

  operational: ['Working', 'proceed'],
  service_due: ['Service due', 'caution'],
  service_overdue: ['Service overdue', 'stop'],
  in_repair: ['In repair', 'stop'],

  ok: ['In stock', 'proceed'],
  reorder_soon: ['Reorder soon', 'caution'],
  low_stock: ['Low stock', 'stop'],

  pending: ['Nothing paid', 'stop'],
  partial: ['Part paid', 'caution'],
  paid: ['Paid', 'proceed'],
  overpaid: ['Overpaid', 'caution'],

  low: ['Low', 'off'],
  medium: ['Medium', 'caution'],
  high: ['High', 'stop'],
  critical: ['Critical', 'stop'],
}

/** [value, label] pairs for a Select */
export const statusOptions = (...keys: string[]) => keys.map((k): [string, string] => [k, STATUS[k][0]])

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`

export function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}
