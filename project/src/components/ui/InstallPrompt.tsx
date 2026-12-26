import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import { useCurrentUser } from '@/store'
import { Button } from './Button'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallPrompt() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const user = useCurrentUser()

  useEffect(() => {
    function handler(e: Event) {
      e.preventDefault()
      setPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  if (!prompt || !user) return null // on the login screen it would cover the demo buttons

  return (
    <div className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2 rounded border-2 border-ink bg-sheet py-2 pl-4 pr-1 lg:inset-x-auto lg:bottom-4 lg:right-4 print:hidden">
      <p className="flex-1 text-[15px] leading-tight"><b className="font-semibold">Install the app.</b> It opens without signal.</p>
      {/* the browser lets a prompt be used once, whatever the answer */}
      <Button onClick={async () => { await prompt.prompt(); setPrompt(null) }}>Install</Button>
      <button onClick={() => setPrompt(null)} aria-label="Not now" className="grid h-11 w-11 place-items-center"><X size={20} /></button>
    </div>
  )
}
