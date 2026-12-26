import type { CSSProperties } from 'react'
import type { PartStyle } from '../types'

export function stripePatternId(partId: string, colour: string, mirrored = false): string {
  const safePart = partId.replace(/[^a-zA-Z0-9_-]/g, '_')
  const safeColour = colour.replace(/[^a-zA-Z0-9]/g, '')
  return `stripe-${safePart}-${safeColour}${mirrored ? '-m' : ''}`
}

/** Stripes lean one way by default, and the other way when mirrored. */
export function stripeAngle(mirrored: boolean): number {
  return mirrored ? 45 : -45
}

export function htmlPartPaint(style: PartStyle, colour: string, mirrored = false): CSSProperties {
  if (style === 'outlined') {
    return {
      background: 'transparent',
      border: `2.25px solid ${colour}`,
      boxSizing: 'border-box',
    }
  }
  if (style === 'striped') {
    return {
      backgroundColor: 'transparent',
      backgroundImage: `repeating-linear-gradient(${stripeAngle(mirrored)}deg, ${colour} 0 5px, transparent 5px 10px)`,
      border: `1.5px solid ${colour}`,
      boxSizing: 'border-box',
    }
  }
  return { background: colour, border: 'none' }
}

export function svgStrokeWidth(style: PartStyle, selected: boolean): number {
  if (selected) return 2.2
  if (style === 'outlined') return 2.25
  if (style === 'striped') return 1.5
  return 0
}
