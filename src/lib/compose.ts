import { COMPANY, PROJECTS } from '../data/copy'
import { cloneLots, makeLots, WEEDON_LOTS } from './lots'
import type { LandLot, LayoutState, PhotoState, Surface } from '../types'

export type ComposeFormat = 'report' | 'brochure' | 'social' | 'single'

export type ComposeBeat = {
  kind:
    | 'cover'
    | 'hero'
    | 'lots'
    | 'quote'
    | 'stages'
    | 'compare'
    | 'narrative'
    | 'close'
  title: string
  body: string
  figure?: string
  unit?: string
  lots?: LandLot[]
  quote?: string
  stages?: string[]
  reason: string
}

export type ComposePage = {
  templateId: string
  surface: Surface
  copy: Record<string, string>
  lots?: LandLot[]
  photos?: PhotoState[]
  layout?: Partial<LayoutState>
  /** Leave out the template's sample wording, so only the supplied text appears. */
  clean?: boolean
  reason: string
  title: string
}

const WORD_CEILING = 140

export const SAMPLE_PASTES: { id: string; label: string; format: ComposeFormat; text: string }[] = [
  {
    id: 'fy26',
    label: 'Sample: FY26 Dreamline Annual Update (6 pages)',
    format: 'report',
    text: `Dreamline Developments
FY26 annual update

Life, better placed

Dreamline Developments is a Brisbane residential developer. We find land, secure approval and turn it into addresses.

112
apartments
Sky Gardens, 1 to 5 Cremin Street, Upper Mount Gravatt, developed by Dreamline Developments. 112 apartments in two towers.

13,930
sqm
Weedon Street, Mansfield. A land subdivision, 1 block into 6 lots, developed by Dreamline Developments.

Lot 1: 760 m²
Lot 2: 1,735 m²
Lot 3: 2,112 m²
Lot 4: 2,206 m²
Lot 5: 2,113 m²
Lot 6: 5,004 m²

23 lots
58 Menser Street, Calamvale. Approval secured for 23 lots by Menser Projects, led by our director, site then sold.

42 homes
1 Trudgian Street, Sunnybank. Approval secured by Dreamline Developments for 42 homes, site then sold. 8,910 sqm.

"We walk every site before we plan it."

Delivery
1. Site and suburb
2. Approval
3. Delivery
4. Addresses

Start a conversation
Ben Ferris, Director · hello@dreamlinedevelopments.com.au · dreamlinedevelopments.com.au`,
  },
  {
    id: 'mansfield',
    label: 'Sample: Mansfield Subdivision Brief',
    format: 'brochure',
    text: `62 Weedon Street, Mansfield

A land subdivision, 1 block into 6 lots, developed by Dreamline Developments.

13,930 sqm in all.

Lot 1: 760 m²
Lot 2: 1,735 m²
Lot 3: 2,112 m²
Lot 4: 2,206 m²
Lot 5: 2,113 m²
Lot 6: 5,004 m²

Drawing, not a survey plan.

We start with the site and the people who will live nearby. Weedon Street is land into addresses, never a residential development.

Start a conversation
dreamlinedevelopments.com.au`,
  },
  {
    id: 'sky',
    label: 'Sample: Sky Gardens social carousel',
    format: 'social',
    text: `Who left the lights on?

Sky Gardens, Upper Mount Gravatt.

112 apartments in two towers, developed by Dreamline Developments.

We’d live here.

1 to 5 Cremin Street, Upper Mount Gravatt.`,
  },
]

function words(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function parseLots(block: string): LandLot[] | null {
  const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
  const lots: LandLot[] = []
  for (const line of lines) {
    const m = line.match(/lot\s*([0-9]+[a-z]?)\s*[:\-–]\s*([0-9][0-9,]*)\s*(m²|m2|sqm)?/i)
    if (!m) continue
    lots.push({
      id: `lot-${m[1]}`,
      label: `Lot ${m[1]}`,
      sqm: Number(m[2].replace(/,/g, '')),
      colour: 'default',
    })
  }
  return lots.length >= 2 ? lots : null
}

function extractFigure(text: string): { figure: string; unit: string } | null {
  const giant = text.match(/^\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*$/m)
  const unitLine = text.match(/^\s*(apartments|sqm|m²|lots|homes|%|\$m)\s*$/im)
  if (giant) {
    return { figure: giant[1].replace(/,/g, ''), unit: unitLine?.[1] ?? '' }
  }
  const inline = text.match(/\b([0-9][0-9,]{1,8})\s*(apartments|sqm|m²|lots|homes|%)\b/i)
  if (inline) return { figure: inline[1].replace(/,/g, ''), unit: inline[2] }
  const money = text.match(/\$\s*([0-9][0-9,.]*)\s*(m|million)?/i)
  if (money) return { figure: money[1], unit: money[2] ? '$M' : '$' }
  return null
}

function splitBlocks(raw: string): string[] {
  const normalised = raw.replace(/\r\n/g, '\n').trim()
  const byHeading = normalised.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)
  const blocks: string[] = []
  for (const block of byHeading) {
    if (words(block) <= WORD_CEILING) {
      blocks.push(block)
      continue
    }
    const sentences = block.split(/(?<=[.!?])\s+/)
    let current = ''
    for (const sentence of sentences) {
      const next = current ? `${current} ${sentence}` : sentence
      if (words(next) > WORD_CEILING && current) {
        blocks.push(current)
        current = sentence
      } else {
        current = next
      }
    }
    if (current) blocks.push(current)
  }
  return blocks
}

function classify(block: string, index: number, total: number): ComposeBeat {
  const lots = parseLots(block)
  const figure = extractFigure(block)
  const lines = block.split('\n').map((l) => l.trim()).filter(Boolean)
  const title = lines[0] ?? 'Dreamline Developments'
  const body = lines.slice(1).join('\n') || block
  const quote = block.match(/[“"]([^”"]+)[”"]/)
  const numbered = lines.filter((l) => /^\d+[).\s]/.test(l))
  const qa = /^(q[:.]|what |how |why )/i.test(title) || lines.some((l) => l.endsWith('?'))

  if (index === 0) {
    return {
      kind: 'cover',
      title: title.replace(/\.$/, ''),
      body: body || COMPANY.descriptor,
      reason: 'Opening title becomes a plain-type cover, with the company name and no logo.',
    }
  }
  if (index === total - 1 || /start a conversation|contact|hello@/i.test(block)) {
    return {
      kind: 'close',
      title: 'Start a conversation',
      body: block,
      reason: 'Closing beat carries contact details and the logo once, on the last page.',
    }
  }
  if (lots) {
    return {
      kind: 'lots',
      title: title.startsWith('Lot') ? 'Lot areas' : title,
      body,
      lots,
      figure: String(lots.reduce((s, l) => s + l.sqm, 0)),
      unit: 'm²',
      reason: 'Lot lines with m² become a proportional annual-report lot page.',
    }
  }
  if (quote) {
    return {
      kind: 'quote',
      title: quote[1],
      body,
      quote: quote[1],
      reason: 'A quoted line becomes a monograph pull-quote with breathing room.',
    }
  }
  if (numbered.length >= 3) {
    return {
      kind: 'stages',
      title,
      body,
      stages: numbered.map((l) => l.replace(/^\d+[).\s]+/, '')),
      reason: 'Numbered steps become a delivery sequence so the reader can scan progress.',
    }
  }
  if (qa || /versus|compared|option/i.test(block)) {
    return {
      kind: 'compare',
      title,
      body,
      reason: 'Questions or comparisons become an editorial Q&A or side-by-side spread.',
    }
  }
  if (figure && (lines.length <= 6 || words(block) < 40)) {
    return {
      kind: 'hero',
      title: body || title,
      body,
      figure: figure.figure,
      unit: figure.unit,
      reason: 'A prominent number becomes a giant-figure page, read in a second.',
    }
  }
  return {
    kind: 'narrative',
    title: title.replace(/\.$/, ''),
    body: block,
    reason: 'Narrative prose is set as a split editorial page so the text stays readable.',
  }
}

const REPORT_MAP: Record<ComposeBeat['kind'], string[]> = {
  cover: ['B07', 'R14', 'B01'],
  hero: ['R02', 'R08', 'R01'],
  lots: ['R13', 'R07'],
  quote: ['R10', 'R04'],
  stages: ['R05', 'R12'],
  compare: ['R11', 'R04'],
  narrative: ['R03', 'R09', 'R10'],
  close: ['R25', 'B06'],
}

const BROCHURE_MAP: Record<ComposeBeat['kind'], string[]> = {
  cover: ['B07', 'B01', 'R14'],
  hero: ['B02', 'B05'],
  lots: ['B05', 'R13'],
  quote: ['B04', 'B02'],
  stages: ['R05', 'B06'],
  compare: ['B05', 'R11'],
  narrative: ['B04', 'B02', 'R03'],
  close: ['B06', 'R25'],
}

const SOCIAL_MAP: Record<ComposeBeat['kind'], string[]> = {
  cover: ['S01', 'S06'],
  hero: ['S03', 'S08', 'S10'],
  lots: ['S03', 'R13'],
  quote: ['S04', 'S08'],
  stages: ['R05', 'S06'],
  compare: ['S05', 'S02'],
  narrative: ['S02', 'S05', 'S06'],
  close: ['S06', 'B06'],
}

const SURFACES: Surface[] = ['basalt', 'paper', 'cobalt', 'paper', 'basalt', 'paper']

function pickTemplate(
  kind: ComposeBeat['kind'],
  format: ComposeFormat,
  previous: string | null,
  index: number,
): string {
  const table = format === 'social' ? SOCIAL_MAP : format === 'brochure' ? BROCHURE_MAP : REPORT_MAP
  const options = table[kind]
  const choice = options.find((id) => id !== previous) ?? options[index % options.length]
  return choice
}

function copyFor(beat: ComposeBeat, templateId: string): Record<string, string> {
  const copy: Record<string, string> = {
    title: beat.title,
    heading: beat.title,
    finding: beat.title,
    body: beat.body,
    figure: beat.figure ?? '',
    figureUnit: beat.unit ?? '',
    caption: beat.body.split('\n')[0] ?? '',
    credit: beat.body,
    pull: beat.quote ?? beat.title,
    mainLine: beat.kind === 'cover' ? beat.title || 'Life, better placed' : beat.title,
    name: COMPANY.name,
    descriptor: COMPANY.descriptor,
    contact: COMPANY.contact,
    web: COMPANY.website,
    legal: COMPANY.legal,
    line: beat.title,
    supporting: beat.body,
    folio: COMPANY.name,
    section: beat.kind === 'lots' ? 'Land' : beat.kind === 'hero' ? 'Key figures' : 'Annual report',
  }
  if (beat.lots) {
    copy.heading = beat.title
    copy.figure = beat.figure ?? ''
    copy.drawingNote = 'Drawing, not a survey plan.'
  }
  if (beat.stages) {
    beat.stages.forEach((stage, i) => {
      copy[`s${i + 1}`] = stage
    })
  }
  if (templateId === 'R01' && beat.figure) {
    copy.f1 = beat.figure
    copy.f1line = beat.unit || beat.title
  }
  if (beat.kind === 'cover') {
    const lines = [beat.title, ...beat.body.split('\n')].map((l) => l.trim()).filter(Boolean)
    const headline = lines.find((l) => !/^dreamline developments$/i.test(l)) || 'Life, better placed'
    copy.mainLine = headline
    copy.heading = headline
    copy.title = headline
    copy.descriptor = COMPANY.descriptor
    copy.body = beat.body
  }
  if (beat.kind === 'close') {
    copy.heading = 'Start a conversation'
    copy.mainLine = 'Made to outlast us'
  }
  return copy
}

export function composeDocument(raw: string, format: ComposeFormat): ComposePage[] {
  const blocks = splitBlocks(raw)
  if (blocks.length === 0) return []
  const beats = blocks.map((block, i) => classify(block, i, blocks.length))
  if (beats[beats.length - 1]?.kind !== 'close') {
    beats.push({
      kind: 'close',
      title: 'Start a conversation',
      body: COMPANY.contact,
      reason: 'A closing page is added so the logo appears once, at the end.',
    })
  }

  const pages: ComposePage[] = []
  let previous: string | null = null
  beats.forEach((beat, i) => {
    const templateId =
      format === 'single' && i === 0
        ? beat.kind === 'lots'
          ? 'R13'
          : beat.kind === 'hero'
            ? 'R02'
            : 'S03'
        : pickTemplate(beat.kind, format === 'single' ? 'report' : format, previous, i)
    const surface = i === 0 ? 'basalt' : i === beats.length - 1 ? 'cobalt' : SURFACES[i % SURFACES.length]
    pages.push({
      templateId,
      surface:
        templateId === 'B07' || templateId === 'B01'
          ? 'basalt'
          : templateId === 'R13' || templateId === 'R03' || templateId === 'R11'
            ? 'paper'
            : surface,
      copy: copyFor(beat, templateId),
      lots: beat.lots ? cloneLots(beat.lots) : beat.kind === 'lots' ? cloneLots(WEEDON_LOTS) : undefined,
      reason: beat.reason,
      title: beat.title,
    })
    previous = templateId
  })

  for (let i = 1; i < pages.length; i += 1) {
    if (pages[i].templateId === pages[i - 1].templateId) {
      pages[i].templateId = pickTemplate(
        beats[Math.min(i, beats.length - 1)].kind,
        format === 'single' ? 'report' : format,
        pages[i - 1].templateId,
        i + 1,
      )
    }
    if (pages[i].surface === pages[i - 1].surface && pages[i].surface !== 'paper') {
      pages[i].surface = 'paper'
    }
  }

  if (format === 'single') return pages.slice(0, 1)
  return pages
}

export function composeCover(title: string, descriptor: string): ComposePage {
  return {
    templateId: 'B07',
    surface: 'basalt',
    // The logo rule for documents hides the cover's own name line, so the name goes in the descriptor.
    copy: { mainLine: title, name: COMPANY.name, descriptor: [descriptor, COMPANY.name].filter(Boolean).join(' · ') },
    clean: true,
    reason: 'The document title becomes a plain-type cover, with the company name and no logo.',
    title,
  }
}

export function composeClose(): ComposePage {
  return {
    templateId: 'R25',
    surface: 'cobalt',
    copy: {},
    reason: 'A closing page is added so the logo appears once, at the end.',
    title: 'Start a conversation',
  }
}

export function defaultLotsFromText(text: string): LandLot[] {
  return parseLots(text) ?? makeLots(6, WEEDON_LOTS)
}

export function projectHint(): string {
  return PROJECTS.map((p) => p.line).join('\n')
}
