export type Category = 'social' | 'brochure' | 'report' | 'landowner'
export type Surface = 'paper' | 'mist' | 'basalt' | 'cobalt' | 'white'
export type PhotoSide = 'left' | 'right' | 'top' | 'bottom' | 'side'
export type MaskAnchor =
  | 'upper-left'
  | 'upper-right'
  | 'lower-left'
  | 'lower-right'
  | 'centre'
  | 'left'
  | 'right'
export type FigurePos = 'left' | 'centre' | 'right'
export type TextPos = 'top' | 'centre' | 'bottom'
export type Align = 'left' | 'centre'
export type Join = 'straight' | 'window'
export type PairPos = 'centred' | 'raised-left' | 'raised-right'
export type LSide = 'left' | 'right' | 'top'
export type LogoPos = 'lower-left' | 'lower-right'
export type PanelKind = 'none' | 'mist' | 'cobalt'
export type StripDir = 'horizontal' | 'vertical'
export type CardSide = 'front' | 'back'
export type StageState = 'done' | 'under-way' | 'to-come'

export type SizeSpec = {
  id: string
  label: string
  width: number
  height: number
  widthMm?: number
  heightMm?: number
  medium: 'social' | 'print'
}

export type PhotoState = {
  src: string
  name: string
  focalX: number
  focalY: number
  zoom: number
  custom: boolean
  skyGardens: boolean
}

export type LayoutState = {
  photoSide: PhotoSide
  maskAnchor: MaskAnchor
  maskMirror: boolean
  maskWidth: number
  splitRatio: number
  figurePos: FigurePos
  drawing: boolean
  drawingSide: 'left' | 'right'
  graphic: boolean
  graphicCorner: 'upper-left' | 'upper-right' | 'lower-left' | 'lower-right'
  textPos: TextPos
  align: Align
  beliefMode: 'single' | 'five'
  figureCount: 3 | 4
  figureRow: 'above' | 'below'
  photoOn: boolean
  panel: PanelKind
  columns: 2 | 3
  stages: number
  stageStates: StageState[]
  strip: StripDir
  join: Join
  pairPos: PairPos
  gap: number
  lSide: LSide
  sideBand: number
  bottomBand: number
  logoPos: LogoPos
  cardView: 'both' | CardSide
  photoEdge: Join
}

export type SlotKind = 'title' | 'body' | 'caption' | 'figure' | 'label'

export type TextSlot = {
  key: string
  label: string
  kind: SlotKind
  max: number
  multiline?: boolean
}

export type FormatId =
  | 'square'
  | 'portrait'
  | 'story'
  | 'linkedin'
  | 'a4-portrait'
  | 'a4-spread'
  | 'a4-landscape'
  | 'dl'
  | 'a5'
  | 'a3'
  | 'banner'

export type ControlId =
  | 'photoSide'
  | 'photoSideAll'
  | 'mask'
  | 'split'
  | 'join'
  | 'figurePos'
  | 'drawing'
  | 'belief'
  | 'graphic'
  | 'textPos'
  | 'lframe'
  | 'pair'
  | 'logoPos'
  | 'figures'
  | 'panel'
  | 'columns'
  | 'stages'
  | 'cardView'
  | 'photoOn'
  | 'photoTopSide'

export type Family =
  | 'window-reveal'
  | 'dusk-split'
  | 'twin-window'
  | 'stat'
  | 'belief-stack'
  | 'quote-edge'
  | 'lot-divider'
  | 'progress'
  | 'lframe'
  | 'compare-photos'
  | 'statement'
  | 'teaser'
  | 'photo-band'
  | 'suburb-lockup'
  | 'side-column'
  | 'stepped-strip'
  | 'spec-columns'
  | 'suburb-context'
  | 'apartment-frame'
  | 'materials'
  | 'breather'
  | 'facts-stack'
  | 'lockup'
  | 'figure-grid'
  | 'hero-stat'
  | 'marginalia'
  | 'compare-rows'
  | 'lot-bars'
  | 'letter'
  | 'chapter'
  | 'qa'
  | 'risk'
  | 'pipeline'
  | 'impact'
  | 'deal-sheet'
  | 'process'
  | 'sign'
  | 'invite'
  | 'briefing'
  | 'photo-card'

export type Recipe = {
  family: Family
  photoShare?: number
  columns?: number
  figures?: number
  grid?: '2x4' | '1x4' | '2x2' | 'stack'
  panel?: 'bottom' | 'top' | 'left' | 'right'
  graphic?: boolean
}

export type TemplateDef = {
  id: string
  code: string
  name: string
  category: Category
  job: string
  sizes: SizeSpec[]
  defaultSize: string
  surfaces: Surface[]
  defaultSurface: Surface
  accentAllowed: boolean
  photoSlots: number
  slots: TextSlot[]
  defaultCopy: Record<string, string>
  defaultLayout: Partial<LayoutState>
  logo: 'none' | 'name' | 'svg'
  controls?: ControlId[]
  recipe?: Recipe
  defaultPhotoIds?: string[]
}

export type StudioDoc = {
  templateId: string
  sizeId: string
  surface: Surface
  accent: boolean
  photos: PhotoState[]
  layout: LayoutState
  copy: Record<string, string>
}

export type Draft = {
  id: string
  name: string
  savedAt: string
  doc: StudioDoc
}

export type LibraryPhoto = {
  id: string
  name: string
  src: string
  skyGardens: boolean
  custom: boolean
}
