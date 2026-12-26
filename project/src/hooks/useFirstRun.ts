import { useEffect, useState } from 'react'

const seen = new Set<string>()

/** True for the first `ms` that something is on screen, once each time the app is opened. */
export function useFirstRun(key: string, ms: number): boolean {
  const [first, setFirst] = useState(() => !seen.has(key))
  useEffect(() => {
    if (!first) return
    seen.add(key)
    const timer = setTimeout(() => setFirst(false), ms)
    return () => clearTimeout(timer)
  }, [first, key, ms])
  return first
}
