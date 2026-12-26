import { COLOUR, isLight } from './brand'
import type { LayoutState, PartColour, Surface } from '../types'

export const PART_COLOURS: { id: PartColour; label: string; hex: string }[] = [
  { id: 'default', label: 'Default', hex: '' },
  { id: 'cobalt', label: 'Cobalt', hex: COLOUR.cobalt },
  { id: 'coral', label: 'Deep coral', hex: COLOUR.coral },
  { id: 'lamp', label: 'Lamp', hex: COLOUR.lamp },
  { id: 'basalt', label: 'Basalt', hex: COLOUR.basalt },
  { id: 'paper', label: 'Paper', hex: COLOUR.paper },
]

export type ArchPart = {
  id: string
  label: string
}

export function partFill(
  _surface: Surface,
  colour: PartColour | undefined,
  fallback: string,
): string {
  if (!colour || colour === 'default') return fallback
  if (colour === 'cobalt') return COLOUR.cobalt
  if (colour === 'coral') return COLOUR.coral
  if (colour === 'lamp') return COLOUR.lamp
  if (colour === 'basalt') return COLOUR.basalt
  if (colour === 'paper') return COLOUR.paper
  return fallback
}

export function defaultPartFill(surface: Surface): string {
  return isLight(surface) ? COLOUR.basalt : COLOUR.paper
}

export function inkOnFill(fill: string): string {
  if (fill === COLOUR.paper || fill === COLOUR.mist || fill === COLOUR.lamp || fill === COLOUR.white) {
    return COLOUR.basalt
  }
  return COLOUR.white
}

export function buildingParts(layout: LayoutState): ArchPart[] {
  const floors = Math.max(2, Math.min(6, layout.buildingFloors || 4))
  const mode = layout.buildingMode ?? 'full'
  const bays = mode === 'single-wing' ? 1 : Math.max(1, Math.min(2, layout.buildingBays || 2))
  const parts: ArchPart[] = []
  for (let floor = floors; floor >= 1; floor -= 1) {
    if (bays === 1) {
      parts.push({ id: `window-L${floor}`, label: `Storey ${floor}` })
    } else {
      parts.push({ id: `window-L${floor}`, label: `Left ${floor}` })
      parts.push({ id: `window-R${floor}`, label: `Right ${floor}` })
    }
  }
  return parts
}

export function listArchParts(layout: LayoutState): ArchPart[] {
  const element = layout.archElement
  if (element === 'building' || element === 'none') {
    if (element === 'building' || layout.graphic) return buildingParts(layout)
  }
  if (element === 'lot-grid' || layout.drawing || layout.lots.length > 0) {
    if (element === 'lot-grid' || layout.drawing) {
      return layout.lots.map((lot, i) => ({
        id: `lot-${i}`,
        label: lot.label || `Lot ${i + 1}`,
      }))
    }
  }
  if (element === 'stage-strip') {
    return Array.from({ length: layout.stages }, (_, i) => ({
      id: `stage-${i}`,
      label: `Stage ${i + 1}`,
    }))
  }
  if (element === 'elevation-ruler') {
    return Array.from({ length: 5 }, (_, i) => ({
      id: `datum-${i}`,
      label: `Datum ${(4 - i) * 6} m`,
    }))
  }
  if (element === 'massing-bars' || element === 'stepped-facade') {
    return Array.from({ length: 4 }, (_, i) => ({
      id: `bar-${i}`,
      label: `Bar ${i + 1}`,
    }))
  }
  if (element === 'l-frame') {
    return [
      { id: 'frame-v', label: 'Vertical bar' },
      { id: 'frame-h', label: 'Horizontal bar' },
    ]
  }
  if (element === 'site-grid' || element === 'north-datum') {
    return [{ id: 'grid-accent', label: 'Accent intersection' }]
  }
  if (element === 'twin-windows' || element === 'skewed-window') {
    return [
      { id: 'reveal-0', label: 'Aperture 1' },
      { id: 'reveal-1', label: 'Aperture 2' },
    ]
  }
  if (element === 'pull-quote') {
    return [{ id: 'quote-bar', label: 'Accent bar' }]
  }
  return []
}

export function colourForPart(layout: LayoutState, id: string): PartColour {
  return layout.partColours?.[id] ?? 'default'
}
