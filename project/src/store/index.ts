import { create } from 'zustand'
import { devtools } from 'zustand/middleware'
import type {
  AppUser,
  Project,
  Task,
  Worker,
  Equipment,
  InventoryItem,
  Incident,
  AuditLog,
  Retailer,
} from '@/types'

interface AppState {
  // Auth
  currentUser: AppUser | null
  authLoading: boolean

  // Data
  projects: Project[]
  tasks: Task[]
  workers: Worker[]
  equipment: Equipment[]
  inventory: InventoryItem[]
  incidents: Incident[]
  auditLogs: AuditLog[]
  retailers: Retailer[]

  /** false until every list has answered once, so pages do not claim to be empty */
  loaded: boolean

  // Auth actions
  setCurrentUser: (user: AppUser | null) => void
  setAuthLoading: (loading: boolean) => void

  // Data setters
  setLoaded: () => void
  setProjects: (projects: Project[]) => void
  setTasks: (tasks: Task[]) => void
  setWorkers: (workers: Worker[]) => void
  setEquipment: (equipment: Equipment[]) => void
  setInventory: (inventory: InventoryItem[]) => void
  setIncidents: (incidents: Incident[]) => void
  setAuditLogs: (logs: AuditLog[]) => void
  setRetailers: (retailers: Retailer[]) => void

  clearData: () => void
}

export const useStore = create<AppState>()(
  devtools(
    (set) => ({
      // Auth
      currentUser: null,
      authLoading: true,

      // Data
      projects: [],
      tasks: [],
      workers: [],
      equipment: [],
      inventory: [],
      incidents: [],
      auditLogs: [],
      retailers: [],

      loaded: false,

      // Auth actions
      setCurrentUser: (user) => set({ currentUser: user }),
      setAuthLoading: (loading) => set({ authLoading: loading }),

      // Data setters
      setLoaded: () => set({ loaded: true }),
      setProjects: (projects) => set({ projects }),
      setTasks: (tasks) => set({ tasks }),
      setWorkers: (workers) => set({ workers }),
      setEquipment: (equipment) => set({ equipment }),
      setInventory: (inventory) => set({ inventory }),
      setIncidents: (incidents) => set({ incidents }),
      setAuditLogs: (logs) => set({ auditLogs: logs }),
      setRetailers: (retailers) => set({ retailers }),

      clearData: () =>
        set({
          projects: [], tasks: [], workers: [], equipment: [],
          inventory: [], incidents: [], auditLogs: [], retailers: [], loaded: false,
        }),
    }),
    { name: 'railbuild-store' }
  )
)

// Selectors
export const useCurrentUser = () => useStore((s) => s.currentUser)
export const useAuthLoading = () => useStore((s) => s.authLoading)
export const useProjects = () => useStore((s) => s.projects)
export const useTasks = () => useStore((s) => s.tasks)
export const useWorkers = () => useStore((s) => s.workers)
export const useEquipment = () => useStore((s) => s.equipment)
export const useInventory = () => useStore((s) => s.inventory)
export const useIncidents = () => useStore((s) => s.incidents)
export const useAuditLogs = () => useStore((s) => s.auditLogs)
export const useRetailers = () => useStore((s) => s.retailers)
export const useLoaded = () => useStore((s) => s.loaded)

/** What firestore.rules let this person do */
export const useCan = () => {
  const role = useStore((s) => s.currentUser?.role)
  return { edit: role === 'admin' || role === 'manager', remove: role === 'admin' }
}
