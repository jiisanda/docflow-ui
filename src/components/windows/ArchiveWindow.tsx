import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Archive, RotateCcw } from 'lucide-react'
import { listArchive, unarchiveDocument, type DocMeta } from '../../api/documents'
import { errorMessage, formatDate, formatSize, plural } from '../../lib/format'
import WindowChrome from './WindowChrome'
import EmptyState from '../ui/EmptyState'
import FileGlyph from '../ui/FileGlyph'

interface Props {
  onClose: () => void
  onPreview: (doc: DocMeta) => void
  zIndex?: number
  onFocus?: () => void
}

function Detail({ doc }: { doc: DocMeta }) {
  const rows: [string, string][] = [
    ['Type', doc.file_type ?? '—'],
    ['Size', formatSize(doc.size)],
    ['Added', formatDate(doc.created_at)],
    ...(doc.tags?.length ? [['Tags', doc.tags.join(', ')] as [string, string]] : []),
    ...(doc.categories?.length ? [['Categories', doc.categories.join(', ')] as [string, string]] : []),
  ]
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex flex-col items-center gap-2 pt-1 text-center">
        <span className="flex size-12 items-center justify-center rounded-xl border border-line bg-surface">
          <FileGlyph type={doc.file_type} size={22} />
        </span>
        <span className="break-all text-xs font-medium text-ink">{doc.name}</span>
      </div>
      <dl className="flex flex-col gap-2 border-t border-line pt-3 text-[11.5px]">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-ink-faint">{k}</dt>
            <dd className="break-all text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default function ArchiveWindow({ onClose, onPreview, zIndex, onFocus }: Props) {
  const qc = useQueryClient()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { data, isLoading, isError } = useQuery({ queryKey: ['archive'], queryFn: listArchive })
  const items: DocMeta[] = data?.response ?? []
  const selected = items.find((d) => d.id === selectedId)

  const unarchiveMut = useMutation({
    mutationFn: (name: string) => unarchiveDocument(name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['archive'] })
      qc.invalidateQueries({ queryKey: ['documents'] })
      setSelectedId(null)
    },
  })

  return (
    <WindowChrome title="Archive" defaultWidth={640} defaultHeight={400} defaultX={240} defaultY={150} onClose={onClose} zIndex={zIndex} onFocus={onFocus}>
      <div className="flex h-full">
        <div className="flex min-w-0 flex-1 flex-col border-r border-line">
          <div className="flex h-11 shrink-0 items-center border-b border-line px-4">
            <span className="text-xs text-ink-muted">{plural(items.length, 'item')}</span>
          </div>
          {unarchiveMut.isError && (
            <p role="alert" className="mx-3 mt-2 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">{errorMessage(unarchiveMut.error)}</p>
          )}
          <div className="min-h-0 flex-1 overflow-auto p-2">
            {isLoading ? (
              <p className="p-4 text-center text-sm text-ink-muted">Loading…</p>
            ) : isError ? (
              <EmptyState icon={<Archive size={28} />} title="Couldn't load the archive" />
            ) : items.length === 0 ? (
              <EmptyState icon={<Archive size={28} />} title="Archive is empty" hint="Archive files to keep them off your desktop without deleting them." />
            ) : (
              <ul>
                {items.map((doc) => (
                  <li key={doc.id}>
                    <div className={`flex items-center justify-between gap-3 rounded-lg px-3 py-1.5 ${selectedId === doc.id ? 'bg-bark/10' : 'hover:bg-bark/5'}`}>
                      <button className="flex min-w-0 flex-1 items-center gap-2.5 py-0.5 text-left"
                        onClick={() => setSelectedId(doc.id)} onDoubleClick={() => onPreview(doc)}>
                        <FileGlyph type={doc.file_type} size={16} />
                        <span className="truncate text-sm text-ink">{doc.name}</span>
                      </button>
                      <button className="btn btn-ghost btn-sm shrink-0" disabled={unarchiveMut.isPending}
                        onClick={() => unarchiveMut.mutate(doc.name)}>
                        <RotateCcw size={13} /> Restore
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <aside className="w-48 shrink-0 overflow-auto bg-sunken/60">
          {selected ? <Detail doc={selected} /> : (
            <p className="flex h-full items-center justify-center p-4 text-center text-[11.5px] text-ink-faint">Select a file to see its details.</p>
          )}
        </aside>
      </div>
    </WindowChrome>
  )
}
