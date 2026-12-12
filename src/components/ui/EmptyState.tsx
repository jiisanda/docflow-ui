import type { ReactNode } from 'react'

export default function EmptyState({ icon, title, hint }: { icon: ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
      <div className="text-ink-faint">{icon}</div>
      <p className="text-sm font-medium text-ink-muted">{title}</p>
      {hint && <p className="max-w-60 text-xs text-ink-faint">{hint}</p>}
    </div>
  )
}
