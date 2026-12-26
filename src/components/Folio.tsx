import { EditableText, useCanvas } from '../lib/canvas'
import { mutedInk } from '../lib/brand'
import type { Surface } from '../types'

export function Folio({
  surface,
  page,
  pages,
  pad,
}: {
  surface: Surface
  page?: number
  pages?: number
  pad: number
}) {
  const canvas = useCanvas()
  if (canvas?.layout.showFolio === false) return null
  const folio = canvas?.copy.folio || canvas?.brand?.companyName || 'Dreamline Developments'
  const section = canvas?.copy.section || ''
  const colour = mutedInk(surface)
  return (
    <div
      className="folio"
      data-slot="footer"
      style={{
        position: 'absolute',
        left: pad,
        right: pad,
        top: Math.max(18, pad * 0.38),
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        pointerEvents: 'none',
        zIndex: 4,
      }}
    >
      <span className="t-body" style={{ fontSize: 11, color: colour, fontWeight: 500 }}>
        <EditableText value={folio} copyKey="folio" />
      </span>
      <span className="t-body" style={{ fontSize: 11, color: colour }}>
        {section ? <EditableText value={section} copyKey="section" /> : null}
        {page != null ? `  ${String(page).padStart(2, '0')}${pages ? ` / ${String(pages).padStart(2, '0')}` : ''}` : null}
      </span>
    </div>
  )
}
