import type { CSSProperties } from 'react'
import { schedule, timeElapsed } from '@/lib/insights'
import { cn, formatDate } from '@/utils'
import type { Project } from '@/types'

/**
 * The line itself, as wide as its parent. Track is laid as far as the work has got.
 * The stretch between the railhead and the time gone is red when behind, green when ahead.
 */
export function Track({ project: p }: { project: Project }) {
  const done = Math.min(100, Math.max(0, p.progressPercent))
  const due = p.status === 'completed' ? null : timeElapsed(p)
  const gap = schedule(p)?.gap ?? 0
  return (
    // Everything is full width and clipped or moved to its place, so changes can animate without layout
    <div className="relative h-[18px]" style={{ '--done': `${done}%` } as CSSProperties} aria-hidden>
      <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-[#8D9899]" />
      <div className="laid absolute inset-0 bg-ground" />
      {due !== null && gap !== 0 && (
        <div
          className={cn('gap absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2', gap < 0 ? 'bg-stop' : 'bg-[#16A05A]')}
          style={{ clipPath: `inset(0 ${100 - Math.max(done, due)}% 0 ${Math.min(done, due)}%)` }}
        />
      )}
      {/* a box one track long, waiting off the start: moving it by --done puts its right edge at the railhead */}
      {done > 0 && <div className="railhead pointer-events-none absolute -inset-y-[3px] right-full w-full"><div className="ml-auto h-full w-[5px] bg-ink" /></div>}
    </div>
  )
}

export function Schedule({ project, className }: { project: Project; className?: string }) {
  const s = schedule(project)
  if (!s) return <span className={cn('text-muted', className)}>No dates set</span>
  const late = s.text.includes('past') || s.gap < 0
  return <span className={cn('font-semibold', late ? 'text-stop' : s.gap > 0 ? 'text-proceed' : 'text-muted', className)}>{s.text}</span>
}

/** Track with a kilometre post at the time gone, for one project by itself */
export function TrackLine({ project: p }: { project: Project }) {
  const due = p.status === 'completed' ? null : timeElapsed(p)
  return (
    <div
      role="img"
      aria-label={`${p.progressPercent}% of work done${due === null ? '' : `, ${due}% of planned time gone`}`}
      className="w-full"
    >
      {due !== null && (
        <div className="relative h-7">
          {/* shifted by its own share, so the plate stays inside the line at both ends */}
          <div className="absolute top-0 border border-ink bg-board px-1.5 text-[13px] font-semibold leading-5" style={{ left: `${due}%`, transform: `translateX(-${due}%)` }}>
            Today
          </div>
          <div className="absolute bottom-0 top-5 w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${due}%` }} />
        </div>
      )}
      <Track project={p} />
      <div className="mt-1.5 flex justify-between text-sm text-muted">
        <span>{formatDate(p.startDate)}</span>
        <span>{formatDate(p.targetDate)}</span>
      </div>
    </div>
  )
}
