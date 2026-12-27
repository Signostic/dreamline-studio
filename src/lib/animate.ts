import { rollsOf, type Roll } from './rolls'
import type { Motion, MotionEffect, MotionOrder } from '../types'
import { COLOUR } from './brand'
import { easeOf } from './easing'
import { EXITS, kept, MOVES, onLayer, OPENINGS, show, slope, type Box, type State, type Unit } from './effects'
import { isLive, paintLive } from './live'
import { CLEAR, EFFECTS_FOR, effectSpec, isEndless, lookSpec } from './motion'
import type { LivePiece, PathPiece, Piece, Scene, ScenePart, TextPiece } from './scene'

/** Draws one page of a film at any moment, in seconds from its start. */
export type Shot = { scene: Scene; seconds: number; loops: boolean; clears: boolean; cut: string; roll?: Roll; draw: (ctx: CanvasRenderingContext2D, t: number) => void }

type Timing = { effect: MotionEffect; at: number }

const clamp = (n: number) => Math.min(1, Math.max(0, n))
/** Arrives fast and settles, with no bounce. */
const settle = (n: number) => 1 - (1 - clamp(n)) ** 4
const both = (n: number) => { const p = clamp(n); return p < 0.5 ? 8 * p ** 4 : 1 - 8 * (1 - p) ** 4 }
const PACE = { calm: 1.4, steady: 1, quick: 0.68 }

/** Models are put together piece by piece, in the order they were painted, so nothing shows through. */
const MODELS = ['door', 'terraces', 'streetscape', 'skyline', 'balconies', 'section', 'elevation', 'street', 'plan', 'masterplan', 'blocks', 'wood', 'slab']
const UPRIGHT = ['steps', 'louvres', 'battens', 'timber']
const FLOORS = ['storeys', 'corner', 'towers', 'apartments', 'scaffold', 'steel', 'crane', 'brick', 'facade', 'exploded']
const BANDS = ['blades', 'horizon']
const OPENS = ['window', 'shadow', 'pair']
const BLEEDS = ['parcels', 'pattern', 'blocks', 'lights', 'contours', 'logos', 'logoweave', 'wood', 'slab', 'rings', 'herringbone', 'battens', 'brick', 'concrete', 'rebar', 'terrazzo', 'hexes', 'folds', 'facade', 'grid', 'blades', 'city', 'masterplan']
const SIDEWAYS = ['columns', 'split', 'line', 'slope']

function paint(ctx: CanvasRenderingContext2D, from: Piece, fill?: string) {
  const live = from.live
  if (!live) return stamp(ctx, from, fill)
  ctx.save()
  ctx.globalAlpha *= live.alpha
  ctx.translate(live.x, live.y + live.dy)
  ctx.scale(live.scale, live.scale)
  ctx.translate(-live.x, -live.y)
  const { fill: colour } = live
  stamp(ctx, !colour ? from : from.type === 'path' ? { ...from, ...(from.fill ? { fill: colour } : { stroke: colour }) } : from.type === 'image' || from.type === 'live' ? from : { ...from, fill: colour, ...(from.type === 'rect' && live.h ? { h: live.h } : {}) }, fill)
  ctx.restore()
}

function stamp(ctx: CanvasRenderingContext2D, piece: Piece, fill?: string) {
  if (piece.type === 'text') {
    ctx.font = piece.font
    ctx.letterSpacing = piece.spacing
    ctx.fillStyle = piece.fill
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    if (piece.turn) {
      ctx.save()
      ctx.translate(piece.x + piece.w * 0.78, piece.y + piece.h)
      ctx.rotate(-Math.PI / 2)
      ctx.fillText(piece.text, 0, 0)
      ctx.restore()
    } else if (piece.chars) for (const { c, x, w } of piece.chars) ctx.fillText(c, /\d/.test(c) ? x + (w - ctx.measureText(c).width) / 2 : x, piece.base)
    else ctx.fillText(piece.text, piece.x, piece.base)
  } else if (piece.type === 'rect') {
    ctx.fillStyle = fill ?? piece.fill
    if (piece.stripe) for (let y = 0; y < piece.h - 0.1; y += piece.stripe) ctx.fillRect(piece.x, piece.y + y, piece.w, Math.min(piece.stripe / 2, piece.h - y))
    else ctx.fillRect(piece.x, piece.y, piece.w, piece.h)
  } else if (piece.type === 'path') {
    const m = piece.matrix
    ctx.save()
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f)
    if (piece.fill) {
      ctx.fillStyle = fill ?? piece.fill
      ctx.fill(piece.path)
    }
    if (piece.stroke) strokePath(ctx, piece, fill ?? piece.stroke, piece.width)
    ctx.restore()
  } else if (piece.type === 'live') {
    ctx.save()
    ctx.translate(piece.x, piece.y)
    ctx.scale(piece.w / piece.args.w, piece.h / piece.args.h)
    paintLive(ctx, piece.args, piece.now ?? 0)
    ctx.restore()
  } else ctx.drawImage(piece.image, piece.x, piece.y, piece.w, piece.h)
}

function strokePath(ctx: CanvasRenderingContext2D, piece: PathPiece, colour: string, width: number, shown?: number) {
  ctx.strokeStyle = colour
  ctx.lineWidth = width
  ctx.lineCap = shown == null ? piece.cap : 'butt'
  ctx.lineJoin = piece.join
  ctx.setLineDash(shown == null ? piece.dash : [piece.length * shown, piece.length + 1])
  ctx.stroke(piece.path)
  ctx.setLineDash([])
}

/** The same number, part of the way there, with its commas and signs kept. */
function countTo(text: string, p: number): string {
  const digits = text.match(/\d[\d,]*(\.\d+)?/)?.[0] ?? ''
  const value = Number(digits.replace(/,/g, ''))
  if (value < 10 || p >= 1) return text
  const places = digits.split('.')[1]?.length ?? 0
  const now = (value * p).toLocaleString('en-AU', { minimumFractionDigits: places, maximumFractionDigits: places, useGrouping: digits.includes(',') })
  return text.replace(digits, now)
}

/** What each kind of part does under the look chosen for the page. */
function effectFor(part: ScenePart, motion: Motion, facts: { numeric: boolean; biggest: boolean; listed: boolean }): MotionEffect {
  const effect = pickEffect(part, motion, facts)
  // One that moves by itself is a single picture, so there are no pieces to bring in one by one.
  return isLive(part.make) && !motion.parts[part.id]?.effect && effectSpec(effect)?.group === 'Drawings' ? 'wipe' : effect
}

function pickEffect(part: ScenePart, motion: Motion, facts: { numeric: boolean; biggest: boolean; listed: boolean }): MotionEffect {
  const own = motion.parts[part.id]?.effect
  if (own) return own
  const { look } = motion
  const { kind } = part
  const plan = lookSpec(look).plan
  if (plan && part.id !== 'page') {
    const quiet = plan.text === 'still'
    const big = facts.biggest && plan.big ? plan.big : plan.text
    const wish = kind === 'text' ? (facts.numeric && !quiet && big !== 'roll' ? 'count' : big)
      : kind === 'photo' ? plan.photo
        : kind === 'panel' ? (plan.panel ?? 'still')
          : kind === 'data' ? (plan.data ?? 'build')
            : kind === 'icon' ? (plan.icon ?? plan.motif)
              : kind === 'motif' ? plan.motif
                : kind === 'logo' ? (plan.logo ?? 'fade') : quiet ? 'still' : kind === 'line' ? 'sweep' : 'fade'
    return EFFECTS_FOR[kind]?.includes(wish) ? wish : 'fade'
  }
  if (look === 'drift' || kind === 'page') return 'still'
  if (look === 'ticker') return facts.biggest ? 'ticker' : 'still'
  if (kind === 'text') {
    // Beside a list, the words around it stay lit and only the list takes turns.
    if (look === 'turns') return facts.listed ? 'rise' : 'turns'
    if (facts.numeric) return 'count'
    if (look === 'words') return 'words'
    if (look === 'typed') return facts.biggest ? 'type' : 'rise'
    return look === 'slide' ? 'slide' : 'rise'
  }
  if (kind === 'data') return look === 'turns' ? 'turns' : 'build'
  if (look === 'slide' && EFFECTS_FOR[kind]?.includes('slide')) return 'slide'
  if (kind === 'panel') return 'still'
  if (kind === 'motif') return look === 'lights' ? 'lights' : look === 'draw' ? 'draw' : 'build'
  if (kind === 'icon') return 'draw'
  return 'wipe'
}

const pen = document.createElement('canvas').getContext('2d')!

export function makeShot(scene: Scene, motion: Motion): Shot {
  const { width: W, height: H, pieces } = scene
  const seconds = motion.seconds
  const endless = isEndless(motion.look)
  const plan = lookSpec(motion.look).plan
  const clears = motion.ending === 'loop' && !endless
  const partOf = new Map(scene.parts.map((part) => [part.id, part]))
  const inPart = new Map(scene.parts.map((part) => [part.id, pieces.filter((piece) => piece.part === part.id)]))
  const wordsOf = (id: string) => (inPart.get(id) ?? []).filter((piece): piece is TextPiece => piece.type === 'text')
  const height = (id: string) => Math.max(0, ...wordsOf(id).map((word) => word.h))
  const texts = scene.parts.filter((part) => part.kind === 'text')
  const biggest = [...texts].sort((a, b) => height(b.id) - height(a.id))[0]?.id

  // Colour and pictures lead, then the words in reading order, and the logo signs off.
  const visual = scene.parts.filter((part) => !['text', 'data', 'logo', 'qr', 'line', 'page', 'panel'].includes(part.kind))
  const said = scene.parts.filter((part) => ['text', 'data', 'line', 'qr'].includes(part.kind)).sort((a, b) => a.y - b.y || a.x - b.x)
  const timing = new Map<string, Timing>()
  const wordsFirst = plan?.first === 'words' || motion.look === 'typed' || motion.look === 'words' || visual.length === 0
  const listed = scene.parts.some((part) => part.kind === 'data')
  const facts = (part: ScenePart) => ({ listed, biggest: part.id === biggest, numeric: wordsOf(part.id).length === 1 && Boolean(wordsOf(part.id)[0].numeric) && Number(wordsOf(part.id)[0].text.replace(/[^\d.]/g, '')) >= 10 })
  const runTime = (part: ScenePart, effect: MotionEffect) => {
    const words = wordsOf(part.id)
    const spec = effectSpec(effect)
    const set = motion.parts[part.id]
    if (spec?.time) {
      const by = set?.by ?? (part.kind === 'text' ? spec.by : spec.split)
      const count = by === 'letter' ? words.reduce((sum, word) => sum + word.text.length, 0) : by === 'word' ? words.length : by === 'line' ? new Set(words.map((word) => word.line)).size : by === 'piece' ? (inPart.get(part.id)?.length ?? 1) : 1
      return Math.min(1.5, (spec.gap ?? 0) * count) * ((set?.gap ?? 100) / 100) + spec.time * 0.3 * ((set?.time ?? 100) / 100)
    }
    if (effect === 'type') return Math.min(2.2, 0.045 * words.reduce((sum, word) => sum + word.text.length + 1, 0))
    if (effect === 'words') return Math.min(1.8, 0.13 * words.length)
    if (effect === 'count') return 0.5
    if (part.kind === 'data') return 0.9
    if (effect === 'rise') return 0.12 + 0.08 * new Set(words.map((word) => word.line)).size
    return 0.2
  }
  let at = 0.05
  const book = (part: ScenePart, start: number) => {
    const effect = effectFor(part, motion, facts(part))
    timing.set(part.id, { effect, at: start })
    return runTime(part, effect)
  }
  for (const part of scene.parts) if (part.kind === 'panel' || part.id === 'page') book(part, part.id === 'page' ? 0 : 0.05)
  const showVisual = () => { visual.forEach((part, i) => book(part, at + i * 0.18)); if (visual.length) at += 0.45 + visual.length * 0.12 }
  const say = () => { for (const part of said) at += book(part, at) + 0.12 }
  if (motion.look === 'window') at = 0.55
  if (motion.look === 'slide') at = 0.4
  if (wordsFirst) { say(); showVisual() } else { showVisual(); say() }
  for (const part of scene.parts.filter((item) => item.kind === 'logo')) at += book(part, at) + 0.1

  // The pace sets the speed, unless the page would run out of time to be read.
  const last = Math.max(0.6, at + 0.9)
  const room = Math.max(1, seconds * 0.68 - (clears ? CLEAR * 0.5 : 0))
  const speed = Math.min(PACE[motion.pace], room / last)
  for (const [id, item] of timing) item.at = Math.max(0, item.at * speed + (motion.parts[id]?.shift ?? 0))
  const pace = (n: number) => n * speed

  // One line at a time.
  const units: string[] = []
  for (const part of said) {
    if (timing.get(part.id)?.effect !== 'turns') continue
    for (const piece of inPart.get(part.id) ?? []) {
      const key = unitOf(part, piece)
      if (!units.includes(key)) units.push(key)
    }
  }
  const turnsFrom = listed ? pace(1.2) : 0
  const turnSpan = units.length ? Math.max(0.35, (seconds - (clears ? CLEAR : 0) - 1.5 - turnsFrom) / units.length) : 1

  /** Lines of a list share a turn with the marks beside them. */
  function unitOf(part: ScenePart, piece: Piece): string {
    if (part.kind !== 'data') return part.id
    if (SIDEWAYS.includes(part.make ?? '')) return `${part.id}:${Math.round(((piece.x - part.x) / part.w) * 8)}`
    // Each row starts at a mark or word in the first column. Rules across the row do not count.
    const starts = (inPart.get(part.id) ?? []).filter((item) => item.h > 6 && item.x < part.x + part.w * 0.06).sort((a, b) => a.y - b.y)
    const row = starts.filter((item) => item.y - item.h * 0.3 <= piece.y + piece.h / 2).pop() ?? starts[0]
    const first = starts.find((item) => row && Math.abs(item.y - row.y) < row.h * 0.5)
    return `${part.id}:${starts.indexOf(first ?? piece)}`
  }

  const unlit = new Map<string, string>()
  for (const part of scene.parts) {
    if (!part.lit) continue
    const fills = (inPart.get(part.id) ?? []).flatMap((piece) => (piece.type === 'path' && piece.fill && piece.fill !== part.lit ? [piece.fill] : []))
    const most = [...new Set(fills)].sort((a, b) => fills.filter((f) => f === b).length - fills.filter((f) => f === a).length)[0]
    if (most) unlit.set(part.id, most)
  }

  /** Works out how one piece looks at a given moment. Returns nothing while it is out of sight. */
  const draws = pieces.map((piece): ((ctx: CanvasRenderingContext2D, t: number) => void) => {
    const part = partOf.get(piece.part)!
    const { effect, at: start } = timing.get(piece.part) ?? { effect: 'still' as const, at: 0 }
    const own = inPart.get(piece.part)!
    const index = own.indexOf(piece)
    const set = motion.parts[piece.part]
    const time = (n: number) => (pace(n) * (set?.time ?? 100)) / 100
    // Every movement here can be given another easing.
    const eased = set?.ease ?? motion.ease
    const out = eased ? easeOf(eased) : settle
    const inOut = eased ? easeOf(eased) : both
    const keeps = set?.keep ?? (part.kind === 'photo' ? (motion.keep ?? plan?.photoKeep) : undefined)
    const clip = (ctx: CanvasRenderingContext2D) => { for (const path of piece.clips) ctx.clip(path) }

    // Photos ease back slowly for as long as they are on screen.
    const breathe = (ctx: CanvasRenderingContext2D, t: number, box: Box, much: number) => {
      if (keeps === 'none') return
      const to = clamp(t / seconds)
      const round = 0.5 - 0.5 * Math.cos(to * Math.PI * 2)
      const pan = keeps?.startsWith('pan-') ? (endless ? round * 2 - 1 : to * 2 - 1) : 0
      const p = keeps === 'zoom-in' ? (endless ? round : to) * 1.8 : pan || keeps?.startsWith('pan-') ? 1.8 : (endless ? round : 1 - to) * (keeps === 'zoom-out' ? 1.8 : 1)
      const zoom = 1 + much * p
      const far = pan * (zoom - 1) * 0.5
      ctx.translate(box.x + box.w / 2 + (keeps === 'pan-left' ? -far : keeps === 'pan-right' ? far : 0) * box.w, box.y + box.h / 2 - (keeps === 'pan-up' ? far : 0) * box.h)
      ctx.scale(zoom, zoom)
      ctx.translate(-box.x - box.w / 2, -box.y - box.h / 2)
    }
    const plain = (ctx: CanvasRenderingContext2D, t: number, fill?: string) => {
      clip(ctx)
      if (piece.type === 'image' && piece.photo) {
        const edge = new Path2D()
        edge.rect(piece.x, piece.y, piece.w, piece.h)
        ctx.clip(edge)
        breathe(ctx, t, piece, 0.08)
      } else if (part.kind === 'motif' && (BLEEDS.includes(part.make ?? '') || /^(zoom|pan)/.test(keeps ?? ''))) breathe(ctx, t, part, 0.06)
      paint(ctx, piece, fill)
    }
    const away = (e: number): [number, number] => {
      if (part.w > W * 0.8) return [0, (part.y > H * 0.4 ? H - part.y : -part.y - part.h) * (1 - e)]
      return [(part.x + part.w / 2 > W / 2 ? W - part.x : -part.x - part.w) * (1 - e), 0]
    }

    // The newer movements are worked out for a whole group at once, further down.
    if (effect === 'still' || MOVES[effect]) return (ctx, t) => plain(ctx, t)
    if (effect === 'wipe') return (ctx, t) => {
      const p = inOut((t - start) / time(1))
      if (p <= 0) return
      if (p < 1) ctx.clip(slope(part, p))
      plain(ctx, t)
    }
    if (effect === 'slide' && piece.type !== 'text') return (ctx, t) => {
      const e = out((t - start) / time(0.9))
      if (e <= 0) return
      ctx.translate(...away(e))
      plain(ctx, t)
    }

    if (piece.type === 'text') {
      const words = wordsOf(piece.part)
      const n = words.indexOf(piece)
      const rise = (ctx: CanvasRenderingContext2D, t: number, from: number, draw = () => paint(ctx, piece)) => {
        const e = out((t - from) / time(0.75))
        if (e <= 0) return
        clip(ctx)
        if (e !== 1) {
          const mask = new Path2D()
          mask.rect(piece.x - piece.h, piece.y - piece.h * (e > 1 ? 1 : 0.06), piece.w + piece.h * 2, piece.h * (e > 1 ? 2.06 : 1.12))
          ctx.clip(mask)
          ctx.translate(0, (1 - e) * piece.h * 1.15)
        }
        draw()
      }
      const count = (ctx: CanvasRenderingContext2D, t: number, from: number) => {
        const p = out((t - from) / time(1.7))
        const text = countTo(piece.text, p)
        if (text === piece.text) return paint(ctx, piece)
        ctx.font = piece.font
        ctx.letterSpacing = piece.spacing
        const middle = Math.abs(piece.x + piece.w / 2 - part.x - part.w / 2) < 2 && piece.w < part.w * 0.9
        const right = !middle && Math.abs(piece.x + piece.w - part.x - part.w) < 3 && piece.x > part.x + 3
        // Figures of equal width keep their places, so the number does not shake as it climbs.
        const cell = piece.chars?.find(({ c }) => /\d/.test(c))?.w
        const widths = [...text].map((c) => (cell && /\d/.test(c) ? cell : ctx.measureText(c).width))
        const spare = piece.w - (cell ? widths.reduce((sum, w) => sum + w, 0) : ctx.measureText(text).width)
        const left = piece.x + (middle ? spare / 2 : right ? spare : 0)
        let x = left
        const chars = cell ? [...text].map((c, i) => ({ c, x: (x += widths[i]) - widths[i], w: widths[i] })) : undefined
        paint(ctx, { ...piece, text, chars, x: left })
      }
      if (effect === 'turns') {
        const turn = units.indexOf(unitOf(part, piece))
        return (ctx, t) => {
          const from = turnsFrom + turn * turnSpan
          const on = clamp((t - from) / 0.25) * (1 - clamp((t - from - turnSpan) / 0.25))
          const all = clamp((t - turnsFrom - units.length * turnSpan) / 0.4)
          ctx.globalAlpha *= 0.28 + 0.72 * Math.max(on, all, t < 0 ? 1 : 0)
          clip(ctx)
          paint(ctx, piece)
        }
      }
      if (effect === 'type') {
        const before = words.slice(0, n).reduce((sum, word) => sum + word.text.length + 1, 0)
        const total = words.reduce((sum, word) => sum + word.text.length + 1, 0)
        const step = time(Math.min(2.2, 0.045 * total)) / total
        return (ctx, t) => {
          const shown = Math.floor((t - start) / step) - before
          clip(ctx)
          if (shown > 0) paint(ctx, shown >= piece.text.length ? piece : { ...piece, text: piece.text.slice(0, shown), chars: piece.chars?.slice(0, shown) })
          const live = t < start + step * total + 0.9 && ((shown >= 0 && shown <= piece.text.length) || (n === words.length - 1 && shown > piece.text.length) || (n === 0 && shown < 0))
          if (live && (t < start + step * total || Math.floor(t * 2.5) % 2 === 0)) {
            ctx.font = piece.font
            ctx.letterSpacing = piece.spacing
            ctx.fillStyle = piece.fill
            ctx.fillRect(piece.x + ctx.measureText(piece.text.slice(0, Math.max(0, shown))).width + piece.h * 0.04, piece.y + piece.h * 0.14, Math.max(2, piece.h * 0.055), piece.h * 0.72)
          }
        }
      }
      if (effect === 'ticker') {
        const line = words.filter((word) => word.line === piece.line)
        // Each line is drawn once, by its first word.
        if (line[0] !== piece) return () => undefined
        // Every line carries the whole sentence, so it still reads where the page had to wrap it.
        const text = words.map((word) => word.text).join(' ')
        const others = scene.parts.filter((item) => item !== part && item.id !== 'page' && item.y < piece.y + piece.h && item.y + item.h > piece.y)
        const holder = others.filter((item) => item.kind === 'panel' && item.x <= part.x && item.x + item.w >= part.x + part.w).sort((a, b) => a.w - b.w)[0]
        const beside = others.filter((item) => item.kind !== 'panel')
        const left = Math.max(holder?.x ?? 0, ...beside.filter((item) => item.x + item.w <= part.x + 2).map((item) => item.x + item.w))
        const right = Math.min(holder ? holder.x + holder.w : W, ...beside.filter((item) => item.x >= part.x + part.w - 2).map((item) => item.x))
        return (ctx, t) => {
          const band = new Path2D()
          band.rect(left, piece.y - piece.h * 0.1, right - left, piece.h * 1.2)
          ctx.clip(band)
          ctx.font = piece.font
          ctx.letterSpacing = piece.spacing
          ctx.fillStyle = piece.fill
          ctx.textBaseline = 'alphabetic'
          const span = ctx.measureText(text).width + piece.h * 0.55
          // A whole number of laps, so the end of the film meets its start.
          const laps = Math.max(1, Math.round((seconds * W * 0.2) / (span * PACE[motion.pace])))
          const moved = ((t / seconds) * laps * span) % span
          const from = piece.x + (piece.line % 2 ? moved - span / 2 : -moved)
          for (let x = from - Math.ceil((from - left) / span + 1) * span; x < right; x += span) if (x + span > left) ctx.fillText(text, x, piece.base)
        }
      }
      if (effect === 'slide') return (ctx, t) => {
        const e = out((t - start - time(piece.line * 0.08)) / time(0.9))
        if (e <= 0) return
        ctx.translate((part.x + part.w / 2 > W * 0.6 ? W - part.x : -part.x - part.w) * (1 - e), 0)
        clip(ctx)
        paint(ctx, piece)
      }
      if (effect === 'count') {
        return (ctx, t) => rise(ctx, t, start, () => count(ctx, t, start))
      }
      if (effect === 'words') {
        const gap = Math.min(0.13, 1.8 / words.length)
        return (ctx, t) => rise(ctx, t, start + time(n * gap))
      }
      if (part.kind === 'data') {
        const from = start + time(along(part, piece) * 0.9)
        return (ctx, t) => rise(ctx, t, from, () => (piece.numeric ? count(ctx, t, from) : paint(ctx, piece)))
      }
      return (ctx, t) => rise(ctx, t, start + time(piece.line * 0.09))
    }

    if (effect === 'turns') {
      const turn = units.indexOf(unitOf(part, piece))
      return (ctx, t) => {
        const from = turnsFrom + turn * turnSpan
        const on = clamp((t - from) / 0.25) * (1 - clamp((t - from - turnSpan) / 0.25))
        ctx.globalAlpha *= 0.28 + 0.72 * Math.max(on, clamp((t - turnsFrom - units.length * turnSpan) / 0.4))
        plain(ctx, t)
      }
    }

    const grow = (ctx: CanvasRenderingContext2D, x: number, y: number, sx: number, sy: number) => {
      ctx.translate(x, y)
      ctx.scale(sx, sy)
      ctx.translate(-x, -y)
    }

    if (part.kind === 'data') {
      const from = start + time(along(part, piece) * 0.9)
      return (ctx, t) => {
        const e = out((t - from) / time(0.9))
        if (e <= 0) return
        if (piece.type === 'path' && !piece.fill && piece.length > 0) return drawOn(ctx, piece, e)
        clip(ctx)
        if (piece.type === 'path') grow(ctx, piece.x + piece.w / 2, piece.y + piece.h / 2, e, e)
        else if (['columns', 'lights', 'people'].includes(part.make ?? '')) grow(ctx, piece.x, piece.y + piece.h, 1, e)
        else if (['areas', 'quadrant'].includes(part.make ?? '')) grow(ctx, piece.x, piece.y + piece.h, e, e)
        else grow(ctx, piece.x, piece.y, e, 1)
        paint(ctx, piece)
      }
    }

    function drawOn(ctx: CanvasRenderingContext2D, item: PathPiece, e: number, colour = item.stroke) {
      clip(ctx)
      const m = item.matrix
      ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f)
      strokePath(ctx, item, colour, item.width, e >= 1 && item.dash.length === 0 ? undefined : e)
    }

    // Shapes, icons and drawings.
    const make = part.make ?? ''
    const paths = own.length
    const lit = part.lit && (piece.type === 'path' && (piece.fill === part.lit || piece.stroke === part.lit)) && unlit.has(part.id)
    const litPieces = lit ? own.filter((item) => item.type === 'path' && (item.fill === part.lit || item.stroke === part.lit)) : []
    const litAt = (whole: number) => start + time(whole + 0.12 + (litPieces.indexOf(piece as PathPiece) / Math.max(1, litPieces.length)) * Math.min(1.6, litPieces.length * 0.16))
    const fillAt = (t: number, whole: number) => (lit && t < litAt(whole) ? unlit.get(part.id) : undefined)

    if (effect === 'draw' && piece.type === 'path') {
      const from = start + time((index / paths) * 0.7)
      return (ctx, t) => {
        const e = inOut((t - from) / time(1.1))
        if (e <= 0) return
        if (!piece.fill) {
          if (e < 1) return drawOn(ctx, piece, e, fillAt(t, 1.6) ?? piece.stroke)
          return plain(ctx, t, fillAt(t, 1.6))
        }
        const filled = out((t - from - time(0.75)) / time(0.7))
        if (e < 1 || filled < 1) {
          ctx.save()
          clip(ctx)
          if (BLEEDS.includes(make)) breathe(ctx, t, part, 0.06)
          const m = piece.matrix
          ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f)
          strokePath(ctx, piece, fillAt(t, 1.6) ?? piece.fill, Math.max(1.5, Math.min(W, H) * 0.003) / (Math.hypot(m.a, m.b) || 1), e)
          ctx.restore()
        }
        if (filled > 0) {
          if (filled < 1) ctx.clip(slope(piece, filled))
          plain(ctx, t, fillAt(t, 1.6))
        }
      }
    }
    if (effect === 'lights') {
      // The same scatter every time, so a film can be made again exactly.
      const chance = Math.abs((Math.sin((index + 1) * 91.7) * 43758.5453) % 1)
      const from = start + time(chance * 0.9)
      return (ctx, t) => {
        const e = out((t - from) / time(0.45))
        if (e <= 0) return
        if (e !== 1) grow(ctx, piece.x + piece.w / 2, piece.y + piece.h / 2, e, e)
        plain(ctx, t, fillAt(t, 1.35))
      }
    }
    if (MODELS.includes(make)) {
      const from = start + time((index / paths) * 1.1)
      const lift = Math.min(part.w, part.h) * (BLEEDS.includes(make) ? 0.012 : 0.05)
      return (ctx, t) => {
        const e = out((t - from) / time(0.55))
        if (e <= 0) return
        if (e < 1) {
          ctx.globalAlpha *= Math.min(1, e * 1.6)
          ctx.translate(0, -lift * (1 - e))
        }
        plain(ctx, t, fillAt(t, 1.7))
      }
    }
    if (OPENS.includes(make)) {
      const from = start + time((index / paths) * 0.5)
      return (ctx, t) => {
        const p = inOut((t - from) / time(1))
        if (p <= 0) return
        if (p < 1) ctx.clip(slope(piece, p))
        plain(ctx, t)
      }
    }
    if (piece.type === 'path' && !piece.fill && piece.length > 0) {
      const from = start + time((index / paths) * 0.8)
      return (ctx, t) => {
        const e = inOut((t - from) / time(1.1))
        if (e <= 0) return
        if (e < 1) return drawOn(ctx, piece, e, fillAt(t, 1.5) ?? piece.stroke)
        plain(ctx, t, fillAt(t, 1.5))
      }
    }
    const spot = { x: (piece.x + piece.w / 2 - part.x) / part.w, y: (piece.y + piece.h / 2 - part.y) / part.h }
    const order = clamp(UPRIGHT.includes(make) ? spot.x : FLOORS.includes(make) ? 1 - spot.y : BANDS.includes(make) ? spot.y : (spot.x + 1 - spot.y) / 2)
    const from = start + time(order * 0.9)
    return (ctx, t) => {
      const e = out((t - from) / time(0.7))
      if (e <= 0) return
      // The crop stays put while the piece grows inside it.
      if (e !== 1) {
        clip(ctx)
        if (UPRIGHT.includes(make)) grow(ctx, piece.x, piece.y + piece.h, 1, e)
        else if (FLOORS.includes(make)) grow(ctx, piece.x, piece.y, e, 1)
        else if (BANDS.includes(make)) grow(ctx, index % 2 ? piece.x + piece.w : piece.x, piece.y, e, 1)
        else grow(ctx, piece.x + piece.w / 2, piece.y + piece.h / 2, e, e)
        if (BLEEDS.includes(make)) breathe(ctx, t, part, 0.06)
        paint(ctx, piece, fillAt(t, 1.5))
      } else plain(ctx, t, fillAt(t, 1.5))
    }
  })

  /** How far along a chart or list a piece sits, from first to last. */
  function along(part: ScenePart, piece: Piece): number {
    const across = SIDEWAYS.includes(part.make ?? '') || (['timeline', 'steps', 'facts'].includes(part.make ?? '') && part.w > part.h * 1.5)
    const x = (piece.x - part.x) / part.w
    const y = (piece.y - part.y) / part.h
    return clamp(across ? x + y * 0.12 : y + x * 0.12)
  }

  const surround = scene.ground === 'rgb(36, 80, 224)' || pieces.some((piece) => piece.type === 'rect' && piece.w * piece.h > W * H * 0.5) ? COLOUR.basalt : COLOUR.cobalt

  /** Neighbouring pieces of one part, drawn and moved together. */
  const runs: { part: ScenePart; from: number; pieces: Piece[] }[] = []
  pieces.forEach((piece, i) => {
    const last = runs[runs.length - 1]
    if (last?.part.id === piece.part) last.pieces.push(piece)
    else runs.push({ part: partOf.get(piece.part)!, from: i, pieces: [piece] })
  })
  const over = (boxes: Box[]): Box => {
    const [x, y] = [Math.min(...boxes.map((b) => b.x)), Math.min(...boxes.map((b) => b.y))]
    return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y }
  }
  const chance = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
  /** Where each of `n` things comes in the queue. */
  const queue = (n: number, order: MotionOrder): number[] => {
    const places = Array.from({ length: n }, (_, i) => i)
    if (order === 'last') return places.map((i) => n - 1 - i)
    if (order === 'middle') return places.map((i) => Math.abs(i - (n - 1) / 2) * 2)
    if (order === 'edges') return places.map((i) => n - 1 - Math.abs(i - (n - 1) / 2) * 2)
    if (order !== 'random') return places
    const mixed = places.map((i) => ({ i, r: chance(i + 1) })).sort((a, b) => a.r - b.r)
    const at = new Array<number>(n)
    mixed.forEach(({ i }, place) => { at[i] = place })
    return at
  }

  type Item = { index: number; letter?: TextPiece }
  /** Splits a run into the things that move, and works out when each one does. */
  function unitsOf(run: (typeof runs)[number], effect: MotionEffect, start: number): ((ctx: CanvasRenderingContext2D, t: number) => void) {
    const { part } = run
    const spec = effectSpec(effect)!
    const set = motion.parts[part.id]
    const words = run.pieces.filter((piece): piece is TextPiece => piece.type === 'text')
    const wordy = part.kind === 'text' && words.length > 0
    let by = set?.by ?? (wordy ? spec.by : spec.split) ?? 'part'
    const letters = words.reduce((sum, word) => sum + word.text.length, 0)
    if (by === 'letter' && (!wordy || letters > 260 || words.some((word) => word.turn))) by = wordy ? 'word' : 'part'
    if (by === 'word' && !wordy) by = 'piece'
    if (by === 'piece' && wordy) by = 'word'
    const make: { box: Box; line: Box; items: Item[] }[] = []
    const lineBox = new Map<number, Box>()
    for (const line of new Set(words.map((word) => word.line))) lineBox.set(line, over(words.filter((word) => word.line === line)))
    const tall = Math.max(0, ...words.map((word) => word.h))
    const others: Item[] = []
    run.pieces.forEach((piece, i) => {
      const index = run.from + i
      if (by === 'part' || (wordy && piece.type !== 'text')) return void others.push({ index })
      if (piece.type === 'text' && wordy) {
        const line = lineBox.get(piece.line)!
        if (by === 'letter') {
          pen.font = piece.font
          pen.letterSpacing = piece.spacing
          ;[...piece.text].forEach((c, n) => {
            const cell = piece.chars?.[n]
            const x = cell ? cell.x : piece.x + pen.measureText(piece.text.slice(0, n)).width
            const w = cell ? cell.w : pen.measureText(c).width
            const box = { x, y: piece.y, w, h: piece.h }
            make.push({ box, line, items: [{ index, letter: { ...piece, ...box, text: c, chars: cell ? [{ c, x, w }] : undefined } }] })
          })
        } else if (by === 'word') make.push({ box: piece, line, items: [{ index }] })
        else {
          const same = make.find((unit) => unit.line === line)
          if (same) same.items.push({ index })
          else make.push({ box: line, line, items: [{ index }] })
        }
      } else if (by === 'piece') make.push({ box: piece, line: piece, items: [{ index }] })
      else others.push({ index })
    })
    if (others.length) {
      const box = wordy && by !== 'part' ? over(others.map((item) => pieces[item.index])) : { x: part.x, y: part.y, w: part.w, h: part.h }
      make.unshift({ box, line: box, items: others })
    }
    const whole = by === 'part' || !wordy && by !== 'piece'
    const order = queue(make.length, set?.order ?? spec.order ?? 'first')
    const most = Math.max(1, ...order)
    // However many pieces there are, the last one starts within a second and a half or so.
    const gap = pace(Math.min((spec.gap ?? 0) || (make.length > 1 && set?.gap ? 0.05 : 0), 1.5 / most) * ((set?.gap ?? 100) / 100))
    const long = Math.max(0.05, pace(spec.time ?? 0.8) * ((set?.time ?? 100) / 100))
    const curve = easeOf(set?.ease ?? motion.ease ?? spec.ease ?? plan?.ease)
    const move = MOVES[effect]
    const units = make.map((item, i) => {
      const unit: Unit = {
        box: item.box, line: item.line, part, i, r: chance(i + 3), r2: chance(i * 3 + 5), dir: set?.dir ?? spec.dir ?? 'up',
        step: wordy ? Math.max(tall * 0.7, Math.min(W, H) * 0.02) : Math.min(W, H) * 0.06, text: wordy, whole, W, H,
      }
      const first = pieces[item.items[0].index]
      return { ...item, unit, first, from: start + order[i] * gap, colour: first.type === 'text' ? first.fill : surround, ch: item.items[0].letter?.text ?? '' }
    })
    const ends = start + most * gap + long
    return (ctx, t) => {
      if (t < start) return
      if (t >= ends) return void run.pieces.forEach((piece, i) => { ctx.save(); ctx.globalAlpha *= piece.alpha; draws[run.from + i](ctx, t); ctx.restore() })
      for (const { unit, items, from, first, colour, ch } of units) {
        const p = clamp((t - from) / long)
        if (p <= 0) continue
        const state = p >= 1 ? {} : move(unit, curve(p), p, ch)
        ctx.save()
        // Drawings keep their crop while pieces move inside it.
        const crop = by === 'piece' && !wordy
        if (crop) for (const path of first.clips) ctx.clip(path)
        show(ctx, state, unit.box, items.length > 1 || effect === 'slices' && !wordy, colour, (inner) => {
          for (const item of items) {
            inner.save()
            inner.globalAlpha *= pieces[item.index].alpha
            if (item.letter) special(inner, item.letter, state)
            else if (wordy && pieces[item.index].type === 'text') special(inner, pieces[item.index] as TextPiece, state)
            else draws[item.index](inner, t)
            inner.restore()
          }
        })
        ctx.restore()
      }
    }
  }

  /** Letters that change shape as well as place. */
  function special(ctx: CanvasRenderingContext2D, piece: TextPiece, state: State) {
    for (const path of piece.clips) ctx.clip(path)
    if (state.glyph) {
      ctx.font = piece.font
      ctx.letterSpacing = '0px'
      const w = ctx.measureText(state.glyph).width
      return paint(ctx, { ...piece, text: state.glyph, chars: undefined, spacing: '0px', x: piece.x + (piece.w - w) / 2 })
    }
    if (state.outline != null && state.outline < 1) {
      const e = state.outline
      ctx.font = piece.font
      ctx.letterSpacing = piece.spacing
      ctx.strokeStyle = piece.fill
      ctx.lineWidth = Math.max(1, piece.h * 0.018)
      ctx.lineJoin = 'miter'
      ctx.miterLimit = 2
      const round = piece.h * 4
      ctx.setLineDash([round * clamp(e * 1.5), round])
      if (!piece.turn) ctx.strokeText(piece.text, piece.x, piece.base)
      ctx.setLineDash([])
      ctx.globalAlpha *= clamp((e - 0.6) / 0.4)
      return paint(ctx, piece)
    }
    if (state.roll != null) {
      const digit = Number(piece.text)
      const at = (digit + 10) * Math.max(0, state.roll)
      const mask = new Path2D()
      mask.rect(piece.x - piece.w, piece.y - piece.h * 0.02, piece.w * 3, piece.h * 1.04)
      ctx.clip(mask)
      for (const k of [Math.floor(at), Math.floor(at) + 1]) {
        const c = String(((k % 10) + 10) % 10)
        const drop = (k - at) * piece.h * 1.05
        paint(ctx, { ...piece, text: c, base: piece.base + drop, y: piece.y + drop, chars: piece.chars ? [{ ...piece.chars[0], c }] : undefined })
      }
      return
    }
    paint(ctx, piece)
  }

  // Moving drawings go round a whole number of times, so the end of the film meets its start.
  const lives = pieces.filter((piece): piece is LivePiece => piece.type === 'live')
  const rounds = Math.max(1, Math.round(seconds / 8))
  const quiet = (piece: LivePiece) => motion.parts[piece.part]?.keep === 'none'
  const cleared = clears ? CLEAR : 0
  const touches = (part: ScenePart) => part.x <= 1 || part.y <= 1 || part.x + part.w >= W - 1 || part.y + part.h >= H - 1
  const groups = runs.map((run, n) => {
    const { part } = run
    const { effect, at: start } = timing.get(part.id) ?? { effect: 'still', at: 0 }
    const set = motion.parts[part.id]
    const enter = MOVES[effect] ? unitsOf(run, effect, start) : (ctx: CanvasRenderingContext2D, t: number) => run.pieces.forEach((piece, i) => { ctx.save(); ctx.globalAlpha *= piece.alpha; draws[run.from + i](ctx, t); ctx.restore() })
    const shape = ['motif', 'icon'].includes(part.kind)
    let keep = set?.keep ?? (part.id === 'page' ? undefined : shape || (part.kind === 'photo' && ['sheen', 'pulse'].includes(motion.keep ?? plan?.keep ?? '')) ? (motion.keep ?? plan?.keep) : undefined)
    // A shape cropped by the page edge would show a gap if it moved, so it grows instead.
    if (!set?.keep && touches(part) && ['float', 'sideways', 'sway', 'hop', 'nudge', 'turn'].includes(keep ?? '')) keep = 'pulse'
    if (/^(none|zoom|pan)/.test(keep ?? '')) keep = undefined
    const leave = set?.leave ?? (part.id === 'page' || part.kind === 'panel' ? undefined : motion.leave)
    const exit = leave ? EXITS[leave] : undefined
    const box = { x: part.x, y: part.y, w: part.w, h: part.h }
    const many = run.pieces.length > 1
    const goes = seconds - cleared - 0.65
    if (!keep && !exit) return enter
    return (ctx: CanvasRenderingContext2D, t: number) => {
      const q = exit ? clamp((t - goes) / 0.6) : 0
      if (q >= 1) return
      const inner = keep ? kept(keep, box, t, seconds, n % 5, W, H) : undefined
      const steady = (c: CanvasRenderingContext2D) => (inner ? show(c, inner, box, many, surround, (d) => enter(d, t)) : enter(c, t))
      if (q > 0) show(ctx, exit!(box, q * q * q, W, H), box, many || Boolean(inner), surround, steady)
      else steady(ctx)
    }
  })

  // The lead starts to move once everything has arrived, and is back where it began before the page clears.
  const arrived = Math.min(seconds * 0.6, endless ? 0.4 : Math.max(...[...timing].map(([id, item]) => item.at + pace(partOf.get(id)?.kind === 'data' ? 1.2 : 0.8))))
  const roll = motion.roll ? rollsOf(scene, motion.roll, motion.rollBy === 'pointer' ? undefined : [arrived, seconds - cleared - (clears ? 0.3 : 0.1)], motion.rollEvery ?? 1.1) : undefined

  return {
    scene,
    seconds,
    roll,
    loops: motion.ending === 'loop',
    clears,
    cut: motion.cut ?? plan?.cut ?? 'slope',
    draw(ctx, t) {
      for (const piece of lives) piece.now = quiet(piece) ? 0 : (((t / seconds) * rounds) % 1 + 1) % 1
      if (roll) roll.at(t)
      else for (const piece of pieces) if (piece.live) piece.live = undefined
      ctx.save()
      ctx.fillStyle = scene.ground
      if (motion.look === 'window') {
        const p = both((t + 0.25) / pace(1.8))
        if (p < 1) {
          ctx.fillStyle = surround
          ctx.fillRect(0, 0, W, H)
          // The logo window, growing from the middle until it is larger than the page.
          const size = Math.min(W, H) * 0.42 * (Math.max(W, H) / Math.min(W, H) * 9) ** p
          const [x, y, w, h] = [W / 2 - size * 0.5, H / 2 - size * 0.62, size, size * 1.24]
          const pane = new Path2D()
          pane.moveTo(x, y)
          pane.lineTo(x + w, y + h * 0.36)
          pane.lineTo(x + w, y + h)
          pane.lineTo(x, y + h * 0.8)
          pane.closePath()
          ctx.clip(pane)
          ctx.fillStyle = scene.ground
        }
      }
      ctx.fillRect(0, 0, W, H)
      for (const group of groups) {
        ctx.save()
        group(ctx, t)
        ctx.restore()
      }
      ctx.restore()
    },
  }
}

export const filmLength = (shots: Shot[]) => shots.reduce((sum, shot) => sum + shot.seconds, 0)

/** Draws a run of pages as one film. Each page changes to the next in its own way. */
export function drawFilm(ctx: CanvasRenderingContext2D, shots: Shot[], at: number, scale: number) {
  const total = filmLength(shots)
  let t = Math.min(Math.max(0, at), total - 1e-4)
  let i = 0
  while (i < shots.length - 1 && t >= shots[i].seconds) t -= shots[i++].seconds
  const shot = shots[i]
  const { width: W, height: H } = shots[0].scene
  const page = { x: 0, y: 0, w: W, h: H }
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.globalAlpha = 1
  // Every page is fitted to the first, so a film can hold pages of different shapes.
  const put = (c: CanvasRenderingContext2D, item: Shot, when: number) => {
    const { width: w, height: h, ground } = item.scene
    const k = Math.min(W / w, H / h)
    c.save()
    if (w * k < W - 1 || h * k < H - 1 || k !== 1) {
      c.fillStyle = ground
      c.fillRect(0, 0, W, H)
      c.translate((W - w * k) / 2, (H - h * k) / 2)
      c.scale(k, k)
      const edge = new Path2D()
      edge.rect(0, 0, w, h)
      c.clip(edge)
    }
    item.draw(c, when)
    c.restore()
  }
  const last = i === shots.length - 1
  const next = last ? (shots[i].loops ? shots[0] : null) : shots[i + 1]
  const left = shot.seconds - t
  if (!next || left >= CLEAR || (last && shots.length === 1 && !shot.clears) || shot.cut === 'none') return put(ctx, shot, t)
  const p = both(1 - left / CLEAR)
  const { cut } = shot
  const push = { left: [-1, 0], right: [1, 0], up: [0, -1] }[cut]
  if (push) {
    const [x, y] = push
    ctx.save()
    ctx.translate(x * W * p, y * H * p)
    put(ctx, shot, t)
    ctx.restore()
    ctx.save()
    ctx.translate(-x * W * (1 - p), -y * H * (1 - p))
    const edge = new Path2D()
    edge.rect(0, 0, W, H)
    ctx.clip(edge)
    put(ctx, next, 0)
    ctx.restore()
    return
  }
  put(ctx, shot, t)
  ctx.save()
  if (cut === 'fade' || cut === 'zoom') {
    if (cut === 'zoom') {
      ctx.translate(W / 2, H / 2)
      ctx.scale(0.7 + 0.3 * p, 0.7 + 0.3 * p)
      ctx.translate(-W / 2, -H / 2)
    }
    const layer = onLayer(ctx, (inner) => put(inner, next, 0))
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = p
    ctx.drawImage(layer, 0, 0)
  } else {
    if (cut === 'over') ctx.translate(W * (1 - p), 0)
    else ctx.clip((OPENINGS[cut] ?? slope)(page, p))
    put(ctx, next, 0)
  }
  ctx.restore()
}
