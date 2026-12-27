import { typeStyle } from '../data/brandKit'
import { leadsIn } from './leads'
import { blocksOf, editBlock, newId, removeBlock } from './blocks'
import type { Block, BlockBox, BlockEdit, PhotoState, SizeSpec, StudioDoc, TemplateDef } from '../types'

/** A part taken off a page, with the words and photo it needs to land on another. */
export type Clip = { block: Block; text?: string; photo?: PhotoState }

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export function withBlocks(doc: StudioDoc, blocks: Record<string, BlockEdit>): StudioDoc {
  return { ...doc, layout: { ...doc.layout, blocks } }
}

const topOf = (doc: StudioDoc) => Math.max(1000, ...Object.values(doc.layout.blocks).map((edit) => edit.z ?? 0)) + 1

/** Puts a new part on the page, with its own words and photo space. */
export function addClip(doc: StudioDoc, clip: Clip, shift = 0): { doc: StudioDoc; id: string } {
  const id = newId(clip.block.kind)
  const { x, y, w, h } = clip.block
  const box: BlockBox = { x: clamp(x + shift, -w / 2, 100 - w / 2), y: clamp(y + shift, -h / 2, 100 - h / 2), w, h }
  const edit: BlockEdit = { ...clip.block, ...box, id, added: true, locked: false, hidden: false, z: topOf(doc), at: undefined }
  const copy = { ...doc.copy }
  const photos = [...doc.photos]
  if (clip.block.key != null || clip.text != null) {
    edit.key = id
    copy[id] = clip.text ?? ''
  }
  if (clip.block.kind === 'photo') {
    edit.slot = photos.length
    photos.push(clip.photo ?? { src: '', name: 'No photo', focalX: 50, focalY: 50, zoom: 100, custom: false, skyGardens: false })
  }
  return { doc: withBlocks({ ...doc, copy, photos }, { ...doc.layout.blocks, [id]: edit }), id }
}

export function clipOf(doc: StudioDoc, block: Block): Clip {
  return {
    block: { ...block, tone: undefined },
    text: block.key ? (doc.copy[block.key] ?? '') : undefined,
    photo: block.kind === 'photo' ? doc.photos[block.slot ?? 0] : undefined,
  }
}

export function addClips(doc: StudioDoc, clips: Clip[], shift: number): { doc: StudioDoc; ids: string[] } {
  return clips.reduce<{ doc: StudioDoc; ids: string[] }>(
    (state, clip) => {
      const next = addClip(state.doc, clip, shift)
      return { doc: next.doc, ids: [...state.ids, next.id] }
    },
    { doc, ids: [] },
  )
}

export function patchBlocks(doc: StudioDoc, ids: string[], partial: Partial<Block>): StudioDoc {
  return withBlocks(doc, ids.reduce((edits, id) => editBlock(edits, id, partial, doc.sizeId), doc.layout.blocks))
}

export function moveBlocks(doc: StudioDoc, boxes: Record<string, BlockBox>): StudioDoc {
  return withBlocks(doc, Object.entries(boxes).reduce((edits, [id, box]) => editBlock(edits, id, box, doc.sizeId), doc.layout.blocks))
}

export function removeBlocks(doc: StudioDoc, ids: string[]): StudioDoc {
  return withBlocks(doc, ids.reduce(removeBlock, doc.layout.blocks))
}

/** Back to where the layout sets it. Added parts keep their look and lose only their moves on this size. */
export function resetBlocks(doc: StudioDoc, ids: string[]): StudioDoc {
  const blocks = { ...doc.layout.blocks }
  for (const id of ids) if (!blocks[id]?.added) delete blocks[id]
  return withBlocks(doc, blocks)
}

/** Hands the lead colour to one row or column, or to nobody. */
export function leadRun(doc: StudioDoc, blocks: Block[], g: string, i: number): StudioDoc {
  const ids = leadsIn(blocks).get(g)?.ids ?? []
  return ids.reduce((next, id) => patchBlocks(next, [id], { colour: blocks.find((block) => block.id === id)?.run?.i === i ? 'auto-lead' : 'auto' }), doc)
}

export type Order = 'front' | 'forward' | 'backward' | 'back'

export function orderBlocks(template: TemplateDef, doc: StudioDoc, size: SizeSpec, ids: string[], order: Order): StudioDoc {
  const all = blocksOf(template, doc, size)
  const chosen = all.filter((block) => ids.includes(block.id))
  const rest = all.filter((block) => !ids.includes(block.id))
  // On the first layouts, a part sent to the back goes behind the page's own artwork as well.
  if (!template.blocks && (order === 'back' || order === 'front')) {
    const low = Math.min(0, ...all.map((block) => block.z ?? 0))
    const high = topOf(doc)
    return withBlocks(doc, chosen.reduce((edits, block, i) => editBlock(edits, block.id, { z: order === 'back' ? low - chosen.length + i : high + i }, doc.sizeId), doc.layout.blocks))
  }
  const at = all.findIndex((block) => ids.includes(block.id))
  const place = { front: rest.length, back: 0, forward: Math.min(rest.length, at + 1), backward: Math.max(0, at - 1) }[order]
  const next = [...rest.slice(0, place), ...chosen, ...rest.slice(place)]
  return withBlocks(doc, next.reduce((edits, block, i) => editBlock(edits, block.id, { z: i + 1 }, doc.sizeId), doc.layout.blocks))
}

export type Side = 'left' | 'centre' | 'right' | 'top' | 'middle' | 'bottom'

/** One part lines up with the page margins. Several line up with each other. */
export function alignBlocks(doc: StudioDoc, chosen: Block[], side: Side, size: SizeSpec): StudioDoc {
  if (chosen.length === 0) return doc
  const mx = 7
  const my = (7 * size.width) / size.height
  const frame = chosen.length > 1
    ? { l: Math.min(...chosen.map((b) => b.x)), r: Math.max(...chosen.map((b) => b.x + b.w)), t: Math.min(...chosen.map((b) => b.y)), b: Math.max(...chosen.map((b) => b.y + b.h)) }
    : { l: mx, r: 100 - mx, t: my, b: 100 - my }
  return moveBlocks(doc, Object.fromEntries(chosen.map((b) => {
    const box = { x: b.x, y: b.y, w: b.w, h: b.h }
    if (side === 'left') box.x = frame.l
    if (side === 'right') box.x = frame.r - b.w
    if (side === 'centre') box.x = (frame.l + frame.r - b.w) / 2
    if (side === 'top') box.y = frame.t
    if (side === 'bottom') box.y = frame.b - b.h
    if (side === 'middle') box.y = (frame.t + frame.b - b.h) / 2
    return [b.id, box]
  })))
}

/** Keeps added parts when the page moves to another layout. */
export function carryBlocks(from: StudioDoc, to: StudioDoc): StudioDoc {
  const next = { ...to, copy: { ...to.copy }, photos: [...to.photos] }
  const blocks: Record<string, BlockEdit> = { ...to.layout.blocks }
  for (const [id, edit] of Object.entries(from.layout.blocks ?? {})) {
    if (!edit.added || edit.gone) continue
    const carried = { ...edit }
    if (edit.key) next.copy[edit.key] = from.copy[edit.key] ?? ''
    if (edit.kind === 'photo') {
      carried.slot = next.photos.length
      next.photos.push(from.photos[edit.slot ?? 0])
    }
    blocks[id] = carried
  }
  // Components come along whole, with their words, photos, changes and added rows.
  const sections = from.layout.sections ?? []
  if (sections.length > 0 && to.layout.sections.length === 0) {
    const mine = (name: string) => sections.some((section) => name.startsWith(`${section.id}.`))
    for (const [key, text] of Object.entries(from.copy)) if (mine(key)) next.copy[key] = text
    for (const [id, edit] of Object.entries(from.layout.blocks ?? {})) {
      if (!mine(id)) continue
      blocks[id] = { ...edit }
      if (edit.slot != null) {
        blocks[id].slot = next.photos.length
        next.photos.push(from.photos[edit.slot])
      }
    }
    next.layout = { ...next.layout, sections: structuredClone(sections), sectionsAt: from.layout.sectionsAt, repeats: { ...next.layout.repeats, ...Object.fromEntries(Object.entries(from.layout.repeats).filter(([path]) => mine(path))) } }
  }
  return withBlocks(next, blocks)
}

/** Every photo space on the page, the layout's own first. */
export function photoSpaces(template: TemplateDef, doc: StudioDoc): number[] {
  const own = Array.from({ length: template.photoSlots }, (_, i) => i).filter((i) => !doc.layout.blocks[`photo-${i + 1}`]?.gone || !template.blocks)
  const added = Object.values(doc.layout.blocks).filter((edit) => edit.slot != null && !edit.gone && (edit.kind === 'photo' || !edit.added)).map((edit) => edit.slot!)
  return [...new Set([...own, ...added])]
}

export const isTitleStyle = (id: string | undefined) => ['title', 'figure'].includes(typeStyle(id)?.family ?? '')
