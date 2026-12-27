import { defaultPhotos, photosFromIds } from '../data/photos'
import { sizeById, templateById } from '../data/templates'
import { applyBrandToCopy, loadActiveBrand } from './brandProfile'
import { carryBlocks } from './blockActions'
import { copyDefaultsFor, slotsFor } from './copySlots'
import { mergeLayout } from './layout'
import { toneFor } from './tone'
import { motionFor } from './motionFor'
import type { ControlId, SizeSpec, StudioDoc, TemplateDef } from '../types'

const LEGACY_CONTROLS: Record<string, ControlId[]> = {
  S01: ['mask'],
  S02: ['photoSideAll', 'split'],
  S03: ['figurePos', 'drawing'],
  S04: ['belief'],
  S05: ['photoSide', 'split', 'join'],
  S06: ['graphic', 'textPos'],
  B01: ['mask'],
  B02: ['lframe'],
  B03: ['mask', 'pair'],
  B04: ['photoSide', 'join'],
  B05: ['photoOn'],
  B06: ['graphic', 'logoPos'],
  R01: ['figures', 'photoOn'],
  R02: ['figurePos', 'panel'],
  R03: ['photoSide', 'mask'],
  R04: ['columns'],
  R05: ['stages'],
  L01: ['drawing', 'cardView'],
  L02: ['photoOn', 'photoTopSide'],
  L03: ['photoSideAll', 'split', 'join'],
}

export function controlsFor(template: TemplateDef): ControlId[] {
  return template.controls ?? LEGACY_CONTROLS[template.id] ?? []
}

export function makeDoc(templateId: string): StudioDoc {
  const template = templateById(templateId)
  const layout = mergeLayout(template.defaultLayout)
  if (!controlsFor(template).includes('join') && template.defaultLayout.join == null) layout.join = 'straight'
  layout.tone ??= toneFor(template)
  if (layout.tone === 'coral') layout.lots = layout.lots.map((lot) => (lot.colour === 'cobalt' ? { ...lot, colour: 'coral' } : lot))
  const slots = Math.max(template.photoSlots, 1)
  return {
    templateId,
    sizeId: template.defaultSize,
    surface: template.defaultSurface,
    accent: false,
    accentChoice: 'off',
    photos: template.defaultPhotoIds ? photosFromIds(template.defaultPhotoIds, slots) : defaultPhotos(slots),
    layout,
    copy: applyBrandToCopy(copyDefaultsFor(template, layout), loadActiveBrand()),
    motion: motionFor(template),
  }
}

export function displaySize(doc: StudioDoc): SizeSpec {
  const size = sizeById(templateById(doc.templateId), doc.sizeId)
  if ((doc.templateId === 'L01' || doc.templateId === 'L22') && doc.layout.cardView === 'both') {
    return { ...size, height: size.height * 2, heightMm: size.heightMm ? size.heightMm * 2 : undefined, label: `${size.label}, front and back` }
  }
  return size
}

/** Fields that mean the same thing under different names, so words can follow a change of layout. */
const SAME_ROLE = [
  ['title', 'heading', 'mainLine', 'project', 'belief'],
  ['body', 'line', 'opening'],
  ['caption', 'credit', 'note', 'finding'],
  ['contact'],
  ['web'],
]

/** Moves to another layout and takes the user's own words, photos and surface along. */
export function switchTemplate(current: StudioDoc, templateId: string, own?: StudioDoc): StudioDoc {
  const next = own ? structuredClone(own) : makeDoc(templateId)
  // Still pages stay still, unless the layout was made to move.
  if (!own && current.still && !templateById(templateId).motion) {
    next.motion = undefined
    next.still = true
  }
  const from = templateById(current.templateId)
  const to = templateById(templateId)
  const before = makeDoc(current.templateId)
  const edited = (key: string) => current.copy[key] != null && current.copy[key] !== (before.copy[key] ?? '')
  const shown = new Set(slotsFor(from, current.layout).map((slot) => slot.key))
  for (const key of Object.keys(current.copy)) if (edited(key)) next.copy[key] = current.copy[key]
  for (const role of SAME_ROLE) {
    const source = role.find((key) => shown.has(key) && edited(key))
    const target = role.find((key) => to.slots.some((slot) => slot.key === key))
    if (source && target && !(shown.has(target) && edited(target))) next.copy[target] = current.copy[source]
  }
  if (from.photoSlots > 0) {
    current.photos.forEach((photo, i) => {
      if (photo.src && photo.src !== before.photos[i]?.src && i < next.photos.length) next.photos[i] = { ...photo }
    })
  }
  if (current.surface !== before.surface && to.surfaces.includes(current.surface)) next.surface = current.surface
  if (current.sizeId !== before.sizeId && to.sizes.some((size) => size.id === current.sizeId)) next.sizeId = current.sizeId
  next.layout.elements = current.layout.elements.filter((layer) => layer.id !== 'el-seed')
  if (next.layout.elements.length > 0) {
    next.layout.partColours = { ...current.layout.partColours }
    next.layout.partStyles = { ...current.layout.partStyles }
    next.layout.partMirrors = { ...current.layout.partMirrors }
  }
  return carryBlocks(current, next)
}

/** Lists every titled page with its number, ready for a contents page. */
export function contentsFrom(pages: StudioDoc[]): string {
  return pages
    .flatMap((page, i) => {
      if (i === 0 || templateById(page.templateId).recipe?.family === 'contents') return []
      const key = ['heading', 'title', 'mainLine', 'finding'].find((name) => page.copy[name]?.trim())
      return key ? [`${page.copy[key].replace(/\s+/g, ' ').trim()}: ${String(i + 1).padStart(2, '0')}`] : []
    })
    .join('\n')
}
