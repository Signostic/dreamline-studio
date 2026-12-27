import { LOGO_H, LOGO_PIECES, LOGO_W } from '../../data/logoMark'
import { box, chance, disc, line, mix, sheet, shut, solids, type Art, type P } from './draw'

/** Shades for a solid: lit roof, near side, far side. */
const shades = ({ main, rest, on }: Art) => ({ top: rest, left: main, right: mix(main, on, 0.34), glass: mix(rest, on, 0.55) })
/** A tree seen from the side, drawn as one trunk and a few leaves of colour. */
const sideTree = (x: number, y: number, r: number) => disc(x, y - r * 2.1, r) + disc(x - r * 0.6, y - r * 1.5, r * 0.62) + disc(x + r * 0.62, y - r * 1.55, r * 0.6) + box(x - r * 0.07, y - r * 1.6, r * 0.14, r * 1.6)
const person = (x: number, y: number, s: number) => disc(x, y - s * 0.9, s * 0.1) + shut([x - s * 0.13, y - s * 0.76], [x + s * 0.13, y - s * 0.76], [x + s * 0.09, y], [x + s * 0.015, y], [x, y - s * 0.36], [x - s * 0.015, y], [x - s * 0.09, y])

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

/** A cut through a building: car park, homes, stairs, roof and the ground it stands in. */
export function section({ w, h, g, n, at, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  const floors = n
  const u = Math.min(g / 4.2, h / (floors + 3.1))
  const ground = h - u * 2.05
  const slab = u * 0.12
  const garden = Math.min(w * 0.14, u * 1.3)
  const [l, r] = [garden, w - garden]
  const thin = Math.max(1, u * 0.018)
  const soil = mix(rest, on, 0.45)
  // Ground either side and below, hatched the way a section is.
  fill(box(0, ground, l - slab, h - ground) + box(r + slab, ground, w - r, h - ground) + box(0, ground + u * 1.8, w, h - ground - u * 1.8), soil)
  const hatch = u * 0.2
  const lines = (x0: number, x1: number) => { let d = ''; for (let x = x0 - (h - ground); x < x1; x += hatch) { const from = Math.max(0, (x0 - x)); const to = Math.min(h - ground, x1 - x); if (to > from) d += line([x + from, h - from], [x + to, h - to]) } return d }
  ink(lines(0, l - slab) + lines(r + slab, w), mix(rest, main, 0.4), thin)
  const y = (f: number) => ground - f * u
  // Basement.
  fill(box(l - slab, ground, slab, u * 1.8) + box(r, ground, slab, u * 1.8) + box(l - slab, ground + u * 1.68, r - l + slab * 2, slab) + box(l, ground + u * 0.78, r - l, slab), main)
  const car = u * 0.92
  for (const level of [0.78, 1.68]) for (let x = l + u * 0.45; x + car < r - u * 0.2; x += car * 1.32) if (chance(Math.round(x), level * 10, seed) > 0.25) {
    const b = ground + u * level
    fill(shut([x, b - u * 0.12], [x, b - u * 0.27], [x + car * 0.2, b - u * 0.31], [x + car * 0.34, b - u * 0.45], [x + car * 0.68, b - u * 0.45], [x + car * 0.84, b - u * 0.3], [x + car, b - u * 0.26], [x + car, b - u * 0.12]), rest)
    fill(disc(x + car * 0.22, b - u * 0.1, u * 0.1) + disc(x + car * 0.78, b - u * 0.1, u * 0.1), main)
  }
  // Rooms.
  const room = u * 1.75
  const bays = Math.max(2, Math.round((r - l) / room))
  const bw = (r - l) / bays
  const core = Math.floor(bays / 2)
  for (let f = 0; f < floors; f += 1) {
    const b = y(f)
    if (f === at) fill(box(l, b - u, r - l, u), accent)
    const tone = f === at ? mix(accent, on, 0.72) : rest
    for (let i = 0; i < bays; i += 1) {
      const x = l + i * bw
      const kind = Math.floor(chance(f, i, seed) * 4)
      if (i === core) {
        const treads = 7
        const [sx, sw] = [x + bw * 0.12, bw * 0.76]
        const steps: P[] = []
        for (let k = 0; k <= treads; k += 1) { const px = f % 2 ? sx + sw - (sw * k) / treads : sx + (sw * k) / treads; steps.push([px, b - (u * k) / treads]); if (k < treads) steps.push([px, b - (u * (k + 1)) / treads]) }
        ink(line(...steps), f === at ? on : main, Math.max(1.4, u * 0.035))
        continue
      }
      if (f === 0) { fill(person(x + bw * 0.3, b, u * 0.6) + person(x + bw * 0.55, b, u * 0.56), tone); continue }
      if (kind === 0) fill(box(x + bw * 0.14, b - u * 0.2, bw * 0.5, u * 0.2) + box(x + bw * 0.14, b - u * 0.4, bw * 0.1, u * 0.4) + person(x + bw * 0.8, b, u * 0.6), tone)
      else if (kind === 1) { fill(box(x + bw * 0.2, b - u * 0.28, bw * 0.55, u * 0.04) + box(x + bw * 0.26, b - u * 0.28, u * 0.03, u * 0.28) + box(x + bw * 0.68, b - u * 0.28, u * 0.03, u * 0.28) + person(x + bw * 0.14, b, u * 0.58) + shut([x + bw * 0.42, b - u * 0.56], [x + bw * 0.54, b - u * 0.56], [x + bw * 0.6, b - u * 0.44], [x + bw * 0.36, b - u * 0.44]), tone); ink(line([x + bw * 0.48, b - u], [x + bw * 0.48, b - u * 0.56]), tone, thin) }
      else if (kind === 2) fill(box(x + bw * 0.12, b - u * 0.24, bw * 0.62, u * 0.14) + box(x + bw * 0.12, b - u * 0.42, bw * 0.05, u * 0.42) + box(x + bw * 0.18, b - u * 0.32, bw * 0.16, u * 0.08), tone)
      else fill(box(x + bw * 0.12, b - u * 0.34, bw * 0.6, u * 0.34) + box(x + bw * 0.12, b - u * 0.78, bw * 0.6, u * 0.22) + person(x + bw * 0.84, b, u * 0.58), tone)
    }
    fill(box(l - u * (f && f % 2 ? 0.42 : 0.12), b - u - slab / 2, r - l + u * (f && f % 2 ? 0.84 : 0.24), slab), main)
    for (let i = 0; i <= bays; i += 1) fill(box(l + i * bw - slab * 0.3, b - u, slab * (i === 0 || i === bays ? 0.9 : 0.6), u), main)
  }
  fill(box(0, ground - slab / 2, w, slab), main)
  const roof = y(floors)
  for (let i = 0; i < bays; i += 1) if (i !== core) fill(sideTree(l + (i + 0.5) * bw, roof - slab * 0.4, u * 0.17), rest)
  fill(box(l + core * bw, roof - u * 0.55, bw, u * 0.55), main)
  fill(sideTree(garden * 0.42, ground, Math.min(garden * 0.34, u * 0.42)) + sideTree(w - garden * 0.42, ground, Math.min(garden * 0.34, u * 0.5)), rest)
  return out
}

/** A front drawn the way an architect does, with levels, grid lines and trees. */
export function elevation({ w, h, g, n, at, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  const u = Math.min(g / 4.6, h / (n + 2))
  const thin = Math.max(1, g * 0.0032)
  const base = h - u * 0.62
  const l = u * 0.95
  const r = w - u * 0.55
  const bays = Math.max(2, Math.round((r - l) / (u * 1.25)))
  const bw = (r - l) / bays
  const top = base - n * u
  // Grid lines with their bubbles, then one line for each level.
  for (let i = 0; i <= bays; i += 1) { const x = l + i * bw; ink(line([x, top - u * 0.45], [x, base + u * 0.18]) + disc(x, top - u * 0.62, u * 0.16), rest, thin) }
  for (let f = 0; f <= n; f += 1) { const y = base - f * u; ink(line([u * 0.24, y], [w, y]), rest, thin); fill(shut([u * 0.24, y], [u * 0.36, y - u * 0.13], [u * 0.12, y - u * 0.13]), f === at ? accent : rest) }
  fill(box(l, top, r - l, base - top), main)
  fill(box(l - u * 0.08, top - u * 0.14, r - l + u * 0.16, u * 0.14), main)
  const glass = mix(rest, on, 0.45)
  for (let f = 0; f < n; f += 1) for (let i = 0; i < bays; i += 1) {
    const [x, y] = [l + i * bw, base - (f + 1) * u]
    const lit = f === at && i === Math.floor(bays * 0.6)
    const wide = (i + f) % 3 !== 0
    const [px, pw] = wide ? [x + bw * 0.12, bw * 0.76] : [x + bw * 0.3, bw * 0.4]
    if (f === 0) { fill(box(x + bw * 0.1, y + u * 0.18, bw * 0.8, u * 0.82), i === Math.floor(bays / 2) ? accent : glass); ink(line([x + bw * 0.5, y + u * 0.18], [x + bw * 0.5, y + u]), main, thin * 1.6); continue }
    fill(box(px, y + u * 0.18, pw, u * (wide ? 0.78 : 0.5)), lit ? accent : glass)
    ink(line([px + pw / 2, y + u * 0.18], [px + pw / 2, y + u * (wide ? 0.96 : 0.68)]) + (wide ? '' : line([px, y + u * 0.42], [px + pw, y + u * 0.42])), main, thin * 1.6)
    if (wide) {
      fill(box(x + bw * 0.05, y + u * 0.93, bw * 0.9, u * 0.07), rest)
      ink(Array.from({ length: 11 }, (_, k) => line([x + bw * (0.07 + k * 0.086), y + u * 0.6], [x + bw * (0.07 + k * 0.086), y + u * 0.93])).join('') + line([x + bw * 0.05, y + u * 0.6], [x + bw * 0.95, y + u * 0.6]), rest, thin * 1.3)
      if (chance(i, f, seed) > 0.6) fill(disc(x + bw * 0.2, y + u * 0.6, u * 0.11) + disc(x + bw * 0.3, y + u * 0.64, u * 0.08), mix(rest, main, 0.4))
    }
  }
  fill(box(0, base, w, Math.max(2, u * 0.05)), main)
  for (const [x, s] of [[l * 0.55, 0.3], [r + u * 0.1, 0.36], [l + bw * 0.5, 0.2], [r - bw * 0.7, 0.24]]) { fill(sideTree(x, base, u * s), rest, 0.9); ink(line([x, base], [x, base - u * s * 2.2]), main, thin) }
  fill(person(l + bw * 1.2, base, u * 0.5) + person(l + bw * 1.35, base, u * 0.47), on)
  // Measured along the ground.
  ink(line([l, base + u * 0.32], [r, base + u * 0.32]) + Array.from({ length: bays + 1 }, (_, i) => line([l + i * bw - u * 0.05, base + u * 0.37], [l + i * bw + u * 0.05, base + u * 0.27])).join(''), rest, thin)
  return out
}

/** A row of terrace homes with flat roofs, screens, courtyards and doors. */
export function terraces({ w, h, g, n: most, lead, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  // A narrow page shows fewer homes, so each one keeps its shape.
  const n = Math.max(2, Math.round(most * Math.min(1, (w / h) * 1.05)))
  const at = lead > 0 ? Math.min(lead, n) - 1 : Math.floor(n * 0.6)
  const bw = w / n
  const floor = Math.min(bw * 0.8, h * 0.27, g * 0.42)
  const base = h - floor * 0.3
  const levels = Math.min(4, Math.max(2, Math.floor((base - floor * 0.55) / floor)))
  const thin = Math.max(1, floor * 0.02)
  const glass = mix(rest, on, 0.5)
  for (let i = 0; i < n; i += 1) {
    const x = i * bw
    const high = Math.max(2, levels - (i % 3 === 1 ? 1 : 0))
    const top = base - high * floor
    const lit = i === at
    const wall = i % 2 ? mix(main, on, 0.2) : main
    fill(box(x, top, bw * 0.985, base - top) + box(x - bw * 0.01, top - floor * 0.1, bw * 1.005, floor * 0.1), wall)
    fill(box(x + bw * 0.62, top - floor * 0.34, bw * 0.24, floor * 0.24), rest)
    for (let f = 1; f < high; f += 1) {
      const y = base - (f + 1) * floor
      const flip = (i + f) % 2 === 0
      const [a, b] = flip ? [0.1, 0.56] : [0.34, 0.56]
      fill(box(x + bw * a, y + floor * 0.16, bw * b, floor * 0.68), lit && f === 1 ? accent : glass)
      ink([1, 2].map((k) => line([x + bw * (a + (b * k) / 3), y + floor * 0.16], [x + bw * (a + (b * k) / 3), y + floor * 0.84])).join(''), wall, thin * 1.6)
      // Timber screen beside the glass.
      const [sx, sw] = flip ? [x + bw * 0.72, bw * 0.18] : [x + bw * 0.1, bw * 0.18]
      fill(Array.from({ length: 6 }, (_, k) => box(sx + (sw * k) / 6, y + floor * 0.12, sw / 11, floor * 0.76)).join(''), rest)
      fill(box(x + bw * 0.04, y + floor * 0.92, bw * 0.9, floor * 0.06), rest)
      if (f === 1) ink(Array.from({ length: 13 }, (_, k) => line([x + bw * (0.06 + k * 0.072), y + floor * 0.62], [x + bw * (0.06 + k * 0.072), y + floor * 0.92])).join('') + line([x + bw * 0.04, y + floor * 0.62], [x + bw * 0.94, y + floor * 0.62]), rest, thin)
    }
    const y = base - floor
    fill(box(x + bw * 0.1, y + floor * 0.14, bw * 0.22, floor * 0.86), lit ? accent : mix(rest, main, 0.35))
    fill(disc(x + bw * 0.28, y + floor * 0.6, floor * 0.025), on)
    fill(box(x + bw * 0.42, y + floor * 0.2, bw * 0.48, floor * 0.8), glass)
    ink(Array.from({ length: 5 }, (_, k) => line([x + bw * 0.42, y + floor * (0.34 + k * 0.14)], [x + bw * 0.9, y + floor * (0.34 + k * 0.14)])).join(''), wall, thin)
    fill(box(x + bw * 0.06, y + floor * 0.03, bw * 0.32, floor * 0.06), rest)
    if (chance(i, seed) > 0.3) fill(sideTree(x + bw * 0.95, base + floor * 0.04, floor * 0.2), rest)
  }
  fill(box(0, base, w, floor * 0.06), main)
  fill(box(0, base + floor * 0.16, w, floor * 0.14), rest)
  return out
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

/** A run of buildings along the ground, each with its own rhythm of windows. */
export function skyline({ w, h, g, n, at, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  const step = w / n
  const unit = Math.min(step * 0.26, g * 0.055)
  for (let i = 0; i < n; i += 1) {
    const tall = h * (0.3 + chance(i, 3, seed) * 0.66)
    const cut = Math.min(step * 0.34, tall * 0.3) * (i % 2 ? -1 : 1)
    const [x, bw] = [i * step, step * 0.88]
    const [a, b] = [h - tall + Math.max(0, cut), h - tall + Math.max(0, -cut)]
    const colour = i === at ? accent : i % 3 === 1 ? rest : main
    fill(shut([x, a], [x + bw, b], [x + bw, h], [x, h]), colour)
    const cols = Math.max(2, Math.floor((bw * 0.86) / unit))
    const cw = (bw * 0.86) / cols
    const top = Math.max(a, b) + unit * 0.7
    const rows = Math.floor((h - top - unit * 0.6) / (unit * 1.25))
    let d = ''
    let lit = ''
    const kind = Math.floor(chance(i, 7, seed) * 3)
    for (let r = 0; r < rows; r += 1) {
      const y = top + r * unit * 1.25
      if (kind === 0) d += box(x + bw * 0.07, y, bw * 0.86, unit * 0.5)
      else for (let c = 0; c < cols; c += 1) {
        const one = box(x + bw * 0.07 + c * cw + cw * 0.16, y, cw * (kind === 1 ? 0.68 : 0.4), unit * (kind === 1 ? 0.7 : 0.95))
        if (i !== at && chance(i, r, c, seed) > 0.93) lit += one
        else d += one
      }
    }
    fill(d, mix(colour, on, 0.62))
    fill(lit, accent)
    if (kind === 1) ink(line([x + bw * 0.5, Math.min(a, b) + Math.abs(cut) / 2], [x + bw * 0.5, Math.min(a, b) + Math.abs(cut) / 2 - unit * 1.6]), colour, Math.max(1, unit * 0.1))
  }
  return out
}

/** A front door left open, with light falling across the floor. */
export function door({ w, h, main, rest, accent, on }: Art) {
  const { out, fill, ink } = sheet()
  const k = Math.min(w / 1.5, h / 1.72)
  const [x, y] = [(w - 1.5 * k) / 2 + 0.34 * k, (h - 1.72 * k) / 2]
  const p = (a: number, b: number): P => [x + a * k, y + b * k]
  const t = Math.max(1.2, k * 0.012)
  fill(shut(p(0, 1.32), p(0.56, 1.32), p(0.4, 1.72), p(-0.34, 1.72)), mix(accent, on, 0.55))
  fill(shut(p(-0.09, 0), p(0.65, 0), p(0.65, 1.32), p(0.56, 1.32), p(0.56, 0.09), p(0, 0.09), p(0, 1.32), p(-0.09, 1.32)), rest)
  fill(shut(p(0, 0.09), p(0.56, 0.09), p(0.56, 1.32), p(0, 1.32)), accent)
  // The room beyond: a pendant, a plant and a window.
  ink(line(p(0.2, 0.09), p(0.2, 0.36)), mix(accent, on, 0.75), t)
  fill(shut(p(0.13, 0.43), p(0.16, 0.36), p(0.24, 0.36), p(0.27, 0.43)), mix(accent, on, 0.75))
  fill(shut(p(0.36, 1.32), p(0.38, 1.16), p(0.5, 1.16), p(0.52, 1.32)) + [[0.44, 0.93, 0.09], [0.38, 1.03, 0.07], [0.51, 1.04, 0.07]].map(([a, b, r]) => disc(...p(a, b), r * k)).join(''), mix(accent, on, 0.62))
  fill(shut(p(0.56, 0.09), p(1.02, 0.25), p(1.02, 1.6), p(0.56, 1.32)), main)
  for (const [a, b] of [[0.2, 0.42], [0.5, 0.88]]) ink(shut(p(0.65, 0.09 + a * 1.23 + 0.03), p(0.93, 0.21 + a * 1.33 + 0.03), p(0.93, 0.21 + b * 1.33), p(0.65, 0.09 + b * 1.23)), mix(main, on, 0.45), t * 1.4)
  fill(disc(...p(0.965, 0.98), k * 0.026), rest)
  fill(shut(p(-0.03, 1.42), p(0.47, 1.42), p(0.42, 1.55), p(-0.13, 1.55)), main)
  return out
}
