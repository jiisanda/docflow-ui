import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Send, CheckCircle2 } from 'lucide-react'
import { sendToUsers, type DocMeta } from '../../api/documents'
import WindowChrome from './WindowChrome'
import ChipInput from '../ui/ChipInput'
import { parseEmail } from '../../lib/parse'

interface Props {
  doc: DocMeta
  onClose: () => void
  zIndex?: number
  onFocus?: () => void
}

export default function SendWindow({ doc, onClose, zIndex, onFocus }: Props) {
  const [emails, setEmails] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const sendMut = useMutation({ mutationFn: () => sendToUsers(doc.name, emails, message.trim()) })

  return (
    <WindowChrome title={`Send by email: ${doc.name}`} defaultWidth={420} defaultHeight={420}
      defaultX={340} defaultY={150} onClose={onClose} zIndex={zIndex} onFocus={onFocus}>
      {sendMut.isSuccess ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <CheckCircle2 size={28} className="text-ok" />
          <p className="text-sm text-ink">Sent to {emails.length === 1 ? emails[0] : `${emails.length} people`}.</p>
          <button className="btn btn-secondary" onClick={onClose}>Done</button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 p-5">
          <p className="text-[12.5px] leading-relaxed text-ink-muted">
            Emails the file as an attachment. Recipients with a DocFlow account also get a notification.
          </p>

          <ChipInput label="Recipients" type="email" values={emails} onChange={setEmails}
            parse={parseEmail} placeholder="name@example.com" />

          <label className="block">
            <span className="label">Message (optional)</span>
            <textarea rows={3} className="field resize-none" value={message} onChange={(e) => setMessage(e.target.value)} />
          </label>

          <div className="flex justify-end gap-2">
            <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn btn-primary" disabled={emails.length === 0 || sendMut.isPending} onClick={() => sendMut.mutate()}>
              <Send size={14} /> {sendMut.isPending ? 'Sending…' : 'Send'}
            </button>
          </div>

          {sendMut.isError && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
              Sending failed. Some emails may already have gone out, so check before trying again.
            </p>
          )}
        </div>
      )}
    </WindowChrome>
  )
}
