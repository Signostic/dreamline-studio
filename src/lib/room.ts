import type { BlockBox, LayoutState, Room, SizeSpec, TemplateDef } from '../types'

/** A page with nothing of its own, so components start at the top and can fill it. */
export const isBlank = (template: TemplateDef) => template.blocks === '[_]'

export const NO_ROOM: Room = { top: 0, right: 0, bottom: 0, left: 0 }

/** The height the components take together. A page with its own content always keeps a third for it. */
export function stackHeight(template: TemplateDef, layout: LayoutState): number {
  const total = (layout.sections ?? []).reduce((sum, section) => sum + section.h, 0)
  return Math.min(total, isBlank(template) ? 100 : 66)
}

/** Where the layout's own content sits, as a percentage of the page. */
export function contentBox(template: TemplateDef, layout: LayoutState): BlockBox {
  const { top, right, bottom, left } = layout.area ?? NO_ROOM
  const stack = isBlank(template) ? 0 : stackHeight(template, layout)
  const at = layout.sectionsAt === 'top'
  const room = { top: at ? Math.max(top, stack) : top, bottom: at ? bottom : Math.max(bottom, stack) }
  return { x: left, y: room.top, w: Math.max(20, 100 - left - right), h: Math.max(20, 100 - room.top - room.bottom) }
}

/** Where each component sits, one under another. */
export function sectionBoxes(template: TemplateDef, layout: LayoutState): BlockBox[] {
  const sections = layout.sections ?? []
  const total = sections.reduce((sum, section) => sum + section.h, 0) || 1
  const height = stackHeight(template, layout)
  let y = isBlank(template) || layout.sectionsAt === 'top' ? 0 : 100 - height
  return sections.map((section) => {
    const h = (section.h / total) * height
    const box = { x: 0, y, w: 100, h }
    y += h
    return box
  })
}

/** The size an older layout is drawn at when it has less than the whole page. Its type shrinks more slowly than the space does. */
export function sizeWithin(size: SizeSpec, box: BlockBox): SizeSpec {
  if (box.w >= 100 && box.h >= 100) return size
  const share = Math.min(1, Math.max(0.62, Math.sqrt((box.w * box.h) / 10000)))
  return { ...size, width: (size.width * box.w) / 100, height: (size.height * box.h) / 100, scale: size.medium === 'social' ? (size.width / 1080) * share : share }
}
