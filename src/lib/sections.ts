import { SHARED_WORDS, type Component } from '../data/components'
import { partsOf, recipeKeys } from './blocks'
import type { PhotoState, Section, SizeSpec, StudioDoc } from '../types'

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

export function addSection(doc: StudioDoc, item: Component, size: SizeSpec, photos: PhotoState[], at?: number): { doc: StudioDoc; id: string } {
  const id = freshId(doc)
  const section: Section = { id, name: item.name, recipe: item.recipe, h: heightOn(item.h, size, doc.layout.sections.length === 0), fill: item.fill }
  const next = { ...doc, copy: { ...doc.copy }, photos: [...doc.photos] }
  for (const [key, text] of Object.entries(wordsFor(item))) next.copy[`${id}.${key}`] = text
  const blocks = { ...doc.layout.blocks }
  partsOf(item.recipe).filter((part) => part.part === 'p').forEach((part, i) => {
    blocks[`${id}.${part.id}`] = { slot: next.photos.length }
    next.photos.push({ ...photos[i % photos.length] })
  })
  const sections = [...doc.layout.sections]
  sections.splice(at ?? sections.length, 0, section)
  next.layout = { ...doc.layout, sections, blocks }
  return { doc: next, id }
}

const setSections = (doc: StudioDoc, sections: Section[]): StudioDoc => ({ ...doc, layout: { ...doc.layout, sections } })
export const patchSection = (doc: StudioDoc, id: string, partial: Partial<Section>) => setSections(doc, doc.layout.sections.map((section) => (section.id === id ? { ...section, ...partial } : section)))

export function moveSection(doc: StudioDoc, id: string, by: number): StudioDoc {
  const list = [...doc.layout.sections]
  const from = list.findIndex((section) => section.id === id)
  const to = from + by
  if (from < 0 || to < 0 || to >= list.length) return doc
  const [item] = list.splice(from, 1)
  list.splice(to, 0, item)
  return setSections(doc, list)
}

const without = <T,>(record: Record<string, T>, id: string) => Object.fromEntries(Object.entries(record).filter(([key]) => !key.startsWith(`${id}.`)))
export function removeSection(doc: StudioDoc, id: string): StudioDoc {
  return { ...doc, copy: without(doc.copy, id), layout: { ...doc.layout, sections: doc.layout.sections.filter((section) => section.id !== id), blocks: without(doc.layout.blocks, id), repeats: without(doc.layout.repeats, id) } }
}

/** A copy with the same words, photos and changes, straight under the first. */
export function copySection(doc: StudioDoc, id: string): { doc: StudioDoc; id: string } {
  const at = doc.layout.sections.findIndex((section) => section.id === id)
  const fresh = freshId(doc)
  const photos = [...doc.photos]
  const same = <T,>(record: Record<string, T>, change: (value: T) => T = (value) => value) =>
    ({ ...record, ...Object.fromEntries(Object.entries(record).flatMap(([key, value]) => (key.startsWith(`${id}.`) ? [[fresh + key.slice(id.length), change(value)]] : []))) })
  const blocks = same(doc.layout.blocks, (edit) => {
    if (edit.slot == null) return { ...edit }
    photos.push({ ...photos[edit.slot] })
    return { ...edit, slot: photos.length - 1 }
  })
  const sections = [...doc.layout.sections]
  sections.splice(at + 1, 0, { ...sections[at], id: fresh })
  return { id: fresh, doc: { ...doc, photos, copy: same(doc.copy), layout: { ...doc.layout, sections, blocks, repeats: same(doc.layout.repeats) } } }
}

/** Shares the whole page out between the components, in the proportions they have now. */
export function fillPage(doc: StudioDoc): StudioDoc {
  const total = doc.layout.sections.reduce((sum, section) => sum + section.h, 0) || 1
  return setSections(doc, doc.layout.sections.map((section) => ({ ...section, h: (section.h / total) * 100 })))
}
