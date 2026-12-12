import { useState } from 'react'
import AuthScreen from './components/auth/AuthScreen'
import Desktop from './components/desktop/Desktop'

function getStoredUser(): string | null {
  const token = localStorage.getItem('access_token')
  if (!token) return null
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    if (payload.exp && payload.exp * 1000 < Date.now()) return null
    return payload.username ?? null
  } catch {
    return null
  }
}

/** Reset links look like https://host/?reset=<token>. */
const readResetToken = () => new URLSearchParams(window.location.search).get('reset')

export default function App() {
  const [username, setUsername] = useState<string | null>(getStoredUser)
  const [resetToken, setResetToken] = useState<string | null>(readResetToken)

  const clearResetToken = () => {
    // Drop the token from the address bar so it doesn't linger in history or get re-used.
    window.history.replaceState(null, '', window.location.pathname)
    setResetToken(null)
  }

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    setUsername(null)
  }

  // A reset link wins over an existing session: whoever opened it wants that form.
  if (!username || resetToken) {
    return (
      <AuthScreen
        onAuth={() => setUsername(getStoredUser())}
        resetToken={resetToken}
        onResetDone={() => { clearResetToken(); handleLogout() }}
      />
    )
  }

  return <Desktop username={username} onLogout={handleLogout} />
}
