import { chance, keep, mix, type Art } from './draw'
import { bestTurn, darker, lighter, materials, model, type Materials, type Model } from './model'

/** Streets and buildings made as small models. No pitched roofs: every roof is flat, planted or a terrace. */

const STOREY = 3.1
const saved = (name: string, art: Art, make: () => React.ReactNode[]) => keep(`${name}${Object.values(art).map((v) => (typeof v === 'number' ? v.toFixed(1) : v)).join()}`, make)

type HomeKind = 0 | 1 | 2 | 3
type Home = { x: number; y: number; w: number; d: number; floors: number; kind: HomeKind; wall: string; lead: boolean; seed: number; open: boolean; yard: number }

/** Glass balustrade with a rail, across the front of a balcony. */
function rail(m: Model, M: Materials, x: number, y: number, z: number, w: number, high = 1) {
  const f = m.front(y)
  f.rect(x, z, x + w, z + high, M.sky, 0.42)
  f.poly([[x + w * 0.1, z], [x + w * 0.22, z], [x + w * 0.22 + 0.5, z + high], [x + w * 0.1 + 0.5, z + high]], '#FFFFFF', 0.32)
  f.rect(x, z + high - 0.07, x + w, z + high + 0.03, M.frame)
}

/** Plants along the edge of a terrace or balcony. */
function planter(m: Model, M: Materials, x: number, y: number, z: number, w: number, tone: string, seed: number) {
  m.solid(x, y, z, w, 0.45, 0.45, tone)
  const n = Math.max(2, Math.round(w / 0.55))
  for (let i = 0; i < n; i += 1) m.shrub(x + ((i + 0.5) * w) / n, y + 0.22, z + 0.4, 0.24 + chance(i, seed) * 0.16, M.leaf)
}

/** A townhouse: garage and front door, living floors above, a roof that is used. */
function home(m: Model, M: Materials, { x, y, w, d, floors, kind, wall, lead, seed, open, yard }: Home) {
  const tall = floors * STOREY + 0.5
  const setBack = kind === 3
  const body = setBack ? tall - STOREY : tall
  const front = y + d
  m.solid(x, y, 0, w, d, body, wall)
  const f = m.front(front)
  const upper = lead ? lighter(wall, 0.12) : mix(wall, M.timber, kind === 1 ? 0.55 : 0.2)
  // Ground floor: a darker base, a panelled garage door and a deep porch.
  f.rect(x, 0, x + w, STOREY, darker(wall, 0.1))
  const door = f.cut(x + 0.35, 0, x + w * 0.56, 2.45, 0.35, lead ? lighter(wall, 0.3) : mix(M.stone, wall, 0.4), darker(wall, 0.5), M.path)
  for (let i = 1; i < 5; i += 1) door.rect(x + 0.35, i * 0.49, x + w * 0.56, i * 0.49 + 0.05, darker(wall, 0.42), 0.7)
  const porch = f.cut(x + w * 0.63, 0, x + w - 0.3, 2.55, 1, darker(wall, 0.34), darker(wall, 0.55), M.path)
  porch.rect(x + w * 0.67, 0, x + w * 0.67 + 1, 2.3, lead ? M.white : M.timber)
  porch.rect(x + w * 0.67 + 0.78, 0.95, x + w * 0.67 + 0.86, 1.35, M.frame)
  porch.rect(x + w * 0.67 + 1.05, 0, x + w - 0.42, 2.3, M.lit, lead ? 0.35 : 0.85)
  f.rect(x, STOREY - 0.12, x + w, STOREY, lighter(wall, 0.4))
  for (let floor = 1; floor < (setBack ? floors - 1 : floors); floor += 1) {
    const z = floor * STOREY
    const on = chance(seed, floor, 3) > 0.62
    if (kind === 0) {
      // A window box that stands out from the wall.
      m.solid(x + 0.3, front, z + 0.15, w - 0.6, 0.7, STOREY - 0.35, upper)
      m.pane(m.front(front + 0.7), x + 0.5, z + 0.35, x + w - 0.5, z + STOREY - 0.42, M, { lit: on && !lead, parts: 3, deep: 0.55, wall: upper })
      f.rect(x + 0.3, z - 0.32, x + w - 0.3, z + 0.15, M.shade, 0.14)
    } else if (kind === 1) {
      // Sliding timber screens over full-height glass.
      m.pane(f, x + 0.35, z + 0.2, x + w - 0.35, z + STOREY - 0.4, M, { lit: on && !lead, parts: 3, deep: 0.3, wall })
      const s = m.front(front + 0.1)
      const from = x + 0.35 + (floor % 2 ? 0 : (w - 0.7) * 0.5)
      const n = 9
      for (let i = 0; i < n; i += 1) s.rect(from + (i * (w - 0.7) * 0.5) / n, z + 0.15, from + ((i + 0.62) * (w - 0.7) * 0.5) / n, z + STOREY - 0.35, lead ? lighter(wall, 0.45) : M.timber)
    } else {
      // A balcony cut into the front, with plants and a glass edge.
      const deep = f.cut(x + 0.35, z + 0.1, x + w - 0.35, z + STOREY - 0.35, 1.5, darker(wall, 0.14), darker(wall, 0.4), M.path)
      deep.rect(x + 0.6, z + 0.1, x + w - 0.9, z + STOREY - 0.6, on ? M.lit : M.glass)
      deep.poly([[x + 0.8, z + 0.1], [x + 1.5, z + 0.1], [x + 2.4, z + STOREY - 0.6], [x + 1.7, z + STOREY - 0.6]], on ? lighter(M.lit, 0.35) : mix(M.glass, M.sky, 0.6))
      for (let i = 1; i < 3; i += 1) deep.rect(x + 0.6 + ((w - 1.5) * i) / 3, z + 0.1, x + 0.66 + ((w - 1.5) * i) / 3, z + STOREY - 0.6, M.frame)
      deep.rect(x + 0.35, z + STOREY - 0.85, x + w, z + STOREY - 0.3, M.shade, 0.2)
      if (chance(seed, floor, 9) > 0.35) planter(m, M, x + 0.5, front - 0.55, z + 0.1, w * 0.42, M.stone, seed + floor)
      rail(m, M, x + 0.35, front, z + 0.1, w - 0.7, 0.95)
    }
    if (floor > 1) f.rect(x, z - 0.05, x + w, z + 0.03, darker(wall, 0.24), 0.6)
  }
  if (open) {
    // The end wall: cladding joints, a stair window and two small ones.
    const s = m.side(x + w)
    for (let i = 1; i * 1.1 < body; i += 1) s.rect(y, i * 1.1, front, i * 1.1 + 0.04, darker(wall, 0.42), 0.45)
    m.pane(s, y + d * 0.44, 1, y + d * 0.44 + 0.9, body - 1.2, M, { parts: 1, wall: darker(wall, 0.24) })
    for (let floor = 0; floor * STOREY + 2.6 < body; floor += 1) m.pane(s, y + d * 0.72, floor * STOREY + 1, y + d * 0.72 + 1.5, floor * STOREY + 2.5, M, { lit: floor === 1, wall: darker(wall, 0.24) })
  }
  m.roof(x, y, body, w, d, wall)
  if (setBack) {
    // A top room behind a planted terrace.
    m.top(x + 0.35, y + d - 3.4, body, w - 0.7, 3.05, M.path)
    m.shadow(x + 0.4, y + 0.4, w - 0.8, d - 3.9, STOREY - 0.4, 0.16, body + 0.01)
    m.solid(x + 0.4, y + 0.4, body, w - 0.8, d - 3.9, STOREY - 0.3, lead ? lighter(wall, 0.25) : M.white)
    m.pane(m.front(front - 3.5), x + 0.7, body + 0.1, x + w - 0.7, body + STOREY - 0.8, M, { lit: chance(seed, 8) > 0.4, parts: 4, wall: M.white })
    m.roof(x + 0.1, y + 0.1, body + STOREY - 0.3, w - 0.2, d - 3, lead ? lighter(wall, 0.25) : M.white, 0.25)
    planter(m, M, x + 0.5, front - 0.85, body, w - 1, M.stone, seed + 30)
    m.front(front).rect(x, body - 0.02, x + w, body + 0.18, lighter(wall, 0.4))
  } else if (chance(seed, 5) > 0.45) {
    // Panels that lie flat to the sun.
    for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) m.solid(x + 0.8 + i * ((w - 1.6) / 3), y + d * 0.2 + j * 1.5, body + 0.05, (w - 1.6) / 3 - 0.12, 1.32, 0.14, M.deep, mix(M.glass, M.sky, 0.25))
  } else {
    m.top(x + 0.7, y + 0.9, body + 0.02, w - 1.4, d - 1.8, M.grass)
    for (let i = 0; i < 7; i += 1) m.shrub(x + 1 + chance(i, seed) * (w - 2), y + 1.3 + chance(seed, i) * (d - 2.8), body, 0.3 + chance(i, seed, 2) * 0.28, M.leaf)
  }
  if (yard > 0) {
    // Out front: a drive, a path, a garden behind a low wall.
    m.top(x + 0.3, front, 0.02, w * 0.56 - 0.2, yard, M.path)
    for (let i = 1; i < 4; i += 1) m.top(x + 0.3, front + (yard * i) / 4, 0.03, w * 0.56 - 0.2, 0.07, darker(M.path, 0.14))
    m.top(x + w * 0.67, front, 0.02, 1.05, yard, lighter(M.path, 0.3))
    m.tree(x + w - 0.35, front + yard * 0.42, 0, 0.85 + chance(seed, 6) * 0.3, M.leaf, 1.7)
    m.solid(x + w * 0.88, front + yard - 0.3, 0, w * 0.12, 0.3, 0.85, wall)
    m.solid(x + w * 0.59, front + yard - 0.35, 0, 0.3, 0.3, 1.1, M.frame)
  }
}

const wallsOf = (M: Materials) => [M.white, M.body, M.stone, M.pale]

/** A row of homes, each one different, with gardens to the footpath. */
export function terraces(art: Art) {
  return saved('terraces', art, () => {
    const { w, h, n, at, seed } = art
    const M = materials(art)
    const [wide, deep, yard, path] = [5.6, 9, 4.2, 2.2]
    const long = n * wide
    const m = model(bestTurn(w, h, [long + 8, deep + yard + path + 2, 11], 28, 16, 42), 28)
    const base = 0.7
    m.edge.x = long + 6.5
    m.solid(-1.5, -1, -base, long + 8, deep + yard + path + 1, base, M.stone, M.grass)
    m.top(-1.5, deep + yard, 0.01, long + 8, path, M.path)
    for (let i = 0; i * 1.4 < long + 8; i += 1) m.top(-1.5 + i * 1.4, deep + yard, 0.02, 0.06, path, darker(M.path, 0.12))
    const walls = wallsOf(M)
    const homes = Array.from({ length: n }, (_, i): Home => {
      const kind = ((i * 3 + Math.floor(chance(i, seed) * 2) + seed) % 4) as HomeKind
      return { x: i * wide, y: 0, w: wide - 0.08, d: deep, floors: kind === 3 ? 3 : 2 + (chance(i, seed, 4) > 0.5 ? 1 : 0), kind, wall: i === at ? M.lit : walls[(i + seed) % walls.length], lead: i === at, seed: i + seed * 13, open: true, yard }
    })
    m.tree(long + 4.6, 1.4, 0, 1.5, M.leaf, 2.2)
    for (const one of homes) m.shadow(one.x, 0, one.w, deep, one.floors * STOREY * 0.9)
    for (const one of homes) home(m, M, one)
    m.tree(long + 3.2, 6.6, 0, 1.25, M.leaf, 1.9)
    m.tree(long + 4.8, 10.4, 0, 1.1, M.leaf, 1.6)
    m.person(long * 0.3, deep + yard + 1.1, 0, M.lit, M.pale)
    m.person(long * 0.3 + 0.8, deep + yard + 1.3, 0, M.deep, M.pale, 1.2)
    m.person(long * 0.82, deep + yard + 0.9, 0, M.deep, M.pale)
    return m.draw(w, h, { pad: 0.2, foot: 1 })
  })
}

type Style = 0 | 1 | 2 | 3
type Block = { x: number; y: number; w: number; d: number; floors: number; style: Style; wall: string; lead: boolean; seed: number; z?: number; shop?: boolean; storey?: number; plain?: boolean; glow?: number }

/** One front of windows, painted a colour at a time so that a whole city stays light. */
function windows(face: ReturnType<Model['front']>, M: Materials, u0: number, u1: number, z: number, floors: number, storey: number, style: Style, wall: string, seed: number, glow: number, lead: boolean) {
  const bay = style === 2 ? 1.5 : style === 1 ? 2.3 : 3
  const cols = Math.max(1, Math.floor((u1 - u0 - 0.8) / bay))
  const step = (u1 - u0 - 0.8) / cols
  const each = (paint: (u: number, v: number, wide: number, high: number, c: number, f: number) => void) => {
    for (let f = 0; f < floors; f += 1) for (let c = 0; c < cols; c += 1) paint(u0 + 0.4 + c * step + step * 0.09, z + f * storey + storey * (style === 2 ? 0.1 : 0.24), step * 0.82, storey * (style === 2 ? 0.8 : 0.56), c, f)
  }
  const on = (c: number, f: number) => chance(c, f, seed) < glow
  const glass = lead ? darker(wall, 0.42) : M.glass
  each((u, v, a, b) => face.rect(u, v, u + a, v + b, darker(wall, 0.45)))
  each((u, v, a, b, c, f) => { if (!on(c, f)) face.rect(u + a * 0.1, v + b * 0.07, u + a, v + b * 0.94, glass) })
  each((u, v, a, b, c, f) => { if (on(c, f)) face.rect(u + a * 0.1, v + b * 0.07, u + a, v + b * 0.94, lead ? M.white : M.lit) })
  each((u, v, a, b, c, f) => { if (!on(c, f)) face.poly([[u + a * 0.16, v + b * 0.07], [u + a * 0.42, v + b * 0.07], [u + a * 0.78, v + b * 0.94], [u + a * 0.52, v + b * 0.94]], lead ? lighter(wall, 0.3) : mix(M.glass, M.sky, 0.5)) })
  each((u, v, a, b) => face.rect(u - a * 0.04, v - b * 0.05, u + a * 1.04, v + b * 0.05, lighter(wall, 0.42)))
  if (style === 2) for (let c = 0; c <= cols; c += 1) face.rect(u0 + 0.36 + c * step, z, u0 + 0.36 + c * step + 0.16, z + floors * storey, lighter(wall, 0.3))
}

/** A building of homes, in one of four fronts. */
function building(m: Model, M: Materials, { x, y, w, d, floors, style, wall, lead, seed, z = 0, shop, storey = STOREY, plain, glow = 0.2 }: Block) {
  const foot = shop ? 4 : 0
  const tall = foot + floors * storey + 0.6
  const front = y + d
  m.solid(x, y, z, w, d, tall, wall)
  const f = m.front(front)
  const s = m.side(x + w)
  windows(s, M, y, front, z + foot + 0.2, floors, storey, style === 0 ? 1 : style, darker(wall, 0.24), seed + 9, glow, lead)
  if (style === 0 && !plain) {
    // Balconies on every floor, each one with a different neighbour above.
    const cols = Math.max(1, Math.round(w / 5))
    const bay = w / cols
    for (let i = 0; i < floors; i += 1) {
      const v = z + foot + i * storey
      f.rect(x, v + storey - 0.1, x + w, v + storey, darker(wall, 0.16))
      for (let c = 0; c < cols; c += 1) {
        const u = x + c * bay
        const lit = chance(c, i, seed) < glow
        m.pane(f, u + 0.45, v + 0.25, u + bay - 0.45, v + storey - 0.45, M, { lit, parts: 3, wall, deep: 0.3 })
        if ((c + i + seed) % 3) {
          const from = u + ((c + i) % 2 ? 0.3 : bay * 0.34)
          f.rect(from, v - 0.75, from + bay * 0.6, v + 0.02, M.shade, 0.16)
          m.solid(from, front, v, bay * 0.6, 1.25, 0.18, lighter(wall, 0.2))
          if (chance(i, c, seed, 6) > 0.55) planter(m, M, from + 0.15, front + 0.7, v + 0.18, bay * 0.3, M.stone, seed + i * 3 + c)
          m.quad([[from + bay * 0.6, front, v + 0.18], [from + bay * 0.6, front + 1.25, v + 0.18], [from + bay * 0.6, front + 1.25, v + 1.15], [from + bay * 0.6, front, v + 1.15]], M.sky, 0.45)
          rail(m, M, from, front + 1.25, v + 0.18, bay * 0.6)
        }
      }
    }
  } else windows(f, M, x, x + w, z + foot + 0.2, floors, storey, style, wall, seed, glow, lead)
  if (shop) {
    // Shops at the street: tall glass, a sign band and an awning.
    f.rect(x, z, x + w, z + foot, darker(wall, 0.18))
    const n = Math.max(1, Math.round(w / 4.6))
    for (let i = 0; i < n; i += 1) {
      const u = x + (w / n) * i
      m.pane(f, u + 0.35, z + 0.35, u + w / n - 0.35, z + 2.9, M, { lit: i % 2 === seed % 2, parts: 3, deep: 0.4, wall })
      f.rect(u + 0.35, z + 2.2, u + w / n - 0.35, z + 2.9, M.shade, 0.2)
      const out = [[u + 0.25, front, z + 3.2], [u + w / n - 0.25, front, z + 3.2], [u + w / n - 0.25, front + 1.5, z + 2.75], [u + 0.25, front + 1.5, z + 2.75]] as [number, number, number][]
      m.quad(out, (i + seed) % 2 ? M.lit : M.white)
      m.front(front + 1.5).rect(u + 0.25, z + 2.5, u + w / n - 0.25, z + 2.75, darker((i + seed) % 2 ? M.lit : M.white, 0.12))
    }
    f.rect(x, z + foot - 0.35, x + w, z + foot - 0.1, lighter(wall, 0.4))
  }
  m.roof(x, y, z + tall, w, d, wall, 0.4)
  const t = z + tall
  if (style === 1 || lead) {
    m.top(x + 0.9, y + 0.9, t + 0.02, w - 1.8, d - 1.8, M.grass)
    m.solid(x + w * 0.16, y + d * 0.2, t, w * 0.34, d * 0.3, 2.5, M.white)
    if (!plain) for (let i = 0; i < 5; i += 1) m.shrub(x + 1.4 + chance(i, seed) * (w - 2.8), y + d * (0.58 + chance(seed, i) * 0.26), t, 0.42 + chance(i, seed, 2) * 0.35, M.leaf)
  } else {
    m.shadow(x + w * 0.2, y + d * 0.22, w * 0.3, d * 0.32, 1.8, 0.16, t + 0.01)
    m.solid(x + w * 0.2, y + d * 0.22, t, w * 0.3, d * 0.32, 1.8, M.stone)
    if (!plain) for (let i = 0; i < 3; i += 1) m.solid(x + w * 0.6 + (i % 2) * 1.6, y + d * 0.24 + i * 1.5, t, 1.1, 1, 0.8, M.white)
  }
  return tall
}

/** A street with shops, homes, trees, cars and people. */
export function streetscape(art: Art) {
  return saved('streetscape', art, () => {
    const { w, h, n, at, seed } = art
    const M = materials(art)
    const sizes = Array.from({ length: n }, (_, i) => 9 + Math.floor(chance(i, seed, 1) * 3) * 2)
    const long = sizes.reduce((a, b) => a + b, 0) + (n - 1) * 0.3
    const [deep, path, road] = [11, 4.6, 8.4]
    const m = model(bestTurn(w, h, [long + 5, deep + path * 1.6 + road, 20], 26, 12, 42), 26)
    const end = deep + path + road + path * 0.55
    m.edge.x = long + 5
    m.solid(-2, -1, -0.8, long + 7, end + 1, 0.8, M.stone, M.path)
    for (let i = 0; i * 2 < long + 7; i += 1) m.top(-2 + i * 2, deep, 0.01, 0.07, path, darker(M.path, 0.1))
    m.top(-2, deep + path, 0.02, long + 7, road, M.road)
    m.top(-2, deep + path - 0.25, 0.03, long + 7, 0.25, lighter(M.path, 0.45))
    m.top(-2, deep + path + road, 0.03, long + 7, 0.25, lighter(M.path, 0.45))
    for (let i = 0; i * 4 < long + 5; i += 1) m.top(-1 + i * 4, deep + path + road / 2 - 0.1, 0.03, 2, 0.2, M.mark)
    const cross = sizes.slice(0, Math.ceil(n / 2)).reduce((a, b) => a + b, 0) - 1.2
    for (let i = 0; i < 7; i += 1) m.top(cross, deep + path + 0.6 + i * 1.1, 0.04, 2.6, 0.6, M.mark)
    const walls = wallsOf(M)
    let x = 0
    const all = sizes.map((wide, i): Block => {
      const floors = 2 + Math.floor(chance(i, seed, 2) * 4) + (i === at ? 1 : 0)
      const one: Block = { x, y: 0, w: wide, d: deep, floors, style: ((i * 2 + Math.floor(chance(i, seed, 3) * 3)) % 4 % 3) as Style, wall: i === at ? M.lit : walls[(i * 3 + seed) % 4], lead: i === at, seed: i + seed * 11, shop: true }
      x += wide + 0.3
      return one
    })
    for (const one of all) m.shadow(one.x, 0, one.w, deep, 4 + one.floors * STOREY)
    for (const one of all) building(m, M, one)
    m.tree(long + 3, 5, 0, 1.6, M.leaf, 2.4)
    // On the footpath: trees in their squares, lights, seats and people.
    for (let i = 0; i * 7.4 < long; i += 1) {
      const u = 3 + i * 7.4
      if (Math.abs(u - cross - 1.2) < 2.2) continue
      m.top(u - 0.7, deep + path - 1.9, 0.03, 1.4, 1.4, M.grass)
      m.tree(u, deep + path - 1.2, 0, 1.35 + chance(i, seed, 4) * 0.4, M.leaf, 2.5)
      m.lamp(u + 3.4, deep + path - 0.8, 0, M.frame, M.lit)
      m.solid(u + 1.6, deep + path - 1.5, 0.35, 1.5, 0.45, 0.12, M.timber)
    }
    const coats = [M.lit, M.deep, M.body, M.white]
    for (let i = 0; i < n * 2; i += 1) m.person(1.4 + chance(i, seed, 7) * (long - 2), deep + 2 + chance(i, seed, 8) * 0.8, 0, coats[i % 4], M.pale)
    m.person(cross + 1, deep + path + 3.2, 0, M.lit, M.pale)
    m.person(cross + 1.9, deep + path + 3.6, 0, M.white, M.pale, 1.25)
    for (let i = 0; i < Math.max(2, n - 1); i += 1) {
      const u = 1 + i * (long / Math.max(2, n - 1)) + chance(i, seed, 9) * 2
      if (u + 4.3 > cross - 1 && u < cross + 3.6) continue
      m.car(u, deep + path + 1, 0, coats[(i + 2) % 4], M.frame)
      if (i % 2) m.car(u + 3, deep + path + road - 2.8, 0, coats[(i + 1) % 4], M.frame)
    }
    return m.draw(w, h, { pad: 0.2 })
  })
}

/** Towers in layers, the far ones fading into the page. */
export function skyline(art: Art) {
  return saved('skyline', art, () => {
    const { w, h, n, at, on, seed } = art
    const M = materials(art)
    const lane = 15
    const long = n * 9.4 + 12
    const m = model(bestTurn(w, h, [long, 44, 52], 15, 14, 40), 15)
    const base = 2
    m.edge.x = long - 2
    m.solid(-6, -4, -base, long + 4, 52, base, M.stone, M.ground)
    m.top(-6, 40, 0.02, long + 4, 8, M.water)
    for (let i = 0; i < n * 2; i += 1) m.top(-4 + chance(i, seed, 1) * long * 0.9, 41 + chance(i, seed, 2) * 6, 0.04, 3 + chance(i, seed, 3) * 4, 0.35, lighter(M.water, 0.5))
    m.top(-6, 37.4, 0.03, long + 4, 2.6, M.path)
    const walls = wallsOf(M)
    const all = Array.from({ length: n }, (_, i): Block & { row: number } => {
      const row = i === at ? 1 : [0, 2, 1, 0, 1, 2][(i + seed) % 6]
      const lead = i === at
      const [wide, deep] = [9 + chance(i, seed, 4) * 3, 9 + chance(i, seed, 5) * 2]
      // The run rises to the lead and falls away on both sides.
      const near = 1 - Math.min(1, Math.abs(i - at) / Math.max(4, n * 0.6))
      const floors = lead ? 14 : Math.round(3 + near * 5 + chance(i, seed, 6) * 5 + (row === 0 ? 2 : 0) - (row === 2 ? 2 : 0))
      return { row, x: i * 9.4, y: row * lane - (row === 2 ? 4 : 0), w: wide, d: deep, floors: Math.max(2, floors), style: ([1, 2, 1, 2, 0][(i + seed) % 5]) as Style, wall: mix(lead ? M.lit : walls[(i * 3 + seed) % 4], on, [0.42, 0.12, 0][row]), lead, seed: i + seed * 17, storey: 3.2, plain: true, glow: 0.16 }
    }).sort((a, b) => a.row - b.row || a.x - b.x)
    for (const one of all) m.shadow(one.x, one.y, one.w, one.d, one.floors * 1.4, 0.13)
    let row = 0
    for (const one of all) {
      if (one.row !== row) { for (let i = 0; i < n; i += 1) if (chance(i, row, seed) > 0.4) m.tree(i * 9.4 + 6 + chance(i, row) * 4, row * lane + 13, 0, 1.8, mix(M.leaf, on, 0.2 - row * 0.1), 1.8); row = one.row }
      const faded = { ...M, glass: mix(M.glass, on, [0.42, 0.12, 0][row]), sky: mix(M.sky, on, [0.3, 0.1, 0][row]), lit: mix(M.lit, on, [0.35, 0.1, 0][row]) }
      // A wide base, the tower, then a smaller crown.
      if (one.floors > 7) {
        building(m, faded, { ...one, x: one.x - 0.8, y: one.y - 0.4, w: one.w + 1.6, d: one.d + 1.4, floors: 2, style: 1, seed: one.seed + 3 })
        const low = 2 * 3.2 + 0.6
        const mid = Math.round(one.floors * 0.68)
        building(m, faded, { ...one, z: low, floors: mid })
        building(m, faded, { ...one, z: low + mid * 3.2 + 0.6, x: one.x + 1.4, y: one.y + 1.2, w: one.w - 2.8, d: one.d - 2.6, floors: Math.max(1, one.floors - mid - 2) })
      } else building(m, faded, one)
    }
    for (let i = 0; i * 5 < long - 4; i += 1) m.tree(-3 + i * 5 + chance(i, seed, 8) * 2, 38.6, 0, 1.3 + chance(i, seed, 9) * 0.6, M.leaf, 1.5)
    return m.draw(w, h, { pad: 0.3 })
  })
}

/** The corner of a tower, with balconies that move along from floor to floor. */
export function balconies(art: Art) {
  return saved('balconies', art, () => {
    const { w, h, n, at, seed } = art
    const M = materials(art)
    const storey = 3.2
    const tall = n * storey + 1
    const m = model(34, 20)
    // The building takes the shape of its box, so it fills a banner as well as a poster.
    const shape = (w / h) * (tall * 0.94 + 6)
    const wide = Math.max(9, Math.min(54, shape * 0.66))
    const deep = Math.max(8, Math.min(18, wide * 0.6))
    const wall = M.white
    m.solid(-2.6, -1, -0.9, wide + 7, deep + 6, 0.8, M.stone, M.ground)
    m.edge.x = wide + 4.4
    m.shadow(0, 0, wide, deep, tall, 0.16, -0.09)
    for (let i = 0; i < 3; i += 1) m.shrub(wide + 3.4, 1 + i * (deep / 3), -0.1, 0.7, M.leaf)
    m.solid(0, 0, -0.1, wide, deep, tall + 0.1, wall)
    const cols = Math.max(2, Math.round(wide / 5.2))
    const bay = wide / cols
    const sides = Math.max(1, Math.round(deep / 5.5))
    const span = deep / sides
    for (let i = 0; i < n; i += 1) {
      const z = i * storey
      const lead = i === at
      const slab = lead ? M.lit : i % 2 ? M.pale : M.body
      const f = m.front(deep)
      const s = m.side(wide)
      for (let c = 0; c < cols; c += 1) m.pane(f, c * bay + 0.35, z + 0.25, (c + 1) * bay - 0.35, z + storey - 0.45, M, { lit: chance(c, i, seed) > 0.78, parts: 4, deep: 0.35, wall })
      for (let c = 0; c < sides; c += 1) m.pane(s, c * span + 0.5, z + 0.25, (c + 1) * span - 0.5, z + storey - 0.45, M, { lit: chance(c, i, seed, 2) > 0.8, parts: 3, deep: 0.35, wall: darker(wall, 0.24) })
      // The floor above shades the glass below it.
      const from = ((i * 0.37 + seed * 0.21) % 1) * bay * 0.9
      const [x0, x1] = [i % 2 ? from : 0, i % 2 ? wide + 1.7 : wide - from]
      f.rect(x0, z - 0.95, Math.min(wide, x1), z, M.shade, 0.2)
      if (x1 > wide) s.rect(deep * 0.35, z - 0.95, deep, z, M.shade, 0.2)
      if (x1 > wide) m.solid(wide, deep * 0.35, z - 0.12, 1.7, deep * 0.65, 0.34, slab)
      m.solid(x0, deep, z - 0.12, x1 - x0, 1.9, 0.34, slab)
      // Plants, a table and a neighbour, then the glass in front of them.
      const top = z + 0.22
      for (let c = 0; c < cols; c += 1) {
        const u = x0 + 0.5 + ((x1 - x0 - 1) * c) / cols
        const what = Math.floor(chance(c, i, seed, 4) * 5)
        if (what < 2) planter(m, M, u, deep + 1.15, top, Math.min(2.4, bay * 0.5), M.stone, i * 7 + c)
        else if (what === 2) { m.solid(u + 0.5, deep + 0.7, top, 0.8, 0.6, 0.7, M.timber); m.solid(u, deep + 0.75, top, 0.4, 0.45, 0.45, M.white) }
        else if (what === 3) m.person(u + 0.8, deep + 1, top, c % 2 ? M.lit : M.deep, M.pale)
      }
      if (x1 > wide) {
        const e = m.side(wide + 1.7)
        e.rect(deep * 0.35, top, deep + 1.9, top + 1, M.sky, 0.5)
        e.rect(deep * 0.35, top + 0.94, deep + 1.9, top + 1.05, M.frame)
      } else m.side(x1).rect(deep, top, deep + 1.9, top + 1, M.sky, 0.5)
      rail(m, M, x0, deep + 1.9, top, x1 - x0)
      for (let u = x0 + bay / 2; u < x1; u += bay / 2) m.front(deep + 1.9).rect(u, top, u + 0.05, top + 1, M.frame, 0.55)
    }
    for (let u = -1.6; u < wide + 4; u += 1.5) m.shrub(u, deep + 4, -0.1, 0.55 + chance(Math.round(u * 3), seed) * 0.25, M.leaf)
    m.roof(0, 0, tall, wide, deep, wall, 0.4)
    m.top(1, 1, tall + 0.02, wide - 2, deep - 2, M.grass)
    for (let i = 0; i < cols * 2; i += 1) m.shrub(1.6 + chance(i, seed) * (wide - 3.2), 1.6 + chance(seed, i) * (deep - 3.2), tall, 0.5 + chance(i, 2) * 0.5, M.leaf)
    return m.draw(w, h, { pad: 0.2 })
  })
}

/** A detached home on its lot: two wings, a drive, a deck and often a pool. */
function lot(m: Model, M: Materials, x: number, y: number, w: number, d: number, road: 'front' | 'back', wall: string, lead: boolean, seed: number) {
  const lawn = lead ? mix(M.lit, M.grass, M.night ? 0.55 : 0.4) : chance(seed, 1) > 0.5 ? M.grass : mix(M.grass, M.ground, 0.35)
  m.top(x, y, 0.02, w, d, lead ? M.lit : M.mark)
  m.top(x + 0.25, y + 0.25, 0.03, w - 0.5, d - 0.5, lawn)
  const down = road === 'front'
  // Set out from the road, then turned to face it.
  const place = (from: number, long: number) => (down ? y + d - from - long : y + from)
  const flip = chance(seed, 2) > 0.5
  const across = (from: number, wide: number) => (flip ? x + w - from - wide : x + from)
  m.top(across(1.2, 3.6), place(0, 6.2), 0.04, 3.6, 6.2, M.path)
  m.top(across(w * 0.62, 1.1), place(0, 6.6), 0.04, 1.1, 6.6, lighter(M.path, 0.3))
  const back = () => {
    if (chance(seed, 3) > 0.35 || lead) {
      m.top(across(w * 0.5, w * 0.4), place(d - 6.2, 4.6), 0.05, w * 0.4, 4.6, lighter(M.path, 0.4))
      m.top(across(w * 0.5 + 0.5, w * 0.4 - 1), place(d - 5.7, 3.6), 0.06, w * 0.4 - 1, 3.6, M.water)
      m.top(across(w * 0.5 + 0.5, w * 0.4 - 1), place(d - 5.7, 3.6) + 0.02, 0.07, w * 0.4 - 1, 0.5, darker(M.water, 0.2))
    }
    m.tree(across(2, 0), place(d - 2.6, 0), 0, 1.3 + chance(seed, 4) * 0.7, M.leaf, 1.6)
    if (chance(seed, 6) > 0.4) m.shrub(across(4.6, 0), place(d - 1.6, 0), 0, 0.7, M.leaf)
  }
  const near = () => {
    m.tree(across(w - 2, 0), place(2.6, 0), 0, 1 + chance(seed, 5) * 0.6, M.leaf, 1.7)
    if (chance(seed, 7) > 0.45) m.car(across(2.1, 1.8), place(1, 4.3), 0.04, [M.lit, M.white, M.deep][seed % 3], M.frame, true)
    for (let i = 0; i < 3; i += 1) m.shrub(across(w * 0.78 + i * 0.9, 0), place(6.4, 0), 0, 0.42, M.leaf)
  }
  if (down) back()
  else near()
  const long = Math.min(12, d - 14)
  const [ax, ay, aw, ad] = [across(1, w * 0.46), place(6.4, long * 0.72), w * 0.46, long * 0.72]
  const [bx, by, bw, bd] = [across(1 + w * 0.46, w * 0.42), place(7.6, long), w * 0.42, long]
  const two = lead || chance(seed, 8) > 0.45
  m.shadow(ax, ay, aw, ad, 3)
  m.shadow(bx, by, bw, bd, two ? 6 : 3)
  const wing = (wx: number, wy: number, ww: number, wd: number, floors: number, tone: string, garage: boolean) => {
    const tall = floors * 2.9 + 0.35
    m.solid(wx, wy, 0, ww, wd, tall, tone)
    const [f, s] = [m.front(wy + wd), m.side(wx + ww)]
    for (let i = 0; i < floors; i += 1) {
      const v = i * 2.9
      if (garage && down && i === 0) { const g = f.cut(wx + 0.5, 0, wx + ww - 0.6, 2.35, 0.3, mix(tone, M.stone, 0.5)); for (let k = 1; k < 4; k += 1) g.rect(wx, k * 0.6, wx + ww, k * 0.6 + 0.06, darker(tone, 0.4), 0.6) } else m.pane(f, wx + 0.5, v + (down ? 0.6 : 0.1), wx + ww - 0.6, v + 2.4, M, { lit: chance(seed, i, garage ? 1 : 2) > 0.55, parts: 3, wall: tone })
      m.pane(s, wy + wd * 0.18, v + 0.8, wy + wd * 0.42, v + 2.3, M, { parts: 1, wall: darker(tone, 0.24) })
      m.pane(s, wy + wd * 0.6, v + 0.8, wy + wd * 0.85, v + 2.3, M, { parts: 2, wall: darker(tone, 0.24), lit: chance(seed, i, 5) > 0.7 })
      if (i) f.rect(wx, v, wx + ww, v + 0.12, lighter(tone, 0.4))
    }
    m.roof(wx, wy, tall, ww, wd, tone, 0.3)
    if (!garage) for (let i = 0; i < 2; i += 1) for (let j = 0; j < 3; j += 1) m.solid(wx + ww * 0.2 + i * 1.5, wy + wd * 0.25 + j * 1.2, tall, 1.35, 1.05, 0.1, M.deep, mix(M.glass, M.sky, 0.25))
  }
  const wings: [number, number, number, number, number, string, boolean][] = [[ax, ay, aw, ad, 1, lead ? M.white : M.stone, true], [bx, by, bw, bd, two ? 2 : 1, wall, false]]
  for (const one of wings.sort((a, b) => a[0] - b[0])) wing(...one)
  if (down) near()
  else back()
}

/** Lots along both sides of a road, each with its home. */
export function street(art: Art) {
  return saved('street', art, () => {
    const { w, h, n, at, seed } = art
    const M = materials(art)
    const [upper, lower] = [Math.ceil(n / 2), Math.floor(n / 2)]
    const [lw, ld, path, road] = [14.5, 27, 2.6, 8]
    const long = upper * lw
    const deep = ld * (lower ? 2 : 1) + path * 2 + road
    const m = model(bestTurn(w, h, [long, deep, 7], 36, 16, 45), 36)
    m.edge.x = long
    m.solid(0, 0, -1.2, long, deep, 1.2, M.stone, M.ground)
    const mid = ld + path
    m.top(0, ld, 0.02, long, path, M.path)
    m.top(0, mid, 0.02, long, road, M.road)
    m.top(0, mid + road, 0.02, long, path, M.path)
    for (const y of [mid - 0.25, mid + road]) m.top(0, y, 0.03, long, 0.25, lighter(M.path, 0.5))
    for (let u = 1; u < long - 1; u += 4) m.top(u, mid + road / 2 - 0.1, 0.03, 2, 0.22, M.mark)
    const walls = wallsOf(M)
    for (let i = 0; i < upper; i += 1) lot(m, M, i * lw, 0, lw, ld, 'front', i === at ? M.lit : walls[(i + seed) % 4], i === at, i + seed * 7)
    m.car(long * 0.22, mid + 1, 0, M.lit, M.frame)
    m.car(long * 0.6, mid + road - 2.8, 0, M.white, M.frame)
    for (let i = 0; i < upper; i += 1) { m.tree(i * lw + 8, ld + 1.3, 0, 1.2, M.leaf, 2); m.lamp(i * lw + 13.4, ld + 1.6, 0, M.frame, M.lit) }
    m.person(long * 0.44, ld + 1.4, 0, M.deep, M.pale)
    m.person(long * 0.44 + 0.9, ld + 1.5, 0, M.lit, M.pale, 1.25)
    const inset = (upper - lower) * lw * 0.5
    for (let i = 0; i < lower; i += 1) lot(m, M, inset + i * lw, mid + road + path, lw, ld, 'back', i + upper === at ? M.lit : walls[(i * 3 + 1 + seed) % 4], i + upper === at, i + 40 + seed * 7)
    if (inset > 0) for (const x of [0, long - inset]) { m.top(x, mid + road + path, 0.02, inset, ld, M.grass); for (let i = 0; i < 6; i += 1) m.tree(x + 1.6 + chance(i, seed, x) * (inset - 3.2), mid + road + path + 3 + i * 4, 0, 1.4 + chance(i, 5) * 0.6, M.leaf, 1.8) }
    return m.draw(w, h, { pad: 0.3, foot: 0.5 })
  })
}

/** What fills one room of the section, set out from its left wall. */
function room(m: Model, M: Materials, x: number, z: number, w: number, front: number, high: number, what: number, lead: boolean, seed: number) {
  const deep = 5
  const wall = lead ? mix(M.lit, '#FFFFFF', M.night ? 0.35 : 0.72) : [M.white, M.pale, mix(M.pale, M.white, 0.5)][seed % 3]
  const face = m.front(front).cut(x, z, x + w, z + high, deep, wall, darker(wall, 0.18), M.timber)
  const lit = lead ? M.lit : M.glass
  const back = front - deep
  // The far wall: a window or a doorway, and a picture.
  face.rect(x + w * 0.46, z + 0.8, x + w * 0.8, z + 2.2, lighter(wall, 0.5))
  face.rect(x + w * 0.46 + 0.08, z + 0.88, x + w * 0.8 - 0.08, z + 2.12, mix(M.sky, lit, 0.25))
  face.rect(x + w * 0.63 - 0.03, z + 0.88, x + w * 0.63 + 0.03, z + 2.12, lighter(wall, 0.5))
  face.rect(x, z + high - 0.16, x + w, z + high + 1, darker(wall, 0.12))
  const soft = lead ? M.lit : M.body
  const y = back + 1.6
  if (what === 0) {
    // Living: a rug, a sofa, a low table and a tall lamp.
    m.top(x + 0.7, y + 0.6, z + 0.02, w * 0.6, 2.4, lighter(soft, 0.45))
    m.solid(x + 0.7, y - 0.4, z, 2.3, 0.9, 0.42, soft)
    m.solid(x + 0.7, y - 0.5, z + 0.42, 2.3, 0.26, 0.42, darker(soft, 0.1))
    m.solid(x + 1.1, y + 1.1, z, 1.2, 0.6, 0.32, M.timber)
    m.solid(x + 3.3, y, z, 0.06, 0.06, 1.6, M.frame)
    m.solid(x + 3.12, y - 0.15, z + 1.5, 0.42, 0.36, 0.34, M.lit)
    if (chance(seed, 2) > 0.4) m.person(x + 2.7, y + 1.5, z, M.deep, M.pale)
  } else if (what === 1) {
    // Kitchen: cupboards on the wall, a bench with stools, pendants.
    for (let i = 0; i < 4; i += 1) face.rect(x + 0.25 + i * 0.5, z + 1.7, x + 0.71 + i * 0.5, z + 2.45, darker(wall, 0.22))
    m.solid(x + 0.5, y + 0.9, z, 2.5, 0.75, 0.92, M.white, lighter(M.stone, 0.4))
    for (let i = 0; i < 3; i += 1) { m.solid(x + 0.7 + i * 0.8, y + 2, z, 0.36, 0.36, 0.62, M.timber); m.solid(x + 0.86 + i * 0.8, y + 1.2, z + 1.9, 0.03, 0.03, high - 2, M.frame); m.solid(x + 0.74 + i * 0.8, y + 1.1, z + 1.72, 0.27, 0.27, 0.2, M.lit) }
    if (chance(seed, 3) > 0.35) m.person(x + 3.5, y + 1.1, z, soft, M.pale)
  } else if (what === 2) {
    // Bedroom.
    m.solid(x + 0.6, y - 0.6, z, 1.9, 0.18, 1.1, M.timber)
    m.solid(x + 0.6, y - 0.42, z, 1.9, 2.3, 0.42, M.white)
    m.solid(x + 0.58, y + 0.4, z + 0.42, 1.94, 1.5, 0.1, soft)
    for (const u of [0.72, 1.64]) m.solid(x + u, y - 0.3, z + 0.42, 0.7, 0.42, 0.14, lighter(M.white, 0.5))
    m.solid(x + 2.75, y - 0.4, z, 0.5, 0.45, 0.5, M.timber)
    m.solid(x + 2.87, y - 0.28, z + 0.5, 0.24, 0.24, 0.32, M.lit)
  } else {
    // Study: a desk, a chair, shelves.
    for (let i = 0; i < 3; i += 1) { face.rect(x + 0.4, z + 1.2 + i * 0.45, x + w * 0.4, z + 1.26 + i * 0.45, M.timber); for (let k = 0; k < 5; k += 1) if (chance(k, i, seed) > 0.3) face.rect(x + 0.45 + k * 0.24, z + 1.26 + i * 0.45, x + 0.6 + k * 0.24, z + 1.5 + i * 0.45 + chance(i, k) * 0.1, [M.lit, M.body, M.deep][k % 3]) }
    m.solid(x + 0.5, y + 0.5, z + 0.7, 1.7, 0.7, 0.08, M.timber)
    for (const u of [0.55, 2.08]) m.solid(x + u, y + 0.6, z, 0.07, 0.5, 0.7, M.frame)
    m.solid(x + 1.1, y + 0.7, z + 0.78, 0.6, 0.06, 0.42, M.frame)
    m.solid(x + 1.1, y + 1.6, z, 0.5, 0.5, 0.48, soft)
    m.solid(x + 1.1, y + 2, z + 0.48, 0.5, 0.1, 0.5, soft)
  }
}

/** A building cut open: rooms with people in them, stairs, a lift, cars below and a garden on the roof. */
export function section(art: Art) {
  return saved('section', art, () => {
    const { w, h, n, at, seed } = art
    const M = materials(art)
    const [storey, bay, deep, core] = [3.2, 5.4, 9, 3.4]
    const tall = n * storey
    // As many rooms across as the box has space for.
    const bays = Math.max(2, Math.min(8, Math.round(((w / h) * (tall + 11) * 0.86 - core - 7) / bay)))
    const long = bays * bay + core
    const m = model(17, 15)
    const slab = M.night ? mix(M.white, M.body, 0.3) : M.frame
    const front = deep
    const cut = m.front(front)
    const coreAt = Math.floor(bays / 2) * bay
    // The ground, cut through in layers, with the car park inside it.
    const [l, r, low] = [-4, long + 4.6, -4.6]
    m.solid(l, 0, low, r - l, deep, -low, M.stone, M.grass)
    for (let i = 0; i < 4; i += 1) cut.poly([[l, low + i * 1.05], [r, low + i * 1.05 + 0.25], [r, low + i * 1.05 + 0.85], [l, low + i * 1.05 + 0.6]], darker(M.stone, 0.06 + (3 - i) * 0.05))
    for (let i = 0; i < 46; i += 1) { const u = l + 0.4 + chance(i, 1) * (r - l - 1); const v = low + 0.3 + chance(i, 2) * 3.4; cut.rect(u, v, u + 0.18 + chance(i, 3) * 0.3, v + 0.12, darker(M.stone, 0.32), 0.6) }
    m.tree(l + 1.6, 3, 0, 1.6, M.leaf, 1.9)
    m.solid(0, 0, 0, long, deep, tall + 0.5, M.white)
    const s = m.side(long)
    windows(s, M, 0, deep, 0.2, n, storey, 1, darker(M.white, 0.24), seed + 3, 0.25, false)
    m.roof(0, 0, tall + 0.5, long, deep, M.white, 0.3)
    cut.rect(-0.35, low + 0.7, long + 0.35, tall + 0.5, slab)
    const park = cut.cut(0, low + 1, long, -0.35, 6, mix(M.stone, M.white, 0.4), darker(M.stone, 0.35), M.path)
    for (let i = 0; i < bays + 1; i += 1) park.rect(i * bay - 0.2, low + 1, i * bay + 0.25, 0, darker(M.stone, 0.2))
    for (let i = 0; i < bays; i += 1) { const u = i * bay + (i * bay >= coreAt ? core : 0); if (chance(i, seed, 5) > 0.2) m.car(u + 0.5, front - 3, low + 1, [M.lit, M.white, M.body][i % 3], M.frame) }
    for (let i = 0; i < n; i += 1) {
      const z = i * storey + 0.12
      for (let b = 0; b < bays; b += 1) room(m, M, b * bay + (b * bay >= coreAt ? core : 0) + 0.12, z, bay - 0.24, front, storey - 0.36, Math.floor(chance(b, i, seed, 6) * 4), i === at, i * 7 + b)
      // The lift and stairs run the full height.
      const well = cut.cut(coreAt + 0.12, z, coreAt + core - 0.12, z + storey - 0.36, 3, mix(M.stone, M.white, 0.35), darker(M.stone, 0.3), M.path)
      // Two flights that meet at a landing halfway up.
      const [u0, u1, half] = [coreAt - 0.7, coreAt + core - 2.1, storey / 2]
      const run = (u1 - u0) / 7
      const flight = (from: number, up: number, dir: number, tone: string) => { for (let k = 0; k < 7; k += 1) { const u = from + dir * k * run; well.rect(Math.min(u, u + dir * run), up + (k * half) / 7 - 0.12, Math.max(u, u + dir * run), up + ((k + 1) * half) / 7, tone) } }
      flight(u1, z + half, -1, mix(M.deep, M.stone, 0.55))
      flight(u0, z, 1, M.deep)
      well.rect(u1 - 0.1, z + half - 0.14, coreAt + core, z + half, M.deep)
      well.poly([[u0, z + 1], [u0, z + 1.08], [u1, z + half + 1.08], [u1, z + half + 1]], M.frame)
      cut.rect(coreAt + core - 1.3, z, coreAt + core - 0.22, z + 2.3, i === at ? M.lit : M.deep)
      cut.rect(coreAt + core - 0.79, z, coreAt + core - 0.73, z + 2.3, M.white)
    }
    // Up top: a garden, a pergola and the lift head.
    const top = tall + 0.52
    m.top(0.8, 1, top, long - 1.6, deep - 2, M.grass)
    m.solid(coreAt + 0.4, 2, top, core - 0.6, 3.4, 2.4, M.stone)
    m.tree(long * 0.14, 3, top, 1.15, M.leaf, 0.9)
    m.tree(long * 0.9, 2.6, top, 1.05, M.leaf, 0.9)
    for (let i = 0; i < 6; i += 1) m.solid(coreAt + core + 0.5 + i * 0.7, 2.2, top + 2.2, 0.14, 3.6, 0.16, M.timber)
    for (const u of [0.5, 4]) m.solid(coreAt + core + u, 5.6, top, 0.16, 0.16, 2.2, M.timber)
    planter(m, M, 0.4, deep - 0.8, top, Math.max(2, coreAt * 0.6), M.stone, seed)
    m.person(coreAt + core + 2, 6.4, top, M.lit, M.pale)
    rail(m, M, 0, front, top - 0.02, long, 1)
    m.tree(r - 1.8, deep - 2, 0, 1.4, M.leaf, 2)
    m.person(l + 2.4, deep - 1.2, 0, M.deep, M.pale)
    return m.draw(w, h, { pad: 0.2 })
  })
}

/** A finished front, drawn flat with its levels, grid lines, shadows and materials. */
export function elevation(art: Art) {
  return saved('elevation', art, () => {
    const { w, h, n, at, seed } = art
    const M = materials(art)
    const [storey, bay] = [3.3, 4.6]
    const tall = n * storey + 1
    const bays = Math.max(2, Math.min(14, Math.round(((w / h) * (tall + 7.4) - 12) / bay)))
    const long = bays * bay
    const m = model(0, 0)
    const f = m.front(0)
    const ink = M.night ? mix(M.white, M.body, 0.2) : M.deep
    const [l, r] = [-5.4, long + 5.6]
    // Set-out first, so the building stands in front of it.
    for (let i = 0; i <= bays; i += 1) {
      for (let v = -0.8; v < tall + 2.2; v += 0.9) f.rect(i * bay - 0.025, v, i * bay + 0.025, v + 0.55, ink, 0.4)
      m.ball(i * bay, 0, tall + 3, 0.72, ink)
      m.ball(i * bay, 0, tall + 3, 0.62, M.night ? M.ground : '#FFFFFF')
      f.rect(i * bay - 0.09, tall + 2.72, i * bay + 0.09, tall + 3.28, i === Math.round(bays / 2) ? M.lit : ink)
    }
    for (let i = 0; i <= n; i += 1) {
      const v = i * storey
      f.rect(l + 1.4, v - 0.03, r - 0.4, v + 0.03, i === at || i === at + 1 ? M.lit : ink, 0.55)
      f.poly([[r - 1, v], [r - 0.4, v + 0.55], [r - 1.6, v + 0.55]], i === at ? M.lit : ink)
      f.rect(r - 3.2, v + 0.62, r - 0.5, v + 0.7, ink, 0.6)
      f.rect(r - 3.2, v + 0.86, r - 1.6 - (i % 3) * 0.3, v + 1.08, ink, 0.45)
    }
    // Behind: trees and the next buildings along, faint.
    f.rect(l + 0.6, 0, -0.8, tall * 0.42, M.stone, 0.45)
    f.rect(long + 0.9, 0, r - 3.6, tall * 0.55, M.stone, 0.45)
    // The front, in three parts: a base in brick, homes above, a set-back top.
    const topFloor = n > 3 ? n - 1 : n
    const wall = M.white
    f.rect(0.9, topFloor * storey, long - 0.9, tall - 0.3, darker(M.stone, 0.05))
    f.rect(0, 0, long, topFloor * storey, wall)
    f.rect(0, 0, long, storey, mix(M.body, M.stone, 0.4))
    for (let v = 0.16; v < storey; v += 0.2) f.rect(0, v, long, v + 0.025, darker(M.body, 0.35), 0.4)
    for (let i = 0; i < n; i += 1) for (let b = 0; b < bays; b += 1) {
      const [u, v] = [b * bay, i * storey]
      const lead = i === at
      const lit = chance(b, i, seed) > 0.74
      const glass = lit && !lead ? mix(M.lit, M.glass, 0.15) : M.glass
      if (i === 0) {
        f.rect(u + 0.5, 0.15, u + bay - 0.5, 2.75, M.frame)
        for (let k = 0; k < 3; k += 1) f.rect(u + 0.58 + k * ((bay - 1.16) / 3), 0.25, u + 0.5 + (k + 1) * ((bay - 1.16) / 3), 2.65, k === 1 && b % 3 === 1 ? M.timber : glass)
        f.poly([[u + 0.7, 0.25], [u + 1.3, 0.25], [u + 2.4, 2.65], [u + 1.8, 2.65]], M.sky, 0.5)
        f.rect(u + 0.5, 2.15, u + bay - 0.5, 2.75, M.shade, 0.26)
        f.rect(u + 0.2, 2.75, u + bay - 0.2, 2.98, lead ? M.lit : M.white)
        continue
      }
      if (i >= topFloor) {
        f.rect(u + (b ? 0.12 : 1.2), v + 0.1, u + bay - (b === bays - 1 ? 1.2 : 0.12), v + 2.6, glass)
        f.poly([[u + 1.4, v + 0.1], [u + 2, v + 0.1], [u + 3, v + 2.6], [u + 2.4, v + 2.6]], M.sky, 0.45)
        f.rect(u + (b ? 0 : 0.9), v + 2, u + bay - (b === bays - 1 ? 0.9 : 0), v + 2.6, M.shade, 0.24)
        continue
      }
      const kind = (b * 2 + Math.floor(chance(b, seed) * 3) + (i % 2)) % 3
      f.rect(u + 0.45, v + 0.2, u + bay - 0.45, v + 2.75, M.frame)
      for (let k = 0; k < 3; k += 1) f.rect(u + 0.53 + k * ((bay - 1.06) / 3), v + 0.28, u + 0.45 + (k + 1) * ((bay - 1.06) / 3), v + 2.67, glass)
      f.poly([[u + 0.8, v + 0.28], [u + 1.5, v + 0.28], [u + 2.6, v + 2.67], [u + 1.9, v + 2.67]], M.sky, 0.5)
      f.rect(u + 0.45, v + 2.05, u + bay - 0.45, v + 2.75, M.shade, 0.24)
      f.rect(u + 0.45, v + 0.2, u + 0.75, v + 2.75, M.shade, 0.18)
      if (kind === 0) {
        const from = u + (i % 2 ? 0.45 : bay / 2)
        for (let k = 0; k < 11; k += 1) f.rect(from + k * 0.17, v + 0.2, from + k * 0.17 + 0.1, v + 2.75, M.timber)
        f.rect(from + 1.9, v + 0.2, from + 2.1, v + 2.75, M.shade, 0.2)
      }
      if (kind !== 0 || lead) {
        // A balcony, with the shadow it drops down the wall.
        const slab = lead ? M.lit : M.stone
        f.poly([[u + 0.35, v - 0.2], [u + bay - 0.15, v - 0.2], [u + bay + 0.25, v - 1.05], [u + 0.75, v - 1.05]], M.shade, 0.17)
        for (let k = 0; k < 4; k += 1) if (chance(k, b, i, seed) > 0.45) m.shrub(u + 0.8 + k * 0.85, 0, v + 0.1, 0.34, M.leaf)
        f.rect(u + 0.2, v, u + bay - 0.2, v + 1.05, M.sky, 0.5)
        for (let k = 1; k < 4; k += 1) f.rect(u + 0.2 + (k * (bay - 0.4)) / 4, v, u + 0.24 + (k * (bay - 0.4)) / 4, v + 1.05, M.frame, 0.6)
        f.rect(u + 0.2, v + 1, u + bay - 0.2, v + 1.09, M.frame)
        f.rect(u + 0.2, v - 0.22, u + bay - 0.2, v + 0.06, slab)
      }
      f.rect(u, v + storey - 0.05, u + bay, v + storey, darker(wall, 0.2), 0.6)
    }
    f.rect(-0.2, topFloor * storey - 0.1, long + 0.2, topFloor * storey + 0.25, lighter(M.stone, 0.4))
    f.rect(-0.2, topFloor * storey - 0.3, long + 0.2, topFloor * storey - 0.1, M.shade, 0.2)
    for (let u = 0.5; u < long; u += 0.8) if (chance(Math.round(u * 10), seed) > 0.3 && n > 3) m.shrub(u, 0, topFloor * storey + 0.25, 0.34, M.leaf)
    f.rect(0.5, tall - 0.4, long - 0.5, tall - 0.05, M.stone)
    f.rect(long * 0.36, tall - 0.05, long * 0.52, tall + 1.2, darker(M.stone, 0.12))
    // In front: the ground line, trees, people and a car for scale.
    f.rect(l, -0.8, r, 0, darker(M.stone, 0.12))
    f.rect(l, -0.12, r, 0, ink)
    m.tree(-2.6, 0, 0, 1.9, M.leaf, 2.2)
    m.tree(long + 2.2, 0, 0, 1.6, M.leaf, 2)
    m.person(bay * 0.9, 0, 0, M.lit, M.pale)
    m.person(bay * 0.9 + 0.8, 0, 0, M.deep, M.pale, 1.3)
    m.person(long - bay * 0.7, 0, 0, M.deep, M.pale)
    return m.draw(w, h, { pad: 0.2 })
  })
}

/** Front door, open, with the light on. */
export function door(art: Art) {
  return saved('door', art, () => {
    const { w, h } = art
    const M = materials(art)
    const m = model(bestTurn(w, h, [7.4, 5.4, 4.6], 17, 20, 38), 17)
    const wide = w / h > 1.25
    const [l, r, tall, front] = [wide ? -3 : -1.35, wide ? 5.4 : 3.1, 3.7, 2.4]
    const warm = M.night ? M.lit : lighter(M.lit, 0.72)
    const wall = M.night ? M.body : M.pale
    // Ground, porch and the wall itself.
    m.solid(l - 0.6, 0, -0.62, r - l + 1.6, front + 3.6, 0.3, M.stone, M.grass)
    m.edge.x = r + 1
    m.shadow(l, 0, r - l, front, 1.6, 0.16, -0.31)
    m.solid(l, 0, -0.32, r - l, front, tall + 0.32, wall)
    const f = m.front(front)
    const s = m.side(r)
    for (let v = 0; v < tall; v += 0.42) s.rect(0, v, front, v + 0.03, darker(wall, 0.42), 0.6)
    // Upright boards, each one catching the light a little differently.
    for (let i = 0, u = l; u < r - 0.01; i += 1, u += 0.24) { f.rect(u, 0, Math.min(r, u + 0.24), tall, mix(wall, M.white, 0.08 + chance(i, 3) * 0.3)); f.rect(u, 0, u + 0.028, tall, darker(wall, 0.34)) }
    f.rect(l, -0.32, r, 0, darker(M.stone, 0.12))
    // The opening, two metres wide with a sidelight, and the hall behind it.
    const [x0, x1, top] = [0, 2.1, 2.95]
    f.rect(x0 - 0.13, 0, x1 + 0.13, top + 0.13, M.frame)
    const hall = f.cut(x0, 0, x1, top, 3.1, warm, lighter(warm, M.night ? 0.25 : 0.4), M.timber)
    hall.rect(x0 - 2, top - 0.42, x1 + 2, top + 2, darker(warm, 0.12))
    for (let i = 0; i < 6; i += 1) f.poly([[x0 + 0.36 * i, 0], [x0 + 0.36 * i + 0.02, 0], [Math.min(x1, x0 + 0.36 * i + 0.9), 0.62], [Math.min(x1, x0 + 0.36 * i + 0.88), 0.62]], M.frame, 0.35)
    // In the hall: a picture, a side table with flowers, a coat hook and a pendant.
    hall.rect(-0.75, 1.15, 0.05, 2.02, M.frame)
    hall.rect(-0.69, 1.21, -0.01, 1.96, M.white)
    hall.poly([[-0.6, 1.3], [-0.1, 1.42], [-0.1, 1.86], [-0.6, 1.62]], M.lit)
    m.solid(0.22, front - 2.6, 0.72, 1, 0.34, 0.06, M.timber)
    for (const u of [0.26, 1.14]) m.solid(u, front - 2.55, 0, 0.05, 0.05, 0.72, M.frame)
    m.solid(0.5, front - 2.5, 0.78, 0.16, 0.16, 0.24, M.white)
    m.shrub(0.58, front - 2.42, 0.98, 0.17, M.leaf)
    m.solid(0.88, front - 2.48, 0.78, 0.2, 0.14, 0.05, M.lit)
    m.solid(1.02, front - 1.4, 2.42, 0.02, 0.02, 0.5, M.frame)
    m.ball(1.03, front - 1.4, 2.34, 0.17, M.night ? '#FFFFFF' : M.lit)
    m.ball(0.99, front - 1.4, 2.38, 0.09, '#FFFFFF', 0.7)
    // The door leaf stands open against the hall wall: four panels, a rail and a long handle.
    const swing = (76 * Math.PI) / 180
    const leaf = 1.45
    const at = (t: number, v: number): [number, number, number] => [x0 + 0.03 + Math.cos(swing) * leaf * t, front - 0.06 - Math.sin(swing) * leaf * t, v]
    const panel = (t0: number, v0: number, t1: number, v1: number, fill: string, a = 1) => m.quad([at(t0, v0), at(t1, v0), at(t1, v1), at(t0, v1)], fill, a)
    const skin = M.night ? mix(M.lit, M.frame, 0.22) : M.lit
    panel(0, 0.02, 1, 2.62, skin)
    m.quad([at(1, 0.02), [at(1, 0)[0] + 0.07, at(1, 0)[1] + 0.02, 0.02], [at(1, 0)[0] + 0.07, at(1, 0)[1] + 0.02, 2.62], at(1, 2.62)], darker(skin, 0.4))
    for (const [t0, t1] of [[0.12, 0.46], [0.56, 0.88]]) for (const [v0, v1] of [[0.2, 1], [1.16, 2.46]]) {
      panel(t0, v0, t1, v1, darker(skin, 0.3))
      panel(t0 + 0.03, v0 + 0.03, t1, v1, lighter(skin, 0.16))
      panel(t0 + 0.045, v0 + 0.06, t1 - 0.025, v1 - 0.03, skin)
    }
    panel(0.915, 0.86, 0.945, 1.56, M.white)
    // The sidelight, then the light that falls across the step.
    const side = f.cut(x1 - 0.5, 0.02, x1, top, 0.12, mix(warm, M.white, 0.2), M.frame, M.frame)
    side.poly([[x1 - 0.42, 0.1], [x1 - 0.24, 0.1], [x1 - 0.02, 2.2], [x1 - 0.02, top], [x1 - 0.2, top]], '#FFFFFF', 0.45)
    f.rect(x1 - 0.55, 0, x1 - 0.48, top, M.frame)
    f.rect(x0, top - 0.32, x1, top - 0.26, M.frame)
    // Canopy with the shade it throws, house number, wall light and letterbox.
    f.poly([[x0 - 0.5, top + 0.28], [x1 + 0.5, top + 0.28], [x1 + 0.85, top - 0.2], [x0 - 0.15, top - 0.2]], M.shade, 0.2)
    m.solid(x0 - 0.5, front, top + 0.28, x1 - x0 + 1, 1.15, 0.16, M.frame)
    const n = x1 + 0.5
    m.solid(n, front, 1.72, 0.17, 0.16, 0.42, M.frame)
    f.poly([[n - 0.22, 0.7], [n + 0.4, 0.7], [n + 0.17, 1.72], [n, 1.72]], M.night ? M.lit : '#FFFFFF', 0.35)
    f.poly([[n - 0.2, 2.75], [n + 0.38, 2.75], [n + 0.17, 2.14], [n, 2.14]], M.night ? M.lit : '#FFFFFF', 0.35)
    for (const [a, b, c, d] of [[-0.62, 1.7, -0.56, 2.1], [-0.42, 1.7, -0.22, 1.76], [-0.42, 1.88, -0.22, 1.94], [-0.42, 2.04, -0.22, 2.1], [-0.42, 1.88, -0.36, 2.1], [-0.28, 1.7, -0.22, 1.94]]) f.rect(a - 0.12, b, c - 0.12, d, M.frame)
    if (wide) { m.pane(f, 3.35, 0.75, 4.95, 2.85, M, { lit: !M.night, parts: 2, deep: 0.2, wall }); m.pane(f, -2.5, 0.75, -1.35, 2.85, M, { parts: 1, deep: 0.2, wall }) }
    m.solid(x0 - 0.35, front, -0.16, x1 - x0 + 0.7, 1.35, 0.16, M.white)
    m.solid(x0 - 0.35, front + 1.35, -0.32, x1 - x0 + 0.7, 0.5, 0.16, M.white)
    m.top(x0 - 0.35, front + 1.85, -0.31, x1 - x0 + 0.7, 1.75, lighter(M.path, 0.2))
    for (let i = 0; i < 3; i += 1) m.top(x0 - 0.35, front + 2.3 + i * 0.5, -0.3, x1 - x0 + 0.7, 0.04, darker(M.path, 0.2))
    m.quad([[x0, front, 0.01], [x1, front, 0.01], [x1 + 0.75, front + 1.35, 0.01], [x0 + 0.35, front + 1.35, 0.01]], M.night ? M.lit : lighter(M.lit, 0.5), M.night ? 0.55 : 0.5)
    m.quad([[x0 + 0.4, front + 1.85, -0.29], [x1 + 0.35, front + 1.85, -0.29], [x1 + 0.35, front + 3.2, -0.29], [x0 + 0.95, front + 3.2, -0.29]], M.night ? M.lit : lighter(M.lit, 0.5), 0.28)
    m.solid(x0 + 0.3, front + 0.28, 0, 1.15, 0.62, 0.03, M.frame, darker(M.timber, 0.3))
    // Planted pots either side, and a hedge along the wall.
    for (let u = l + 0.2; u < x0 - 0.7; u += 0.42) m.shrub(u, front + 0.45, -0.32, 0.3 + chance(Math.round(u * 9)) * 0.1, M.leaf)
    for (let u = x1 + 1; u < r; u += 0.42) m.shrub(u, front + 0.45, -0.32, 0.3 + chance(Math.round(u * 9)) * 0.1, M.leaf)
    for (const [u, big] of [[x0 - 0.62, 1], [x1 + 0.62, 0.78]]) {
      m.solid(u - 0.24, front + 0.85, -0.32, 0.48, 0.48, 0.55, u < 0 ? M.lit : M.stone)
      m.ball(u, front + 1.1, 0.42, 0.34 * big, darker(M.leaf, 0.28))
      m.ball(u - 0.12, front + 1.1, 0.66, 0.29 * big, M.leaf)
      m.ball(u + 0.12, front + 1.1, 0.8, 0.24 * big, darker(M.leaf, 0.12))
      m.ball(u - 0.08, front + 1.1, 0.94, 0.17 * big, lighter(M.leaf, 0.25))
    }
    m.roof(l, 0, tall, r - l, front, wall, 0.16)
    return m.draw(w, h, { pad: 0.1 })
  })
}

/** A new neighbourhood seen from the air: lots, homes, a curving road, a park and water. It runs to the edges of any page. */
export function masterplan(art: Art) {
  return saved('masterplan', art, () => {
    const { w, h, g, n, seed } = art
    const M = materials(art)
    const k = g / (n * 15 + 22)
    const m = model(24, 52, k)
    const centre: [number, number, number] = [60 + seed * 137, 45 + seed * 89, 0]
    const span = m.reach(w, h, k, 26)
    const [x0, x1, y0, y1] = [span.x0 + centre[0], span.x1 + centre[0], span.y0 + centre[1], span.y1 + centre[1]]
    const bend = (x: number) => 11 * Math.sin(x / 47) + 4 * Math.sin(x / 21 + 1.3)
    const ribbon = (y: number, half: number, fill: string, z: number, from = x0, to = x1) => { for (let x = Math.floor(from / 8) * 8; x < to; x += 8) m.quad([[x, y + bend(x) - half, z], [x + 8.2, y + bend(x + 8.2) - half, z], [x + 8.2, y + bend(x + 8.2) + half, z], [x, y + bend(x) + half, z]], fill) }
    const [ld, road] = [25, 7]
    const pitch = ld * 2 + road + 4
    const lots = 14
    const every = lots * 6 + 9
    m.top(x0, y0, 0, x1 - x0, y1 - y0, M.ground)
    const [r0, r1] = [Math.floor(y0 / pitch) - 1, Math.ceil(y1 / pitch) + 1]
    const [c0, c1] = [Math.floor(x0 / every) - 1, Math.ceil(x1 / every)]
    // Lots first, then roads over their ends, then everything that stands up, far rows before near ones.
    const parkAt = (c: number, r: number, up: number) => (((c * 2 + r * 3 + up + seed) % 5) + 5) % 5 === 0
    const walls = wallsOf(M)
    type Spot = { x: number; y: number; c: number; r: number; i: number; up: number; park: boolean }
    const spots: Spot[] = []
    for (let r = r0; r <= r1; r += 1) for (const up of [0, 1]) for (let c = c0; c <= c1; c += 1) for (let i = 0; i < 6; i += 1) {
      const x = c * every + 4.5 + i * lots
      const y = r * pitch + (up ? road / 2 + 2 : -road / 2 - 2 - ld)
      if (x > x1 || x + lots < x0 || y > y1 + 12 || y + ld < y0 - 12) continue
      spots.push({ x, y, c, r, i, up, park: parkAt(c, r, up) })
    }
    const ground = (s: Spot, inset: number, fill: string, z: number, a = 1) => { const [p, q] = [s.x + inset, s.x + lots - inset]; m.quad([[p, s.y + bend(p) + inset, z], [q, s.y + bend(q) + inset, z], [q, s.y + bend(q) + ld - inset, z], [p, s.y + bend(p) + ld - inset, z]], fill, a) }
    const leadSpot = spots.filter((s) => !s.park).sort((a, b) => Math.hypot(a.x - centre[0] - 6, a.y + bend(a.x) - centre[1] + 4) - Math.hypot(b.x - centre[0] - 6, b.y + bend(b.x) - centre[1] + 4))[0]
    for (const s of spots) {
      if (s.park) ground(s, -0.3, M.grass, 0.02)
      else { ground(s, 0, M.mark, 0.02); ground(s, 0.35, s === leadSpot ? M.lit : mix(M.grass, M.ground, chance(s.c * 6 + s.i, s.r, s.up) * 0.7), 0.03) }
    }
    for (let r = r0; r <= r1; r += 1) { ribbon(r * pitch, road / 2 + 1.9, M.path, 0.04); ribbon(r * pitch, road / 2, M.road, 0.05) }
    for (let c = c0; c <= c1 + 1; c += 1) { m.top(c * every - 4.4, y0, 0.05, 8.6, y1 - y0, M.path); m.top(c * every - 3, y0, 0.06, 5.8, y1 - y0, M.road) }
    for (let r = r0; r <= r1; r += 1) { ribbon(r * pitch, road / 2, M.road, 0.07); for (let x = Math.floor(x0 / 6) * 6; x < x1; x += 6) m.quad([[x, r * pitch + bend(x) - 0.14, 0.08], [x + 3, r * pitch + bend(x + 3) - 0.14, 0.08], [x + 3, r * pitch + bend(x + 3) + 0.14, 0.08], [x, r * pitch + bend(x) + 0.14, 0.08]], M.mark) }
    const oval = (cx: number, cy: number, rx: number, ry: number, fill: string, z: number, wob = 0) => m.quad(Array.from({ length: 28 }, (_, i): [number, number, number] => { const a = (i / 28) * Math.PI * 2; const q = 1 + wob * Math.sin(a * 3 + 1); return [cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, z] }), fill)
    for (const s of spots.sort((a, b) => a.y + bend(a.x) + ld / 2 + a.x * 0.44 - b.y - bend(b.x) - ld / 2 - b.x * 0.44)) {
      const cx = s.x + lots / 2
      const y = s.y + bend(cx)
      const id = s.c * 60 + s.r * 7 + s.i * 3 + s.up + seed
      if (s.park) {
        if (s.i === 2) { oval(s.x + lots, y + ld / 2, 17, 8.6, lighter(M.path, 0.3), 0.04, 0.08); oval(s.x + lots, y + ld / 2, 15.4, 7.2, M.water, 0.05, 0.08); oval(s.x + lots - 3, y + ld / 2 - 1.4, 7, 2.2, lighter(M.water, 0.35), 0.06, 0.1) }
        for (let j = 0; j < 4; j += 1) { const [tx, ty] = [s.x + 1.5 + chance(id, j) * (lots - 3), y + 2 + (j * (ld - 4)) / 3.4 + chance(j, id) * 2]; if ((s.i > 0 && s.i < 5) && Math.abs(ty - y - ld / 2) < 9.5) continue; m.tree(tx, ty, 0, 2 + chance(id, j, 2) * 0.9, M.leaf, 1.8) }
        continue
      }
      const lead = s === leadSpot
      const roadUp = s.up === 0 ? y + ld : y
      const dir = s.up === 0 ? -1 : 1
      const wall = lead ? M.white : walls[Math.floor(chance(id, 1) * 4)]
      const flip = chance(id, 2) > 0.5
      const [hw, hd] = [9.4, 11 + chance(id, 3) * 3]
      const hx = s.x + 2.2
      const hy = dir < 0 ? roadUp - 6 - hd : roadUp + 6
      m.top(flip ? hx : hx + hw - 3.2, dir < 0 ? roadUp - 6 : roadUp, 0.05, 3.2, 6, M.path)
      const rear = dir < 0 ? y + 2.6 : y + ld - 5.4
      if (chance(id, 5) > 0.55) { m.top(hx + 1, rear - 0.5, 0.05, 6.6, 3.6, lighter(M.path, 0.5)); m.top(hx + 1.6, rear, 0.06, 5.4, 2.6, M.water) }
      const trees = () => { m.tree(s.x + (flip ? lots - 1.8 : 1.8), dir < 0 ? y + 2.4 : roadUp + 3, 0, 1.6 + chance(id, 6) * 0.7, M.leaf, 1.6) }
      const late = () => { m.tree(s.x + (flip ? lots - 2 : 2.2), dir < 0 ? roadUp - 2.6 : y + ld - 2.4, 0, 1.4 + chance(id, 7) * 0.7, M.leaf, 1.6) }
      trees()
      m.shadow(hx, hy, hw, hd, 6, 0.18, 0.06)
      const mass = (x: number, yy: number, ww: number, dd: number, tall: number, tone: string) => {
        m.solid(x, yy, 0, ww, dd, tall, tone)
        const ff = m.front(yy + dd)
        for (let q = 0.4; q < tall - 1.5; q += 2.9) { ff.rect(x + 0.6, q, x + ww - 0.6, q + 1.8, M.glass) }
        if (k > 2.4) for (let q = 0.4; q < tall - 1.5; q += 2.9) ff.rect(x + ww * 0.3, q, x + ww * 0.42, q + 1.8, mix(M.glass, M.sky, 0.6))
        const ss = m.side(x + ww)
        for (let q = 0.4; q < tall - 1.5; q += 2.9) ss.rect(yy + dd * 0.3, q, yy + dd * 0.7, q + 1.6, darker(M.glass, 0.15))
        m.roof(x, yy, tall, ww, dd, tone, 0.4)
      }
      const low = hd * 0.62
      const [a, b] = flip ? [hw * 0.56, hw * 0.44] : [hw * 0.44, hw * 0.56]
      mass(hx, flip ? hy : hy + (dir < 0 ? hd - low : 0), a, flip ? hd : low, flip ? 6 : 3.2, flip ? wall : M.stone)
      mass(hx + a, flip ? hy + (dir < 0 ? hd - low : 0) : hy, b, flip ? low : hd, flip ? 3.2 : 6, flip ? M.stone : wall)
      const tallAt = flip ? hx : hx + a
      if (chance(id, 8) > 0.4) for (let q = 0; q < 2; q += 1) m.top(tallAt + 1, hy + 1.4 + q * 2.5, 6.05, 3, 2.1, darker(M.glass, 0.1))
      else m.top(tallAt + 1, hy + hd * 0.5, 6.05, 2.6, 2.6, M.white)
      late()
      if (s.i % 2 === 0) m.tree(s.x + 1, dir < 0 ? roadUp + 1.2 : roadUp - 1.2, 0, 1.2, M.leaf, 1.8)
      if (chance(id, 9) > 0.72) m.car(s.x + 5, dir < 0 ? r0 * 0 + roadUp + 2.4 : roadUp - 4.4, 0.08, [M.lit, M.white, M.deep][s.i % 3], M.frame)
    }
    return m.draw(w, h, { scale: k, centre })
  })
}

/** A street map with real shapes: courtyards, an avenue, a park and a river. One block leads. */
export function blocks(art: Art) {
  return saved('blocks', art, () => {
    const { w, h, g, n, lead, seed } = art
    const M = materials(art)
    const cell = 40
    const k = g / (n * cell)
    const m = model(17, 64, k)
    const centre: [number, number, number] = [130 + seed * 163, 120 + seed * 97, 0]
    const span = m.reach(w, h, k, 24)
    const [x0, x1, y0, y1] = [span.x0 + centre[0], span.x1 + centre[0], span.y0 + centre[1], span.y1 + centre[1]]
    m.top(x0, y0, 0, x1 - x0, y1 - y0, M.night ? M.road : lighter(M.road, 0.42))
    const river = (y: number) => centre[0] - g / k * 0.44 + 16 * Math.sin(y / 58 + seed) + 7 * Math.sin(y / 23)
    const wide = 17
    type Lot = { x: number; y: number; c: number; r: number }
    const all: Lot[] = []
    for (let r = Math.floor(y0 / cell) - 1; r <= Math.ceil(y1 / cell); r += 1) for (let c = Math.floor(x0 / cell) - 1; c <= Math.ceil(x1 / cell); c += 1) all.push({ x: c * cell, y: r * cell, c, r })
    const bank = (y: number) => [y, y + 20, y + 40].map(river)
    const dry = (one: Lot) => one.x + 1 > Math.max(...bank(one.y)) + wide + 3 || one.x + cell - 1 < Math.min(...bank(one.y)) - wide - 3
    const middle = all.filter(dry).sort((a, b) => Math.hypot(a.x + 20 - centre[0], a.y + 20 - centre[1]) - Math.hypot(b.x + 20 - centre[0], b.y + 20 - centre[1]))
    // The lead moves outwards from the middle of the page, so it can always be seen.
    const star = middle[lead > 0 ? Math.min(lead, middle.length) - 1 : 0]
    const isPark = (one: Lot) => one !== star && chance(one.c, one.r, seed) > 0.86
    // Parkland runs along both banks, up to the nearest blocks.
    for (let y = Math.floor(y0 / 10) * 10; y < y1; y += 10) m.quad([[river(y) - wide - 30, y, 0.005], [river(y) + wide + 34, y, 0.005], [river(y + 10.3) + wide + 34, y + 10.3, 0.005], [river(y + 10.3) - wide - 30, y + 10.3, 0.005]], M.grass)
    for (const one of all) if (dry(one)) m.top(one.x, one.y, 0.007, cell, cell, M.night ? M.road : lighter(M.road, 0.42))
    for (const one of all) { if (!dry(one)) continue; m.top(one.x + 3.4, one.y + 3.4, 0.01, cell - 6.8, cell - 6.8, one === star ? mix(M.lit, M.path, 0.55) : isPark(one) ? M.grass : M.path) }
    for (let c = Math.floor(x0 / cell); c <= Math.ceil(x1 / cell); c += 1) if (((c % 3) + 3) % 3 === 0) for (let y = Math.floor(y0 / 7) * 7; y < y1; y += 7) m.top(c * cell - 0.25, y, 0.02, 0.5, 3.6, M.mark)
    for (let r = Math.floor(y0 / cell); r <= Math.ceil(y1 / cell); r += 1) for (let x = Math.floor(x0 / 7) * 7; x < x1; x += 7) m.top(x, r * cell - 0.2, 0.02, 3.6, 0.4, M.mark)
    for (let y = Math.floor(y0 / 10) * 10; y < y1; y += 10) { const band = (a: number, b: number, fill: string, z: number) => m.quad([[river(y) + a, y, z], [river(y) + b, y, z], [river(y + 10.3) + b, y + 10.3, z], [river(y + 10.3) + a, y + 10.3, z]], fill); band(-wide - 4, wide + 4, lighter(M.path, 0.3), 0.03); band(-wide - 2, wide + 2, M.grass, 0.035); band(-wide, wide, M.water, 0.04); band(-wide, -wide + 2, darker(M.water, 0.14), 0.05); band(-4, -2.6, lighter(M.water, 0.4), 0.05) }
    // Bridges carry every third street over the river.
    for (let r = Math.floor(y0 / cell); r <= Math.ceil(y1 / cell); r += 1) if (((r % 2) + 2) % 2 === 0) { const x = river(r * cell); m.top(x - wide - 5, r * cell - 1, 0.06, wide * 2 + 12, 7.4, M.shade, 0.2); m.solid(x - wide - 5, r * cell - 3.6, 0.5, wide * 2 + 10, 7, 1.2, M.stone, M.path) }
    const walls = wallsOf(M)
    for (const one of all.sort((a, b) => a.r - b.r || a.c - b.c)) {
      const [x, y] = [one.x + 5, one.y + 5]
      const id = one.c * 31 + one.r * 7 + seed
      if (!dry(one)) { for (let j = 0; j < 5; j += 1) { const [tx, ty] = [x + chance(id, j) * 30, y + j * 7]; if (Math.abs(tx - river(ty)) > wide + 7) m.tree(tx, ty, 0, 2.2 + chance(j, id) * 1.2, M.leaf, 1.8) } continue }
      const size = cell - 10
      if (isPark(one)) {
        m.quad([[x, y, 0.02], [x + 3, y, 0.02], [x + size, y + size - 3, 0.02], [x + size, y + size, 0.02], [x + size - 3, y + size, 0.02], [x, y + 3, 0.02]], lighter(M.path, 0.4))
        for (let j = 0; j < 9; j += 1) { const [u, v] = [chance(id, j), (j + 0.5) / 9]; if (Math.abs(u - v) < 0.16) continue; m.tree(x + u * size, y + v * size, 0, 2.3 + chance(j, id) * 1.2, M.leaf, 1.9) }
        continue
      }
      const hot = one === star
      const wall = (j: number) => (hot ? (j % 2 ? M.white : M.lit) : walls[Math.floor(chance(id, j) * 4)])
      const mass = (dx: number, dy: number, ww: number, dd: number, floors: number, j: number) => {
        const tall = floors * 3.2
        const tone = wall(j)
        m.shadow(x + dx, y + dy, ww, dd, tall * 0.62, 0.17)
        m.solid(x + dx, y + dy, 0, ww, dd, tall, tone)
        const f = m.front(y + dy + dd)
        const s = m.side(x + dx + ww)
        for (let i = 0; i < floors; i += 1) { f.rect(x + dx + 0.7, i * 3.2 + 0.8, x + dx + ww - 0.7, i * 3.2 + 2.4, hot && j % 2 === 0 ? darker(tone, 0.42) : M.glass) }
        for (let i = 0; i < floors; i += 1) s.rect(y + dy + 0.7, i * 3.2 + 0.8, y + dy + dd - 0.7, i * 3.2 + 2.4, darker(tone, 0.45))
        if (k > 1) for (let u = 3; u < ww - 1; u += 3) f.rect(x + dx + u, 0, x + dx + u + 0.7, tall, tone)
        m.roof(x + dx, y + dy, tall, ww, dd, tone, 0.6)
        if (ww > 9 && dd > 8) m.solid(x + dx + ww * 0.3, y + dy + dd * 0.3, tall, ww * 0.28, dd * 0.3, 1.8, M.stone)
      }
      const kind = hot ? 3 : Math.floor(chance(id, 9) * 4)
      const f = (j: number) => 2 + Math.floor(chance(id, j, 4) * 5)
      const court = () => { m.top(x + 9, y + 9, 0.02, size - 18, size - 18, M.grass); m.tree(x + size / 2 - 2, y + size / 2 - 1, 0, 2.2, M.leaf, 1.8); m.tree(x + size / 2 + 3, y + size / 2 + 2, 0, 1.7, M.leaf, 1.6) }
      if (kind === 0) { mass(0, 0, size, 8.6, f(1), 1); mass(0, 8.8, 8.6, size - 17.6, f(2), 2); court(); mass(size - 8.6, 8.8, 8.6, size - 17.6, f(3), 3); mass(0, size - 8.6, size, 8.6, Math.min(3, f(4)), 4) } else if (kind === 1) { for (let i = 0; i < 3; i += 1) { mass(0, i * 10.4, size * 0.46, 7.6, f(i + 1), i + 1); mass(size * 0.54, i * 10.4, size * 0.46, 7.6, f(i + 5), i + 5); if (i < 2) m.tree(x + size / 2, y + i * 10.4 + 9, 0, 1.5, M.leaf, 1.4) } } else if (kind === 2) { mass(0, 0, size * 0.48, size * 0.62, f(1), 1); mass(size * 0.54, 0, size * 0.46, size * 0.4, f(2), 2); mass(size * 0.54, size * 0.46, size * 0.46, size * 0.54, f(3), 3); mass(0, size * 0.68, size * 0.48, size * 0.32, 2, 4) } else { mass(0, 0, 12, 12, hot ? 9 : f(1) + 1, 1); m.top(x + 13.4, y, 0.02, size - 13.4, 12, M.grass); for (let i = 0; i < 3; i += 1) m.tree(x + 16 + i * 5, y + 5 + (i % 2) * 3, 0, 1.9, M.leaf, 1.7); mass(0, 15, 10, size - 15, hot ? 3 : 2, 2); mass(12.6, 14.6, size - 12.6, size - 14.6, hot ? 6 : f(3), hot ? 4 : 3) }
      if (chance(id, 12) > 0.5) m.tree(one.x + cell - 2.4, one.y + 12, 0, 1.4, M.leaf, 1.6)
      if (chance(id, 13) > 0.55) m.car(one.x + 8, one.y + cell - 2.6, 0, walls[id & 3], M.frame)
    }
    return m.draw(w, h, { scale: k, centre })
  })
}

/** An apartment with its ceiling lifted off: rooms, furniture, doors and a balcony. */
export function plan(art: Art) {
  return saved('plan', art, () => {
    const { w, h, lead } = art
    const M = materials(art)
    const [W, D, tall, thick] = [13, 9.4, 1.35, 0.24]
    const m = model(bestTurn(w, h, [W + 1, D + 2.8, 1.6], 46, 18, 45), 46)
    const wall = M.white
    const cap = M.night ? lighter(M.body, 0.55) : M.frame
    const pick = lead > 0 ? Math.min(lead, 5) - 1 : 0
    m.edge.x = W + 1.4
    m.quad([[0.5, D, -0.36], [W, D, -0.36], [W, 0, -0.36], [W + 0.9, 0.5, -0.36], [W + 0.9, D + 0.75, -0.36], [0.9, D + 0.75, -0.36]], M.shade, 0.16)
    m.solid(-thick, -thick, -0.35, W + thick * 2, D + thick * 2, 0.35, M.stone)
    m.solid(0.2, D + thick, -0.35, 7.6, 2.1, 0.3, M.stone, M.path)
    // Floors: boards in the rooms, tiles where there is water. The room that leads is in colour.
    const boards = (x: number, y: number, a: number, b: number, tone: string) => { m.top(x, y, 0.01, a, b, tone); for (let v = 0.35, i = 0; v < b; v += 0.35, i += 1) { m.top(x, y + v, 0.02, a, 0.025, darker(tone, 0.16)); const u = ((i * 1.7) % a); m.top(x + u, y + v - 0.35, 0.02, 0.025, 0.35, darker(tone, 0.16)); if (i % 3 === 1) m.top(x + u * 0.4, y + v, 0.015, Math.min(a - u * 0.4, 2.2), 0.35, lighter(tone, 0.16)) } }
    const tiles = (x: number, y: number, a: number, b: number, tone: string) => { m.top(x, y, 0.01, a, b, tone); for (let u = 0.45; u < a; u += 0.45) m.top(x + u, y, 0.02, 0.03, b, darker(tone, 0.14)); for (let v = 0.45; v < b; v += 0.45) m.top(x, y + v, 0.02, a, 0.03, darker(tone, 0.14)) }
    const oak = M.night ? mix(M.ground, M.body, 0.35) : mix(M.timber, '#FFFFFF', 0.52)
    const hue = (i: number, plain: string) => (i === pick ? mix(M.lit, '#FFFFFF', M.night ? 0.12 : 0.42) : plain)
    boards(0, 4.4, 7.8, 5, hue(0, oak))
    tiles(0, 0, 4.4, 4.4, hue(1, M.night ? M.path : lighter(M.path, 0.4)))
    boards(7.8, 4.9, 5.2, 4.5, hue(2, oak))
    boards(8.4, 0, 4.6, 3.7, hue(3, oak))
    tiles(4.4, 0, 4, 3, hue(4, M.night ? M.path : lighter(M.path, 0.55)))
    boards(4.4, 3, 4, 1.4, oak)
    boards(7.8, 3.7, 5.2, 1.2, oak)
    m.solid(0.2, D + 2.24, 0, 7.6, 0.08, 0.02, M.path)
    // Everything that stands up is sorted from far to near before it is painted.
    const parts: { depth: number; paint: () => void }[] = []
    const [ct, st] = [Math.cos((m.turn * Math.PI) / 180), Math.sin((m.turn * Math.PI) / 180)]
    const put = (x: number, y: number, z: number, a: number, b: number, c: number, tone: string, top?: string, more?: () => void) => parts.push({ depth: (x + a / 2) * st + (y + b / 2) * ct + z * 0.02, paint: () => { m.solid(x, y, z, a, b, c, tone, top); more?.() } })
    const add = (x: number, y: number, paint: () => void) => parts.push({ depth: x * st + y * ct, paint })
    const run = (x: number, y: number, a: number, b: number, gaps: [number, number, 'door' | 'glass'][] = []) => {
      const across = a > b
      const long = across ? a : b
      const step = 0.3
      for (let t = 0; t < long - 0.001; t += step) {
        const size = Math.min(step, long - t)
        const hole = gaps.find(([from, wide]) => t + size / 2 > from && t + size / 2 < from + wide)
        if (hole?.[2] === 'door') continue
        const [px, py, pa, pb] = across ? [x + t, y, size, b] : [x, y + t, a, size]
        if (hole) { put(px, py, 0, pa, pb, 0.42, wall, lighter(wall, 0.4)); parts.push({ depth: (px + pa / 2) * st + (py + pb / 2) * ct + 0.001, paint: () => { const f = across ? m.front(py + pb / 2) : m.side(px + pa / 2); f.rect(across ? px : py, 0.42, (across ? px : py) + size, tall, M.sky, 0.55); f.rect(across ? px : py, tall - 0.07, (across ? px : py) + size, tall, M.frame) } }) } else put(px, py, 0, pa, pb, tall, wall, cap)
      }
    }
    run(-thick, -thick, W + thick * 2, thick, [[1.4, 1.6, 'glass'], [9.6, 2.2, 'glass']])
    run(-thick, 0, thick, D, [[5.4, 2.6, 'glass']])
    run(W, 0, thick, D, [[1, 1.6, 'glass'], [3.8, 1, 'door'], [6, 2, 'glass']])
    run(-thick, D, W + thick * 2, thick, [[1.2, 5.4, 'glass'], [9.4, 2.4, 'glass']])
    run(4.4, 0, 0.14, 3)
    run(8.4, 0, 0.14, 3.7, [[2.7, 0.85, 'door']])
    run(4.4, 3, 4, 0.14, [[1.4, 0.8, 'door']])
    run(8.4, 3.7, 4.6, 0.14)
    run(7.8, 4.9, 5.2, 0.14, [[0.5, 0.9, 'door']])
    run(7.8, 4.9, 0.14, 4.5)
    // Door leaves, open.
    const leaf = (x: number, y: number, dx: number, dy: number) => add(x + dx / 2, y + dy / 2, () => m.quad([[x, y, 0], [x + dx, y + dy, 0], [x + dx, y + dy, tall], [x, y, tall]], M.timber))
    leaf(8.35, 2.7, -0.68, -0.2)
    leaf(5.8, 2.98, 0.16, -0.74)
    leaf(8.3, 5.06, 0.2, 0.84)
    leaf(12.98, 3.84, -0.86, 0.12)
    const soft = (i: number) => (i === pick ? M.lit : M.body)
    // Living: a rug, a corner sofa, a low table, a dining table for six, a screen.
    add(-9, -9, () => { m.top(0.7, 5.3, 0.03, 3.3, 3, M.white); m.top(0.85, 5.45, 0.035, 3, 2.7, lighter(soft(0), 0.45)) })
    put(0.35, 5, 0, 0.9, 3.4, 0.42, soft(0)); put(0.2, 5, 0, 0.25, 3.4, 0.78, darker(soft(0), 0.12)); put(1.25, 5, 0, 1.7, 0.85, 0.42, soft(0)); put(0.45, 4.85, 0, 2.5, 0.22, 0.78, darker(soft(0), 0.12))
    for (const y of [5.9, 7.2]) put(0.5, y, 0.42, 0.24, 0.62, 0.34, M.white)
    put(1.9, 6.5, 0, 0.9, 1.1, 0.32, M.timber, undefined, () => m.solid(2.15, 6.8, 0.32, 0.3, 0.22, 0.05, M.lit))
    put(5, 6.4, 0.7, 2, 1.05, 0.07, M.timber)
    for (const [x, y] of [[5.1, 6.45], [6.85, 6.45], [5.1, 7.3], [6.85, 7.3]]) put(x, y, 0, 0.08, 0.08, 0.7, M.frame)
    for (let i = 0; i < 3; i += 1) { put(5.1 + i * 0.66, 5.95, 0, 0.44, 0.4, 0.46, M.white); put(5.1 + i * 0.66, 5.9, 0.46, 0.44, 0.07, 0.42, M.white); put(5.1 + i * 0.66, 7.6, 0, 0.44, 0.4, 0.46, M.white); put(5.1 + i * 0.66, 7.97, 0.46, 0.44, 0.07, 0.42, M.white) }
    add(7.2, 8.9, () => m.shrub(7.3, 8.8, 0.3, 0.42, M.leaf)); put(7.1, 8.6, 0, 0.4, 0.4, 0.4, M.stone)
    // Kitchen: benches on two walls, a hob, a sink and an island.
    put(0, 0, 0, 4.4, 0.65, 0.9, M.pale, lighter(M.stone, 0.5), () => { m.top(1.7, 0.14, 0.91, 0.9, 0.38, M.stone); m.top(3, 0.1, 0.91, 0.75, 0.48, M.frame); for (const [u, v] of [[3.1, 0.18], [3.44, 0.18], [3.1, 0.38], [3.44, 0.38]]) m.top(u, v, 0.92, 0.16, 0.12, M.stone) })
    put(0, 0.65, 0, 0.65, 1.5, 0.9, M.pale, lighter(M.stone, 0.5)); put(0, 2.2, 0, 0.7, 0.8, tall + 0.3, M.stone)
    put(1.7, 2.1, 0, 2, 0.95, 0.92, M.white, lighter(soft(1), 0.4)); for (let i = 0; i < 3; i += 1) put(1.8 + i * 0.66, 3.3, 0, 0.36, 0.36, 0.62, M.timber)
    // Two bedrooms.
    const bed = (x: number, y: number, i: number) => { put(x, y, 0, 1.85, 2.2, 0.4, M.white, lighter(M.white, 0.4), () => { m.solid(x, y + 0.85, 0.4, 1.85, 1.35, 0.1, lighter(soft(i), 0.2)); m.top(x, y + 0.85, 0.51, 1.85, 0.3, M.white) }); put(x - 0.05, y - 0.16, 0, 1.95, 0.16, 0.95, M.timber); for (const u of [0.12, 0.98]) put(x + u, y + 0.12, 0.4, 0.75, 0.45, 0.13, '#FFFFFF'); for (const u of [-0.62, 2]) put(x + u, y, 0, 0.46, 0.42, 0.45, M.timber, undefined, () => m.ball(x + u + 0.23, y + 0.2, 0.62, 0.13, M.lit)) }
    bed(9.9, 5.35, 2); bed(9.9, 0.3, 3)
    put(8.1, 7.2, 0, 0.6, 2, tall - 0.1, M.stone); put(8.6, 0.1, 0, 0.6, 2.2, tall - 0.1, M.stone); put(12.2, 8.4, 0, 0.7, 0.7, 0.42, soft(2))
    // Bathroom.
    put(4.6, 0.1, 0, 0.85, 1.75, 0.52, M.white, '#FFFFFF', () => m.top(4.7, 0.2, 0.53, 0.65, 1.55, M.water)); put(5.9, 0.1, 0, 1.1, 0.5, 0.8, M.timber, '#FFFFFF', () => m.top(6.2, 0.2, 0.81, 0.5, 0.3, M.water)); put(7.5, 0.1, 0, 0.42, 0.25, 0.8, M.white); put(7.5, 0.35, 0, 0.42, 0.5, 0.42, M.white)
    // Balcony with a table for two, plants and a glass edge.
    put(1.6, D + 0.8, 0.02, 0.75, 0.75, 0.7, M.timber); put(1, D + 0.95, 0.02, 0.42, 0.42, 0.44, M.white); put(2.55, D + 0.95, 0.02, 0.42, 0.42, 0.44, M.white)
    for (let i = 0; i < 4; i += 1) add(4.4 + i * 0.8, D + 1.75, () => m.shrub(4.4 + i * 0.8, D + 1.7, 0.1, 0.34, M.leaf))
    add(3, D + 2.4, () => rail(m, M, 0.2, D + 2.34, -0.05, 7.6, 1))
    for (const part of parts.sort((a, b) => a.depth - b.depth)) part.paint()
    return m.draw(w, h, { pad: 0.2, foot: 0.5 })
  })
}
