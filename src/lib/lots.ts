import type { LandLot, LotColour } from '../types'

export const WEEDON_LOTS: LandLot[] = [
  { id: 'lot-1', label: 'Lot 1', sqm: 760, colour: 'default' },
  { id: 'lot-2', label: 'Lot 2', sqm: 1735, colour: 'default' },
  { id: 'lot-3', label: 'Lot 3', sqm: 2112, colour: 'default' },
  { id: 'lot-4', label: 'Lot 4', sqm: 2206, colour: 'cobalt' },
  { id: 'lot-5', label: 'Lot 5', sqm: 2113, colour: 'default' },
  { id: 'lot-6', label: 'Lot 6', sqm: 5004, colour: 'default' },
]

export const LOT_PRESETS: { id: string; label: string; lots: LandLot[] }[] = [
  {
    id: 'three',
    label: '3 lots',
    lots: [
      { id: 'lot-1', label: 'Lot 1', sqm: 450, colour: 'default' },
      { id: 'lot-2', label: 'Lot 2', sqm: 1200, colour: 'default' },
      { id: 'lot-3', label: 'Lot 3', sqm: 2800, colour: 'default' },
    ],
  },
  { id: 'weedon', label: '6 lots (Weedon St)', lots: WEEDON_LOTS },
  {
    id: 'menser',
    label: '23-lot summary',
    lots: Array.from({ length: 23 }, (_, i) => ({
      id: `lot-${i + 1}`,
      label: `Lot ${i + 1}`,
      sqm: i < 17 ? 620 : 780,
      colour: (i === 0 ? 'cobalt' : 'default') as LotColour,
    })),
  },
]

export function cloneLots(lots: LandLot[]): LandLot[] {
  return lots.map((lot) => ({ ...lot }))
}

export function makeLots(count: number, source?: LandLot[]): LandLot[] {
  const n = Math.max(1, Math.min(30, Math.round(count)))
  return Array.from({ length: n }, (_, i) => {
    const existing = source?.[i]
    if (existing) return { ...existing, id: existing.id || `lot-${i + 1}` }
    return {
      id: `lot-${i + 1}`,
      label: `Lot ${i + 1}`,
      sqm: 800 + i * 120,
      colour: 'default',
    }
  })
}

export function totalSqm(lots: LandLot[]): number {
  return lots.reduce((sum, lot) => sum + Math.max(0, Number(lot.sqm) || 0), 0)
}

export function lotShare(lot: LandLot, lots: LandLot[]): number {
  const total = totalSqm(lots)
  if (total <= 0) return 1 / Math.max(lots.length, 1)
  return Math.max(0, Number(lot.sqm) || 0) / total
}

export function formatSqm(n: number): string {
  return `${Math.round(n).toLocaleString('en-AU')} sqm`
}

export function formatM2(n: number): string {
  return `${Math.round(n).toLocaleString('en-AU')} m²`
}

export function normaliseLots(lots?: LandLot[] | null): LandLot[] {
  if (!lots || lots.length === 0) return cloneLots(WEEDON_LOTS)
  return lots.map((lot, i) => ({
    id: lot.id || `lot-${i + 1}`,
    label: lot.label || `Lot ${i + 1}`,
    sqm: Number.isFinite(Number(lot.sqm)) ? Math.max(0, Number(lot.sqm)) : 0,
    colour: lot.colour === 'accent' ? 'coral' : lot.colour === 'mist' ? 'paper' : (lot.colour ?? 'default'),
  }))
}

export type ParcelBox = { x: number; y: number; w: number; h: number }

export type AngledParcel = {
  points: string
  cx: number
  cy: number
  w: number
  h: number
}

/** Brand lot-mark slope: the right edge drops as x increases. */
export const LOT_SKEW = (116.28 - 16) / (201.51 - 16)

export function angledParcelLayout(
  lots: LandLot[],
  width: number,
  height: number,
  gap = 8,
): AngledParcel[] {
  const boxes = parcelLayout(lots, width, height, gap)
  if (boxes.length === 0) return []

  const skewed = boxes.map((box) => {
    const tl: [number, number] = [box.x, box.y + box.x * LOT_SKEW]
    const tr: [number, number] = [box.x + box.w, box.y + (box.x + box.w) * LOT_SKEW]
    const br: [number, number] = [box.x + box.w, box.y + box.h + (box.x + box.w) * LOT_SKEW]
    const bl: [number, number] = [box.x, box.y + box.h + box.x * LOT_SKEW]
    return { box, corners: [tl, tr, br, bl] as [number, number][] }
  })

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const parcel of skewed) {
    for (const [x, y] of parcel.corners) {
      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    }
  }

  const pad = 10
  const spanX = Math.max(maxX - minX, 1)
  const spanY = Math.max(maxY - minY, 1)
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY)
  const offsetX = (width - spanX * scale) / 2
  const offsetY = (height - spanY * scale) / 2

  return skewed.map(({ box, corners }) => {
    const fitted = corners.map(([x, y]) => [
      offsetX + (x - minX) * scale,
      offsetY + (y - minY) * scale,
    ]) as [number, number][]
    const cx = fitted.reduce((sum, p) => sum + p[0], 0) / 4
    const cy = fitted.reduce((sum, p) => sum + p[1], 0) / 4
    return {
      points: fitted.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' '),
      cx,
      cy,
      w: box.w * scale,
      h: box.h * scale,
    }
  })
}

export function parcelLayout(lots: LandLot[], width: number, height: number, gap = 6): ParcelBox[] {
  const n = lots.length
  if (n === 0) return []
  const cols = n <= 2 ? n : n <= 4 ? 2 : n <= 9 ? 3 : n <= 16 ? 4 : 5
  const rows = Math.ceil(n / cols)
  const weights = lots.map((lot) => Math.max(lot.sqm, 1))
  const rowWeights: number[] = []
  for (let r = 0; r < rows; r += 1) {
    const slice = weights.slice(r * cols, r * cols + cols)
    rowWeights.push(slice.reduce((a, b) => a + b, 0) || 1)
  }
  const rowTotal = rowWeights.reduce((a, b) => a + b, 0)
  const boxes: ParcelBox[] = []
  let y = 0
  for (let r = 0; r < rows; r += 1) {
    const rowH = ((height - gap * (rows - 1)) * rowWeights[r]) / rowTotal
    const slice = lots.slice(r * cols, r * cols + cols)
    const sliceWeights = slice.map((lot) => Math.max(lot.sqm, 1))
    const sliceTotal = sliceWeights.reduce((a, b) => a + b, 0)
    let x = 0
    slice.forEach((_, i) => {
      const w = ((width - gap * (slice.length - 1)) * sliceWeights[i]) / sliceTotal
      boxes.push({ x, y, w, h: rowH })
      x += w + gap
    })
    y += rowH + gap
  }
  return boxes
}
