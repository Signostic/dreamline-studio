import { COLOUR } from './brand'

/**
 * Backgrounds, words and dials that never stop moving. Each one is worked out for any moment `t`, from 0 to 1,
 * and ends where it began, so a page, a film, a GIF and a web page all draw the same thing.
 * The ideas come from React Bits by David Haz (see public/licenses/react-bits.txt), redrawn here in flat brand colour.
 */
export type LiveArgs = { id: string; w: number; h: number; n: number; seed: number; main: string; rest: string; accent: string; on: string; ink?: string; text?: string; type?: number; mirror?: boolean }
export type LiveShape = { d: string; fill?: string; stroke?: string; sw?: number; a?: number } | { text: string; x: number; y: number; size: number; fill: string; weight: number; rot?: number; a?: number; clip?: [number, number, number, number] }

export type LiveSpec = { id: string; label: string; about: string; from: string; count: [number, number, number]; counts: string }
/** `from` names the React Bits pieces that gave the idea. */
export const LIVE: LiveSpec[] = [
  { id: 'dotwave', label: 'Field of dots', about: 'Dots that swell as a wave goes by', from: 'DotGrid, DotField', count: [8, 18, 36], counts: 'Across' },
  { id: 'threads', label: 'Threads', about: 'Fine lines that part and meet again', from: 'Threads, WebThreads', count: [6, 18, 40], counts: 'Lines' },
  { id: 'swell', label: 'Swell', about: 'Bands of colour that roll like water', from: 'LineWaves, GradientWaves', count: [3, 6, 12], counts: 'Bands' },
  { id: 'curtain', label: 'Upright waves', about: 'Upright lines that sway as if in a breeze', from: 'Waves, PatternWaves', count: [12, 32, 70], counts: 'Lines' },
  { id: 'beams', label: 'Beams', about: 'Slanted bands of light that cross the page', from: 'Beams, SlicedWaves', count: [3, 7, 14], counts: 'Beams' },
  { id: 'rays', label: 'Evening rays', about: 'Light that fans out from one corner', from: 'LightRays, SideRays', count: [4, 9, 18], counts: 'Rays' },
  { id: 'rows', label: 'Sliding windows', about: 'Tilted rows of windows that pass each other', from: 'GridMotion, LogoLoop', count: [3, 6, 12], counts: 'Rows' },
  { id: 'pixels', label: 'Pixels', about: 'Small squares that gather and thin out', from: 'PixelBlast, Dither', count: [14, 28, 48], counts: 'Across' },
  { id: 'radar', label: 'Radar', about: 'A sweep that turns over rings, with a few finds', from: 'Radar', count: [3, 6, 12], counts: 'Rings' },
  { id: 'shift', label: 'Drifting windows', about: 'A wall of windows that slides, lights on here and there', from: 'ShapeGrid', count: [4, 8, 16], counts: 'Across' },
  { id: 'bundles', label: 'Bundled lines', about: 'Lines that travel together and bend', from: 'FloatingLines, FluxLines', count: [6, 16, 36], counts: 'Lines' },
  { id: 'silk', label: 'Folded cloth', about: 'Soft folds in flat steps of one colour', from: 'Silk, LiquidChrome', count: [6, 12, 24], counts: 'Folds' },
  { id: 'ripples', label: 'Ripples', about: 'Rings that spread from one point', from: 'MagicRings, RippleGrid', count: [4, 8, 16], counts: 'Rings' },
  { id: 'needles', label: 'Compass needles', about: 'Short lines that turn to face something passing', from: 'MagnetLines', count: [6, 12, 24], counts: 'Across' },
  { id: 'fall', label: 'Falling squares', about: 'Small squares that drift down like petals', from: 'PixelSnow, Particles', count: [20, 60, 160], counts: 'Squares' },
  { id: 'corridor', label: 'Corridor', about: 'Frames that come toward you, one after another', from: 'LightTunnel, Hyperspeed', count: [4, 9, 18], counts: 'Frames' },
  { id: 'spiral', label: 'Turning lines', about: 'Lines set around a centre that slowly turn', from: 'LineSpiral, PrismaticBurst', count: [16, 44, 90], counts: 'Lines' },
  { id: 'slats', label: 'Slats', about: 'Blinds that open and close across the page', from: 'GradientBlinds, MicroSlats', count: [6, 14, 30], counts: 'Slats' },
  { id: 'meter', label: 'City meter', about: 'Towers that rise and fall like sound', from: 'ShapeWaves, VoicePill', count: [8, 20, 44], counts: 'Towers' },
  { id: 'sun', label: 'Dotted sun', about: 'A sun made of dots that climbs and sets', from: 'HalftoneReveal, Dither', count: [18, 34, 60], counts: 'Across' },
  { id: 'net', label: 'Joined points', about: 'Points that drift, with a line between neighbours', from: 'Particles, ParticleRays', count: [10, 26, 50], counts: 'Points' },
  { id: 'landform', label: 'Moving contours', about: 'Contour lines over ground that shifts', from: 'Topography', count: [4, 8, 14], counts: 'Lines' },
  { id: 'cubes', label: 'Rising blocks', about: 'City blocks that rise and fall in a wave', from: 'Cubes', count: [4, 7, 12], counts: 'Across' },
]
/** Words and dials that move. They hold their own words, so they sit with the charts and lists. */
export const LIVE_WORDS = ['ring', 'loop', 'passing', 'rotate', 'finder', 'tank', 'dial']
const ids = new Set([...LIVE.map((item) => item.id), ...LIVE_WORDS])
export const isLive = (id: string | undefined): id is string => ids.has(id ?? '')

const TAU = Math.PI * 2
const r = (n: number) => Math.round(n * 10) / 10
const chance = (n: number, seed = 0) => { const v = Math.sin(n * 127.1 + seed * 311.7 + 11.7) * 43758.5453; return v - Math.floor(v) }
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (n: number) => { const p = clamp(n); return p * p * (3 - 2 * p) }
const wrap = (n: number) => ((n % 1) + 1) % 1
const poly = (points: number[][]) => `M${points.map(([x, y]) => `${r(x)} ${r(y)}`).join('L')}Z`
const line = (points: number[][]) => `M${points.map(([x, y]) => `${r(x)} ${r(y)}`).join('L')}`
const rect = (x: number, y: number, w: number, h: number) => `M${r(x)} ${r(y)}h${r(w)}v${r(h)}h${r(-w)}z`
const disc = (x: number, y: number, q: number) => `M${r(x - q)} ${r(y)}a${r(q)} ${r(q)} 0 1 1 ${r(q * 2)} 0a${r(q)} ${r(q)} 0 1 1 ${r(-q * 2)} 0z`
/** The logo window. */
const pane = (x: number, y: number, w: number, h: number) => poly([[x, y], [x + w, y + h * 0.3], [x + w, y + h], [x, y + h * 0.88]])
const many = <T,>(n: number, make: (i: number) => T) => Array.from({ length: Math.max(0, Math.round(n)) }, (_, i) => make(i))
export const mix = (a: string, b: string, k: number) => {
  const at = (hex: string, i: number) => Number.parseInt(hex.slice(i, i + 2), 16)
  return `#${[1, 3, 5].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * k).toString(16).padStart(2, '0')).join('')}`
}

export const HEAD = "'Red Hat Display', Arial, sans-serif"
let pen: CanvasRenderingContext2D | null = null
const widths = new Map<string, number>()
/** How wide some words are in the title face, at a size of 100. */
function wide(text: string, weight = 700): number {
  const key = `${weight}${text}`
  const known = widths.get(key)
  if (known) return known
  pen ??= document.createElement('canvas').getContext('2d')!
  pen.font = `${weight} 100px ${HEAD}`
  const w = pen.measureText(text).width || text.length * 55
  if (document.fonts?.check?.(pen.font)) widths.set(key, w)
  return w
}

export function liveShapes(args: LiveArgs, t: number): LiveShape[] {
  const { id, w, h, seed, main, rest, accent, on } = args
  const n = Math.max(1, args.n)
  const p = t * TAU
  const g = Math.min(w, h)
  const big = Math.max(w, h)
  switch (id) {
    case 'dotwave': {
      const cell = w / n
      const rows = Math.ceil(h / cell)
      const [quiet, loud] = [[] as string[], [] as string[]]
      for (let y = 0; y < rows; y += 1) for (let x = 0; x < n; x += 1) {
        const v = 0.5 + 0.5 * Math.sin((x / n) * 7 + (y / rows) * 4 + seed + Math.sin(y * 0.4 + p) * 0.7 - p * 2)
        ;(v > 0.93 ? loud : quiet).push(disc((x + 0.5) * cell, (y + 0.5) * cell, cell * (0.06 + 0.3 * v * v)))
      }
      return [{ d: quiet.join(''), fill: main }, { d: loud.join(''), fill: accent }]
    }
    case 'threads': return many(n, (i) => {
      const k = i / Math.max(1, n - 1) - 0.5
      const points = many(49, (j) => {
        const x = j / 48
        const open = Math.sin(x * Math.PI * 1.15 + 0.15) ** 2
        return [x * w, h * (0.5 + k * open * 0.95 + 0.09 * Math.sin(x * 6 + p + k * 5 + seed) * (0.3 + open) + 0.05 * Math.sin(x * 11 - p * 2 + i))]
      })
      return { d: line(points), stroke: i === Math.floor(n * 0.62) ? accent : i % 3 ? main : rest, sw: Math.max(1, g * (i === Math.floor(n * 0.62) ? 0.007 : 0.0035)) }
    })
    case 'swell': return many(n, (i) => {
      const base = (h * (i + 0.6)) / (n + 0.4)
      const tone = i === Math.floor(n * 0.55) ? accent : mix(rest, main, i / Math.max(1, n - 1))
      const top = many(33, (j) => { const x = j / 32; return [x * w, base + g * 0.055 * Math.sin(x * (4 + (i % 3)) + i * 1.7 + seed + p * (i % 2 ? 1 : -1)) + g * 0.03 * Math.sin(x * 9 + i - p * 2)] })
      return { d: poly([...top, [w, h], [0, h]]), fill: tone }
    })
    case 'curtain': return many(n + 1, (i) => {
      const x0 = (w * i) / n
      const lit = i === Math.round(n * 0.7)
      return { d: line(many(29, (j) => { const y = j / 28; return [x0 + (w / n) * 1.6 * Math.sin(y * 5 + i * 0.22 + seed + p) * Math.sin(y * 2.2 + i * 0.09 - p), y * h] })), stroke: lit ? accent : i % 4 ? main : rest, sw: Math.max(1, (w / n) * (lit ? 0.4 : 0.14)) }
    })
    case 'beams': return many(n, (i) => {
      const span = w + h * 0.6
      const at = wrap((i + chance(i, seed) * 0.6) / n + t) * (span + g * 0.5) - h * 0.6 - g * 0.25
      const wide_ = (span / n) * (0.18 + chance(i + 40, seed) * 0.45)
      return { d: poly([[at + h * 0.6, 0], [at + h * 0.6 + wide_, 0], [at + wide_, h], [at, h]]), fill: i === Math.floor(n / 2) ? accent : i % 2 ? main : rest }
    })
    case 'rays': {
      const far = Math.hypot(w, h) * 1.2
      return many(n, (i) => {
        const mid = ((i + 0.5) / n) * (Math.PI / 2) + 0.05 * Math.sin(p + i * 1.9 + seed)
        const half = (Math.PI / 4 / n) * (0.45 + 0.4 * (0.5 + 0.5 * Math.sin(p * (i % 2 ? 1 : 2) + i * 2.3)))
        return { d: poly([[0, 0], [Math.cos(mid - half) * far, Math.sin(mid - half) * far], [Math.cos(mid + half) * far, Math.sin(mid + half) * far]]), fill: i === Math.floor(n * 0.45) ? accent : i % 2 ? main : rest }
      })
    }
    case 'rows': {
      const high = (h * 1.5) / n
      const cell = high * 0.9
      const out: Record<string, string[]> = {}
      for (let y = 0; y < n + 1; y += 1) {
        const cols = 6
        const count = Math.ceil((w * 1.3) / cell / cols) + 1
        const slide = (y % 2 ? t : 1 - t) * cols * cell
        for (let x = 0; x < count * cols; x += 1) {
          const kind = chance((x % cols) + y * 17, seed)
          const px = x * cell - cols * cell + slide
          if (px > w + cell || px < -cell) continue
          const tone = kind > 0.9 ? accent : kind > 0.45 ? main : rest
          ;(out[tone] ??= []).push(pane(px, y * high - h * 0.25 + px * 0.16, cell * 0.8, high * 0.86))
        }
      }
      return Object.entries(out).map(([fill, d]) => ({ d: d.join(''), fill }))
    }
    case 'pixels': {
      const cell = w / n
      const rows = Math.ceil(h / cell)
      const out: string[][] = [[], [], []]
      for (let y = 0; y < rows; y += 1) for (let x = 0; x < n; x += 1) {
        const [u, v] = [x / n, y / n]
        const field = Math.sin(u * 5 + seed + p) + Math.sin(v * 6 - p + u * 3) + Math.sin((u + v) * 4 + Math.cos(p + seed) * 1.5)
        const grain = chance(x * 31 + y * 57, seed) * 1.7
        const k = field * 0.6 + grain - 0.8
        if (k <= 0) continue
        const s = cell * Math.min(0.9, 0.25 + k * 0.6)
        out[field > 2.15 ? 2 : k > 0.75 ? 1 : 0].push(rect((x + 0.5) * cell - s / 2, (y + 0.5) * cell - s / 2, s, s))
      }
      return [{ d: out[0].join(''), fill: rest }, { d: out[1].join(''), fill: main }, { d: out[2].join(''), fill: accent }]
    }
    case 'radar': {
      const [cx, cy, far] = [w / 2, h / 2, Math.hypot(w, h) / 2]
      const turn = p - Math.PI / 2
      const step = 0.05
      const tail: LiveShape[] = many(14, (i) => {
        const [a, b] = [turn - i * step, turn - (i + 1) * step - 0.004]
        return { d: poly([[cx, cy], [cx + Math.cos(a) * far, cy + Math.sin(a) * far], [cx + Math.cos(b) * far, cy + Math.sin(b) * far]]), fill: mix(main, on, i / 14) }
      })
      const finds = many(5, (i) => {
        const at = chance(i + 3, seed) * TAU
        const reach = far * (0.2 + 0.45 * chance(i + 9, seed))
        const since = wrap((turn - at) / TAU)
        const q = g * 0.016 * (1 + 1.5 * (1 - smooth(since * 2.2)))
        return pane(cx + Math.cos(at) * reach - q, cy + Math.sin(at) * reach - q, q * 2, q * 2.2)
      })
      return [...tail.reverse(), { d: many(n, (i) => disc(cx, cy, (far * (i + 1)) / n)).join('') + line([[cx, 0], [cx, h]]) + line([[0, cy], [w, cy]]), stroke: rest, sw: Math.max(1, g * 0.003) }, { d: finds.join(''), fill: accent }]
    }
    case 'shift': {
      const cell = w / n
      const high = cell * 1.15
      const rows = Math.ceil(h / high) + 2
      const out: string[][] = [[], []]
      for (let y = -5; y < rows; y += 1) for (let x = -5; x < n + 1; x += 1) {
        // The pattern repeats every four, so sliding four places both ways brings it back.
        const [px, py] = [(x + t * 4) * cell, (y + t * 4) * high]
        if (px < -cell || py < -high || py > h) continue
        const key = ((x % 4) + 4) % 4 + (((y % 4) + 4) % 4) * 4
        const on_ = wrap(chance(key, seed) + t) < 0.11
        out[on_ ? 1 : 0].push(pane(px + cell * 0.16, py + high * 0.1, cell * 0.66, high * 0.76))
      }
      return [{ d: out[0].join(''), fill: main }, { d: out[1].join(''), fill: accent }]
    }
    case 'bundles': return many(n, (i) => {
      const k = i / n
      const set = i % 3
      const points = many(41, (j) => { const x = j / 40; return [x * w * 1.04 - w * 0.02, h * (0.25 + set * 0.25) + g * 0.24 * Math.sin(x * 3.4 + set * 1.9 + seed + p * (set === 1 ? -1 : 1)) + g * 0.3 * (k - 0.5) * Math.sin(x * 2.2 + p + set)] })
      return { d: line(points), stroke: set === 1 ? (i === Math.floor(n / 2) - (Math.floor(n / 2) % 3) + 1 ? accent : main) : set ? rest : main, sw: Math.max(1, g * 0.004) }
    })
    case 'silk': return many(n, (i) => {
      const at = (k: number, y: number) => ((w * 1.3 * k) / n) - w * 0.15 + g * 0.12 * Math.sin(y * 3 + k * 0.7 + seed + p) + g * 0.05 * Math.sin(y * 6 - k + p * 2)
      const left = many(15, (j) => [at(i, j / 14), (h * j) / 14])
      const lit = i === Math.floor(n * 0.6)
      const right = many(15, (j) => [at(i + (lit ? 0.35 : 1), j / 14) + 1, (h * j) / 14]).reverse()
      const shade = 0.5 + 0.5 * Math.sin(i * 1.3 + seed)
      return { d: poly([...left, ...right]), fill: lit ? accent : mix(main, rest, Math.round(shade * 3) / 3) }
    })
    case 'ripples': {
      const [cx, cy] = [w * (0.3 + 0.4 * chance(1, seed)), h * (0.35 + 0.3 * chance(2, seed))]
      const far = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy))
      // Every fourth ring is lit, and the rings move out four places a round, so the round ends as it began.
      const all = Math.max(4, Math.round(n / 4) * 4)
      return [...many(all, (i) => { const k = ((i + t * 4) % all) / all; return { d: disc(cx, cy, Math.max(0.5, far * k)), stroke: i % 4 === 1 ? accent : i % 2 ? main : rest, sw: Math.max(1, g * 0.05 * (1 - k) + g * 0.004) } }), { d: disc(cx, cy, g * (0.02 + 0.012 * Math.sin(p))), stroke: accent, sw: g * 0.02 }]
    }
    case 'needles': {
      const cell = w / n
      const rows = Math.ceil(h / cell)
      const [mx, my] = [w * (0.5 + 0.38 * Math.cos(p + seed)), h * (0.5 + 0.38 * Math.sin(p * 2 + seed))]
      const out: string[][] = [[], [], []]
      for (let y = 0; y < rows; y += 1) for (let x = 0; x < n; x += 1) {
        const [cx, cy] = [(x + 0.5) * cell, (y + 0.5) * cell]
        const a = Math.atan2(my - cy, mx - cx)
        const near = Math.hypot(mx - cx, my - cy) / big
        const [dx, dy] = [Math.cos(a) * cell * 0.36, Math.sin(a) * cell * 0.36]
        out[near < 0.13 ? 2 : near < 0.4 ? 1 : 0].push(line([[cx - dx, cy - dy], [cx + dx, cy + dy]]))
      }
      return [rest, main, accent].map((stroke, i) => ({ d: out[i].join(''), stroke, sw: Math.max(1, cell * 0.12) }))
    }
    case 'fall': {
      const out: string[][] = [[], [], []]
      many(n, (i) => {
        const depth = chance(i + 5, seed)
        const s = g * (0.008 + 0.026 * depth)
        const y = wrap(chance(i + 60, seed) + t * (depth > 0.6 ? 2 : 1)) * (h + s * 4) - s * 2
        const x = chance(i, seed) * w + g * 0.03 * Math.sin(p * 2 + i)
        const lean = s * 0.45 * Math.sin(p * 3 + i * 2)
        out[i % 9 === 4 ? 2 : depth > 0.5 ? 1 : 0].push(poly([[x - s, y - s + lean], [x + s, y - s - lean], [x + s, y + s - lean], [x - s, y + s + lean]]))
      })
      return [rest, main, accent].map((fill, i) => ({ d: out[i].join(''), fill }))
    }
    case 'corridor': {
      const [cx, cy] = [w * 0.5, h * 0.48]
      const all = Math.max(4, Math.round(n / 4) * 4)
      return [...many(all, (i) => ({ i, k: ((i + t * 4) % all) / all })).sort((a, b) => b.k - a.k).map(({ i, k }) => {
        const s = k ** 2.4 * 1.9
        const [hw, hh] = [w * s, h * s]
        return { d: poly([[cx - hw, cy - hh], [cx + hw, cy - hh * 0.62], [cx + hw, cy + hh], [cx - hw, cy + hh * 0.86]]), fill: i % 4 === 1 ? accent : i % 2 ? main : i % 4 ? rest : on }
      })]
    }
    case 'spiral': {
      const [cx, cy] = [w / 2, h / 2]
      const out: string[][] = [[], [], []]
      const every = Math.max(2, Math.round(n / 16) * 2)
      const all = every * Math.max(3, Math.round(n / every))
      many(all, (i) => {
        const a = (i / all) * TAU + (p / all) * every
        const lit = i % every === 0
        const inner = big * (0.1 + 0.05 * Math.sin(a * 3 + p))
        const outer = big * (0.42 + 0.1 * Math.sin(a * 2 - p))
        out[lit ? 2 : i % 2].push(line([[cx + Math.cos(a) * inner, cy + Math.sin(a) * inner], [cx + Math.cos(a + 0.5) * outer, cy + Math.sin(a + 0.5) * outer]]))
      })
      return [rest, main, accent].map((stroke, i) => ({ d: out[i].join(''), stroke, sw: Math.max(1, (big / all) * (i === 2 ? 0.4 : 0.22)) }))
    }
    case 'slats': return many(n, (i) => {
      const band = h / n
      const open = 0.12 + 0.78 * (0.5 + 0.5 * Math.sin(i * 0.5 + seed - p))
      return { d: poly([[0, i * band], [w, i * band + band * 0.12], [w, i * band + band * 0.12 + band * open], [0, i * band + band * open]]), fill: i === Math.floor(n * 0.4) ? accent : i % 2 ? rest : main }
    })
    case 'meter': return many(n, (i) => {
      const cell = w / n
      const k = 0.2 + 0.3 * chance(i, seed) + 0.17 * Math.sin(p * 2 + i * 0.9) + 0.13 * Math.sin(p + i * 0.35 + seed)
      const tall = h * Math.max(0.06, k)
      return { d: poly([[i * cell + cell * 0.1, h - tall], [i * cell + cell * 0.9, h - tall + cell * 0.24], [i * cell + cell * 0.9, h + 1], [i * cell + cell * 0.1, h + 1]]), fill: i === Math.floor(n * 0.62) ? accent : i % 3 ? main : rest }
    })
    case 'sun': {
      const cell = w / n
      const rows = Math.ceil(h / (cell * 0.88)) + 1
      const [cx, cy, q] = [w * 0.5, h * (0.56 - 0.16 * Math.cos(p)), g * 0.4]
      const [sun, sky] = [[] as string[], [] as string[]]
      for (let y = 0; y < rows; y += 1) for (let x = 0; x <= n; x += 1) {
        const [px, py] = [(x + (y % 2) / 2) * cell, y * cell * 0.88]
        const d = Math.hypot(px - cx, py - cy) / q
        if (d < 1) sun.push(disc(px, py, cell * (0.2 + 0.32 * clamp((1 - d) * 2.2))))
        else sky.push(disc(px, py, cell * Math.max(0.05, 0.24 - (d - 1) * 0.14)))
      }
      return [{ d: sky.join(''), fill: main }, { d: sun.join(''), fill: accent }]
    }
    case 'net': {
      const at = many(n, (i) => [w * chance(i, seed) + g * 0.07 * Math.sin(p + i * 2.1), h * chance(i + 70, seed) + g * 0.07 * Math.cos(p * (i % 2 ? 1 : -1) + i)])
      const reach = Math.sqrt((w * h) / n) * 1.35
      const lines: LiveShape[] = []
      at.forEach(([x, y], i) => at.slice(i + 1).forEach(([u, v]) => { const d = Math.hypot(x - u, y - v); if (d < reach) lines.push({ d: line([[x, y], [u, v]]), stroke: rest, sw: Math.max(0.6, g * 0.006 * (1 - d / reach)) }) }))
      const s = g * 0.016
      return [...lines, { d: at.filter((_, i) => i % 7 !== 3).map(([x, y]) => pane(x - s, y - s, s * 2, s * 2.2)).join(''), fill: main }, { d: at.filter((_, i) => i % 7 === 3).map(([x, y]) => pane(x - s * 1.6, y - s * 1.6, s * 3.2, s * 3.5)).join(''), fill: accent }]
    }
    case 'landform': {
      const cell = big / 34
      const [cols, rows] = [Math.ceil(w / cell), Math.ceil(h / cell)]
      const high = (x: number, y: number) => { const [u, v] = [(x * cell) / g, (y * cell) / g]; return Math.sin(u * 3.1 + seed + 0.7 * Math.sin(p)) + Math.sin(v * 2.7 - seed + 0.7 * Math.cos(p)) + 0.6 * Math.sin((u + v) * 3.6 + p) }
      const field = many(rows + 1, (y) => many(cols + 1, (x) => high(x, y)))
      return many(n, (i) => {
        const level = -2.1 + (4.2 * (i + 0.5)) / n
        const out: string[] = []
        for (let y = 0; y < rows; y += 1) for (let x = 0; x < cols; x += 1) {
          const [a, b, c, d] = [field[y][x], field[y][x + 1], field[y + 1][x + 1], field[y + 1][x]]
          const cut: number[][] = []
          if (a < level !== b < level) cut.push([x + (level - a) / (b - a), y])
          if (b < level !== c < level) cut.push([x + 1, y + (level - b) / (c - b)])
          if (d < level !== c < level) cut.push([x + (level - d) / (c - d), y + 1])
          if (a < level !== d < level) cut.push([x, y + (level - a) / (d - a)])
          for (let k = 0; k + 1 < cut.length; k += 2) out.push(line([[cut[k][0] * cell, cut[k][1] * cell], [cut[k + 1][0] * cell, cut[k + 1][1] * cell]]))
        }
        return { d: out.join(''), stroke: i === Math.floor(n * 0.7) ? accent : i % 2 ? main : rest, sw: Math.max(1, g * (i === Math.floor(n * 0.7) ? 0.008 : 0.004)) }
      })
    }
    case 'cubes': {
      const s = w / (n * 1.72)
      const out: LiveShape[] = []
      const rows = Math.ceil(h / (s * 0.5)) + 5
      const lit = [Math.round(rows * 0.45), Math.round(n / 2)]
      for (let y = -3; y < rows; y += 1) for (let x = -1; x <= n; x += 1) {
        const cx = (x + (Math.abs(y) % 2) / 2 + 0.25) * s * 1.72 + s * 0.4
        const up = s * (0.42 + 0.36 * Math.sin(x * 0.8 + y * 0.45 + seed - p))
        const cy = y * s * 0.5 - up + s
        const hot = y === lit[0] && x === lit[1]
        const [top, left, right] = hot ? [accent, mix(accent, COLOUR.basalt, 0.18), mix(accent, COLOUR.basalt, 0.34)] : [rest, main, mix(main, on, 0.35)]
        const [a, b] = [s * 0.86 * 0.8, s * 0.5 * 0.8]
        const deep = up + s * 0.08
        out.push({ d: poly([[cx - a, cy], [cx, cy + b], [cx, cy + b + deep], [cx - a, cy + deep]]), fill: left }, { d: poly([[cx + a, cy], [cx, cy + b], [cx, cy + b + deep], [cx + a, cy + deep]]), fill: right }, { d: poly([[cx, cy - b], [cx + a, cy], [cx, cy + b], [cx - a, cy]]), fill: top })
      }
      return out
    }
  }

  // Words and dials.
  const ink = args.ink ?? COLOUR.basalt
  const rows = (args.text ?? '').split('\n').map((item) => item.trim()).filter(Boolean)
  switch (id) {
    case 'ring': {
      const said = rows.join('  /  ') || ' '
      const q = g / 2
      const once = wide(`${said}  /  `)
      const size0 = q * 0.2
      const repeat = Math.max(1, Math.round((TAU * q * 0.86) / ((once * size0) / 100)))
      const text = `${said}  /  `.repeat(repeat)
      const size = ((TAU * q * 0.86) / wide(text)) * 100
      const radius = q - size
      let at = 0
      const letters = [...text].flatMap((c): LiveShape[] => {
        const cw = (wide(c) * size) / 100
        const a = ((at + cw / 2) / ((wide(text) * size) / 100)) * TAU + p - Math.PI / 2
        at += cw
        return c === ' ' ? [] : [{ text: c, x: w / 2 + Math.cos(a) * radius - Math.cos(a + Math.PI / 2) * (cw / 2), y: h / 2 + Math.sin(a) * radius - Math.sin(a + Math.PI / 2) * (cw / 2), size, fill: ink, weight: 700, rot: a + Math.PI / 2 }]
      })
      const s = radius * 0.62
      return [...letters, { d: pane(w / 2 - s * 0.5, h / 2 - s * 0.6, s, s * 1.2), fill: accent }]
    }
    case 'loop': {
      const text = `${rows.join('   ')}   `
      const size = Math.min(h * 0.3, w * 0.13, Math.max(w * 0.07, (w * 88) / Math.max(1, wide(rows.join('   ')))))
      const span = (wide(text) * size) / 100
      const laps = Math.max(1, Math.round((w * 1.2) / span))
      const y = (x: number) => h * 0.5 + size * 0.3 + h * 0.14 * Math.sin((x / w) * Math.PI * 1.6 - 0.4)
      // Letters are spaced along the bend itself, so they stay an even distance apart.
      const steps = 240
      const reach = w + size * 4
      const path: [number, number][] = [[-size * 2, 0]]
      for (let i = 1; i <= steps; i += 1) { const x = -size * 2 + (reach * i) / steps; const [px, far] = path[i - 1]; path.push([x, far + Math.hypot(x - px, y(x) - y(px))]) }
      const along = path[steps][1]
      const cells = [...text].map((c) => ({ c, w: (wide(c) * size) / 100 }))
      const round = cells.reduce((sum, item) => sum + item.w, 0)
      const out: LiveShape[] = []
      let [far, i] = [path.find(([x]) => x >= w * 0.03)![1] - (1 + wrap(t * laps)) * round, 0]
      while (far < along) for (const { c, w: cw } of cells) {
        const mid = far + cw / 2
        far += cw
        if (c === ' ' || mid < 0 || mid > along) continue
        while (i < steps - 1 && path[i + 1][1] < mid) i += 1
        const [a, b] = [path[i], path[i + 1]]
        const x = a[0] + (b[0] - a[0]) * ((mid - a[1]) / (b[1] - a[1]))
        const turn = Math.atan2(y(b[0]) - y(a[0]), b[0] - a[0])
        out.push({ text: c, x: x - (Math.cos(turn) * cw) / 2, y: y(x) - (Math.sin(turn) * cw) / 2, size, fill: ink, weight: 700, rot: turn })
      }
      return out
    }
    case 'passing': {
      const said_ = rows.length ? rows : ['']
      // At rest each line shows in full. Short lines repeat down the space.
      const size = Math.min((h / said_.length) * 0.78, w * 0.3, Math.max(w * 0.05, (w * 96) / Math.max(1, ...said_.map((said) => wide(said)))))
      const list = many(Math.max(1, Math.floor(h / (said_.length * size * 1.28))), () => said_).flat()
      const high = h / list.length
      return list.flatMap((said, i) => {
        const span = ((wide(said) + 60) * size) / 100
        const laps = Math.max(1, Math.round((w * 0.9) / span))
        const from = (i % 2 ? wrap(t * laps) : 1 - wrap(t * laps)) * span - span
        return many(Math.ceil(w / span) + 2, (k): LiveShape => ({ text: said, x: from + k * span, y: high * (i + 0.5) + size * 0.35, size, fill: i % 2 ? accent : ink, weight: 700, clip: [0, high * i, w, high] }))
      })
    }
    case 'rotate': {
      const [lead, ...list] = rows.length > 1 ? rows : ['', ...rows]
      const size = Math.min(h / (lead ? 2.6 : 1.4), ...[lead, ...list].map((said) => (w / Math.max(1, wide(said))) * 100))
      const top = h / 2 - (lead ? size * 1.15 : size * 0.575)
      const at = t * list.length
      const line_ = top + (lead ? size * 1.15 : 0)
      return [
        ...(lead ? [{ text: lead, x: 0, y: top + size * 0.85, size, fill: ink, weight: 700 }] : []),
        ...list.flatMap((said, i): LiveShape[] => {
          // Each line holds, then rolls up as the next one follows it in.
          const since = wrap((at - i) / list.length) * list.length
          const out = smooth((since - 0.78) / 0.22)
          const coming = since > list.length - 0.22 ? 1 - smooth((since - list.length + 0.22) / 0.22) : 1
          const shift = since < 1 ? -out : coming
          return Math.abs(shift) >= 1 ? [] : [{ text: said, x: 0, y: line_ + size * 0.85 + shift * size * 1.15, size, fill: accent, weight: 700, clip: [0, line_, w, size * 1.15] }]
        }),
      ]
    }
    case 'finder': {
      const words = rows.join(' ').split(/\s+/)
      let size = h
      let lines: { c: string; x: number; y: number; w: number }[] = []
      for (;;) {
        lines = []
        let [x, y] = [0, 0]
        const gap = size * 0.28
        for (const c of words) {
          const cw = (wide(c) * size) / 100
          if (x > 0 && x + cw > w - size * 0.3) { x = 0; y += 1 }
          lines.push({ c, x, y, w: cw })
          x += cw + gap
        }
        if (((y + 1) * 1.25 + 0.2) * size <= h && lines.every((item) => item.w <= w - size * 0.3)) break
        size *= 0.94
        if (size < 6) break
      }
      const at = t * words.length
      const [i, k] = [Math.floor(at) % words.length, smooth((at % 1 - 0.7) / 0.3)]
      const [a, b] = [lines[i], lines[(i + 1) % words.length]]
      const pad = size * 0.14
      const top = (h - (lines[lines.length - 1].y + 1) * 1.25 * size) / 2
      const [x, y, bw] = [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.w + (b.w - a.w) * k]
      const [l, u, rr, d] = [x + pad * 0.4, top + y * 1.25 * size + size * 0.02, x + bw + pad * 1.6, top + (y + 1) * 1.25 * size - size * 0.02]
      const c = size * 0.24
      return [
        ...lines.map((item, j): LiveShape => ({ text: item.c, x: item.x + pad, y: top + (item.y * 1.25 + 0.97) * size, size, fill: ink, weight: 700, a: 0.32 + 0.68 * (j === i ? 1 - k : j === (i + 1) % words.length ? k : 0) })),
        { d: line([[l, u + c], [l, u], [l + c, u]]) + line([[rr - c, u], [rr, u], [rr, u + c]]) + line([[rr, d - c], [rr, d], [rr - c, d]]) + line([[l + c, d], [l, d], [l, d - c]]), stroke: accent, sw: Math.max(1.5, size * 0.06) },
      ]
    }
    case 'tank':
    case 'dial': {
      const list = rows.map((item) => { const [, label = '', value = '0'] = item.match(/^(.*?):\s*(.*)$/) ?? ['', item, '0']; return { label, said: value, value: clamp((Number.parseFloat(value.replace(/[^\d.]/g, '')) || 0) / 100) } })
      const cell = w / Math.max(1, list.length)
      const type = Math.min(args.type ?? 16, cell / 7)
      return list.flatMap(({ label, said, value }, i): LiveShape[] => {
        const figure = Math.min(type * 2.6, cell * 0.26)
        const value_ = /\d/.test(said) && !/%/.test(said) ? `${said}%` : said
        const foot = id === 'tank' ? figure * 1.15 + type * 1.7 : type * 2.2
        const s = Math.max(10, Math.min(cell * 0.86, h - foot))
        const x = cell * i
        const top = Math.max(0, (h - s - foot) / 2)
        const name: LiveShape = { text: label, x, y: top + s + foot - type * 0.45, size: type, fill: ink, weight: 600 }
        if (id === 'tank') {
          const level = top + s * (1 - value)
          const wave = many(25, (j) => { const u = j / 24; return [x + s * u, Math.min(top + s, Math.max(top, level + (value > 0 && value < 1 ? s * 0.022 * Math.sin(u * 9 + p * 2 + i) + s * 0.012 * Math.sin(u * 5 - p + i) : 0)))] })
          return [{ d: rect(x, top, s, s), fill: rest }, { d: poly([...wave, [x + s, top + s], [x, top + s]]), fill: i ? main : accent }, { text: value_, x, y: top + s + figure, size: figure, fill: ink, weight: 700 }, name]
        }
        const number: LiveShape = { text: value_, x: x + s / 2 - (wide(value_) * s * 0.24) / 200, y: top + s / 2 + s * 0.085, size: s * 0.24, fill: ink, weight: 700 }
        const arc = (from: number, to: number, q: number) => line(many(49, (j) => { const a = -Math.PI * 1.25 + (from + (to - from) * (j / 48)) * Math.PI * 1.5; return [x + s / 2 + Math.cos(a) * q, top + s / 2 + Math.sin(a) * q] }))
        const q = s * 0.43
        const tip = clamp(value * (0.985 + 0.015 * Math.sin(p * 2 + i)))
        return [{ d: arc(0, 1, q), stroke: rest, sw: s * 0.09 }, ...(value > 0 ? [{ d: arc(0, tip, q), stroke: i ? main : accent, sw: s * 0.09 }] : []), number, name]
      })
    }
  }
  return []
}

/** Draws one moment on a canvas, with the corner of the drawing at 0, 0. */
export function paintLive(ctx: CanvasRenderingContext2D, args: LiveArgs, t: number) {
  if (args.mirror) { ctx.translate(args.w, 0); ctx.scale(-1, 1) }
  const strong = ctx.globalAlpha
  for (const shape of liveShapes(args, t)) {
    ctx.globalAlpha = strong * (shape.a ?? 1)
    if ('text' in shape) {
      ctx.save()
      if (shape.clip) { ctx.beginPath(); ctx.rect(...shape.clip); ctx.clip() }
      ctx.translate(shape.x, shape.y)
      if (shape.rot) ctx.rotate(shape.rot)
      ctx.font = `${shape.weight} ${shape.size}px ${HEAD}`
      ctx.letterSpacing = '0px'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = shape.fill
      ctx.fillText(shape.text, 0, 0)
      ctx.restore()
      continue
    }
    const path = new Path2D(shape.d)
    if (shape.fill) { ctx.fillStyle = shape.fill; ctx.fill(path) }
    if (shape.stroke) { ctx.strokeStyle = shape.stroke; ctx.lineWidth = shape.sw ?? 1; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; ctx.miterLimit = 4; ctx.setLineDash([]); ctx.stroke(path) }
  }
  ctx.globalAlpha = strong
}
