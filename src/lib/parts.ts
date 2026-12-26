import { COLOUR, isLight } from './brand'
import { layerPartId } from './elements'
import type { LayoutState, PartColour, PartStyle, StageState, Surface, TemplateDef } from '../types'

export const PART_COLOURS: { id: PartColour; label: string; hex: string }[] = [
  { id: 'default', label: 'Auto', hex: '' },
  { id: 'cobalt', label: 'Cobalt', hex: COLOUR.cobalt },
  { id: 'coral', label: 'Deep coral', hex: COLOUR.coral },
  { id: 'lamp', label: 'Lamp', hex: COLOUR.lamp },
  { id: 'basalt', label: 'Basalt', hex: COLOUR.basalt },
  { id: 'paper', label: 'Paper', hex: COLOUR.paper },
]

export const PART_STYLES: { id: PartStyle; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'striped', label: 'Striped' },
  { id: 'outlined', label: 'Outlined' },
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

export function buildingWindowId(bay: number, floor: number, bays: number): string {
  if (bays <= 1) return `window-L${floor}`
  if (bays === 2) return bay === 0 ? `window-L${floor}` : `window-R${floor}`
  return `window-B${bay + 1}F${floor}`
}

export function buildingParts(layout: LayoutState): ArchPart[] {
  const floors = Math.max(2, Math.min(12, layout.buildingFloors || 4))
  const mode = layout.buildingMode ?? 'full'
  const bays =
    mode === 'single-wing' || mode === 'stacked'
      ? 1
      : mode === 'twin-towers'
        ? 2
        : Math.max(1, Math.min(6, layout.buildingBays || 2))
  const parts: ArchPart[] = []
  for (let floor = floors; floor >= 1; floor -= 1) {
    if (mode === 'stacked' || bays === 1) {
      parts.push({ id: `window-L${floor}`, label: `Storey ${floor}` })
    } else if (mode === 'twin-towers') {
      parts.push({ id: `window-L${floor}`, label: `Tower 1, storey ${floor}` })
      parts.push({ id: `window-R${floor}`, label: `Tower 2, storey ${floor}` })
    } else {
      for (let bay = 0; bay < bays; bay += 1) {
        const id = buildingWindowId(bay, floor, bays)
        const wing = bays === 2 ? (bay === 0 ? 'Left' : 'Right') : `Bay ${bay + 1}`
        parts.push({ id, label: `${wing} ${floor}` })
      }
    }
  }
  return parts
}

export function partsForKind(kind: string, layout: LayoutState): ArchPart[] {
  if (kind === 'building') return buildingParts(layout)
  if (kind === 'lot-grid') {
    return layout.lots.map((lot, i) => ({
      id: `lot-${i}`,
      label: lot.label || `Lot ${i + 1}`,
    }))
  }
  if (kind === 'stage-strip') {
    return Array.from({ length: layout.stages }, (_, i) => ({
      id: `stage-${i}`,
      label: `Stage ${i + 1}`,
    }))
  }
  if (kind === 'elevation-ruler') {
    return Array.from({ length: 5 }, (_, i) => ({
      id: `datum-${i}`,
      label: `Datum ${(4 - i) * 6} m`,
    }))
  }
  if (kind === 'massing-bars' || kind === 'stepped-facade') {
    return Array.from({ length: 4 }, (_, i) => ({
      id: `bar-${i}`,
      label: `Bar ${i + 1}`,
    }))
  }
  if (kind === 'l-frame') {
    return [
      { id: 'frame-v', label: 'Vertical bar' },
      { id: 'frame-h', label: 'Horizontal bar' },
    ]
  }
  if (kind === 'site-grid' || kind === 'north-datum') {
    return [{ id: 'grid-accent', label: 'Accent intersection' }]
  }
  if (kind === 'twin-windows' || kind === 'skewed-window') {
    return [
      { id: 'reveal-0', label: 'Aperture 1' },
      { id: 'reveal-1', label: 'Aperture 2' },
    ]
  }
  if (kind === 'pull-quote') {
    return [{ id: 'quote-bar', label: 'Accent bar' }]
  }
  if (kind === 'giant-metric') {
    return [{ id: 'metric-figure', label: 'Giant figure' }]
  }
  if (kind === 'skyline-section') {
    return Array.from({ length: 5 }, (_, i) => ({
      id: `sky-${i}`,
      label: `Tower ${i + 1}`,
    }))
  }
  if (kind === 'podium-tower') {
    return [
      { id: 'podium', label: 'Podium' },
      { id: 'tower-low', label: 'Tower lower' },
      { id: 'tower-mid', label: 'Tower mid' },
      { id: 'tower-high', label: 'Tower upper' },
    ]
  }
  if (kind === 'ratio-split') {
    return [
      { id: 'ratio-0', label: 'Segment 1' },
      { id: 'ratio-1', label: 'Segment 2' },
      { id: 'ratio-2', label: 'Segment 3' },
    ]
  }
  if (kind === 'milestone-axis') {
    return Array.from({ length: 5 }, (_, i) => ({
      id: `mile-${i}`,
      label: `Milestone ${i + 1}`,
    }))
  }
  if (kind === 'facade-matrix') {
    const floors = Math.max(2, Math.min(12, layout.buildingFloors || 4))
    const bays = Math.max(1, Math.min(6, layout.buildingBays || 4))
    const parts: ArchPart[] = []
    for (let floor = floors; floor >= 1; floor -= 1) {
      for (let bay = 1; bay <= bays; bay += 1) {
        parts.push({ id: `facade-${bay}-${floor}`, label: `Bay ${bay}, floor ${floor}` })
      }
    }
    return parts
  }
  if (kind === 'key-fact-stack') {
    return [
      { id: 'fact-rule', label: 'Accent rule' },
      { id: 'fact-0', label: 'Fact 1' },
      { id: 'fact-1', label: 'Fact 2' },
      { id: 'fact-2', label: 'Fact 3' },
    ]
  }
  if (kind === 'registration-grid') {
    return [{ id: 'reg-accent', label: 'Accent bar' }]
  }
  return []
}

export function listArchParts(layout: LayoutState, template?: TemplateDef): ArchPart[] {
  const parts: ArchPart[] = []
  const seen = new Set<string>()
  const add = (item: ArchPart) => {
    if (seen.has(item.id)) return
    seen.add(item.id)
    parts.push(item)
  }

  const family = template?.recipe?.family
  const nativeBuilding =
    layout.graphic ||
    layout.archElement === 'building' ||
    template?.id === 'S06' ||
    template?.id === 'B06' ||
    family === 'lockup'
  if (nativeBuilding) buildingParts(layout).forEach(add)

  if (layout.drawing || layout.archElement === 'lot-grid' || family === 'lot-bars' || family === 'lot-divider') {
    layout.lots.forEach((lot, i) => add({ id: `lot-${i}`, label: lot.label || `Lot ${i + 1}` }))
  }

  if (family === 'progress' || family === 'process' || template?.id === 'R05' || layout.archElement === 'stage-strip') {
    Array.from({ length: layout.stages }, (_, i) =>
      add({ id: `stage-${i}`, label: `Shape ${i + 1}` }),
    )
  }

  for (const layer of layout.elements ?? []) {
    if (layer.hidden) continue
    for (const part of partsForKind(layer.kind, layout)) {
      add({
        id: layerPartId(layer.id, part.id),
        label: `${part.label}`,
      })
    }
  }

  return parts
}

export function colourForPart(layout: LayoutState, id: string): PartColour {
  return layout.partColours?.[id] ?? 'default'
}

export function styleForPart(
  layout: LayoutState | undefined,
  id: string,
  fallback: StageState | PartStyle = 'solid',
): PartStyle {
  const chosen = layout?.partStyles?.[id]
  if (chosen) return chosen
  if (fallback === 'done' || fallback === 'solid') return 'solid'
  if (fallback === 'under-way' || fallback === 'striped') return 'striped'
  return 'outlined'
}

export function isStyleablePart(_partId: string): boolean {
  return true
}

export function purgeElementParts(
  layout: LayoutState,
  elementId: string,
): Pick<LayoutState, 'partColours' | 'partStyles' | 'selectedPart'> {
  const prefix = `${elementId}::`
  const partColours = Object.fromEntries(
    Object.entries(layout.partColours ?? {}).filter(([key]) => !key.startsWith(prefix)),
  )
  const partStyles = Object.fromEntries(
    Object.entries(layout.partStyles ?? {}).filter(([key]) => !key.startsWith(prefix)),
  )
  const selectedPart = layout.selectedPart?.startsWith(prefix) ? '' : layout.selectedPart
  return { partColours, partStyles, selectedPart }
}
