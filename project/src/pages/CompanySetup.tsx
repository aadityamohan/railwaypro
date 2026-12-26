import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { createCompany, joinCompany } from '@/lib/firestore'
import { useStore, useCurrentUser } from '@/store'
import { fetchUserDoc, signOut } from '@/services/auth.service'
import { auth } from '@/lib/firebase'
import { Entrance } from '@/components/layout/Entrance'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export function CompanySetupPage() {
  const user = useCurrentUser()!
  const setCurrentUser = useStore((s) => s.setCurrentUser)
  const navigate = useNavigate()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [code, setCode] = useState('')
  const [name, setName] = useState('')

  async function run(e: FormEvent, which: string, action: () => Promise<unknown>) {
    e.preventDefault()
    setBusy(which)
    setError('')
    try {
      await action()
      setCurrentUser(await fetchUserDoc(auth.currentUser!)) // the role and company have changed
      navigate('/')
    } catch (err) {
      console.error(err)
      setError((err as Error).message.startsWith('Company not found') ? (err as Error).message : 'That did not work. Check your signal and try again.')
      setBusy('')
    }
  }

  return (
    <Entrance>
      <h1 className="mb-1 text-[28px] font-extrabold leading-8">Join your company</h1>
      <p className="mb-4 text-muted">Signed in as {user.email}</p>
      <form onSubmit={(e) => run(e, 'join', () => joinCompany(code.trim(), user))} className="flex flex-col gap-4">
        <Input label="Invite code" hint="6 characters. Your admin has it in Settings." required minLength={6} maxLength={6} autoComplete="off" className="uppercase tracking-[0.12em]" value={code} onChange={(e) => setCode(e.target.value)} />
        <Button type="submit" loading={busy === 'join'} disabled={!!busy}>Join</Button>
      </form>
      {error && <p role="alert" className="mt-4 font-semibold text-stop">{error}</p>}

      <section className="mt-8 border-t border-rule pt-6">
        <h2 className="mb-3">Or start a new company</h2>
        <form onSubmit={(e) => run(e, 'create', () => createCompany(name.trim(), user))} className="flex flex-col gap-4">
          <Input label="Company name" hint="You become its admin and get an invite code for your team." required value={name} onChange={(e) => setName(e.target.value)} />
          <Button type="submit" variant="secondary" loading={busy === 'create'} disabled={!!busy}>Start company</Button>
        </form>
      </section>
      <button onClick={() => signOut()} className="link mt-6 min-h-11">Sign out</button>
    </Entrance>
  )
}
