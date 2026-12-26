import {
  collection,
  doc,
  arrayUnion,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  increment,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
  limit,
  where,
  Timestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import type { AppUser, PaymentEntry } from '@/types'

// Top-level collections
export const COLLECTIONS = {
  USERS: 'users',
  COMPANIES: 'companies',
} as const

// Sub-collections under companies/{companyId}/
export const SUB = {
  PROJECTS: 'projects',
  TASKS: 'tasks',
  WORKERS: 'workers',
  EQUIPMENT: 'equipment',
  INVENTORY: 'inventory',
  INCIDENTS: 'incidents',
  AUDIT_LOGS: 'auditLogs',
  SAFETY_CHECKLIST: 'safetyChecklist',
  WEEKLY_REPORTS: 'weeklyReports',
  RETAILERS: 'retailers',
} as const

// Generic helpers
export const colRef = (col: string) => collection(db, col)
export const docRef = (col: string, id: string) => doc(db, col, id)

// Company-scoped helpers
export const cColRef = (companyId: string, sub: string) =>
  collection(db, COLLECTIONS.COMPANIES, companyId, sub)
export const cDocRef = (companyId: string, sub: string, id: string) =>
  doc(db, COLLECTIONS.COMPANIES, companyId, sub, id)

/**
 * Firestore saves on the device at once, but its promise waits for the server, forever with no
 * signal. So wait only briefly: after that the write is queued and will sync by itself.
 * Permission errors come back quickly and still reach the caller.
 */
async function saved(write: Promise<void>) {
  const queued = navigator.onLine ? 4000 : 0
  write.catch((err) => console.error('[firestore] write failed:', err))
  await Promise.race([write, new Promise<void>((done) => setTimeout(done, queued))])
}

async function create(companyId: string, sub: string, data: Record<string, unknown>) {
  const ref = doc(cColRef(companyId, sub))
  await saved(setDoc(ref, data))
  return ref
}

// Company CRUD
function genCode(): string {
  // Anyone holding a code can join, so it must not be guessable. No 0/O or 1/I.
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => alphabet[b % 32]).join('')
}

export async function createCompany(name: string, user: AppUser): Promise<string> {
  const code = genCode()
  const companyRef = doc(db, COLLECTIONS.COMPANIES, code)
  await setDoc(companyRef, {
    name,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
  })
  // Update user doc with companyId + companyName + promote to admin
  await setDoc(
    docRef(COLLECTIONS.USERS, user.uid),
    { companyId: code, companyName: name, role: 'admin' },
    { merge: true }
  )
  return code
}

export async function joinCompany(
  code: string,
  user: AppUser
): Promise<{ name: string }> {
  const companySnap = await getDoc(doc(db, COLLECTIONS.COMPANIES, code.toUpperCase()))
  if (!companySnap.exists()) throw new Error('Company not found. Check the invite code.')
  const companyName = (companySnap.data().name as string) ?? ''
  await setDoc(
    docRef(COLLECTIONS.USERS, user.uid),
    { companyId: code.toUpperCase(), companyName },
    { merge: true }
  )
  return { name: companyName }
}

// Audit log writer — fire-and-forget so failures don't block operations
export function writeAuditLog(
  user: AppUser,
  action: string,
  entity: string,
  entityId: string,
  details?: string
) {
  if (!user?.uid) {
    console.warn('[auditLog] skipped: user.uid is missing')
    return
  }
  if (!user?.companyId) {
    console.warn('[auditLog] skipped: user.companyId is missing')
    return
  }
  try {
    setDoc(doc(cColRef(user.companyId, SUB.AUDIT_LOGS)), {
      action,
      entity,
      entityId,
      userId: user.uid,
      userName: user.name ?? '',
      timestamp: serverTimestamp(),
      details: details ?? '',
    }).catch((err) => console.error('[auditLog] write failed:', err))
  } catch (err) {
    console.error('[auditLog] setup error:', err)
  }
}

// Projects
export async function createProject(data: Record<string, unknown>, user: AppUser) {
  const ref = await create(user.companyId!, SUB.PROJECTS, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  writeAuditLog(user, 'created', 'project', ref.id, `Created project: ${data.name}`)
  return ref.id
}

export async function updateProject(id: string, data: Record<string, unknown>, user: AppUser) {
  await saved(updateDoc(cDocRef(user.companyId!, SUB.PROJECTS, id), {
    ...data,
    updatedAt: serverTimestamp(),
  }))
  writeAuditLog(user, 'updated', 'project', id, `Updated project`)
}

export async function deleteProject(id: string, user: AppUser) {
  await saved(deleteDoc(cDocRef(user.companyId!, SUB.PROJECTS, id)))
  writeAuditLog(user, 'deleted', 'project', id, `Deleted project`)
}

// Tasks
export async function createTask(data: Record<string, unknown>, user: AppUser) {
  const ref = await create(user.companyId!, SUB.TASKS, {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  writeAuditLog(user, 'created', 'task', ref.id, `Created task: ${data.title}`)
  return ref.id
}

export async function updateTask(id: string, data: Record<string, unknown>, user: AppUser) {
  await saved(updateDoc(cDocRef(user.companyId!, SUB.TASKS, id), {
    ...data,
    updatedAt: serverTimestamp(),
  }))
  writeAuditLog(user, 'updated', 'task', id, `Updated task`)
}

export async function deleteTask(id: string, user: AppUser) {
  await saved(deleteDoc(cDocRef(user.companyId!, SUB.TASKS, id)))
  writeAuditLog(user, 'deleted', 'task', id, `Deleted task`)
}

// Workers
export async function createWorker(data: Record<string, unknown>, user: AppUser) {
  const ref = await create(user.companyId!, SUB.WORKERS, {
    ...data,
    createdAt: serverTimestamp(),
  })
  writeAuditLog(user, 'created', 'worker', ref.id, `Added worker: ${data.name}`)
  return ref.id
}

export async function updateWorker(id: string, data: Record<string, unknown>, user: AppUser) {
  await saved(updateDoc(cDocRef(user.companyId!, SUB.WORKERS, id), {
    ...data,
    updatedAt: serverTimestamp(),
  }))
  writeAuditLog(user, 'updated', 'worker', id, `Updated worker`)
}

export async function deleteWorker(id: string, user: AppUser) {
  await saved(deleteDoc(cDocRef(user.companyId!, SUB.WORKERS, id)))
  writeAuditLog(user, 'deleted', 'worker', id, `Deleted worker`)
}

// Equipment
export async function createEquipment(data: Record<string, unknown>, user: AppUser) {
  const ref = await create(user.companyId!, SUB.EQUIPMENT, {
    ...data,
    createdAt: serverTimestamp(),
  })
  writeAuditLog(user, 'created', 'equipment', ref.id, `Added equipment: ${data.name}`)
  return ref.id
}

export async function updateEquipment(id: string, data: Record<string, unknown>, user: AppUser) {
  await saved(updateDoc(cDocRef(user.companyId!, SUB.EQUIPMENT, id), {
    ...data,
    updatedAt: serverTimestamp(),
  }))
  writeAuditLog(user, 'updated', 'equipment', id, `Updated equipment`)
}

// Inventory
export async function createInventoryItem(data: Record<string, unknown>, user: AppUser) {
  const ref = await create(user.companyId!, SUB.INVENTORY, {
    ...data,
    createdAt: serverTimestamp(),
  })
  writeAuditLog(user, 'created', 'inventory', ref.id, `Added inventory item: ${data.name}`)
  return ref.id
}

export async function updateInventoryItem(id: string, data: Record<string, unknown>, user: AppUser) {
  await saved(updateDoc(cDocRef(user.companyId!, SUB.INVENTORY, id), {
    ...data,
    updatedAt: serverTimestamp(),
  }))
  writeAuditLog(user, 'updated', 'inventory', id, `Updated inventory item`)
}

/** Add or use stock. Relative, so two people adjusting at once do not overwrite each other. */
export async function adjustStock(id: string, change: number, status: string, user: AppUser) {
  await saved(updateDoc(cDocRef(user.companyId!, SUB.INVENTORY, id), {
    quantity: increment(change),
    status,
    updatedAt: serverTimestamp(),
  }))
  writeAuditLog(user, 'updated', 'inventory', id, `${change > 0 ? 'Added' : 'Used'} ${Math.abs(change)} units of stock`)
}

// Incidents
export async function createIncident(data: Record<string, unknown>, user: AppUser) {
  const ref = await create(user.companyId!, SUB.INCIDENTS, {
    ...data,
    createdAt: serverTimestamp(),
  })
  writeAuditLog(user, 'created', 'incident', ref.id, `Logged incident`)
  return ref.id
}

// Safety checklist
export async function upsertChecklistItem(
  date: string,
  itemId: string,
  checked: boolean,
  user: AppUser
) {
  const id = `${user.uid}_${date}_${itemId}`
  await saved(setDoc(
    cDocRef(user.companyId!, SUB.SAFETY_CHECKLIST, id),
    { userId: user.uid, date, itemId, checked, updatedAt: serverTimestamp() },
    { merge: true }
  ))
}

/** The ids this user has ticked on the given day. Returns the unsubscribe function. */
export function watchChecklist(date: string, user: AppUser, onChange: (ids: Set<string>) => void) {
  return onSnapshot(
    query(cColRef(user.companyId!, SUB.SAFETY_CHECKLIST), where('userId', '==', user.uid), where('date', '==', date)),
    (snap) => onChange(new Set(snap.docs.filter((d) => d.data().checked).map((d) => d.data().itemId as string))),
    (err) => console.error('[safetyChecklist] snapshot error:', err)
  )
}

// Retailers / Payments
export async function createRetailer(data: Record<string, unknown>, user: AppUser) {
  const ref = await create(user.companyId!, SUB.RETAILERS, {
    ...data,
    payments: [],
    createdAt: serverTimestamp(),
  })
  writeAuditLog(user, 'created', 'retailer', ref.id, `Added retailer: ${data.name}`)
  return ref.id
}

export async function recordPayment(id: string, payment: Omit<PaymentEntry, 'id'>, user: AppUser) {
  const { note, ...rest } = payment
  // arrayUnion, so two people recording at once both count; the id keeps equal payments apart.
  // Firestore rejects undefined, so an empty note is left out.
  const entry: PaymentEntry = { id: crypto.randomUUID(), ...rest, ...(note ? { note } : {}) }
  await saved(updateDoc(cDocRef(user.companyId!, SUB.RETAILERS, id), {
    payments: arrayUnion(entry),
    updatedAt: serverTimestamp(),
  }))
  writeAuditLog(user, 'payment_recorded', 'retailer', id, `Recorded a payment of ₹${rest.amount.toLocaleString('en-IN')}`)
}

export async function updateRetailerDue(id: string, totalDue: number, user: AppUser) {
  await saved(updateDoc(cDocRef(user.companyId!, SUB.RETAILERS, id), {
    totalDue,
    updatedAt: serverTimestamp(),
  }))
  writeAuditLog(user, 'updated', 'retailer', id, `Updated total due`)
}

export async function deleteRetailer(id: string, user: AppUser) {
  await saved(deleteDoc(cDocRef(user.companyId!, SUB.RETAILERS, id)))
  writeAuditLog(user, 'deleted', 'retailer', id, `Deleted retailer`)
}

export function tsToString(ts: Timestamp | string | null | undefined): string {
  if (!ts) return ''
  if (typeof ts === 'string') return ts
  return ts.toDate().toISOString()
}
