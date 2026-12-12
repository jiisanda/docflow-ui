import { useEffect, useRef } from 'react'
import { Search, X } from 'lucide-react'
import type { DocMeta } from '../../api/documents'
import { extOf } from '../../lib/format'
import { emptyFilters, isFiltering, type Filters } from './filters'

interface Props {
  docs: DocMeta[]
  filters: Filters
  onChange: (f: Filters) => void
  onClose: () => void
}

export default function FilterBar({ docs, filters, onChange, onClose }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => { inputRef.current?.focus() }, [])

  const exts = [...new Set(docs.map((d) => extOf(d.name)).filter(Boolean))].sort()
  const statuses = [...new Set(docs.map((d) => d.status).filter((s): s is string => !!s))].sort()
  const allTags = [...new Set(docs.flatMap((d) => d.tags ?? []))].sort()

  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch })
  const toggleTag = (t: string) =>
    set({ tags: filters.tags.includes(t) ? filters.tags.filter((x) => x !== t) : [...filters.tags, t] })

  return (
    <div role="search" className="flex shrink-0 flex-col gap-2.5 border-b border-line bg-surface px-4 py-3"
      onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative max-w-md flex-1">
          <Search size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-faint" />
          <span className="sr-only">Search</span>
          <input ref={inputRef} className="field py-1.5 pl-8" placeholder="Search names, tags and categories"
            value={filters.query} onChange={(e) => set({ query: e.target.value })} />
        </label>

        <select className="field w-auto py-1.5" aria-label="File type" value={filters.ext} onChange={(e) => set({ ext: e.target.value })}>
          <option value="">Any type</option>
          {exts.map((x) => <option key={x} value={x}>.{x}</option>)}
        </select>

        <select className="field w-auto py-1.5" aria-label="Visibility" value={filters.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="">Any visibility</option>
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        {isFiltering(filters) && <button className="btn btn-ghost btn-sm" onClick={() => onChange(emptyFilters)}>Clear filters</button>}
        <button className="btn btn-ghost ml-auto" onClick={onClose} aria-label="Close search" title="Close (Esc)"><X size={15} /></button>
      </div>

      {allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] text-ink-faint">Tags</span>
          {allTags.map((t) => {
            const on = filters.tags.includes(t)
            return (
              <button key={t} aria-pressed={on} onClick={() => toggleTag(t)}
                className={`chip ${on ? 'bg-bark text-on-bark' : 'hover:bg-bark/15'}`}>
                {t}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
