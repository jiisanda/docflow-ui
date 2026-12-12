import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Trash2, RotateCcw } from 'lucide-react'
import { listTrash, emptyTrash, restoreDocument, type DocMeta } from '../../api/documents'
import { errorMessage, plural } from '../../lib/format'
import WindowChrome from './WindowChrome'
import EmptyState from '../ui/EmptyState'
import FileGlyph from '../ui/FileGlyph'

interface Props { onClose: () => void; zIndex?: number; onFocus?: () => void }

// The trash endpoint returns rows either bare or wrapped as { DocumentMetadata: … }.
type TrashRow = DocMeta | { DocumentMetadata: DocMeta }
const unwrap = (row: TrashRow): DocMeta => ('DocumentMetadata' in row ? row.DocumentMetadata : row)

export default function TrashWindow({ onClose, zIndex, onFocus }: Props) {
  const qc = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const { data, isLoading, isError } = useQuery({ queryKey: ['trash'], queryFn: listTrash })
  const items = ((data?.response ?? []) as TrashRow[]).map(unwrap)

  const emptyMut = useMutation({
    mutationFn: emptyTrash,
    onSuccess: () => { setConfirming(false); qc.invalidateQueries({ queryKey: ['trash'] }) },
  })
  const restoreMut = useMutation({
    mutationFn: (name: string) => restoreDocument(name),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trash'] })
      qc.invalidateQueries({ queryKey: ['documents'] })
    },
  })
  const failure = emptyMut.error ?? restoreMut.error

  return (
    <WindowChrome title="Trash" defaultWidth={480} defaultHeight={380} defaultX={200} defaultY={130} onClose={onClose} zIndex={zIndex} onFocus={onFocus}>
      <div className="flex h-full flex-col">
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
          <span className="text-xs text-ink-muted">{plural(items.length, 'item')}</span>
          {confirming ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-ink">Delete {plural(items.length, 'file')} for good?</span>
              <button className="btn btn-secondary btn-sm" onClick={() => setConfirming(false)}>Cancel</button>
              <button className="btn btn-danger btn-sm" disabled={emptyMut.isPending} onClick={() => emptyMut.mutate()}>
                {emptyMut.isPending ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          ) : (
            <button className="btn btn-secondary btn-sm" disabled={items.length === 0} onClick={() => setConfirming(true)}>
              Empty Trash
            </button>
          )}
        </div>

        {failure && <p role="alert" className="mx-3 mt-2 rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">{errorMessage(failure)}</p>}

        <div className="min-h-0 flex-1 overflow-auto p-2">
          {isLoading ? (
            <p className="p-4 text-center text-sm text-ink-muted">Loading…</p>
          ) : isError ? (
            <EmptyState icon={<Trash2 size={28} />} title="Couldn't load Trash" />
          ) : items.length === 0 ? (
            <EmptyState icon={<Trash2 size={28} />} title="Trash is empty" hint="Files you delete stay here until you empty it." />
          ) : (
            <ul>
              {items.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 hover:bg-bark/5">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <FileGlyph type={doc.file_type} size={16} />
                    <span className="truncate text-sm text-ink">{doc.name}</span>
                  </span>
                  <button className="btn btn-ghost btn-sm shrink-0" disabled={restoreMut.isPending}
                    onClick={() => restoreMut.mutate(doc.name)}>
                    <RotateCcw size={13} /> Restore
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </WindowChrome>
  )
}
