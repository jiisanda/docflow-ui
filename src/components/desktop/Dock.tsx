import type { ReactNode } from 'react'
import { Archive, Trash2 } from 'lucide-react'

function DockItem({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group chrome flex w-14 flex-col items-center gap-1 rounded-lg py-1.5 hover:bg-bark/5">
      <span className="flex size-10 items-center justify-center rounded-xl border border-line bg-surface shadow-sm transition-transform group-hover:-translate-y-0.5">
        {icon}
      </span>
      <span className="text-[10.5px] text-ink-muted">{label}</span>
    </button>
  )
}

export default function Dock({ onTrash, onArchive }: { onTrash: () => void; onArchive: () => void }) {
  return (
    <nav aria-label="Places" className="absolute top-1/2 right-4 flex -translate-y-1/2 flex-col items-center gap-1 rounded-2xl border border-line bg-surface/60 p-1.5 backdrop-blur">
      <DockItem icon={<Archive size={19} className="text-bark" />} label="Archive" onClick={onArchive} />
      <DockItem icon={<Trash2 size={19} className="text-danger" />} label="Trash" onClick={onTrash} />
    </nav>
  )
}
