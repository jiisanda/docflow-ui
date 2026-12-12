import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { CheckCircle2 } from 'lucide-react'
import { changePassword, PASSWORD_MIN, PASSWORD_MAX } from '../../api/auth'
import { errorMessage } from '../../lib/format'
import WindowChrome from './WindowChrome'

interface Props {
  onClose: () => void
  zIndex?: number
  onFocus?: () => void
}

export default function ChangePasswordWindow({ onClose, zIndex, onFocus }: Props) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')

  const mut = useMutation({
    mutationFn: () => changePassword(current, next),
    onError: (err) => setError(errorMessage(err)),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (next.length < PASSWORD_MIN || next.length > PASSWORD_MAX) {
      return setError(`New password must be ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`)
    }
    if (next !== confirm) return setError("The two new passwords don't match.")
    if (next === current) return setError('The new password is the same as the current one.')
    mut.mutate()
  }

  return (
    <WindowChrome title="Change password" defaultWidth={360} defaultHeight={380}
      defaultX={window.innerWidth / 2 - 180} defaultY={110} onClose={onClose} zIndex={zIndex} onFocus={onFocus}>
      {mut.isSuccess ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <CheckCircle2 size={28} className="text-ok" />
          <p className="text-sm text-ink">Your password has been changed.</p>
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3.5 p-5">
          <label className="block">
            <span className="label">Current password</span>
            <input className="field" type="password" required autoFocus autoComplete="current-password"
              value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          <label className="block">
            <span className="label">New password</span>
            <input className="field" type="password" required autoComplete="new-password"
              value={next} onChange={(e) => setNext(e.target.value)} />
            <span className="mt-1 block text-[11px] text-ink-faint">{PASSWORD_MIN} to {PASSWORD_MAX} characters.</span>
          </label>
          <label className="block">
            <span className="label">Repeat new password</span>
            <input className="field" type="password" required autoComplete="new-password"
              value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </label>

          {error && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger">{error}</p>}

          <div className="mt-1 flex justify-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={mut.isPending}>
              {mut.isPending ? 'Saving…' : 'Change password'}
            </button>
          </div>
        </form>
      )}
    </WindowChrome>
  )
}
