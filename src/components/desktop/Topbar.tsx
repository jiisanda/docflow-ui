import { useEffect, useRef, useState } from 'react'
import { Search, Bell, ChevronDown, KeyRound, LogOut } from 'lucide-react'

interface Props {
  username: string
  searchOpen: boolean
  onSearch: () => void
  notifCount: number
  onNotif: () => void
  onChangePassword: () => void
  onLogout: () => void
}

function UserMenu({ username, onChangePassword, onLogout }: Pick<Props, 'username' | 'onChangePassword' | 'onLogout'>) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('mousedown', close)
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('mousedown', close); window.removeEventListener('keydown', esc) }
  }, [open])

  const pick = (fn: () => void) => () => { setOpen(false); fn() }

  return (
    <div ref={ref} className="relative">
      <button className="btn btn-ghost gap-2 text-on-bark/85 hover:bg-white/10 hover:text-on-bark"
        aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="flex size-5 items-center justify-center rounded-full bg-on-bark/20 text-[10px] font-semibold uppercase">
          {username[0]}
        </span>
        <span className="text-xs">{username}</span>
        <ChevronDown size={13} />
      </button>
      {open && (
        <div role="menu" className="panel absolute top-full right-0 z-50 mt-1.5 w-48 p-1">
          <button role="menuitem" className="menu-item" onClick={pick(onChangePassword)}>
            <KeyRound size={14} className="text-ink-muted" /> Change password
          </button>
          <div className="my-1 h-px bg-line" />
          <button role="menuitem" className="menu-item" onClick={pick(onLogout)}>
            <LogOut size={14} className="text-ink-muted" /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export default function Topbar({ username, searchOpen, onSearch, notifCount, onNotif, onChangePassword, onLogout }: Props) {
  const iconBtn = 'btn btn-ghost relative text-on-bark/85 hover:bg-white/10 hover:text-on-bark'
  return (
    <header className="chrome flex h-11 shrink-0 items-center justify-between bg-bark px-4">
      <span className="text-sm font-semibold tracking-tight text-on-bark">DocFlow</span>

      <div className="flex items-center gap-1">
        <button className={`${iconBtn} ${searchOpen ? 'bg-white/10' : ''}`} onClick={onSearch}
          aria-label="Search" title="Search (Ctrl+K)">
          <Search size={16} />
        </button>
        <button className={iconBtn} onClick={onNotif}
          aria-label={notifCount ? `Notifications, ${notifCount} unread` : 'Notifications'} title="Notifications">
          <Bell size={16} />
          {notifCount > 0 && (
            <span className="absolute top-0.5 right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-unread px-0.5 text-[9px] font-bold text-white">
              {notifCount > 9 ? '9+' : notifCount}
            </span>
          )}
        </button>
        <div className="mx-1.5 h-5 w-px bg-white/15" />
        <UserMenu username={username} onChangePassword={onChangePassword} onLogout={onLogout} />
      </div>
    </header>
  )
}
