import type { LayoutState } from '../types'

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
  stageStates: ['done', 'done', 'under-way', 'to-come', 'to-come', 'to-come'],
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
}

export function mergeLayout(partial?: Partial<LayoutState>): LayoutState {
  return { ...DEFAULT_LAYOUT, ...partial }
}
