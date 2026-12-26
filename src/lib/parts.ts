import { COLOUR, isLight } from './brand'
import { layerPartId } from './elements'
import { withoutElement } from './partMaps'
import { fyLabel, fyList, settingsOf } from './elementSettings'
import type {
  ArchElementLayer,
  LayoutState,
  PartColour,
  PartStyle,
  StageState,
  Surface,
  TemplateDef,
} from '../types'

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

export function buildingParts(layout: LayoutState, layer?: ArchElementLayer): ArchPart[] {
  const settings = layer ? settingsOf(layer, layout) : undefined
  const floors = Math.max(2, Math.min(40, settings?.floors ?? layout.buildingFloors ?? 4))
  const mode = settings?.buildingMode ?? layout.buildingMode ?? 'full'
  const bays =
    mode === 'single-wing' || mode === 'stacked'
      ? 1
      : mode === 'twin-towers'
        ? 2
        : Math.max(1, Math.min(40, settings?.bays ?? layout.buildingBays ?? 2))
  const parts: ArchPart[] = [{ id: 'building-outline', label: 'Outer outline' }]
  const windowCount = floors * (mode === 'twin-towers' ? 2 : bays)
  if (windowCount > 48) {
    parts.push({ id: 'window-selected', label: 'Selected window' })
    return parts
  }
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

export function partsForKind(kind: string, layout: LayoutState, layer?: ArchElementLayer): ArchPart[] {
  const settings = layer ? settingsOf(layer, layout) : undefined
  if (kind === 'building') return buildingParts(layout, layer)
  if (kind === 'lot-grid') {
    return layout.lots.map((lot, i) => ({
      id: `lot-${i}`,
      label: lot.label || `Lot ${i + 1}`,
    }))
  }
  if (kind === 'stage-strip') {
    const stages = settings?.stages ?? layout.stages
    const labels = settings?.stageLabels
    return Array.from({ length: stages }, (_, i) => ({
      id: `stage-${i}`,
      label: labels?.[i]?.title || labels?.[i]?.code || `Stage ${i + 1}`,
    }))
  }
  if (kind === 'elevation-ruler') {
    return [
      ...Array.from({ length: 5 }, (_, i) => ({
        id: `datum-${i}`,
        label: `Datum ${(4 - i) * 6} m`,
      })),
      { id: 'datum-line', label: 'Upright line' },
    ]
  }
  if (kind === 'massing-bars') {
    const bars = settings?.bars
    const count = bars?.length ?? 4
    return Array.from({ length: count }, (_, i) => ({
      id: `bar-${i}`,
      label: bars?.[i]?.label || `Bar ${i + 1}`,
    }))
  }
  if (kind === 'l-frame') {
    return [
      { id: 'frame-top', label: 'Top' },
      { id: 'frame-right', label: 'Right' },
      { id: 'frame-bottom', label: 'Bottom' },
      { id: 'frame-left', label: 'Left' },
    ]
  }
  if (kind === 'site-grid' || kind === 'north-datum') {
    return [
      { id: 'grid-accent', label: 'Accent intersection' },
      { id: 'grid-h', label: 'Horizontal lines' },
      { id: 'grid-v', label: 'Vertical lines' },
      ...(kind === 'north-datum' ? [{ id: 'north-label', label: 'N' }] : []),
    ]
  }
  if (kind === 'skewed-window') {
    return [
      { id: 'aperture-border', label: 'Border' },
      { id: 'aperture-treatment', label: 'Photo treatment' },
    ]
  }
  if (kind === 'twin-windows') {
    return [
      { id: 'reveal-0', label: 'Aperture 1' },
      { id: 'reveal-1', label: 'Aperture 2' },
      ...(settings?.borderOn ? [{ id: 'aperture-border', label: 'Border' }] : []),
      { id: 'aperture-treatment', label: 'Photo treatment' },
    ]
  }
  if (kind === 'pull-quote') {
    return [{ id: 'quote-bar', label: 'Accent bar' }]
  }
  if (kind === 'podium-tower') {
    const towers = settings?.towerCount ?? 3
    return [
      { id: 'podium', label: 'Podium' },
      ...Array.from({ length: towers }, (_, i) => ({
        id: `tower-${i}`,
        label: `Tower ${i + 1}`,
      })),
      ...Array.from({ length: settings?.basementCount ?? 0 }, (_, i) => ({
        id: `basement-${i}`,
        label: `Basement ${i + 1}`,
      })),
    ]
  }
  if (kind === 'ratio-split') {
    const segments = settings?.segments ?? [{}, {}, {}]
    return segments.map((_, i) => ({
      id: `ratio-${i}`,
      label: `Segment ${i + 1}`,
    }))
  }
  if (kind === 'milestone-axis') {
    const years = fyList(settings?.fyStart ?? 22, settings?.fyEnd ?? 26)
    return [
      { id: 'mile-line', label: 'Connecting line' },
      ...years.map((year, i) => ({ id: `mile-${i}`, label: fyLabel(year) })),
    ]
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
    const facts = settings?.facts ?? [{}, {}, {}]
    return [
      { id: 'fact-rule', label: 'Accent rule' },
      ...facts.map((_, i) => ({ id: `fact-${i}`, label: `Fact ${i + 1}` })),
    ]
  }
  if (kind === 'registration-grid') {
    return [
      { id: 'reg-accent', label: 'Accent bar' },
      { id: 'reg-h', label: 'Horizontal lines' },
      { id: 'reg-v', label: 'Vertical lines' },
    ]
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
    for (const part of partsForKind(layer.kind, layout, layer)) {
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

/** Basements sit below ground, so they start as outlines. */
export function defaultPartStyle(id: string): PartStyle {
  return id.includes('basement-') ? 'outlined' : 'solid'
}

export function mirrorForPart(layout: LayoutState | undefined, id: string): boolean {
  return Boolean(layout?.partMirrors?.[id])
}

export function isStyleablePart(_partId: string): boolean {
  return true
}

export function purgeElementParts(
  layout: LayoutState,
  elementId: string,
): Pick<LayoutState, 'partColours' | 'partStyles' | 'partMirrors' | 'selectedPart'> {
  return {
    partColours: withoutElement(layout.partColours, elementId),
    partStyles: withoutElement(layout.partStyles, elementId),
    partMirrors: withoutElement(layout.partMirrors, elementId),
    selectedPart: layout.selectedPart?.startsWith(`${elementId}::`) ? '' : layout.selectedPart,
  }
}
