import { useEffect, useRef, type ReactNode } from 'react'
import { Eye, Info, Download, Link, Mail, Archive, Trash2 } from 'lucide-react'

interface Props {
  x: number
  y: number
  onClose: () => void
  onPreview: () => void
  onDetails: () => void
  onDownload: () => void
  onShareLink: () => void
  onShareMail: () => void
  onArchive: () => void
  onDelete: () => void
}

const MENU_W = 196
const MENU_H = 262

function Item({ icon, label, onClick, danger }: { icon: ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button role="menuitem" className={`menu-item ${danger ? 'text-danger' : ''}`} onClick={onClick}>
      <span className={danger ? '' : 'text-ink-muted'}>{icon}</span>
      {label}
    </button>
  )
}

const Divider = () => <div className="my-1 h-px bg-line" />

export default function ContextMenu({ x, y, onClose, onPreview, onDetails, onDownload, onShareLink, onShareMail, onArchive, onDelete }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const click = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) onClose() }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('mousedown', click)
    window.addEventListener('keydown', key)
    ref.current?.querySelector('button')?.focus()
    return () => { window.removeEventListener('mousedown', click); window.removeEventListener('keydown', key) }
  }, [onClose])

  const run = (fn: () => void) => () => { fn(); onClose() }

  return (
    <div ref={ref} role="menu" className="panel chrome fixed z-50 p-1"
      style={{ left: Math.min(x, window.innerWidth - MENU_W - 8), top: Math.min(y, window.innerHeight - MENU_H - 8), width: MENU_W }}>
      <Item icon={<Eye size={14} />} label="Open" onClick={run(onPreview)} />
      <Item icon={<Info size={14} />} label="Details and tags" onClick={run(onDetails)} />
      <Item icon={<Download size={14} />} label="Download" onClick={run(onDownload)} />
      <Divider />
      <Item icon={<Link size={14} />} label="Create share link" onClick={run(onShareLink)} />
      <Item icon={<Mail size={14} />} label="Send by email" onClick={run(onShareMail)} />
      <Divider />
      <Item icon={<Archive size={14} />} label="Archive" onClick={run(onArchive)} />
      <Item icon={<Trash2 size={14} />} label="Move to Trash" onClick={run(onDelete)} danger />
    </div>
  )
}
