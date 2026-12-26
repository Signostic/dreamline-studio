import { EVENING_PHOTOS } from '../data/photos'
import type {
  AccentSide,
  NorthPosition,
  RatioLabelMode,
  TowerSpec,
  ArchElementKind,
  ArchElementLayer,
  BarHeightMode,
  ElementPhotoRef,
  ElementSettings,
  FrameSide,
  KeyFact,
  LayoutState,
  MassingBar,
  PhotoTreatment,
  RatioSegment,
  StageLabel,
} from '../types'

export const COPY_PRESETS = [
  'Life, better placed',
  "We'd live here",
  'Land into addresses',
  'Made to outlast us',
  'You get a date. If it moves, you hear it from us first.',
  'Say it. Do it.',
  'Think in generations.',
] as const

export const PHOTO_TREATMENTS: { id: PhotoTreatment; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'duotone', label: 'Duotone' },
  { id: 'monochrome', label: 'Monochrome' },
  { id: 'grade', label: 'Colour grade' },
  { id: 'selective', label: 'Selective colour' },
]

export const ACCENT_SIDES: { id: AccentSide; label: string }[] = [
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'top', label: 'Top' },
  { id: 'bottom', label: 'Bottom' },
]

export const FRAME_SIDES: { id: FrameSide; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'right', label: 'Right' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'left', label: 'Left' },
]

export const NORTH_POSITIONS: { id: NorthPosition; label: string }[] = [
  { id: 'upper-left', label: 'Top left' },
  { id: 'top', label: 'Top' },
  { id: 'upper-right', label: 'Top right' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'lower-left', label: 'Bottom left' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'lower-right', label: 'Bottom right' },
]

export const TWIN_PRESETS: { id: string; label: string; settings: Partial<ElementSettings> }[] = [
  { id: 'stepped', label: 'Stepped pair', settings: { twinLayout: 'side', twinSizeA: 78, twinSizeB: 100, twinMirrorA: false, twinMirrorB: true } },
  { id: 'mirrored', label: 'Equal, mirrored', settings: { twinLayout: 'side', twinSizeA: 100, twinSizeB: 100, twinMirrorA: false, twinMirrorB: true } },
  { id: 'outward', label: 'Equal, mirrored outward', settings: { twinLayout: 'side', twinSizeA: 100, twinSizeB: 100, twinMirrorA: true, twinMirrorB: false } },
  { id: 'matching', label: 'Equal, same direction', settings: { twinLayout: 'side', twinSizeA: 100, twinSizeB: 100, twinMirrorA: false, twinMirrorB: false } },
  { id: 'stacked', label: 'Stacked, same direction', settings: { twinLayout: 'stacked', twinSizeA: 100, twinSizeB: 100, twinMirrorA: false, twinMirrorB: false } },
  { id: 'stacked-mirrored', label: 'Stacked, mirrored', settings: { twinLayout: 'stacked', twinSizeA: 100, twinSizeB: 100, twinMirrorA: false, twinMirrorB: true } },
  { id: 'lead', label: 'Large and small', settings: { twinLayout: 'side', twinSizeA: 100, twinSizeB: 55, twinMirrorA: false, twinMirrorB: false } },
]

export const MAX_TOWERS = 20
export const MAX_BASEMENTS = 8

export function defaultTowers(count: number, existing?: TowerSpec[]): TowerSpec[] {
  return Array.from({ length: clamp(count, 1, MAX_TOWERS) }, (_, i) => {
    const prev = existing?.[i]
    return {
      height: clamp(prev?.height ?? [100, 72, 86, 60, 92][i % 5], 10, 100),
      cantilever: prev?.cantilever === 'left' || prev?.cantilever === 'right' ? prev.cantilever : 'none',
      overhang: clamp(prev?.overhang ?? 25, 5, 60),
    }
  })
}

const DEFAULT_FACTS: KeyFact[] = [
  { value: '112', label: 'apartments' },
  { value: '6', label: 'lots' },
  { value: '42', label: 'homes' },
]

const DEFAULT_BARS: MassingBar[] = [
  { label: '01', height: 38 },
  { label: '02', height: 62 },
  { label: '03', height: 100 },
  { label: '04', height: 74 },
]

const DEFAULT_SEGMENTS: RatioSegment[] = [
  { value: 52, label: '52' },
  { value: 31, label: '31' },
  { value: 17, label: '17' },
]

export function backgroundPhotoRef(): ElementPhotoRef {
  return {
    follow: 'background',
    src: '',
    name: 'Page background',
    focalX: 50,
    focalY: 50,
    zoom: 100,
  }
}

export function libraryPhotoRef(index = 0): ElementPhotoRef {
  const photo = EVENING_PHOTOS[index % EVENING_PHOTOS.length]
  return {
    follow: 'library',
    src: photo.src,
    name: photo.name,
    focalX: 50,
    focalY: 50,
    zoom: 100,
  }
}

export function defaultStageLabels(count: number, existing?: StageLabel[]): StageLabel[] {
  const n = clamp(count, 2, 10)
  return Array.from({ length: n }, (_, i) => {
    const prev = existing?.[i]
    return {
      code: prev?.code || String(i + 1).padStart(2, '0'),
      title: prev?.title || '',
    }
  })
}

export function defaultFacts(count: number, existing?: KeyFact[]): KeyFact[] {
  const n = clamp(count, 1, 10)
  return Array.from({ length: n }, (_, i) => {
    const prev = existing?.[i]
    if (prev) return { value: prev.value, label: prev.label }
    const seed = DEFAULT_FACTS[i]
    return seed ? { ...seed } : { value: String(i + 1), label: `Fact ${i + 1}` }
  })
}

export function defaultBars(count: number, existing?: MassingBar[]): MassingBar[] {
  const n = clamp(count, 1, 12)
  return Array.from({ length: n }, (_, i) => {
    const prev = existing?.[i]
    if (prev) return { label: prev.label, height: clamp(prev.height, 4, 400) }
    const seed = DEFAULT_BARS[i]
    return seed ? { ...seed } : { label: String(i + 1).padStart(2, '0'), height: 40 + ((i * 17) % 55) }
  })
}

export function defaultSegments(count: number, existing?: RatioSegment[]): RatioSegment[] {
  const n = clamp(count, 2, 8)
  if (existing && existing.length === n) {
    return existing.map((item) => ({
      value: Math.max(1, Number(item.value) || 1),
      label: item.label,
    }))
  }
  if (n === 3 && (!existing || existing.length === 0)) return DEFAULT_SEGMENTS.map((item) => ({ ...item }))
  const even = Math.floor(100 / n)
  return Array.from({ length: n }, (_, i) => {
    const prev = existing?.[i]
    const value = prev ? Math.max(1, Number(prev.value) || even) : i === n - 1 ? 100 - even * (n - 1) : even
    return { value, label: prev?.label || String(value) }
  })
}

export function defaultSettings(kind?: ArchElementKind, layout?: LayoutState): ElementSettings {
  const floors = clamp(layout?.buildingFloors ?? 4, 2, 40)
  const bays = clamp(layout?.buildingBays ?? 2, 1, 40)
  const stages = clamp(layout?.stages ?? 4, 2, 10)
  return {
    data: kind === 'trend-line' ? 'FY22: 10\nFY23: 14\nFY24: 13\nFY25: 19\nFY26: 24' : 'Sky Gardens: 112\n1 Trudgian Street: 42\n58 Menser Street: 23\nWeedon Street: 6',
    dataUnit: kind === 'trend-line' ? 'Example figures' : 'Homes or lots',
    dataLead: 0,
    scaleLength: 20,
    floors,
    bays,
    buildingMode: layout?.buildingMode === 'cropped' ? 'full' : (layout?.buildingMode ?? 'full'),
    isoSlope: 54,
    isoShear: 0,
    photo: backgroundPhotoRef(),
    photoB: libraryPhotoRef(3),
    samePhoto: kind === 'twin-windows' ? false : true,
    photoRotate: 0,
    photoOpacity: 100,
    twinLayout: 'side',
    twinSizeA: 78,
    twinSizeB: 100,
    twinMirrorA: false,
    twinMirrorB: true,
    twinGap: 8,
    labelSize: 100,
    photoTreatment: 'original',
    treatmentColour: 'cobalt',
    borderOn: kind !== 'twin-windows',
    borderWeight: 2,
    facts: defaultFacts(3),
    stages,
    stageLabels: defaultStageLabels(stages),
    stageLabelMatchAccent: false,
    quote: kind === 'callout' ? 'Name the detail' : 'Life, better placed',
    quoteSize: kind === 'callout' ? 18 : 34,
    quoteColour: 'default',
    barSide: 'left',
    barLength: kind === 'callout' ? 60 : 100,
    barThickness: kind === 'callout' ? 2 : 6,
    barPosition: 0,
    barGap: 16,
    datumMatchAccent: false,
    datumNumberColour: 'default',
    bars: defaultBars(4),
    barHeightMode: 'percent',
    barWidth: 28,
    barNumberColour: 'default',
    barNumberMatchAccent: false,
    frameSides: { top: false, right: false, bottom: true, left: true },
    frameWidth: 100,
    frameHeight: 100,
    frameThickness: 6,
    frameSpans: {
      top: { length: 100, start: 0 },
      right: { length: 100, start: 0 },
      bottom: { length: 100, start: 0 },
      left: { length: 100, start: 0 },
    },
    gridCols: 5,
    gridRows: 5,
    northPosition: 'bottom',
    towerCount: 3,
    podiumWidth: 86,
    towerWidth: 48,
    towerLayout: 'stacked',
    towerGap: 7,
    towers: defaultTowers(3),
    basementCount: 0,
    segments: defaultSegments(3),
    ratioMatchAccent: false,
    ratioLabelMode: 'numbers',
    fyStart: 22,
    fyEnd: 26,
    fyHighlight: 24,
    axisDirection: 'horizontal',
    axisLineOn: true,
    axisLineWeight: 1,
    axisSpacing: 100,
    axisLabelColour: 'default',
    axisLabelMatch: true,
    accentSide: 'bottom',
    accentLength: 32,
    accentPosition: 0,
    factRuleSide: 'top',
    factRuleLength: 100,
    factRulePosition: 0,
    factDirection: 'stack',
    factGap: 0,
    regCols: 6,
    regRows: 6,
  }
}

export function normaliseSettings(
  kind: ArchElementKind,
  partial: Partial<ElementSettings> | undefined,
  layout?: LayoutState,
): ElementSettings {
  const base = defaultSettings(kind, layout)
  const merged = { ...base, ...(partial ?? {}) }
  merged.data = String(merged.data ?? base.data)
  merged.dataUnit = String(merged.dataUnit ?? '')
  merged.dataLead = clamp(merged.dataLead, 0, 20)
  merged.scaleLength = clamp(merged.scaleLength, 1, 1000)
  merged.floors = clamp(merged.floors, 2, 40)
  merged.bays = clamp(merged.bays, 1, 40)
  merged.buildingMode = merged.buildingMode === 'cropped' ? 'full' : merged.buildingMode || 'full'
  merged.isoSlope = clamp(merged.isoSlope, -20, 80)
  merged.isoShear = clamp(merged.isoShear, -40, 40)
  merged.photo = normalisePhoto(merged.photo, base.photo)
  merged.photoB = normalisePhoto(merged.photoB, base.photoB)
  merged.samePhoto = Boolean(merged.samePhoto)
  merged.photoRotate = clamp(merged.photoRotate, -180, 180)
  merged.photoOpacity = clamp(merged.photoOpacity, 0, 100)
  merged.twinLayout = merged.twinLayout === 'stacked' ? 'stacked' : 'side'
  merged.twinSizeA = clamp(merged.twinSizeA, 20, 100)
  merged.twinSizeB = clamp(merged.twinSizeB, 20, 100)
  merged.twinMirrorA = Boolean(merged.twinMirrorA)
  merged.twinMirrorB = Boolean(merged.twinMirrorB)
  merged.twinGap = clamp(merged.twinGap, 0, 40)
  merged.labelSize = clamp(merged.labelSize, 50, 400)
  merged.photoTreatment = isTreatment(merged.photoTreatment) ? merged.photoTreatment : 'original'
  merged.treatmentColour = merged.treatmentColour || 'cobalt'
  merged.borderOn = merged.borderOn !== false
  merged.borderWeight = clamp(merged.borderWeight, 1, 12)
  merged.facts = defaultFacts(merged.facts?.length || 3, merged.facts)
  merged.stages = clamp(merged.stages, 2, 10)
  merged.stageLabels = defaultStageLabels(merged.stages, merged.stageLabels)
  merged.stageLabelMatchAccent = Boolean(merged.stageLabelMatchAccent)
  merged.quote = merged.quote || base.quote
  merged.quoteSize = clamp(merged.quoteSize, 8, 120)
  merged.quoteColour = merged.quoteColour || 'default'
  merged.barSide = isSide(merged.barSide) ? merged.barSide : 'left'
  merged.barLength = clamp(merged.barLength, 5, 100)
  merged.barThickness = clamp(merged.barThickness, 2, 18)
  merged.barPosition = clamp(partial?.barPosition ?? legacyBarPosition(partial), 0, 100)
  merged.barGap = clamp(merged.barGap, 0, 80)
  merged.datumMatchAccent = Boolean(merged.datumMatchAccent)
  merged.datumNumberColour = merged.datumNumberColour || 'default'
  merged.bars = defaultBars(merged.bars?.length || 4, merged.bars)
  merged.barHeightMode = merged.barHeightMode === 'individual' ? 'individual' : 'percent'
  merged.barWidth = clamp(merged.barWidth, 8, 64)
  merged.barNumberColour = merged.barNumberColour || 'default'
  merged.barNumberMatchAccent = Boolean(merged.barNumberMatchAccent)
  merged.frameSides = {
    top: Boolean(merged.frameSides?.top),
    right: Boolean(merged.frameSides?.right),
    bottom: merged.frameSides?.bottom !== false,
    left: merged.frameSides?.left !== false,
  }
  merged.frameWidth = clamp(merged.frameWidth, 20, 100)
  merged.frameHeight = clamp(merged.frameHeight, 20, 100)
  merged.frameThickness = clamp(merged.frameThickness, 1, 18)
  merged.frameSpans = Object.fromEntries(
    FRAME_SIDES.map(({ id }) => {
      const span = partial?.frameSpans?.[id]
      return [id, { length: clamp(span?.length ?? 100, 5, 100), start: clamp(span?.start ?? 0, 0, 100) }]
    }),
  ) as ElementSettings['frameSpans']
  merged.gridCols = clamp(merged.gridCols, 2, 12)
  merged.gridRows = clamp(merged.gridRows, 2, 12)
  if (!NORTH_POSITIONS.some((item) => item.id === merged.northPosition)) merged.northPosition = 'bottom'
  merged.towerCount = clamp(merged.towerCount, 1, MAX_TOWERS)
  merged.towerLayout = merged.towerLayout === 'side' ? 'side' : 'stacked'
  merged.towerGap = clamp(merged.towerGap, 0, 24)
  merged.towers = defaultTowers(merged.towerCount, merged.towers)
  merged.basementCount = clamp(merged.basementCount, 0, MAX_BASEMENTS)
  merged.podiumWidth = clamp(merged.podiumWidth, 40, 100)
  merged.towerWidth = clamp(merged.towerWidth, 16, 80)
  merged.segments = defaultSegments(merged.segments?.length || 3, merged.segments)
  merged.ratioMatchAccent = Boolean(merged.ratioMatchAccent)
  merged.ratioLabelMode = partial?.ratioLabelMode ?? legacyRatioMode(partial)
  merged.fyStart = clamp(merged.fyStart, 10, 40)
  merged.fyEnd = clamp(Math.max(merged.fyEnd, merged.fyStart + 1), 11, 45)
  merged.fyHighlight = merged.fyHighlight === 0 ? 0 : clamp(merged.fyHighlight, merged.fyStart, merged.fyEnd)
  merged.axisDirection = merged.axisDirection === 'vertical' ? 'vertical' : 'horizontal'
  merged.axisLineOn = merged.axisLineOn !== false
  merged.axisLineWeight = clamp(merged.axisLineWeight, 1, 12)
  merged.axisSpacing = clamp(merged.axisSpacing, 20, 250)
  merged.axisLabelColour = merged.axisLabelColour || 'default'
  merged.axisLabelMatch = merged.axisLabelMatch !== false
  merged.accentSide = isSide(merged.accentSide) ? merged.accentSide : 'bottom'
  merged.accentLength = clamp(merged.accentLength, 5, 100)
  merged.accentPosition = clamp(merged.accentPosition, 0, 100)
  merged.factRuleSide = isSide(merged.factRuleSide) ? merged.factRuleSide : 'top'
  merged.factRuleLength = clamp(merged.factRuleLength, 5, 100)
  merged.factRulePosition = clamp(merged.factRulePosition, 0, 100)
  merged.factDirection = merged.factDirection === 'row' ? 'row' : 'stack'
  merged.factGap = clamp(merged.factGap, 0, 160)
  merged.regCols = clamp(merged.regCols, 2, 12)
  merged.regRows = clamp(merged.regRows, 2, 12)
  return merged
}

export function cloneSettings(settings: ElementSettings): ElementSettings {
  return {
    ...settings,
    photo: { ...settings.photo },
    photoB: { ...settings.photoB },
    facts: settings.facts.map((item) => ({ ...item })),
    stageLabels: settings.stageLabels.map((item) => ({ ...item })),
    bars: settings.bars.map((item) => ({ ...item })),
    segments: settings.segments.map((item) => ({ ...item })),
    frameSides: { ...settings.frameSides },
    frameSpans: {
      top: { ...settings.frameSpans.top },
      right: { ...settings.frameSpans.right },
      bottom: { ...settings.frameSpans.bottom },
      left: { ...settings.frameSpans.left },
    },
    towers: settings.towers.map((item) => ({ ...item })),
  }
}

/** Drafts saved before the bar could travel the whole edge stored a pixel offset of up to 80. */
function legacyBarPosition(partial: Partial<ElementSettings> | undefined): number {
  const legacy = partial as { barOffset?: number; barSide?: AccentSide } | undefined
  if (legacy?.barOffset == null) return 0
  if (legacy.barSide === 'bottom') return 100
  return legacy.barSide === 'top' ? (legacy.barOffset / 80) * 100 : 50
}

function legacyRatioMode(partial: Partial<ElementSettings> | undefined): RatioLabelMode {
  return (partial as { ratioKeepNumbers?: boolean } | undefined)?.ratioKeepNumbers === false ? 'labels' : 'numbers'
}

/** Where a bar of a given length starts on an edge, both as percentages of that edge. */
export function edgeStart(length: number, position: number): number {
  return ((100 - length) * position) / 100
}

export function settingsOf(layer: ArchElementLayer | undefined, layout?: LayoutState): ElementSettings {
  if (!layer) return defaultSettings(undefined, layout)
  return normaliseSettings(layer.kind, layer.settings, layout)
}

export function fyList(start: number, end: number): number[] {
  const from = clamp(start, 10, 40)
  const to = clamp(Math.max(end, from + 1), 11, 45)
  return Array.from({ length: to - from + 1 }, (_, i) => from + i)
}

export function fyLabel(year: number): string {
  return `FY${String(year).padStart(2, '0')}`
}

export function coverScale(rotate: number): number {
  const rad = (Math.abs(rotate) * Math.PI) / 180
  return Math.abs(Math.cos(rad)) + Math.abs(Math.sin(rad))
}

function normalisePhoto(photo: ElementPhotoRef | undefined, fallback: ElementPhotoRef): ElementPhotoRef {
  if (!photo) return { ...fallback }
  return {
    follow: photo.follow === 'library' || photo.follow === 'backdrop' ? photo.follow : 'background',
    src: photo.src || fallback.src,
    name: photo.name || fallback.name,
    focalX: clamp(photo.focalX ?? 50, 0, 100),
    focalY: clamp(photo.focalY ?? 50, 0, 100),
    zoom: clamp(photo.zoom ?? 100, 100, 220),
  }
}

function isTreatment(value: string): value is PhotoTreatment {
  return value === 'original' || value === 'duotone' || value === 'monochrome' || value === 'grade' || value === 'selective'
}

function isSide(value: string): value is AccentSide {
  return value === 'left' || value === 'right' || value === 'top' || value === 'bottom'
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, Math.round(n)))
}

export type { BarHeightMode }
