import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Bell } from 'lucide-react'
import {
  getNotifications, setNotificationStatus, markAllNotificationsRead, clearNotifications,
  type Notification,
} from '../../api/documents'
import { errorMessage, timeAgo } from '../../lib/format'
import WindowChrome from './WindowChrome'
import EmptyState from '../ui/EmptyState'

interface Props {
  onClose: () => void
  zIndex?: number
  onFocus?: () => void
}

export default function NotificationsWindow({ onClose, zIndex, onFocus }: Props) {
  const qc = useQueryClient()
  const { data, isLoading, isError } = useQuery({ queryKey: ['notifications'], queryFn: getNotifications })
  const refresh = () => qc.invalidateQueries({ queryKey: ['notifications'] })

  const items: Notification[] = [...(data ?? [])].sort(
    (a, b) => new Date(b.notified_at).getTime() - new Date(a.notified_at).getTime()
  )
  const unread = items.filter((n) => n.status === 'unread').length

  const toggleMut = useMutation({
    mutationFn: (n: Notification) => setNotificationStatus(n.id, n.status === 'unread' ? 'read' : 'unread'),
    onSuccess: refresh,
  })
  const markAllMut = useMutation({ mutationFn: () => markAllNotificationsRead(items[0].id), onSuccess: refresh })
  const clearMut = useMutation({ mutationFn: clearNotifications, onSuccess: refresh })
  const failure = toggleMut.error ?? markAllMut.error ?? clearMut.error

  return (
    <WindowChrome title="Notifications" defaultWidth={400} defaultHeight={440} defaultX={window.innerWidth - 460} defaultY={20}
      onClose={onClose} zIndex={zIndex} onFocus={onFocus}>
      <div className="flex h-full flex-col">
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
          <span className="text-xs text-ink-muted">{unread > 0 ? `${unread} unread` : 'All caught up'}</span>
          <div className="flex items-center gap-1">
            <button className="btn btn-ghost btn-sm" disabled={unread === 0 || markAllMut.isPending} onClick={() => markAllMut.mutate()}>
              Mark all as read
            </button>
            <button className="btn btn-ghost btn-sm" disabled={items.length === 0 || clearMut.isPending} onClick={() => clearMut.mutate()}>
              Clear all
            </button>
          </div>
        </div>

        {failure && <p role="alert" className="mx-3 mt-2 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">{errorMessage(failure)}</p>}

        <div className="min-h-0 flex-1 overflow-auto p-2">
          {isLoading ? (
            <p className="p-4 text-center text-sm text-ink-muted">Loading…</p>
          ) : isError ? (
            <EmptyState icon={<Bell size={28} />} title="Couldn't load notifications" />
          ) : items.length === 0 ? (
            <EmptyState icon={<Bell size={28} />} title="No notifications" hint="You'll see files people share with you here." />
          ) : (
            <ul className="flex flex-col gap-0.5">
              {items.map((n) => {
                const isUnread = n.status === 'unread'
                return (
                  <li key={n.id} className={`flex items-start gap-3 rounded-lg px-3 py-2.5 ${isUnread ? 'bg-bark/5' : ''}`}>
                    <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${isUnread ? 'bg-unread' : 'bg-transparent'}`} />
                    <div className="min-w-0 flex-1">
                      <p className={`text-[13px] leading-snug text-ink ${isUnread ? 'font-medium' : ''}`}>{n.message}</p>
                      <p className="mt-0.5 text-[11px] text-ink-faint">{timeAgo(n.notified_at)}</p>
                    </div>
                    <button className="btn btn-ghost btn-sm shrink-0" disabled={toggleMut.isPending} onClick={() => toggleMut.mutate(n)}>
                      {isUnread ? 'Mark read' : 'Mark unread'}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </WindowChrome>
  )
}
