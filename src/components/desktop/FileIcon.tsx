import type { MouseEvent } from 'react'
import type { DocMeta } from '../../api/documents'
import { formatSize, formatDate } from '../../lib/format'
import FileGlyph from '../ui/FileGlyph'

interface Props {
  doc: DocMeta
  selected: boolean
  onSelect: () => void
  onOpen: () => void
  onContextMenu: (e: MouseEvent) => void
}

export default function FileIcon({ doc, selected, onSelect, onOpen, onContextMenu }: Props) {
  return (
    <button
      type="button"
      className={`group chrome flex w-24 flex-col items-center gap-1.5 rounded-lg p-2 text-center outline-offset-0 ${selected ? 'bg-bark/10' : 'hover:bg-bark/5'}`}
      title={`${doc.name}\n${formatSize(doc.size)} · ${formatDate(doc.created_at)}`}
      onClick={(e) => { e.stopPropagation(); onSelect() }}
      onDoubleClick={onOpen}
      onKeyDown={(e) => { if (e.key === 'Enter') onOpen() }}
      onContextMenu={onContextMenu}
    >
      <span className="flex size-14 items-center justify-center rounded-xl border border-line bg-surface shadow-sm transition-transform group-hover:-translate-y-0.5">
        <FileGlyph type={doc.file_type} size={26} />
      </span>
      <span className={`line-clamp-2 max-w-full break-all px-1 text-[11.5px] leading-tight ${selected ? 'rounded bg-bark text-on-bark' : 'text-ink'}`}>
        {doc.name}
      </span>
      {doc.tags && doc.tags.length > 0 && (
        <span className="max-w-full truncate text-[10px] text-ink-faint">{doc.tags.join(' · ')}</span>
      )}
    </button>
  )
}
