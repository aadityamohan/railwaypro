import { cn, humanize, STATUS } from '@/utils'

const lamps = [
  ['proceed', 'bg-[#2BE07F]'],
  ['caution', 'bg-[#FFB81C]'],
  ['stop', 'bg-[#FF4B42]'],
] as const

/** A three-aspect signal head and its meaning. Position tells the same as colour. */
export function Status({ value, className }: { value: string; className?: string }) {
  const [label, aspect] = STATUS[value] ?? [humanize(value), 'off']
  return (
    <span className={cn('inline-flex items-center gap-2 whitespace-nowrap text-[15px] font-semibold', className)}>
      <span aria-hidden className="flex flex-col gap-[2px] rounded-full bg-ink p-[3px]">
        {lamps.map(([a, lit]) => <span key={a} className="h-[5px] w-[5px] rounded-full bg-[#4A5355]"><span className={cn('lamp block h-full rounded-full', lit, a !== aspect && 'opacity-0')} /></span>)}
      </span>
      {label}
    </span>
  )
}
