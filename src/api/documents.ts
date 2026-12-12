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

export const downloadDocument = async (name: string): Promise<void> => {
  const res = await api.get(`/file/${name}/download`, { responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

export const shareLink = async (name: string, visits: number, shareTo: string[]) => {
  const res = await api.post(`/share-link/${name}`, { visits, share_to: shareTo })
  return res.data as { personal_url: string; share_this: string }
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
