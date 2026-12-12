import type { MouseEvent } from 'react'
import { Loader2, SearchX } from 'lucide-react'
import type { DocMeta, SearchResult } from '../../api/documents'
import { formatDate, formatSize, plural } from '../../lib/format'
import FileGlyph from '../ui/FileGlyph'
import EmptyState from '../ui/EmptyState'
import Highlighted from '../ui/Highlighted'

interface Props {
  query: string
  results: SearchResult[]
  total: number
  loading: boolean
  onOpen: (doc: DocMeta) => void
  onContextMenu: (e: MouseEvent, doc: DocMeta) => void
}

export default function SearchResults({ query, results, total, loading, onOpen, onContextMenu }: Props) {
  if (!loading && results.length === 0) {
    return <EmptyState icon={<SearchX size={28} />} title={`Nothing found for “${query}”`} hint="Search looks in file names, tags, categories and the text inside PDFs, Word and text files." />
  }

  return (
    <div className="mx-auto max-w-3xl p-6 pr-28">
      <p className="mb-3 flex items-center gap-2 text-xs text-ink-muted">
        {loading && <Loader2 size={12} className="animate-spin" />}
        {total > results.length ? `Showing ${results.length} of ${total} results` : plural(total, 'result')}
      </p>
      <ul className="flex flex-col gap-1.5">
        {results.map(({ document: doc, snippet, name_highlight }) => (
          <li key={doc.id}>
            <button
              className="panel flex w-full items-start gap-3 p-3 text-left shadow-none transition-colors hover:border-line-strong hover:bg-surface"
              onClick={(e) => { e.stopPropagation(); onOpen(doc) }}
              onContextMenu={(e) => onContextMenu(e, doc)}
            >
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-sunken">
                <FileGlyph type={doc.file_type} size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink">
                  <Highlighted text={name_highlight ?? doc.name} />
                </span>
                {snippet && (
                  <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-relaxed text-ink-muted">
                    …<Highlighted text={snippet.replace(/\s+/g, ' ').trim()} />…
                  </span>
                )}
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-faint">
                  <span>{formatSize(doc.size)}</span>
                  <span aria-hidden>·</span>
                  <span>{formatDate(doc.created_at)}</span>
                  {doc.status === 'archived' && <span className="chip">archived</span>}
                  {doc.tags?.map((t) => <span key={t} className="chip">{t}</span>)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
