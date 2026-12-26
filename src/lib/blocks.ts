import { colourHex, inkFor, isColour, isHeadingFont, stylePx, TYPE_STYLES, typeStyle, type TypeStyle } from '../data/brandKit'
import { countLines, widestWord } from './fit'
import { ground, isLight } from './brand'
import type { Block, BlockBox, BlockEdit, BlockKind, SizeSpec, StudioDoc, Surface, TemplateDef } from '../types'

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

type Options = { tags: string[]; fill?: string }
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

/** The copy fields a recipe needs, in reading order. */
export function recipeKeys(recipe: string): { part: string; key: string; label: string }[] {
  const counts: Record<string, number> = {}
  const out: { part: string; key: string; label: string }[] = []
  const walk = (node: Node) => {
    if (node.type === 'group') return node.children.forEach(walk)
    const name = KEYS[node.part]
    if (!name) return
    const n = (counts[name] = (counts[name] ?? 0) + 1)
    out.push({ part: node.part, key: n === 1 ? name : `${name}${n}`, label: n === 1 ? COPY_LABELS[name] : `${COPY_LABELS[name]} ${n}` })
  }
  walk(parseRecipe(recipe))
  return out
}

export function countPhotos(recipe: string): number {
  let count = 0
  const walk = (node: Node): void => (node.type === 'group' ? node.children.forEach(walk) : void (count += node.part === 'p' ? 1 : 0))
  walk(parseRecipe(recipe))
  return count
}

/** Panel colours that hold their job on every ground. */
export function panelHex(fill: string | undefined, surface: Surface): string {
  if (!fill) return ''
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
  counts: Record<string, number>
  keys: Map<Node, string>
  blocks: Block[]
  hidden: Set<string>
}

const next = (ctx: Context, name: string) => (ctx.counts[name] = (ctx.counts[name] ?? 0) + 1)

function put(ctx: Context, rect: Rect, block: Omit<Block, 'id' | 'x' | 'y' | 'w' | 'h'>, id: string) {
  ctx.blocks.push({
    ...block,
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
  const name = KEYS[node.part]
  const n = next(ctx, name)
  const key = n === 1 ? name : `${name}${n}`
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
    `${name}-${n}`,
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
function placeStack(ctx: Context, node: Extract<Node, { type: 'group' }>, rect: Rect, on: string) {
  const counts = { ...ctx.counts }
  const small = ctx.gap * 0.7
  const items = node.children.flatMap((child): StackItem[] => {
    if (child.type === 'group') return []
    if (child.part in ROLE) {
      const name = KEYS[child.part]
      const n = (counts[name] = (counts[name] ?? 0) + 1)
      const text = ctx.copy[n === 1 ? name : `${name}${n}`] ?? ''
      return [{ child, text, style: typeStyle(startStyle(child))!, height: 0 }]
    }
    return [{ child, text: '', style: undefined, height: child.part === 'k' ? 4 : child.part === '_' ? small * child.weight : child.part === 'l' ? ctx.margin * (ctx.size.medium === 'print' ? 0.8 : 1.3) : ctx.margin * 1.1 * child.weight }]
  })
  const heightOf = (item: StackItem) => {
    if (!item.style) return item.height
    return item.text.trim() ? textHeight(item.text, item.style, stylePx(item.style, ctx.size), rect.w) : 0
  }
  const total = () => {
    const heights = items.map(heightOf).filter((h) => h > 0)
    return heights.reduce((sum, h) => sum + h, 0) + small * Math.max(0, heights.length - 1)
  }
  for (const item of items) if (item.style) item.style = fitStyle(item.text, item.style.id, ctx.size, rect.w, Infinity, ROLE[item.child.part].least)
  for (let guard = 0; total() > rect.h && guard < 40; guard += 1) {
    const able = items
      .filter((item) => item.style && item.text.trim() && stepDown(item.style, ROLE[item.child.part].least))
      .sort((a, b) => stylePx(b.style!, ctx.size) - stylePx(a.style!, ctx.size))
    if (able.length === 0) break
    able[0].style = stepDown(able[0].style!, ROLE[able[0].child.part].least)
  }
  const spare = Math.max(0, rect.h - total())
  let y = rect.y + (node.tags.includes('end') ? spare : node.tags.includes('mid') ? spare / 2 : 0)
  for (const item of items) {
    const h = heightOf(item)
    if (item.style) {
      const tags = [...item.child.tags, ...node.tags.filter((tag) => tag === 'centre' || tag === 'right')]
      placeText(ctx, { ...item.child, tags: tags.filter((tag) => tag !== 'end' && tag !== 'mid') }, { ...rect, y, h }, on, item.style)
    } else if (item.child.part !== '_') placePart(ctx, item.child, { ...rect, y, h, w: item.child.part === 'i' ? h : rect.w }, on)
    if (h > 0) y += h + small
  }
}

const PART_KIND: Record<string, BlockKind> = { p: 'photo', m: 'motif', i: 'icon', d: 'data', l: 'logo', k: 'line', r: 'qr' }

function placePart(ctx: Context, node: Extract<Node, { type: 'part' }>, rect: Rect, on: string) {
  if (node.part === '_') return
  if (node.part in ROLE) return placeText(ctx, node, rect, on)
  const kind = PART_KIND[node.part]
  if (!kind) return
  const n = next(ctx, kind)
  const [first, ...rest] = node.tags
  const count = Number(rest.find((tag) => /^\d+$/.test(tag))) || undefined
  const mirror = node.tags.includes('flip')
  const base = { kind, on, mirror }
  if (kind === 'photo') {
    const treatment = node.tags.includes('blue') ? 'duotone' : node.tags.includes('grey') ? 'monochrome' : undefined
    const shape = first && !['blue', 'grey', 'flip'].includes(first) ? first : undefined
    put(ctx, rect, { ...base, slot: n - 1, shape, treatment }, `photo-${n}`)
  } else if (kind === 'data') {
    const key = n === 1 ? 'data' : `data${n}`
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
  const need = children.map((child) => {
    if (!width || child.type !== 'part' || !(child.part in ROLE)) return 0
    const { family, least } = ROLE[child.part]
    const text = ctx.copy[ctx.keys.get(child) ?? ''] ?? ''
    if ((family !== 'reading' && family !== 'label') || !text.trim()) return 0
    const style = fitStyle(text, startStyle(child), ctx.size, width, 0, least)
    return textHeight(text, style, stylePx(style, ctx.size), width) * 1.03
  })
  const held = new Set<number>()
  for (;;) {
    const taken = [...held].reduce((sum, i) => sum + need[i], 0)
    const total = children.reduce((sum, child, i) => sum + (held.has(i) ? 0 : child.weight), 0) || 1
    const shares = children.map((child, i) => (held.has(i) ? need[i] : ((room - taken) * child.weight) / total))
    const short = shares.findIndex((share, i) => !held.has(i) && need[i] > share && taken + need[i] < room * 0.75)
    if (short < 0) return shares
    held.add(short)
  }
}

/** Which words belong to which part, in reading order. */
function nameParts(node: Node, keys: Map<Node, string>, counts: Record<string, number> = {}) {
  if (node.type === 'group') node.children.forEach((child) => nameParts(child, keys, counts))
  else if (node.part in ROLE) {
    const name = KEYS[node.part]
    counts[name] = (counts[name] ?? 0) + 1
    keys.set(node, counts[name] === 1 ? name : `${name}${counts[name]}`)
  }
}

function place(ctx: Context, node: Node, rect: Rect, on: string, inside: boolean) {
  if (node.type === 'part') {
    if (node.fill && !(node.part in ROLE) && node.part !== 'i' && node.part !== 'k') {
      const hex = panelHex(node.fill, ctx.surface)
      put(ctx, rect, { kind: 'panel', fill: node.fill }, `panel-${next(ctx, 'panel')}`)
      placePart(ctx, node, rect, hex)
    } else placePart(ctx, node, rect, on)
    return
  }
  let ground = on
  if (node.fill) {
    put(ctx, rect, { kind: 'panel', fill: node.fill }, `panel-${next(ctx, 'panel')}`)
    ground = panelHex(node.fill, ctx.surface) || on
  }
  let box = rect
  if (node.pad === 'full') {
    // A group that starts at the head of the page leaves room for the running title.
    const head = rect.y < 1 && !inside ? ctx.top : 0
    const slim = Math.min(1, rect.w / (ctx.margin * 6), rect.h / (ctx.margin * 4))
    const m = ctx.margin * Math.max(0.5, slim)
    // Stories keep clear of the account name above and the reply bar below.
    const story = ctx.size.id === 'story' && !inside
    const top = head + (story && rect.y < 1 ? 170 : 0)
    const foot = story && rect.y + rect.h > ctx.size.height - 1 ? 230 : 0
    box = { x: rect.x + m, y: rect.y + m + top, w: rect.w - m * 2, h: rect.h - m * 2 - top - foot }
  } else if (node.dir === 'S' && node.fill) {
    const m = ctx.margin * 0.5
    box = { x: rect.x + m, y: rect.y + m, w: rect.w - m * 2, h: rect.h - m * 2 }
  }
  if (node.dir === 'S') return placeStack(ctx, node, box, ground)
  if (node.dir === 'O') return node.children.forEach((child) => place(ctx, child, box, ground, inside || node.pad === 'full'))
  const wide = ctx.size.width > ctx.size.height * 1.15
  const across = node.dir === 'H' || (node.dir === 'F' && wide)
  const gap = node.pad === 'none' ? 0 : ctx.gap
  const children = node.dir === 'F' && node.tags.includes('turn') && wide ? [...node.children].reverse() : node.children
  const room = (across ? box.w : box.h) - gap * (children.length - 1)
  const shares = shareOut(ctx, children, room, across ? 0 : box.w)
  let at = across ? box.x : box.y
  for (const [i, child] of children.entries()) {
    const share = shares[i]
    place(ctx, child, across ? { ...box, x: at, w: share } : { ...box, y: at, h: share }, ground, inside || node.pad === 'full')
    at += share + gap
  }
}

/** Works out every part of a recipe for one page. */
export function composeBlocks(recipe: string, size: SizeSpec, surface: Surface, copy: Record<string, string>, report: boolean): Block[] {
  const page = size.width > size.height * 1.3 ? size.height : size.width
  const margin = size.medium === 'print' ? page * 0.07 : 64 * Math.max(0.6, Math.min(size.width, size.height * 1.4) / 1080)
  const ctx: Context = { size, surface, copy, margin, gap: margin * 0.5, top: report ? 30 : 0, counts: {}, keys: new Map(), blocks: [], hidden: new Set() }
  const root = parseRecipe(recipe)
  nameParts(root, ctx.keys)
  if (root.type === 'group') place(ctx, root, { x: 0, y: 0, w: size.width, h: size.height }, ground(surface), false)
  return ctx.blocks
}

/** The page as it stands: the layout's own parts with any changes, then anything added. */
export function blocksOf(template: TemplateDef, doc: StudioDoc, size: SizeSpec): Block[] {
  const edits = doc.layout.blocks ?? {}
  const own = template.blocks ? composeBlocks(template.blocks, size, doc.surface, doc.copy, template.category === 'report') : []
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
  return merged.sort((a, b) => (a.z ?? 0) - (b.z ?? 0))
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
