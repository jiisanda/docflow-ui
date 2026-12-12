import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getDocumentDetail, updateMetadata, type DocMeta, type MetadataPatch } from '../../api/documents'
import { errorMessage, formatDate, formatSize, splitName } from '../../lib/format'
import WindowChrome from './WindowChrome'
import ChipInput from '../ui/ChipInput'
import { invalidateSearchSoon } from '../../lib/search'

interface Props {
  doc: DocMeta
  onClose: () => void
  zIndex?: number
  onFocus?: () => void
}

const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i])

export default function DetailsWindow({ doc, onClose, zIndex, onFocus }: Props) {
  const { data, dataUpdatedAt } = useQuery({ queryKey: ['detail', doc.id], queryFn: () => getDocumentDetail(doc.id) })
  const meta: DocMeta = data ?? doc
  // Lives here, not in the form: the form remounts after a save and would lose it.
  const [saved, setSaved] = useState(false)

  const facts: [string, string][] = [
    ['Type', meta.file_type ?? '—'],
    ['Size', formatSize(meta.size)],
    ['Added', formatDate(meta.created_at)],
    ['Visibility', meta.status ?? '—'],
    ...(meta.access_to?.length ? [['Shared with', meta.access_to.join(', ')] as [string, string]] : []),
  ]

  return (
    <WindowChrome title={`Details: ${meta.name}`} defaultWidth={420} defaultHeight={520} defaultX={300} defaultY={100}
      onClose={onClose} zIndex={zIndex} onFocus={onFocus}>
      <div className="flex flex-col gap-5 p-5">
        <dl className="grid grid-cols-[88px_1fr] gap-x-3 gap-y-1.5 rounded-lg border border-line bg-sunken p-3 text-[12px]">
          {facts.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-ink-faint">{k}</dt>
              <dd className="break-all text-ink">{v}</dd>
            </div>
          ))}
        </dl>

        {/* Keyed on the fetch time, so the form starts over from fresh metadata after each load or save. */}
        <EditForm key={dataUpdatedAt} meta={meta} saved={saved}
          onSaved={() => { setSaved(true); setTimeout(() => setSaved(false), 2000) }} />
      </div>
    </WindowChrome>
  )
}

function EditForm({ meta, saved, onSaved }: { meta: DocMeta; saved: boolean; onSaved: () => void }) {
  const qc = useQueryClient()
  const [base, ext] = splitName(meta.name)
  const [baseInput, setBaseInput] = useState(base)
  const [tags, setTags] = useState<string[]>(meta.tags ?? [])
  const [categories, setCategories] = useState<string[]>(meta.categories ?? [])

  const newName = baseInput.trim() + ext
  const patch: MetadataPatch = {}
  if (baseInput.trim() && newName !== meta.name) patch.name = newName
  if (!sameList(tags, meta.tags ?? [])) patch.tags = tags
  if (!sameList(categories, meta.categories ?? [])) patch.categories = categories
  const dirty = Object.keys(patch).length > 0

  const saveMut = useMutation({
    mutationFn: () => updateMetadata(meta.id, patch),
    onSuccess: () => {
      onSaved()
      qc.invalidateQueries({ queryKey: ['detail', meta.id] })
      qc.invalidateQueries({ queryKey: ['documents'] })
      invalidateSearchSoon(qc)
    },
  })

  return (
    <div className="flex flex-col gap-4">
      <label className="block">
        <span className="label">Name</span>
        <span className="flex items-center gap-1.5">
          <input className="field flex-1" value={baseInput} onChange={(e) => setBaseInput(e.target.value)} />
          {ext && <span className="shrink-0 font-mono text-xs text-ink-muted">{ext}</span>}
        </span>
      </label>

      <ChipInput label="Tags" values={tags} onChange={setTags} placeholder="Type a tag, then Enter" />
      <ChipInput label="Categories" values={categories} onChange={setCategories} placeholder="Type a category, then Enter" />

      <div className="flex items-center justify-end gap-3">
        {saved && !dirty && <span role="status" className="text-xs text-ok">Saved</span>}
        <button className="btn btn-primary" disabled={!dirty || saveMut.isPending} onClick={() => saveMut.mutate()}>
          {saveMut.isPending ? 'Saving…' : 'Save changes'}
        </button>
      </div>
      {saveMut.isError && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-xs text-danger">
          {errorMessage(saveMut.error, 'Could not save changes.')}
        </p>
      )}
    </div>
  )
}
