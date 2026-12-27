import { BELIEF_LINES, BELIEFS } from './brand'
import { recipeKeys, repeatsFor, type Repeats } from './blocks'
import type { LayoutState, TemplateDef, TextSlot } from '../types'

const SHARED_COPY: Record<string, string> = {
  draftNote: '',
  exampleNote: 'Example figures stay marked until a true result is supplied.',
  optionsNote: 'Draft options, for Ben to confirm.',
  stateDone: 'Done',
  stateUnderWay: 'Under way',
  stateToCome: 'To come',
  totalLabel: 'Total area',
  figureUnit: '',
  folio: 'Dreamline Developments',
  section: 'Annual report',
}

function slot(
  key: string,
  label: string,
  kind: TextSlot['kind'],
  max: number,
  multiline = false,
): TextSlot {
  return { key, label, kind, max, multiline }
}

export function sharedCopyDefaults(): Record<string, string> {
  const copy: Record<string, string> = { ...SHARED_COPY }
  BELIEFS.forEach((belief, i) => {
    copy[`belief${i + 1}`] = belief
    copy[`beliefLine${i + 1}`] = BELIEF_LINES[belief]?.line ?? ''
  })
  return copy
}

export function extraSlotsFor(template: TemplateDef, layout: LayoutState): TextSlot[] {
  const extras: TextSlot[] = []
  const family = template.recipe?.family
  const keys = new Set(template.slots.map((s) => s.key))

  const add = (item: TextSlot) => {
    if (!keys.has(item.key)) {
      extras.push(item)
      keys.add(item.key)
    }
  }

  add(slot('draftNote', 'Draft note', 'caption', 80, true))
  add(slot('exampleNote', 'Example note', 'caption', 90, true))
  add(slot('optionsNote', 'Options note', 'caption', 80, true))
  add(slot('stateDone', 'Done label', 'label', 24))
  add(slot('stateUnderWay', 'Under way label', 'label', 24))
  add(slot('stateToCome', 'To come label', 'label', 24))
  add(slot('totalLabel', 'Total area label', 'caption', 32))
  add(slot('figureUnit', 'Giant number unit', 'caption', 28))
  add(slot('folio', 'Running folio', 'caption', 40))
  add(slot('section', 'Section header', 'caption', 40))

  if (template.id === 'S04') {
    for (let i = 1; i <= layout.beliefCount; i += 1) {
      add(slot(`belief${i}`, `Belief ${i}`, 'title', 36))
      add(slot(`beliefLine${i}`, `Belief ${i} line`, 'body', 90, true))
    }
  }

  const stats = Math.max(layout.figureCount, template.recipe?.figures ?? 0, 4)
  if (
    template.id === 'R01' ||
    family === 'figure-grid' ||
    template.slots.some((s) => /^f\d+$/.test(s.key))
  ) {
    for (let i = 1; i <= stats; i += 1) {
      add(slot(`f${i}`, `Figure ${i}`, 'figure', 16))
      add(slot(`f${i}line`, `Figure ${i} line`, 'body', 64))
    }
  }

  const columns = Math.max(layout.columns, template.recipe?.columns ?? 0, 3)
  if (
    template.id === 'R04' ||
    template.id === 'L02' ||
    family === 'spec-columns' ||
    family === 'deal-sheet' ||
    family === 'risk' ||
    family === 'compare-rows' ||
    template.slots.some((s) => /^c\d+name$/.test(s.key) || /^c\d+lead$/.test(s.key))
  ) {
    for (let i = 1; i <= columns; i += 1) {
      add(slot(`c${i}name`, `Column ${i} name`, 'title', 36))
      add(slot(`c${i}lead`, `Column ${i} lead-in`, 'title', 36))
      add(slot(`c${i}text`, `Column ${i} text`, 'body', 220, true))
    }
  }

  if (family === 'compare-rows') {
    for (let i = 1; i <= layout.rowCount; i += 1) {
      add(slot(`c${i}name`, `Row ${i} name`, 'title', 36))
      add(slot(`c${i}text`, `Row ${i} text`, 'body', 220, true))
    }
  }

  const stages = Math.max(layout.stages, 7)
  if (template.id === 'R05' || family === 'progress' || family === 'process') {
    for (let i = 1; i <= stages; i += 1) {
      add(slot(`s${i}`, `Stage ${i}`, 'label', 36))
    }
  }

  if (template.id === 'B05' || family === 'facts-stack' || family === 'pipeline') {
    for (let i = 1; i <= layout.projectCount; i += 1) {
      add(slot(`p${i}name`, `Project ${i} name`, 'title', 36))
      add(slot(`p${i}facts`, `Project ${i} facts`, 'body', 240, true))
      add(slot(`p${i}credit`, `Project ${i} credit`, 'caption', 90))
    }
  }

  if (family === 'qa') {
    for (let i = 1; i <= layout.qaCount; i += 1) {
      add(slot(`q${i}`, `Question ${i}`, 'title', 80, true))
      add(slot(`a${i}`, `Answer ${i}`, 'body', 240, true))
    }
  }

  return extras
}

export function slotsFor(template: TemplateDef, layout: LayoutState): TextSlot[] {
  const own = template.blocks ? recipeSlots(template.blocks, repeatsFor(layout.repeats), '', template.slots) : template.slots
  const parts = (layout.sections ?? []).flatMap((section) => recipeSlots(section.recipe, repeatsFor(layout.repeats, `${section.id}.`), `${section.id}.`, [], section.name))
  return [...own, ...extraSlotsFor(template, layout), ...parts, ...addedSlots(layout)]
}

const PART_SLOT: Record<string, [TextSlot['kind'], number, boolean]> = {
  t: ['title', 60, true], h: ['title', 60, true], q: ['title', 160, true], n: ['figure', 12, false], s: ['body', 180, true], b: ['body', 520, true], c: ['caption', 140, true], w: ['body', 160, true], x: ['label', 48, false], d: ['body', 900, true], r: ['caption', 200, false],
}
/** The copy fields of a recipe as it stands, with any rows or columns that were added. */
function recipeSlots(recipe: string, repeats: Repeats, prefix: string, known: TextSlot[], name = ''): TextSlot[] {
  return recipeKeys(recipe, repeats).map((item) => {
    const [kind, max, multiline] = PART_SLOT[item.part]
    return { ...(known.find((one) => one.key === item.key) ?? { kind, max, multiline }), key: prefix + item.key, label: name ? `${name}: ${item.label.toLowerCase()}` : item.label }
  })
}

/** Copy boxes and data the user has added to the page. */
export function addedSlots(layout: LayoutState): TextSlot[] {
  let copy = 0
  let data = 0
  return Object.values(layout.blocks ?? {}).flatMap((edit) => {
    if (!edit.added || edit.gone || !edit.key) return []
    if (edit.kind === 'text') {
      const title = /^(h-|fig|giant)/.test(edit.style ?? '')
      return [slot(edit.key, `Added copy ${(copy += 1)}`, title ? 'title' : 'body', title ? 60 : 400, true)]
    }
    return edit.kind === 'data' ? [slot(edit.key, `Added data ${(data += 1)}`, 'body', 800, true)] : [slot(edit.key, 'QR code link', 'caption', 200)]
  })
}

export function copyDefaultsFor(template: TemplateDef, layout: LayoutState): Record<string, string> {
  const copy = { ...sharedCopyDefaults(), ...template.defaultCopy }
  for (const item of extraSlotsFor(template, layout)) {
    if (copy[item.key] == null) copy[item.key] = ''
  }
  return copy
}

export function resolveCopyKey(copy: Record<string, string>, value: string): string | null {
  if (!value) return null
  const matches = Object.entries(copy).filter(([, text]) => text === value)
  if (matches.length === 0) return null
  return matches[0][0]
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}
