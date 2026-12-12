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

/** Reset links look like https://host/?reset=<token>, share links like https://host/?share=<id>. */
const readParam = (name: string) => new URLSearchParams(window.location.search).get(name)

/** Drop a one-time parameter from the address bar so it isn't re-used or kept in history. */
function clearParam(name: string) {
  const url = new URL(window.location.href)
  url.searchParams.delete(name)
  window.history.replaceState(null, '', url.pathname + url.search)
}

export default function App() {
  const [username, setUsername] = useState<string | null>(getStoredUser)
  const [resetToken, setResetToken] = useState<string | null>(() => readParam('reset'))
  // Kept through sign-in, so a shared link opened while signed out still opens afterwards.
  const [shareId, setShareId] = useState<string | null>(() => readParam('share'))

  const clearResetToken = () => { clearParam('reset'); setResetToken(null) }
  const clearShareId = () => { clearParam('share'); setShareId(null) }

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
        intro={shareId && !resetToken ? 'Sign in to open the file that was shared with you.' : undefined}
      />
    )
  }

  return <Desktop username={username} onLogout={handleLogout} shareId={shareId} onShareHandled={clearShareId} />
}
