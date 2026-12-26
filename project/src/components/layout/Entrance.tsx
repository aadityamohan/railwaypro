import type { ReactNode } from 'react'
import { useFirstRun } from '@/hooks/useFirstRun'
import { cn } from '@/utils'

/** Pages before the app: a station name board beside the line, then the form */
export function Entrance({ children }: { children: ReactNode }) {
  const laying = useFirstRun('entrance', 600)
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
      <div className={cn('flex flex-col justify-end overflow-hidden px-5 pt-8 lg:px-12 lg:pt-16', laying && 'laying')}>
        <div className="mx-auto w-full max-w-[600px]">
          <div className="name-board border-4 border-ink bg-board px-4 pb-3 pt-4 text-center lg:pb-7 lg:pt-9">
            <p lang="hi" className="text-[26px] font-extrabold leading-9 lg:text-[50px] lg:leading-[64px]">रेलबिल्ड प्रो</p>
            <p className="text-[36px] font-extrabold leading-9 lg:text-[72px] lg:leading-[68px]">RailBuild Pro</p>
          </div>
          <div aria-hidden className="flex h-8 justify-between px-[14%] lg:h-[24vh] [&>span]:w-3 [&>span]:bg-ink lg:[&>span]:w-5"><span /><span /></div>
        </div>
        <div aria-hidden className="laid relative -mx-5 h-[18px] lg:-mx-12" />
        <p className="py-3 text-center text-[17px] leading-6 lg:py-9 lg:text-xl">Site management for railway construction</p>
      </div>
      <main className="flex flex-col justify-center border-ink bg-sheet px-5 py-7 lg:border-l-[3px] lg:px-14">
        <div className="mx-auto w-full max-w-[420px]">{children}</div>
      </main>
    </div>
  )
}
