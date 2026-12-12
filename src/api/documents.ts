import api from './client'

export const listDocuments = async (limit = 50, offset = 0) => {
  const res = await api.get('/metadata', { params: { limit, offset } })
  return res.data
}

export const uploadFiles = async (files: File[], folder?: string) => {
  const form = new FormData()
  files.forEach((f) => form.append('files', f))
  const res = await api.post('/upload', form, {
    params: folder ? { folder } : {},
  })
  return res.data
}

export const deleteDocument = async (name: string) => {
  await api.delete(`/${name}`)
}

export const listTrash = async () => {
  const res = await api.get('/trash')
  return res.data
}

export const emptyTrash = async () => {
  await api.delete('/trash')
}

export const restoreDocument = async (name: string) => {
  const res = await api.post(`/restore/${name}`)
  return res.data
}

export const archiveDocument = async (name: string) => {
  const res = await api.post(`/metadata/archive/${name}`)
  return res.data
}

export const listArchive = async () => {
  const res = await api.get('/metadata/archive/list')
  return res.data
}

export const unarchiveDocument = async (name: string) => {
  const res = await api.post(`/metadata/un-archive/${name}`)
  return res.data
}

// The API answers with a short-lived presigned URL; the browser fetches the file
// straight from storage, which sends it as an attachment under its real name.
export const downloadDocument = async (name: string): Promise<void> => {
  const res = await api.get<{ url: string }>(`/file/${encodeURIComponent(name)}/download`)
  window.location.assign(res.data.url)
}

export interface ShareLink {
  shareable_link: string
  visits_left: number
  expires_at: string
  /** True when the file already had an active link; that one is returned unchanged. */
  already_shared: boolean
  /** Whether the link was emailed to the people it's shared with. */
  emailed: boolean
}

export const shareLink = async (name: string, visits: number, shareTo: string[]) => {
  const res = await api.post(`/share-link/${encodeURIComponent(name)}`, { visits, share_to: shareTo })
  return { ...res.data.share_this, emailed: res.data.emailed } as ShareLink
}

/** Opens a shared link: counts one visit and returns where to fetch the file from. */
export const openSharedLink = async (urlId: string) => {
  const res = await api.get(`/doc/${encodeURIComponent(urlId)}/url`)
  return res.data as { url: string; filename: string; visits_left: number }
}

export const previewDocument = async (name: string): Promise<string> => {
  const res = await api.get(`/preview/${name}`, { responseType: 'blob' })
  return URL.createObjectURL(res.data)
}

export interface DocMeta {
  id: string
  name: string
  owner_id?: string
  file_type?: string
  size?: number
  created_at?: string
  tags?: string[] | null
  categories?: string[] | null
  status?: string
  access_to?: string[] | null
}

export const getDocumentDetail = async (id: string): Promise<DocMeta> => {
  const res = await api.get(`/metadata/${id}/detail`)
  return res.data
}

export interface MetadataPatch {
  name?: string
  tags?: string[]
  categories?: string[]
}

// Only send the fields that changed: the backend applies exactly what it receives.
export const updateMetadata = async (id: string, patch: MetadataPatch): Promise<DocMeta> => {
  const res = await api.put(`/metadata/${id}`, patch)
  return res.data
}

// Emails the file as an attachment to each address, and adds an in-app
// notification for recipients who have a DocFlow account.
export const sendToUsers = async (name: string, shareTo: string[], message?: string) => {
  await api.post(`/share/${name}`, { share_to: shareTo, message: message || null })
}

export interface Notification {
  id: string
  receiver_id: string
  message: string
  status: 'read' | 'unread'
  notified_at: string
}

export const getNotifications = async (): Promise<Notification[]> => {
  const res = await api.get('/notifications')
  return res.data ?? []
}

export const setNotificationStatus = async (id: string, status: 'read' | 'unread') => {
  const res = await api.put(`/notifications/${id}`, { status })
  return res.data
}

// The backend route needs some notification id in the path even when marking all.
export const markAllNotificationsRead = async (anyId: string) => {
  const res = await api.put(`/notifications/${anyId}`, { status: 'read', mark_all: true })
  return res.data
}

export const clearNotifications = async () => {
  await api.delete('/notifications')
}

export interface SearchResult {
  document: DocMeta
  score: number | null
  /** Matching text; highlights are wrapped in U+E000 … U+E001. */
  snippet: string | null
  name_highlight: string | null
}

export interface SearchParams {
  q: string
  ext?: string
  visibility?: string
  tags?: string[]
  limit?: number
}

/** Full-text search over the user's documents. Rejects with a 503 when search is off or down. */
export const searchDocuments = async ({ q, ext, visibility, tags, limit = 50 }: SearchParams, signal?: AbortSignal) => {
  const res = await api.get('/search', {
    params: { q, ext: ext || undefined, visibility: visibility || undefined, tags: tags?.length ? tags.join(',') : undefined, limit },
    signal,
  })
  return res.data as { total: number; results: SearchResult[] }
}

