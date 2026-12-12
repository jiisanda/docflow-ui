import { File, FileArchive, FileImage, FileSpreadsheet, FileText, FileCode } from 'lucide-react'

/** One icon per broad file kind, tinted so kinds are tellable apart at a glance. */
export default function FileGlyph({ type, size = 20 }: { type?: string; size?: number }) {
  const t = type ?? ''
  if (t.startsWith('image/')) return <FileImage size={size} className="text-sky-700" />
  if (t === 'application/pdf') return <FileText size={size} className="text-red-700" />
  if (/zip|tar|gzip|compressed|archive/.test(t)) return <FileArchive size={size} className="text-violet-700" />
  // Office types before code: their MIME types contain "xml" (…openxmlformats…).
  if (/sheet|excel|csv/.test(t)) return <FileSpreadsheet size={size} className="text-emerald-700" />
  if (/word|document|presentation|powerpoint/.test(t)) return <FileText size={size} className="text-bark" />
  if (/json|xml|javascript|html/.test(t)) return <FileCode size={size} className="text-amber-700" />
  if (t.startsWith('text/')) return <FileText size={size} className="text-bark" />
  return <File size={size} className="text-ink-muted" />
}
