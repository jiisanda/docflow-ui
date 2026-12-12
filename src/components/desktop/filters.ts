import type { DocMeta } from '../../api/documents'
import { extOf } from '../../lib/format'

export interface Filters {
  query: string
  ext: string      // '' = any
  status: string   // '' = any
  tags: string[]   // a document must have every selected tag
}

export const emptyFilters: Filters = { query: '', ext: '', status: '', tags: [] }

export const isFiltering = (f: Filters) => !!(f.query.trim() || f.ext || f.status || f.tags.length)

export function applyFilters(docs: DocMeta[], f: Filters): DocMeta[] {
  const q = f.query.trim().toLowerCase()
  return docs.filter((d) => {
    if (f.ext && extOf(d.name) !== f.ext) return false
    if (f.status && d.status !== f.status) return false
    if (f.tags.length && !f.tags.every((t) => d.tags?.includes(t))) return false
    if (q) {
      const haystack = [d.name, ...(d.tags ?? []), ...(d.categories ?? [])].join(' ').toLowerCase()
      if (!haystack.includes(q)) return false
    }
    return true
  })
}
