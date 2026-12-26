import type { CSSProperties } from 'react'
import { EditableText, useCanvas } from '../lib/canvas'
import { COLOUR, isLight } from '../lib/brand'
import type { GiantColour, Surface } from '../types'

export function giantInk(surface: Surface, choice: GiantColour | undefined): string {
  if (choice === 'white') return COLOUR.white
  if (choice === 'basalt') return COLOUR.basalt
  if (choice === 'cobalt') return COLOUR.cobalt
  if (choice === 'lamp') return COLOUR.lamp
  if (choice === 'coral') return COLOUR.coral
  return isLight(surface) ? COLOUR.basalt : COLOUR.white
}

export function HeroNumber({
  value,
  unit,
  surface,
  size,
  colour,
  copyKey = 'figure',
  unitKey = 'figureUnit',
  style,
}: {
  value: string
  unit?: string
  surface: Surface
  size: number
  colour?: GiantColour
  copyKey?: string
  unitKey?: string
  style?: CSSProperties
}) {
  const canvas = useCanvas()
  const ink = giantInk(surface, colour ?? canvas?.layout.giantColour)
  const px = Math.max(140, Math.min(220, size))
  return (
    <div className="hero-number" data-slot="hero" style={style}>
      <div
        className="t-title"
        style={{
          fontSize: px,
          lineHeight: 0.9,
          letterSpacing: 0,
          color: ink,
          fontVariantNumeric: 'tabular-nums',
          fontFeatureSettings: '"tnum" 1',
          whiteSpace: 'nowrap',
        }}
      >
        <EditableText value={value} copyKey={copyKey} />
      </div>
      {unit ? (
        <div
          className="t-body"
          data-slot="subhead"
          style={{
            marginTop: 10,
            fontSize: Math.max(16, px * 0.12),
            color: ink,
            fontWeight: 500,
          }}
        >
          <EditableText value={unit} copyKey={unitKey} />
        </div>
      ) : null}
    </div>
  )
}
