export type Category = 'social' | 'brochure' | 'report' | 'landowner'
export type Surface = 'paper' | 'mist' | 'basalt' | 'cobalt' | 'white' | 'sky' | 'deep' | 'slate' | 'coral' | 'lamp'
/** The accent a page uses for its one lit thing. */
export type Tone = 'cobalt' | 'coral' | 'lamp'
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
export type Align = 'left' | 'centre' | 'right'
export type Join = 'straight' | 'window'
export type PairPos = 'centred' | 'raised-left' | 'raised-right'
export type LSide = 'left' | 'right' | 'top'
export type LogoPos = 'lower-left' | 'lower-right'
export type PanelKind = 'none' | 'mist' | 'cobalt'
export type StripDir = 'horizontal' | 'vertical'
export type CardSide = 'front' | 'back'
export type StageState = 'done' | 'under-way' | 'to-come'
export type GraphicCorner = 'upper-left' | 'upper-right' | 'lower-left' | 'lower-right' | 'off'
export type AccentChoice = 'off' | 'coral' | 'lamp' | 'cobalt'
export type AccentTarget = 'auto' | 'window' | 'lot' | 'stage' | 'stat' | 'frame' | 'datum' | 'rule'
export type TypeScale = 'compact' | 'standard' | 'large' | 'hero'
/** Any colour or tint in the brand guide, by its id. */
export type BrandColour = string & {}
export type LotColour = 'default' | 'cobalt' | 'coral' | 'lamp' | 'basalt' | 'paper' | 'accent' | 'mist' | BrandColour
export type PartColour = 'default' | 'cobalt' | 'coral' | 'lamp' | 'basalt' | 'paper' | BrandColour
export type GiantColour = 'auto' | 'white' | 'basalt' | 'cobalt' | 'lamp' | 'coral' | BrandColour
export type BuildingMode =
  | 'full'
  | 'outline'
  | 'cropped'
  | 'single-wing'
  | 'twin-towers'
  | 'stacked'
export type PhotoTreatment = 'original' | 'duotone' | 'monochrome' | 'grade' | 'selective'
export type BarHeightMode = 'percent' | 'individual'
export type AccentSide = 'left' | 'right' | 'top' | 'bottom'
export type FrameSide = 'top' | 'right' | 'bottom' | 'left'
/** 'background' fits the page photo to the shape. 'backdrop' treats the page photo in place, where the shape sits. */
export type PhotoFollow = 'background' | 'library' | 'backdrop'
export type TwinLayout = 'side' | 'stacked'
export type NorthPosition =
  | 'top'
  | 'upper-right'
  | 'right'
  | 'lower-right'
  | 'bottom'
  | 'lower-left'
  | 'left'
  | 'upper-left'
export type TowerLayout = 'stacked' | 'side'
export type Cantilever = 'none' | 'left' | 'right'
export type TowerSpec = {
  /** Height out of 100, used when towers stand side by side. */
  height: number
  cantilever: Cantilever
  /** How far the block projects, as a share of its own width. */
  overhang: number
}
export type RatioLabelMode = 'numbers' | 'labels' | 'both'
export type FactDirection = 'stack' | 'row'
export type EdgeSpan = { length: number; start: number }
export type LotStyle = 'angled' | 'flat'
export type SlotId = 'headline' | 'subhead' | 'body' | 'hero' | 'caption' | 'footer' | 'logo'
export type PartStyle = 'solid' | 'striped' | 'outlined'
export type StyleTag =
  | 'giant'
  | 'photo'
  | 'data'
  | 'linkedin'
  | 'editorial'
  | 'covers'
  | 'carousels'
  | 'moving'
  | 'accent'
  | 'living'
export type ArchElement =
  | 'none'
  | 'skewed-window'
  | 'twin-windows'
  | 'building'
  | 'lot-grid'
  | 'l-frame'
  | 'stepped-facade'
  | 'elevation-ruler'
  | 'stage-strip'
  | 'north-datum'
  | 'pull-quote'
  | 'massing-bars'
  | 'site-grid'
  | 'giant-metric'
  | 'skyline-section'
  | 'podium-tower'
  | 'ratio-split'
  | 'milestone-axis'
  | 'facade-matrix'
  | 'key-fact-stack'
  | 'registration-grid'
  | 'bar-chart'
  | 'trend-line'
  | 'callout'
  | 'scale-bar'

export type ArchElementKind = Exclude<ArchElement, 'none'>

export type KeyFact = {
  value: string
  label: string
}

export type StageLabel = {
  code: string
  title: string
}

export type MassingBar = {
  label: string
  height: number
}

export type RatioSegment = {
  value: number
  label: string
}

export type ElementPhotoRef = {
  follow: PhotoFollow
  src: string
  name: string
  focalX: number
  focalY: number
  zoom: number
}

export type ElementSettings = {
  /** Chart rows, one a line as Label: value. */
  data: string
  dataUnit: string
  /** Which mark leads, counted from 1. 0 picks it for you. */
  dataLead: number
  scaleLength: number
  floors: number
  bays: number
  buildingMode: BuildingMode
  isoSlope: number
  isoShear: number
  photo: ElementPhotoRef
  photoB: ElementPhotoRef
  samePhoto: boolean
  photoRotate: number
  photoOpacity: number
  twinLayout: TwinLayout
  twinSizeA: number
  twinSizeB: number
  twinMirrorA: boolean
  twinMirrorB: boolean
  twinGap: number
  labelSize: number
  photoTreatment: PhotoTreatment
  treatmentColour: PartColour
  borderOn: boolean
  borderWeight: number
  facts: KeyFact[]
  stages: number
  stageLabels: StageLabel[]
  stageLabelMatchAccent: boolean
  quote: string
  quoteSize: number
  quoteColour: PartColour
  barSide: AccentSide
  barLength: number
  barThickness: number
  /** 0 starts the bar at the left or top corner, 100 ends it at the right or bottom corner. */
  barPosition: number
  barGap: number
  datumMatchAccent: boolean
  datumNumberColour: PartColour
  bars: MassingBar[]
  barHeightMode: BarHeightMode
  barWidth: number
  barNumberColour: PartColour
  barNumberMatchAccent: boolean
  frameSides: Record<FrameSide, boolean>
  frameWidth: number
  frameHeight: number
  frameThickness: number
  frameSpans: Record<FrameSide, EdgeSpan>
  gridCols: number
  gridRows: number
  northPosition: NorthPosition
  towerCount: number
  podiumWidth: number
  towerWidth: number
  towerLayout: TowerLayout
  towerGap: number
  towers: TowerSpec[]
  basementCount: number
  segments: RatioSegment[]
  ratioMatchAccent: boolean
  ratioLabelMode: RatioLabelMode
  fyStart: number
  fyEnd: number
  /** 0 means no highlighted year. */
  fyHighlight: number
  axisDirection: 'horizontal' | 'vertical'
  axisLineOn: boolean
  axisLineWeight: number
  axisSpacing: number
  axisLabelColour: PartColour
  axisLabelMatch: boolean
  accentSide: AccentSide
  accentLength: number
  accentPosition: number
  factRuleSide: AccentSide
  factRuleLength: number
  factRulePosition: number
  factDirection: FactDirection
  /** 0 spreads the facts evenly. */
  factGap: number
  regCols: number
  regRows: number
}

export type ArchElementLayer = {
  id: string
  kind: ArchElementKind
  x: number
  y: number
  scale: number
  angle: number
  hidden: boolean
  locked?: boolean
  settings: ElementSettings
  initial?: LayerSnapshot
}

/** How the element looked when it was placed, so it can be put back. */
export type LayerSnapshot = {
  x: number
  y: number
  scale: number
  angle: number
  settings: ElementSettings
  partColours: Record<string, PartColour>
  partStyles: Record<string, PartStyle>
  partMirrors: Record<string, boolean>
}

export type BlockKind = 'text' | 'photo' | 'panel' | 'motif' | 'icon' | 'data' | 'logo' | 'line' | 'qr'

/** Position on the page, as percentages of its width and height. */
export type BlockBox = { x: number; y: number; w: number; h: number }

/** One movable part of a page: some copy, a photo, a shape, an icon or some data. */
export type Block = BlockBox & {
  id: string
  kind: BlockKind
  added?: boolean
  locked?: boolean
  hidden?: boolean
  z?: number
  /** The copy field that holds the words or the data. */
  key?: string
  /** An approved type size. */
  style?: string
  /** The size the layout starts from when the words are fitted again. */
  from?: string
  weight?: number
  align?: Align
  valign?: TextPos
  colour?: string
  /** The page accent, where this part shows it. Never saved. */
  tone?: Tone
  second?: string
  third?: string
  fill?: string
  /** The colour behind this part, so its words stay readable. */
  on?: string
  slot?: number
  shape?: string
  treatment?: PhotoTreatment
  motif?: string
  icon?: string
  data?: string
  lead?: number
  count?: number
  mirror?: boolean
  /** Which arrangement of a shape is shown. */
  seed?: number
  /** Hills, knots or logs added on top of a shape. */
  extra?: number
  /** Strength of a shape, as a percentage. */
  fade?: number
  /** Parts with the same name are picked and moved as one. */
  group?: string
  /** The set of rows or columns this part belongs to, and its place in it. */
  run?: { g: string; key: string; i: number; n: number }
}

export type BlockEdit = Partial<Block> & { gone?: boolean; at?: Record<string, BlockBox> }

/** Placement of one piece of copy, relative to where the template sets it. */
export type CopyStyle = {
  /** Shift across, as a percentage of the page width. */
  dx: number
  /** Shift down, as a percentage of the page height. */
  dy: number
  /** Type size, as a percentage of the template size. */
  size: number
  /** An approved type size, which takes over from the percentage. */
  type?: string
  colour?: string
  weight?: number
  align?: Align
}

export type SizeSpec = {
  id: string
  label: string
  width: number
  height: number
  widthMm?: number
  heightMm?: number
  medium: 'social' | 'print'
  /** Set when a layout is given less than the whole page, so its type keeps in proportion. */
  scale?: number
  /** The side margin of the whole page, so a layout with less room still lines up with what is under it. */
  edge?: number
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

export type LandLot = {
  id: string
  label: string
  sqm: number
  colour: LotColour
}

export type Room = { top: number; right: number; bottom: number; left: number }

/** One component on a page. Its words and parts are named with its id in front. */
export type SectionSide = 'top' | 'foot' | 'left' | 'right'
export type Section = {
  id: string; name: string; recipe: string; /** Share of the page height. */ h: number; fill?: string
  /** Which edge of the page it keeps to. Everything else fills what is left. */
  at?: SectionSide
  /** Shares a row with the one before it. */
  beside?: boolean
  /** Share of the page width for a column, or of its row when it sits beside another. */
  w?: number
}

export type FolioSpot = 'top-left' | 'top-centre' | 'top-right' | 'bottom-left' | 'bottom-centre' | 'bottom-right'
export type FolioStyle = {
  name?: boolean
  section?: boolean
  number?: boolean
  nameAt?: FolioSpot
  numberAt?: FolioSpot
  colour?: string
  /** A solid colour behind the words, for pages with a photo there. */
  fill?: string
  format?: '01 / 12' | '01' | '1' | 'Page 1'
  size?: number
  /** Distance from the edge of the page, as a percentage of its margin. */
  inset?: number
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
  graphicCorner: GraphicCorner
  textPos: TextPos
  align: Align
  beliefMode: 'single' | 'five'
  figureCount: number
  figureRow: 'above' | 'below'
  photoOn: boolean
  panel: PanelKind
  columns: number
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
  archElement: ArchElement
  elements: ArchElementLayer[]
  selectedElementId: string
  typeScale: TypeScale
  textAlign: Align
  showHeadline: boolean
  showSubtitle: boolean
  showBody: boolean
  showHeroNumber: boolean
  showGiantNumber: boolean
  showCaption: boolean
  showFooter: boolean
  showLegal: boolean
  showLogo: boolean
  showLotSqm: boolean
  showLotNumbers: boolean
  showFolio: boolean
  accentTarget: AccentTarget
  accentIndex: number
  buildingFloors: number
  buildingBays: number
  buildingMode: BuildingMode
  lotStyle: LotStyle
  partColours: Record<string, PartColour>
  partStyles: Record<string, PartStyle>
  partMirrors: Record<string, boolean>
  copyStyles: Record<string, CopyStyle>
  /** Changes to the parts of the page, and any parts added to it. */
  blocks: Record<string, BlockEdit>
  selectedPart: string
  giantColour: GiantColour
  lots: LandLot[]
  rowCount: number
  beliefCount: number
  projectCount: number
  qaCount: number
  bulletCount: number
  /** Rows and columns added, removed or moved, by where they sit in the layout. */
  repeats: Record<string, number[]>
  /** Space kept clear at each edge of the page, as a percentage. */
  area?: Room
  /** Components stacked on the page. */
  sections: Section[]
  /** Which end of a page with its own content the components sit at. */
  sectionsAt: 'top' | 'foot'
  /** The page accent. Pages saved before there was one keep the colours they had. */
  tone?: Tone
  /** Where the page number and company name sit. Left out until someone changes them. */
  folio?: FolioStyle
  copyOffsetX: number
  copyOffsetY: number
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
  | 'leadMark'

export type Family =
  | 'window-reveal'
  | 'dusk-split'
  | 'twin-window'
  | 'stat'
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
  | 'contents'
  | 'bar-chart'
  | 'line-chart'
  | 'share'
  | 'table'
  | 'timeline'
  | 'case-study'
  | 'divider'
  | 'slide-cover'
  | 'slide-point'
  | 'slide-close'

export type Topic =
  | 'cover'
  | 'photo'
  | 'figure'
  | 'quote'
  | 'words'
  | 'list'
  | 'chart'
  | 'table'
  | 'timeline'
  | 'place'
  | 'people'
  | 'compare'
  | 'news'
  | 'questions'
  | 'contact'
  | 'blank'

export type Recipe = {
  family: Family
  photoShare?: number
  columns?: number
  figures?: number
  grid?: '2x4' | '1x4' | '2x2' | 'stack'
  panel?: 'bottom' | 'top' | 'left' | 'right'
  graphic?: boolean
}

export type BrandProfile = {
  id: string
  name: string
  companyName: string
  website: string
  email: string
  logo: string
  logoDark: string
  builtIn?: boolean
}

export type TemplateDef = {
  id: string
  code: string
  name: string
  category: Category
  job: string
  useFor?: string
  sizes: SizeSpec[]
  defaultSize: string
  surfaces: Surface[]
  defaultSurface: Surface
  accentAllowed: boolean
  /** The accent it starts with, when it should not be left to chance. */
  tone?: Tone
  photoSlots: number
  slots: TextSlot[]
  defaultCopy: Record<string, string>
  defaultLayout: Partial<LayoutState>
  logo: 'none' | 'name' | 'svg'
  controls?: ControlId[]
  recipe?: Recipe
  /** A page written as a layout recipe. Every part of it can be moved and changed. */
  blocks?: string
  topic?: Topic
  defaultPhotoIds?: string[]
  tags?: StyleTag[]
  /** How the page moves when it is first opened. */
  motion?: Partial<Motion>
}

/** A preset for a whole page, by its id in lib/motion. */
export type MotionLook = string
/** How one part comes in, by its id in lib/motion. */
export type MotionEffect = string
export type MotionDir = 'up' | 'down' | 'left' | 'right'
export type MotionBy = 'letter' | 'word' | 'line' | 'piece' | 'part'
export type MotionOrder = 'first' | 'last' | 'middle' | 'edges' | 'random'

/** What one part does. Anything left out follows the page. */
export type PartMotion = {
  effect?: MotionEffect
  /** Seconds earlier or later than the page would bring it in. */
  shift?: number
  ease?: string
  /** What moves as one: a letter, a word, a line, a piece of a drawing or the whole part. */
  by?: MotionBy
  dir?: MotionDir
  order?: MotionOrder
  /** How long it takes, as a percentage of normal. */
  time?: number
  /** The wait between one piece and the next, as a percentage of normal. */
  gap?: number
  /** What it does after it has arrived. */
  keep?: string
  /** How it leaves before the page ends. */
  leave?: string
}

export type Motion = {
  look: MotionLook
  /** Length of the video. */
  seconds: number
  pace: 'calm' | 'steady' | 'quick'
  ending: 'hold' | 'loop'
  ease?: string
  keep?: string
  leave?: string
  /** How this page changes to the next. */
  cut?: string
  /** How the lead moves from one figure, bar or row to the next, and answers the pointer. */
  roll?: string
  /** How long each one leads, in seconds. */
  rollEvery?: number
  /** Off when the lead waits for the pointer and never moves by itself. */
  rollBy?: 'pointer'
  parts: Record<string, PartMotion>
}

export type StudioDoc = {
  /** Set when the page moves. Leave it out for a still page. */
  motion?: Motion
  /** Someone chose a still page, so the next layout stays still too. */
  still?: boolean
  /** The user's own layout this page came from. */
  mine?: string
  templateId: string
  sizeId: string
  surface: Surface
  accent: boolean
  accentChoice: AccentChoice
  photos: PhotoState[]
  layout: LayoutState
  copy: Record<string, string>
}

export type DocumentPage = StudioDoc & {
  pageId: string
}

export type StudioDocument = {
  id: string
  name: string
  pages: DocumentPage[]
  activeIndex: number
  notes?: ReviewNote[]
}

/** A review note pinned to a spot on a page. */
export type ReviewNote = {
  id: string
  pageId: string
  /** Percentages of the page. */
  x: number
  y: number
  about: string
  author: string
  text: string
  at: string
  done?: boolean
  changed: string
  replies: { id: string; author: string; text: string; at: string }[]
}

/** A page kept as a layout of its own. */
export type MyTemplate = {
  id: string
  name: string
  category: Category
  savedAt: string
  /** Used in place of this approved layout whenever it is chosen. */
  replaces?: string
  doc: StudioDoc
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

export type CopyPreset = {
  id: string
  name: string
  savedAt: string
  copy: Record<string, string>
}
