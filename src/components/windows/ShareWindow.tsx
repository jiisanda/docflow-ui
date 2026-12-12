import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, Copy, Check } from 'lucide-react'
import { shareLink, type DocMeta } from '../../api/documents'
import { errorMessage, formatDate } from '../../lib/format'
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
  const link = shareMut.data
  const url = link?.shareable_link

  const copy = async () => {
    if (!url) return
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <WindowChrome title={`Share link: ${doc.name}`} defaultWidth={440} defaultHeight={560} defaultX={320} defaultY={70}
      onClose={onClose} zIndex={zIndex} onFocus={onFocus}>
      <div className="flex flex-col gap-4 p-5">
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          Creates a link to this file. People open it after signing in to DocFlow, and it stops working after the number of opens you allow, or after an hour.
        </p>

        <label className="block">
          <span className="label">Number of times the link can be opened</span>
          <input className="field w-28" type="number" min={1} max={1000} value={visits}
            onChange={(e) => setVisits(Math.max(1, Number(e.target.value) || 1))} />
        </label>

        <ChipInput label="Who can open it" type="email" values={emails} onChange={setEmails}
          parse={parseEmail} placeholder="name@example.com" hint="They get the link by email. Leave empty to make a link only you can open." />

        <button className="btn btn-primary" disabled={shareMut.isPending} onClick={() => shareMut.mutate()}>
          <Link size={14} /> {shareMut.isPending ? 'Creating link…' : 'Get link'}
        </button>

        {shareMut.isError && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
            {errorMessage(shareMut.error, 'Could not create the link.')}
          </p>
        )}

        {link && url && (
          <div>
            <span className="label">Link</span>
            {link.already_shared && (
              <p className="mb-1.5 text-[11.5px] text-ink-muted">
                This file already has an active link, so here it is. Its settings stay as they were.
              </p>
            )}
            <div className="flex items-center gap-2 rounded-lg border border-line-strong bg-sunken p-1.5 pl-3">
              <span className="flex-1 truncate font-mono text-[11.5px] text-ink select-all">{url}</span>
              <button className="btn btn-secondary btn-sm shrink-0" onClick={copy}>
                {copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
              </button>
            </div>
            {!link.already_shared && emails.length > 0 && (
              <p className={`mt-1.5 text-[11.5px] ${link.emailed ? 'text-ok' : 'text-ink-muted'}`}>
                {link.emailed
                  ? `Emailed to ${emails.length === 1 ? emails[0] : `${emails.length} people`}.`
                  : "Email isn't working on this server right now, so send them the link yourself."}
              </p>
            )}
            <p className="mt-1.5 text-[11px] text-ink-faint">
              Opens {link.visits_left} more {link.visits_left === 1 ? 'time' : 'times'} · expires {formatDate(link.expires_at)}
            </p>
          </div>
        )}
      </div>
    </WindowChrome>
  )
}
