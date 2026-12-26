import type {
  ArchElement,
  ArchElementKind,
  ArchElementLayer,
  GraphicCorner,
  LayoutState,
} from '../types'
import { partsOfElement } from './partMaps'
import { cloneSettings, defaultSettings, normaliseSettings } from './elementSettings'

export const ELEMENT_KINDS: { id: ArchElementKind; label: string }[] = [
  { id: 'building', label: 'Isometric building' },
  { id: 'lot-grid', label: 'Subdivision parcels' },
  { id: 'skewed-window', label: 'Skewed aperture' },
  { id: 'twin-windows', label: 'Twin photo reveals' },
  { id: 'elevation-ruler', label: 'Datum ruler' },
  { id: 'massing-bars', label: 'Massing bars' },
  { id: 'stage-strip', label: 'Delivery sequence' },
  { id: 'pull-quote', label: 'Pull-quote anchor' },
  { id: 'site-grid', label: 'Site-grid overlay' },
  { id: 'l-frame', label: 'Hairline frame' },
  { id: 'north-datum', label: 'North datum' },
  { id: 'podium-tower', label: 'Podium and tower massing' },
  { id: 'ratio-split', label: '100% ratio split bar' },
  { id: 'milestone-axis', label: 'Year / milestone axis' },
  { id: 'facade-matrix', label: 'Facade window rhythm' },
  { id: 'key-fact-stack', label: 'Editorial key-fact stack' },
  { id: 'registration-grid', label: 'Monograph registration grid' },
  { id: 'bar-chart', label: 'Bar chart' },
  { id: 'trend-line', label: 'Trend line' },
  { id: 'callout', label: 'Callout label' },
  { id: 'scale-bar', label: 'Scale bar' },
]

/** How the picker groups the elements. */
export const ELEMENT_GROUPS: { label: string; kinds: ArchElementKind[] }[] = [
  { label: 'Data', kinds: ['bar-chart', 'trend-line', 'key-fact-stack', 'ratio-split', 'massing-bars', 'milestone-axis', 'stage-strip'] },
  { label: 'Buildings and land', kinds: ['building', 'lot-grid', 'podium-tower', 'facade-matrix'] },
  { label: 'Photo and type', kinds: ['skewed-window', 'twin-windows', 'pull-quote', 'callout'] },
  { label: 'Drawing marks', kinds: ['l-frame', 'elevation-ruler', 'scale-bar', 'north-datum', 'site-grid', 'registration-grid'] },
]

export const SNAP_POSITIONS: { id: string; label: string; x: number; y: number }[] = [
  { id: 'upper-left', label: 'Top left', x: 18, y: 18 },
  { id: 'upper-right', label: 'Top right', x: 82, y: 18 },
  { id: 'centre', label: 'Centre', x: 50, y: 50 },
  { id: 'lower-left', label: 'Bottom left', x: 18, y: 82 },
  { id: 'lower-right', label: 'Bottom right', x: 82, y: 82 },
]

export const POSITION_MIN = -50
export const POSITION_MAX = 150
export const SCALE_MIN = 10
export const SCALE_MAX = 800

const LEGACY_KIND: Record<string, ArchElementKind | null> = {
  'skyline-section': 'massing-bars',
  'stepped-facade': 'massing-bars',
  'giant-metric': null,
}

export function mapLegacyKind(kind: string | undefined): ArchElementKind | null {
  if (!kind || kind === 'none') return null
  if (kind in LEGACY_KIND) return LEGACY_KIND[kind]
  if (ELEMENT_KINDS.some((item) => item.id === kind)) return kind as ArchElementKind
  return null
}

export function elementLabel(kind: ArchElementKind): string {
  return ELEMENT_KINDS.find((item) => item.id === kind)?.label ?? kind
}

export function cornerToPoint(corner: GraphicCorner): { x: number; y: number } {
  if (corner === 'upper-left') return { x: 18, y: 18 }
  if (corner === 'upper-right') return { x: 82, y: 18 }
  if (corner === 'lower-left') return { x: 18, y: 82 }
  return { x: 82, y: 82 }
}

export function makeLayer(
  kind: ArchElementKind,
  partial?: Partial<ArchElementLayer>,
  layout?: LayoutState,
): ArchElementLayer {
  const layer: ArchElementLayer = {
    id: partial?.id ?? `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    x: clamp(partial?.x ?? 78, POSITION_MIN, POSITION_MAX),
    y: clamp(partial?.y ?? 78, POSITION_MIN, POSITION_MAX),
    scale: clamp(partial?.scale ?? 100, SCALE_MIN, SCALE_MAX),
    angle: clamp(partial?.angle ?? 0, -180, 180),
    hidden: Boolean(partial?.hidden),
    locked: Boolean(partial?.locked),
    settings: normaliseSettings(kind, partial?.settings ?? defaultSettings(kind, layout), layout),
  }
  layer.initial = partial?.initial ?? {
    x: layer.x,
    y: layer.y,
    scale: layer.scale,
    angle: layer.angle,
    settings: cloneSettings(layer.settings),
    partColours: partsOfElement(layout?.partColours, layer.id),
    partStyles: partsOfElement(layout?.partStyles, layer.id),
    partMirrors: partsOfElement(layout?.partMirrors, layer.id),
  }
  return layer
}

export function cloneLayers(layers: ArchElementLayer[]): ArchElementLayer[] {
  return layers.map((layer) => ({
    ...layer,
    settings: cloneSettings(layer.settings ?? defaultSettings(layer.kind)),
  }))
}

export function normaliseLayers(
  layers: ArchElementLayer[] | undefined,
  fallbackKind: ArchElement,
  corner: GraphicCorner,
  layout?: LayoutState,
): ArchElementLayer[] {
  if (layers && layers.length > 0) {
    return layers
      .map((layer) => {
        const kind = mapLegacyKind(layer?.kind)
        if (!kind) return null
        return makeLayer(kind, { ...layer, kind }, layout)
      })
      .filter((layer): layer is ArchElementLayer => Boolean(layer))
  }
  const mapped = mapLegacyKind(fallbackKind)
  if (mapped) {
    const point = cornerToPoint(corner === 'off' ? 'lower-right' : corner)
    return [makeLayer(mapped, { id: 'el-seed', ...point }, layout)]
  }
  return []
}

export function layerPartId(layerId: string, partId: string): string {
  return `${layerId}::${partId}`
}

export function splitPartId(partId: string): { layerId: string; localId: string } {
  const index = partId.indexOf('::')
  if (index === -1) return { layerId: '', localId: partId }
  return { layerId: partId.slice(0, index), localId: partId.slice(index + 2) }
}

export function patchLayerSettings(
  layers: ArchElementLayer[],
  layerId: string,
  partial: Partial<ArchElementLayer['settings']>,
  layout?: LayoutState,
): ArchElementLayer[] {
  return layers.map((layer) =>
    layer.id === layerId
      ? {
          ...layer,
          settings: normaliseSettings(layer.kind, { ...layer.settings, ...partial }, layout),
        }
      : layer,
  )
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}
