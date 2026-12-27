import { LOGO_H, LOGO_PIECES, LOGO_W } from '../../data/logoMark'
import { box, chance, disc, keep, levelAreas, levelLines, line, mix, sheet, shut, type Art, type P } from './draw'

/** Every pattern is laid at one scale from the top left, so a wider page gets more of it, never a stretched one. */

/** The logo building, repeated in offset rows. */
export function logoRepeat({ w, h, g, n, lead, main, accent }: Art) {
  const cw = g / n
  const k = (cw * 0.72) / LOGO_W
  const ch = LOGO_H * k * 1.42
  const [cols, rows] = [Math.ceil(w / cw) + 1, Math.ceil(h / ch) + 1]
  const [pc, pr] = [Math.floor(cols * 0.55), Math.floor(rows / 2)]
  const d = LOGO_PIECES.join('')
  return Array.from({ length: cols * rows }, (_, i) => {
    const [c, r] = [i % cols, Math.floor(i / cols)]
    return <path key={i} transform={`translate(${((c - (r % 2) / 2) * cw + cw * 0.14).toFixed(2)} ${(r * ch + ch * 0.14).toFixed(2)}) scale(${k.toFixed(4)})`} d={d} fill={lead > 0 && r === pr && c === pc ? accent : main} />
  })
}

/** Tight rows of the logo, each turned to face the next. */
export function logoWeave({ w, h, g, n, lead, main, rest, accent }: Art) {
  const cw = g / n
  const k = cw / LOGO_W
  const ch = LOGO_H * k * 1.06
  const [cols, rows] = [Math.ceil(w / cw) + 1, Math.ceil(h / ch) + 1]
  const d = LOGO_PIECES.join('')
  return Array.from({ length: cols * rows }, (_, i) => {
    const [c, r] = [i % cols, Math.floor(i / cols)]
    const [x, y] = [c * cw, r * ch]
    const turned = r % 2 === 1
    return <path key={i} transform={turned ? `translate(${(x + cw * 0.98).toFixed(2)} ${(y + LOGO_H * k).toFixed(2)}) scale(${(-k * 0.96).toFixed(4)})` : `translate(${(x + cw * 0.02).toFixed(2)} ${y.toFixed(2)}) scale(${(k * 0.96).toFixed(4)})`} d={d} fill={lead > 0 && r === Math.floor(rows / 2) && c === Math.floor(cols / 2) ? accent : turned ? rest : main} />
  })
}

/** Darker towards night, for the lines and shadows of a material. */
const deepen = (colour: string, t: number) => mix(colour, '#10131A', t)

/** How dark each band of a growth ring is. Pale spring wood builds to a dark autumn edge, then starts again. */
const RING = [0, 0.05, 0.1, 0.17, 0.28]

/** Grain for one board: bands of growth that part around knots and never cross. */
function grain(w: number, h: number, step: number, seed: number, bands: number, knots: [number, number, number][]) {
  const cols = Math.max(2, Math.ceil(w / step))
  const rows = Math.max(2, Math.ceil(h / step))
  const [sx, sy] = [w / cols, h / rows]
  const value = new Float64Array((cols + 1) * (rows + 1))
  const [a, b, c] = [chance(seed, 1) * 9, chance(seed, 2) * 9, chance(seed, 3)]
  let low = Infinity
  let high = -Infinity
  // A tall arch in the middle of a board, straight grain at its edges, and a fine waver all along it.
  const ground = (x: number, y: number) => y + 0.05 * Math.sin(x * 0.9 + a) + 0.022 * Math.sin(x * 2.3 + b + y * 2) + 0.006 * Math.sin(x * 7.1 + a * 3 + y * 5) + (0.12 + c * 0.16) * Math.exp(-(((y - 0.5) / 0.26) ** 2)) * Math.sin(x * 0.55 + a * 2)
  for (let r = 0; r <= rows; r += 1) for (let q = 0; q <= cols; q += 1) {
    const [x, y] = [(q * sx) / h, (r * sy) / h]
    // Grain runs around a knot the way water runs around a stone.
    let inside: [number, number, number] | undefined
    let pushed = y
    for (const knot of knots) {
      const [kx, ky, size] = knot
      const d = Math.hypot((x - kx) * 0.42, y - ky)
      if (d < size) inside = knot
      else pushed -= ((y - ky) * size * size) / (d * d)
    }
    const v = inside ? ground(inside[0], inside[1]) : ground(x, pushed)
    value[r * (cols + 1) + q] = v
    if (v < low) low = v
    if (v > high) high = v
  }
  const levels = Array.from({ length: bands }, (_, i) => {
    // Rings are wide in good years and narrow in dry ones.
    const ring = Math.floor(i / RING.length)
    const within = [0, 0.42, 0.66, 0.82, 0.93][i % RING.length] + (chance(ring, seed, 6) - 0.5) * 0.08
    return low + ((high - low) * (ring + within) * RING.length) / bands
  })
  const areas = levelAreas(value, cols, rows, 1, levels)
  const eye = [1.02, 0.8, 0.56, 0.3].map((r) => knots.map(([kx, ky, size]) => oval(kx * h, ky * h, (size * r * h) / 0.42, size * r * h)).join(''))
  return { areas, eye, sx, sy }
}

const oval = (x: number, y: number, rx: number, ry: number) => `M${(x - rx).toFixed(1)} ${y.toFixed(1)}a${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(rx * 2).toFixed(1)} 0a${rx.toFixed(1)} ${ry.toFixed(1)} 0 1 0 ${(-rx * 2).toFixed(1)} 0Z`

/** One tone of timber, with its bands, its knots and the light along it. */
function timber({ areas, eye, sx, sy }: ReturnType<typeof grain>, tone: string, depth: number, hot = -1, accent = '') {
  const shade = (t: number) => deepen(tone, t * depth)
  // Neighbours of one shade are painted in order, because each band covers the ones below it.
  return (
    <>
      <g transform={`scale(${sx.toFixed(5)} ${sy.toFixed(5)})`}>{areas.map((d, i) => <path key={i} d={d} fill={Math.floor(i / RING.length) === hot ? mix(accent, '#FFFFFF', 0.28 - RING[i % RING.length]) : shade(RING[i % RING.length])} />)}</g>
      {eye.map((d, i) => (d ? <path key={`k${i}`} d={d} fill={shade([0.3, 0.16, 0.42, 0.7][i])} /> : null))}
    </>
  )
}

/** Timber boards in several tones, with real grain, knots and staggered ends. */
export function woodGrain({ w, h, g, n, lead, main, rest, accent, on, seed }: Art) {
  const wide = w >= h
  const [long, deep] = wide ? [w, h] : [h, w]
  const board = g / n
  const rows = Math.ceil(deep / board)
  const boards = keep(`wood${[long, deep, board, seed].map((v) => v.toFixed(1)).join()}`, () => {
    const all: { x: number; row: number; len: number; grain: ReturnType<typeof grain>; tone: number }[] = []
    for (let r = 0; r < rows; r += 1) {
      let x = -chance(r, seed, 5) * board * 5
      for (let i = 0; x < long; i += 1) {
        const len = board * (5 + chance(r, i, seed) * 5)
        const from = Math.max(0, x)
        const to = Math.min(long, x + len)
        if (to - from > 1) {
          const s = r * 31 + i * 7 + seed * 101
          const knots: [number, number, number][] = chance(s, 8) > 0.55 ? [[(to - from) / board * (0.2 + chance(s, 9) * 0.6), 0.3 + chance(s, 10) * 0.4, 0.045 + chance(s, 11) * 0.05]] : []
          all.push({ x: from, row: r, len: to - from, grain: grain(to - from, board, board / 30, s, 25 + Math.floor(chance(s, 13) * 3) * 5, knots), tone: Math.floor(chance(s, 12) * 5) })
        }
        x += len
      }
    }
    return all
  })
  const gap = Math.max(1, board * 0.02)
  const tones = [mix(main, on, 0.12), mix(main, on, 0.3), mix(mix(main, rest, 0.45), on, 0.2), mix(main, on, 0.46), mix(mix(main, rest, 0.7), on, 0.36)]
  return (
    <g transform={wide ? undefined : 'matrix(0 1 1 0 0 0)'}>
      {boards.map((b, i) => {
        // Boards are counted by row, so the lead is always one that can be seen.
        const lit = lead > 0 && b.row === (lead - 1) % rows && boards.filter((other) => other.row === b.row).sort((p, q) => q.len - p.len)[0] === b
        const tone = lit ? accent : tones[b.tone]
        return (
          <g key={i} transform={`translate(${b.x.toFixed(1)} ${(b.row * board).toFixed(1)})`}>
            <rect width={b.len.toFixed(1)} height={board.toFixed(1)} fill={tone} />
            {timber(b.grain, tone, lit ? 0.7 : 0.62)}
            <rect width={b.len.toFixed(1)} height={gap.toFixed(1)} fill={mix(tone, '#FFFFFF', 0.4)} />
            <rect y={(board - gap * 1.2).toFixed(1)} width={b.len.toFixed(1)} height={(gap * 1.2).toFixed(1)} fill={deepen(tone, 0.5)} />
            <rect x={(b.len - gap).toFixed(1)} width={gap.toFixed(1)} height={board.toFixed(1)} fill={deepen(tone, 0.5)} />
          </g>
        )
      })}
    </g>
  )
}

/** One long sweep of grain, as if the page were cut from a single slab. */
export function slab({ w, h, g, n, lead, main, on, accent, seed, extra }: Art) {
  const wide = w >= h
  const [long, deep] = wide ? [w, h] : [h, w]
  const made = keep(`slab${[long, deep, n, seed, extra].map((v) => v.toFixed(1)).join()}`, () => {
    // Knots keep their distance, so the grain can pass between them.
    const knots: [number, number, number][] = []
    for (let i = 0; i < 60 && knots.length < 2 + extra + Math.round(long / g); i += 1) {
      const next: [number, number, number] = [(chance(i, seed, 1) * long) / deep, 0.12 + chance(i, seed, 2) * 0.76, 0.02 + chance(i, seed, 3) * 0.03]
      if (knots.every(([x, y, size]) => Math.hypot((x - next[0]) * 0.42, y - next[1]) > (size + next[2]) * 2.1)) knots.push(next)
    }
    return grain(long, deep, g / 130, seed + 40, n * RING.length, knots)
  })
  const tone = mix(main, on, 0.32)
  return (
    <g transform={wide ? undefined : 'matrix(0 1 1 0 0 0)'}>
      <rect width={long.toFixed(1)} height={deep.toFixed(1)} fill={tone} />
      {timber(made, tone, 0.8, lead > 0 ? Math.min(lead, n) - 1 : -1, accent)}
    </g>
  )
}

/** The end of a log: rings, bark and a drying crack. */
export function rings({ w, h, g, n, at, lead, main, rest, accent, seed, extra }: Art) {
  const made = keep(`rings${[w, h, n, seed, extra].map((v) => v.toFixed(1)).join()}`, () => {
    const step = g / 90
    const [cols, rows] = [Math.ceil(w / step), Math.ceil(h / step)]
    const logs = Array.from({ length: 1 + extra }, (_, i): P => (i ? [chance(i, seed, 1) * w, chance(i, seed, 2) * h] : [w * (0.36 + chance(seed, 3) * 0.12), h * (0.42 + chance(seed, 4) * 0.12)]))
    const value = new Float64Array((cols + 1) * (rows + 1))
    let high = 0
    for (let r = 0; r <= rows; r += 1) for (let c = 0; c <= cols; c += 1) {
      const v = Math.min(...logs.map(([x, y], i) => {
        const [dx, dy] = [c * step - x, (r * step - y) * 1.08]
        const a = Math.atan2(dy, dx)
        return (Math.hypot(dx, dy) / g) * (1 + 0.055 * Math.sin(a * 2 + seed + i) + 0.024 * Math.sin(a * 3 + seed * 2 + i) + 0.009 * Math.sin(a * 5 + i))
      }))
      value[r * (cols + 1) + c] = v
      if (v > high) high = v
    }
    const gap = 0.72 / n
    const count = Math.min(120, Math.floor(high / gap))
    return Array.from({ length: count }, (_, i) => levelLines(value, cols, rows, step, gap * (i + 0.35 + (chance(i, seed, 6) - 0.5) * 0.5)))
  })
  const thin = Math.max(1, Math.min(g * 0.0065, (g / n) * 0.18))
  const { out, ink } = sheet()
  made.forEach((d, i) => ink(d, lead > 0 && i === at ? accent : i % 5 === 0 ? main : rest, i % 5 === 0 ? thin * 2 : thin))
  return out
}

/** Bricks in a running bond, a few of them darker, one of them lit. */
export function brick({ w, h, g, n, lead, main, rest, accent, on, seed }: Art) {
  const { out, fill } = sheet()
  const bh = g / n
  const bw = bh * 2.7
  const joint = bh * 0.12
  const [cols, rows] = [Math.ceil(w / bw) + 1, Math.ceil(h / bh)]
  const tones = ['', '', '', '', '', '']
  const colours = [main, mix(main, on, 0.14), mix(main, on, 0.3), deepen(main, 0.1), rest, mix(rest, main, 0.5)]
  let [hot, light, dark, pits] = ['', '', '', '']
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    const [x, y] = [(c - (r % 2) / 2) * bw, r * bh]
    const one = box(x, y, bw - joint, bh - joint)
    // Light along the top edge, shade along the foot, and a few marks from the kiln.
    light += box(x, y, bw - joint, bh * 0.07)
    dark += box(x, y + bh * 0.78, bw - joint, bh * 0.1) + box(x + bw - joint - bh * 0.07, y + bh * 0.07, bh * 0.07, bh * 0.71)
    for (let i = 0; i < 3; i += 1) if (chance(c, r, seed, i + 4) > 0.5) pits += box(x + bw * (0.1 + chance(c, r, i) * 0.7), y + bh * (0.2 + chance(r, c, i) * 0.45), bh * (0.08 + chance(i, c, r) * 0.22), bh * 0.05)
    if (lead > 0 && r === Math.floor(rows / 2) && c === Math.floor(cols / 2)) hot += one
    else tones[chance(c, r, seed) > 0.8 ? 4 + Math.floor(chance(r, c, seed) * 2) : Math.floor(chance(c, r, seed, 2) * 4)] += one
  }
  tones.forEach((d, i) => fill(d, colours[i]))
  fill(hot, accent)
  fill(pits, '#10131A', 0.12)
  fill(light, '#FFFFFF', 0.32)
  fill(dark, '#10131A', 0.13)
  return out
}

/** Timber blocks laid in a herringbone, as a floor would be. */
export function herringbone({ w, h, g, n, lead, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  const s = g / n / 1.6
  const L = 4
  const q = Math.SQRT1_2
  const at = (x: number, y: number): P => [(x - y) * q * s + w / 2, (x + y) * q * s + h / 2]
  const reach = Math.ceil((w + h) / s / 1.35) + L
  const tones = ['', '', '', '']
  const colours = [main, mix(main, on, 0.16), mix(main, on, 0.32), mix(main, rest, 0.5)]
  const j = 0.03
  let [lines, light, dark, soft] = ['', '', '', '']
  let hot = ''
  let best = Infinity
  for (let row = -reach; row < reach; row += 1) for (let k = -Math.ceil(reach / L); k < reach / L; k += 1) {
    // Two boards make one step of the pattern; each step moves along the diagonal.
    const [x, y] = [row + k * L * 2, row]
    for (const upright of [false, true]) {
      const [x0, y0, dx, dy] = upright ? [x + L, y - L + 1, 1, L] : [x, y, L, 1]
      const [cx, cy] = at(x0 + dx / 2, y0 + dy / 2)
      if (cx < -s * L || cx > w + s * L || cy < -s * L || cy > h + s * L) continue
      const one = shut(at(x0 + j, y0 + j), at(x0 + dx - j, y0 + j), at(x0 + dx - j, y0 + dy - j), at(x0 + j, y0 + dy - j))
      const far = Math.hypot(cx - w * 0.5, cy - h * 0.5)
      if (far < best) { best = far; hot = one }
      tones[Math.floor(chance(x0, y0, seed) * 4)] += one
      const along = (from: number, to: number, a: number, b: number): P[] => (upright ? [at(x0 + a, y0 + from), at(x0 + b, y0 + to)] : [at(x0 + from, y0 + a), at(x0 + to, y0 + b)])
      const strip = (from: number, to: number, a: number, b: number) => shut(along(from, to, a, a)[0], along(from, to, a, a)[1], along(from, to, b, b)[1], along(from, to, b, b)[0])
      light += strip(j, L - j, j, 0.09)
      dark += strip(j, L - j, 0.9, 1 - j)
      soft += strip(j, L * (0.4 + chance(x0, y0, 7) * 0.4), 0.3 + chance(x0, y0, 8) * 0.2, 0.55 + chance(x0, y0, 9) * 0.2)
      for (const t of [0.2, 0.36, 0.52, 0.7, 0.82]) {
        const e = (chance(x0, y0, t) - 0.5) * 0.1
        const [from, to] = [j + chance(x0, y0, t, 1) * 0.9, L - j - chance(x0, y0, t, 2) * 1.4]
        const p = along(from, (from + to) / 2, t, t + e)
        lines += line(p[0], p[1], along(from, to, t, t + e * 0.4)[1])
      }
    }
  }
  tones.forEach((d, i) => fill(d, colours[i]))
  if (lead > 0) fill(hot, accent)
  fill(soft, '#10131A', 0.06)
  ink(lines, '#10131A', Math.max(0.5, s * 0.028), 0.24)
  fill(light, '#FFFFFF', 0.35)
  fill(dark, '#10131A', 0.16)
  return out
}

/** Upright battens with light between them, each set at its own depth. */
export function battens({ w, h, g, n, at, lead, main, rest, accent, on, seed }: Art) {
  const { out, fill } = sheet()
  const step = g / n
  const count = Math.ceil(w / step)
  const shade = mix(main, on, 0.45)
  let [front, side, deep, hot] = ['', '', '', '']
  for (let i = 0; i < count; i += 1) {
    const size = step * (0.42 + chance(i, seed) * 0.26)
    const x = i * step
    const top = chance(i, seed, 2) > 0.72 ? h * (0.08 + chance(i, seed, 3) * 0.22) : 0
    const one = box(x, top, size, h - top)
    if (lead > 0 && i === at) hot += one
    else if (chance(i, seed, 4) > 0.75) deep += one
    else front += one
    side += box(x + size, top, step * 0.12, h - top)
  }
  fill(side, shade); fill(front, main); fill(deep, rest); fill(hot, accent)
  return out
}

/** Stone chips set in a floor. Each chip keeps clear of its neighbours. */
export function terrazzo({ w, h, g, n, main, rest, accent, on, seed }: Art) {
  const { out, fill } = sheet()
  const s = g / n
  const groups = ['', '', '', '']
  for (let r = 0; r <= h / s; r += 1) for (let c = 0; c <= w / s; c += 1) {
    const size = s * (0.2 + chance(c, r, seed) * 0.24)
    const x = (c + 0.5 + (chance(c, r, seed, 1) - 0.5) * 0.3) * s
    const y = (r + 0.5 + (chance(c, r, seed, 2) - 0.5) * 0.3) * s
    const sides = 4 + Math.floor(chance(c, r, seed, 3) * 3)
    const turn = chance(c, r, seed, 4) * 6.28
    const chip = shut(...Array.from({ length: sides }, (_, i): P => { const a = turn + ((i + chance(c * 7 + i, r, seed) * 0.5) / sides) * Math.PI * 2; const d = size * (0.75 + chance(i, c, r) * 0.3); return [x + Math.cos(a) * d, y + Math.sin(a) * d] }))
    const pick = chance(c, r, seed, 5)
    groups[pick > 0.93 ? 3 : pick > 0.6 ? 2 : pick > 0.3 ? 1 : 0] += chip
    if (chance(c, r, seed, 6) > 0.35) { const [a, b] = [(c + 0.02) * s, (r + 0.02) * s]; const q = s * 0.05; groups[Math.floor(chance(c, r, 9) * 3)] += shut([a - q, b], [a, b - q], [a + q, b + q * 0.3], [a + q * 0.2, b + q]) }
  }
  ;[main, rest, mix(main, on, 0.4), accent].forEach((colour, i) => fill(groups[i], colour))
  return out
}

/** Concrete straight from the formwork: panels, tie holes and joints. */
export function concrete({ w, h, g, n, lead, main, rest, accent, on, seed }: Art) {
  const { out, fill } = sheet()
  const ph = (g / n) * 1.0
  const pw = ph * 1.9
  const [cols, rows] = [Math.ceil(w / pw), Math.ceil(h / ph)]
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    const tone = mix(main, on, 0.35 + chance(c, r, seed) * 0.35)
    const lit = lead > 0 && r === Math.floor(rows / 2) && c === Math.floor(cols / 2)
    fill(box(c * pw, r * ph, pw * 0.988, ph * 0.976), lit ? accent : tone)
    const marks = lit ? mix(accent, on, 0.4) : main
    fill([[0.12, 0.2], [0.88, 0.2], [0.12, 0.8], [0.88, 0.8], [0.5, 0.2], [0.5, 0.8]].map(([a, b]) => disc((c + a) * pw, (r + b) * ph, ph * 0.034)).join(''), marks)
    fill(Array.from({ length: 5 }, (_, i) => disc((c + 0.08 + chance(i, c, r, seed) * 0.84) * pw, (r + 0.08 + chance(i, r, c, seed + 1) * 0.84) * ph, ph * (0.006 + chance(i, c, 3) * 0.008))).join(''), rest)
  }
  return out
}

/** Building steel, tied where the bars meet. */
export function rebar({ w, h, g, n, main, rest, accent, on, seed }: Art) {
  const { out, ink } = sheet()
  const s = g / n
  const t = s * 0.13
  const ribs = (from: P, to: P) => { const long = Math.hypot(to[0] - from[0], to[1] - from[1]); const k = Math.floor(long / (t * 1.5)); const [dx, dy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long]; let d = ''; for (let i = 0; i < k; i += 1) { const [x, y] = [from[0] + dx * i * t * 1.5, from[1] + dy * i * t * 1.5]; d += line([x - dy * t * 0.5, y + dx * t * 0.5], [x + dx * t * 0.7 + dy * t * 0.5, y + dy * t * 0.7 - dx * t * 0.5]) } return d }
  const xs = Array.from({ length: Math.ceil(w / s) + 1 }, (_, i) => (i + 0.4) * s)
  const ys = Array.from({ length: Math.ceil(h / s) + 1 }, (_, i) => (i + 0.4) * s)
  const lines = (list: number[], up: boolean) => list.map((v) => (up ? line([v, 0], [v, h]) : line([0, v], [w, v]))).join('')
  ink(lines(ys, false), rest, t)
  ink(ys.map((y) => ribs([0, y], [w, y])).join(''), mix(rest, on, 0.45), t * 0.18)
  ink(lines(xs, true), main, t)
  ink(xs.map((x) => ribs([x, 0], [x, h])).join(''), mix(main, on, 0.4), t * 0.18)
  ink(xs.flatMap((x, i) => ys.map((y, j) => (chance(i, j, seed) > 0.35 ? line([x - t * 0.95, y - t * 0.95], [x + t * 0.95, y + t * 0.95]) + line([x - t * 0.95, y + t * 0.95], [x + t * 0.95, y - t * 0.95]) : ''))).join(''), accent, t * 0.22)
  return out
}

/** Squared paper with set-out marks. */
export function grid({ w, h, g, n, lead, main, rest, accent }: Art) {
  const { out, ink, fill } = sheet()
  const s = g / n
  const thin = Math.max(0.8, g * 0.0022)
  let [fine, bold, marks] = ['', '', '']
  for (let i = 0; i * s <= w; i += 1) { if (i % 4) fine += line([i * s, 0], [i * s, h]); else bold += line([i * s, 0], [i * s, h]) }
  for (let i = 0; i * s <= h; i += 1) { if (i % 4) fine += line([0, i * s], [w, i * s]); else bold += line([0, i * s], [w, i * s]) }
  for (let x = 4; x * s < w; x += 4) for (let y = 4; y * s < h; y += 4) marks += line([x * s - s * 0.4, y * s], [x * s + s * 0.4, y * s]) + line([x * s, y * s - s * 0.4], [x * s, y * s + s * 0.4])
  if (lead > 0) fill(box(4 * s, 4 * s, 4 * s, 4 * s), accent)
  ink(fine, rest, thin); ink(bold, rest, thin * 2); ink(marks, main, thin * 3)
  return out
}

/** Six-sided tiles, a few of them picked out. */
export function hexes({ w, h, g, n, lead, main, rest, accent, on, seed }: Art) {
  const { out, fill } = sheet()
  const r = g / n / Math.sqrt(3)
  const [cw, ch] = [r * Math.sqrt(3), r * 1.5]
  const groups = ['', '', '']
  let hot = ''
  const [rows, cols] = [Math.ceil(h / ch) + 1, Math.ceil(w / cw) + 1]
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < cols; i += 1) {
    const [x, y] = [(i + (j % 2) / 2) * cw, j * ch]
    const one = shut(...Array.from({ length: 6 }, (_, k): P => [x + Math.cos((k + 0.5) * (Math.PI / 3)) * r * 0.94, y + Math.sin((k + 0.5) * (Math.PI / 3)) * r * 0.94]))
    if (lead > 0 && j === Math.floor(rows / 2) && i === Math.floor(cols / 2)) hot += one
    else groups[chance(i, j, seed) > 0.8 ? 2 : chance(i, j, seed, 1) > 0.55 ? 1 : 0] += one
  }
  ;[main, mix(main, on, 0.25), rest].forEach((colour, i) => fill(groups[i], colour))
  fill(hot, accent)
  return out
}

/** Folded metal cladding, lit from one side. */
export function folds({ w, h, g, n, at, lead, main, rest, accent, on }: Art) {
  const { out, fill } = sheet()
  const s = g / n
  const tall = s * 1.9
  const rows = Math.ceil(h / tall) + 1
  const cols = Math.ceil(w / s) + 1
  const groups = ['', '', '', '']
  let [hot, light, dark, pins] = ['', '', '', '']
  for (let r = -1; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    const [x, y] = [c * s, r * tall]
    const down = s * 0.52
    const a = shut([x, y], [x + s / 2, y + down], [x + s / 2, y + down + tall], [x, y + tall])
    const b = shut([x + s / 2, y + down], [x + s, y], [x + s, y + tall], [x + s / 2, y + down + tall])
    if (lead > 0 && c === at && r === Math.floor(rows / 2) - 1) hot += a
    else groups[r % 2 ? 0 : 1] += a
    groups[r % 2 ? 2 : 3] += b
    // A bright crease, a shadow under each lap, and the fixings.
    light += shut([x + s * 0.47, y + down * 0.94], [x + s / 2, y + down], [x + s / 2, y + down + tall], [x + s * 0.47, y + down * 0.94 + tall])
    dark += shut([x, y], [x + s / 2, y + down], [x + s / 2, y + down + s * 0.13], [x, y + s * 0.13]) + shut([x + s / 2, y + down], [x + s, y], [x + s, y + s * 0.13], [x + s / 2, y + down + s * 0.13])
    pins += disc(x + s * 0.25, y + down * 0.5 + tall - s * 0.12, s * 0.022) + disc(x + s * 0.75, y + down * 0.5 + tall - s * 0.12, s * 0.022)
  }
  ;[main, mix(main, on, 0.16), deepen(mix(main, rest, 0.35), 0.12), deepen(rest, 0.05)].forEach((colour, i) => fill(groups[i], colour))
  fill(hot, accent)
  fill(light, '#FFFFFF', 0.4)
  fill(dark, '#10131A', 0.17)
  fill(pins, '#10131A', 0.35)
  return out
}

/** A wall of homes at night, floor on floor. */
export function facade({ w, h, g, n, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  const u = g / n
  const cw = u * 1.2
  const [cols, rows] = [Math.ceil(w / cw), Math.ceil(h / u)]
  let [glass, warm, slab, rail, screen] = ['', '', '', '', '']
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    const [x, y] = [c * cw, r * u]
    const kind = Math.floor(chance(c, r % 3, seed) * 3)
    const [a, b] = kind === 0 ? [0.08, 0.84] : kind === 1 ? [0.08, 0.5] : [0.42, 0.5]
    const pane = box(x + cw * a, y + u * 0.16, cw * b, u * 0.7)
    if (chance(c, r, seed, 3) > 0.88) warm += pane
    else glass += pane
    if (kind) screen += Array.from({ length: 5 }, (_, k) => box(x + cw * ((kind === 1 ? 0.64 : 0.08) + k * 0.062), y + u * 0.16, cw * 0.034, u * 0.7)).join('')
    if (kind === 0) rail += line([x + cw * 0.04, y + u * 0.56], [x + cw * 0.96, y + u * 0.56]) + Array.from({ length: 10 }, (_, k) => line([x + cw * (0.06 + k * 0.1), y + u * 0.56], [x + cw * (0.06 + k * 0.1), y + u * 0.9])).join('')
    slab += box(x, y + u * 0.9, cw, u * 0.1)
  }
  fill(box(0, 0, w, h), main)
  fill(glass, mix(main, on, 0.55)); fill(warm, accent); fill(screen, rest); fill(slab, rest)
  ink(rail, rest, Math.max(0.8, u * 0.014))
  return out
}
