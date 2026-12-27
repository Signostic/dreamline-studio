import { motifById } from '../components/Motif'
import { isLive } from './live'
import { LOGO_PIECES } from '../data/logoMark'
import type { Block } from '../types'
import { pairs, parseTable } from './series'

/** What "leads" means for one part: how far it can go, and what to call it. */
export type LeadRange = { max: number; label: string; toggle?: boolean }

const ONE: Record<string, string> = {
  Floors: 'floor', Homes: 'home', Buildings: 'building', Lifts: 'lift', Lots: 'lot', Stops: 'stop', Lines: 'line', Boards: 'board', Battens: 'batten', Folds: 'fold', Rings: 'ring',
}
/** Drawings whose lead is one of a fixed number of pieces, whatever their count is set to. */
const FIXED: Record<string, [number, string]> = {
  logo: [LOGO_PIECES.length, 'Which pane leads'], corner: [4, 'Which pane leads'], pair: [5, 'Which pane leads'], plan: [5, 'Which room leads'], divide: [6, 'Which lot leads'],
  drawing: [6, 'Which room leads'], parcels: [10, 'Which lot leads'], blocks: [16, 'Which block leads'],
}
const COUNTED: Record<string, string> = { windows: 'window', progress: 'window', steps: 'home', louvres: 'louvre', horizon: 'band', blades: 'blade' }
/** One piece can be picked out, or none. */
const TOGGLES = ['logos', 'logoweave', 'herringbone', 'brick', 'concrete', 'hexes', 'grid', 'city', 'digger']
const NONE = ['lights', 'terrazzo', 'rebar', 'facade', 'pattern', 'pegs', 'frame', 'window', 'shadow', 'door', 'masterplan']

/** How far the lead can go for a drawing at this count, or null where nothing leads. */
export function motifLead(id: string | undefined, count?: number): LeadRange | null {
  const spec = motifById(id)
  if (NONE.includes(spec.id) || isLive(spec.id)) return null
  if (TOGGLES.includes(spec.id)) return { max: 1, label: 'Pick one out', toggle: true }
  if (FIXED[spec.id]) return { max: FIXED[spec.id][0], label: FIXED[spec.id][1] }
  if (!spec.count) return null
  const n = Math.round(Math.min(spec.count[2], Math.max(spec.count[0], count || spec.count[1])))
  return { max: n, label: `Which ${COUNTED[spec.id] ?? ONE[spec.counts ?? ''] ?? 'one'} leads` }
}

/** How far the lead can go for a chart or table: as many rows as it holds. */
export function dataLead(id: string | undefined, text: string): LeadRange | null {
  if (id === 'lights' || id === 'quadrant') return null
  if (id === 'compare') return { max: Math.max(1, (parseTable(text)[0]?.length ?? 2) - 1), label: 'Which column leads' }
  if (id === 'table') return { max: Math.max(1, parseTable(text).length - 1), label: 'Which row leads' }
  return { max: Math.max(1, pairs(text).length), label: id === 'columns' ? 'Which column leads' : 'Which row leads' }
}

export function leadRange(block: Pick<Block, 'kind' | 'motif' | 'count' | 'data'>, text = ''): LeadRange | null {
  if (block.kind === 'motif') return motifLead(block.motif, block.count)
  return block.kind === 'data' ? dataLead(block.data, text) : null
}

/** Pulls a lead back to the last piece when pieces are taken away. */
export const capLead = (lead: number | undefined, range: LeadRange | null) => (lead && range ? Math.min(lead, range.max) : lead)

/** Marks one of several items that can take the lead, so a page can hand the lead on. */
export const leadItem = (i: number, lead: number, group?: string) => ({ 'data-lead-item': i, 'data-lead-group': group, 'data-lead-on': i === lead ? '' : undefined })
/** The colour something takes in the lead and out of it. */
export const both = (on: string, off: string) => `${on}|${off}`

/** Which figure or column leads in the older layouts. The first one does until someone chooses. */
export const chosenLead = (accentIndex: number, count: number) => (accentIndex > 0 ? Math.min(accentIndex, count) - 1 : 0)

/** In each set of rows or columns, the words that take the lead colour, and which row or column has it now. */
export function leadsIn(blocks: Block[]): Map<string, { lead: number; ids: string[] }> {
  const sets = new Map<string, { lead: number; ids: string[] }>()
  for (const g of new Set(blocks.flatMap((block) => (block.run && block.run.n > 1 ? [block.run.g] : [])))) {
    const set = blocks.filter((block) => block.run?.g === g && block.kind === 'text')
    const part = ['figure', 'title', 'heading', 'pull'].find((name) => set.some((block) => block.id.includes(`${name}-`)))
    const marks = set.filter((block) => part && block.id.includes(`${part}-`))
    // The first of these words in each row or column stands for it.
    const firsts = marks.filter((block, at) => marks.findIndex((other) => other.run!.i === block.run!.i) === at)
    sets.set(g, { lead: firsts.find((block) => block.colour === 'auto-lead')?.run!.i ?? -1, ids: firsts.map((block) => block.id) })
  }
  return sets
}
