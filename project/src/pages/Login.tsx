import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { signIn, signUp } from '@/services/auth.service'
import { useStore } from '@/store'
import { Entrance } from '@/components/layout/Entrance'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

const DEMO = ['Admin', 'Manager', 'Worker']

export function LoginPage() {
  const navigate = useNavigate()
  const setCurrentUser = useStore((s) => s.setCurrentUser)
  const [joining, setJoining] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', code: '' })
  const field = (key: keyof typeof form) => ({
    required: true, value: form[key], onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })

  async function enter(which: string, email: string, password: string) {
    setBusy(which)
    setError('')
    try {
      setCurrentUser(joining && which === 'form'
        ? await signUp(form.name.trim(), email, password, form.code.trim())
        : await signIn(email, password))
      navigate('/')
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      setError(
        /user-not-found|wrong-password|invalid-credential/.test(msg) ? 'That email and password do not match.'
        : msg.includes('email-already-in-use') ? 'There is already an account with this email. Sign in instead.'
        : msg.includes('Invalid company code') ? msg
        : msg.includes('network') || !navigator.onLine ? 'No connection. Signing in needs signal once; after that the app opens without it.'
        : 'That did not work. Check your details and try again.'
      )
      setBusy('')
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    enter('form', form.email.trim(), form.password)
  }

  return (
    <Entrance>
      <h1 className="mb-4 text-[28px] font-extrabold leading-8">{joining ? 'Create an account' : 'Sign in'}</h1>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {joining && <Input label="Full name" autoComplete="name" {...field('name')} />}
        <Input label="Email" type="email" autoComplete="email" {...field('email')} />
        <div className="relative">
          <Input label="Password" type={showPw ? 'text' : 'password'} minLength={6} hint={joining ? 'At least 6 characters' : undefined} autoComplete={joining ? 'new-password' : 'current-password'} className="pr-20" {...field('password')} />
          <button type="button" aria-pressed={showPw} onClick={() => setShowPw((v) => !v)} className="absolute right-1 top-[26px] min-h-11 px-3 text-[15px] font-semibold">
            {showPw ? 'Hide' : 'Show'}<span className="sr-only"> password</span>
          </button>
        </div>
        {joining && <Input label="Company invite code" hint="6 characters. Your admin has it in Settings." autoComplete="off" minLength={6} maxLength={6} className="uppercase tracking-[0.12em]" {...field('code')} />}
        {error && <p role="alert" className="font-semibold text-stop">{error}</p>}
        <Button type="submit" loading={busy === 'form'} disabled={!!busy}>{joining ? 'Create account' : 'Sign in'}</Button>
      </form>
      <button onClick={() => { setJoining(!joining); setError('') }} className="link mt-2 min-h-11">
        {joining ? 'I already have an account' : 'Create an account with an invite code'}
      </button>

      {!joining && (
        <section className="mt-5 border-t border-rule pt-5">
          <h2>Try the demo</h2>
          <p className="mb-3 text-[15px] text-muted">A sample company. Each role sees different actions.</p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO.map((role) => (
              <Button key={role} variant="secondary" loading={busy === role} disabled={!!busy} onClick={() => enter(role, `${role.toLowerCase()}@demo.test`, 'Demo1234!')}>{role}</Button>
            ))}
          </div>
        </section>
      )}
      <p className="mt-7 text-[15px] text-muted">Made by Aaditya Mohan</p>
    </Entrance>
  )
}
