import type { Motion, TemplateDef } from '../types'
import { normaliseMotion } from './motion'

/** Looks that suit what a page holds. Social posts can shout, printed pages stay calm enough to read. */
const SOCIAL = {
  number: ['meter', 'settle', 'stamp', 'blocks', 'words'],
  photo: ['cinema', 'panes', 'curtain', 'slices', 'mosaic', 'floors', 'blinds', 'spotlight', 'lift', 'express'],
  drawing: ['crane', 'floors', 'draw', 'settle', 'lights', 'plans', 'cards', 'pop', 'swing', 'gather'],
  words: ['cascade', 'words', 'typed', 'outline', 'wave', 'echo', 'drop', 'stamp', 'blocks', 'elastic', 'decode', 'board', 'gather'],
  data: ['settle', 'meter', 'cards', 'lift', 'page'],
}
const PAGE = {
  number: ['meter', 'settle', 'lift', 'soft'],
  photo: ['soft', 'panes', 'curtain', 'page', 'cinema', 'focus', 'floors', 'lift'],
  drawing: ['draw', 'plans', 'settle', 'crane', 'lift', 'floors'],
  words: ['words', 'lift', 'focus', 'cascade', 'soft', 'settle'],
  data: ['settle', 'lift', 'page', 'soft'],
}

const place = (id: string) => [...id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7)

function holds(template: TemplateDef): keyof typeof SOCIAL {
  const tags = template.tags ?? []
  const recipe = template.blocks ?? ''
  if (tags.includes('giant')) return 'number'
  if (tags.includes('data') || /d[\d.]*:/.test(recipe)) return 'data'
  if (/m[\d.]*:/.test(recipe)) return 'drawing'
  if (template.photoSlots > 0) return 'photo'
  return 'words'
}

/** How a layout moves until someone chooses otherwise. The same layout always moves the same way. */
export function motionFor(template: TemplateDef): Motion {
  if (template.motion) return normaliseMotion({ roll: 'colour', ...template.motion })!
  const social = template.sizes[0].medium === 'social'
  const looks = (social ? SOCIAL : PAGE)[holds(template)]
  return normaliseMotion({ look: looks[place(template.id) % looks.length], seconds: social ? 6 : 8, pace: 'steady', ending: social ? 'loop' : 'hold', roll: 'colour' })!
}
