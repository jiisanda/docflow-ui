import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, Copy, Check } from 'lucide-react'
import { shareLink, type DocMeta } from '../../api/documents'
import { errorMessage } from '../../lib/format'
import WindowChrome from './WindowChrome'
import ChipInput from '../ui/ChipInput'
import { parseEmail } from '../../lib/parse'

interface Props {
  doc: DocMeta
  onClose: () => void
  zIndex?: number
  onFocus?: () => void
}

export default function ShareWindow({ doc, onClose, zIndex, onFocus }: Props) {
  const [visits, setVisits] = useState(5)
  const [emails, setEmails] = useState<string[]>([])
  const [copied, setCopied] = useState(false)

  const shareMut = useMutation({ mutationFn: () => shareLink(doc.name, visits, emails) })
  const url = shareMut.data?.share_this

  const copy = async () => {
    if (!url) return
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <WindowChrome title={`Share link: ${doc.name}`} defaultWidth={420} defaultHeight={420} defaultX={320} defaultY={140}
      onClose={onClose} zIndex={zIndex} onFocus={onFocus}>
      <div className="flex flex-col gap-4 p-5">
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          Anyone with the link can open the file until it has been opened the number of times you allow.
        </p>

        <label className="block">
          <span className="label">Number of times the link can be opened</span>
          <input className="field w-28" type="number" min={1} max={1000} value={visits}
            onChange={(e) => setVisits(Math.max(1, Number(e.target.value) || 1))} />
        </label>

        <ChipInput label="Limit to these people (optional)" type="email" values={emails} onChange={setEmails}
          parse={parseEmail} placeholder="name@example.com" hint="Leave empty to let anyone with the link open it." />

        <button className="btn btn-primary" disabled={shareMut.isPending} onClick={() => shareMut.mutate()}>
          <Link size={14} /> {shareMut.isPending ? 'Creating link…' : url ? 'Create another link' : 'Create link'}
        </button>

        {shareMut.isError && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
            {errorMessage(shareMut.error, 'Could not create the link.')}
          </p>
        )}

        {url && (
          <div>
            <span className="label">Link</span>
            <div className="flex items-center gap-2 rounded-lg border border-line-strong bg-sunken p-1.5 pl-3">
              <span className="flex-1 truncate font-mono text-[11.5px] text-ink select-all">{url}</span>
              <button className="btn btn-secondary btn-sm shrink-0" onClick={copy}>
                {copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
              </button>
            </div>
          </div>
        )}
      </div>
    </WindowChrome>
  )
}
