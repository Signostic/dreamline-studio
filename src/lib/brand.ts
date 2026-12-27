import type { AccentChoice, Surface } from '../types'
import { assetUrl } from './asset'

export const COLOUR = {
  basalt: '#14171C',
  cobalt: '#2450E0',
  steel: '#8D949D',
  mist: '#DFE3E8',
  paper: '#F4F6F8',
  white: '#FFFFFF',
  coral: '#C93312',
  lamp: '#FFB81C',
  lightBlue: '#7D9BFF',
} as const

export const WINDOW_CLIP =
  'polygon(92.64% 91.69%, 7.36% 51.56%, 7.36% 8.31%, 92.64% 60.39%)'
export const WINDOW_CLIP_MIRROR =
  'polygon(7.36% 91.69%, 92.64% 51.56%, 92.64% 8.31%, 7.36% 60.39%)'

export const MM = 96 / 25.4
export const PT = 96 / 72

export function mm(n: number): number {
  return Math.round(n * MM)
}

export function pt(n: number): number {
  return n * PT
}

export function isLight(surface: Surface): boolean {
  return surface === 'paper' || surface === 'mist' || surface === 'white' || surface === 'sky' || surface === 'lamp'
}

export function ground(surface: Surface): string {
  if (surface === 'basalt') return COLOUR.basalt
  if (surface === 'cobalt') return COLOUR.cobalt
  if (surface === 'mist') return COLOUR.mist
  if (surface === 'white') return COLOUR.white
  if (surface === 'sky') return '#E3EAFF'
  if (surface === 'deep') return '#14278A'
  if (surface === 'slate') return '#323943'
  if (surface === 'coral') return COLOUR.coral
  if (surface === 'lamp') return COLOUR.lamp
  return COLOUR.paper
}

export function ink(surface: Surface): string {
  return isLight(surface) ? COLOUR.basalt : COLOUR.white
}

export function mutedInk(surface: Surface): string {
  if (surface === 'basalt') return COLOUR.lightBlue
  if (surface === 'coral') return COLOUR.white
  if (!isLight(surface)) return COLOUR.mist
  return COLOUR.basalt
}

export function logoSrc(surface: Surface, stacked = false): string {
  if (surface === 'cobalt' || surface === 'deep' || surface === 'coral') {
    return stacked
      ? assetUrl('/system/logo/on-cobalt-stacked.svg')
      : assetUrl('/system/logo/on-cobalt-horizontal.svg')
  }
  if (surface === 'basalt' || surface === 'slate') {
    return stacked
      ? assetUrl('/system/logo/reversed-stacked.svg')
      : assetUrl('/system/logo/reversed-horizontal.svg')
  }
  return stacked ? assetUrl('/system/logo/stacked.svg') : assetUrl('/system/logo/horizontal.svg')
}

export function accentIsOn(choice: AccentChoice | undefined, legacy?: boolean): boolean {
  if (choice) return choice !== 'off'
  return Boolean(legacy)
}

export const SURFACE_LABELS: Record<Surface, string> = {
  paper: 'Paper',
  white: 'White',
  mist: 'Mist',
  sky: 'Pale cobalt',
  cobalt: 'Cobalt',
  deep: 'Deep cobalt',
  basalt: 'Basalt',
  slate: 'Slate',
  coral: 'Deep coral',
  lamp: 'Lamp',
}

export function windowClip(mirror: boolean): string {
  return mirror ? WINDOW_CLIP_MIRROR : WINDOW_CLIP
}

export const BELIEFS = [
  'People first.',
  'Let the land lead.',
  "We'd live here.",
  'Say it. Do it.',
  'Think in generations.',
] as const

export const BELIEF_LINES: Record<string, { line: string; draft: boolean }> = {
  'People first.': {
    line: 'We know who a home is for before we draw it.',
    draft: true,
  },
  'Let the land lead.': {
    line: 'We walk every site before we plan it.',
    draft: true,
  },
  "We'd live here.": {
    line: "If we wouldn't, we draw it again.",
    draft: true,
  },
  'Say it. Do it.': {
    line: 'You get a date. If it moves, you hear it from us first.',
    draft: false,
  },
  'Think in generations.': {
    line: 'We choose what lasts and what can be fixed.',
    draft: true,
  },
}

export function isBelief(text: string): boolean {
  return (BELIEFS as readonly string[]).includes(text.trim())
}

export function stripTitleStop(text: string): string {
  const trimmed = text.trim()
  if (isBelief(trimmed)) return trimmed
  if (trimmed === 'Say it. Do it.') return trimmed
  return trimmed.replace(/\.+$/, '')
}

const RETIRED = [
  'same answer on friday',
  'building a better life',
  'life takes place',
  'listen to the land',
  'from first look to last key',
]

export type BrandFlag = { level: 'warn' | 'block'; message: string }

export function checkCopy(copy: Record<string, string>, titleKeys: string[]): BrandFlag[] {
  const flags: BrandFlag[] = []
  const blob = Object.values(copy).join('\n').toLowerCase()

  for (const key of titleKeys) {
    const value = (copy[key] ?? '').trim()
    if (!value) continue
    if (value.endsWith('.') && !isBelief(value) && value !== 'Say it. Do it.') {
      flags.push({
        level: 'warn',
        message: `Title “${value}” has a trailing full stop. Titles drop the stop, except the five beliefs.`,
      })
    }
  }

  for (const line of RETIRED) {
    if (blob.includes(line)) {
      flags.push({ level: 'block', message: `Retired line in use: “${line}”.` })
    }
  }

  if (/\bbuilt\b/.test(blob) || /\bbuilding\b/.test(blob)) {
    flags.push({
      level: 'warn',
      message: 'Copy says developed, never built, about Dreamline projects.',
    })
  }

  if (blob.includes('gemview') || blob.includes('24 lots')) {
    flags.push({
      level: 'block',
      message: '58 Menser Street is never Gemview Estate or 24 lots.',
    })
  }

  if (
    blob.includes('menser') &&
    /\bdeveloped\b/.test(blob) &&
    !blob.includes('dreamline developments')
  ) {
    flags.push({
      level: 'warn',
      message:
        '58 Menser Street: approval secured by Menser Projects, led by our director, site then sold. Never developed.',
    })
  }

  // Pages can list several projects, so each claim is read in its own sentence.
  const lines = blob.split(/\n|\. /)
  if (lines.some((line) => line.includes('trudgian') && /\b(developed|completed)\b/.test(line))) {
    flags.push({
      level: 'warn',
      message:
        '1 Trudgian Street: approval secured for 42 homes, site then sold. Never developed or completed.',
    })
  }

  if (
    lines.some((line) => line.includes('weedon') && /\bhomes\b|residential development/.test(line))
  ) {
    flags.push({
      level: 'warn',
      message: 'Weedon Street is a land subdivision, never homes or a residential development.',
    })
  }

  if (blob.includes('we keep it') || blob.includes('date will not move')) {
    flags.push({
      level: 'block',
      message: 'Never promise that a date will not move. Use the approved date line.',
    })
  }

  return flags
}
