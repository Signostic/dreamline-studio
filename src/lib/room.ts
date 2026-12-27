import type { BlockBox, LayoutState, Room, Section, SectionSide, SizeSpec, TemplateDef } from '../types'

/** A page with nothing of its own, so components start at the top and can fill it. */
export const isBlank = (template: TemplateDef) => template.blocks === '[_]'

export const NO_ROOM: Room = { top: 0, right: 0, bottom: 0, left: 0 }
/** How wide a component down the side of the page starts, as a percentage. */
export const SIDE_WIDTH = 40

/** Which edge of the page a component keeps to. */
export const sideOf = (template: TemplateDef, layout: LayoutState, section: Section): SectionSide => section.at ?? (isBlank(template) ? 'top' : layout.sectionsAt)

/** Components in rows: one that sits beside another shares its row. */
export function rowsOf(template: TemplateDef, layout: LayoutState, side: SectionSide): Section[][] {
  const rows: Section[][] = []
  for (const section of layout.sections ?? []) {
    if (sideOf(template, layout, section) !== side) continue
    if (section.beside && rows.length > 0 && (side === 'top' || side === 'foot')) rows[rows.length - 1].push(section)
    else rows.push([section])
  }
  return rows
}

/** The height asked for by every strip at the top and foot together. */
export const stripsOf = (template: TemplateDef, layout: LayoutState) =>
  (['top', 'foot'] as const).flatMap((side) => rowsOf(template, layout, side)).reduce((sum, [section]) => sum + section.h, 0)

export type Plan = { boxes: Record<string, BlockBox>; /** What the components leave for everything else. */ free: BlockBox }

/** Works out where every component sits and what is left. Strips run the full width at the top and foot, and columns stand between them. */
export function planOf(template: TemplateDef, layout: LayoutState): Plan {
  const blank = isBlank(template)
  const [top, foot, left, right] = (['top', 'foot', 'left', 'right'] as const).map((side) => rowsOf(template, layout, side))
  const boxes: Record<string, BlockBox> = {}
  const wide = (rows: Section[][]) => (rows.length ? Math.max(...rows.map(([section]) => section.w ?? SIDE_WIDTH)) : 0)
  const fit = (total: number, most: number) => (total > most ? most / total : 1)
  const across = fit(wide(left) + wide(right), blank ? 100 : 66)
  const [l, r] = [wide(left) * across, wide(right) * across]
  const tall = (rows: Section[][]) => rows.reduce((sum, [section]) => sum + section.h, 0)
  // A page with its own content always keeps a third for it.
  const down = fit(tall(top) + tall(foot), blank ? (l + r > 0 ? 80 : 100) : 66)
  const [t, f] = [tall(top) * down, tall(foot) * down]
  const strips = (rows: Section[][], from: number) => {
    let y = from
    for (const row of rows) {
      const h = row[0].h * down
      const total = row.reduce((sum, section) => sum + (row.length > 1 ? (section.w ?? 50) : 1), 0)
      let x = 0
      for (const section of row) {
        const w = ((row.length > 1 ? (section.w ?? 50) : 1) / total) * 100
        boxes[section.id] = { x, y, w, h }
        x += w
      }
      y += h
    }
  }
  strips(top, 0)
  strips(foot, 100 - f)
  const column = (rows: Section[][], x: number, w: number) => {
    let y = t
    for (const [section] of rows) {
      const h = (section.h / tall(rows)) * (100 - t - f)
      boxes[section.id] = { x, y, w, h }
      y += h
    }
  }
  column(left, 0, l)
  column(right, 100 - r, r)
  return { boxes, free: { x: l, y: t, w: 100 - l - r, h: 100 - t - f } }
}

/** Where the layout's own content sits, as a percentage of the page. */
export function contentBox(template: TemplateDef, layout: LayoutState): BlockBox {
  const { top, right, bottom, left } = layout.area ?? NO_ROOM
  const { free } = planOf(template, layout)
  return { x: free.x + (free.w * left) / 100, y: free.y + (free.h * top) / 100, w: (free.w * Math.max(20, 100 - left - right)) / 100, h: (free.h * Math.max(20, 100 - top - bottom)) / 100 }
}

/** The size an older layout is drawn at when it has less than the whole page. Its type shrinks more slowly than the space does. */
export function sizeWithin(size: SizeSpec, box: BlockBox): SizeSpec {
  if (box.w >= 100 && box.h >= 100) return size
  const share = Math.min(1, Math.max(0.62, Math.sqrt((box.w * box.h) / 10000)))
  return { ...size, width: (size.width * box.w) / 100, height: (size.height * box.h) / 100, scale: size.medium === 'social' ? (size.width / 1080) * share : share }
}
