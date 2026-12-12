import { useId, useState } from 'react'
import { X } from 'lucide-react'
import { parseTag, type ParseResult } from '../../lib/parse'

interface Props {
  label: string
  values: string[]
  onChange: (values: string[]) => void
  placeholder?: string
  type?: 'text' | 'email'
  /** Turns raw input into a value, or returns an error message. */
  parse?: (raw: string) => ParseResult
  hint?: string
}

/** A text field where Enter (or comma) turns the text into a removable chip. */
export default function ChipInput({ label, values, onChange, placeholder, type = 'text', parse = parseTag, hint }: Props) {
  const id = useId()
  const [input, setInput] = useState('')
  const [error, setError] = useState('')

  const commit = () => {
    if (!input.trim()) return
    const r = parse(input)
    if ('error' in r) return setError(r.error)
    if (r.value && !values.includes(r.value)) onChange([...values, r.value])
    setInput('')
    setError('')
  }

  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="flex gap-2">
        <input id={id} type={type} className="field flex-1" placeholder={placeholder} value={input}
          onChange={(e) => { setInput(e.target.value); setError('') }}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); commit() } }}
          onBlur={commit} />
        <button type="button" className="btn btn-secondary" onClick={commit} disabled={!input.trim()}>Add</button>
      </div>
      {error ? <p className="mt-1 text-[11px] text-danger">{error}</p>
        : hint ? <p className="mt-1 text-[11px] text-ink-faint">{hint}</p> : null}
      {values.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {values.map((v) => (
            <li key={v} className="chip">
              {v}
              <button type="button" aria-label={`Remove ${v}`} className="rounded-full hover:text-ink"
                onClick={() => onChange(values.filter((x) => x !== v))}>
                <X size={11} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
