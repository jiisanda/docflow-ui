import { useState, type FormEvent, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import { login, register, requestPasswordReset, resetPassword, PASSWORD_MIN, PASSWORD_MAX } from '../../api/auth'
import { errorMessage } from '../../lib/format'

type Mode = 'login' | 'register' | 'forgot' | 'reset'

interface Props {
  onAuth: () => void
  /** Token from a password reset link; opens the "choose a new password" form. */
  resetToken?: string | null
  onResetDone?: () => void
  /** Shown above the form, e.g. why the user is being asked to sign in. */
  intro?: string
}

const HEADINGS: Record<Mode, { title: string; sub: string }> = {
  login: { title: 'Sign in', sub: 'Welcome back to DocFlow.' },
  register: { title: 'Create an account', sub: 'Store, find and share your documents.' },
  forgot: { title: 'Reset your password', sub: "Enter your account's email and we'll send you a reset link." },
  reset: { title: 'Choose a new password', sub: `Use ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.` },
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>
}

function Notice({ kind, children }: { kind: 'error' | 'ok'; children: ReactNode }) {
  const Icon = kind === 'error' ? AlertCircle : CheckCircle2
  return (
    <div role={kind === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2 rounded-lg px-3 py-2 text-[13px] ${kind === 'error' ? 'bg-danger-soft text-danger' : 'bg-ok-soft text-ok'}`}>
      <Icon size={15} className="mt-px shrink-0" />
      <span>{children}</span>
    </div>
  )
}

export default function AuthScreen({ onAuth, resetToken, onResetDone, intro }: Props) {
  const [mode, setMode] = useState<Mode>(resetToken ? 'reset' : 'login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const go = (m: Mode, keepNotice = false) => {
    setMode(m); setError(''); setPassword(''); setConfirm('')
    if (!keepNotice) setNotice('')
  }

  const submit = useMutation({
    mutationFn: async (): Promise<void> => {
      if (mode === 'login') {
        const data = await login({ username, password })
        localStorage.setItem('access_token', data.access_token)
      } else if (mode === 'register') {
        await register({ username, email, password })
      } else if (mode === 'forgot') {
        await requestPasswordReset(email)
      } else {
        await resetPassword(resetToken ?? '', password)
      }
    },
    onSuccess: () => {
      if (mode === 'login') return onAuth()
      if (mode === 'register') { setNotice('Account created. Sign in to continue.'); return go('login', true) }
      if (mode === 'forgot') return setNotice('If that email has an account, a reset link is on its way. It works for 30 minutes.')
      onResetDone?.()
      setNotice('Password changed. Sign in with your new password.')
      go('login', true)
    },
    onError: (err) => setError(errorMessage(err)),
  })

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const settingPassword = mode === 'register' || mode === 'reset'
    if (settingPassword && (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)) {
      return setError(`Password must be ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`)
    }
    if (mode === 'reset' && password !== confirm) return setError("The two passwords don't match.")
    submit.mutate()
  }

  const busy = submit.isPending
  const { title, sub } = HEADINGS[mode]
  const submitLabel = {
    login: busy ? 'Signing in…' : 'Sign in',
    register: busy ? 'Creating account…' : 'Create account',
    forgot: busy ? 'Sending…' : 'Send reset link',
    reset: busy ? 'Saving…' : 'Set new password',
  }[mode]

  return (
    <div className="flex h-screen w-screen items-center justify-center overflow-auto bg-desk p-4">
      <div className="w-full max-w-[360px]">
        <p className="chrome mb-6 text-center text-lg font-semibold tracking-tight text-bark">DocFlow</p>

        <div className="panel p-6">
          <h1 className="text-[17px] font-semibold text-ink">{title}</h1>
          <p className="mt-1 mb-5 text-[13px] leading-relaxed text-ink-muted">{sub}</p>
          {intro && mode === 'login' && (
            <p className="-mt-2 mb-4 rounded-lg bg-sunken px-3 py-2 text-[13px] text-ink">{intro}</p>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate={mode === 'login'}>
            {(mode === 'login' || mode === 'register') && (
              <Field label="Username">
                <input className="field" required autoFocus autoComplete="username"
                  value={username} onChange={(e) => setUsername(e.target.value)} />
              </Field>
            )}
            {(mode === 'register' || mode === 'forgot') && (
              <Field label="Email">
                <input className="field" required type="email" autoComplete="email" autoFocus={mode === 'forgot'}
                  value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
            )}
            {mode !== 'forgot' && (
              <Field label={mode === 'reset' ? 'New password' : 'Password'}>
                <input className="field" required type="password" autoFocus={mode === 'reset'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
            )}
            {mode === 'reset' && (
              <Field label="Repeat new password">
                <input className="field" required type="password" autoComplete="new-password"
                  value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </Field>
            )}

            {error && <Notice kind="error">{error}</Notice>}
            {notice && !error && <Notice kind="ok">{notice}</Notice>}

            <button type="submit" disabled={busy || (mode === 'forgot' && !!notice)} className="btn btn-primary mt-1 w-full py-2.5">
              {submitLabel}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between text-[13px]">
            {mode === 'login' && <>
              <button className="text-ink-muted hover:text-ink hover:underline" onClick={() => go('forgot')}>Forgot password?</button>
              <button className="font-medium text-bark hover:underline" onClick={() => go('register')}>Create an account</button>
            </>}
            {mode === 'register' && <>
              <span className="text-ink-muted">Already have an account?</span>
              <button className="font-medium text-bark hover:underline" onClick={() => go('login')}>Sign in</button>
            </>}
            {(mode === 'forgot' || mode === 'reset') && (
              <button className="text-ink-muted hover:text-ink hover:underline" onClick={() => { if (mode === 'reset') onResetDone?.(); go('login') }}>
                Back to sign in
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
