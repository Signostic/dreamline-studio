import type { StudioDocument } from '../types'
import { slotsFor } from './copySlots'
import { templateById } from '../data/templates'

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Finds what someone means, not only the exact keystrokes: any capitals, any kind of space or quote mark, and phone numbers however they are spaced. */
export function finder(find: string, capitals = false): RegExp | null {
  const wanted = find.trim()
  if (!wanted) return null
  const digits = wanted.replace(/\D/g, '')
  if (digits.length >= 6 && /^[\d\s()+.\-–]+$/.test(wanted)) {
    return new RegExp(`${wanted.startsWith('+') ? '\\+' : '(?<!\\d)'}\\(?${[...digits].join('[\\s().\\-–]*')}(?!\\d)`, 'g')
  }
  const source = escape(wanted).replace(/\s+/g, '\\s+').replace(/['‘’]/g, "['‘’]").replace(/["“”]/g, '["“”]').replace(/[-–—]/g, '[-–—]')
  return new RegExp(source, capitals ? 'g' : 'gi')
}

/** Fields of an element that hold words people can read. */
const WORDS = new Set(['data', 'dataUnit', 'quote', 'label', 'value', 'title', 'code', 'text', 'name', 'caption'])

/** Replaces words on the pages of this document only. Saved documents, own layouts and the brand details stay as they are. */
export function replaceWords(file: StudioDocument, find: string, replace: string, options: { capitals?: boolean; page?: number } = {}): { file: StudioDocument; matches: number; pages: number } {
  const pattern = finder(find, options.capitals)
  if (!pattern) return { file, matches: 0, pages: 0 }
  let matches = 0
  let touched = 0
  const swap = (text: string, counts = true) => text.replace(pattern, () => {
    if (counts) matches += 1
    return replace
  })
  const walk = (value: unknown, key = ''): unknown => {
    if (typeof value === 'string') return WORDS.has(key) ? swap(value) : value
    if (Array.isArray(value)) return value.map((item) => walk(item, key))
    if (!value || typeof value !== 'object' || key.startsWith('photo')) return value
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, walk(item, name)]))
  }
  const pages = file.pages.map((page, i) => {
    if (options.page !== undefined && options.page !== i) return page
    const before = matches
    // Words kept from an earlier layout change too, but only words in use are counted.
    const used = new Set(slotsFor(templateById(page.templateId), page.layout).map((slot) => slot.key))
    const copy = Object.fromEntries(Object.entries(page.copy).map(([key, text]) => [key, swap(text, used.has(key))]))
    const layout = {
      ...page.layout,
      elements: page.layout.elements.map((layer) => ({ ...layer, settings: walk(layer.settings) as typeof layer.settings })),
      lots: walk(page.layout.lots) as typeof page.layout.lots,
    }
    if (matches > before) touched += 1
    return { ...page, copy, layout }
  })
  return { file: matches > 0 ? { ...file, pages } : file, matches, pages: touched }
}
