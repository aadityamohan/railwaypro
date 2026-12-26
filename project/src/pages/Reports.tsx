import { Download, Mail, Printer } from 'lucide-react'
import { useCurrentUser, useIncidents, useProjects, useRetailers, useWorkers } from '@/store'
import { Button } from '@/components/ui/Button'
import { Empty, PageBar } from '@/components/ui/Page'
import { Status } from '@/components/ui/Status'
import { Schedule, TrackLine } from '@/components/ui/TrackLine'
import { balance, byNeed, reportRows, safeDays, schedule, toCsv } from '@/lib/insights'
import { cn, daysUntil, formatCurrency, formatDate, localDate, plural, rupees } from '@/utils'

export function ReportsPage() {
  const user = useCurrentUser()!
  const projects = [...useProjects()].sort(byNeed)
  const workers = useWorkers()
  const incidents = useIncidents()
  const retailers = useRetailers()

  const budget = projects.reduce((a, p) => a + p.budgetCr, 0)
  const used = projects.reduce((a, p) => a + p.budgetUsedCr, 0)
  const running = projects.filter((p) => p.status !== 'completed')
  const behind = running.filter((p) => { const s = schedule(p); return s && (s.gap < 0 || s.text.includes('past')) })
  const over = projects.filter((p) => p.budgetUsedCr > p.budgetCr)
  const onSite = workers.filter((w) => w.status === 'active').length
  const recent = incidents.filter((i) => i.occurredAt && daysUntil(i.occurredAt) >= -30).length
  const safe = safeDays(incidents)
  const dues = (id: string) => retailers.filter((r) => r.projectId === id).reduce((sum, r) => sum + Math.max(0, balance(r)), 0)
  const allDues = retailers.reduce((sum, r) => sum + Math.max(0, balance(r)), 0)
  const widest = Math.max(1, ...projects.map((p) => Math.max(p.budgetCr, p.budgetUsedCr)))

  const summary = [
    `${plural(running.length, 'project')} running, ${behind.length ? `${behind.length} behind time` : 'none behind time'}.`,
    `${formatCurrency(used)} spent of ${formatCurrency(budget)}${over.length ? `, ${over.length} over budget` : ''}.`,
    `${rupees(allDues)} due to suppliers.`,
    `${onSite} of ${workers.length} crew on site today.`,
    `${plural(recent, 'incident')} in the last 30 days.`,
  ]

  function download() {
    // the BOM makes Excel read ₹ and Hindi names correctly
    const url = URL.createObjectURL(new Blob(['\uFEFF', toCsv(reportRows(projects, retailers))], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `site-report-${localDate()}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const mail = `mailto:?subject=${encodeURIComponent(`Site report, ${formatDate(new Date())}`)}&body=${encodeURIComponent(
    [`${user.companyName ?? 'RailBuild Pro'}, ${formatDate(new Date())}`, '', ...summary, '', ...projects.map((p) => `${p.name}: ${p.progressPercent}% done. ${schedule(p)?.text ?? 'No dates set'}.`)].join('\r\n'))}`

  if (!projects.length) return <Empty>A report needs at least one project.</Empty>

  return (
    <>
      <PageBar facts="Made from what your team has recorded, as of now.">
        <Button icon={<Printer size={18} />} onClick={() => window.print()}>Print or save as PDF</Button>
        <Button variant="secondary" icon={<Download size={18} />} onClick={download}>Download CSV</Button>
        <a href={mail} className="inline-flex min-h-11 items-center gap-2 rounded border border-[#7C888A] bg-sheet px-4 text-[15px] font-semibold hover:border-ink"><Mail size={18} /> Email summary</a>
      </PageBar>

      {/* one sheet of paper, on screen and in print */}
      <article className="sheet px-5 py-6 lg:px-10 lg:py-9 print:p-0">
        <header className="mb-8 border-b-[3px] border-ink pb-5">
          <p className="text-[28px] font-extrabold leading-8 lg:text-[34px] lg:leading-10">{user.companyName}</p>
          <p className="mb-4 text-lg text-muted">Site report, {formatDate(new Date())}</p>
          <p className="max-w-[62ch] text-xl leading-7">{summary.join(' ')}</p>
        </header>

        <section className="mb-9">
          <h2 className="mb-2 text-xl">Work against time</h2>
          {projects.map((p) => (
            <div key={p.id} className="grid break-inside-avoid items-center gap-x-8 gap-y-1 border-t border-rule py-3 lg:grid-cols-[220px_1fr_150px] print:grid-cols-[170px_1fr_120px]">
              <div className="flex justify-between gap-4 lg:block print:block">
                <p className="mb-1.5"><span className="block font-semibold leading-5">{p.name}</span><span className="text-[15px] text-muted">{p.zone}</span></p>
                <Status value={p.status} className="self-start" />
              </div>
              <TrackLine project={p} />
              <p className="flex items-baseline justify-between lg:block lg:text-right print:block print:text-right">
                <span className="block text-[26px] font-extrabold leading-7">{p.progressPercent}%</span>
                {p.status !== 'completed' && <Schedule project={p} className="text-[15px]" />}
              </p>
            </div>
          ))}
        </section>

        <section className="mb-9">
          <h2 className="mb-2 text-xl">Money</h2>
          <table className="data -mx-3 !w-[calc(100%+1.5rem)] max-lg:mx-0 max-lg:!w-full [&_tr]:max-lg:!px-0">
            <thead><tr><th>Project</th><th className="lg:w-[34%]">Spent against budget</th><th className="num">Left</th><th className="num">Supplier dues</th></tr></thead>
            <tbody>
              {projects.map((p) => {
                const left = p.budgetCr - p.budgetUsedCr
                return (
                  <tr key={p.id}>
                    <td className="font-semibold max-lg:col-span-2">{p.name}</td>
                    <td className="max-lg:col-span-2">
                      <span className="leading-5">{formatCurrency(p.budgetUsedCr)} of {formatCurrency(p.budgetCr)}</span>
                      <div aria-hidden className="relative mt-1 h-2.5">
                        <div className="absolute inset-y-0 left-0 bg-rule" style={{ width: `${(p.budgetCr / widest) * 100}%` }} />
                        <div className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${(Math.min(p.budgetUsedCr, p.budgetCr) / widest) * 100}%` }} />
                        {left < 0 && <div className="absolute inset-y-0 bg-stop" style={{ left: `${(p.budgetCr / widest) * 100}%`, width: `${(-left / widest) * 100}%` }} />}
                      </div>
                    </td>
                    <td data-label="Left" className={cn('num', left < 0 && 'font-semibold text-stop')}>{left < 0 ? `${formatCurrency(-left)} over` : formatCurrency(left)}</td>
                    <td data-label="Supplier dues" className="num">{rupees(dues(p.id))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="mb-2 text-xl">People and safety</h2>
          <dl className="grid grid-cols-[1fr_auto] gap-y-2 border-t border-rule pt-3 lg:max-w-md [&>dd]:text-right">
            <dt>On site today</dt><dd>{onSite} of {workers.length}</dd>
            <dt>Incidents in the last 30 days</dt><dd>{recent}</dd>
            <dt>Days since the last incident</dt><dd>{safe ?? 'None logged'}</dd>
            <dt>Crew without a certificate</dt><dd>{workers.filter((w) => !w.certifications?.length).length}</dd>
          </dl>
        </section>
      </article>
    </>
  )
}
