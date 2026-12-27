import { SHARED_WORDS, type Component } from '../data/components'
import { fitStyle, partsOf, recipeKeys } from './blocks'
import { contentBox, isBlank, planOf, SIDE_WIDTH, sideOf, stripsOf, type Plan } from './room'
import type { BlockBox, BlockEdit, PhotoState, Section, SectionSide, SizeSpec, StudioDoc, TemplateDef } from '../types'

/** The words a component starts with, under the names its recipe uses. */
export function wordsFor(item: Component): Record<string, string> {
  let at = 0
  return Object.fromEntries(recipeKeys(item.recipe).map((key) => [key.key, key.part in SHARED_WORDS ? SHARED_WORDS[key.part] : (item.words[at++] ?? '')]))
}

/** Wide pages are short, so a component needs more of the height there. */
const heightOn = (h: number, size: SizeSpec, first: boolean) => Math.min(100, Math.round((size.id === 'story' && first ? 9 : 0) + h * (size.medium === 'social' ? (size.width > size.height * 1.2 ? 1.9 : size.width > size.height * 0.95 ? 1.75 : size.height > size.width * 1.6 ? 1 : 1.45) : size.width > size.height * 1.2 ? 1.65 : size.width > size.height * 0.95 ? 1.25 : size.height > size.width * 1.6 ? 0.8 : 1)))

const freshId = (doc: StudioDoc) => {
  let n = 1
  while (doc.layout.sections.some((section) => section.id === `part${n}`) || Object.keys(doc.copy).some((key) => key.startsWith(`part${n}.`))) n += 1
  return `part${n}`
}

const inside = (box: BlockBox, x: number, y: number) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h
const same = (a: BlockBox, b: BlockBox) => (['x', 'y', 'w', 'h'] as const).every((key) => Math.abs(a[key] - b[key]) < 0.01)
/** Moves a box with the space it stands in, so it keeps its place there. */
const carry = (box: BlockBox, from: BlockBox, to: BlockBox): BlockBox => {
  const [kx, ky] = [to.w / Math.max(1, from.w), to.h / Math.max(1, from.h)]
  return { x: to.x + (box.x - from.x) * kx, y: to.y + (box.y - from.y) * ky, w: box.w * kx, h: box.h * ky }
}

/** On a blank page, components give way so copy and photos placed by hand still have somewhere to be. */
function leaveRoom(template: TemplateDef, doc: StudioDoc, sections: Section[], was: Plan): Section[] {
  const loose = Object.values(doc.layout.blocks).flatMap((edit) => {
    const box = { ...edit, ...edit.at?.[doc.sizeId] } as BlockBox
    if (!edit.added || edit.gone || edit.hidden || (box.w >= 98 && box.h >= 98)) return []
    const [x, y] = [box.x + box.w / 2, box.y + box.h / 2]
    return Object.values(was.boxes).some((space) => inside(space, x, y)) ? [] : [box]
  })
  if (loose.length === 0) return sections
  const tall = Math.max(...loose.map((box) => box.y + box.h)) - Math.min(...loose.map((box) => box.y))
  const need = Math.min(was.free.h, 40, Math.max(10, tall))
  const { free } = planOf(template, { ...doc.layout, sections })
  if (free.h >= need - 0.01) return sections
  return sections.map((section) => (section.at === 'left' || section.at === 'right' ? section : { ...section, h: (section.h * (100 - need)) / stripsOf(template, { ...doc.layout, sections }) }))
}

/**
 * Changes the components and takes everything else on the page along: copy, photos, shapes and
 * elements keep their place in the space they stand in, whichever way that space moves.
 */
export function setSections(template: TemplateDef, doc: StudioDoc, wanted: Section[], size: SizeSpec): StudioDoc {
  const was = planOf(template, doc.layout)
  const layout = { ...doc.layout, sections: isBlank(template) ? leaveRoom(template, doc, wanted, was) : wanted }
  const now = planOf(template, layout)
  const [ownWas, ownNow] = [contentBox(template, doc.layout), contentBox(template, layout)]
  /** The space something stands in, before and after. */
  const spaceAt = (x: number, y: number): [BlockBox, BlockBox] => {
    const id = Object.keys(was.boxes).find((key) => inside(was.boxes[key], x, y))
    return id && now.boxes[id] ? [was.boxes[id], now.boxes[id]] : [was.free, now.free]
  }
  const blocks: Record<string, BlockEdit> = {}
  for (const [id, edit] of Object.entries(doc.layout.blocks)) {
    blocks[id] = edit
    const shown = { ...edit, ...edit.at?.[doc.sizeId] }
    let space: [BlockBox, BlockBox] | undefined
    if (edit.added) {
      if (shown.x == null || (shown.w! >= 98 && shown.h! >= 98)) continue
      space = spaceAt(shown.x + shown.w! / 2, shown.y! + shown.h! / 2)
    } else {
      const section = id.includes('.') ? id.split('.')[0] : ''
      if (section ? !now.boxes[section] || !was.boxes[section] : !template.blocks) continue
      space = section ? [was.boxes[section], now.boxes[section]] : [ownWas, ownNow]
    }
    if (same(...space) || (!edit.added && !edit.at)) continue
    const next: BlockEdit = { ...edit }
    if (edit.at) next.at = Object.fromEntries(Object.entries(edit.at).map(([key, box]) => [key, carry(box, ...space)]))
    if (edit.added) Object.assign(next, carry(edit as BlockBox, ...space))
    // Words step down to an approved size that fits, and come back up when there is room again.
    if (edit.added && edit.kind === 'text' && edit.style) {
      const box = { ...next, ...next.at?.[doc.sizeId] } as BlockBox
      next.from = edit.from ?? edit.style
      next.style = fitStyle(doc.copy[edit.key ?? ''] ?? '', next.from, size, (box.w / 100) * size.width, Math.max((box.h / 100) * size.height, 1)).id
    }
    blocks[id] = next
  }
  const elements = doc.layout.elements.map((layer) => {
    const space = spaceAt(Math.min(100, Math.max(0, layer.x)), Math.min(100, Math.max(0, layer.y)))
    if (same(...space)) return layer
    const at = carry({ x: layer.x, y: layer.y, w: 1, h: 1 }, ...space)
    return { ...layer, x: at.x, y: at.y, scale: layer.scale * Math.min(at.w, at.h) }
  })
  return { ...doc, layout: { ...layout, blocks, elements } }
}

/** Where a component is put. `next` is the component it goes before, after or beside. */
export type Spot = { side?: SectionSide; next?: string; as?: 'before' | 'after' | 'beside' | 'beside-before' }

/** Slots a component into the list at a spot on the page. */
function slotIn(template: TemplateDef, doc: StudioDoc, list: Section[], section: Section, spot: Spot): Section[] {
  const out = [...list]
  const i = spot.next ? out.findIndex((item) => item.id === spot.next) : -1
  if (i >= 0) {
    const next = out[i]
    const side = sideOf(template, doc.layout, next)
    const strip = side === 'top' || side === 'foot'
    if (strip && spot.as === 'beside') out.splice(i + 1, 0, { ...section, at: side, beside: true, w: undefined })
    else if (strip && spot.as === 'beside-before') {
      out[i] = { ...next, beside: true }
      out.splice(i, 0, { ...section, at: side, beside: next.beside, h: next.beside ? section.h : next.h, w: undefined })
    } else {
      // Before or after the whole row, not in the middle of it.
      let [from, to] = [i, i + 1]
      while (strip && from > 0 && out[from].beside) from -= 1
      while (strip && out[to]?.beside && sideOf(template, doc.layout, out[to]) === side) to += 1
      out.splice(spot.as === 'before' ? from : to, 0, { ...section, at: side, beside: undefined, w: strip ? undefined : next.w })
    }
    return out
  }
  const side = spot.side ?? 'foot'
  const own = { ...section, at: side, beside: undefined, w: side === 'left' || side === 'right' ? (section.beside ? SIDE_WIDTH : (section.w ?? SIDE_WIDTH)) : undefined }
  return side === 'top' ? [own, ...out] : [...out, own]
}

/** The one after a component that has left its row must not end up beside a stranger. */
function lifted(template: TemplateDef, doc: StudioDoc, id: string): Section[] {
  const list = doc.layout.sections
  const i = list.findIndex((section) => section.id === id)
  const gone = list[i]
  const out = list.filter((section) => section.id !== id)
  if (gone && !gone.beside && out[i]?.beside && sideOf(template, doc.layout, out[i]) === sideOf(template, doc.layout, gone)) out[i] = { ...out[i], beside: undefined, h: gone.h }
  return out
}

export function addSection(template: TemplateDef, doc: StudioDoc, item: Component, size: SizeSpec, photos: PhotoState[], spot: Spot): { doc: StudioDoc; id: string } {
  const id = freshId(doc)
  const section: Section = { id, name: item.name, recipe: item.recipe, h: heightOn(item.h, size, doc.layout.sections.length === 0), fill: item.fill }
  const next = { ...doc, copy: { ...doc.copy }, photos: [...doc.photos] }
  for (const [key, text] of Object.entries(wordsFor(item))) next.copy[`${id}.${key}`] = text
  const blocks = { ...doc.layout.blocks }
  partsOf(item.recipe).filter((part) => part.part === 'p').forEach((part, i) => {
    blocks[`${id}.${part.id}`] = { slot: next.photos.length }
    next.photos.push({ ...photos[i % photos.length] })
  })
  next.layout = { ...doc.layout, blocks }
  return { doc: setSections(template, next, slotIn(template, next, next.layout.sections, section, spot), size), id }
}

export const patchSection = (template: TemplateDef, doc: StudioDoc, id: string, partial: Partial<Section>, size: SizeSpec) =>
  setSections(template, doc, doc.layout.sections.map((section) => (section.id === id ? { ...section, ...partial } : section)), size)

/** Takes a component to another spot, and everything else makes room for it. */
export function placeSection(template: TemplateDef, doc: StudioDoc, id: string, spot: Spot, size: SizeSpec): StudioDoc {
  const section = doc.layout.sections.find((item) => item.id === id)
  if (!section || spot.next === id) return doc
  return setSections(template, doc, slotIn(template, doc, lifted(template, doc, id), section, spot), size)
}

/** One place up or down among the components at the same edge of the page, and on to the next edge past the end. */
export function moveSection(template: TemplateDef, doc: StudioDoc, id: string, by: number, size: SizeSpec): StudioDoc {
  const to = stepFor(template, doc, id, by)
  return to ? placeSection(template, doc, id, to, size) : doc
}
export function stepFor(template: TemplateDef, doc: StudioDoc, id: string, by: number): Spot | undefined {
  const list = doc.layout.sections
  const section = list.find((item) => item.id === id)
  if (!section) return undefined
  const side = sideOf(template, doc.layout, section)
  const mates = list.filter((item) => sideOf(template, doc.layout, item) === side)
  const at = mates.findIndex((item) => item.id === id)
  // Past the others in its own row first.
  let to = at + by
  while (section.beside === undefined && by > 0 && mates[to]?.beside) to += 1
  if (mates[to]) return { next: mates[to].id, as: by < 0 ? 'before' : 'after' }
  if (section.beside) return undefined
  if (side === 'foot' && by < 0) return topEnd(template, doc)
  if (side === 'top' && by > 0 && planOf(template, doc.layout).free.h > 1) { const first = list.find((item) => sideOf(template, doc.layout, item) === 'foot'); return first ? { next: first.id, as: 'before' } : { side: 'foot' } }
  return undefined
}
/** Straight under the last strip at the top of the page. */
export function topEnd(template: TemplateDef, doc: StudioDoc): Spot {
  const last = doc.layout.sections.filter((item) => sideOf(template, doc.layout, item) === 'top').at(-1)
  return last ? { next: last.id, as: 'after' } : { side: 'top' }
}

const without = <T,>(record: Record<string, T>, id: string) => Object.fromEntries(Object.entries(record).filter(([key]) => !key.startsWith(`${id}.`)))
export function removeSection(template: TemplateDef, doc: StudioDoc, id: string, size: SizeSpec): StudioDoc {
  const next = setSections(template, doc, lifted(template, doc, id), size)
  return { ...next, copy: without(next.copy, id), layout: { ...next.layout, blocks: without(next.layout.blocks, id), repeats: without(next.layout.repeats, id) } }
}

/** A copy with the same words, photos and changes, straight under the first. */
export function copySection(template: TemplateDef, doc: StudioDoc, id: string, size: SizeSpec): { doc: StudioDoc; id: string } {
  const section = doc.layout.sections.find((item) => item.id === id)!
  const fresh = freshId(doc)
  const photos = [...doc.photos]
  const again = <T,>(record: Record<string, T>, change: (value: T) => T = (value) => value) =>
    ({ ...record, ...Object.fromEntries(Object.entries(record).flatMap(([key, value]) => (key.startsWith(`${id}.`) ? [[fresh + key.slice(id.length), change(value)]] : []))) })
  const blocks = again(doc.layout.blocks, (edit) => {
    const own = { ...edit, at: undefined }
    if (edit.slot == null) return own
    photos.push({ ...photos[edit.slot] })
    return { ...own, slot: photos.length - 1 }
  })
  const next = { ...doc, photos, copy: again(doc.copy), layout: { ...doc.layout, blocks, repeats: again(doc.layout.repeats) } }
  return { id: fresh, doc: setSections(template, next, slotIn(template, next, next.layout.sections, { ...section, id: fresh }, { next: id, as: 'after' }), size) }
}

/** Shares the whole page out between the strips, in the proportions they have now. */
export function fillPage(template: TemplateDef, doc: StudioDoc, size: SizeSpec): StudioDoc {
  const strip = (section: Section) => ['top', 'foot'].includes(sideOf(template, doc.layout, section))
  const total = doc.layout.sections.reduce((sum, section) => sum + (strip(section) && !section.beside ? section.h : 0), 0) || 1
  return setSections(template, doc, doc.layout.sections.map((section) => (strip(section) ? { ...section, h: (section.h / total) * 100 } : section)), size)
}
