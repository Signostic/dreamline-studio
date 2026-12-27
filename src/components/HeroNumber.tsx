import { both } from '../lib/leads'
import type { CSSProperties } from 'react'
import { EditableText, useCanvas } from '../lib/canvas'
import { COLOUR, isLight } from '../lib/brand'
import { fitLines } from '../lib/fit'
import { colourHex } from '../data/brandKit'
import type { GiantColour, Surface } from '../types'

const INKS: Record<string, string> = {
  white: COLOUR.white,
  basalt: COLOUR.basalt,
  cobalt: COLOUR.cobalt,
  lamp: COLOUR.lamp,
  coral: COLOUR.coral,
}

export function giantInk(surface: Surface, choice: GiantColour | undefined, lead = false): string {
  const chosen = choice && (INKS[choice] || colourHex(choice))
  if (chosen) return chosen
  if (isLight(surface)) return lead ? COLOUR.cobalt : COLOUR.basalt
  return COLOUR.white
}

/** A figure on one line. It shrinks to `width`, so it never runs into what sits beside it. */
export function HeroNumber({
  value,
  unit,
  unitSize,
  surface,
  size,
  width,
  colour,
  lead,
  copyKey = 'figure',
  unitKey = 'figureUnit',
  style,
}: {
  value: string
  unit?: string
  unitSize?: number
  surface: Surface
  size: number
  width: number
  colour?: GiantColour
  lead?: boolean
  copyKey?: string
  unitKey?: string
  style?: CSSProperties
}) {
  const canvas = useCanvas()
  const px = fitLines([value], width, size)
  return (
    <div className="hero-number" data-slot="hero" style={style}>
      <div
        className="t-title"
        data-tone={both(giantInk(surface, colour ?? canvas?.layout.giantColour, true), giantInk(surface, colour ?? canvas?.layout.giantColour, false))}
        style={{
          fontSize: px,
          lineHeight: 0.95,
          color: giantInk(surface, colour ?? canvas?.layout.giantColour, lead),
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        <EditableText value={value} copyKey={copyKey} />
      </div>
      {unit ? (
        <div className="t-body" data-slot="subhead" style={{ marginTop: px * (/[[\](),;gjpqy]/.test(value) ? 0.26 : 0.12), fontSize: unitSize ?? Math.max(16, px * 0.13), color: canvas ? (isLight(surface) ? COLOUR.basalt : COLOUR.white) : undefined, fontWeight: 500, lineHeight: 1.3 }}>
          <EditableText value={unit} copyKey={unitKey} />
        </div>
      ) : null}
    </div>
  )
}
