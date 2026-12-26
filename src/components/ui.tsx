import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export function Accordion({ title, open, onToggle, small, children }: { title: string; open: boolean; onToggle: () => void; small?: boolean; children: ReactNode }) {
  const name = small ? 'mini-accordion' : 'accordion'
  return (
    <section className={`${name}${open ? ' is-open' : ''}`}>
      <button type="button" className={`${name}-head`} aria-expanded={open} onClick={onToggle}>
        <span>{title}</span>
        <Icon name="chevron" size={14} />
      </button>
      {open ? <div className={`${name}-body`}>{children}</div> : null}
    </section>
  )
}

export function Segmented({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="segmented">
        {options.map(([id, text]) => (
          <button key={id} type="button" className={value === id ? 'is-on' : ''} aria-pressed={value === id} onClick={() => onChange(id)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Range({ label, min, max, value, onChange }: { label: string; min: number; max: number; value: number; onChange: (n: number) => void }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

export function IconButton({ icon, label, onClick, disabled, on, className = '' }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean; on?: boolean; className?: string }) {
  return (
    <button type="button" className={`icon-button${on ? ' is-on' : ''} ${className}`} title={label} aria-label={label} aria-pressed={on} disabled={disabled} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}

export type MenuItem = { label: string; hint?: string; run: () => void } | { heading: string }

export function Menu({ label, icon, items, className = '', quiet }: { label: string; icon?: IconName; items: MenuItem[]; className?: string; quiet?: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    const key = (event: KeyboardEvent) => {
      const buttons = [...(ref.current?.querySelectorAll<HTMLButtonElement>('.menu-list button') ?? [])]
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
      if (event.key === 'Escape') {
        setOpen(false)
        ref.current?.querySelector('button')?.focus()
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        buttons[(at + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus()
      }
    }
    window.addEventListener('pointerdown', away)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <div className={`menu ${className}`} ref={ref}>
      <button type="button" className={quiet ? 'ghost' : 'solid'} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {icon ? <Icon name={icon} /> : null}
        <span>{label}</span>
        <Icon name="chevron" size={14} />
      </button>
      {open ? (
        <div className="menu-list" role="menu">
          {items.map((item) =>
            'heading' in item ? (
              <p key={item.heading}>{item.heading}</p>
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false)
                  item.run()
                }}
              >
                <span>{item.label}</span>
                {item.hint ? <small>{item.hint}</small> : null}
              </button>
            ),
          )}
        </div>
      ) : null}
    </div>
  )
}

/** A dialog that closes on Escape or a click outside, and gives focus back afterwards. */
export function Dialog({ label, className = '', onClose, children }: { label: string; className?: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus()
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current()
      if (event.key !== 'Tab' || !ref.current) return
      const items = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not([hidden]), select, textarea, a[href]')]
      const edge = event.shiftKey ? items[0] : items.at(-1)
      if (document.activeElement === edge) {
        event.preventDefault()
        ;(event.shiftKey ? items.at(-1) : items[0])?.focus()
      }
    }
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('keydown', key)
      before?.focus?.()
    }
  }, [])
  return (
    <div className={`compose-modal ${className}`} role="dialog" aria-modal="true" aria-label={label} onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="compose-card" ref={ref} tabIndex={-1}>
        {children}
      </div>
    </div>
  )
}
