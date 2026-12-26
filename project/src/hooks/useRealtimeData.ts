import { useEffect } from 'react'
import { onSnapshot, query, orderBy, limit, type QueryConstraint } from 'firebase/firestore'
import { cColRef, SUB, tsToString } from '@/lib/firestore'
import { useStore, useCurrentUser } from '@/store'
import type {
  Project,
  Task,
  Worker,
  Equipment,
  InventoryItem,
  Incident,
  AuditLog,
  Retailer,
} from '@/types'

function snapToArr<T>(snap: { docs: { id: string; data: () => Record<string, unknown> }[] }): T[] {
  return snap.docs.map((d) => {
    const data = d.data()
    const converted: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(data)) {
      if (v && typeof v === 'object' && 'toDate' in v && typeof (v as { toDate: unknown }).toDate === 'function') {
        converted[k] = tsToString(v as Parameters<typeof tsToString>[0])
      } else {
        converted[k] = v
      }
    }
    return { id: d.id, ...converted } as T
  })
}

export function useRealtimeData() {
  const currentUser = useCurrentUser()
  const { setProjects, setTasks, setWorkers, setEquipment, setInventory, setIncidents, setAuditLogs, setRetailers, setLoaded } =
    useStore()

  const companyId = currentUser?.companyId
  const role = currentUser?.role

  useEffect(() => {
    if (!companyId) return

    // Pages wait for every list, so a report never shows ₹0 for something still on its way
    let waiting = 0
    const unsubs: (() => void)[] = []
    function watch<T>(sub: string, order: QueryConstraint[], set: (rows: T[]) => void) {
      waiting++
      let answered = false
      const answer = () => {
        if (answered) return
        answered = true
        if (--waiting === 0) setLoaded()
      }
      unsubs.push(
        onSnapshot(query(cColRef(companyId!, sub), ...order),
          (snap) => { set(snapToArr<T>(snap)); answer() },
          (err) => { console.error(`[${sub}] snapshot error:`, err); answer() })
      )
    }

    const newest = [orderBy('createdAt', 'desc')]
    const byName = [orderBy('name', 'asc')]
    watch<Project>(SUB.PROJECTS, newest, setProjects)
    watch<Task>(SUB.TASKS, newest, setTasks)
    watch<Worker>(SUB.WORKERS, byName, setWorkers)
    watch<Equipment>(SUB.EQUIPMENT, byName, setEquipment)
    watch<InventoryItem>(SUB.INVENTORY, byName, setInventory)
    watch<Incident>(SUB.INCIDENTS, newest, setIncidents)
    watch<Retailer>(SUB.RETAILERS, newest, setRetailers)
    // Workers may write audit entries but not read them (firestore.rules)
    if (role !== 'worker') watch<AuditLog>(SUB.AUDIT_LOGS, [orderBy('timestamp', 'desc'), limit(50)], setAuditLogs)

    return () => unsubs.forEach((u) => u())
  }, [companyId, role, setProjects, setTasks, setWorkers, setEquipment, setInventory, setIncidents, setAuditLogs, setRetailers, setLoaded])
}
