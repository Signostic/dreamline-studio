import { useEffect, useRef } from 'react'
import { splitPartId } from '../lib/elements'
import { colourForPart, defaultPartStyle, mirrorForPart, PART_COLOURS, PART_STYLES, styleForPart } from '../lib/parts'
import type { LayoutState, PartColour, PartStyle, StudioDoc } from '../types'

export type PickedPart = { id: string; x: number; y: number }

export function PartPopover({ part, doc, onLayout, onColour, onClose }: {
  part: PickedPart
  doc: StudioDoc
  onLayout: (partial: Partial<LayoutState>) => void
  onColour: (id: string, colour: PartColour) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    const away = (event: PointerEvent) => {
      if (ref.current?.contains(event.target as Node)) return
      if ((event.target as HTMLElement | null)?.closest?.('[data-part], .element-layer')) return
      onClose()
    }
    window.addEventListener('keydown', key)
    window.addEventListener('pointerdown', away)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('pointerdown', away)
    }
  }, [onClose])
  return (
    <div ref={ref} className="colour-popover" style={{ left: Math.max(8, Math.min(part.x, window.innerWidth - 260)), top: Math.min(part.y + 12, window.innerHeight - 170) }}>
            <div className="popover-head">
              <p>{splitPartId(part.id).localId.replace('-', ' ')}</p>
              <button type="button" className="popover-close" aria-label="Close colour picker" onClick={onClose}>
                ×
              </button>
            </div>
            {(
              <div className="segmented" style={{ marginBottom: 8 }}>
                {PART_STYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    className={styleForPart(doc.layout, part.id, defaultPartStyle(part.id)) === style.id ? 'is-on' : ''}
                    onClick={() =>
                      onLayout({
                        partStyles: { ...doc.layout.partStyles, [part.id]: style.id as PartStyle },
                        selectedPart: part.id,
                      })
                    }
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            )}
            {styleForPart(doc.layout, part.id, defaultPartStyle(part.id)) === 'striped' ? (
              <div className="toggle-row">
                <button
                  type="button"
                  className={mirrorForPart(doc.layout, part.id) ? 'is-on' : ''}
                  onClick={() =>
                    onLayout({
                      partMirrors: { ...doc.layout.partMirrors, [part.id]: !mirrorForPart(doc.layout, part.id) },
                    })
                  }
                >
                  Mirror stripes
                </button>
              </div>
            ) : null}
            <div className="swatch-row">
              {PART_COLOURS.map((swatch) => (
                <button
                  key={swatch.id}
                  type="button"
                  title={swatch.label}
                  className={colourForPart(doc.layout, part.id) === swatch.id ? 'is-on' : ''}
                  style={{ background: swatch.hex || '#8D949D' }}
                  onClick={() => {
                    onColour(part.id, swatch.id)
                  }}
                >
                  {swatch.id === 'default' ? 'A' : ''}
                </button>
              ))}
            </div>
    </div>
  )
}
