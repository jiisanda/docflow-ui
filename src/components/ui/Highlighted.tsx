import { Fragment } from 'react'

const START = '\ue000'
const END = '\ue001'

/** Renders search highlights as <mark>, treating everything as text (never as HTML). */
export default function Highlighted({ text }: { text: string }) {
  const parts = text.split(START)
  return (
    <>
      {parts.map((part, i) => {
        if (i === 0) return <Fragment key={i}>{part}</Fragment>
        const [hit, ...rest] = part.split(END)
        return (
          <Fragment key={i}>
            <mark className="rounded-sm bg-amber-200/80 px-0.5 text-ink">{hit}</mark>
            {rest.join(END)}
          </Fragment>
        )
      })}
    </>
  )
}
