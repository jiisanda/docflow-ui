import { Fragment, useState, useCallback, useRef, useEffect, type DragEvent } from 'react'
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, SearchX, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import {
  listDocuments, deleteDocument, archiveDocument, downloadDocument, uploadFiles, getNotifications, openSharedLink,
  searchDocuments,
  type DocMeta,
} from '../../api/documents'
import { errorMessage, plural } from '../../lib/format'
import Topbar from './Topbar'
import Dock from './Dock'
import FileIcon from './FileIcon'
import ContextMenu from './ContextMenu'
import FilterBar from './FilterBar'
import SearchResults from './SearchResults'
import { useDebounced } from '../../lib/hooks'
import { invalidateSearchSoon } from '../../lib/search'
import { applyFilters, emptyFilters, isFiltering, type Filters } from './filters'
import EmptyState from '../ui/EmptyState'
import TrashWindow from '../windows/TrashWindow'
import ArchiveWindow from '../windows/ArchiveWindow'
import PreviewWindow from '../windows/PreviewWindow'
import ShareWindow from '../windows/ShareWindow'
import SendWindow from '../windows/SendWindow'
import DetailsWindow from '../windows/DetailsWindow'
import NotificationsWindow from '../windows/NotificationsWindow'
import ChangePasswordWindow from '../windows/ChangePasswordWindow'

interface Props {
  username: string
  onLogout: () => void
  /** A shared link's id from the address bar (?share=…), to open once on arrival. */
  shareId?: string | null
  onShareHandled?: () => void
}

type WinType = 'trash' | 'archive' | 'notif' | 'password' | 'preview' | 'share' | 'send' | 'details'
// Windows tied to one document: one per (type, document); the rest are singletons.
const PER_DOC: WinType[] = ['preview', 'share', 'send', 'details']
interface OpenWindow { id: string; type: WinType; doc?: DocMeta }

type Toast = { kind: 'busy' | 'ok' | 'error'; text: string } | null

export default function Desktop({ username, onLogout, shareId, onShareHandled }: Props) {
  const qc = useQueryClient()
  const [context, setContext] = useState<{ x: number; y: number; doc: DocMeta } | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [windows, setWindows] = useState<OpenWindow[]>([])
  const [winZ, setWinZ] = useState<Record<string, number>>({})
  const topZ = useRef(10)
  const nextWinId = useRef(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [toast, setToast] = useState<Toast>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const showToast = useCallback((t: Toast) => {
    clearTimeout(toastTimer.current)
    setToast(t)
    if (t && t.kind !== 'busy') toastTimer.current = setTimeout(() => setToast(null), t.kind === 'error' ? 6000 : 3000)
  }, [])

  const { data, isLoading, isError } = useQuery({ queryKey: ['documents'], queryFn: () => listDocuments() })
  const refreshDocs = () => { qc.invalidateQueries({ queryKey: ['documents'] }); invalidateSearchSoon(qc) }

  // Poll so the bell picks up files other people share with this user.
  const { data: notifs } = useQuery({ queryKey: ['notifications'], queryFn: getNotifications, refetchInterval: 30_000 })
  const unreadCount = (notifs ?? []).filter((n) => n.status === 'unread').length

  const [showSearch, setShowSearch] = useState(false)
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const closeSearch = () => { setShowSearch(false); setFilters(emptyFilters) }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setShowSearch(true) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Open a shared link once. Each open uses up one of the link's visits, so guard
  // against StrictMode running this effect twice in development.
  const openedShare = useRef<string | null>(null)
  useEffect(() => {
    if (!shareId || openedShare.current === shareId) return
    openedShare.current = shareId
    openSharedLink(shareId)
      .then(({ url, filename }) => {
        showToast({ kind: 'ok', text: `Downloading ${filename}…` })
        window.location.assign(url)
      })
      .catch((err) => showToast({ kind: 'error', text: errorMessage(err, "Couldn't open the shared link.") }))
      .finally(() => onShareHandled?.())
  }, [shareId, onShareHandled, showToast])

  const allDocs: DocMeta[] = data?.response ?? []

  // Typing a query switches to full-text search on the server (names, tags and the text
  // inside files). If search is off or down, fall back to matching names in the browser.
  const query = useDebounced(filters.query.trim(), 250)
  const textSearch = showSearch && query !== ''
  const search = useQuery({
    queryKey: ['search', query, filters.ext, filters.status, filters.tags],
    queryFn: ({ signal }) =>
      searchDocuments({ q: query, ext: filters.ext, visibility: filters.status, tags: filters.tags }, signal),
    enabled: textSearch,
    placeholderData: keepPreviousData,
    retry: false,
  })
  const searchDown = textSearch && search.isError
  const showResults = textSearch && !searchDown && (search.data !== undefined || search.isFetching)
  const docs = applyFilters(allDocs, filters)

  const uploadMut = useMutation({
    mutationFn: (files: File[]) => uploadFiles(files),
    onMutate: (files) => showToast({ kind: 'busy', text: `Uploading ${plural(files.length, 'file')}…` }),
    onSuccess: (_d, files) => { showToast({ kind: 'ok', text: `Uploaded ${plural(files.length, 'file')}.` }); refreshDocs() },
    onError: (err) => showToast({ kind: 'error', text: `Upload failed. ${errorMessage(err, '')}`.trim() }),
  })
  const archiveMut = useMutation({
    mutationFn: (doc: DocMeta) => archiveDocument(doc.name),
    onSuccess: (_d, doc) => { showToast({ kind: 'ok', text: `Archived ${doc.name}.` }); refreshDocs(); qc.invalidateQueries({ queryKey: ['archive'] }) },
    onError: (err) => showToast({ kind: 'error', text: errorMessage(err, 'Could not archive the file.') }),
  })
  const deleteMut = useMutation({
    mutationFn: (doc: DocMeta) => deleteDocument(doc.name),
    onSuccess: (_d, doc) => { showToast({ kind: 'ok', text: `Moved ${doc.name} to Trash.` }); refreshDocs(); qc.invalidateQueries({ queryKey: ['trash'] }) },
    onError: (err) => showToast({ kind: 'error', text: errorMessage(err, 'Could not move the file to Trash.') }),
  })

  const focusWindow = useCallback((id: string) => {
    topZ.current += 1
    const z = topZ.current
    setWinZ((wz) => ({ ...wz, [id]: z }))
  }, [])

  const openWindow = (type: WinType, doc?: DocMeta) => {
    const existing = PER_DOC.includes(type)
      ? windows.find((w) => w.type === type && w.doc?.id === doc?.id)
      : windows.find((w) => w.type === type)
    if (existing) return focusWindow(existing.id)
    const id = `${type}-${nextWinId.current++}`
    setWindows((w) => [...w, { id, type, doc }])
    focusWindow(id)
  }
  const closeWindow = (id: string) => setWindows((w) => w.filter((x) => x.id !== id))

  const startUpload = (files: File[]) => { if (files.length) uploadMut.mutate(files) }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    startUpload(Array.from(e.dataTransfer.files))
  }

  const win = (w: OpenWindow) => {
    const common = { onClose: () => closeWindow(w.id), zIndex: winZ[w.id], onFocus: () => focusWindow(w.id) }
    switch (w.type) {
      case 'trash': return <TrashWindow {...common} />
      case 'archive': return <ArchiveWindow {...common} onPreview={(doc) => openWindow('preview', doc)} />
      case 'notif': return <NotificationsWindow {...common} />
      case 'password': return <ChangePasswordWindow {...common} />
      case 'preview': return w.doc && <PreviewWindow {...common} doc={w.doc} />
      case 'share': return w.doc && <ShareWindow {...common} doc={w.doc} />
      case 'send': return w.doc && <SendWindow {...common} doc={w.doc} />
      case 'details': return w.doc && <DetailsWindow {...common} doc={w.doc} />
    }
  }

  return (
    <div className="flex h-screen w-screen flex-col">
      <Topbar
        username={username}
        searchOpen={showSearch}
        onSearch={() => (showSearch ? closeSearch() : setShowSearch(true))}
        notifCount={unreadCount}
        onNotif={() => openWindow('notif')}
        onChangePassword={() => openWindow('password')}
        onLogout={onLogout}
      />

      {showSearch && <FilterBar docs={allDocs} filters={filters} onChange={setFilters} onClose={closeSearch} />}

      <main
        className="relative min-h-0 flex-1 overflow-hidden"
        onClick={() => { setContext(null); setSelected(null) }}
        onDragOver={(e) => { e.preventDefault(); if (!dragging) setDragging(true) }}
        onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false) }}
        onDrop={onDrop}
      >
        <div className="h-full overflow-auto">
          {searchDown && (
            <p role="status" className="mx-6 mt-4 mr-28 rounded-lg bg-sunken px-3 py-2 text-xs text-ink-muted">
              Full-text search isn't available right now, so only file names and tags are matched.
            </p>
          )}
          {showResults ? (
            <SearchResults
              query={query}
              results={search.data?.results ?? []}
              total={search.data?.total ?? 0}
              loading={search.isFetching}
              onOpen={(doc) => openWindow('preview', doc)}
              onContextMenu={(e, doc) => {
                e.preventDefault()
                e.stopPropagation()
                setContext({ x: e.clientX, y: e.clientY, doc })
              }}
            />
          ) : isLoading ? (
            <div className="grid grid-cols-[repeat(auto-fill,6rem)] gap-1 p-6 pr-28">
              {Array.from({ length: 8 }).map((_, i) => <div key={i} className="m-2 size-14 animate-pulse rounded-xl bg-bark/8" />)}
            </div>
          ) : isError ? (
            <EmptyState icon={<AlertCircle size={28} />} title="Couldn't load your documents" hint="Check that the API is running, then reload the page." />
          ) : allDocs.length === 0 ? (
            <EmptyState icon={<Upload size={28} />} title="No documents yet" hint="Drop files anywhere here, or use the Upload button." />
          ) : docs.length === 0 ? (
            <EmptyState icon={<SearchX size={28} />} title="Nothing matches these filters" />
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,6rem)] content-start gap-1 p-6 pr-28">
              {docs.map((doc) => (
                <FileIcon
                  key={doc.id}
                  doc={doc}
                  selected={selected === doc.id}
                  onSelect={() => { setSelected(doc.id); setContext(null) }}
                  onOpen={() => openWindow('preview', doc)}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setSelected(doc.id)
                    setContext({ x: e.clientX, y: e.clientY, doc })
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {dragging && (
          <div className="pointer-events-none absolute inset-3 z-40 flex items-center justify-center rounded-2xl border-2 border-dashed border-bark/40 bg-bark/5">
            <p className="panel px-4 py-2 text-sm font-medium text-bark">Drop to upload</p>
          </div>
        )}

        <button onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click() }} disabled={uploadMut.isPending}
          className="btn btn-primary absolute bottom-5 left-5 shadow-md">
          <Upload size={15} /> Upload
        </button>
        <input ref={fileInputRef} type="file" multiple className="hidden"
          onChange={(e) => { startUpload(Array.from(e.target.files ?? [])); e.target.value = '' }} />

        {toast && (
          <div role="status" className="panel absolute bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 px-3.5 py-2 text-[13px]">
            {toast.kind === 'busy' && <Loader2 size={15} className="animate-spin text-bark" />}
            {toast.kind === 'ok' && <CheckCircle2 size={15} className="text-ok" />}
            {toast.kind === 'error' && <AlertCircle size={15} className="text-danger" />}
            <span className={toast.kind === 'error' ? 'text-danger' : 'text-ink'}>{toast.text}</span>
          </div>
        )}

        <Dock onTrash={() => openWindow('trash')} onArchive={() => openWindow('archive')} />

        {context && (
          <ContextMenu
            x={context.x}
            y={context.y}
            onClose={() => setContext(null)}
            onPreview={() => openWindow('preview', context.doc)}
            onDetails={() => openWindow('details', context.doc)}
            onDownload={() => downloadDocument(context.doc.name)
              .catch((err) => showToast({ kind: 'error', text: errorMessage(err, 'Could not download the file.') }))}
            onShareLink={() => openWindow('share', context.doc)}
            onShareMail={() => openWindow('send', context.doc)}
            onArchive={() => archiveMut.mutate(context.doc)}
            onDelete={() => deleteMut.mutate(context.doc)}
          />
        )}

        {windows.map((w) => <Fragment key={w.id}>{win(w)}</Fragment>)}
      </main>

      <footer className="chrome flex h-7 shrink-0 items-center border-t border-line bg-sunken px-4 text-[11.5px] text-ink-muted">
        {showResults && search.data
          ? `${plural(search.data.total, 'result')} in ${plural(allDocs.length, 'document')}`
          : isFiltering(filters) ? `${docs.length} of ${plural(allDocs.length, 'document')}` : plural(allDocs.length, 'document')}
      </footer>
    </div>
  )
}
