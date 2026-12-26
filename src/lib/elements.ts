import type {
  ArchElement,
  ArchElementKind,
  ArchElementLayer,
  GraphicCorner,
  LayoutState,
} from '../types'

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
  { id: 'stepped-facade', label: 'Stepped facade' },
  { id: 'north-datum', label: 'North datum' },
  { id: 'giant-metric', label: 'Giant metric block' },
  { id: 'skyline-section', label: 'Skyline section profile' },
  { id: 'podium-tower', label: 'Podium and tower massing' },
  { id: 'ratio-split', label: '100% ratio split bar' },
  { id: 'milestone-axis', label: 'Year / milestone axis' },
  { id: 'facade-matrix', label: 'Facade window rhythm' },
  { id: 'key-fact-stack', label: 'Editorial key-fact stack' },
  { id: 'registration-grid', label: 'Monograph registration grid' },
]

export const SNAP_POSITIONS: { id: string; label: string; x: number; y: number }[] = [
  { id: 'upper-left', label: 'Top left', x: 18, y: 18 },
  { id: 'upper-right', label: 'Top right', x: 82, y: 18 },
  { id: 'centre', label: 'Centre', x: 50, y: 50 },
  { id: 'lower-left', label: 'Bottom left', x: 18, y: 82 },
  { id: 'lower-right', label: 'Bottom right', x: 82, y: 82 },
]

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
): ArchElementLayer {
  return {
    id: partial?.id ?? `el-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    x: clamp(partial?.x ?? 78, 0, 100),
    y: clamp(partial?.y ?? 78, 0, 100),
    scale: clamp(partial?.scale ?? 100, 35, 200),
    angle: clamp(partial?.angle ?? 0, -45, 45),
    hidden: Boolean(partial?.hidden),
  }
}

export function cloneLayers(layers: ArchElementLayer[]): ArchElementLayer[] {
  return layers.map((layer) => ({ ...layer }))
}

export function normaliseLayers(
  layers: ArchElementLayer[] | undefined,
  fallbackKind: ArchElement,
  corner: GraphicCorner,
): ArchElementLayer[] {
  if (layers && layers.length > 0) {
    return layers
      .filter((layer) => layer && layer.kind && layer.kind !== ('none' as ArchElementKind))
      .map((layer) => makeLayer(layer.kind, layer))
  }
  if (fallbackKind !== 'none') {
    const point = cornerToPoint(corner === 'off' ? 'lower-right' : corner)
    return [makeLayer(fallbackKind, { id: 'el-seed', ...point })]
  }
  return []
}

export function selectedLayer(layout: LayoutState): ArchElementLayer | undefined {
  return layout.elements.find((layer) => layer.id === layout.selectedElementId) ?? layout.elements[0]
}

export function layerPartId(layerId: string, partId: string): string {
  return `${layerId}::${partId}`
}

export function splitPartId(partId: string): { layerId: string; localId: string } {
  const index = partId.indexOf('::')
  if (index === -1) return { layerId: '', localId: partId }
  return { layerId: partId.slice(0, index), localId: partId.slice(index + 2) }
}

export function isStagePart(partId: string): boolean {
  const { localId } = splitPartId(partId)
  return localId.startsWith('stage-') || /^stage-\d+$/.test(partId)
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}
