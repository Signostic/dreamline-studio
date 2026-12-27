import type { LiveArgs } from './live'

/**
 * Reads a finished page into flat pieces: words, rectangles, outlines and photos.
 * The pieces can then be redrawn on a canvas at any moment of an animation, as sharp as the page itself.
 */

/** One of several figures, bars or rows that can take the lead, with its colours in and out of it. */
export type RollItem = { g: string; i: number; lead: boolean; on?: string; off?: string; thick?: [number, number] }
/** How a piece looks at this moment as the lead rolls on or off. */
export type Live = { fill?: string; h?: number; scale: number; x: number; y: number; dy: number; alpha: number }
type Base = { item?: RollItem; live?: Live; part: string; clips: Path2D[]; alpha: number; x: number; y: number; w: number; h: number }
export type TextPiece = Base & { type: 'text'; text: string; base: number; font: string; fill: string; spacing: string; /** Figures of equal width, each with the space it stands in. */ chars?: { c: string; x: number; w: number }[]; turn?: boolean; line: number; run: number; numeric?: string }
export type RectPiece = Base & { type: 'rect'; fill: string; rule?: boolean; stripe?: number }
export type PathPiece = Base & { type: 'path'; path: Path2D; matrix: DOMMatrix; fill: string; stroke: string; width: number; cap: CanvasLineCap; join: CanvasLineJoin; dash: number[]; length: number }
export type ImagePiece = Base & { type: 'image'; image: CanvasImageSource; photo: boolean }
/** A drawing that never stops. `now` is how far through its round it is, from 0 to 1. */
export type LivePiece = Base & { type: 'live'; args: LiveArgs; now?: number }
export type Piece = TextPiece | RectPiece | PathPiece | ImagePiece | LivePiece

/** `make` names the chart or shape, and `lit` is the colour of its leading piece. */
export type ScenePart = { id: string; kind: string; make?: string; lit?: string; x: number; y: number; w: number; h: number }
export type Scene = { width: number; height: number; ground: string; pieces: Piece[]; parts: ScenePart[] }

type Frame = { part: string; owned: boolean; clips: Path2D[]; alpha: number; turn: boolean; item?: RollItem; tone?: string }

/** A part someone can choose by name. */
export type PartInfo = { id: string; kind: string; label: string }

/** Which part of the page an element starts, if it starts one. */
function partOf(el: Element, owned: boolean, counts: Record<string, number>): { id: string; kind: string } | null {
  if (el instanceof HTMLElement) {
    if (el.dataset.block) return { id: el.dataset.block, kind: el.dataset.kind ?? 'panel' }
    if (owned) return null
    if (el.classList.contains('element-layer')) return { id: el.dataset.elementId ?? 'element', kind: 'motif' }
    if (el.dataset.copyItem !== undefined || el.dataset.copyId) return { id: `copy-${el.dataset.copyItem || el.dataset.copyId}`, kind: 'text' }
    if (el.classList.contains('brand-logo')) return { id: 'logo', kind: 'logo' }
    if (el.classList.contains('photo-frame')) {
      const slot = el.closest<HTMLElement>('[data-photo-slot]')?.dataset.photoSlot
      return { id: `photo-${slot != null ? Number(slot) + 1 : (counts.photo = (counts.photo ?? 0) + 1)}`, kind: 'photo' }
    }
  }
  if (!owned && el instanceof SVGSVGElement) return { id: `art-${(counts.art = (counts.art ?? 0) + 1)}`, kind: 'motif' }
  return null
}

const NAMES: Record<string, string> = { text: 'Copy', photo: 'Photo', panel: 'Colour panel', motif: 'Drawing', icon: 'Icon', data: 'Chart or list', logo: 'Logo', line: 'Line', qr: 'QR code' }

/** Everything on a page that can move by itself, in reading order. */
export function listParts(board: HTMLElement): PartInfo[] {
  const found = new Map<string, PartInfo>()
  const counts: Record<string, number> = {}
  const look = (el: Element, owned: boolean) => {
    const css = getComputedStyle(el)
    if (css.display === 'none' || css.visibility === 'hidden') return
    const part = partOf(el, owned, counts)
    if (part && !found.has(part.id)) {
      const words = part.kind === 'text' ? (el.textContent ?? '').trim().replace(/\s+/g, ' ') : ''
      if (part.kind !== 'text' || words) found.set(part.id, { ...part, label: words ? `${NAMES.text}: ${words.length > 34 ? `${words.slice(0, 32).trimEnd()}…` : words}` : (NAMES[part.kind] ?? 'Part') })
    }
    if (el instanceof SVGSVGElement) return
    for (const child of el.children) look(child, owned || Boolean(part))
  }
  look(board, false)
  const list = [...found.values()]
  // Two of the same kind are told apart by number.
  for (const part of list) {
    const same = list.filter((item) => item.kind === part.kind && item.kind !== 'text')
    if (same.length > 1) part.label = `${NAMES[part.kind] ?? 'Part'} ${same.indexOf(part) + 1}`
  }
  return list
}

/** What a path was made from, so it can be written to a file and made again. */
export type PathRecipe = [d: string, matrix?: number[]][]
const recipes = new WeakMap<Path2D, PathRecipe>()
export const recipeOf = (path: Path2D): PathRecipe => recipes.get(path) ?? []
export function pathFrom(recipe: PathRecipe): Path2D {
  const path = new Path2D()
  for (const [d, m] of recipe) path.addPath(new Path2D(d), m ? new DOMMatrix(m) : undefined)
  recipes.set(path, recipe)
  return path
}
const moved = (recipe: PathRecipe, by: DOMMatrix): PathRecipe =>
  recipe.map(([d, m]) => { const all = m ? by.multiply(new DOMMatrix(m)) : by; return [d, [all.a, all.b, all.c, all.d, all.e, all.f]] })
const boxPath = (x: number, y: number, w: number, h: number) => pathFrom([[`M${x} ${y}h${w}v${h}h${-w}z`]])

const CLEAR = /^(transparent|none|rgba\(\d+, \d+, \d+, 0\))$/
const NUMBER = /^[^\d[\]\w]{0,2}\d[\d,]*(\.\d+)?\s?[%+]?$/

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w))
  canvas.height = Math.max(1, Math.round(h))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser could not draw the animation.')
  return [canvas, ctx]
}

/** Works out a length such as 40px, 30% or calc(100% - 4px). */
function lengthOf(text: string, whole: number): number {
  return [...text.matchAll(/([+-]?)\s*([\d.]+(?:e-?\d+)?)(px|%)?/g)].reduce((sum, [, sign, n, unit]) => sum + (sign === '-' ? -1 : 1) * Number(n) * (unit === '%' ? whole / 100 : 1), 0)
}

function clipShape(css: string, x: number, y: number, w: number, h: number): Path2D | null {
  const path = css.match(/^path\((?:(?:nonzero|evenodd),\s*)?"(.+)"\)/)
  if (path) return pathFrom([[path[1], [1, 0, 0, 1, x, y]]])
  const polygon = css.match(/^polygon\((?:(?:nonzero|evenodd),\s*)?(.+)\)/)
  if (polygon) {
    const points = polygon[1].split(/,(?![^(]*\))/).map((point) => {
      const [px, py] = point.trim().match(/calc\([^)]*\)|\S+/g) ?? ['0', '0']
      return `${x + lengthOf(px, w)} ${y + lengthOf(py, h)}`
    })
    return pathFrom([[`M${points.join('L')}Z`]])
  }
  const inset = css.match(/^inset\((.+)\)/)
  if (inset) {
    const [t, r = t, b = t, l = r] = inset[1].split(/\s+/)
    return boxPath(x + lengthOf(l, w), y + lengthOf(t, h), w - lengthOf(l, w) - lengthOf(r, w), h - lengthOf(t, h) - lengthOf(b, h))
  }
  return null
}

function shapePath(el: SVGElement): Path2D | null {
  const n = (name: string) => Number(el.getAttribute(name)) || 0
  const round = (rx: number, ry: number) => pathFrom([[`M${n('cx') - rx} ${n('cy')}a${rx} ${ry} 0 1 1 ${rx * 2} 0a${rx} ${ry} 0 1 1 ${-rx * 2} 0z`]])
  switch (el.tagName) {
    case 'path': return pathFrom([[el.getAttribute('d') ?? '']])
    case 'rect': return boxPath(n('x'), n('y'), n('width'), n('height'))
    case 'line': return pathFrom([[`M${n('x1')} ${n('y1')}L${n('x2')} ${n('y2')}`]])
    case 'circle': return round(n('r'), n('r'))
    case 'ellipse': return round(n('rx'), n('ry'))
    case 'polygon':
    case 'polyline': return pathFrom([[`M${(el.getAttribute('points') ?? '').trim()}${el.tagName === 'polygon' ? 'Z' : ''}`]])
  }
  return null
}

/** Paints one photo with its crop and its look, so each frame only has to place it. */
function paintPhoto(ctx: CanvasRenderingContext2D, frame: HTMLElement, w: number, h: number) {
  for (const child of frame.children) {
    if (!(child instanceof HTMLElement)) continue
    const css = getComputedStyle(child)
    if (css.display === 'none') continue
    ctx.save()
    ctx.globalAlpha *= Number(css.opacity)
    if (css.clipPath !== 'none') {
      const clip = clipShape(css.clipPath, 0, 0, w, h)
      if (clip) ctx.clip(clip)
    }
    if (child instanceof HTMLImageElement) {
      if (child.naturalWidth) {
        const [ox, oy] = css.transformOrigin.split(' ').map(Number.parseFloat)
        const matrix = css.transform === 'none' ? new DOMMatrix() : new DOMMatrix(css.transform)
        ctx.translate(ox, oy)
        ctx.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f)
        ctx.translate(-ox, -oy)
        const scale = Math.max(w / child.naturalWidth, h / child.naturalHeight)
        const [iw, ih] = [child.naturalWidth * scale, child.naturalHeight * scale]
        const [px, py] = css.objectPosition.split(' ')
        if (css.filter !== 'none') ctx.filter = css.filter
        ctx.drawImage(child, lengthOf(px, w - iw), lengthOf(py, h - ih), iw, ih)
      }
    } else {
      if (css.mixBlendMode !== 'normal') ctx.globalCompositeOperation = css.mixBlendMode as GlobalCompositeOperation
      if (!CLEAR.test(css.backgroundColor)) {
        ctx.fillStyle = css.backgroundColor
        ctx.fillRect(0, 0, w, h)
      }
      paintPhoto(ctx, child, w, h)
    }
    ctx.restore()
  }
}

/** `detail` draws photos larger than the page, for pages that will be shown larger. */
export async function readScene(board: HTMLElement, detail = 1): Promise<Scene> {
  await document.fonts?.load("700 20px 'Red Hat Figures'")
  await document.fonts?.ready
  await Promise.all([...board.querySelectorAll('img')].map((image) => image.decode().catch(() => undefined)))
  const width = board.offsetWidth
  const height = board.offsetHeight
  const origin = board.getBoundingClientRect()
  const zoom = origin.width / width || 1
  const pieces: Piece[] = []
  const parts = new Map<string, ScenePart>()
  const [, pen] = canvasOf(1, 1)
  const counts: Record<string, number> = {}
  const lines: Record<string, number[]> = {}
  let runs = 0
  const sets = new Map<Element | null, string>()
  /** Which item of a set an element is. */
  const itemOf = (el: Element, part: string): RollItem | undefined => {
    const { leadItem, leadGroup, leadOn } = (el as HTMLElement).dataset ?? {}
    if (leadItem === undefined) return undefined
    const holder = el.parentElement
    if (!leadGroup && !sets.has(holder)) sets.set(holder, `set-${sets.size + 1}`)
    return { g: leadGroup ? (leadGroup.startsWith('run:') ? leadGroup : `${part}:${leadGroup}`) : sets.get(holder)!, i: Number(leadItem), lead: leadOn !== undefined }
  }
  /** Adds the colour a piece takes when it leads and when it does not. The colour it has now is kept as it is. */
  const toned = (item: RollItem | undefined, tone: string | undefined, now: string, thick?: number): RollItem | undefined => {
    if (!item || !tone) return item
    const [on, off, a, b] = tone.split('|')
    return { ...item, on: item.lead ? now : on, off: item.lead ? off : now, thick: a && thick ? [Number(a), Number(b)] : undefined }
  }

  /** The same colour written the way the page reports it. */
  const colourOf = (hex: string | undefined) => {
    const n = hex?.match(/^#(..)(..)(..)$/)
    return n ? `rgb(${n.slice(1).map((part) => Number.parseInt(part, 16)).join(', ')})` : undefined
  }
  const local = (box: DOMRect) => ({ x: (box.left - origin.left) / zoom, y: (box.top - origin.top) / zoom, w: box.width / zoom, h: box.height / zoom })
  const toPage = new DOMMatrix([1 / zoom, 0, 0, 1 / zoom, -origin.left / zoom, -origin.top / zoom])

  function open(el: Element, id: string, kind: string): string {
    const known = parts.get(id)
    if (known && !(el as HTMLElement).dataset?.block) {
      // One photo can be cut across several windows. They move as one.
      const box = local(el.getBoundingClientRect())
      const [right, foot] = [Math.max(known.x + known.w, box.x + box.w), Math.max(known.y + known.h, box.y + box.h)]
      known.x = Math.min(known.x, box.x)
      known.y = Math.min(known.y, box.y)
      known.w = right - known.x
      known.h = foot - known.y
    }
    if (!known) parts.set(id, { id, kind, make: (el as HTMLElement).dataset?.make, lit: colourOf((el as HTMLElement).dataset?.lit), ...local(el.getBoundingClientRect()) })
    return id
  }

  /** Finds which part of the page an element belongs to. */
  function partFor(el: Element, frame: Frame): Pick<Frame, 'part' | 'owned'> {
    const found = partOf(el, frame.owned, counts)
    if (found) return { part: open(el, found.id, found.kind), owned: true }
    return frame
  }

  function addText(node: Text, el: Element, frame: Frame) {
    const text = node.data
    if (!text.trim()) return
    const css = getComputedStyle(el)
    // A canvas has no setting for figures of equal width, so they come from a face of their own.
    const family = css.fontVariantNumeric.includes('tabular') ? css.fontFamily.replace(/["']?Red Hat Display["']?/, '"Red Hat Figures"') : css.fontFamily
    const font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${family}`
    pen.font = font
    const ascent = pen.measureText('H').fontBoundingBoxAscent
    const tabular = css.fontVariantNumeric.includes('tabular')
    const run = (runs += 1)
    const numeric = NUMBER.test(text.trim()) ? text.trim() : undefined
    const range = document.createRange()
    const boxOf = (from: number, to: number) => {
      range.setStart(node, from)
      range.setEnd(node, to)
      return [...range.getClientRects()].filter((box) => box.width > 0)
    }
    const put = (from: number, to: number, box: DOMRect) => {
      const at = local(box)
      const seen = (lines[frame.part] ??= [])
      let line = seen.findIndex((y) => Math.abs(y - at.y) < at.h * 0.45)
      if (line < 0) line = seen.push(at.y) - 1
      const word = text.slice(from, to)
      const chars = tabular && /\d/.test(word) ? [...word].map((c, i) => { const cell = local(boxOf(from + i, from + i + 1)[0] ?? box); return { c, x: cell.x, w: cell.w } }) : undefined
      pieces.push({ type: 'text', ...at, item: toned(frame.item, frame.tone, css.color), part: frame.part, clips: frame.clips, alpha: frame.alpha, text: word, base: at.y + ascent, font, fill: css.color, spacing: css.letterSpacing === 'normal' ? '0px' : css.letterSpacing, chars, turn: frame.turn, line, run, numeric })
    }
    for (const match of text.matchAll(/\S+/g)) {
      const [from, to] = [match.index, match.index + match[0].length]
      const boxes = boxOf(from, to)
      if (boxes.length === 1) put(from, to, boxes[0])
      else if (boxes.length > 1) {
        // A word that breaks over lines is placed one run at a time.
        let start = from
        for (let i = from + 1; i <= to; i += 1) {
          const now = boxOf(start, i)
          if (now.length > 1 || i === to) {
            const end = now.length > 1 ? i - 1 : i
            const box = boxOf(start, end)[0]
            if (box) put(start, end, box)
            if (now.length > 1) { start = end; if (i === to) { const last = boxOf(start, to)[0]; if (last) put(start, to, last) } }
          }
        }
      }
    }
  }

  function walkSvg(el: SVGElement, svg: SVGSVGElement, frame: Frame) {
    if (/^(defs|clipPath|pattern|mask|title|style)$/.test(el.tagName)) return
    const css = getComputedStyle(el)
    if (css.display === 'none' || css.visibility === 'hidden') return
    const next: Frame = { ...frame, alpha: frame.alpha * Number(css.opacity) }
    next.item = itemOf(el, frame.part) ?? frame.item
    const matrix = () => toPage.multiply(DOMMatrix.fromMatrix((el as SVGGraphicsElement).getScreenCTM() ?? undefined))
    const clip = el.getAttribute('clip-path')?.match(/#([^)"']+)/)?.[1]
    if (clip) {
      const holder = svg.querySelector(`[id="${CSS.escape(clip)}"]`)
      const shapes = [...(holder?.children ?? [])].flatMap((child) => { const shape = shapePath(child as SVGElement); return shape ? moved(recipeOf(shape), matrix()) : [] })
      next.clips = [...frame.clips, pathFrom(shapes)]
    }
    if (el instanceof SVGTextElement) {
      if (!el.textContent?.trim()) return
      const at = matrix()
      const start = el.getStartPositionOfChar(0)
      const spot = at.transformPoint(new DOMPoint(start.x, start.y))
      const scale = Math.hypot(at.a, at.b)
      pieces.push({ type: 'text', ...local(el.getBoundingClientRect()), item: next.item, part: next.part, clips: next.clips, alpha: next.alpha, text: el.textContent, x: spot.x, base: spot.y, font: `${css.fontStyle} ${css.fontWeight} ${Number.parseFloat(css.fontSize) * scale}px ${css.fontFamily}`, fill: css.fill, spacing: '0px', line: 0, run: (runs += 1), numeric: NUMBER.test(el.textContent.trim()) ? el.textContent.trim() : undefined })
      return
    }
    const path = shapePath(el)
    if (path) {
      const at = matrix()
      const box = (el as SVGGraphicsElement).getBBox()
      const corners = [[box.x, box.y], [box.x + box.width, box.y], [box.x, box.y + box.height], [box.x + box.width, box.y + box.height]].map(([x, y]) => at.transformPoint(new DOMPoint(x, y)))
      const [x, y] = [Math.min(...corners.map((c) => c.x)), Math.min(...corners.map((c) => c.y))]
      const paint = (value: string) => (CLEAR.test(value) ? '' : value)
      const alpha = (value: string) => Number.parseFloat(value) || 0
      if (css.fill.startsWith('url')) {
        const tile = svg.querySelector(`[id="${CSS.escape(css.fill.match(/#([^)"']+)/)?.[1] ?? '')}"]`)
        for (const child of tile ? tileOver(tile, box) : []) {
          pieces.push({ type: 'path', part: next.part, clips: [...next.clips, whole(path, at)], alpha: next.alpha * child.alpha, x, y, w: Math.max(...corners.map((c) => c.x)) - x, h: Math.max(...corners.map((c) => c.y)) - y, path: child.path, matrix: at, fill: child.fill, stroke: '', width: 0, cap: 'butt', join: 'miter', dash: [], length: 0 })
        }
      }
      const fill = css.fill.startsWith('url') || el.tagName === 'line' ? '' : paint(css.fill)
      const stroke = paint(css.stroke)
      if (fill || stroke) {
        pieces.push({
          type: 'path', item: toned(next.item, el.dataset.fill, fill || stroke), part: next.part, clips: next.clips, alpha: next.alpha * (fill ? alpha(css.fillOpacity) : alpha(css.strokeOpacity)),
          x, y, w: Math.max(...corners.map((c) => c.x)) - x, h: Math.max(...corners.map((c) => c.y)) - y,
          path, matrix: at, fill, stroke, width: Number.parseFloat(css.strokeWidth) || 1, cap: css.strokeLinecap as CanvasLineCap, join: css.strokeLinejoin as CanvasLineJoin,
          dash: css.strokeDasharray === 'none' ? [] : css.strokeDasharray.split(/[\s,]+/).map(Number.parseFloat), length: (el as SVGGeometryElement).getTotalLength?.() ?? 0,
        })
      }
      return
    }
    for (const child of el.children) if (child instanceof SVGElement) walkSvg(child, svg, next)
  }

  const whole = (path: Path2D, matrix: DOMMatrix) => pathFrom(moved(recipeOf(path), matrix))
  /** Repeats a pattern's shapes across the area it fills. */
  function tileOver(tile: Element, box: DOMRect): { path: Path2D; fill: string; alpha: number }[] {
    const n = (name: string) => Number(tile.getAttribute(name)) || 0
    const [w, h] = [n('width'), n('height')]
    if (!w || !h || tile.getAttribute('patternUnits') !== 'userSpaceOnUse') return []
    const turn = new DOMMatrix((tile.getAttribute('patternTransform') ?? '').replace(/rotate\(([-\d.]+)\)/, 'rotate($1deg)'))
    const reach = Math.hypot(box.width, box.height)
    const middle = turn.inverse().transformPoint(new DOMPoint(box.x + box.width / 2, box.y + box.height / 2))
    return [...tile.children].flatMap((child) => {
      const shape = shapePath(child as SVGElement)
      const css = getComputedStyle(child)
      if (!shape || CLEAR.test(css.fill)) return []
      const tiles: PathRecipe = []
      for (let x = Math.floor((middle.x - reach) / w); x * w < middle.x + reach; x += 1) {
        for (let y = Math.floor((middle.y - reach) / h); y * h < middle.y + reach; y += 1) tiles.push(...moved(recipeOf(shape), turn.translate(x * w, y * h)))
      }
      return [{ path: pathFrom(tiles), fill: css.fill, alpha: Number(css.opacity) * (Number.parseFloat(css.fillOpacity) || 0) }]
    })
  }

  function walk(el: Element, frame: Frame) {
    const css = getComputedStyle(el)
    if (css.display === 'none') return
    const at = local(el.getBoundingClientRect())
    const next: Frame = { ...frame, ...partFor(el, frame), alpha: frame.alpha * Number(css.opacity) }
    const data = (el as HTMLElement).dataset ?? {}
    next.item = itemOf(el, next.part) ?? frame.item
    if (data.tone) next.tone = data.tone
    else if (next.item !== frame.item) next.tone = undefined
    if (el !== board && css.transform !== 'none') {
      const matrix = new DOMMatrix(css.transform)
      if (Math.abs(matrix.b) > 0.9 && Math.abs(matrix.a) < 0.1) next.turn = true
    }
    const flipped = css.transform !== 'none' && new DOMMatrix(css.transform).a < 0
    if (css.clipPath !== 'none') {
      let clip = clipShape(css.clipPath, at.x, at.y, at.w, at.h)
      if (clip && flipped) clip = whole(clip, new DOMMatrix([-1, 0, 0, 1, 2 * at.x + at.w, 0]))
      if (clip) next.clips = [...next.clips, clip]
    }
    if (el instanceof SVGSVGElement) {
      if (css.visibility === 'hidden') return
      if (css.overflow !== 'visible') {
        const clip = boxPath(at.x, at.y, at.w, at.h)
        next.clips = [...next.clips, clip]
      }
      if (el.dataset.live) return void pieces.push({ type: 'live', ...at, item: next.item, part: next.part, clips: next.clips, alpha: next.alpha, args: JSON.parse(el.dataset.live) as LiveArgs })
      for (const child of el.children) if (child instanceof SVGElement) walkSvg(child, el, next)
      return
    }
    if (!(el instanceof HTMLElement)) return
    const shown = css.visibility !== 'hidden'
    const place = (x: number, y: number, w: number, h: number) => ({ x, y, w, h, item: next.item, part: next.part, clips: next.clips, alpha: next.alpha })
    if (shown && el !== board) {
      if ((!CLEAR.test(css.backgroundColor) || (data.fill && next.item)) && at.w > 0 && at.h > 0 && !el.classList.contains('photo-frame')) pieces.push({ type: 'rect', ...place(at.x, at.y, at.w, at.h), item: toned(next.item, data.fill, css.backgroundColor), fill: css.backgroundColor })
      const stripe = css.backgroundImage.match(/^repeating-linear-gradient\((?:180deg, )?(rgba?\([^)]+\)) 0px, .*?([\d.]+)px\)$/)
      if (stripe) pieces.push({ type: 'rect', ...place(at.x, at.y, at.w, at.h), fill: stripe[1], stripe: Number(stripe[2]) })
      const [t, r, b, l] = [css.borderTopWidth, css.borderRightWidth, css.borderBottomWidth, css.borderLeftWidth].map(Number.parseFloat)
      if (t && css.borderTopStyle !== 'none') pieces.push({ type: 'rect', ...place(at.x, at.y, at.w, t), item: toned(next.item, data.rule, css.borderTopColor, t), fill: css.borderTopColor, rule: true })
      if (b && css.borderBottomStyle !== 'none') pieces.push({ type: 'rect', ...place(at.x, at.y + at.h - b, at.w, b), fill: css.borderBottomColor, rule: true })
      if (l && css.borderLeftStyle !== 'none') pieces.push({ type: 'rect', ...place(at.x, at.y, l, at.h), fill: css.borderLeftColor, rule: true })
      if (r && css.borderRightStyle !== 'none') pieces.push({ type: 'rect', ...place(at.x + at.w - r, at.y, r, at.h), fill: css.borderRightColor, rule: true })
    }
    if (el.classList.contains('photo-frame')) {
      const [canvas, ctx] = canvasOf(at.w * detail, at.h * detail)
      if (!CLEAR.test(css.backgroundColor)) {
        ctx.fillStyle = css.backgroundColor
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      if (flipped || (el.parentElement && /matrix\(-/.test(getComputedStyle(el.parentElement).transform))) ctx.transform(-1, 0, 0, 1, canvas.width, 0)
      ctx.scale(detail, detail)
      paintPhoto(ctx, el, el.offsetWidth, el.offsetHeight)
      pieces.push({ type: 'image', ...place(at.x, at.y, at.w, at.h), image: canvas, photo: Boolean(el.querySelector('img')) })
      return
    }
    if (el instanceof HTMLImageElement) {
      if (!el.naturalWidth) return
      const scale = Math[css.objectFit === 'cover' ? 'max' : 'min'](at.w / el.naturalWidth, at.h / el.naturalHeight)
      const [w, h] = css.objectFit === 'fill' ? [at.w, at.h] : [el.naturalWidth * scale, el.naturalHeight * scale]
      const [px, py] = css.objectPosition.split(' ')
      pieces.push({ type: 'image', ...place(at.x + lengthOf(px, at.w - w), at.y + lengthOf(py, at.h - h), w, h), image: el, photo: false })
      return
    }
    if (el !== board && css.overflow !== 'visible') {
      const clip = boxPath(at.x, at.y, at.w, at.h)
      next.clips = [...next.clips, clip]
    }
    // Same painting order as the page: lowered parts, then the flow, then placed parts.
    const layer = (node: Node) => {
      if (!(node instanceof Element)) return 0
      const style = getComputedStyle(node)
      const z = style.zIndex === 'auto' ? 0 : Number(style.zIndex)
      const placed = style.position !== 'static' || style.transform !== 'none' || style.opacity !== '1'
      return z ? z : placed ? 0.5 : 0
    }
    const children = [...el.childNodes].map((node, i) => ({ node, i, z: layer(node) })).sort((a, b) => a.z - b.z || a.i - b.i)
    for (const { node } of children) {
      if (node instanceof Text) { if (shown) addText(node, el, next) }
      else if (node instanceof Element) walk(node, next)
    }
  }

  parts.set('page', { id: 'page', kind: 'panel', x: 0, y: 0, w: width, h: height })
  walk(board, { part: 'page', owned: false, clips: [], alpha: 1, turn: false })
  return { width, height, ground: getComputedStyle(board).backgroundColor, pieces, parts: [...parts.values()].filter((part) => pieces.some((piece) => piece.part === part.id)) }
}
