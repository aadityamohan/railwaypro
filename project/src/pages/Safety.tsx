import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useCurrentUser, useIncidents, useProjects, useWorkers } from '@/store'
import { Button } from '@/components/ui/Button'
import { PageBar } from '@/components/ui/Page'
import { Status } from '@/components/ui/Status'
import { IncidentForm } from '@/components/modals/IncidentForm'
import { upsertChecklistItem, watchChecklist } from '@/lib/firestore'
import { incidentType, safeDays } from '@/lib/insights'
import { formatDate, humanize, localDate, motionOk, plural } from '@/utils'

const CHECKS = [
  ['ppe', 'PPE is inspected for everyone'],
  ['tools', 'Tools are counted and fit to use'],
  ['equipment_check', 'Machines are checked before starting'],
  ['exclusion_zones', 'No-go areas are marked and kept clear'],
  ['emergency_plan', 'Emergency plan is reviewed'],
  ['communication', 'Radios are checked with every zone'],
  ['weather', 'Weather and surroundings are checked'],
  ['hazards', 'Site is walked and hazards noted'],
]

/** The tick comes down on the sheet like a rubber stamp */
function stamp(box: HTMLElement) {
  if (motionOk()) box.animate([{ transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 110, easing: 'cubic-bezier(.5,0,1,.6)' })
}

export function SafetyPage() {
  const user = useCurrentUser()!
  const incidents = [...useIncidents()].sort((a, b) => (b.occurredAt || '').localeCompare(a.occurredAt || ''))
  const uncertified = useWorkers().filter((w) => !w.certifications?.length).length
  const projects = useProjects()
  const [logging, setLogging] = useState(false)
  const [ticked, setTicked] = useState<Set<string> | null>(null)
  const today = localDate()

  // Fires on every local write too, and puts a refused tick back
  useEffect(() => watchChecklist(today, user, setTicked), [today, user])

  async function toggle(id: string, checked: boolean) {
    const next = new Set(ticked)
    if (checked) next.add(id)
    else next.delete(id)
    setTicked(next)
    try {
      await upsertChecklistItem(today, id, checked, user)
    } catch {
      toast.error('Could not save that. Try again.')
    }
  }

  const done = ticked?.size ?? 0
  const left = CHECKS.length - done
  const safe = safeDays(incidents)
  const nearMisses = incidents.filter((i) => incidentType(i.type) === 'near_miss').length

  return (
    <>
      <PageBar facts={!ticked ? 'Getting today’s checks…' : left ? `${plural(left, 'check')} left for today.` : 'All of today’s checks are done.'}>
        <Button variant="danger" icon={<AlertTriangle size={18} />} onClick={() => setLogging(true)}>Log incident</Button>
      </PageBar>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1fr]">
        <section className="sheet">
          <h2 className="flex justify-between border-b-2 border-ink px-5 py-3">Your checks, {formatDate(new Date())} <span>{done} of {CHECKS.length}</span></h2>
          <ul>
            {CHECKS.map(([id, label]) => (
              <li key={id} className="border-b border-rule last:border-0">
                <label className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-2 text-[17px] leading-5 hover:bg-ground has-[:checked]:text-muted">
                  <input type="checkbox" disabled={!ticked} checked={ticked?.has(id) ?? false} onChange={(e) => { toggle(id, e.target.checked); if (e.target.checked) stamp(e.target) }} className="h-6 w-6 flex-none accent-proceed" />
                  {label}
                </label>
              </li>
            ))}
          </ul>
        </section>

        <div>
          <SafePost days={safe} />
          <p className="mt-4 text-[17px]">
            {plural(incidents.length, 'incident')} logged, {plural(nearMisses, 'near miss', 'near misses')}.
            {uncertified > 0 && <> <Link to="/crew" className="link text-stop">{uncertified} in the crew without a certificate</Link></>}
          </p>
          {incidents.length > 0 && (
            <section className="mt-7">
              <h2 className="border-b-2 border-ink pb-2">Incidents</h2>
              <ul>
                {incidents.slice(0, 10).map((i) => (
                  <li key={i.id} className="grid gap-x-6 gap-y-1 border-b border-rule py-3 lg:grid-cols-[1fr_auto]">
                    <span className="text-[15px] text-muted lg:col-span-2">{i.occurredAt ? formatDate(i.occurredAt) : 'No date'}</span>
                    <span>
                      <span className="font-semibold">{humanize(incidentType(i.type))}</span>
                      <span className="block leading-5">{i.description}</span>
                      <span className="block text-[15px] text-muted">{[i.zone, projects.find((p) => p.id === i.projectId)?.name, `reported by ${i.reportedBy}`].filter(Boolean).join(', ')}</span>
                    </span>
                    <Status value={i.severity} className="lg:self-start" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {logging && <IncidentForm onClose={() => setLogging(false)} />}
    </>
  )
}

/** Days since the last incident, on a kilometre stone */
function SafePost({ days }: { days: number | null }) {
  return (
    <div className="flex items-end gap-5 border-b-[3px] border-ink">
      <p className="w-36 flex-none overflow-hidden rounded-t-[72px] border-2 border-b-0 border-ink bg-sheet text-center lg:w-44 lg:rounded-t-[88px]">
        <span className="block h-12 bg-board lg:h-14" />
        <span className="block border-t-2 border-ink pt-3 text-[64px] font-extrabold leading-[56px] lg:text-[88px] lg:leading-[76px]">{days ?? '0'}</span>
        <span className="block pb-2 text-[15px] font-semibold">{days === null ? 'incidents' : days === 1 ? 'day' : 'days'}</span>
      </p>
      <p className="pb-4 text-xl font-semibold leading-6">
        {days === null ? 'No incident has ever been logged' : days === 0 ? 'An incident was logged today' : 'since the last incident'}
      </p>
    </div>
  )
}
