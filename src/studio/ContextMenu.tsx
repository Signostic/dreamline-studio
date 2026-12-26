import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'

export type QuickItem =
  | { label: string; hint?: string; swatch?: string; on?: boolean; off?: boolean; danger?: boolean; run: () => void }
  | { label: string; items: QuickItem[] }
  | null

/** Quick actions where the pointer is. Arrow keys move, Enter chooses, Escape closes. */
export function ContextMenu({ x, y, title, items, onClose }: { x: number; y: number; title: string; items: QuickItem[]; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [path, setPath] = useState<{ label: string; items: QuickItem[] } | null>(null)
  const [place, setPlace] = useState({ left: x, top: y })
  const list = path?.items ?? items

  useLayoutEffect(() => {
    const box = ref.current!.getBoundingClientRect()
    setPlace({ left: Math.max(8, Math.min(x, window.innerWidth - box.width - 8)), top: Math.max(8, Math.min(y, window.innerHeight - box.height - 8)) })
    ref.current!.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
  }, [x, y, path])

  useEffect(() => {
    const away = (event: Event) => {
      if (!ref.current?.contains(event.target as Node)) onClose()
    }
    const key = (event: KeyboardEvent) => {
      const buttons = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])]
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
      if (event.key === 'Escape') onClose()
      else if (event.key === 'ArrowLeft' && path) setPath(null)
      else if (event.key === 'ArrowRight') (document.activeElement as HTMLElement | null)?.dataset.more && (document.activeElement as HTMLElement).click()
      else if (step) buttons[(at + step + buttons.length) % buttons.length]?.focus()
      else return
      event.preventDefault()
      event.stopPropagation()
    }
    window.addEventListener('pointerdown', away, true)
    window.addEventListener('wheel', away, true)
    window.addEventListener('keydown', key, true)
    return () => {
      window.removeEventListener('pointerdown', away, true)
      window.removeEventListener('wheel', away, true)
      window.removeEventListener('keydown', key, true)
    }
  }, [onClose, path])

  return (
    <div ref={ref} className="menu-list context-menu" role="menu" aria-label={title} style={place} onContextMenu={(e) => e.preventDefault()}>
      {path ? <button type="button" className="menu-back" onClick={() => setPath(null)}><Icon name="left" size={14} />{path.label}</button> : <p>{title}</p>}
      {list.map((item, i) => {
        if (!item) return <hr key={i} />
        if ('items' in item) {
          return <button key={item.label} type="button" role="menuitem" data-more="1" onClick={() => setPath(item)}><span>{item.label}</span><Icon name="right" size={14} /></button>
        }
        return (
          <button key={item.label} type="button" role="menuitem" disabled={item.off} className={item.danger ? 'is-danger' : ''} onClick={() => { onClose(); item.run() }}>
            <span>{item.swatch ? <i style={{ background: item.swatch }} /> : null}{item.label}</span>
            {item.on ? <Icon name="check" size={14} /> : item.hint ? <small>{item.hint}</small> : null}
          </button>
        )
      })}
    </div>
  )
}
