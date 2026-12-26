import type { Equipment, Incident, InventoryItem, Project, Retailer, Task } from '@/types'
import { daysUntil, formatCurrency } from '../utils/index'

export interface Alert {
  id: string
  level: 'danger' | 'warning'
  title: string
  detail: string
  /** opens the thing itself */
  path: string
}

const days = (n: number) => `${n} day${n === 1 ? '' : 's'}`

/** Everything that needs a person to act, worst first. Drives the bell and the dashboard. */
export function getAlerts(d: {
  projects: Project[]
  tasks: Task[]
  equipment: Equipment[]
  inventory: InventoryItem[]
}): Alert[] {
  const alerts: Alert[] = []
  for (const t of d.tasks) {
    if (t.status === 'done') continue
    const left = t.dueDate ? daysUntil(t.dueDate) : 0
    if (left < 0) alerts.push({ id: `task-${t.id}`, level: 'danger', title: t.title, detail: `${days(-left)} overdue, ${t.assigneeName || 'unassigned'}`, path: `/tasks?open=${t.id}` })
    else if (t.status === 'blocked') alerts.push({ id: `task-${t.id}`, level: 'warning', title: t.title, detail: 'Blocked', path: `/tasks?open=${t.id}` })
  }
  for (const p of d.projects) {
    if (p.status === 'completed') continue
    const over = p.budgetUsedCr - p.budgetCr
    if (over > 0) alerts.push({ id: `budget-${p.id}`, level: 'danger', title: p.name, detail: `${formatCurrency(over)} over budget`, path: `/projects?open=${p.id}` })
    const left = p.targetDate ? daysUntil(p.targetDate) : 0
    if (left < 0) alerts.push({ id: `late-${p.id}`, level: 'danger', title: p.name, detail: `${days(-left)} past its target date`, path: `/projects?open=${p.id}` })
  }
  for (const e of d.equipment) {
    if (!e.nextServiceDate || e.status === 'in_repair') continue
    const left = daysUntil(e.nextServiceDate)
    if (left < 0) alerts.push({ id: `service-${e.id}`, level: 'warning', title: e.name, detail: `Service ${days(-left)} overdue`, path: `/equipment?open=${e.id}` })
  }
  for (const i of d.inventory) {
    if (i.quantity <= i.reorderLevel) {
      const low = stockStatus(i.quantity, i.reorderLevel) === 'low_stock'
      alerts.push({ id: `stock-${i.id}`, level: low ? 'danger' : 'warning', title: i.name, detail: `${i.quantity.toLocaleString('en-IN')} ${i.unit} left, reorder at ${i.reorderLevel.toLocaleString('en-IN')}`, path: `/inventory?open=${i.id}` })
    }
  }
  return alerts.sort((a, b) => Number(b.level === 'danger') - Number(a.level === 'danger'))
}

export function stockStatus(quantity: number, reorderLevel: number): InventoryItem['status'] {
  if (quantity <= reorderLevel * 0.5) return 'low_stock'
  if (quantity <= reorderLevel) return 'reorder_soon'
  return 'ok'
}

/** Days since the latest incident, or null when none was ever logged. */
export function safeDays(incidents: Incident[]): number | null {
  const dates = incidents.map((i) => i.occurredAt).filter(Boolean)
  return dates.length ? Math.max(0, -Math.max(...dates.map(daysUntil))) : null
}

/** How far through its planned time a project is, 0 to 100. Null without both dates. */
export function timeElapsed(p: Project): number | null {
  if (!p.startDate || !p.targetDate) return null
  const start = Date.parse(p.startDate), end = Date.parse(p.targetDate)
  return end > start ? Math.round(Math.min(1, Math.max(0, (Date.now() - start) / (end - start))) * 100) : null
}

/**
 * Work done against time gone, in words. Assumes work is spread evenly over the planned dates.
 * gap is in points of 100: negative is behind.
 */
export function schedule(p: Project): { gap: number; text: string } | null {
  const elapsed = timeElapsed(p)
  if (elapsed === null) return null
  if (p.status === 'completed') return { gap: 0, text: 'Completed' }
  const gap = p.progressPercent - elapsed
  const late = -daysUntil(p.targetDate)
  if (late > 0) return { gap, text: `${days(late)} past target` }
  const planned = (Date.parse(p.targetDate) - Date.parse(p.startDate)) / 86_400_000
  const off = Math.round((Math.abs(gap) / 100) * planned)
  if (Math.abs(gap) < 3 || !off) return { gap: 0, text: 'On time' }
  return { gap, text: `About ${days(off)} ${gap < 0 ? 'behind' : 'ahead'}` }
}

/** Sort order: furthest behind first, completed last */
export function byNeed(a: Project, b: Project): number {
  const rank = (p: Project) => (p.status === 'completed' ? 1000 : p.targetDate && daysUntil(p.targetDate) < 0 ? -1000 : schedule(p)?.gap ?? 0)
  return rank(a) - rank(b)
}

/** Incident types were stored both as 'near_miss' and 'Near Miss' */
export const incidentType = (type = '') => type.trim().toLowerCase().replace(/[\s-]+/g, '_')

export const amountPaid = (r: Retailer) => (r.payments ?? []).reduce((sum, p) => sum + p.amount, 0)
/** Negative when more was paid than was due */
export const balance = (r: Retailer) => r.totalDue - amountPaid(r)

/** Text for one CSV file. Cells that a spreadsheet would run as a formula are defused. */
export function toCsv(rows: (string | number)[][]): string {
  const cell = (v: string | number) => {
    const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v)
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return rows.map((r) => r.map(cell).join(',')).join('\r\n')
}

export function reportRows(projects: Project[], retailers: Retailer[]): (string | number)[][] {
  return [
    ['Project', 'Zone', 'Status', 'Progress %', 'Budget (Cr)', 'Used (Cr)', 'Workers', 'Target date', 'Supplier dues (INR)'],
    ...projects.map((p) => [
      p.name, p.zone, p.status, p.progressPercent, p.budgetCr, p.budgetUsedCr, p.workerCount, (p.targetDate ?? '').slice(0, 10),
      retailers.filter((r) => r.projectId === p.id).reduce((sum, r) => sum + balance(r), 0),
    ]),
  ]
}
