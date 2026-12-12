import { useState, type ReactNode } from 'react'
import { Rnd } from 'react-rnd'
import { Minus, X } from 'lucide-react'

interface Props {
  title: string
  defaultWidth?: number
  defaultHeight?: number
  defaultX?: number
  defaultY?: number
  onClose: () => void
  children: ReactNode
  zIndex?: number
  onFocus?: () => void
}

const TITLE_H = 36

export default function WindowChrome({
  title, defaultWidth = 640, defaultHeight = 480,
  defaultX = 120, defaultY = 80,
  onClose, children, zIndex = 10, onFocus,
}: Props) {
  const [minimized, setMinimized] = useState(false)
  // Controlled, so minimizing can collapse to the title bar and restoring brings back the user's size.
  const [box, setBox] = useState({
    x: Math.max(8, defaultX), y: Math.max(8, defaultY), width: defaultWidth, height: defaultHeight,
  })
  const toggle = () => setMinimized((v) => !v)

  return (
    <Rnd
      position={{ x: box.x, y: box.y }}
      size={{ width: box.width, height: minimized ? TITLE_H : box.height }}
      onDragStop={(_e, d) => setBox((b) => ({ ...b, x: d.x, y: d.y }))}
      onResizeStop={(_e, _dir, ref, _delta, pos) =>
        setBox({ x: pos.x, y: pos.y, width: ref.offsetWidth, height: ref.offsetHeight })}
      minWidth={320}
      minHeight={minimized ? TITLE_H : 200}
      enableResizing={!minimized}
      bounds="parent"
      style={{ zIndex }}
      onMouseDown={onFocus}
      dragHandleClassName="window-drag-handle"
    >
      <div role="dialog" aria-label={title} className="panel flex h-full flex-col overflow-hidden">
        <div className="window-drag-handle chrome flex shrink-0 items-center justify-between gap-2 border-b border-line bg-sunken pl-3.5 pr-1.5"
          style={{ height: TITLE_H }}
          onDoubleClick={toggle}>
          <span className="truncate text-[13px] font-medium text-ink">{title}</span>
          <div className="flex items-center">
            <button className="btn btn-ghost" onClick={toggle}
              aria-label={minimized ? 'Restore' : 'Minimize'} title={minimized ? 'Restore' : 'Minimize'}>
              <Minus size={14} />
            </button>
            <button className="btn btn-ghost" onClick={onClose} aria-label="Close" title="Close">
              <X size={14} />
            </button>
          </div>
        </div>
        {!minimized && <div className="min-h-0 flex-1 overflow-auto">{children}</div>}
      </div>
    </Rnd>
  )
}
