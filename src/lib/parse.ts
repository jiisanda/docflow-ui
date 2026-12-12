export type ParseResult = { value: string } | { error: string }

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const parseEmail = (raw: string): ParseResult =>
  EMAIL_RE.test(raw.trim()) ? { value: raw.trim() } : { error: 'Enter a valid email address.' }

// Tags and categories are matched without whitespace by the backend's filter.
export const parseTag = (raw: string): ParseResult => ({ value: raw.replace(/\s+/g, '') })
