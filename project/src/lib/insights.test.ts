// Run: npm test
import assert from 'node:assert/strict'
import type { Equipment, Incident, InventoryItem, Project, Task } from '@/types'
import { formatCurrency, localDate } from '../utils/index'
import { byNeed, getAlerts, incidentType, safeDays, schedule, stockStatus, toCsv } from './insights'

const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString()
const none = { projects: [], tasks: [], equipment: [], inventory: [] }
const task = (o: Partial<Task>) => ({ id: 't', title: 'T', status: 'todo', dueDate: '', ...o }) as Task

assert.equal(formatCurrency(1640), '₹1,640 Cr')
assert.equal(formatCurrency(57.5), '₹57.5 Cr')
assert.equal(localDate(new Date(2026, 0, 5, 0, 30)), '2026-01-05')
assert.equal(localDate(''), '')

assert.equal(getAlerts({ ...none, tasks: [task({ dueDate: day(0) })] }).length, 0, 'due today is not overdue')
assert.equal(getAlerts({ ...none, tasks: [task({ dueDate: day(-3), status: 'done' })] }).length, 0)
assert.match(getAlerts({ ...none, tasks: [task({ dueDate: day(-1) })] })[0].detail, /^1 day overdue/)
const mixed = getAlerts({
  projects: [{ id: 'p', name: 'P', status: 'delayed', budgetCr: 820, budgetUsedCr: 885, targetDate: day(9) } as Project],
  tasks: [task({ status: 'blocked' })],
  equipment: [{ id: 'e', name: 'E', status: 'operational', nextServiceDate: day(-1) } as Equipment],
  inventory: [{ id: 'i', name: 'I', unit: 'nos', quantity: 95, reorderLevel: 300 } as InventoryItem],
})
assert.deepEqual(mixed.map((a) => a.level), ['danger', 'danger', 'warning', 'warning'])

assert.equal(stockStatus(500, 1000), 'low_stock')
assert.equal(stockStatus(1000, 1000), 'reorder_soon')
assert.equal(safeDays([]), null)
assert.equal(safeDays([{ occurredAt: day(-9) }, { occurredAt: day(-2) }] as Incident[]), 2)
assert.equal(toCsv([['a,b', '=1+1', 'say "hi"', -5]]), `"a,b",'=1+1,"say ""hi""",-5`)

const plan = (o: Partial<Project>) => ({ status: 'on_track', startDate: day(-50), targetDate: day(50), ...o }) as Project
assert.equal(schedule(plan({ progressPercent: 30 }))?.text, 'About 20 days behind')
assert.equal(schedule(plan({ progressPercent: 60 }))?.text, 'About 10 days ahead')
assert.equal(schedule(plan({ progressPercent: 51 }))?.text, 'On time')
assert.equal(schedule(plan({ progressPercent: 90, targetDate: day(-1) }))?.text, '1 day past target')
assert.equal(schedule(plan({ targetDate: '' })), null)
assert.deepEqual([plan({ id: 'done', status: 'completed' }), plan({ id: 'ahead', progressPercent: 90 }), plan({ id: 'late', progressPercent: 90, targetDate: day(-1) }), plan({ id: 'behind', progressPercent: 10 })].sort(byNeed).map((p) => p.id), ['late', 'behind', 'ahead', 'done'])
assert.equal(incidentType('Near Miss'), 'near_miss')
console.log('ok')
