import type { MotionDir } from '../types'

export type Box = { x: number; y: number; w: number; h: number }
/** One thing that moves as a whole: a letter, a word, a line, a piece of a drawing or a whole part. */
export type Unit = {
  box: Box
  /** The line of words it belongs to, or the part itself. */
  line: Box
  part: Box
  i: number
  /** Two steady random numbers from 0 to 1. */
  r: number
  r2: number
  dir: MotionDir
  /** How far a short move goes. */
  step: number
  text: boolean
  whole: boolean
  W: number
  H: number
}
type Copy = { clip?: Path2D; x?: number; y?: number; a?: number }
/** How a unit looks at one moment. */
export type State = {
  x?: number; y?: number; sx?: number; sy?: number; rot?: number; skew?: number; a?: number; blur?: number
  /** The point it grows and turns about, as a share of its box. */
  px?: number; py?: number
  clip?: Path2D
  copies?: Copy[]
  /** A block of colour laid over the top. */
  cover?: Box
  /** Swaps the letter for another for a moment. */
  glyph?: string
  roll?: number
  outline?: number
  sheen?: number
}

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const AIM: Record<MotionDir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const chance = (n: number) => { const v = Math.sin(n * 91.7 + 3.3) * 43758.5453; return v - Math.floor(v) }
const smooth = (n: number) => { const p = clamp(n); return p * p * (3 - 2 * p) }
const rects = (list: Box[]) => { const path = new Path2D(); for (const { x, y, w, h } of list) if (w > 0 && h > 0) path.rect(x, y, w, h); return path }
const poly = (points: [number, number][]) => { const path = new Path2D(); points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath(); return path }

/** Everything below an edge on the logo slope. At 0 nothing shows, at 1 the whole box does. */
export function slope(box: Box, p: number): Path2D {
  const rise = Math.min(box.w * 0.28, box.h * 0.5)
  const y = box.y + box.h - p * (box.h + rise)
  return poly([[box.x - 1, y], [box.x + box.w + 1, y + rise], [box.x + box.w + 1, box.y + box.h + rise + 1], [box.x - 1, box.y + box.h + rise + 1]])
}

/** The shapes a picture or a page can open through. `p` runs from closed to open. */
export const OPENINGS: Record<string, (box: Box, p: number, dir?: MotionDir) => Path2D> = {
  sweep: ({ x, y, w, h }, p, dir = 'right') => rects([dir === 'right' ? { x, y, w: w * p, h } : dir === 'left' ? { x: x + w * (1 - p), y, w: w * p, h } : dir === 'down' ? { x, y, w, h: h * p } : { x, y: y + h * (1 - p), w, h: h * p }]),
  part: ({ x, y, w, h }, p, dir = 'right') => rects([dir === 'up' || dir === 'down' ? { x, y: y + (h * (1 - p)) / 2, w, h: h * p } : { x: x + (w * (1 - p)) / 2, y, w: w * p, h }]),
  iris: ({ x, y, w, h }, p) => { const path = new Path2D(); path.arc(x + w / 2, y + h / 2, (Math.hypot(w, h) / 2) * p, 0, Math.PI * 2); return path },
  pane: ({ x, y, w, h }, p) => {
    const size = Math.min(w, h) * 0.02 + p * (Math.max(w, h) * 2.4)
    const [l, t] = [x + w / 2 - size / 2, y + h / 2 - size * 0.7]
    return poly([[l, t], [l + size, t + size * 0.45], [l + size, t + size * 1.4], [l, t + size * 0.95]])
  },
  blinds: ({ x, y, w, h }, p, dir = 'down') => {
    const upright = dir === 'left' || dir === 'right'
    const n = Math.max(5, Math.min(14, Math.round((upright ? w : h) / Math.max(40, Math.min(w, h) * 0.1))))
    return rects(Array.from({ length: n }, (_, i) => {
      const q = clamp(p * 1.5 - (i / n) * 0.5)
      return upright ? { x: x + (i * w) / n, y, w: (w / n) * q + (q === 1 ? 0.6 : 0), h } : { x, y: y + (i * h) / n, w, h: (h / n) * q + (q === 1 ? 0.6 : 0) }
    }))
  },
  tiles: ({ x, y, w, h }, p) => {
    const size = Math.max(w, h) / 12
    const [cols, rows] = [Math.ceil(w / size), Math.ceil(h / size)]
    return rects(Array.from({ length: cols * rows }, (_, i) => {
      const q = smooth((p * 1.25 - chance(i + 7)) / 0.25)
      const [cx, cy] = [(i % cols) * size, Math.floor(i / cols) * size]
      return { x: x + cx + (size * (1 - q)) / 2, y: y + cy + (size * (1 - q)) / 2, w: size * q + (q === 1 ? 0.6 : 0), h: size * q + (q === 1 ? 0.6 : 0) }
    }))
  },
  dots: ({ x, y, w, h }, p) => {
    // Printer's dots, set on the slant, that grow until they meet.
    const cell = Math.max(w, h) / 22
    const [cols, rows] = [Math.ceil(w / cell) + 1, Math.ceil(h / (cell * 0.87)) + 1]
    if (p >= 1) return rects([{ x, y, w, h }])
    const path = new Path2D()
    for (let row = 0; row < rows; row += 1) for (let col = 0; col < cols; col += 1) {
      const [cx, cy] = [x + (col + (row % 2) / 2) * cell, y + row * cell * 0.87]
      const r = cell * 0.62 * smooth(p * 1.8 - ((cx - x) / w + 1 - (cy - y) / h) * 0.4)
      if (r > 0.2) { path.moveTo(cx + r, cy); path.arc(cx, cy, r, 0, Math.PI * 2) }
    }
    return path
  },
  peel: ({ x, y, w, h }, p) => {
    const far = (w + h) * p
    return poly([[x, y + h], [x, y + h - far], [x + far, y + h]])
  },
  storeys: ({ x, y, w, h }, p) => {
    const n = 7
    return rects(Array.from({ length: n }, (_, i) => {
      const q = smooth((p * (n + 1.5) - i) / 2.5)
      return { x: i % 2 ? x + w * (1 - q) : x, y: y + h - ((i + 1) * h) / n, w: w * q, h: h / n + 0.6 }
    }))
  },
}

const GLYPHS = 'ABCDEFGHKLMNPRSTUVXYZ0123456789'
const other = (ch: string, seed: number) => { const g = GLYPHS[Math.floor(chance(seed) * GLYPHS.length)]; return /[a-z]/.test(ch) ? g.toLowerCase() : /\s|[.,'’:;()-]/.test(ch) ? ch : g }

/** Every way in. `e` is progress with easing and may pass 1, `p` is plain progress. */
export const MOVES: Record<string, (u: Unit, e: number, p: number, ch: string) => State> = {
  fade: (_, e) => ({ a: e }),
  move: (u, e, p) => { const [x, y] = AIM[u.dir]; return { x: -x * u.step * (1 - e), y: -y * u.step * (1 - e), a: clamp(p * 2.2) } },
  focus: (u, e, p) => ({ a: clamp(p * 1.7), blur: Math.max(0, 1 - e) * u.step * 0.32 }),
  grow: (_, e, p) => ({ sx: 0.6 + 0.4 * e, sy: 0.6 + 0.4 * e, a: clamp(p * 2.2) }),
  shrink: (u, e, p) => { const k = (u.whole ? 0.35 : 0.6) * (1 - e); return { sx: 1 + k, sy: 1 + k, a: clamp(p * 1.8) } },
  letters: (u, e) => { const [x, y] = AIM[u.dir]; const k = 1 - e; return { x: -x * u.line.h * 1.15 * k, y: -y * u.line.h * 1.15 * k, clip: rects([{ x: u.line.x - u.line.h, y: u.line.y - (e > 1 ? u.line.h : u.line.h * 0.06), w: u.line.w + u.line.h * 2, h: u.line.h * (e > 1 ? 2.1 : 1.14) }]) } },
  pop: (_, e) => ({ sx: e, sy: e }),
  spread: (_, e) => ({ sx: e, sy: e }),
  wave: (u, e, p) => ({ y: Math.sin((1 - e) * Math.PI * 1.6) * u.line.h * 0.75 * (1 - p * 0.55) * (p < 1 ? 1 : 0), a: clamp(p * 2.6) }),
  gather: (u, e, p) => ({ x: (u.r - 0.5) * u.W * 0.9 * (1 - e), y: (u.r2 - 0.5) * u.H * 0.6 * (1 - e), rot: (u.r - 0.5) * 5 * (1 - e), a: clamp(p * 3) }),
  random: (_, e) => ({ a: e }),
  close: (u, e, p) => ({ x: (u.box.x + u.box.w / 2 - u.line.x - u.line.w / 2) * (1 - e) * 0.7, a: clamp(p * 1.5) }),
  open: (u, e, p) => ({ x: -(u.box.x + u.box.w / 2 - u.line.x - u.line.w / 2) * (1 - e), a: clamp(p * 2) }),
  decode: (u, _, p, ch) => ({ glyph: p < 1 ? other(ch, u.i * 13 + Math.floor(p * 9)) : undefined, a: p < 0.12 ? 0.4 : 1 }),
  flap: (u, _, p, ch) => {
    const turns = 5
    const at = p * turns
    const [k, part] = [Math.floor(at), at % 1]
    return { sy: Math.max(0.04, Math.abs(Math.cos(part * Math.PI))), glyph: p < 1 && k + (part > 0.5 ? 1 : 0) < turns ? other(ch, u.i * 7 + k + (part > 0.5 ? 1 : 0)) : undefined }
  },
  shuffle: (u, e, p, ch) => {
    // A strip of other letters runs through each place and stops on the right one.
    const at = e * 4
    const k = Math.min(4, Math.floor(at + 0.5))
    const off = at + 0.5 - k - 0.5
    const { x, y, w, h } = u.box
    return p >= 1 ? {} : { glyph: k < 4 ? other(ch, u.i * 11 + k) : undefined, x: (u.dir === 'left' ? 1 : -1) * off * w * -1.1, clip: rects([{ x: x - w * 0.05, y: y - h * 0.1, w: w * 1.1, h: h * 1.2 }]) }
  },
  glitch: (u, _, p) => {
    if (p >= 1) return {}
    const { x, y, w, h } = u.line
    const beat = Math.floor(p * 12)
    const much = (1 - p) * h * 0.5
    const cuts = [0, 0.22, 0.41, 0.63, 0.8, 1]
    const pad = h * 2
    return { copies: cuts.slice(1).map((to, i) => ({ clip: rects([{ x: x - pad, y: y + h * cuts[i] - (i ? 0 : h * 0.2), w: w + pad * 2, h: h * (to - cuts[i]) + (i ? 0.5 : h * 0.2) + (to === 1 ? h * 0.2 : 0) }]), x: chance(beat * 7 + i) > 0.45 ? (chance(beat * 13 + i + 2) - 0.5) * 2 * much : 0, a: chance(beat * 3 + i + 9) < 0.35 - p * 0.35 ? 0 : 1 })) }
  },
  depth: (u, e, p) => {
    const [ax, ay] = AIM[u.dir]
    const far = u.line.h * 0.5 * (1 - e)
    return { copies: Array.from({ length: 6 }, (_, i) => ({ x: -ax * far * (1 - i / 5) + far * 0.35 * (1 - i / 5), y: -ay * far * (1 - i / 5) + far * 0.6 * (1 - i / 5), a: i === 5 ? clamp(p * 4) : p >= 1 ? 0 : clamp(p * 4) * 0.22 })) }
  },
  warp: (u, e, p) => ({ skew: Math.sin((1 - e) * Math.PI * 2 + u.i * 0.35) * 0.55 * (1 - p), sy: 1 + Math.sin((1 - e) * Math.PI * 1.5 + u.i * 0.3) * 0.7 * (1 - p), y: Math.sin(u.i * 0.5) * u.line.h * 0.3 * (1 - e), py: 1, a: clamp(p * 4) }),
  crease: (u, e, p) => {
    // Folded like a map: each strip opens out from the one above it.
    const { x, y, w, h } = grown(u)
    const n = u.text ? 3 : 5
    return { copies: Array.from({ length: n }, (_, i) => { const q = clamp(e * (n + 0.6) * 0.62 - i * 0.62); return { clip: rects([{ x, y: y + (h * i) / n, w, h: (h / n) * q + (q === 1 ? 0.6 : 0) }]), y: 0, a: q > 0 ? clamp(p * 5) * (0.45 + 0.55 * q) : 0 } }) }
  },
  dots: (u, e) => ({ clip: OPENINGS.dots(grown(u), clamp(e)) }),
  peel: (u, e) => ({ clip: OPENINGS.peel(grown(u), clamp(e)) }),
  deal: (u, e, p) => ({ x: (u.W * 0.5 - u.box.x - u.box.w / 2) * (1 - e) * 0.9, y: (u.H * 1.1 - u.box.y) * (1 - e), rot: (u.r - 0.5) * 1.6 * (1 - e), a: p > 0 ? 1 : 0 }),
  roll: (u, e, p, ch) => (/\d/.test(ch) ? { roll: p < 1 ? e : undefined } : MOVES.letters(u, e, p, ch)),
  outline: (_, e) => ({ outline: e }),
  echo: (u, e, p) => {
    const [x, y] = AIM[u.dir]
    const far = u.line.h * 4
    return { copies: [0.3, 0.2, 0.1, 0].map((late, i) => { const q = 1 - (1 - clamp(p * 1.35 - late)) ** 4; return { x: x * far * (1 - (i === 3 ? e : q)), y: y * far * (1 - (i === 3 ? e : q)), a: i === 3 ? clamp(p * 3) : p >= 1 ? 0 : clamp(p * 3) * (0.1 + i * 0.1) } }) }
  },
  slices: (u, e) => {
    const { x, y, w, h } = u.line
    const far = u.whole ? u.W : w * 0.6 + h * 2
    const pad = u.whole ? 0 : h * 0.25
    const cut = 0.52
    return { copies: [{ clip: rects([{ x: x - far - pad, y: y - pad, w: w + (far + pad) * 2, h: h * cut + pad }]), x: -far * (1 - e), a: clamp(e * 3) }, { clip: rects([{ x: x - far - pad, y: y + h * cut, w: w + (far + pad) * 2, h: h * (1 - cut) + pad }]), x: far * (1 - e), a: clamp(e * 3) }] }
  },
  drop: (u, e, p) => ({ y: -(u.whole ? u.box.y + u.box.h : u.text ? u.line.h * 2.4 : u.part.h) * (1 - e), a: u.whole ? 1 : clamp(p * 5) }),
  stamp: (u, e, p) => { const k = 1 + (u.whole ? 0.9 : 1.9) * (1 - e); return { sx: k, sy: k, a: clamp(p * 1.6) } },
  spin: (u, e, p) => ({ rot: -(u.whole ? 1.2 : Math.PI) * (1 - e), sx: Math.max(0, e), sy: Math.max(0, e), a: clamp(p * 4) }),
  swing: (u, e, p) => ({ rot: (u.whole ? 0.24 : 0.42) * (1 - e), px: 0, py: 0, a: clamp(p * 5) }),
  flip: (u, e, p) => (u.dir === 'left' || u.dir === 'right' ? { sx: e, a: p > 0 ? 1 : 0 } : { sy: e, a: p > 0 ? 1 : 0 }),
  fold: (_, e) => ({ sy: Math.max(0, e), py: 0 }),
  stretch: (_, e, p) => ({ sx: 0.25 + 0.75 * e, sy: 2.4 - 1.4 * e, py: 1, a: clamp(p * 4) }),
  lean: (u, e) => {
    const [x, y] = AIM[u.dir === 'up' || u.dir === 'down' ? 'left' : u.dir]
    void y
    const far = x < 0 ? u.W - u.box.x + u.box.h : u.box.x + u.box.w + u.box.h
    return { x: -x * far * (1 - e), skew: Math.max(-0.5, Math.min(0.5, x * (1 - e) * 1.6)), py: 1 }
  },
  block: (u, e, p) => {
    const pad = u.text ? u.line.h * 0.08 : 0
    const box = { x: u.line.x - pad, y: u.line.y, w: u.line.w + pad * 2, h: u.line.h }
    const [q, k] = [clamp(e * 2), clamp(e * 2 - 1)]
    const span = (from: number, to: number): Box => (u.dir === 'left' ? { ...box, x: box.x + box.w * (1 - to), w: box.w * (to - from) } : u.dir === 'down' ? { ...box, y: box.y + box.h * from, h: box.h * (to - from) } : u.dir === 'up' ? { ...box, y: box.y + box.h * (1 - to), h: box.h * (to - from) } : { ...box, x: box.x + box.w * from, w: box.w * (to - from) })
    if (p >= 1) return {}
    const shown = span(0, k)
    return { clip: rects([u.text ? { x: shown.x - pad, y: shown.y - box.h * 0.2, w: shown.w + pad, h: shown.h + box.h * 0.4 } : shown]), cover: span(k, q) }
  },
  sweep: (u, e) => ({ clip: OPENINGS.sweep(grown(u), clamp(e), u.dir) }),
  part: (u, e) => ({ clip: OPENINGS.part(grown(u), clamp(e), u.dir) }),
  iris: (u, e) => ({ clip: OPENINGS.iris(grown(u), clamp(e)) }),
  pane: (u, e) => ({ clip: OPENINGS.pane(grown(u), clamp(e)) }),
  blinds: (u, e) => ({ clip: OPENINGS.blinds(grown(u), clamp(e), u.dir) }),
  tiles: (u, e) => ({ clip: OPENINGS.tiles(grown(u), clamp(e)) }),
  storeys: (u, e) => ({ clip: OPENINGS.storeys(grown(u), clamp(e)) }),
  strips: (u, e) => {
    const { x, y, w, h } = grown(u)
    const n = 7
    const upright = u.dir === 'up' || u.dir === 'down'
    return { copies: Array.from({ length: n }, (_, i) => {
      const q = 1 - e
      const way = i % 2 ? 1 : -1
      return upright ? { clip: rects([{ x: x + (i * w) / n, y, w: w / n + 0.6, h }]), y: way * h * q } : { clip: rects([{ x, y: y + (i * h) / n, w, h: h / n + 0.6 }]), x: way * w * q }
    }) }
  },
  lower: (u, e) => ({ y: -(u.box.y + u.box.h) * (1 - e) }),
  pieces: (u, e, p) => { const [x, y] = AIM[u.dir]; return { x: -x * u.part.w * 0.3 * (1 - e), y: -y * u.part.h * 0.3 * (1 - e), a: clamp(p * 3) } },
  tumble: (u, e, p) => ({ y: -u.part.h * 0.8 * (1 - e), rot: (u.r - 0.5) * 3.4 * (1 - p), a: clamp(p * 5) }),
}

function grown(u: Unit): Box {
  const pad = u.text ? u.line.h * 0.16 : 0
  return { x: u.line.x - pad, y: u.line.y - pad, w: u.line.w + pad * 2, h: u.line.h + pad * 2 }
}

/** How a part goes. `q` runs from 0, still there, to 1, gone. */
export const EXITS: Record<string, (box: Box, q: number, W: number, H: number) => State> = {
  fade: (_, q) => ({ a: 1 - q }),
  focus: (_, q, W, H) => ({ a: 1 - q, blur: q * Math.min(W, H) * 0.03 }),
  up: (b, q) => ({ y: -(b.y + b.h) * q }),
  down: (b, q, _, H) => ({ y: (H - b.y) * q }),
  left: (b, q) => ({ x: -(b.x + b.w) * q }),
  right: (b, q, W) => ({ x: (W - b.x) * q }),
  shrink: (_, q) => ({ sx: 1 - q, sy: 1 - q }),
  grow: (_, q) => ({ sx: 1 + q * 0.6, sy: 1 + q * 0.6, a: 1 - q }),
  wipe: (b, q) => ({ clip: OPENINGS.sweep({ x: b.x - b.h * 0.1, y: b.y - b.h * 0.1, w: b.w + b.h * 0.2, h: b.h * 1.2 }, 1 - q, 'left') }),
  fold: (_, q) => ({ sy: 1 - q, py: 0 }),
}

/** What a part goes on doing. `turn` is a whole number of rounds in the film, so the end meets the start. */
export function kept(id: string, box: Box, t: number, seconds: number, at: number, W: number, H: number): State | undefined {
  const rounds = Math.max(1, Math.round(seconds / 4))
  const turn = ((t / seconds) * rounds) % 1
  const wave = Math.sin((turn + at * 0.17) * Math.PI * 2)
  const small = Math.min(W, H)
  if (id === 'float') return { y: wave * small * 0.014 }
  if (id === 'sideways') return { x: wave * small * 0.02 }
  if (id === 'pulse') return { sx: 1 + (1 + wave) * 0.02, sy: 1 + (1 + wave) * 0.02 }
  if (id === 'beat') { const k = 0.07 * (Math.exp(-(((turn - 0.12) / 0.045) ** 2)) + 0.7 * Math.exp(-(((turn - 0.3) / 0.06) ** 2))); return { sx: 1 + k, sy: 1 + k } }
  if (id === 'sway') return { rot: wave * 0.035, px: 0.5, py: 1 }
  if (id === 'turn') return { rot: (t / seconds) * Math.max(1, Math.round(seconds / 8)) * Math.PI * 2 }
  if (id === 'hop') { const k = turn < 0.3 ? Math.sin((turn / 0.3) * Math.PI) : 0; return { y: -k * Math.min(box.h * 0.25, small * 0.05) } }
  if (id === 'nudge') return { x: turn < 0.22 ? Math.sin((turn / 0.22) * Math.PI * 6) * (1 - turn / 0.22) * small * 0.012 : 0 }
  if (id === 'blink') return { a: 0.72 + 0.28 * Math.cos(turn * Math.PI * 2) }
  if (id === 'sheen') return { sheen: turn }
  if (id === 'orbit') { const a = (turn + at * 0.17) * Math.PI * 2; return { x: Math.cos(a) * small * 0.014, y: Math.sin(a) * small * 0.014 } }
  if (id === 'tilt') return { skew: wave * 0.05, sx: 1 - Math.abs(wave) * 0.025 }
  if (id === 'wobble') { const k = turn < 0.35 ? Math.sin((turn / 0.35) * Math.PI * 5) * (1 - turn / 0.35) : 0; return { rot: k * 0.05 } }
  if (id === 'jelly') { const k = turn < 0.4 ? Math.sin((turn / 0.4) * Math.PI * 4) * (1 - turn / 0.4) : 0; return { sx: 1 + k * 0.06, sy: 1 - k * 0.06, py: 1 } }
  if (id === 'flicker') { const n = Math.floor(turn * 40); return { a: turn < 0.2 && chance(n + at * 7) < 0.4 ? 0.35 : 1 } }
  return undefined
}

const LAYERS: HTMLCanvasElement[] = []
let depth = 0
/** Draws several shapes as one picture, so they fade and blur together. */
export function onLayer(ctx: CanvasRenderingContext2D, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = (LAYERS[depth] ??= document.createElement('canvas'))
  const { width, height } = ctx.canvas
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
  const layer = canvas.getContext('2d')!
  layer.setTransform(1, 0, 0, 1, 0, 0)
  layer.clearRect(0, 0, width, height)
  layer.setTransform(ctx.getTransform())
  depth += 1
  layer.save()
  paint(layer)
  layer.restore()
  depth -= 1
  return canvas
}

/** Draws something in the state it has now. `many` says whether it is made of several shapes. */
export function show(ctx: CanvasRenderingContext2D, state: State, box: Box, many: boolean, colour: string, paint: (ctx: CanvasRenderingContext2D) => void) {
  const { x = 0, y = 0, sx = 1, sy = 1, rot = 0, skew = 0, a = 1, blur = 0, px = 0.5, py = 0.5, clip, copies, cover, sheen } = state
  if (a <= 0 || sx === 0 || sy === 0) return
  ctx.save()
  if (clip) ctx.clip(clip)
  if (x || y || rot || skew || sx !== 1 || sy !== 1) {
    const [cx, cy] = [box.x + box.w * px, box.y + box.h * py]
    ctx.translate(cx + x, cy + y)
    if (rot) ctx.rotate(rot)
    if (skew) ctx.transform(1, 0, skew, 1, 0, 0)
    ctx.scale(sx, sy)
    ctx.translate(-cx, -cy)
  }
  const soft = blur > 0.3 && 'filter' in ctx
  const scale = Math.hypot(ctx.getTransform().a, ctx.getTransform().b)
  if (copies) {
    const layer = many ? onLayer(ctx, paint) : undefined
    const from = ctx.getTransform().inverse()
    for (const copy of copies) {
      if (copy.a != null && copy.a <= 0) continue
      ctx.save()
      ctx.globalAlpha *= copy.a ?? 1
      if (copy.clip) { ctx.clip(copy.clip) }
      ctx.translate(copy.x ?? 0, copy.y ?? 0)
      if (layer) { ctx.transform(from.a, from.b, from.c, from.d, from.e, from.f); ctx.drawImage(layer, 0, 0) } else paint(ctx)
      ctx.restore()
    }
  } else if (sheen != null || (many && (a < 1 || soft))) {
    const layer = onLayer(ctx, (inner) => {
      paint(inner)
      if (sheen == null) return
      // A band of light on the logo slope, only where the part itself is.
      const wide = Math.max(box.w, box.h) * 0.22
      const at = box.x - wide * 2 + clamp(sheen / 0.6) * (box.w + box.h * 0.4 + wide * 4)
      inner.globalCompositeOperation = 'source-atop'
      for (const [half, strength] of [[1, 0.12], [0.6, 0.14], [0.25, 0.16]]) {
        inner.fillStyle = `rgba(255,255,255,${strength})`
        inner.fill(poly([[at - wide * half, box.y], [at + wide * half, box.y], [at + wide * half - box.h * 0.4, box.y + box.h], [at - wide * half - box.h * 0.4, box.y + box.h]]))
      }
    })
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha *= a
    if (soft) ctx.filter = `blur(${(blur * scale).toFixed(1)}px)`
    ctx.drawImage(layer, 0, 0)
  } else {
    ctx.globalAlpha *= a
    if (soft) ctx.filter = `blur(${(blur * scale).toFixed(1)}px)`
    paint(ctx)
  }
  ctx.restore()
  if (cover && cover.w > 0 && cover.h > 0) {
    ctx.save()
    ctx.fillStyle = colour
    ctx.fillRect(cover.x, cover.y, cover.w, cover.h)
    ctx.restore()
  }
}
