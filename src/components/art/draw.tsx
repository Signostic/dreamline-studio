import type { ReactNode } from 'react'

export type P = [number, number]
/** What every drawing is given: its box, three brand colours and the ground it sits on. */
export type Art = {
  w: number
  h: number
  /** The shorter side. Details are sized from it, so a new page shape shows more of the scene instead of stretching it. */
  g: number
  n: number
  /** Which piece leads, counted from 0. */
  at: number
  lead: number
  main: string
  rest: string
  accent: string
  on: string
  seed: number
  extra: number
}

export const pts = (points: P[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
export const line = (...points: P[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
export const shut = (...points: P[]) => `${line(...points)}Z`
export const box = (x: number, y: number, w: number, h: number) => `M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h${(-w).toFixed(1)}Z`
export const disc = (x: number, y: number, r: number) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(r * 2).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-r * 2).toFixed(1)} 0Z`

/** Fixed variety from a few whole numbers, so a drawing is the same on every page and in every export. */
export const chance = (...at: number[]) => {
  const v = Math.sin(at.reduce((sum, n, i) => sum + n * [127.1, 311.7, 74.7, 191.3][i % 4], 11.7)) * 43758.5453
  return v - Math.floor(v)
}

/** A step between two colours. Used for the shaded side of a solid. */
export function mix(a: string, b: string, t: number): string {
  const [p, q] = [a, b].map((hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)))
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}

/** Collects shapes in painting order. */
export function sheet() {
  const out: ReactNode[] = []
  return {
    out,
    fill: (d: string, fill: string, opacity?: number) => { if (d) out.push(<path key={out.length} d={d} fill={fill} opacity={opacity} />) },
    ink: (d: string, stroke: string, width: number, opacity?: number) => { if (d) out.push(<path key={out.length} d={d} fill="none" stroke={stroke} strokeWidth={width} strokeLinejoin="miter" opacity={opacity} />) },
  }
}

export type V = [number, number, number]
type Face = { at: V[]; fill: string }

/** Solids seen from above on the usual drawing angle, then fitted to the box at one scale. */
export function solids() {
  const faces: Face[] = []
  const flat = ([x, y, z]: V): P => [(x - y) * 0.866, (x + y) * 0.5 - z]
  return {
    faces,
    face: (at: V[], fill: string) => { faces.push({ at, fill }) },
    /** x runs down to the right, y down to the left, z up. */
    block: (x: number, y: number, z: number, dx: number, dy: number, dz: number, top: string, left: string, right: string) => {
      faces.push({ at: [[x, y, z + dz], [x + dx, y, z + dz], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]], fill: top })
      faces.push({ at: [[x, y + dy, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x, y + dy, z + dz]], fill: left })
      faces.push({ at: [[x + dx, y, z], [x + dx, y + dy, z], [x + dx, y + dy, z + dz], [x + dx, y, z + dz]], fill: right })
    },
    /** Merges neighbours of one colour, so a busy scene stays quick to draw and to animate. */
    draw: (w: number, h: number, how: 'whole' | 'fill', out = sheet(), foot = 1) => {
      const all = faces.flatMap((face) => face.at.map(flat))
      const [l, r, t, b] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))]
      const k = Math[how === 'whole' ? 'min' : 'max'](w / (r - l), h / (b - t))
      const x0 = (w - (r - l) * k) / 2 - l * k
      const y0 = (h - (b - t) * k) * foot - t * k
      let held = ''
      let colour = ''
      for (const face of faces) {
        const points = face.at.map(flat).map(([x, y]): P => [x * k + x0, y * k + y0])
        if (how === 'fill' && (points.every(([x]) => x < 0) || points.every(([x]) => x > w) || points.every(([, y]) => y < 0) || points.every(([, y]) => y > h))) continue
        if (face.fill !== colour || held.length > 900) { out.fill(held, colour); held = ''; colour = face.fill }
        held += shut(...points)
      }
      out.fill(held, colour)
      return { out, k, at: (v: V): P => { const [x, y] = flat(v); return [x * k + x0, y * k + y0] } }
    },
  }
}

/** Joins the places where a surface crosses one height into lines. Lines of one surface can never cross. */
export function levelLines(value: Float64Array, cols: number, rows: number, step: number, level: number, curve = true, inset = 0): string {
  const ends = new Map<number, number[]>()
  const spot = new Map<number, P>()
  const V = (c: number, r: number) => value[r * (cols + 1) + c] - level
  // Each edge of the grid has a number: across edges are even, down edges are odd.
  const across = (c: number, r: number) => (r * (cols + 1) + c) * 2
  const down = (c: number, r: number) => (r * (cols + 1) + c) * 2 + 1
  const point = (id: number, c0: number, r0: number, c1: number, r1: number) => {
    if (!spot.has(id)) {
      const [a, b] = [V(c0, r0), V(c1, r1)]
      const t = a / (a - b)
      spot.set(id, [(c0 + (c1 - c0) * t - inset) * step, (r0 + (r1 - r0) * t - inset) * step])
    }
    return id
  }
  const join = (a: number, b: number) => { ends.set(a, [...(ends.get(a) ?? []), b]); ends.set(b, [...(ends.get(b) ?? []), a]) }
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
    const [a, b, d, e] = [V(c, r) > 0, V(c + 1, r) > 0, V(c + 1, r + 1) > 0, V(c, r + 1) > 0]
    if (a === b && b === d && d === e) continue
    const hit: number[] = []
    if (a !== b) hit.push(point(across(c, r), c, r, c + 1, r))
    if (b !== d) hit.push(point(down(c + 1, r), c + 1, r, c + 1, r + 1))
    if (d !== e) hit.push(point(across(c, r + 1), c, r + 1, c + 1, r + 1))
    if (e !== a) hit.push(point(down(c, r), c, r, c, r + 1))
    if (hit.length === 2) join(hit[0], hit[1])
    else if (hit.length === 4) {
      const middle = (V(c, r) + V(c + 1, r) + V(c + 1, r + 1) + V(c, r + 1)) > 0
      if (middle === a) { join(hit[0], hit[1]); join(hit[2], hit[3]) } else { join(hit[3], hit[0]); join(hit[1], hit[2]) }
    }
  }
  const used = new Set<number>()
  let out = ''
  const walk = (from: number) => {
    const run = [from]
    used.add(from)
    for (let now = from; ;) {
      const next = ends.get(now)!.find((id) => !used.has(id))
      if (next == null) break
      used.add(next)
      run.push(next)
      now = next
    }
    const closed = run.length > 2 && ends.get(run[run.length - 1])!.includes(from)
    const p = run.map((id) => spot.get(id)!)
    if (p.length < 2) return
    const f = ([x, y]: P) => `${x.toFixed(1)} ${y.toFixed(1)}`
    const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    if (!curve) { out += `M${p.map(f).join('L')}${closed ? 'Z' : ''}`; return }
    if (closed) {
      out += `M${f(mid(p[p.length - 1], p[0]))}`
      p.forEach((q, i) => { out += `Q${f(q)} ${f(mid(q, p[(i + 1) % p.length]))}` })
      out += 'Z'
    } else {
      out += `M${f(p[0])}`
      for (let i = 1; i < p.length - 1; i += 1) out += `Q${f(p[i])} ${f(i === p.length - 2 ? p[i + 1] : mid(p[i], p[i + 1]))}`
      if (p.length === 2) out += `L${f(p[1])}`
    }
  }
  for (const [id, list] of ends) if (list.length === 1 && !used.has(id)) walk(id)
  for (const id of ends.keys()) if (!used.has(id)) walk(id)
  return out
}

/** Areas above each height, as closed shapes that can be filled one over the other. */
export function levelAreas(value: Float64Array, cols: number, rows: number, step: number, levels: number[]): string[] {
  // A deep moat around the surface closes every shape along the edge.
  const wide = cols + 3
  const padded = new Float64Array(wide * (rows + 3)).fill(-1e6)
  for (let r = 0; r <= rows; r += 1) for (let c = 0; c <= cols; c += 1) padded[(r + 1) * wide + c + 1] = value[r * (cols + 1) + c]
  return levels.map((level) => levelLines(padded, cols + 2, rows + 2, step, level, false, 1))
}

const kept = new Map<string, unknown>()
/** Keeps slow drawings, since the same one is shown on the page, in the strip and in the list. */
export function keep<T>(key: string, make: () => T): T {
  if (kept.has(key)) return kept.get(key) as T
  const value = make()
  if (kept.size > 160) kept.delete(kept.keys().next().value!)
  kept.set(key, value)
  return value
}
