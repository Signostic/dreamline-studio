import type { Motion, MotionEffect, MotionLook } from '../types'

export const LOOKS: { id: MotionLook; label: string; about: string }[] = [
  { id: 'settle', label: 'Settle', about: 'Lines rise into place, shapes build and photos open' },
  { id: 'words', label: 'Word by word', about: 'The words arrive one at a time, good for a strong line' },
  { id: 'typed', label: 'Typed', about: 'The words are typed out, then everything else follows' },
  { id: 'slide', label: 'Slide and lock', about: 'Colour panels and words slide in from the side' },
  { id: 'lights', label: 'Lights on', about: 'Shapes appear here and there, and the lit one comes on last' },
  { id: 'window', label: 'Through the window', about: 'The page opens through the logo window' },
  { id: 'draw', label: 'Drawn', about: 'Shapes are drawn as lines first, then filled' },
  { id: 'turns', label: 'One at a time', about: 'Each line is lit in turn, good for lists' },
  { id: 'ticker', label: 'Running line', about: 'The largest words run across the page without stopping' },
  { id: 'drift', label: 'Slow drift', about: 'Everything is in place and only photos and shapes move' },
]

export const EFFECTS: Record<MotionEffect, string> = {
  still: 'Stay still', rise: 'Rise into place', words: 'Word by word', type: 'Typed', count: 'Count up', slide: 'Slide in', wipe: 'Open on the slope',
  build: 'Build piece by piece', lights: 'Lights on', draw: 'Drawn', turns: 'One line at a time', ticker: 'Running line',
}

export const EFFECTS_FOR: Record<string, MotionEffect[]> = {
  text: ['rise', 'words', 'type', 'count', 'slide', 'turns', 'ticker', 'still'],
  photo: ['wipe', 'slide', 'still'],
  panel: ['wipe', 'slide', 'still'],
  motif: ['build', 'lights', 'draw', 'wipe', 'slide', 'still'],
  icon: ['draw', 'wipe', 'still'],
  data: ['build', 'wipe', 'slide', 'still'],
  logo: ['wipe', 'slide', 'still'],
  line: ['wipe', 'still'],
  qr: ['wipe', 'still'],
}

export const LENGTHS = [4, 6, 8, 10, 15]
export const FPS = 30
/** How long the last part of a loop takes to clear the page for the next one. */
export const CLEAR = 0.7
export const PLAIN_MOTION: Motion = { look: 'settle', seconds: 6, pace: 'steady', ending: 'loop', parts: {} }

/** Fills in anything missing and drops anything this version cannot play. */
export function normaliseMotion(value: Partial<Motion> | undefined): Motion | undefined {
  if (!value || typeof value !== 'object') return undefined
  const seconds = Number(value.seconds)
  const parts = value.parts && typeof value.parts === 'object' ? value.parts : {}
  return {
    look: LOOKS.some((item) => item.id === value.look) ? value.look! : PLAIN_MOTION.look,
    seconds: Number.isFinite(seconds) ? Math.min(30, Math.max(2, seconds)) : PLAIN_MOTION.seconds,
    pace: value.pace === 'calm' || value.pace === 'quick' ? value.pace : 'steady',
    ending: value.ending === 'hold' ? 'hold' : 'loop',
    parts: Object.fromEntries(
      Object.entries(parts)
        .filter(([, part]) => part && typeof part === 'object')
        .map(([id, part]) => [id, { ...(part.effect && part.effect in EFFECTS ? { effect: part.effect } : {}), ...(Number.isFinite(part.shift) && part.shift ? { shift: Math.min(20, Math.max(-20, part.shift)) } : {}) }]),
    ),
  }
}
