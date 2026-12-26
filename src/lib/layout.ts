import type { AccentChoice, BuildingStyle, LayoutState, StudioDoc, Surface } from '../types'
import { cloneLots, normaliseLots, WEEDON_LOTS } from './lots'
import { isLight } from './brand'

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
  stageStates: ['done', 'done', 'under-way', 'to-come', 'to-come', 'to-come', 'to-come'],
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
  typeScale: 'standard',
  textAlign: 'left',
  showSubtitle: true,
  showCaption: true,
  showFooter: true,
  showLegal: true,
  showLogo: true,
  accentTarget: 'auto',
  accentIndex: 0,
  buildingFloors: 4,
  buildingBays: 2,
  buildingStyle: 'full',
  litParts: [5],
  lotStyle: 'angled',
  lots: cloneLots(WEEDON_LOTS),
  rowCount: 3,
  beliefCount: 5,
  projectCount: 4,
  qaCount: 3,
  bulletCount: 3,
}

export function mergeLayout(partial?: Partial<LayoutState>): LayoutState {
  const merged = { ...DEFAULT_LAYOUT, ...partial }
  merged.lots = normaliseLots(partial?.lots ?? merged.lots)
  merged.stageStates = [...(partial?.stageStates ?? DEFAULT_LAYOUT.stageStates)]
  merged.litParts = [...(partial?.litParts ?? merged.litParts ?? DEFAULT_LAYOUT.litParts)]
  merged.buildingStyle = normaliseBuildingStyle(merged.buildingStyle)
  merged.lotStyle = merged.lotStyle === 'flat' ? 'flat' : 'angled'
  merged.figureCount = clamp(merged.figureCount, 1, 8)
  merged.columns = clamp(merged.columns, 1, 4)
  merged.stages = clamp(merged.stages, 2, 7)
  merged.rowCount = clamp(merged.rowCount, 1, 8)
  merged.beliefCount = clamp(merged.beliefCount, 1, 8)
  merged.projectCount = clamp(merged.projectCount, 1, 8)
  merged.qaCount = clamp(merged.qaCount, 1, 6)
  merged.bulletCount = clamp(merged.bulletCount, 1, 8)
  merged.buildingFloors = clamp(merged.buildingFloors, 2, 6)
  merged.buildingBays = clamp(merged.buildingBays, 1, 2)
  merged.accentIndex = Math.max(0, merged.accentIndex)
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
  }
}

export function scaleFactor(scale: LayoutState['typeScale']): number {
  if (scale === 'compact') return 0.86
  if (scale === 'large') return 1.12
  if (scale === 'hero') return 1.22
  return 1
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, Math.round(n)))
}

const BUILDING_STYLES: BuildingStyle[] = [
  'full',
  'outline',
  'cropped',
  'single-wing',
  'twin-towers',
  'stacked',
]

function normaliseBuildingStyle(value: BuildingStyle | undefined): BuildingStyle {
  return value && BUILDING_STYLES.includes(value) ? value : 'full'
}
