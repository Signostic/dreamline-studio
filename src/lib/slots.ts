import type { LayoutState, SlotId, TemplateDef } from '../types'

const HEADLINE_KEYS = new Set([
  'title',
  'heading',
  'belief',
  'project',
  'mainLine',
  'line',
  'name',
])
const SUBHEAD_KEYS = new Set(['supporting', 'finding', 'descriptor', 'signoff'])
const BODY_KEYS = new Set(['body', 'credit', 'facts'])
const HERO_KEYS = new Set(['figure'])
const CAPTION_KEYS = new Set([
  'caption',
  'captionA',
  'captionB',
  'drawingNote',
  'note',
  'legal',
  'disclaimer',
  'exampleNote',
  'draftNote',
  'optionsNote',
])
const FOOTER_KEYS = new Set(['web', 'contact', 'address', 'email'])

export const SLOT_LABELS: Record<SlotId, string> = {
  headline: 'Headline',
  subhead: 'Subhead',
  body: 'Body',
  hero: 'Hero number',
  caption: 'Caption / note',
  footer: 'Website / footer',
  logo: 'Logo lockup',
}

export const SLOT_LAYOUT_KEY: Record<SlotId, keyof LayoutState> = {
  headline: 'showHeadline',
  subhead: 'showSubtitle',
  body: 'showBody',
  hero: 'showHeroNumber',
  caption: 'showCaption',
  footer: 'showFooter',
  logo: 'showLogo',
}

export function slotForKey(key?: string): SlotId | null {
  if (!key) return null
  if (HERO_KEYS.has(key) || /^f\d+$/.test(key)) return 'hero'
  if (HEADLINE_KEYS.has(key) || /^belief\d+$/.test(key) || /^p\d+name$/.test(key) || /^c\d+name$/.test(key) || /^q\d+$/.test(key)) {
    return 'headline'
  }
  if (SUBHEAD_KEYS.has(key) || /^f\d+line$/.test(key) || /^beliefLine\d+$/.test(key)) return 'subhead'
  if (BODY_KEYS.has(key) || /^p\d+facts$/.test(key) || /^c\d+text$/.test(key) || /^a\d+$/.test(key) || /^s\d+$/.test(key)) {
    return 'body'
  }
  if (CAPTION_KEYS.has(key) || /^p\d+credit$/.test(key)) return 'caption'
  if (FOOTER_KEYS.has(key)) return 'footer'
  return null
}

export function slotsPresent(template: TemplateDef): SlotId[] {
  const found = new Set<SlotId>()
  for (const slot of template.slots) {
    const id = slotForKey(slot.key)
    if (id) found.add(id)
    if (slot.kind === 'title') found.add('headline')
    if (slot.kind === 'figure') found.add('hero')
    if (slot.kind === 'body') found.add('body')
    if (slot.kind === 'caption') found.add('caption')
  }
  if (template.recipe?.family === 'hero-stat' || template.recipe?.family === 'stat' || template.recipe?.family === 'figure-grid' || template.recipe?.family === 'lot-bars') {
    found.add('hero')
  }
  if (template.recipe?.figures) found.add('hero')
  if (template.logo !== 'none') found.add('logo')
  if (template.category === 'report') found.add('footer')
  const order: SlotId[] = ['headline', 'subhead', 'body', 'hero', 'caption', 'footer', 'logo']
  return order.filter((id) => found.has(id))
}

export function slotIsVisible(layout: LayoutState, slot: SlotId): boolean {
  const key = SLOT_LAYOUT_KEY[slot]
  return layout[key] !== false
}

export function artboardSlotClass(layout: LayoutState): string {
  return [
    layout.showHeadline === false ? 'hide-headline' : '',
    layout.showSubtitle === false ? 'hide-subhead' : '',
    layout.showBody === false ? 'hide-body' : '',
    layout.showGiantNumber === false || layout.showHeroNumber === false ? 'hide-hero' : '',
    layout.showCaption === false ? 'hide-caption' : '',
    layout.showFooter === false || layout.showLegal === false ? 'hide-footer' : '',
    layout.showLogo === false ? 'hide-logo' : '',
  ]
    .filter(Boolean)
    .join(' ')
}
