import { type ReactNode } from 'react'
import { chance, mix, shut, type Art, type P, type V } from './draw'

/**
 * A small model maker. Buildings are set out in metres, lit from the left, and seen from above and to the right.
 * x runs along the street, y comes towards the viewer, z goes up. Parts are painted in the order they are placed, so place the far ones first.
 */

const NIGHT = '#10131A'
const LIGHT = '#FFFFFF'
export const darker = (colour: string, t: number) => mix(colour, NIGHT, t)
export const lighter = (colour: string, t: number) => mix(colour, LIGHT, t)
const bright = (hex: string) => [1, 3, 5].reduce((sum, i, k) => sum + Number.parseInt(hex.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k], 0) / 255

/** One set of materials from three brand colours, for a light or a dark page. */
export function materials({ main, rest, accent, on }: Pick<Art, 'main' | 'rest' | 'accent' | 'on'>) {
  const night = bright(on) < 0.45
  // On blue or black pages the pale walls come up from the page and the ground stays down.
  return {
    night,
    lit: accent,
    white: night ? lighter(mix(main, rest, 0.4), 0.34) : lighter(rest, 0.66),
    pale: night ? lighter(main, 0.12) : lighter(main, 0.42),
    body: night ? mix(main, on, 0.15) : main,
    stone: night ? mix(rest, LIGHT, 0.12) : rest,
    deep: darker(main, night ? 0.45 : 0.42),
    glass: darker(main, night ? 0.6 : 0.3),
    sky: lighter(main, night ? 0.3 : 0.55),
    frame: darker(main, night ? 0.72 : 0.62),
    ground: night ? mix(on, main, 0.16) : mix(rest, LIGHT, 0.6),
    path: night ? mix(on, main, 0.3) : mix(rest, LIGHT, 0.36),
    road: night ? mix(on, main, 0.08) : darker(rest, 0.16),
    mark: night ? mix(on, LIGHT, 0.4) : LIGHT,
    grass: night ? mix(on, main, 0.42) : mix(main, LIGHT, 0.5),
    leaf: night ? mix(main, on, 0.22) : darker(main, 0.2),
    water: night ? lighter(main, 0.2) : lighter(accent, 0.55),
    timber: night ? mix(rest, main, 0.4) : darker(mix(rest, main, 0.35), 0.2),
    shade: NIGHT,
  }
}
export type Materials = ReturnType<typeof materials>

type Item = { fill: string; a: number } & ({ at: V[] } | { ball: V; rx: number; ry: number })

/** Paints on one upright face. u runs along the face and v goes up. */
export type Face = {
  rect: (u0: number, v0: number, u1: number, v1: number, fill: string, a?: number) => void
  poly: (points: P[], fill: string, a?: number) => void
  /** Cuts an opening and returns a painter for the wall at the back of it. */
  cut: (u0: number, v0: number, u1: number, v1: number, deep: number, back: string, side?: string, floor?: string) => Face
}

export function model(turn: number, tilt: number, /** Page units to the metre, when it is known. Far-off things are drawn with less in them. */ zoom = 99) {
  const [ct, st] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)]
  const [cp, sp] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)]
  const flat = ([x, y, z]: V): P => [x * ct - y * st, (x * st + y * ct) * sp - z * cp]
  const items: Item[] = []
  const quad = (at: V[], fill: string, a = 1) => { items.push({ at, fill, a }) }

  const painter = (spot: (u: number, v: number) => V, slide: number, rise: number, limit?: [number, number, number, number], by: P = [0, 0]): Face => {
    // Parts behind an opening are moved to where they show through it, then kept inside it.
    const hold = ([u, v]: P): P => {
      const [x, y] = [u + by[0], v + by[1]]
      return limit ? [Math.min(limit[2], Math.max(limit[0], x)), Math.min(limit[3], Math.max(limit[1], y))] : [x, y]
    }
    const poly = (points: P[], fill: string, a = 1) => {
      const held = points.map(hold)
      const across = held.map((p) => p[0])
      const up = held.map((p) => p[1])
      if (Math.max(...across) - Math.min(...across) < 0.001 || Math.max(...up) - Math.min(...up) < 0.001) return
      quad(held.map(([u, v]) => spot(u, v)), fill, a)
    }
    const face: Face = {
      poly,
      rect: (u0, v0, u1, v1, fill, a) => poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], fill, a),
      cut: (u0, v0, u1, v1, deep, back, side = darker(back, 0.35), floor = lighter(back, 0.18)) => {
        const [s, r] = [deep * slide, deep * rise]
        face.rect(u0, v0, u1, v1, back)
        face.poly([[u0, v0], [u1, v0], [u1, v0 + r], [u0 + s, v0 + r]], floor)
        face.poly([[u0, v0], [u0 + s, v0 + r], [u0 + s, v1], [u0, v1]], side)
        const [a, b] = [hold([u0, v0]), hold([u1, v1])]
        return painter(spot, slide, rise, [a[0], a[1], b[0], b[1]], [by[0] + s, by[1] + r])
      },
    }
    return face
  }
  const front = (y: number) => painter((u, v) => [u, y, v], st / ct, sp / cp / ct)
  const side = (x: number) => painter((u, v) => [x, u, v], ct / st, sp / cp / st)

  const top = (x: number, y: number, z: number, dx: number, dy: number, fill: string, a = 1) => quad([[x, y, z], [x + dx, y, z], [x + dx, y + dy, z], [x, y + dy, z]], fill, a)
  /** A solid in one material: light on top, true on the front, shaded at the side. */
  const solid = (x: number, y: number, z: number, dx: number, dy: number, dz: number, tone: string, cap = lighter(tone, 0.38), dark = darker(tone, 0.24)) => {
    quad([[x + dx, y, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x + dx, y, z + dz]], dark)
    quad([[x, y + dy, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]], tone)
    top(x, y, z + dz, dx, dy, cap)
  }
  /** A roof with an upstand around it. */
  const roof = (x: number, y: number, z: number, dx: number, dy: number, tone: string, lip = 0.35, floor = darker(lighter(tone, 0.38), 0.1)) => {
    top(x, y, z, dx, dy, lighter(tone, 0.5))
    top(x + lip, y + lip, z, dx - lip * 2, dy - lip * 2, floor)
    // The shade inside the upstand, along the two sides that face away from the light.
    top(x + lip, y + lip, z, dx - lip * 2, lip * 1.3, darker(floor, 0.22))
    top(x + lip, y + lip, z, lip * 1.3, dy - lip * 2, darker(floor, 0.22))
  }
  /** The shadow a solid throws across level ground. */
  const edge = { x: Infinity }
  const shadow = (x: number, y: number, dx: number, dy: number, high: number, a = 0.17, z = 0.01) => {
    // A shadow stops where the ground does.
    const mx = Math.max(0, Math.min(high * 0.62, edge.x - x - dx))
    const my = mx * 0.32
    quad([[x, y + dy, z], [x, y, z], [x + dx, y, z], [x + dx + mx, y + my, z], [x + dx + mx, y + dy + my, z], [x + mx, y + dy + my, z]], NIGHT, a)
  }
  const ball = (x: number, y: number, z: number, r: number, fill: string, a = 1, ry = r) => { items.push({ ball: [x, y, z], rx: r, ry, fill, a }) }

  const tree = (x: number, y: number, z: number, r: number, leaf: string, high = r * 1.5) => {
    ball(x + r * 0.75, y + r * 0.25, z, r * 1.05, NIGHT, 0.16, r * 1.05 * sp)
    solid(x - r * 0.07, y - r * 0.07, z, r * 0.14, r * 0.14, high, darker(leaf, 0.45))
    if (r * zoom < 9) {
      ball(x, y, z + high + r * 0.4, r, darker(leaf, 0.2))
      ball(x - r * 0.24, y, z + high + r * 0.66, r * 0.6, lighter(leaf, 0.14))
      return
    }
    // The crown is a cluster of leaf masses: shade below, light on the side that faces the sun.
    const c = z + high + r * 0.42
    const mass = (dx: number, dz: number, size: number, tone: string) => ball(x + dx * r * ct, y + dx * r * st * -0.2, c + dz * r, r * size, tone)
    const v = chance(Math.round(x * 7), Math.round(y * 7)) * 0.16
    for (const [dx, dz, size] of [[0.42, -0.12, 0.6], [-0.45, -0.1, 0.58], [0.02, 0.1, 0.78], [0.3 - v, 0.46, 0.52]]) mass(dx, dz, size, darker(leaf, 0.26))
    for (const [dx, dz, size] of [[0.26, -0.02, 0.44], [-0.44, 0.02, 0.46], [-0.06, 0.24, 0.6], [0.18 - v, 0.56, 0.38]]) mass(dx, dz, size, leaf)
    for (const [dx, dz, size] of [[-0.52, 0.12, 0.28], [-0.18, 0.42, 0.34], [0.08 - v, 0.68, 0.22]]) mass(dx, dz, size, lighter(leaf, 0.24))
  }
  const shrub = (x: number, y: number, z: number, r: number, leaf: string) => {
    ball(x + r * 0.35, y, z + r * 0.5, r * 0.72, darker(leaf, 0.26))
    ball(x - r * 0.4, y, z + r * 0.45, r * 0.66, darker(leaf, 0.14))
    ball(x, y, z + r * 0.85, r * 0.62, leaf)
    ball(x - r * 0.22, y, z + r * 1.05, r * 0.34, lighter(leaf, 0.26))
  }
  const person = (x: number, y: number, z: number, coat: string, skin: string, high = 1.72) => {
    ball(x + 0.45, y + 0.1, z, 0.5, NIGHT, 0.18, 0.18)
    solid(x - 0.17, y - 0.1, z, 0.13, 0.18, high * 0.47, darker(coat, 0.5))
    solid(x + 0.04, y - 0.1, z, 0.13, 0.18, high * 0.47, darker(coat, 0.5))
    solid(x - 0.23, y - 0.13, z + high * 0.45, 0.46, 0.26, high * 0.38, coat)
    ball(x, y, z + high * 0.93, 0.155, skin)
  }
  /** A car along the street, or nose out when across is set. */
  const car = (x: number, y: number, z: number, tone: string, glass: string, across = false) => {
    const [l, d] = across ? [1.8, 4.3] : [4.3, 1.8]
    shadow(x, y, l, d, 1.2, 0.2, z + 0.01)
    solid(x, y, z + 0.28, l, d, 0.55, tone)
    const wheel = darker(tone, 0.8)
    if (zoom * 4 < 22) { /* Too far off to see the wheels. */ } else if (across) { const f = side(x + l); for (const u of [0.5, 2.9]) f.rect(y + u, z + 0.05, y + u + 0.8, z + 0.55, wheel) } else { const f = front(y + d); for (const u of [0.5, 2.9]) f.rect(x + u, z + 0.05, x + u + 0.8, z + 0.55, wheel) }
    const [cx, cy, cl, cd] = across ? [x + 0.14, y + 0.9, 1.52, 2.3] : [x + 0.9, y + 0.14, 2.3, 1.52]
    solid(cx, cy, z + 0.83, cl, cd, 0.55, glass, lighter(tone, 0.32))
  }
  /** A street light. */
  const lamp = (x: number, y: number, z: number, tone: string, glow: string) => {
    solid(x, y, z, 0.12, 0.12, 6, tone)
    solid(x, y, z + 6, 0.12, 1.5, 0.12, tone)
    solid(x - 0.08, y + 1, z + 5.86, 0.28, 0.6, 0.14, glow)
  }

  /** A window set back in the wall, with a sill, a frame and the sky in the glass. */
  const pane = (face: Face, u0: number, v0: number, u1: number, v1: number, m: Materials, { lit = false, parts = 2, deep = 0.22, wall = m.white, rail = 0 }: { lit?: boolean; parts?: number; deep?: number; wall?: string; rail?: number } = {}) => {
    const glass = lit ? m.lit : m.glass
    const back = face.cut(u0, v0, u1, v1, deep, glass, darker(wall, 0.42), lighter(wall, 0.3))
    const [wide, high] = [u1 - u0, v1 - v0]
    const thin = Math.min(0.09, wide * 0.05)
    // A slanting band of sky, the same angle in every window.
    const lean = high * 0.42
    const shine = lit ? lighter(m.lit, 0.3) : mix(m.glass, m.sky, 0.55)
    back.poly([[u0 + wide * 0.08, v0], [u0 + wide * 0.34, v0], [Math.min(u1, u0 + wide * 0.34 + lean), v1], [Math.min(u1, u0 + wide * 0.08 + lean), v1]], shine, lit ? 0.75 : 0.8)
    back.rect(u0, v1 - high * 0.09, u1, v1, NIGHT, 0.22)
    for (let i = 1; i < parts; i += 1) back.rect(u0 + (wide * i) / parts - thin / 2, v0, u0 + (wide * i) / parts + thin / 2, v1, m.frame)
    if (rail) back.rect(u0, v0 + high * rail, u1, v0 + high * rail + thin, m.frame)
  }

  /** Every colour is a run of shapes, so a busy scene stays quick to draw and to animate. */
  const draw = (w: number, h: number, { how = 'whole', foot = 1, pad = 0, bounds, scale, centre = [0, 0, 0] }: { how?: 'whole' | 'fill'; foot?: number; pad?: number; bounds?: V[]; scale?: number; centre?: V } = {}): ReactNode[] => {
    const spots = bounds ? bounds.map(flat) : items.flatMap((item): P[] => {
      if ('at' in item) return item.at.map(flat)
      const [x, y] = flat(item.ball)
      return [[x - item.rx, y - item.ry], [x + item.rx, y + item.ry]]
    })
    // A wide city has more points than a browser can take as one list of numbers, so they are measured one by one.
    let [l, r, t, b] = [Infinity, -Infinity, Infinity, -Infinity]
    for (const [x, y] of spots) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
    const k = scale ?? Math[how === 'whole' ? 'min' : 'max'](w / (r - l + pad * 2), h / (b - t + pad * 2))
    const middle = flat(centre)
    const [x0, y0] = scale ? [w / 2 - middle[0] * k, h / 2 - middle[1] * k] : [(w - (r - l) * k) / 2 - l * k, (h - (b - t + pad * 2) * k) * foot + pad * k - t * k]
    const least = Math.min(w, h) < 140 ? 1.7 : 0.7
    const out: ReactNode[] = []
    let [held, fill, a] = ['', '', 1]
    const send = () => { if (held) out.push(<path key={out.length} d={held} fill={fill} opacity={a === 1 ? undefined : a} />); held = '' }
    for (const item of items) {
      let d = ''
      if ('at' in item) {
        const points = item.at.map(flat).map(([x, y]): P => [x * k + x0, y * k + y0])
        if (points.every(([x]) => x < 0) || points.every(([x]) => x > w) || points.every(([, y]) => y < 0) || points.every(([, y]) => y > h)) continue
        const [px, py] = [points.map((p) => p[0]), points.map((p) => p[1])]
        // Nothing is spent on parts too small to see.
        if (Math.max(...px) - Math.min(...px) < least && Math.max(...py) - Math.min(...py) < least) continue
        // Every shape turns the same way, so two that overlap in one run never cut a hole.
        const area = points.reduce((sum, [x, y], i) => { const [nx, ny] = points[(i + 1) % points.length]; return sum + x * ny - nx * y }, 0)
        if (Math.abs(area) < 0.02) continue
        d = shut(...(area > 0 ? points.reverse() : points))
      } else {
        const [px, py] = flat(item.ball)
        const [cx, cy, rx, ry] = [px * k + x0, py * k + y0, item.rx * k, item.ry * k]
        if (rx < least * 0.6) continue
        if (cx + rx < 0 || cx - rx > w || cy + ry < 0 || cy - ry > h) continue
        d = `M${(cx - rx).toFixed(1)} ${cy.toFixed(1)}a${rx.toFixed(2)} ${ry.toFixed(2)} 0 1 0 ${(rx * 2).toFixed(2)} 0a${rx.toFixed(2)} ${ry.toFixed(2)} 0 1 0 ${(-rx * 2).toFixed(2)} 0Z`
      }
      // See-through shapes stay apart, or two that touch would cancel out.
      if (item.fill !== fill || item.a !== a || item.a < 1 || held.length > 1400) { send(); fill = item.fill; a = item.a }
      held += d
    }
    send()
    return out
  }
  /** How much ground a page covers at one scale, as from and to for x and y around the middle. */
  const reach = (w: number, h: number, k: number, spare = 0) => {
    const spots = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const [sx, sy] = [(a * w) / 2 / k, (b * h) / 2 / k / sp]; return [sx * ct + sy * st, -sx * st + sy * ct] })
    const [xs, ys] = [spots.map((p) => p[0]), spots.map((p) => p[1])]
    return { x0: Math.min(...xs) - spare, x1: Math.max(...xs) + spare, y0: Math.min(...ys) - spare, y1: Math.max(...ys) + spare }
  }
  return { reach, edge, quad, top, solid, roof, shadow, ball, tree, shrub, person, car, lamp, pane, front, side, draw, flat, turn, tilt }
}
export type Model = ReturnType<typeof model>

/** The angle that shows a scene largest in its box: along the page when it is wide, corner on when it is tall. */
export function bestTurn(w: number, h: number, size: V, tilt = 30, from = 13, to = 45) {
  let best = { turn: to, k: 0 }
  for (let turn = from; turn <= to; turn += 2) {
    const [ct, st, sp, cp] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180), Math.cos((tilt * Math.PI) / 180)]
    const k = Math.min(w / (size[0] * ct + size[1] * st), h / ((size[0] * st + size[1] * ct) * sp + size[2] * cp))
    if (k > best.k * 1.004) best = { turn, k }
  }
  return best.turn
}
