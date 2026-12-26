import { Copy, LogOut } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useCurrentUser } from '@/store'
import { signOut } from '@/services/auth.service'
import { Button } from '@/components/ui/Button'
import { humanize } from '@/utils'

const ROLE = {
  admin: 'You can add, change and delete everything.',
  manager: 'You can add and change everything, but not delete.',
  worker: 'You can add tasks, move them, fill in safety checks and log incidents.',
}

export function SettingsPage() {
  const user = useCurrentUser()!

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(user.companyId!)
      toast.success('Invite code copied')
    } catch {
      toast.error('Could not copy. Write the code down instead.')
    }
  }

  return (
    <div className="max-w-2xl">
      <section className="sheet mb-8 px-5 py-6">
        <h2>Bring in your team</h2>
        <p className="mb-5 mt-1 text-muted">They choose “Create an account” and enter this code. Everyone starts as a worker.</p>
        <div className="flex flex-wrap items-center gap-4">
          <p className="border-[3px] border-ink bg-board px-5 pb-1 pt-2.5 text-[40px] font-extrabold leading-10 tracking-[0.12em]">{user.companyId}</p>
          <Button variant="secondary" icon={<Copy size={18} />} onClick={copyCode}>Copy code</Button>
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-2">You</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-8 gap-y-2 border-t border-rule pt-3 [&>dt]:text-muted">
          <dt>Name</dt><dd>{user.name}</dd>
          <dt>Email</dt><dd className="break-all">{user.email}</dd>
          <dt>Company</dt><dd>{user.companyName}</dd>
          <dt>Role</dt><dd>{humanize(user.role)}<span className="block text-[15px] leading-5 text-muted">{ROLE[user.role]}</span></dd>
        </dl>
      </section>

      <Button variant="secondary" icon={<LogOut size={18} />} onClick={() => signOut()}>Sign out</Button>
      <p className="mt-8 text-[15px] text-muted">RailBuild Pro 1.0, by Aaditya Mohan</p>
    </div>
  )
}
