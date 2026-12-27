import { LOGO_H, LOGO_PIECES, LOGO_W } from '../../data/logoMark'
import { box, chance, disc, line, mix, sheet, shut, solids, type Art, type P } from './draw'

/** Shades for a solid: lit roof, near side, far side. */
const shades = ({ main, rest, on }: Art) => ({ top: rest, left: main, right: mix(main, on, 0.34), glass: mix(rest, on, 0.55) })
/** A tree seen from the side, drawn as one trunk and a few leaves of colour. */
const sideTree = (x: number, y: number, r: number) => disc(x, y - r * 2.1, r) + disc(x - r * 0.6, y - r * 1.5, r * 0.62) + disc(x + r * 0.62, y - r * 1.55, r * 0.6) + box(x - r * 0.07, y - r * 1.6, r * 0.14, r * 1.6)

/** The logo building itself, always in its true proportions. */
export function logoMark({ w, h, at, lead, main, accent }: Art) {
  const k = Math.min(w / LOGO_W, h / LOGO_H)
  const [x, y] = [(w - LOGO_W * k) / 2, h - LOGO_H * k]
  return [<g key="mark" transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(4)})`}>{LOGO_PIECES.map((d, i) => <path key={i} d={d} fill={lead > 0 && i === at % LOGO_PIECES.length ? accent : main} />)}</g>]
}

/** An apartment building with glass, balconies, roof gardens and a street of trees. */
export function apartments(art: Art) {
  const { w, h, n, at, accent, rest, main, on } = art
  const tone = shades(art)
  const s = solids()
  const wide = Math.min(2.4, Math.max(0.62, w / h))
  const X = Math.max(3, Math.round(4.4 * wide))
  const Y = 3
  const floors = n
  const H = 0.62
  s.block(-0.9, -0.7, -0.12, X + 1.9, Y + 1.7, 0.12, tone.glass, mix(rest, on, 0.35), mix(rest, on, 0.45))
  s.block(-0.05, -0.05, 0, X + 0.1, Y + 0.1, 0.7, tone.top, mix(main, on, 0.18), mix(main, on, 0.46))
  for (let i = 0; i < X; i += 1) s.face([[i + 0.14, Y + 0.052, 0.08], [i + 0.86, Y + 0.052, 0.08], [i + 0.86, Y + 0.052, 0.58], [i + 0.14, Y + 0.052, 0.58]], tone.glass)
  for (let f = 0; f < floors; f += 1) {
    const back = f > floors * 0.72 ? 1 : 0
    const z = 0.7 + f * H
    const [x0, nx] = [back, X - back]
    s.block(x0, back * 0.5, z, nx, Y - back * 0.5, H, tone.top, tone.left, tone.right)
    const lit = f === at
    for (let i = 0; i < nx; i += 1) {
      const glow = lit || chance(f, i, art.seed) > 0.9
      s.face([[x0 + i + 0.12, Y + 0.002, z + 0.12], [x0 + i + 0.88, Y + 0.002, z + 0.12], [x0 + i + 0.88, Y + 0.002, z + 0.5], [x0 + i + 0.12, Y + 0.002, z + 0.5]], glow ? accent : tone.glass)
      if ((i + f) % 2 === 0) {
        s.block(x0 + i + 0.06, Y, z, 0.88, 0.34, 0.05, tone.top, mix(main, on, 0.1), tone.right)
        s.face([[x0 + i + 0.06, Y + 0.34, z + 0.05], [x0 + i + 0.94, Y + 0.34, z + 0.05], [x0 + i + 0.94, Y + 0.34, z + 0.25], [x0 + i + 0.06, Y + 0.34, z + 0.25]], mix(rest, main, 0.25))
      }
    }
    for (let j = back; j < Y; j += 1) s.face([[X + 0.002, j + 0.2, z + 0.14], [X + 0.002, j + 0.8, z + 0.14], [X + 0.002, j + 0.8, z + 0.5], [X + 0.002, j + 0.2, z + 0.5]], lit ? mix(accent, on, 0.2) : mix(tone.glass, on, 0.4))
  }
  const roof = 0.7 + floors * H
  s.block(1.6, 0.9, roof, Math.max(1, X * 0.3), 1, 0.4, tone.top, tone.left, tone.right)
  for (let i = 0; i < 3; i += 1) s.block(X - 1.1, 0.75 + i * 0.7, roof, 0.75, 0.42, 0.12, accent, mix(accent, on, 0.2), mix(accent, on, 0.4))
  const out = sheet()
  const drawn = s.draw(w, h, 'whole', out)
  const leaf = drawn.k * 0.26
  for (let i = 0; i <= X; i += 1.5) { const [x, y] = drawn.at([i, Y + 0.72, 0]); out.fill(sideTree(x, y, leaf), rest); out.ink(line([x, y], [x, y - leaf * 2]), main, Math.max(1, leaf * 0.09)) }
  return out.out
}

/** A whole district from above, with one address that leads. */
export function city({ w, h, g, n, lead, main, rest, accent, on, seed }: Art) {
  const out = sheet()
  const k = g / n
  const flat = ([x, y, z]: [number, number, number]): P => [(x - y) * 0.866 * k, ((x + y) * 0.5 - z) * k]
  const [ox, oy] = [w / 2, -k]
  const reach = Math.ceil((w / 0.866 + h * 2) / k / 2) + 4
  const cells: { x: number; y: number }[] = []
  for (let x = -reach; x < reach; x += 1) for (let y = -reach; y < reach; y += 1) {
    const [px, py] = flat([x, y, 0])
    if (px + ox > -k * 2 && px + ox < w + k * 2 && py + oy > -k * 2 && py + oy < h + k * 4) cells.push({ x, y })
  }
  cells.sort((a, b) => a.x + a.y - b.x - b.y || a.x - b.x)
  // The address that leads sits near the middle, wherever the page is cropped.
  const goal: P = [w * 0.5, h * 0.62]
  const near = [...cells].filter(({ x, y }) => ((x % 4) + 4) % 4 !== 3 && ((y % 4) + 4) % 4 !== 3).sort((a, b) => { const d = (c: { x: number; y: number }) => { const [px, py] = flat([c.x + 0.5, c.y + 0.5, 0]); return Math.hypot(px + ox - goal[0], py + oy - goal[1]) }; return d(a) - d(b) })[lead > 0 ? lead * 3 : 0]
  const poly = (...v: [number, number, number][]) => shut(...v.map(flat).map(([x, y]): P => [x + ox, y + oy]))
  const [left, right, glass] = [main, mix(main, on, 0.36), mix(rest, on, 0.5)]
  for (const { x, y } of cells) {
    // Every fourth line is a street.
    const [a, b] = [((x % 4) + 4) % 4, ((y % 4) + 4) % 4]
    if (a === 3 || b === 3) continue
    const on1 = near && x === near.x && y === near.y
    const kind = chance(x, y, seed, 2)
    const [m, e] = [0.08, 0.92]
    if (kind > 0.88 && !on1) {
      out.fill(poly([x + m, y + m, 0], [x + e, y + m, 0], [x + e, y + e, 0], [x + m, y + e, 0]), glass)
      out.fill([[0.3, 0.3], [0.7, 0.42], [0.42, 0.72]].map(([p, q]) => { const [cx, cy] = flat([x + p, y + q, 0.12]); return disc(cx + ox, cy + oy, k * 0.13) }).join(''), rest)
      continue
    }
    const z = on1 ? 2.1 : 0.25 + chance(x, y, seed) ** 2 * 1.75
    const colours = on1 ? [mix(accent, on, 0.02), mix(accent, on, 0.18), mix(accent, on, 0.36)] : [kind > 0.5 ? rest : mix(rest, main, 0.35), left, right]
    out.fill(poly([x + m, y + e, 0], [x + e, y + e, 0], [x + e, y + e, z], [x + m, y + e, z]), colours[1])
    out.fill(poly([x + e, y + m, 0], [x + e, y + e, 0], [x + e, y + e, z], [x + e, y + m, z]), colours[2])
    out.fill(poly([x + m, y + m, z], [x + e, y + m, z], [x + e, y + e, z], [x + m, y + e, z]), colours[0])
    const floors = Math.floor(z / 0.26)
    let bands = ''
    for (let f = 0; f < floors; f += 1) {
      const z0 = 0.09 + f * 0.26
      bands += poly([x + m + 0.08, y + e, z0], [x + e - 0.08, y + e, z0], [x + e - 0.08, y + e, z0 + 0.12], [x + m + 0.08, y + e, z0 + 0.12])
    }
    out.fill(bands, on1 ? mix(accent, on, 0.7) : glass)
    if (kind > 0.55 || on1) out.fill(poly([x + 0.3, y + 0.3, z], [x + 0.62, y + 0.3, z], [x + 0.62, y + 0.62, z], [x + 0.3, y + 0.62, z]), on1 ? mix(accent, on, 0.4) : left)
  }
  return out.out
}

/** Floors lifted apart, so each plan can be read. */
export function exploded(art: Art) {
  const { w, h, n, at, accent, rest, on } = art
  const tone = shades(art)
  const s = solids()
  const X = 5 * Math.min(1.8, Math.max(0.9, w / h))
  const Y = 3.4
  // Tall pages lift the floors further apart.
  const lift = Math.min(3, Math.max(1.15, ((h / w) * (X + Y) * 0.866 - (X + Y) * 0.5) / n))
  const rods: [number, number][] = [[0.1, Y - 0.1], [X - 0.1, Y - 0.1], [X - 0.1, 0.1]]
  for (let f = 0; f < n; f += 1) {
    const z = f * lift
    const lit = f === at
    const [a, b, c] = lit ? [accent, mix(accent, on, 0.2), mix(accent, on, 0.38)] : [mix(rest, on, 0.3), tone.left, tone.right]
    s.block(0, 0, z, X, Y, 0.13, a, b, c)
    if (f < n - 1 || n === 1) {
      const t = 0.09
      const wall = (x: number, y: number, dx: number, dy: number) => s.block(x, y, z + 0.13, dx, dy, 0.42, lit ? on : rest, tone.left, tone.right)
      const split = X * (f % 2 ? 0.42 : 0.56)
      wall(0, 0, X, t); wall(0, t, t, Y - t)
      wall(split, t, t, Y * 0.36); wall(t, Y * 0.5, split * 0.55, t); wall(split * 0.72, Y * 0.5, split * 0.28 + t, t)
      wall(split, Y * 0.72, t, Y * 0.28 - t); wall(split + X * 0.2, Y * 0.5, X * 0.8 - split - t, t)
      s.block(split + 0.5, Y * 0.66, z + 0.13, 0.9, 0.36, 0.16, tone.top, tone.left, tone.right)
      s.block(0.35, 0.35, z + 0.13, 0.75, 0.95, 0.15, tone.top, tone.left, tone.right)
      wall(0, Y - t, X * 0.2, t); wall(X * 0.45, Y - t, X * 0.2, t); wall(X - t, 0, t, Y * 0.3); wall(X - t, Y * 0.7, t, Y * 0.3)
    } else {
      s.block(X * 0.2, 0.7, z + 0.13, X * 0.24, 1.1, 0.4, tone.top, tone.left, tone.right)
      for (let i = 0; i < 4; i += 1) s.block(X * 0.56 + (i % 2) * X * 0.19, 0.6 + Math.floor(i / 2) * 1.2, z + 0.13, X * 0.16, 0.8, 0.1, tone.top, tone.left, tone.right)
    }
  }
  const out = sheet()
  const drawn = s.draw(w, h, 'whole', out, 0.5)
  for (const [x, y] of rods) for (let f = 0; f < n - 1; f += 1) {
    const [a, b] = [drawn.at([x, y, f * lift + 0.55]), drawn.at([x, y, (f + 1) * lift])]
    const dash = drawn.k * 0.09
    out.fill(Array.from({ length: Math.max(1, Math.floor((a[1] - b[1]) / (dash * 2))) }, (_, i) => box(a[0] - dash * 0.12, b[1] + i * dash * 2, dash * 0.24, dash)).join(''), rest)
  }
  return out.out
}

/** A window that turns the corner of a building, as the logo does: two leaves, one shared post. */
export function cornerWindow({ w, h, lead, main, rest, accent, on }: Art) {
  const { out, fill, ink } = sheet()
  const k = Math.min(w / 1.9, h / 1.42)
  const [x, y] = [(w - 1.9 * k) / 2, (h - 1.42 * k) / 2]
  // Each side runs from the post to its far edge. t goes along the wall, s goes down it.
  const side = (from: number, to: number, drop: number) => (t: number, s: number): P => {
    const [top, foot] = [0.12 + drop * t, 1.24 - drop * 0.42 * t]
    return [x + (from + (to - from) * t) * k, y + (top + (foot - top) * s) * k]
  }
  const left = side(0.72, 0, 0.3)
  const right = side(0.72, 1.9, 0.4)
  const quad = (at: typeof left, t0: number, t1: number, s0: number, s1: number) => shut(at(t0, s0), at(t1, s0), at(t1, s1), at(t0, s1))
  const glass = mix(rest, on, 0.4)
  const shade = mix(main, on, 0.26)
  // Head, sill and frame on both walls.
  fill(quad(left, 0, 1, -0.1, 1.12), shade)
  fill(quad(right, 0, 1, -0.1, 1.12), main)
  const pick = lead > 0 ? (lead - 1) % 5 : 3
  const panes: [typeof left, number, number, number, number][] = [
    [left, 0.07, 0.5, 0.03, 0.97], [left, 0.57, 0.93, 0.03, 0.97],
    [right, 0.05, 0.33, 0.03, 0.97], [right, 0.38, 0.66, 0.03, 0.97], [right, 0.71, 0.95, 0.03, 0.97],
  ]
  panes.forEach(([at, t0, t1, s0, s1], i) => {
    const lit = i === pick
    fill(quad(at, t0, t1, s0, s1), lit ? accent : i < 2 ? mix(glass, main, 0.25) : glass)
    const m = t0 + (t1 - t0) * 0.62
    // A low rail, and a band of reflected sky.
    ink(line(at(t0, 0.7), at(t1, 0.7)), i < 2 ? shade : main, k * 0.022)
    fill(shut(at(t0 + (t1 - t0) * 0.12, s0), at(m, s0), at(t0 + (t1 - t0) * 0.42, 0.68), at(t0, 0.68), at(t0, 0.3)), lit ? mix(accent, on, 0.28) : mix(glass, on, 0.4))
  })
  fill(quad(left, 0, 1, 1.03, 1.12) + quad(right, 0, 1, 1.03, 1.12), rest)
  fill(quad(left, 0, 1, -0.1, -0.03) + quad(right, 0, 1, -0.1, -0.03), rest)
  return out
}

/** Towers with glass, balconies and slabs. Taller pages get taller towers, not stretched ones. */
export function towers({ w, h, g, n, at, main, rest, accent, on, seed }: Art) {
  const { out, fill } = sheet()
  const count = Math.max(2, Math.round((w / g) * 2))
  const step = w / count
  const floor = Math.min(h / (n + 0.6), step * 0.34)
  const glass = mix(rest, on, 0.45)
  for (let i = 0; i < count; i += 1) {
    const x = i * step + step * 0.05
    const face = step * 0.62
    const side = step * 0.26
    const floors = Math.floor((h * (i % 2 ? 0.74 + chance(i, seed) * 0.12 : 0.93)) / floor)
    for (let f = 0; f < floors; f += 1) {
      const y = h - (f + 1) * floor
      const lit = i === 0 && f === at
      fill(box(x, y, face, floor * 0.93), main)
      fill(shut([x + face, y], [x + face + side, y + side * 0.22], [x + face + side, y + floor * 0.93 + side * 0.22 * (f ? 1 : 0)], [x + face, y + floor * 0.93]), mix(main, on, 0.32))
      const three = 3
      fill(Array.from({ length: three }, (_, k) => box(x + face * (0.07 + k * 0.31), y + floor * 0.2, face * 0.24, floor * 0.52)).join(''), lit ? accent : glass)
      if ((f + i) % 2) fill(box(x + face * 0.38, y + floor * 0.72, face * 0.6, floor * 0.21), rest)
      fill(shut([x + face + side * 0.2, y + floor * 0.25 + side * 0.05], [x + face + side * 0.8, y + floor * 0.25 + side * 0.17], [x + face + side * 0.8, y + floor * 0.72 + side * 0.17], [x + face + side * 0.2, y + floor * 0.72 + side * 0.05]), lit ? accent : mix(glass, main, 0.4))
    }
    const y = h - floors * floor
    fill(box(x + face * 0.2, y - floor * 0.55, face * 0.45, floor * 0.55), rest)
  }
  return out
}

