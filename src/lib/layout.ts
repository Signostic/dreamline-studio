import type { AccentChoice, LayoutState, StudioDoc, Surface } from '../types'
import { cloneLayers, normaliseLayers } from './elements'
import { cloneLots, normaliseLots, WEEDON_LOTS } from './lots'
import { isLight } from './brand'
import { normaliseBlocks } from './blocks'
import { normaliseCopyStyles } from './copyStyles'
import { normaliseMotion } from './motion'

export const DEFAULT_LAYOUT: LayoutState = {
  photoSide: 'left',
  maskAnchor: 'upper-right',
  maskMirror: false,
  maskWidth: 64,
  splitRatio: 62,
  figurePos: 'left',
  drawing: false,
  drawingSide: 'right',
  graphic: false,
  graphicCorner: 'lower-right',
  textPos: 'bottom',
  align: 'left',
  beliefMode: 'single',
  figureCount: 4,
  figureRow: 'above',
  photoOn: false,
  panel: 'none',
  columns: 3,
  stages: 4,
  stageStates: ['done', 'done', 'under-way', 'to-come', 'to-come', 'to-come', 'to-come', 'to-come', 'to-come', 'to-come'],
  strip: 'horizontal',
  join: 'window',
  pairPos: 'centred',
  gap: 6,
  lSide: 'left',
  sideBand: 32,
  bottomBand: 16,
  logoPos: 'lower-left',
  cardView: 'both',
  photoEdge: 'straight',
  archElement: 'none',
  elements: [],
  selectedElementId: '',
  typeScale: 'standard',
  textAlign: 'left',
  showHeadline: true,
  showSubtitle: true,
  showBody: true,
  showHeroNumber: true,
  showGiantNumber: false,
  showCaption: true,
  showFooter: true,
  showLegal: true,
  showLogo: true,
  showLotSqm: true,
  showLotNumbers: true,
  showFolio: true,
  accentTarget: 'auto',
  accentIndex: 0,
  buildingFloors: 4,
  buildingBays: 2,
  buildingMode: 'full',
  lotStyle: 'angled',
  partColours: {},
  partStyles: {},
  partMirrors: {},
  copyStyles: {},
  blocks: {},
  selectedPart: '',
  giantColour: 'auto',
  lots: cloneLots(WEEDON_LOTS),
  rowCount: 3,
  beliefCount: 5,
  projectCount: 4,
  qaCount: 3,
  bulletCount: 3,
  repeats: {},
  sections: [],
  sectionsAt: 'foot',
  copyOffsetX: 0,
  copyOffsetY: 0,
}

export function mergeLayout(partial?: Partial<LayoutState>): LayoutState {
  const merged = { ...DEFAULT_LAYOUT, ...partial }
  merged.lots = normaliseLots(partial?.lots ?? merged.lots)
  merged.stageStates = [...(partial?.stageStates ?? DEFAULT_LAYOUT.stageStates)]
  merged.partColours = { ...(partial?.partColours ?? merged.partColours ?? {}) }
  merged.partStyles = { ...(partial?.partStyles ?? merged.partStyles ?? {}) }
  merged.partMirrors = { ...(partial?.partMirrors ?? {}) }
  merged.copyStyles = normaliseCopyStyles(partial?.copyStyles)
  merged.blocks = normaliseBlocks(partial?.blocks)
  merged.repeats = Object.fromEntries(Object.entries(partial?.repeats ?? {}).flatMap(([path, order]) => {
    const list = Array.isArray(order) ? [...new Set(order.filter((n) => Number.isInteger(n) && n >= 0 && n < 100))].slice(0, 16) : []
    return list.length ? [[path, list]] : []
  }))
  merged.sections = (Array.isArray(partial?.sections) ? partial.sections : [])
    .filter((item) => item && typeof item.id === 'string' && typeof item.recipe === 'string')
    .map((item) => ({ ...item, h: Math.min(100, Math.max(4, Number(item.h) || 20)), at: ['top', 'foot', 'left', 'right'].includes(item.at ?? '') ? item.at : undefined, beside: item.beside === true || undefined, w: Number(item.w) > 0 ? Math.min(90, Math.max(10, Number(item.w))) : undefined }))
  merged.sectionsAt = merged.sectionsAt === 'top' ? 'top' : 'foot'
  merged.tone = ['cobalt', 'coral', 'lamp'].includes(merged.tone ?? '') ? merged.tone : undefined
  merged.area = partial?.area ? { top: side(partial.area.top), right: side(partial.area.right), bottom: side(partial.area.bottom), left: side(partial.area.left) } : undefined
  merged.folio = partial?.folio && typeof partial.folio === 'object' ? { ...partial.folio } : undefined
  merged.selectedPart = merged.selectedPart ?? ''
  merged.buildingMode = merged.buildingMode ?? 'full'
  merged.lotStyle = merged.lotStyle === 'flat' ? 'flat' : 'angled'
  merged.giantColour = merged.giantColour ?? 'auto'
  merged.showHeadline = merged.showHeadline !== false
  merged.showBody = merged.showBody !== false
  merged.showGiantNumber = partial?.showGiantNumber === true
  merged.showHeroNumber = merged.showGiantNumber
  merged.showLotSqm = merged.showLotSqm !== false
  merged.showLotNumbers = merged.showLotNumbers !== false
  merged.showFolio = merged.showFolio !== false
  merged.figureCount = clamp(merged.figureCount, 1, 12)
  merged.columns = clamp(merged.columns, 1, 8)
  merged.stages = clamp(merged.stages, 2, 12)
  merged.rowCount = clamp(merged.rowCount, 1, 12)
  merged.beliefCount = clamp(merged.beliefCount, 1, 8)
  merged.projectCount = clamp(merged.projectCount, 1, 12)
  merged.qaCount = clamp(merged.qaCount, 1, 10)
  merged.bulletCount = clamp(merged.bulletCount, 1, 8)
  merged.buildingFloors = clamp(merged.buildingFloors, 2, 40)
  merged.buildingBays = clamp(merged.buildingBays, 1, 40)
  if (merged.buildingMode === 'cropped') merged.buildingMode = 'full'
  merged.accentIndex = Math.max(0, merged.accentIndex)
  merged.copyOffsetX = clamp(merged.copyOffsetX ?? 0, -25, 25)
  merged.copyOffsetY = clamp(merged.copyOffsetY ?? 0, -25, 25)
  merged.elements = cloneLayers(
    normaliseLayers(partial?.elements ?? merged.elements, merged.archElement, merged.graphicCorner, merged),
  )
  if (merged.archElement === 'skyline-section') merged.archElement = 'massing-bars'
  if (merged.archElement === 'giant-metric') merged.archElement = 'none'
  merged.selectedElementId =
    merged.elements.some((layer) => layer.id === merged.selectedElementId)
      ? merged.selectedElementId
      : (merged.elements[0]?.id ?? '')
  if (merged.elements[0]) merged.archElement = merged.elements[0].kind
  return merged
}

export function recommendedAccent(surface: Surface): AccentChoice {
  return isLight(surface) ? 'coral' : 'lamp'
}

export function hydrateDoc(doc: StudioDoc): StudioDoc {
  const accentChoice =
    doc.accentChoice ?? (doc.accent ? recommendedAccent(doc.surface) : 'off')
  return {
    ...doc,
    accent: accentChoice !== 'off',
    accentChoice,
    layout: mergeLayout(doc.layout),
    copy: { ...doc.copy },
    motion: normaliseMotion(doc.motion),
  }
}

export function scaleFactor(scale: LayoutState['typeScale']): number {
  if (scale === 'compact') return 0.86
  if (scale === 'large') return 1.12
  if (scale === 'hero') return 1.22
  return 1
}

const side = (n: unknown) => Math.min(70, Math.max(0, Number(n) || 0))

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, Math.round(n)))
}
