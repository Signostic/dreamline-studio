import { box, chance, disc, keep, levelLines, line, mix, sheet, shut, type Art, type P } from './draw'

/**
 * Contours come from one rolling surface, cut at even heights, the way a survey does it.
 * Two lines of the same surface cannot meet. A wider or taller box shows more land.
 */
export function contours({ w, h, g, n, lead, main, rest, accent, seed, extra }: Art) {
  const made = keep(`contours${[w, h, n, seed, extra].map((v) => v.toFixed(1)).join()}`, () => {
    const step = g / 72
    const cols = Math.ceil(w / step)
    const rows = Math.ceil(h / step)
    const hills: [number, number, number, number][] = []
    const size = 0.62
    for (let j = -1; j <= Math.ceil(h / g / size); j += 1) for (let i = -1; i <= Math.ceil(w / g / size); i += 1) {
      const up = chance(i, j, seed, 1)
      hills.push([(i + 0.15 + chance(i, j, seed, 2) * 0.7) * size, (j + 0.15 + chance(i, j, seed, 3) * 0.7) * size, 0.2 + chance(i, j, seed, 4) * 0.2, up > 0.3 ? up : -up * 1.6])
    }
    // Hills added by hand land anywhere on the page and lift the ground with the rest.
    for (let k = 0; k < extra; k += 1) hills.push([(0.12 + chance(k, 5, seed, 6) * 0.76) * (w / g), (0.12 + chance(k, 9, seed, 7) * 0.76) * (h / g), 0.1 + chance(k, 3, seed, 8) * 0.1, 0.9])
    const value = new Float64Array((cols + 1) * (rows + 1))
    let low = Infinity
    let high = -Infinity
    for (let r = 0; r <= rows; r += 1) for (let c = 0; c <= cols; c += 1) {
      const x = c / 72
      const y = r / 72
      let v = (x * 0.35 - y * 0.25) * 0.5
      for (const [hx, hy, size, up] of hills) {
        const d = ((x - hx) ** 2 + (y - hy) ** 2) / (2 * size * size)
        if (d < 12) v += up * Math.exp(-d)
      }
      value[r * (cols + 1) + c] = v
      if (v < low) low = v
      if (v > high) high = v
    }
    // The steepest ground decides how thick a line may be, so close lines stay apart.
    let steep = 0
    for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
      const at = r * (cols + 1) + c
      steep = Math.max(steep, Math.hypot(value[at + 1] - value[at], value[at + cols + 1] - value[at]) / step)
    }
    const rise = (high - low) / n
    const levels = Array.from({ length: n }, (_, i) => levelLines(value, cols, rows, step, low + rise * (i + 0.5)))
    return { levels, gap: rise / steep }
  })
  const thin = Math.max(0.8, Math.min(g * 0.0052, made.gap * 0.5))
  const { out, ink } = sheet()
  made.levels.forEach((d, i) => {
    const on = lead > 0 ? i === Math.min(lead, n) - 1 : i === n - 2
    ink(d, on ? accent : i % 4 === 0 ? main : rest, on || i % 4 === 0 ? Math.min(thin * 1.9, made.gap * 0.75) : thin)
  })
  return out
}

/** A home drawn to one scale. Every door is the same width, whatever the size or shape of the page. */
export function plan({ w, h, g, lead, main, rest, accent, on }: Art) {
  const { out, fill, ink } = sheet()
  const m = g / 9.6
  const wide = w >= h
  const long = (wide ? w : h) / m
  const short = g / m
  const homes = Math.max(1, Math.round(long / 13.5))
  const L = long / homes
  const S = short
  const DOOR = 0.86
  const T = 0.24
  const t = 0.13
  for (let k = 0; k < homes; k += 1) {
    const turned = k % 2 === 1
    // Work in metres along the long side, then turn to suit the page.
    const at = (p: number, q: number): P => { const along = (k * L + (turned ? L - p : p)) * m; return wide ? [along, q * m] : [q * m, along] }
    const quad = (p: number, q: number, dp: number, dq: number) => shut(at(p, q), at(p + dp, q), at(p + dp, q + dq), at(p, q + dq))
    const ring = (p: number, q: number, r: number) => disc(...at(p, q), r * m)
    const a = Math.min(L * 0.36, 5)
    const bath = S * 0.4
    const bed = bath + 2.3
    const c = L - Math.min(1.9, L * 0.14)
    const rooms = [quad(a, T, c - a, S - T * 2), quad(T, T, a - T, bath - T), quad(T, bed, a - T, S - bed - T), quad(T, bath, a - T, bed - bath), quad(c, T, L - c - T, S - T * 2)]
    if (k === 0 || lead === 0) fill(rooms[lead > 0 ? (lead - 1) % 5 : 0], accent, 0.92)
    const thin = Math.max(1, m * 0.045)
    const on1 = lead > 0 && lead % 5 !== 1 ? rest : mix(accent, on, 0.62)
    // Furniture.
    ink(quad(a + 1.2, 1.9, 2.5, 0.85), on1, thin)
    ink([quad(a + 0.35, T, c - a - 1.6, 0.62), quad(a + 1, T + 0.12, 0.5, 0.38), ring(a + 2.5, T + 0.31, 0.13), ring(a + 2.9, T + 0.31, 0.13)].join(''), on1, thin)
    const sofa = S - 2.9
    ink([quad(c - 3.1, sofa + 1.2, 2.4, 0.9), quad(c - 3.1, sofa + 1.85, 2.4, 0.25), quad(c - 2.5, sofa + 0.05, 1.2, 0.65)].join(''), on1, thin)
    const eat: P = [a + (c - a) * 0.42, S * 0.52]
    ink([ring(eat[0], eat[1], 0.62), ...[0, 1, 2, 3].map((i) => ring(eat[0] + Math.cos((i * Math.PI) / 2 + 0.78) * 0.95, eat[1] + Math.sin((i * Math.PI) / 2 + 0.78) * 0.95, 0.2))].join(''), on1, thin)
    const bedAt = (q: number) => [quad(T + 0.15, q, 2.05, 1.6), quad(T + 0.25, q + 0.15, 0.4, 0.6), quad(T + 0.25, q + 0.85, 0.4, 0.6), line(at(T + 0.85, q), at(T + 0.85, q + 1.6)), quad(T + 0.15, q - 0.45, 0.4, 0.38)].join('')
    ink([bedAt((bath + T) / 2 - 0.65), bedAt((bed + S) / 2 - 0.7), quad(a - 0.75, T + 0.1, 0.6, Math.max(0.9, bath - 2)), quad(a - 0.75, S - T - 1.1, 0.6, 1)].join(''), rest, thin)
    ink([quad(T + 0.12, bath + 0.18, 0.8, bed - bath - 0.36), ring(T + 1.65, bath + 0.55, 0.22), quad(T + 1.4, bath + 0.14, 0.5, 0.2), quad(T + 2.3, bath + 0.14, 0.9, 0.45), ring(T + 2.75, bath + 0.36, 0.13)].join(''), rest, thin)
    ink(quad(c + 0.35, S * 0.3, 0.8, 0.8) + quad(c + 0.35, S * 0.3 + 1.1, 0.8, 0.8) + Array.from({ length: Math.floor(S * 1.4) }, (_, i) => line(at(L - T - 0.06, T + 0.3 + i / 1.45), at(L - T - 0.26, T + 0.3 + i / 1.45))).join(''), lead === 5 ? on1 : rest, thin)
    // Walls, each with its openings left out.
    const wall = (p0: number, q0: number, p1: number, q1: number, thick: number, gaps: [number, number][] = []) => {
      const upright = p0 === p1
      let from = upright ? q0 : p0
      let d = ''
      for (const [start, size] of [...gaps].sort((x, y) => x[0] - y[0]).concat([[upright ? q1 : p1, 0]])) {
        if (start > from) d += upright ? quad(p0 - thick / 2, from, thick, start - from) : quad(from, q0 - thick / 2, start - from, thick)
        from = start + size
      }
      fill(d, main)
    }
    const pane = (p: number, q: number, size: number, upright: boolean) => ink(upright ? quad(p - T / 2, q, T, size) + line(at(p, q), at(p, q + size)) : quad(p, q - T / 2, size, T) + line(at(p, q), at(p + size, q)), main, thin)
    const doors = [bath - 1.25, bath + 0.75, bed + 0.42]
    const e = T / 2
    const entry = a + 0.5
    const [w1, w2, w3] = [Math.max(1, a * 0.28), a + (c - a) * 0.5, Math.min(1.9, (c - a) * 0.3)]
    wall(0, e, L, e, T, [[w1, 1.8], [w2 + w3 * 0.1, w3]])
    pane(w1, e, 1.8, false)
    pane(w2 + w3 * 0.1, e, w3, false)
    wall(0, S - e, L, S - e, T, [[w1, 1.8], [entry, DOOR]])
    pane(w1, S - e, 1.8, false)
    wall(e, 0, e, S, T)
    if (k === homes - 1 || !turned) { fill(quad(L - 0.09, 0, 0.09, S), main) }
    wall(a, 0, a, S, t, doors.map((q) => [q, DOOR]))
    wall(0, bath, a, bath, t)
    wall(0, bed, a, bed, t)
    const slide = S * 0.24
    wall(c, 0, c, S, t, [[slide, S * 0.52]])
    ink([0, 1, 2].map((i) => quad(c - 0.09 + (i % 2) * 0.09, slide + (i * S * 0.52) / 3, 0.09, (S * 0.52) / 3)).join(''), main, thin)
    // One leaf and one swing for each door, all from the same drawing.
    const swing = (p: number, q: number, dp: number, dq: number, along: 'p' | 'q') => {
      const arc: P[] = Array.from({ length: 9 }, (_, i) => {
        const r = (i / 8) * (Math.PI / 2)
        const [near, far] = [Math.cos(r) * DOOR, Math.sin(r) * DOOR]
        return along === 'q' ? at(p + dp * far, q + dq * near) : at(p + dp * near, q + dq * far)
      })
      ink(line(at(p, q), arc[8]), main, thin * 1.7)
      ink(line(...arc), main, thin)
    }
    for (const q of doors) swing(a, q, -1, 1, 'q')
    swing(entry, S - e, 1, -1, 'p')
  }
  return out
}

/** Streets, lots, homes and trees along a curving road. A longer page gets more street. */
export function masterplan({ w, h, g, n, lead, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  const wide = w >= h
  const long = wide ? w : h
  const u = g / n
  const bend = (s: number) => g * (0.5 + 0.11 * Math.sin((s / g) * 2.1 + seed) + 0.009 * Math.sin((s / g) * 5.1 + seed * 2))
  const at = (s: number, off: number): P => {
    const e = g * 0.01
    const slope = (bend(s + e) - bend(s - e)) / (2 * e)
    const k = Math.hypot(1, slope)
    const [x, y] = [s - (off * slope) / k, bend(s) + off / k]
    return wide ? [x, y] : [y, x]
  }
  const run = (from: number, to: number, off: number) => Array.from({ length: 7 }, (_, i): P => at(from + ((to - from) * i) / 6, off))
  const patch = (s0: number, s1: number, a: number, b: number) => shut(...run(s0, s1, a), ...run(s0, s1, b).reverse())
  const road = u * 0.42
  const deep = u * 1.5
  const soft = mix(rest, on, 0.5)
  const steps = Math.ceil(long / u) + 2
  const pick = lead > 0 ? lead : Math.round(steps * 0.45)
  const thin = Math.max(1, g * 0.0035)
  const tree = (s: number, off: number, r: number) => { const [x, y] = at(s, off); fill(disc(x, y, r), soft); ink(disc(x, y, r) + line([x - r * 0.6, y], [x + r * 0.6, y]) + line([x, y - r * 0.6], [x, y + r * 0.6]), rest, thin) }
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row += 1) {
      const near = road + u * 0.14 + row * (deep + (row === 2 ? road * 1.9 : u * 0.06))
      for (let i = -1; i < steps; i += 1) {
        const s = i * u
        const green = chance(i + row * 9, side, seed, 4) > 0.9
        const leads = side === 1 && row === 0 && i === pick
        if (green && !leads) { for (let k = 0; k < 4; k += 1) tree(s + u * (0.25 + 0.5 * (k % 2)), side * (near + deep * (0.28 + 0.42 * Math.floor(k / 2))), u * 0.2); continue }
        fill(patch(s + u * 0.03, s + u * 0.97, side * near, side * (near + deep)), leads ? accent : (i + row) % 3 === 1 ? mix(main, on, 0.28) : main)
        const front = deep * (0.16 + chance(i, row, side, seed) * 0.12)
        const size = deep * (0.34 + chance(i, side, row, seed + 1) * 0.16)
        const ground = leads ? mix(accent, on, 0.75) : mix(rest, on, 0.15)
        fill(patch(s + u * 0.18, s + u * 0.82, side * (near + front), side * (near + front + size)), ground)
        fill(patch(s + u * 0.18, s + u * 0.42, side * near, side * (near + front)), ground)
        ink(line(at(s + u * 0.5, side * (near + front)), at(s + u * 0.5, side * (near + front + size))), leads ? accent : main, thin)
        if (chance(i, row, seed, 7) > 0.45) tree(s + u * 0.74, side * (near + deep * 0.83), u * 0.12)
      }
    }
  }
  ink(line(...Array.from({ length: Math.ceil(long / (u * 0.3)) + 4 }, (_, i) => at((i - 1) * u * 0.3, 0))), rest, road * 1.7)
  ink(Array.from({ length: Math.ceil(long / (u * 0.36)) + 2 }, (_, i) => line(at(i * u * 0.36, 0), at((i + 0.5) * u * 0.36, 0))).join(''), on, Math.max(1, g * 0.004))
  return out
}

/** Lots on a street with homes, driveways and trees. */
export function street({ w, h, g, n, at, main, rest, accent, on }: Art) {
  const { out, fill, ink } = sheet()
  const wide = w >= h
  const [long, deep] = wide ? [w, h] : [h, w]
  const q = (s: number, d: number, ds: number, dd: number) => (wide ? box(s, d, ds, dd) : box(d, s, dd, ds))
  const spot = (s: number, d: number): P => (wide ? [s, d] : [d, s])
  const widths = Array.from({ length: n }, (_, i) => 0.7 + chance(i, 8) * 0.9)
  const total = widths.reduce((sum, item) => sum + item, 0)
  const thin = Math.max(1, g * 0.004)
  let s = 0
  widths.forEach((item, i) => {
    const size = (long * item) / total
    const gap = Math.min(size * 0.05, g * 0.018)
    const top = deep * 0.09 * chance(i, 20)
    const lead = i === at
    fill(q(s, top, size - gap, deep * 0.8 - top), lead ? accent : i % 3 === 2 ? rest : main)
    const tone = lead ? mix(accent, on, 0.8) : on
    const [hs, hd] = [size * 0.6, Math.min(deep * 0.34, size * 1.1)]
    const back = top + (deep * 0.8 - top) * (0.24 + chance(i, 5) * 0.14)
    const side = s + size * (i % 2 ? 0.14 : 0.2)
    fill(q(side, back, hs, hd * 0.72) + q(side + hs * 0.42, back + hd * 0.72, hs * 0.58, hd * 0.28), tone, 0.9)
    ink(line(spot(side, back), spot(side + hs * 0.5, back + hd * 0.36), spot(side + hs, back)) + line(spot(side + hs * 0.5, back + hd * 0.36), spot(side + hs * 0.5, back + hd * 0.72)), lead ? accent : i % 3 === 2 ? rest : main, thin)
    fill(q(side + hs * 0.6, back + hd, hs * 0.26, deep * 0.8 - back - hd), tone, 0.55)
    const r = Math.min(size, deep) * 0.075
    fill([0, 1].map((k) => disc(...spot(s + size * (0.22 + k * 0.1), deep * (0.71 - k * 0.6 * 0.02)), r * (1 - k * 0.3))).join(''), tone, 0.75)
    s += size
  })
  fill(q(0, deep * 0.86, long, deep * 0.14), rest)
  const dash = g * 0.07
  fill(Array.from({ length: Math.ceil(long / (dash * 2)) }, (_, i) => q(i * dash * 2, deep * 0.925, dash, Math.max(1.5, deep * 0.009))).join(''), on)
  return out
}
