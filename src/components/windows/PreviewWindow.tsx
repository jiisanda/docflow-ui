import { useQuery } from '@tanstack/react-query'
import { FileX2, Loader2 } from 'lucide-react'
import api from '../../api/client'
import type { DocMeta } from '../../api/documents'
import WindowChrome from './WindowChrome'
import EmptyState from '../ui/EmptyState'

interface Props {
  doc: DocMeta
  onClose: () => void
  zIndex?: number
  onFocus?: () => void
}

const TEXT_TYPES = new Set(['text/plain', 'text/csv', 'text/markdown', 'application/json', 'application/xml'])

type Preview = { kind: 'text'; text: string } | { kind: 'image' | 'pdf'; url: string }

async function loadPreview(doc: DocMeta): Promise<Preview> {
  const res = await api.get<Blob>(`/preview/${doc.name}`, { responseType: 'blob' })
  const ft = doc.file_type ?? ''
  if (TEXT_TYPES.has(ft)) {
    const raw = await res.data.text()
    if (ft === 'application/json') {
      try { return { kind: 'text', text: JSON.stringify(JSON.parse(raw), null, 2) } } catch { /* show as-is */ }
    }
    return { kind: 'text', text: raw }
  }
  if (ft.startsWith('image/')) return { kind: 'image', url: URL.createObjectURL(res.data) }
  if (ft === 'application/pdf') return { kind: 'pdf', url: URL.createObjectURL(res.data) }
  throw new Error('unsupported')
}

export default function PreviewWindow({ doc, onClose, zIndex, onFocus }: Props) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['preview', doc.id, doc.name],
    queryFn: () => loadPreview(doc),
    gcTime: 0, // blob URLs are released on close; don't hand a revoked one to the next window
    retry: false,
  })

  // Release the blob when the window closes. (Not in an effect cleanup: StrictMode runs
  // cleanups right after mount in dev, which would revoke the URL while it's on screen.)
  const close = () => {
    if (data && data.kind !== 'text') URL.revokeObjectURL(data.url)
    onClose()
  }

  return (
    <WindowChrome title={doc.name} defaultWidth={760} defaultHeight={560} defaultX={160} defaultY={50}
      onClose={close} zIndex={zIndex} onFocus={onFocus}>
      <div className="flex h-full items-center justify-center bg-sunken">
        {isLoading && (
          <p className="flex items-center gap-2 text-sm text-ink-muted"><Loader2 size={16} className="animate-spin" /> Loading preview…</p>
        )}
        {isError && (
          <EmptyState icon={<FileX2 size={30} />} title="No preview for this file type" hint="Download the file to open it." />
        )}
        {data?.kind === 'image' && <img src={data.url} alt={doc.name} className="max-h-full max-w-full object-contain p-4" />}
        {data?.kind === 'pdf' && <iframe src={data.url} className="h-full w-full border-0" title={doc.name} />}
        {data?.kind === 'text' && (
          <pre className="h-full w-full overflow-auto bg-surface p-4 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap text-ink select-text">
            {data.text}
          </pre>
        )}
      </div>
    </WindowChrome>
  )
}
