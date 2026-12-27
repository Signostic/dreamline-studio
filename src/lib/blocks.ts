import { colourHex, inkFor, isColour, isHeadingFont, stylePx, TYPE_STYLES, typeStyle, type TypeStyle } from '../data/brandKit'
import { countLines, widestWord } from './fit'
import { ground, isLight } from './brand'
import { contentBox, planOf } from './room'
import { toneBlocks, toneOn, toneRecipe } from './tone'
import type { Block, BlockBox, BlockEdit, BlockKind, Section, SizeSpec, StudioDoc, Surface, TemplateDef } from '../types'

/**
 * Page layouts are written as short recipes and worked out for the size, the words and the ground in use.
 *
 * Groups: [ ] has page margins and gaps, { } has gaps only, ( ) has neither.
 * In front of a group, V stacks, H sits side by side, F follows the shape of the page, O lays one over another.
 * < > packs words together at their natural height, so a heading and its text stay close.
 * After any group or part comes its share of the space, then options such as :top or @cobalt.
 *
 * Parts: t title, h heading, s opening line, b text, c caption, n figure, q quote, w contact,
 * p photo, m brand shape, i icon, d data, l logo, x company name, k line, r QR code, _ empty space.
 */

/** `n` numbers the part, `sfx` marks a copy added by the user, and `run` says which row or column it sits in. */
type Options = { tags: string[]; fill?: string; n?: number; panel?: number; sfx?: string; run?: { g: string; key: string } }
type Node =
  | ({ type: 'group'; dir: 'V' | 'H' | 'F' | 'O' | 'S'; pad: 'full' | 'gap' | 'none'; weight: number; children: Node[] } & Options)
  | ({ type: 'part'; part: string; weight: number } & Options)

const TOKEN = /([VHFO]?)([[{(<])|([\]})>])([\d.]*)((?:[:@][\w.-]+)*)|([a-z_])([\d.]*)((?:[:@][\w.-]+)*)/g
const parsed = new Map<string, Node>()

function options(text: string): Options {
  const marks = text.match(/[:@][\w.-]+/g) ?? []
  return { tags: marks.filter((m) => m[0] === ':').map((m) => m.slice(1)), fill: marks.find((m) => m[0] === '@')?.slice(1) }
}

export function parseRecipe(recipe: string): Node {
  const known = parsed.get(recipe)
  if (known) return known
  const root: Node = { type: 'group', dir: 'V', pad: 'none', weight: 1, children: [], tags: [] }
  const stack = [root]
  for (const match of recipe.matchAll(TOKEN)) {
    const top = stack[stack.length - 1] as Extract<Node, { type: 'group' }>
    if (match[2]) {
      const group: Node = {
        type: 'group',
        dir: match[2] === '<' ? 'S' : ((match[1] || 'V') as 'V'),
        pad: match[2] === '[' ? 'full' : match[2] === '(' ? 'none' : 'gap',
        weight: 1,
        children: [],
        tags: [],
      }
      top.children.push(group)
      stack.push(group)
    } else if (match[3]) {
      Object.assign(top, options(match[5] ?? ''), { weight: Number(match[4]) || 1 })
      stack.pop()
    } else {
      top.children.push({ type: 'part', part: match[6], weight: Number(match[7]) || 1, ...options(match[8] ?? '') })
    }
  }
  parsed.set(recipe, root)
  return root
}

const KEYS: Record<string, string> = { t: 'title', h: 'heading', s: 'line', b: 'body', c: 'caption', n: 'figure', q: 'pull', w: 'contact', x: 'name', d: 'data', r: 'link' }
const COPY_LABELS: Record<string, string> = {
  title: 'Title', heading: 'Heading', line: 'Opening line', body: 'Text', caption: 'Caption', figure: 'Figure', pull: 'Quote', contact: 'Contact', name: 'Company name', data: 'Data', link: 'QR code link',
}

const keyOf = (node: Node) => (node.type === 'part' && KEYS[node.part] ? `${KEYS[node.part]}${(node.n ?? 1) > 1 ? node.n : ''}${node.sfx ?? ''}` : '')

/** The copy fields a recipe needs, in reading order. */
export function recipeKeys(recipe: string, repeats?: Repeats): { part: string; key: string; label: string }[] {
  const counts: Record<string, number> = {}
  const out: { part: string; key: string; label: string }[] = []
  const walk = (node: Node) => {
    if (node.type === 'group') return node.children.forEach(walk)
    const name = KEYS[node.part]
    if (!name) return
    const n = (counts[name] = (counts[name] ?? 0) + 1)
    out.push({ part: node.part, key: keyOf(node), label: n === 1 ? COPY_LABELS[name] : `${COPY_LABELS[name]} ${n}` })
  }
  walk(grown(recipe, repeats, false).root)
  return out
}

/** Which items of a repeated row or column are shown, in order. Numbers past the layout's own are copies. */
export type Repeats = Record<string, number[]>
/** `keys` holds the copy fields of each item, in order. */
export type Run = { path: string; across: boolean; own: number; order: number[]; items: string; nested: boolean; keys: string[][] }

const signature = (node: Node): string => (node.type === 'part' ? node.part : `${node.dir}${node.pad[0]}(${node.children.map(signature).join('')})`)
const keysIn = (node: Node): string[] => (node.type === 'group' ? node.children.flatMap(keysIn) : keyOf(node) ? [keyOf(node)] : [])
const divider = (node: Node) => node.type === 'part' && (node.part === 'k' || node.part === '_')
const letters = (node: Node): string => (node.type === 'part' ? node.part : node.children.map(letters).join(''))

/** Rows or columns made of the same parts, one after another, with or without a line between them. */
function runsIn(children: Node[]): { from: number; step: number; count: number; size: number }[] {
  const marks = children.map(signature)
  const found: { from: number; step: number; count: number; size: number }[] = []
  let at = 0
  while (at < children.length) {
    let best: (typeof found)[number] | undefined
    for (let step = 1; step <= 3; step += 1) {
      const split = step > 1 && divider(children[at + step - 1] ?? children[at])
      const size = split ? step - 1 : step
      let count = 0
      while (Array.from({ length: size }, (_, j) => j).every((j) => marks[at + count * step + j] !== undefined && marks[at + count * step + j] === marks[at + j])
        && (count === 0 || !split || marks[at + count * step - 1] === marks[at + step - 1])) count += 1
      if (count >= 2 && !divider(children[at]) && /[thnqpidmsb]/.test(children.slice(at, at + size).map(letters).join('')) && (!best || count * step > best.count * best.step)) best = { from: at, step, count, size }
    }
    if (best) found.push(best)
    at += best ? best.step * (best.count - 1) + best.size : 1
  }
  return found
}

/** Numbers every part the way it is placed, then adds, drops or reorders the repeated ones. */
function grown(recipe: string, repeats: Repeats = {}, wide: boolean): { root: Node; runs: Run[] } {
  const counts: Record<string, number> = {}
  const count = (name: string) => (counts[name] = (counts[name] ?? 0) + 1)
  const number = (node: Node): Node => {
    if (node.type === 'part') {
      const word = node.part in ROLE
      const panel = node.fill && !word && node.part !== 'i' && node.part !== 'k' ? count('panel') : undefined
      return { ...node, panel, n: node.part === '_' ? 1 : count(word ? KEYS[node.part] : PART_KIND[node.part] ?? node.part) }
    }
    const panel = node.fill ? count('panel') : undefined
    const turned = node.dir === 'F' && node.tags.includes('turn') && wide
    const children = (turned ? [...node.children].reverse() : node.children).map(number)
    return { ...node, panel, children: turned ? children.reverse() : children }
  }
  const runs = new Map<string, Run>()
  const grow = (node: Node, path: string, sfx: string, run?: { g: string; key: string }): Node => {
    if (node.type === 'part') return { ...node, sfx, run }
    const found = runsIn(node.children)
    const children: Node[] = []
    for (let at = 0; at < node.children.length; ) {
      const item = found.find((one) => one.from === at)
      if (!item) {
        children.push(grow(node.children[at], `${path}.${at}`, sfx, run))
        at += 1
        continue
      }
      const id = `${path}.${at}`
      const known = repeats[id]?.filter((n) => Number.isInteger(n) && n >= 0)
      const order = known?.length ? known : Array.from({ length: item.count }, (_, i) => i)
      const parts = node.children.slice(at, at + item.size)
      const fresh = !runs.has(id)
      if (fresh) runs.set(id, { path: id, across: node.dir === 'H' || (node.dir === 'F' && wide), own: item.count, order, items: parts.map(letters).join(''), nested: Boolean(run), keys: [] })
      order.forEach((n, place) => {
        const from = at + Math.min(n, item.count - 1) * item.step
        const mark = n < item.count ? sfx : `${sfx}r${n + 1}`
        const here = { g: run?.g ?? id, key: `${run?.key ?? ''}/${n}` }
        const words: string[] = []
        for (let j = 0; j < item.size; j += 1) {
          const made = grow(node.children[from + j], `${id}*${j}`, mark, here)
          words.push(...keysIn(made))
          children.push({ ...made, weight: (made.weight * item.count) / order.length })
        }
        if (fresh) runs.get(id)!.keys.push(words)
        // The line between two rows comes along.
        if (item.step > item.size && place < order.length - 1) children.push(grow(node.children[n < item.count - 1 ? from + item.size : at + item.size], `${id}-`, n < item.count - 1 ? sfx : `${sfx}r${n + 1}`, run))
      })
      at += item.step * (item.count - 1) + item.size
    }
    return { ...node, sfx, run, children }
  }
  const root = grow(number(parseRecipe(recipe)), 'r', '')
  return { root, runs: [...runs.values()] }
}

/** Every part of a recipe with its id and its copy field. */
export function partsOf(recipe: string, repeats?: Repeats): { part: string; id: string; key: string }[] {
  const out: { part: string; id: string; key: string }[] = []
  const walk = (node: Node): void => {
    if (node.type === 'group') return node.children.forEach(walk)
    const kind = node.part in ROLE ? KEYS[node.part] : PART_KIND[node.part]
    if (kind) out.push({ part: node.part, id: `${kind}-${node.n}${node.sfx ?? ''}`, key: keyOf(node) })
  }
  walk(grown(recipe, repeats, false).root)
  return out
}

/** The rows and columns of a layout that can be added to. */
export const runsOf = (recipe: string, repeats: Repeats | undefined, size: SizeSpec): Run[] => grown(recipe, repeats, size.width > size.height * 1.15).runs

export function countPhotos(recipe: string): number {
  let count = 0
  const walk = (node: Node): void => (node.type === 'group' ? node.children.forEach(walk) : void (count += node.part === 'p' ? 1 : 0))
  walk(parseRecipe(recipe))
  return count
}

/** On a coral or lamp page every panel is a step of that colour, or Basalt or white. */
const ACCENT_PANELS: Record<'coral' | 'lamp', Record<string, string>> = {
  coral: { lead: 'basalt', dark: 'basalt', quiet: 'alert-8', soft: 'alert-9', plain: 'white', urgent: 'lamp' },
  lamp: { lead: 'basalt', dark: 'basalt', quiet: 'lamp-8', soft: 'lamp-10', plain: 'white', urgent: 'coral' },
}

/** Panel colours that hold their job on every ground. */
export function panelHex(fill: string | undefined, surface: Surface): string {
  if (!fill) return ''
  if (surface === 'coral' || surface === 'lamp') {
    const own = ACCENT_PANELS[surface][fill]
    return colourHex(own ?? fill)
  }
  const light = isLight(surface)
  const onCobalt = surface === 'cobalt' || surface === 'deep'
  switch (fill) {
    case 'lead': return onCobalt ? colourHex('basalt') : colourHex('cobalt')
    case 'dark': return surface === 'basalt' ? colourHex('stone-dark-2') : colourHex('basalt')
    case 'quiet': return light ? (surface === 'mist' ? colourHex('white') : colourHex('stone-2')) : onCobalt ? colourHex(surface === 'deep' ? 'cobalt-10' : 'cobalt-8') : colourHex('stone-dark-2')
    case 'soft': return light ? (surface === 'sky' ? colourHex('white') : colourHex('cobalt-2')) : onCobalt ? colourHex('cobalt-9') : colourHex('cobalt-dark-2')
    case 'plain': return light ? colourHex(surface === 'white' ? 'stone-1' : 'white') : colourHex('white')
    case 'urgent': return light ? colourHex('coral') : colourHex('lamp')
    default: return colourHex(fill)
  }
}

const ROLE: Record<string, { from: string; family: 'title' | 'reading' | 'label' | 'figure'; least: string }> = {
  t: { from: 'h-72', family: 'title', least: 'h-25' },
  h: { from: 'h-32', family: 'title', least: 'h-21' },
  s: { from: 'read-24', family: 'reading', least: 'read-16' },
  b: { from: 'read-18', family: 'reading', least: 'read-16' },
  c: { from: 'label-16', family: 'label', least: 'label-16' },
  n: { from: 'giant-560', family: 'figure', least: 'fig-32' },
  q: { from: 'h-56', family: 'title', least: 'h-21' },
  w: { from: 'read-18', family: 'reading', least: 'read-16' },
  x: { from: 'label-18', family: 'label', least: 'label-16' },
}

/** The next approved size down in the same group. */
function stepDown(item: TypeStyle, least: string): TypeStyle | undefined {
  if (item.id === least) return undefined
  const family = TYPE_STYLES.filter((other) => other.family === item.family && (item.family !== 'label' || other.weight === item.weight))
  return family[family.indexOf(item) + 1]
}

export function textHeight(text: string, item: TypeStyle, px: number, width: number): number {
  return countLines(text, width, px, isHeadingFont(item.family), item.weight) * px * item.line
}

function fits(text: string, item: TypeStyle, size: SizeSpec, width: number, height: number): boolean {
  const px = stylePx(item, size)
  return widestWord(text, px, isHeadingFont(item.family)) <= width && textHeight(text, item, px, width) <= height * 1.02
}

/** The largest approved size, from `from` down, that holds these words in the space. */
export function fitStyle(text: string, from: string, size: SizeSpec, width: number, height: number, least?: string): TypeStyle {
  let item = typeStyle(from) ?? TYPE_STYLES[0]
  const floor = least ?? { title: 'h-21', reading: 'read-16', label: 'label-16', figure: 'fig-32' }[item.family]
  while (!fits(text, item, size, width, height)) {
    const next = stepDown(item, floor)
    if (!next) break
    item = next
  }
  return item
}

type Rect = { x: number; y: number; w: number; h: number }
type Context = {
  size: SizeSpec
  surface: Surface
  copy: Record<string, string>
  margin: number
  gap: number
  top: number
  blocks: Block[]
  /** One strip in a stack of components, which keeps the page's side margins however short it is. */
  strip?: boolean
  /** Columns share their type sizes and line up, however long the words in each are. */
  even?: boolean
  /** A tall, narrow space, where things that sit side by side go one under another. */
  narrow?: boolean
  run?: { g: string; key: string }
}

function put(ctx: Context, rect: Rect, block: Omit<Block, 'id' | 'x' | 'y' | 'w' | 'h'>, id: string) {
  ctx.blocks.push({
    ...block,
    run: ctx.run ? { g: ctx.run.g, key: ctx.run.key, i: 0, n: 0 } : undefined,
    id,
    x: (rect.x / ctx.size.width) * 100,
    y: (rect.y / ctx.size.height) * 100,
    w: (rect.w / ctx.size.width) * 100,
    h: (rect.h / ctx.size.height) * 100,
  })
}

/** Where a part sits in its space: words choose their own line, everything else fills it. */
function placeText(ctx: Context, node: Extract<Node, { type: 'part' }>, rect: Rect, on: string, fixed?: TypeStyle) {
  const role = ROLE[node.part]
  const key = keyOf(node)
  const text = ctx.copy[key] ?? ''
  if (!text.trim()) return
  const style = fixed ?? fitStyle(text, startStyle(node), ctx.size, rect.w, rect.h, role.least)
  put(
    ctx,
    rect,
    {
      kind: 'text',
      key,
      style: style.id,
      from: role.from,
      on,
      align: node.tags.includes('centre') ? 'centre' : node.tags.includes('right') ? 'right' : 'left',
      valign: node.tags.includes('end') ? 'bottom' : node.tags.includes('mid') ? 'centre' : 'top',
      colour: node.fill && isColour(node.fill) ? node.fill : node.fill === 'lead' ? 'auto-lead' : undefined,
    },
    `${KEYS[node.part]}-${node.n}${node.sfx ?? ''}`,
  )
}

function startStyle(node: Extract<Node, { type: 'part' }>): string {
  const role = ROLE[node.part]
  const asked = node.tags.find((tag) => /^\d+$/.test(tag))
  if (!asked) return role.from
  const prefix = role.family === 'title' ? 'h' : role.family === 'reading' ? 'read' : role.family === 'label' ? 'label' : Number(asked) >= 90 && asked !== '96' ? 'giant' : 'fig'
  return typeStyle(`${prefix}-${asked}`) ? `${prefix}-${asked}` : role.from
}

type StackItem = { child: Extract<Node, { type: 'part' }>; text: string; style?: TypeStyle; height: number }

/** Packs words at their natural height, stepping the largest down until the group fits. */
function placeStack(ctx: Context, node: Extract<Node, { type: 'group' }>, rect: Rect, on: string, beside: Extract<Node, { type: 'group' }>[] = []) {
  const small = ctx.gap * (ctx.strip ? 0.5 : 0.7)
  const itemsOf = (group: Extract<Node, { type: 'group' }>) => group.children.flatMap((child): StackItem[] => {
    if (child.type === 'group') return []
    if (child.part in ROLE) {
      const text = ctx.copy[keyOf(child)] ?? ''
      return [{ child, text, style: typeStyle(startStyle(child))!, height: 0 }]
    }
    return [{ child, text: '', style: undefined, height: child.part === 'k' ? 4 : child.part === '_' ? small * child.weight : child.part === 'l' ? ctx.margin * (ctx.size.medium === 'print' ? 0.8 : 1.3) : ctx.margin * 1.1 * child.weight }]
  })
  // Columns side by side are worked out together: the longest words set the size for each line.
  const columns = (beside.length ? beside : [node]).map(itemsOf)
  const own = Math.max(0, beside.indexOf(node))
  const items = columns[own]
  const heightOf = (item: StackItem): number => {
    if (columns.length > 1) return Math.max(...columns.map((column) => tall(column[items.indexOf(item)])))
    return tall(item)
  }
  const tall = (item: StackItem) => {
    if (!item.style) return item.height
    return item.text.trim() ? textHeight(item.text, item.style, stylePx(item.style, ctx.size), rect.w) : 0
  }
  const total = () => {
    const heights = items.map(heightOf).filter((h) => h > 0)
    return heights.reduce((sum, h) => sum + h, 0) + small * Math.max(0, heights.length - 1)
  }
  const smallest = (i: number) => columns.map((column) => column[i].style!).sort((a, b) => stylePx(a, ctx.size) - stylePx(b, ctx.size))[0]
  for (const item of columns.flat()) if (item.style) item.style = fitStyle(item.text, item.style.id, ctx.size, rect.w, Infinity, ROLE[item.child.part].least)
  items.forEach((item, i) => { if (item.style) { const style = smallest(i); columns.forEach((column) => { column[i].style = style }) } })
  for (let guard = 0; total() > rect.h && guard < 40; guard += 1) {
    const able = items
      .filter((item) => item.style && item.text.trim() && stepDown(item.style, ROLE[item.child.part].least))
      .sort((a, b) => stylePx(b.style!, ctx.size) - stylePx(a.style!, ctx.size))
    if (able.length === 0) break
    const style = stepDown(able[0].style!, ROLE[able[0].child.part].least)
    columns.forEach((column) => { column[items.indexOf(able[0])].style = style })
  }
  const spare = Math.max(0, rect.h - total())
  let y = rect.y + (node.tags.includes('end') ? spare : node.tags.includes('mid') ? spare / 2 : 0)
  const outer = ctx.run
  for (const item of items) {
    const h = heightOf(item)
    ctx.run = item.child.run ?? outer
    if (item.style) {
      const tags = [...item.child.tags, ...node.tags.filter((tag) => tag === 'centre' || tag === 'right')]
      placeText(ctx, { ...item.child, tags: tags.filter((tag) => tag !== 'end' && tag !== 'mid') }, { ...rect, y, h }, on, item.style)
    } else if (item.child.part !== '_') placePart(ctx, item.child, { ...rect, y, h, w: item.child.part === 'i' ? h : rect.w }, on)
    if (h > 0) y += h + small
  }
  ctx.run = outer
}

const PART_KIND: Record<string, BlockKind> = { p: 'photo', m: 'motif', i: 'icon', d: 'data', l: 'logo', k: 'line', r: 'qr' }

function placePart(ctx: Context, node: Extract<Node, { type: 'part' }>, rect: Rect, on: string) {
  if (node.part === '_') return
  if (node.part in ROLE) return placeText(ctx, node, rect, on)
  const kind = PART_KIND[node.part]
  if (!kind) return
  const n = `${node.n}${node.sfx ?? ''}`
  const [first, ...rest] = node.tags
  const count = Number(rest.find((tag) => /^\d+$/.test(tag))) || undefined
  const mirror = node.tags.includes('flip')
  const base = { kind, on, mirror }
  if (kind === 'photo') {
    const treatment = node.tags.includes('blue') ? 'duotone' : node.tags.includes('grey') ? 'monochrome' : undefined
    const shape = first && !['blue', 'grey', 'flip'].includes(first) ? first : undefined
    put(ctx, rect, { ...base, slot: (node.n ?? 1) - 1, shape, treatment }, `photo-${n}`)
  } else if (kind === 'data') {
    const key = keyOf(node)
    if (ctx.copy[key]?.trim()) put(ctx, rect, { ...base, key, data: first ?? 'bars', lead: count ?? 0 }, `data-${n}`)
  } else if (kind === 'qr') {
    const side = Math.min(rect.w, rect.h)
    put(ctx, { x: rect.x, y: rect.y + (rect.h - side), w: side, h: side }, { ...base, key: 'link' }, `qr-${n}`)
  } else if (kind === 'icon') {
    const side = Math.min(rect.w, rect.h)
    put(ctx, { ...rect, w: side, h: side }, { ...base, icon: first ?? 'house', colour: node.fill && isColour(node.fill) ? node.fill : undefined }, `icon-${n}`)
  } else if (kind === 'line') put(ctx, { ...rect, h: Math.min(rect.h, 4) }, { ...base, colour: node.fill }, `line-${n}`)
  else if (kind === 'logo') {
    const h = Math.min(rect.h, ctx.margin * (ctx.size.medium === 'print' ? 0.8 : 1.3))
    put(ctx, { ...rect, y: rect.y + rect.h - h, h, w: Math.min(rect.w, h * 4.2) }, { ...base }, `logo-${n}`)
  } else put(ctx, rect, { ...base, motif: first ?? 'window', count }, `motif-${n}`)
}

/** Splits the space by weight, but small words always get the height they need. */
function shareOut(ctx: Context, children: Node[], room: number, width: number): number[] {
  // In a strip, words take just the height they need and the chart, photo or columns get the rest.
  const natural = ctx.strip && children.some((child) => child.type === 'group' || !(child.part in ROLE) && child.part !== 'k')
  const need = children.map((child) => {
    if (!width || child.type !== 'part' || !(child.part in ROLE)) return 0
    const { family, least } = ROLE[child.part]
    const text = ctx.copy[keyOf(child)] ?? ''
    if (natural) {
      if (!text.trim()) return 0.01
      const style = fitStyle(text, startStyle(child), ctx.size, width, room * 0.45, least)
      return textHeight(text, style, stylePx(style, ctx.size), width) * 1.03
    }
    if ((family !== 'reading' && family !== 'label') || !text.trim()) return 0
    const style = fitStyle(text, startStyle(child), ctx.size, width, 0, least)
    return textHeight(text, style, stylePx(style, ctx.size), width) * 1.03
  })
  const held = new Set<number>(natural ? need.flatMap((n, i) => (n > 0 ? [i] : [])) : [])
  for (;;) {
    const taken = [...held].reduce((sum, i) => sum + need[i], 0)
    const total = children.reduce((sum, child, i) => sum + (held.has(i) ? 0 : child.weight), 0) || 1
    const shares = children.map((child, i) => (held.has(i) ? need[i] : ((room - taken) * child.weight) / total))
    const short = shares.findIndex((share, i) => !held.has(i) && need[i] > share && taken + need[i] < room * 0.75)
    if (short < 0) return shares
    held.add(short)
  }
}

function place(ctx: Context, node: Node, rect: Rect, on: string, inside: boolean) {
  const outer = ctx.run
  ctx.run = node.run ?? outer
  placeNode(ctx, node, rect, on, inside)
  ctx.run = outer
}

function placeNode(ctx: Context, node: Node, rect: Rect, on: string, inside: boolean) {
  const panelId = `panel-${node.panel}${node.sfx ?? ''}`
  if (node.type === 'part') {
    if (node.fill && !(node.part in ROLE) && node.part !== 'i' && node.part !== 'k') {
      const hex = panelHex(node.fill, ctx.surface)
      put(ctx, rect, { kind: 'panel', fill: node.fill }, panelId)
      placePart(ctx, node, rect, hex)
    } else placePart(ctx, node, rect, on)
    return
  }
  let ground = on
  if (node.fill) {
    put(ctx, rect, { kind: 'panel', fill: node.fill }, panelId)
    ground = panelHex(node.fill, ctx.surface) || on
  }
  let box = rect
  if (node.pad === 'full') {
    // A group that starts at the head of the page leaves room for the running title.
    const head = rect.y < 1 && !inside ? ctx.top : 0
    const slim = Math.min(1, rect.w / (ctx.margin * 6), ctx.strip ? 1 : rect.h / (ctx.margin * 4))
    const m = ctx.margin * Math.max(0.5, slim)
    const v = ctx.strip ? Math.min(ctx.margin * 0.72, rect.h * 0.15) : m
    // Stories keep clear of the account name above and the reply bar below.
    const story = ctx.size.id === 'story' && !inside
    const top = head + (story && rect.y < 1 ? 170 : 0)
    const foot = story && rect.y + rect.h > ctx.size.height - 1 ? 230 : 0
    box = { x: rect.x + m, y: rect.y + v + top, w: rect.w - m * 2, h: rect.h - v * 2 - top - foot }
  } else if (node.dir === 'S' && node.fill) {
    const m = ctx.margin * 0.5
    box = { x: rect.x + m, y: rect.y + m, w: rect.w - m * 2, h: rect.h - m * 2 }
  }
  if (node.dir === 'S') return placeStack(ctx, node, box, ground)
  if (node.dir === 'O') return node.children.forEach((child) => place(ctx, child, box, ground, inside || node.pad === 'full'))
  const wide = ctx.size.width > ctx.size.height * 1.15
  const turned = ctx.narrow && (node.children.length > 2 || node.children.some((child) => child.type === 'group' || 'pdmrl'.includes(child.part)))
  const across = !turned && (node.dir === 'H' || (node.dir === 'F' && wide))
  const gap = node.pad === 'none' ? 0 : ctx.gap * (ctx.strip && !across ? 0.7 : 1)
  const twins = ctx.even && across && node.children.length > 1 && node.children.every((child) => child.type === 'group' && child.dir === 'S' && !child.fill && signature(child) === signature(node.children[0])) ? (node.children as Extract<Node, { type: 'group' }>[]) : undefined
  const children = node.dir === 'F' && node.tags.includes('turn') && wide ? [...node.children].reverse() : node.children
  const room = (across ? box.w : box.h) - gap * (children.length - 1)
  const shares = shareOut(ctx, children, room, across ? 0 : box.w)
  let at = across ? box.x : box.y
  for (const [i, child] of children.entries()) {
    const share = shares[i]
    if (twins) {
      const outer = ctx.run
      ctx.run = child.run ?? outer
      placeStack(ctx, child as Extract<Node, { type: 'group' }>, { ...box, x: at, w: share }, ground, twins)
      ctx.run = outer
    } else place(ctx, child, across ? { ...box, x: at, w: share } : { ...box, y: at, h: share }, ground, inside || node.pad === 'full')
    at += share + gap
  }
}

/** Works out every part of a recipe, for a whole page or for the part of it given by `rect`. */
export function composeBlocks(recipe: string, size: SizeSpec, surface: Surface, copy: Record<string, string>, report: boolean, { repeats, rect, prefix = '' }: { repeats?: Repeats; rect?: Rect; prefix?: string } = {}): Block[] {
  const page = size.width > size.height * 1.3 ? size.height : size.width
  const margin = size.medium === 'print' ? page * 0.07 : 64 * Math.max(0.6, Math.min(size.width, size.height * 1.4) / 1080)
  const ctx: Context = { size, surface, copy, margin, gap: margin * 0.5, top: report ? 30 : 0, blocks: [], strip: Boolean(prefix), narrow: Boolean(prefix && rect && rect.w < size.width * 0.75 && rect.w < rect.h * 1.25), even: Boolean(prefix) || Object.keys(repeats ?? {}).length > 0 }
  const root = grown(recipe, repeats, size.width > size.height * 1.15).root
  if (root.type === 'group') place(ctx, root, rect ?? { x: 0, y: 0, w: size.width, h: size.height }, ground(surface), false)
  // Rows and columns are counted off, so one of them can lead and the lead can move along.
  const rows = new Map<string, string[]>()
  for (const { run } of ctx.blocks) if (run && !rows.get(run.g)?.includes(run.key)) rows.set(run.g, [...(rows.get(run.g) ?? []), run.key])
  for (const block of ctx.blocks) if (block.run) block.run = { ...block.run, i: rows.get(block.run.g)!.indexOf(block.run.key), n: rows.get(block.run.g)!.length }
  if (prefix) for (const block of ctx.blocks) {
    block.id = prefix + block.id
    if (block.key) block.key = prefix + block.key
    if (block.run) block.run.g = prefix + block.run.g
  }
  return ctx.blocks
}

/** The rows and columns set for one component, or for the layout itself. */
export const repeatsFor = (repeats: Repeats | undefined, prefix = ''): Repeats =>
  Object.fromEntries(Object.entries(repeats ?? {}).flatMap(([path, order]) => (path.startsWith(`${prefix}r.`) ? [[path.slice(prefix.length), order]] : [])))

/** The words of one component, under the names its recipe uses. */
export const copyFor = (copy: Record<string, string>, prefix: string): Record<string, string> =>
  prefix ? Object.fromEntries(Object.entries(copy).flatMap(([key, text]) => (key.startsWith(prefix) ? [[key.slice(prefix.length), text]] : []))) : copy

export const recipeWithGround = (section: Section) => (section.fill ? `(${section.recipe})@${section.fill}` : section.recipe)

/** The page as it stands: the layout's own parts with any changes, then anything added. */
export function blocksOf(template: TemplateDef, doc: StudioDoc, size: SizeSpec): Block[] {
  const edits = doc.layout.blocks ?? {}
  const report = template.category === 'report'
  const px = (box: BlockBox): Rect => ({ x: (box.x / 100) * size.width, y: (box.y / 100) * size.height, w: (box.w / 100) * size.width, h: (box.h / 100) * size.height })
  const own = template.blocks ? composeBlocks(toneRecipe(template.blocks, doc.layout.tone, doc.surface), size, doc.surface, doc.copy, report, { repeats: repeatsFor(doc.layout.repeats), rect: px(contentBox(template, doc.layout)) }) : []
  const { boxes } = planOf(template, doc.layout)
  doc.layout.sections?.forEach((section) => {
    const prefix = `${section.id}.`
    own.push(...composeBlocks(recipeWithGround(section), size, doc.surface, copyFor(doc.copy, prefix), report, { repeats: repeatsFor(doc.layout.repeats, prefix), rect: px(boxes[section.id]), prefix }))
  })
  const merged: Block[] = []
  own.forEach((block, i) => {
    const edit = edits[block.id]
    if (edit?.gone) return
    const box = edit?.at?.[doc.sizeId]
    const next = { ...block, z: i, ...clean(edit), ...box }
    // A box that has been resized fits its words again, unless a size was chosen for it.
    if (box && next.kind === 'text' && !edit?.style) {
      next.style = fitStyle(blockText(next, doc.copy), next.from ?? 'read-18', size, (next.w / 100) * size.width, (next.h / 100) * size.height).id
    }
    merged.push(next)
  })
  let n = own.length
  for (const [id, edit] of Object.entries(edits)) {
    if (!edit.added || edit.gone) continue
    merged.push({ x: 10, y: 10, w: 40, h: 20, kind: 'panel', z: 1000 + n++, ...clean(edit), id, added: true, ...edit.at?.[doc.sizeId] } as Block)
  }
  return toneBlocks(merged.sort((a, b) => (a.z ?? 0) - (b.z ?? 0)), doc.layout.tone, doc.copy)
}

function clean(edit: BlockEdit | undefined): Partial<Block> {
  if (!edit) return {}
  const { at: _at, gone: _gone, ...rest } = edit
  return rest
}

export function blockText(block: Block, copy: Record<string, string>): string {
  return block.key ? (copy[block.key] ?? '') : ''
}

/** Black or white words, whichever reads best on what is behind them. */
export function blockInk(block: Block, surface: Surface): string {
  const behind = panelHex(block.fill, surface) || block.on || ground(surface)
  const tone = block.colour === 'auto-lead' || !block.colour ? toneOn(block.tone, behind, true) : undefined
  if (tone) return colourHex(tone)
  if (block.colour === 'auto-lead') {
    const dark = inkFor(behind) === colourHex('white')
    return dark ? (behind === colourHex('basalt') ? colourHex('cobalt-light') : colourHex('white')) : colourHex('cobalt')
  }
  return colourHex(block.colour) || inkFor(behind)
}

export const newId = (kind: string) => `x-${kind}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

/** Saves a move or resize for this page size only, and anything else for every size. */
export function editBlock(edits: Record<string, BlockEdit>, id: string, partial: Partial<Block>, sizeId: string): Record<string, BlockEdit> {
  const { x, y, w, h, ...rest } = partial
  const box = Object.fromEntries(Object.entries({ x, y, w, h }).filter(([, value]) => value != null)) as Partial<BlockBox>
  const current = edits[id] ?? {}
  const edit: BlockEdit = { ...current, ...rest }
  if (Object.keys(box).length > 0) edit.at = { ...current.at, [sizeId]: { ...(current.at?.[sizeId] as BlockBox), ...box } }
  return { ...edits, [id]: edit }
}

export function removeBlock(edits: Record<string, BlockEdit>, id: string): Record<string, BlockEdit> {
  if (!edits[id]?.added) return { ...edits, [id]: { ...edits[id], gone: true } }
  const { [id]: _gone, ...rest } = edits
  return rest
}

/** Drops anything from a file that this version cannot draw. */
export function normaliseBlocks(value: unknown): Record<string, BlockEdit> {
  if (!value || typeof value !== 'object') return {}
  return Object.fromEntries(
    Object.entries(value as Record<string, BlockEdit>)
      .filter(([, edit]) => edit && typeof edit === 'object')
      .map(([id, edit]) => [id, { ...edit }]),
  )
}

export const KIND_LABELS: Record<BlockKind, string> = {
  text: 'Copy', photo: 'Photo', panel: 'Colour panel', motif: 'Brand shape', icon: 'Icon', data: 'Data', logo: 'Logo', line: 'Line', qr: 'QR code',
}
