import { COLOUR } from '../lib/brand'
import type { SizeSpec } from '../types'

/** Everything here comes from the brand guide, version 5.1. Change the guide first, then this file. */

const STEPS = {
  stone: ['#F4F6F8', '#EAEDF1', '#DFE3E8', '#C6CCD4', '#A6ADB7', '#8D949D', '#14171C', '#323943', '#4A525E', '#14171C'],
  cobalt: ['#F1F4FF', '#E3EAFF', '#C9D6FF', '#A9BDFF', '#7D9BFF', '#5478EC', '#2450E0', '#14278A', '#1A3BB0', '#0C1A5C'],
  alert: ['#FFF4F0', '#FFE5DD', '#FFD0C3', '#F8B09C', '#EE8A6E', '#DE5A38', '#C93312', '#A32409', '#9A2208', '#4F1203'],
  'stone-dark': ['#20252D', '#29303A', '#323943', '#3D4550', '#5F6874', '#8D949D', '#DFE3E8', '#FFFFFF', '#C6CCD4', '#FFFFFF'],
  'cobalt-dark': ['#1A2340', '#1F2B52', '#26345F', '#34498C', '#4A65C2', '#7D9BFF', '#2450E0', '#3B63E6', '#A9BDFF', '#E3EAFF'],
  lamp: ['#2B2415', '#382D13', '#493A12', '#6A5214', '#A8842C', '#D49A1E', '#FFB81C', '#FFD06A', '#FFC94D', '#FFF0CC'],
} as const

export const STEP_JOBS = [
  'Resting ground', 'Pointed-at ground', 'Pressed ground', 'Divider', 'Divider, pointed at',
  'Edge', 'High contrast ground', 'High contrast, pointed at', 'Second text', 'Main text',
]

export type Swatch = { id: string; label: string; hex: string }
export type TintRow = { id: keyof typeof STEPS; label: string; swatches: Swatch[] }

const ROW_LABELS: [keyof typeof STEPS, string, string][] = [
  ['stone', 'Stone', 'Stone'],
  ['cobalt', 'Cobalt', 'Cobalt'],
  ['alert', 'Deep coral', 'Coral'],
  ['stone-dark', 'Stone, on dark', 'Dark stone'],
  ['cobalt-dark', 'Cobalt, on dark', 'Dark cobalt'],
  ['lamp', 'Lamp', 'Lamp'],
]

export const TINT_ROWS: TintRow[] = ROW_LABELS.map(([id, label, short]) => ({
  id,
  label,
  swatches: STEPS[id].map((hex, i) => ({ id: `${id}-${i + 1}`, label: `${short} ${i + 1}, ${STEP_JOBS[i].toLowerCase()}`, hex })),
}))

/** The nine named colours of the guide. */
export const MAIN_COLOURS: Swatch[] = [
  { id: 'basalt', label: 'Basalt', hex: COLOUR.basalt },
  { id: 'cobalt', label: 'Cobalt', hex: COLOUR.cobalt },
  { id: 'cobalt-light', label: 'Light cobalt, on Basalt only', hex: COLOUR.lightBlue },
  { id: 'coral', label: 'Deep coral, one message a page', hex: COLOUR.coral },
  { id: 'lamp', label: 'Lamp, on dark', hex: COLOUR.lamp },
  { id: 'steel', label: 'Steel, lines only', hex: COLOUR.steel },
  { id: 'mist', label: 'Mist', hex: COLOUR.mist },
  { id: 'paper', label: 'Paper', hex: COLOUR.paper },
  { id: 'white', label: 'White', hex: COLOUR.white },
]

const HEX = new Map([...TINT_ROWS.flatMap((row) => row.swatches), ...MAIN_COLOURS].map((item) => [item.id, item.hex]))

export function colourHex(id: string | undefined, fallback = ''): string {
  return (id && HEX.get(id)) || fallback
}

export function isColour(id: unknown): id is string {
  return typeof id === 'string' && HEX.has(id)
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** How clearly one colour stands out on another. The guide asks for 4.5 or more for any words. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export const READABLE = 4.5

export function inkFor(groundHex: string): string {
  return contrast(COLOUR.white, groundHex) >= READABLE ? COLOUR.white : COLOUR.basalt
}

export type TypeFamily = 'title' | 'reading' | 'label' | 'figure'
export type TypeStyle = { id: string; name: string; family: TypeFamily; px: number; pt: number; line: number; weight: number; use: string }

const style = (id: string, name: string, family: TypeFamily, px: number, line: number, ptSize: number, weight: number, use: string): TypeStyle => ({
  id, name, family, px, line: line / px, pt: ptSize, weight, use,
})

/** Every size the guide allows, largest first in each group. */
export const TYPE_STYLES: TypeStyle[] = [
  style('h-72', 'Title 72', 'title', 72, 75.6, 54, 700, 'One loud line on a page'),
  style('h-64', 'Title 64', 'title', 64, 67.2, 48, 700, 'The title of a main page'),
  style('h-56', 'Title 56', 'title', 56, 58.8, 42, 700, 'The title of an inside page'),
  style('h-48', 'Title 48', 'title', 48, 50.4, 36, 700, 'The start of a new part'),
  style('h-40', 'Title 40', 'title', 40, 43, 30, 700, 'A heading inside a part'),
  style('h-32', 'Title 32', 'title', 32, 36, 24, 700, 'A quiet line in open space'),
  style('h-25', 'Title 25', 'title', 25, 29, 19, 700, 'The name of a card or panel'),
  style('h-21', 'Title 21', 'title', 21, 26, 16, 700, 'The smallest title'),
  style('read-24', 'Reading 24', 'reading', 24, 35, 18, 400, 'The opening line of a page'),
  style('read-20', 'Reading 20', 'reading', 20, 29, 15, 400, 'Short marketing copy, a quote'),
  style('read-18', 'Reading 18', 'reading', 18, 26, 13.5, 400, 'Everyday reading. Use this first'),
  style('read-16', 'Reading 16', 'reading', 16, 23.2, 12, 400, 'Notes, hints and tight panels'),
  style('label-20', 'Label 20', 'label', 20, 28, 15, 600, 'The name of a group'),
  style('label-18', 'Label 18', 'label', 18, 24, 13.5, 600, 'Above a box or in a tab'),
  style('label-17', 'Label 17', 'label', 17, 22, 13, 400, 'Table headings and rows'),
  style('label-16', 'Label 16', 'label', 16, 20, 12, 400, 'Dates and small print'),
  ...[560, 480, 400, 320, 240, 200, 160, 120, 90].map((size) => style(`giant-${size}`, `Giant ${size}`, 'figure', size, size * 0.95, size, 700, 'A giant figure or loud line. One a page')),
  style('fig-96', 'Figure 96', 'figure', 96, 92, 72, 700, 'One true figure, alone'),
  style('fig-56', 'Figure 56', 'figure', 56, 56, 42, 700, 'A figure in a panel'),
  style('fig-32', 'Figure 32', 'figure', 32, 36, 24, 700, 'A figure beside its name'),
  style('fig-18', 'Figure 18', 'figure', 18, 24, 13.5, 700, 'Figures in a table'),
]

const STYLES = new Map(TYPE_STYLES.map((item) => [item.id, item]))

export function typeStyle(id: string | undefined): TypeStyle | undefined {
  return id ? STYLES.get(id) : undefined
}

export const TYPE_GROUPS: { id: TypeFamily; label: string }[] = [
  { id: 'title', label: 'Titles, Red Hat Display' },
  { id: 'reading', label: 'Reading, Hanken Grotesk' },
  { id: 'label', label: 'Labels, Hanken Grotesk' },
  { id: 'figure', label: 'Figures, Red Hat Display' },
]

export const isHeadingFont = (family: TypeFamily) => family === 'title' || family === 'figure'

/**
 * Turns an approved size into artboard pixels. Print uses the point size in the guide.
 * A 1080 post is seen at about a third of its width on a phone, so screen sizes are drawn larger there.
 */
export function stylePx(item: TypeStyle, size: SizeSpec): number {
  if (size.medium === 'print') return (item.pt * 96) / 72
  if (item.id.startsWith('giant')) return (item.pt * 96) / 72
  const side = Math.min(size.width, size.height)
  const words = item.family === 'reading' || item.family === 'label'
  return item.px * (side >= 1000 ? (words ? 2.5 : 2.2) : side >= 600 ? (words ? 1.8 : 1.6) : 1.7)
}

export function styleSizeLabel(item: TypeStyle, size: SizeSpec): string {
  return size.medium === 'print' ? `${item.pt} pt` : `${Math.round(stylePx(item, size))} px`
}
