import type { CSSProperties } from 'react'
import { colourHex, inkFor } from '../data/brandKit'
import { mutedInk } from '../lib/brand'
import { EditableText, useCanvas } from '../lib/canvas'
import type { FolioSpot, FolioStyle, Surface } from '../types'

export function pageNumber(format: FolioStyle['format'], page: number, pages?: number): string {
  const two = (n: number) => String(n).padStart(2, '0')
  if (format === '1') return String(page)
  if (format === '01') return two(page)
  if (format === 'Page 1') return `Page ${page}`
  return `${two(page)}${pages ? ` / ${two(pages)}` : ''}`
}

/** The company name, the section and the page number that run through a document. */
export function Folio({ surface, page, pages, pad, scale = 1 }: { surface: Surface; page?: number; pages?: number; pad: number; scale?: number }) {
  const canvas = useCanvas()
  if (canvas?.layout.showFolio === false) return null
  const look = canvas?.layout.folio ?? {}
  const folio = canvas?.copy.folio || canvas?.brand?.companyName || 'Dreamline Developments'
  const section = canvas?.copy.section || ''
  const behind = colourHex(look.fill)
  const colour = colourHex(look.colour) || (behind ? inkFor(behind) : mutedInk(surface))
  const size = (look.size ?? 11) * scale
  const items: { at: FolioSpot; node: React.ReactNode }[] = []
  const words: CSSProperties = { fontSize: size, color: colour, whiteSpace: 'nowrap' }
  if (look.name !== false) items.push({ at: look.nameAt ?? 'top-left', node: <span key="name" className="t-body" style={{ ...words, fontWeight: 500 }}><EditableText value={folio} copyKey="folio" /></span> })
  const number = look.number !== false && page != null ? pageNumber(look.format, page, pages) : ''
  const titled = look.section !== false && Boolean(section)
  if (titled || number) {
    items.push({
      at: look.numberAt ?? 'top-right',
      node: (
        <span key="number" className="t-body" style={words}>
          {titled ? <EditableText value={section} copyKey="section" /> : null}
          {number ? `${titled ? '  ' : ''}${number}` : null}
        </span>
      ),
    })
  }
  const edge = Math.max(18 * scale, pad * 0.38) * ((look.inset ?? 100) / 100)
  const box: CSSProperties = behind ? { background: behind, padding: `${size * 0.45}px ${size * 0.8}px` } : {}
  // The name and the number share a line when they sit at the same spot.
  return (
    <>
      {[...new Set(items.map((item) => item.at))].map((at) => {
        const [row, side] = at.split('-')
        return (
          <div
            key={at}
            className="folio"
            data-slot="footer"
            data-spot={at}
            style={{
              position: 'absolute', left: pad, right: pad, [row]: edge, display: 'flex', alignItems: 'baseline', gap: size * 1.6,
              justifyContent: side === 'left' ? 'flex-start' : side === 'right' ? 'flex-end' : 'center', pointerEvents: 'none', zIndex: 4,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'baseline', gap: size * 1.6, ...box }}>{items.filter((item) => item.at === at).map((item) => item.node)}</span>
          </div>
        )
      })}
    </>
  )
}
