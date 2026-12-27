import { countPhotos, parseRecipe, recipeKeys } from '../../lib/blocks'
import type { Category, SizeSpec, StyleTag, Surface, TemplateDef, TextSlot, Topic } from '../../types'
import { COMPANY } from '../copy'
import { A3, A4L, A4P, A5, DL, FB_COVER, FB_EVENT, LI, LI_COMPANY, LI_COVER, PT, SIGN, SPREAD, SQ, STORY, WIDE, X_HEADER } from '../sizes'
import { SIZE_SKIPS } from './skips'

/** Name, job, topic, page colour, layout recipe, words in reading order, sizes, photos. */
export type Entry = [name: string, job: string, topic: Topic, surface: string, recipe: string, words: string[], sizes?: keyof typeof SIZES, photos?: string]

const SIZES = {
  post: [PT, SQ, STORY, LI, WIDE],
  square: [SQ, PT, LI],
  story: [STORY, PT],
  link: [LI, WIDE, FB_EVENT, SQ],
  cover: [LI_COVER, LI_COMPANY, FB_COVER, X_HEADER],
  facebook: [FB_COVER, X_HEADER],
  company: [LI_COMPANY, LI_COVER],
  event: [FB_EVENT, WIDE],
  wide: [WIDE, LI],
  xheader: [X_HEADER, FB_COVER],
  a4: [A4P, A5, A4L],
  a4wide: [A4L, A4P],
  spread: [SPREAD, A4L],
  dl: [DL, A5],
  a5: [A5, A4P, DL],
  poster: [A3, A4P],
  sign: [SIGN],
  report: [A4P, A4L],
  reportwide: [A4L, A4P],
  letter: [A4P, A5, DL],
} satisfies Record<string, SizeSpec[]>

const SURFACES: Record<string, Surface> = { p: 'paper', w: 'white', m: 'mist', b: 'basalt', c: 'cobalt', k: 'sky', d: 'deep', s: 'slate', o: 'coral', y: 'lamp' }
const ALL: Surface[] = ['paper', 'white', 'mist', 'sky', 'cobalt', 'deep', 'basalt', 'slate', 'coral', 'lamp']
const PHOTOS = ['front', 'living', 'aerial', 'balcony', 'entry', 'kitchen']
const AUTO: Record<string, string> = {
  w: `${COMPANY.email}\n${COMPANY.website}`,
  x: COMPANY.name,
  r: `https://${COMPANY.website}`,
}
const KIND: Record<string, [TextSlot['kind'], number, boolean]> = {
  t: ['title', 60, true], h: ['title', 60, true], q: ['title', 160, true], n: ['figure', 12, false], s: ['body', 180, true], b: ['body', 520, true], c: ['caption', 140, true], w: ['body', 160, true], x: ['label', 48, false], d: ['body', 900, true], r: ['caption', 200, false],
}

export function library(category: Category, letter: string, from: number, entries: Entry[]): TemplateDef[] {
  return entries.map(([name, job, topic, surface, recipe, words, sizes, photos], i) => {
    parseRecipe(recipe)
    const id = `${letter}${from + i}`
    const keys = recipeKeys(recipe)
    const copy: Record<string, string> = {}
    let at = 0
    for (const item of keys) copy[item.key] = item.part in AUTO ? AUTO[item.part] : (words[at++] ?? '')
    const all = SIZES[sizes ?? ({ social: 'post', brochure: 'a4', report: 'report', landowner: 'letter' } as const)[category]]
    const fits = all.filter((size, n) => n === 0 || !SIZE_SKIPS[id]?.includes(size.id))
    const photoSlots = countPhotos(recipe)
    const hasLogo = /(^|[^a-z:.\-@])l([\d:@.]|[^a-z]|$)/.test(recipe)
    const tags: StyleTag[] = []
    if (/(^|[^a-z:.\-@])n[\d:@.\])}>]/.test(recipe)) tags.push('giant')
    if (photoSlots > 0) tags.push('photo')
    if (/d[\d.]*:/.test(recipe)) tags.push('data')
    if (topic === 'cover') tags.push('covers')
    if (sizes === 'link' || sizes === 'cover' || sizes === 'company') tags.push('linkedin')
    if (topic === 'words' || topic === 'quote') tags.push('editorial')
    return {
      id,
      code: id,
      name,
      category,
      job,
      useFor: `Use for: ${job}`,
      topic,
      sizes: fits,
      defaultSize: fits[0].id,
      surfaces: ALL,
      defaultSurface: SURFACES[surface] ?? 'paper',
      accentAllowed: false,
      photoSlots,
      slots: keys.map((item) => {
        const [kind, max, multiline] = KIND[item.part]
        return { key: item.key, label: item.label, kind, max, multiline }
      }),
      defaultCopy: copy,
      defaultLayout: { showLogo: hasLogo },
      logo: hasLogo ? 'svg' : 'none',
      controls: [],
      blocks: recipe,
      defaultPhotoIds: photos ? photos.split(',') : [...PHOTOS.slice(i % 6), ...PHOTOS.slice(0, i % 6)],
      tags,
    } as TemplateDef
  })
}
