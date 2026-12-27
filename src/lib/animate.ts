import type { Motion, MotionEffect } from '../types'
import { COLOUR } from './brand'
import { CLEAR, EFFECTS_FOR } from './motion'
import type { PathPiece, Piece, Scene, ScenePart, TextPiece } from './scene'

/** Draws one page of a film at any moment, in seconds from its start. */
export type Shot = { scene: Scene; seconds: number; loops: boolean; clears: boolean; draw: (ctx: CanvasRenderingContext2D, t: number) => void }

type Box = { x: number; y: number; w: number; h: number }
type Timing = { effect: MotionEffect; at: number }

const clamp = (n: number) => Math.min(1, Math.max(0, n))
/** Arrives fast and settles, with no bounce. */
const out = (n: number) => 1 - (1 - clamp(n)) ** 4
const inOut = (n: number) => { const p = clamp(n); return p < 0.5 ? 8 * p ** 4 : 1 - 8 * (1 - p) ** 4 }
const PACE = { calm: 1.4, steady: 1, quick: 0.68 }

const UPRIGHT = ['skyline', 'steps', 'street', 'louvres']
const FLOORS = ['storeys', 'corner', 'towers']
const BANDS = ['balconies', 'blades', 'horizon']
const OPENS = ['window', 'shadow', 'pair', 'door']
const BLEEDS = ['parcels', 'pattern', 'blocks', 'lights', 'contours']
const SIDEWAYS = ['columns', 'split', 'line', 'slope']

/** Everything below an edge on the logo slope. At 0 nothing shows, at 1 the whole box does. */
function slope(box: Box, p: number): Path2D {
  const rise = Math.min(box.w * 0.28, box.h * 0.5)
  const y = box.y + box.h - p * (box.h + rise)
  const path = new Path2D()
  path.moveTo(box.x - 1, y)
  path.lineTo(box.x + box.w + 1, y + rise)
  path.lineTo(box.x + box.w + 1, box.y + box.h + rise + 1)
  path.lineTo(box.x - 1, box.y + box.h + rise + 1)
  path.closePath()
  return path
}

function paint(ctx: CanvasRenderingContext2D, piece: Piece, fill?: string) {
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
  const own = motion.parts[part.id]?.effect
  if (own) return own
  const { look } = motion
  const { kind } = part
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

export function makeShot(scene: Scene, motion: Motion): Shot {
  const { width: W, height: H, pieces } = scene
  const seconds = motion.seconds
  const endless = motion.look === 'drift' || motion.look === 'ticker'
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
  const wordsFirst = motion.look === 'typed' || motion.look === 'words' || visual.length === 0
  const listed = scene.parts.some((part) => part.kind === 'data')
  const facts = (part: ScenePart) => ({ listed, biggest: part.id === biggest, numeric: wordsOf(part.id).length === 1 && Boolean(wordsOf(part.id)[0].numeric) && Number(wordsOf(part.id)[0].text.replace(/[^\d.]/g, '')) >= 10 })
  const runTime = (part: ScenePart, effect: MotionEffect) => {
    const words = wordsOf(part.id)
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
  const time = (n: number) => n * speed

  // One line at a time.
  const units: string[] = []
  for (const part of said) {
    if (timing.get(part.id)?.effect !== 'turns') continue
    for (const piece of inPart.get(part.id) ?? []) {
      const key = unitOf(part, piece)
      if (!units.includes(key)) units.push(key)
    }
  }
  const turnsFrom = listed ? time(1.2) : 0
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
    const clip = (ctx: CanvasRenderingContext2D) => { for (const path of piece.clips) ctx.clip(path) }

    // Photos ease back slowly for as long as they are on screen.
    const breathe = (ctx: CanvasRenderingContext2D, t: number, box: Box, much: number) => {
      const p = endless ? 0.5 - 0.5 * Math.cos((t / seconds) * Math.PI * 2) : 1 - clamp(t / seconds)
      const zoom = 1 + much * p
      ctx.translate(box.x + box.w / 2, box.y + box.h / 2)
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
      } else if (part.kind === 'motif' && BLEEDS.includes(part.make ?? '')) breathe(ctx, t, part, 0.06)
      paint(ctx, piece, fill)
    }
    const away = (e: number): [number, number] => {
      if (part.w > W * 0.8) return [0, (part.y > H * 0.4 ? H - part.y : -part.y - part.h) * (1 - e)]
      return [(part.x + part.w / 2 > W / 2 ? W - part.x : -part.x - part.w) * (1 - e), 0]
    }

    if (effect === 'still') return (ctx, t) => plain(ctx, t)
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
        if (e < 1) {
          const mask = new Path2D()
          mask.rect(piece.x - piece.h, piece.y - piece.h * 0.06, piece.w + piece.h * 2, piece.h * 1.12)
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
        if (e < 1) grow(ctx, piece.x + piece.w / 2, piece.y + piece.h / 2, e, e)
        plain(ctx, t, fillAt(t, 1.35))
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
      if (e < 1) {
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
  return {
    scene,
    seconds,
    loops: motion.ending === 'loop',
    clears,
    draw(ctx, t) {
      ctx.save()
      ctx.fillStyle = scene.ground
      if (motion.look === 'window') {
        const p = inOut((t + 0.25) / time(1.8))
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
      pieces.forEach((piece, i) => {
        ctx.save()
        ctx.globalAlpha = piece.alpha
        draws[i](ctx, t)
        ctx.restore()
      })
      ctx.restore()
    },
  }
}

export const filmLength = (shots: Shot[]) => shots.reduce((sum, shot) => sum + shot.seconds, 0)

/** Draws a run of pages as one film. Each page clears on the logo slope to show the next. */
export function drawFilm(ctx: CanvasRenderingContext2D, shots: Shot[], at: number, scale: number) {
  const total = filmLength(shots)
  let t = Math.min(Math.max(0, at), total - 1e-4)
  let i = 0
  while (i < shots.length - 1 && t >= shots[i].seconds) t -= shots[i++].seconds
  const shot = shots[i]
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.globalAlpha = 1
  shot.draw(ctx, t)
  const last = i === shots.length - 1
  const next = last ? (shots[i].loops ? shots[0] : null) : shots[i + 1]
  const left = shot.seconds - t
  if (next && left < CLEAR && (!last || shots.length > 1 || shot.clears)) {
    ctx.save()
    ctx.clip(slope({ x: 0, y: 0, w: shot.scene.width, h: shot.scene.height }, inOut(1 - left / CLEAR)))
    next.draw(ctx, 0)
    ctx.restore()
  }
}
