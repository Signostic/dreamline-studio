import { leadRun, patchBlocks } from './blockActions'
import { chosenLead, leadsIn } from './leads'
import { partsOf, repeatsFor, runsOf, type Run } from './blocks'
import { parseTable } from './series'
import type { Block, LayoutState, SizeSpec, StudioDoc, TemplateDef } from '../types'

/**
 * Every list on a page that can grow: rows, columns, milestones, figures, questions and lines of data.
 * Each one can add, remove and move an entry, whichever kind of layout it comes from.
 */
export type PageList = {
  id: string
  title: string
  /** What one entry is called, such as row or milestone. */
  one: string
  names: string[]
  min: number
  max: number
  /** The entry in the lead, where the list has one. Minus one is nobody. */
  lead?: number
  add: (doc: StudioDoc) => StudioDoc
  remove: (doc: StudioDoc, i: number) => StudioDoc
  move: (doc: StudioDoc, from: number, to: number) => StudioDoc
  setLead?: (doc: StudioDoc, i: number) => StudioDoc
}

const EMPTY = { src: '', name: 'No photo', focalX: 50, focalY: 50, zoom: 100, custom: false, skyGardens: false }
const PLACE: Record<string, string> = { t: '[Heading]', h: '[Heading]', q: '[Quote]', n: '[0]', s: '[Opening line]', b: '[A sentence or two.]', c: '[Caption]', w: '[Contact]', x: '[Name]' }
const withLayout = (doc: StudioDoc, partial: Partial<LayoutState>): StudioDoc => ({ ...doc, layout: { ...doc.layout, ...partial } })
const swap = <T,>(list: T[], from: number, to: number): T[] => { const next = [...list]; const [item] = next.splice(from, 1); next.splice(to, 0, item); return next }

type Counted = { title: string; one: string; key: 'figureCount' | 'rowCount' | 'beliefCount' | 'projectCount' | 'qaCount' | 'columns' | 'stages'; min: number; max: number; fields: [string, string][]; lead?: boolean; least?: number }

/** The lists of the first layouts, which number their fields. */
function countedFor(template: TemplateDef): Counted[] {
  const family = template.recipe?.family
  const figures = template.id === 'R01' || family === 'figure-grid'
  const columns = template.id === 'R04' || template.id === 'L02' || ['spec-columns', 'deal-sheet', 'risk'].includes(family ?? '')
  return [
    ...(figures ? [{ title: 'Figures', one: 'figure', key: 'figureCount', min: 1, max: 12, fields: [['f#', '[0]'], ['f#line', '[What it counts]']], lead: true } as Counted] : []),
    ...(columns ? [{ title: 'Columns', one: 'column', key: 'columns', min: 1, max: 8, fields: [[template.id === 'L02' ? 'c#lead' : 'c#name', '[Heading]'], ['c#text', '[A sentence or two.]']], lead: !['R04', 'L02'].includes(template.id) } as Counted] : []),
    ...(family === 'compare-rows' ? [{ title: 'Comparison rows', one: 'row', key: 'rowCount', min: 1, max: 12, fields: [['c#name', '[Row]'], ['c#text', '[A sentence or two.]']] } as Counted] : []),
    ...(template.id === 'R05' || family === 'progress' || family === 'process' ? [{ title: 'Milestones', one: 'milestone', key: 'stages', min: 2, max: 12, fields: [['s#', '[Milestone]']] } as Counted] : []),
    ...(template.id === 'S04' ? [{ title: 'Belief bands', one: 'band', key: 'beliefCount', min: 1, max: 8, fields: [['belief#', '[Belief]'], ['beliefLine#', '[One line]']] } as Counted] : []),
    ...(template.id === 'B05' || family === 'facts-stack' || family === 'pipeline' ? [{ title: 'Projects', one: 'project', key: 'projectCount', min: 1, max: 12, fields: [['p#name', '[Project]'], ['p#facts', '[A sentence or two.]'], ['p#credit', '']] } as Counted] : []),
    ...(family === 'qa' ? [{ title: 'Questions', one: 'question', key: 'qaCount', min: 1, max: 10, fields: [['q#', '[Question?]'], ['a#', '[Answer]']] } as Counted] : []),
  ]
}

/** The process layouts always showed five steps, so a page made then keeps its fifth until it is removed. */
export const stagesShown = (template: TemplateDef, doc: StudioDoc): number =>
  template.recipe?.family === 'process' && doc.layout.stages < 5 && doc.copy.s5?.trim() ? 5 : doc.layout.stages

function counted(item: Counted, doc: StudioDoc, template: TemplateDef): PageList {
  const { layout, copy } = doc
  const count = item.key === 'stages' ? stagesShown(template, doc) : Number(layout[item.key]) || template.recipe?.columns || 3
  const asked = item.key === 'qaCount' && !copy.q1
  const fields = asked ? ([['c#text', '[Answer]']] as [string, string][]) : item.fields
  const key = (field: string, i: number) => field.replace('#', String(i + 1))
  /** Puts the entries in a new order, across every field they hold. */
  const arrange = (d: StudioDoc, order: number[]): StudioDoc => {
    const next = { ...d.copy }
    for (const [field] of fields) order.forEach((from, i) => { next[key(field, i)] = d.copy[key(field, from)] ?? '' })
    const states = item.key === 'stages' ? order.map((from) => d.layout.stageStates[from] ?? 'to-come') : undefined
    return { ...withLayout(d, states ? { stageStates: [...states, ...d.layout.stageStates.slice(states.length)] } : {}), copy: next }
  }
  const all = Array.from({ length: count }, (_, i) => i)
  const lead = item.lead ? chosenLead(layout.accentIndex, count) : undefined
  return {
    id: item.key, title: item.title, one: item.one, min: item.min, max: item.max, lead,
    names: all.map((i) => copy[key(fields[0][0], i)] || copy[key(fields.at(-1)![0], i)] || ''),
    add: (d) => {
      const next = { ...d.copy }
      for (const [field, words] of fields) if (!next[key(field, count)]?.trim()) next[key(field, count)] = words
      const states = item.key === 'stages' && !d.layout.stageStates[count] ? { stageStates: [...d.layout.stageStates, 'to-come' as const] } : {}
      return { ...withLayout(d, { [item.key]: count + 1, ...states }), copy: next }
    },
    remove: (d, i) => {
      const next = arrange(d, [...all.filter((n) => n !== i), i])
      for (const [field] of fields) next.copy[key(field, count - 1)] = ''
      return withLayout(next, { [item.key]: count - 1, accentIndex: lead === i ? 0 : lead !== undefined && lead > i ? lead : next.layout.accentIndex })
    },
    move: (d, from, to) => withLayout(arrange(d, swap(all, from, to)), lead === undefined ? {} : { accentIndex: swap(all, from, to).indexOf(lead) + 1 }),
    setLead: item.lead ? (d, i) => withLayout(d, { accentIndex: i + 1 }) : undefined,
  }
}

const DATA_NAMES: Record<string, string> = { timeline: 'Milestones', gantt: 'Stages', steps: 'Steps', agenda: 'Agenda', people: 'People', questions: 'Questions', table: 'Rows', compare: 'Rows', slope: 'Rows', facts: 'Facts' }
const ONE: Record<string, string> = { Milestones: 'milestone', Stages: 'stage', Steps: 'step', Agenda: 'line', People: 'person', Questions: 'question', Rows: 'row', Facts: 'fact', Entries: 'entry', Pages: 'line' }

/** What a new line says, for lists where the last line's figure would mean nothing. */
const NEW_LINE: Record<string, string> = { questions: '[Question?]: [Answer]', contents: '[Heading]: [00]', timeline: '[Date]: [What happens]', people: '[Name]: [Role]', agenda: '[Time]: [What happens]', prices: '[What]: [Price]', steps: '[Step]: [A few words]', checks: '[Task]: to come', status: '[Item]: On track', list: '[Place]: [A few words]', facts: '[What it counts]: [0]' }

/** The lines of a chart, a table or a list. Each line of the text is one entry. */
export function linesOf(key: string, text: string, kind: string, lead?: { at: number; set: (doc: StudioDoc, i: number) => StudioDoc }): PageList[] {
  const lines = text.split('\n').filter((line) => line.trim())
  const grid = ['table', 'compare', 'slope'].includes(kind) || lines[0]?.includes('|')
  const head = grid && kind !== 'slope' ? 1 : 0
  const body = lines.slice(head)
  const save = (doc: StudioDoc, next: string[]): StudioDoc => ({ ...doc, copy: { ...doc.copy, [key]: [...lines.slice(0, head), ...next].join('\n') } })
  const title = DATA_NAMES[kind] ?? (kind === 'contents' ? 'Pages' : 'Entries')
  const fresh = () => {
    const last = body.at(-1) ?? ''
    if (grid) return parseTable(lines.join('\n'))[0].map((_, i) => (i ? '[ ]' : '[Row]')).join(' | ')
    if (NEW_LINE[kind]) return NEW_LINE[kind]
    // A chart needs a number to draw, so the new entry borrows the last one until it is changed.
    const value = last.match(/:\s*([\d.,\s-]+%?)$/)?.[1]
    return value ? `[Label]: ${value.trim()}` : last.includes(':') ? '[Label]: [Detail]' : '[Entry]'
  }
  const rows: PageList = {
    id: `${key}-rows`, title, one: ONE[title], min: 1, max: 16, names: body.map((line) => line.split(/\||:/)[0].trim() || line.replace(/^\s*\|\s*/, '').trim()), lead: lead?.at,
    add: (d) => save(d, [...body, fresh()]),
    remove: (d, i) => save(d, body.filter((_, n) => n !== i)),
    move: (d, from, to) => save(d, swap(body, from, to)),
    setLead: lead?.set,
  }
  if (!grid) return [rows]
  const cells = lines.map((line) => line.split('|').map((cell) => cell.trim()))
  const cols = Math.max(...cells.map((row) => row.length))
  const rebuild = (d: StudioDoc, change: (row: string[], r: number) => string[]): StudioDoc => ({ ...d, copy: { ...d.copy, [key]: cells.map((row, r) => change(Array.from({ length: cols }, (_, i) => row[i] ?? ''), r).join(' | ')).join('\n') } })
  if (kind === 'slope') return [rows]
  // The first column names the rows, so only the ones after it are listed.
  return [{ ...rows, lead: kind === 'compare' ? undefined : rows.lead, setLead: kind === 'compare' ? undefined : rows.setLead }, {
    id: `${key}-columns`, title: 'Columns', one: 'column', min: 1, max: 7, names: cells[0].slice(1), lead: kind === 'compare' ? lead?.at : undefined,
    add: (d) => rebuild(d, (row, r) => [...row, r ? '[ ]' : '[Column]']),
    remove: (d, i) => rebuild(d, (row) => row.filter((_, n) => n !== i + 1)),
    move: (d, from, to) => rebuild(d, (row) => swap(row, from + 1, to + 1)),
    setLead: kind === 'compare' ? lead?.set : undefined,
  }]
}

const NOUNS: [RegExp, string][] = [[/^p+$/, 'photo'], [/^m+$/, 'drawing'], [/n/, 'figure'], [/^d$/, 'chart']]

/** Rows and columns of a layout or component written as a recipe. */
function runList(run: Run, recipe: string, prefix: string, name: string, copy: Record<string, string>, blocks: Block[], social: boolean): PageList {
  const noun = NOUNS.find(([mark]) => mark.test(run.items))?.[1]
  const one = run.nested || /[a-z]{4,}/.test(run.items) || !noun ? (run.across ? 'column' : 'row') : noun
  const path = prefix + run.path
  const set = (doc: StudioDoc, order: number[]) => withLayout(doc, { repeats: { ...doc.layout.repeats, [path]: order } })
  const set1 = leadsIn(blocks).get(path)
  const leads = Boolean(set1?.ids.length) && set1!.ids.length === run.order.length
  return {
    lead: leads ? set1!.lead : undefined, setLead: leads ? (doc, i) => leadRun(doc, blocks, path, i) : undefined,
    id: path, title: `${name ? `${name}: ` : ''}${name ? one : one[0].toUpperCase() + one.slice(1)}s`, one, min: 1,
    // A grid on a post holds three each way before its words stop fitting.
    max: run.nested && social ? Math.max(3, run.own) : run.across ? 6 : 10,
    names: run.keys.map((keys) => keys.map((key) => copy[prefix + key]).find((text) => text?.trim())?.split('\n')[0] ?? ''),
    add: (doc) => {
      const next = set(doc, [...run.order, Math.max(run.own - 1, ...run.order) + 1])
      const [text, photos, blocks] = [{ ...doc.copy }, [...doc.photos], { ...doc.layout.blocks }]
      const before = new Set(partsOf(recipe, repeatsFor(doc.layout.repeats, prefix)).map((part) => part.id))
      for (const part of partsOf(recipe, repeatsFor(next.layout.repeats, prefix))) {
        if (before.has(part.id)) continue
        if (part.part === 'p' && blocks[prefix + part.id]?.slot == null) {
          blocks[prefix + part.id] = { ...blocks[prefix + part.id], slot: photos.length }
          photos.push({ ...EMPTY })
        }
        const key = prefix + part.key
        if (part.key && !text[key]?.trim()) text[key] = part.part === 'd' || part.part === 'r' ? (text[key.replace(/r\d+$/, '')] ?? '') : (PLACE[part.part] ?? '')
      }
      return { ...next, copy: text, photos, layout: { ...next.layout, blocks } }
    },
    remove: (doc, i) => set(doc, run.order.filter((_, n) => n !== i)),
    move: (doc, from, to) => set(doc, swap(run.order, from, to)),
  }
}

const FAMILY_TEXT: Record<string, [string, string]> = { 'bar-chart': ['data', 'bars'], 'line-chart': ['data', 'line'], share: ['data', 'share'], table: ['data', 'table'], timeline: ['items', 'timeline'], contents: ['items', 'contents'], 'case-study': ['facts', 'facts'] }

/** Every list on the page, the layout's own first, then each component's. */
export function listsFor(template: TemplateDef, doc: StudioDoc, size: SizeSpec, blocks: Block[]): PageList[] {
  const lists = countedFor(template).filter((item) => item.key !== 'beliefCount' || doc.layout.beliefMode === 'five').map((item) => counted(item, doc, template))
  const [key, kind] = FAMILY_TEXT[template.recipe?.family ?? ''] ?? []
  if (key) {
    const count = (doc.copy[key] ?? '').split('\n').filter((line) => line.trim()).length
    const lead = key === 'data' && kind !== 'table' ? { at: doc.layout.accentIndex > 0 ? Math.min(doc.layout.accentIndex, count) - 1 : -1, set: (d: StudioDoc, i: number) => withLayout(d, { accentIndex: d.layout.accentIndex === i + 1 ? 0 : i + 1 }) } : undefined
    lists.push(...linesOf(key, doc.copy[key] ?? '', kind, lead))
  }
  const recipes = [
    ...(template.blocks ? [{ recipe: template.blocks, prefix: '', name: '' }] : []),
    ...(doc.layout.sections ?? []).map((section) => ({ recipe: section.recipe, prefix: `${section.id}.`, name: section.name })),
  ]
  for (const { recipe, prefix, name } of recipes) {
    lists.push(...runsOf(recipe, repeatsFor(doc.layout.repeats, prefix), size).map((run) => runList(run, recipe, prefix, name, doc.copy, blocks, size.medium === 'social')))
    for (const part of partsOf(recipe, repeatsFor(doc.layout.repeats, prefix))) {
      if (part.part !== 'd' || !doc.copy[prefix + part.key]?.trim() || doc.layout.blocks[prefix + part.id]?.gone) continue
      const id = prefix + part.id
      const what = doc.layout.blocks[id]?.data ?? dataKind(recipe, part.id)
      const now = doc.layout.blocks[id]?.lead ?? 0
      const lead = NO_LEAD.includes(what) ? undefined : { at: now - 1, set: (d: StudioDoc, i: number) => patchBlocks(d, [id], { lead: now === i + 1 ? 0 : i + 1 }) }
      lists.push(...linesOf(prefix + part.key, doc.copy[prefix + part.key], what, lead).map((list) => ({ ...list, title: `${name ? `${name}: ` : ''}${name ? list.title.toLowerCase() : list.title}`})))
    }
  }
  return lists
}

/** Lists where every line is equal, so none can lead. */
const NO_LEAD = ['checks', 'list', 'questions', 'status', 'levels', 'lights', 'quadrant']
const dataKind = (recipe: string, id: string) => [...recipe.matchAll(/(?<![a-z:@-])d[\d.]*:([a-z]+)/g)][Number(id.match(/data-(\d+)/)?.[1] ?? 1) - 1]?.[1] ?? 'bars'
