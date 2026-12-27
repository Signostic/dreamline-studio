import type { ReactNode } from 'react'
import { LOGO_H, LOGO_PIECES, LOGO_W } from '../data/logoMark'
import * as building from './art/building'
import { box, line, mix, type Art, type P } from './art/draw'
import * as land from './art/land'
import * as tiles from './art/pattern'
import * as works from './art/works'

/**
 * Brand shapes. Every one grows from the logo: the four-sided window, the way its storeys
 * ease to flat at the ground, and the lots seen from above. Square corners, flat colour, no pitched roofs.
 * Detailed scenes and repeats live in ./art. All of them are sized from the shorter side, so a new page shape shows more and never stretches.
 */

export type MotifGroup = 'Logo and windows' | 'Buildings' | 'Construction' | 'Land' | 'Backgrounds'
export const MOTIF_GROUPS: MotifGroup[] = ['Logo and windows', 'Buildings', 'Construction', 'Land', 'Backgrounds']

export type MotifSpec = {
  id: string
  label: string
  group: MotifGroup
  count?: [number, number, number]
  /** What the count counts. */
  counts?: string
  about: string
  /** Can be shuffled into a new arrangement. */
  mix?: boolean
  /** What can be added on top, such as hills. */
  extra?: string
  /** Repeats across any size, so it works as a background. */
  tile?: boolean
}

export const MOTIFS: MotifSpec[] = [
  { id: 'logo', label: 'Logo building', group: 'Logo and windows', about: 'The building from the logo, on its own' },
  { id: 'corner', label: 'Logo, cropped', group: 'Logo and windows', about: 'The logo building so large it runs off the edge' },
  { id: 'window', label: 'Window', group: 'Logo and windows', about: 'The logo window on its own, large' },
  { id: 'windows', label: 'Row of windows', group: 'Logo and windows', count: [2, 5, 12], about: 'One window lit in a row' },
  { id: 'pair', label: 'Corner window', group: 'Logo and windows', about: 'Glass that turns the corner of a building' },
  { id: 'frame', label: 'Window frame', group: 'Logo and windows', about: 'The window as an outline' },
  { id: 'shadow', label: 'Window and shadow', group: 'Logo and windows', about: 'The window and the ground it covers' },
  { id: 'door', label: 'Open door', group: 'Logo and windows', about: 'A front door with the light on' },
  { id: 'progress', label: 'Progress windows', group: 'Logo and windows', count: [2, 5, 10], about: 'Solid is done, striped is under way, empty is to come' },
  { id: 'apartments', label: 'Apartment building', group: 'Buildings', count: [3, 7, 16], counts: 'Floors', about: 'Glass, balconies and a roof garden', mix: true },
  { id: 'terraces', label: 'Terrace homes', group: 'Buildings', count: [2, 4, 8], counts: 'Homes', about: 'A row of homes with screens, doors and courtyards', mix: true },
  { id: 'streetscape', label: 'Streetscape', group: 'Buildings', count: [2, 4, 8], counts: 'Buildings', about: 'A finished street with trees and people', mix: true },
  { id: 'towers', label: 'Towers', group: 'Buildings', count: [5, 10, 18], counts: 'Floors', about: 'Towers with glass and balconies', mix: true },
  { id: 'skyline', label: 'Skyline', group: 'Buildings', count: [4, 9, 16], counts: 'Buildings', about: 'A run of buildings along the ground', mix: true },
  { id: 'city', label: 'City from above', group: 'Buildings', count: [3, 5, 10], counts: 'Detail', about: 'A district of blocks and parks, with one address that leads', mix: true },
  { id: 'section', label: 'Building section', group: 'Buildings', count: [2, 5, 10], counts: 'Floors', about: 'A cut through homes, stairs and parking', mix: true },
  { id: 'elevation', label: 'Elevation drawing', group: 'Buildings', count: [2, 5, 10], counts: 'Floors', about: 'A front with levels and grid lines', mix: true },
  { id: 'exploded', label: 'Floors apart', group: 'Buildings', count: [2, 4, 8], counts: 'Floors', about: 'Every floor lifted so its plan can be read' },
  { id: 'storeys', label: 'Storeys', group: 'Buildings', count: [2, 5, 14], counts: 'Floors', about: 'Floors that ease to flat, as they do in the logo' },
  { id: 'steps', label: 'Terrace steps', group: 'Buildings', count: [3, 6, 12], about: 'Homes that step up a hill' },
  { id: 'balconies', label: 'Balconies', group: 'Buildings', count: [3, 6, 14], counts: 'Floors', about: 'Balconies that shift from floor to floor' },
  { id: 'louvres', label: 'Louvres', group: 'Buildings', count: [6, 14, 30], about: 'Sun shades that open across the page' },
  { id: 'lights', label: 'Lights on', group: 'Buildings', count: [1, 7, 60], counts: 'Lights on', about: 'A wall of windows, some with the lights on' },
  { id: 'crane', label: 'Tower crane', group: 'Construction', count: [2, 4, 8], counts: 'Floors', about: 'A crane lifting a beam onto a new building' },
  { id: 'scaffold', label: 'Scaffold', group: 'Construction', count: [2, 4, 9], counts: 'Lifts', about: 'Tubes, boards, braces and ladders', mix: true },
  { id: 'timber', label: 'Timber frame', group: 'Construction', count: [1, 2, 4], counts: 'Floors', about: 'Studs, joists and beams before the walls go on' },
  { id: 'steel', label: 'Steel frame', group: 'Construction', count: [2, 5, 10], counts: 'Floors', about: 'Columns and beams going up' },
  { id: 'digger', label: 'Excavator', group: 'Construction', about: 'The first cut into the ground', mix: true },
  { id: 'drawing', label: 'Drawing sheet', group: 'Construction', count: [3, 5, 8], counts: 'Scale marks', about: 'A plan on squared paper with grid lines and a title block', mix: true },
  { id: 'contours', label: 'Site contours', group: 'Land', count: [4, 12, 32], counts: 'Lines', about: 'The rise of the land. The lines never cross', mix: true, extra: 'Extra hills', tile: true },
  { id: 'masterplan', label: 'Masterplan', group: 'Land', count: [4, 7, 12], counts: 'Detail', about: 'Homes, trees and lots along a curving road', mix: true, tile: true },
  { id: 'plan', label: 'Floor plan', group: 'Land', about: 'A home with doors, windows and furniture, drawn to one scale' },
  { id: 'parcels', label: 'Lots from above', group: 'Land', count: [3, 7, 10], about: 'Two streets of lots with one that leads' },
  { id: 'divide', label: 'Land divides', group: 'Land', about: 'One block becomes six lots' },
  { id: 'street', label: 'Street of lots', group: 'Land', count: [3, 6, 12], counts: 'Lots', about: 'Lots, homes and driveways along a road' },
  { id: 'blocks', label: 'City blocks', group: 'Land', count: [3, 6, 10], counts: 'Detail', about: 'A street map with one block that leads', mix: true, tile: true },
  { id: 'route', label: 'Route', group: 'Land', count: [2, 5, 9], counts: 'Stops', about: 'Stops from land to keys' },
  { id: 'pegs', label: 'Survey pegs', group: 'Land', about: 'The four corners of a site' },
  { id: 'logos', label: 'Logo repeat', group: 'Backgrounds', count: [2, 5, 14], counts: 'Across', about: 'The logo building in offset rows', tile: true },
  { id: 'logoweave', label: 'Logo, turned', group: 'Backgrounds', count: [2, 5, 14], counts: 'Across', about: 'Rows of the logo that face each other', tile: true },
  { id: 'wood', label: 'Timber boards', group: 'Backgrounds', count: [2, 5, 14], counts: 'Boards', about: 'Boards with real grain and knots', mix: true, tile: true },
  { id: 'slab', label: 'Wood grain', group: 'Backgrounds', count: [8, 26, 60], counts: 'Lines', about: 'One long sweep of grain, as if cut from a single slab', mix: true, extra: 'Extra knots', tile: true },
  { id: 'rings', label: 'Tree rings', group: 'Backgrounds', count: [8, 22, 48], counts: 'Rings', about: 'The end of a log', mix: true, extra: 'Extra logs', tile: true },
  { id: 'herringbone', label: 'Herringbone floor', group: 'Backgrounds', count: [3, 7, 16], counts: 'Detail', about: 'Timber blocks laid on the angle', mix: true, tile: true },
  { id: 'battens', label: 'Timber battens', group: 'Backgrounds', count: [6, 18, 44], counts: 'Battens', about: 'Upright battens at different depths', mix: true, tile: true },
  { id: 'brick', label: 'Brickwork', group: 'Backgrounds', count: [5, 12, 30], counts: 'Courses', about: 'A running bond with a few darker bricks', mix: true, tile: true },
  { id: 'concrete', label: 'Concrete panels', group: 'Backgrounds', count: [1, 3, 8], counts: 'Panels', about: 'Formed concrete with its tie holes', mix: true, tile: true },
  { id: 'rebar', label: 'Tied steel', group: 'Backgrounds', count: [4, 8, 18], counts: 'Bars', about: 'Reinforcing bars, tied where they meet', mix: true, tile: true },
  { id: 'terrazzo', label: 'Terrazzo', group: 'Backgrounds', count: [5, 11, 26], counts: 'Detail', about: 'Stone chips set in a floor', mix: true, tile: true },
  { id: 'hexes', label: 'Six-sided tiles', group: 'Backgrounds', count: [4, 9, 22], counts: 'Across', about: 'Small tiles, a few picked out', mix: true, tile: true },
  { id: 'folds', label: 'Folded metal', group: 'Backgrounds', count: [3, 8, 20], counts: 'Folds', about: 'Cladding that catches the light', tile: true },
  { id: 'facade', label: 'Apartment front', group: 'Backgrounds', count: [3, 6, 14], counts: 'Floors', about: 'Homes, balconies and screens, floor on floor', mix: true, tile: true },
  { id: 'grid', label: 'Drawing paper', group: 'Backgrounds', count: [8, 20, 48], counts: 'Squares', about: 'Squared paper with set-out marks', tile: true },
  { id: 'pattern', label: 'Window repeat', group: 'Backgrounds', count: [3, 6, 14], counts: 'Across', about: 'The logo window across a page', tile: true },
  { id: 'blades', label: 'Roof blades', group: 'Backgrounds', count: [2, 5, 12], about: 'The band at the top of the logo, repeated' },
  { id: 'horizon', label: 'Horizon', group: 'Backgrounds', count: [2, 5, 9], about: 'Bands of dusk in flat colour' },
]

const ART: Record<string, (art: Art) => ReactNode> = {
  logo: building.logoMark, pair: building.cornerWindow, door: building.door, apartments: building.apartments, terraces: building.terraces, towers: building.towers, skyline: building.skyline,
  city: building.city, section: building.section, elevation: building.elevation, exploded: building.exploded,
  crane: works.crane, scaffold: works.scaffold, timber: works.timber, steel: works.steel, digger: works.digger, drawing: works.drawing, streetscape: works.streetscape,
  contours: land.contours, masterplan: land.masterplan, plan: land.plan, street: land.street,
  logos: tiles.logoRepeat, logoweave: tiles.logoWeave, wood: tiles.woodGrain, slab: tiles.slab, rings: tiles.rings, herringbone: tiles.herringbone, battens: tiles.battens, brick: tiles.brick,
  concrete: tiles.concrete, rebar: tiles.rebar, terrazzo: tiles.terrazzo, hexes: tiles.hexes, folds: tiles.folds, facade: tiles.facade, grid: tiles.grid,
}

export const motifById = (id: string | undefined) => MOTIFS.find((item) => item.id === id) ?? MOTIFS.find((item) => item.id === 'window')!

const pts = (points: P[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
/** The logo window, point for point, inside a box. */
const pane = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y + h * 0.6246], [x + w, y + h], [x, y + h * 0.5187]]
/** A calmer window for small sizes. */
const lean = (x: number, y: number, w: number, h: number, slope = 0.28): P[] => [[x, y], [x + w, y + h * slope], [x + w, y + h], [x, y + h * (1 - slope * 0.4)]]
/** Fixed variety, so a shape looks the same on every page and in every export. */
const vary = (i: number) => (Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1
const amount = (i: number) => Math.abs(vary(i))

export function Motif({ id, w, h, main, rest, accent, lead = 0, count, mirror, on = '#FFFFFF', seed = 0, extra = 0, fade }: {
  id: string
  w: number
  h: number
  main: string
  rest: string
  accent: string
  lead?: number
  count?: number
  mirror?: boolean
  /** The ground behind, used for the softer shades. */
  on?: string
  seed?: number
  extra?: number
  /** Strength, as a percentage. */
  fade?: number
}) {
  const spec = motifById(id)
  const n = Math.round(Math.min(spec.count?.[2] ?? 1, Math.max(spec.count?.[0] ?? 1, count || spec.count?.[1] || 1)))
  const at = lead > 0 ? Math.min(lead, n) - 1 : Math.floor(n * 0.6)
  const g = Math.min(w, h)
  const shape = (points: P[], fill: string, key?: number | string, extra?: { opacity?: number; stroke?: string; width?: number }) => (
    <polygon key={key} points={pts(points)} fill={extra?.stroke ? 'none' : fill} stroke={extra?.stroke} strokeWidth={extra?.width} strokeLinejoin="miter" opacity={extra?.opacity} />
  )
  const face = (x0: number, x1: number, top0: number, top1: number, floors: number, fill: (i: number) => string, key: string) => {
    // Floor lines run from a steep head to a flat ground line, so the storeys ease as they come down.
    const line = (t: number): [number, number] => [top0 + (h - top0) * t, top1 + (h - top1) * t]
    return Array.from({ length: floors }, (_, i) => {
      const a = line(i / floors)
      const b = line((i + 0.72) / floors)
      return shape([[x0, a[0]], [x1, a[1]], [x1, b[1]], [x0, b[0]]], fill(i), `${key}${i}`)
    })
  }

  const draw = (): ReactNode => {
    const art = ART[spec.id]
    if (art) return art({ w, h, g, n, at, lead, main, rest, accent, on, seed, extra })
    switch (spec.id) {
      case 'window': return shape(pane(0, 0, w, h), main)
      case 'frame': {
        const t = g * 0.05
        return shape(pane(t, t * 1.6, w - t * 2, h - t * 3.2), main, 0, { stroke: main, width: t })
      }
      case 'shadow': return <>{shape(pane(w * 0.18, h * 0.16, w * 0.82, h * 0.84), rest)}{shape(pane(0, 0, w * 0.82, h * 0.84), main)}</>
      case 'windows': {
        const across = w >= h
        const step = (across ? w : h) / n
        return Array.from({ length: n }, (_, i) => shape(across ? lean(i * step, 0, step * 0.8, h) : lean(0, i * step, w, step * 0.8), i === at ? accent : main, i))
      }
      case 'storeys': return face(0, w, 0, h * 0.42, n, (i) => (i === at ? accent : main), 'f')
      case 'corner': {
        // The front corner of the logo stays in view while the wings run off the page.
        const k = Math.max(w / 74, h / 88)
        const [x, y] = [Math.min(0, Math.max(w - LOGO_W * k, w * 0.42 - 80.45 * k)), h - LOGO_H * k]
        return <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(4)})`}>{LOGO_PIECES.map((d, i) => <path key={i} d={d} fill={i === 20 + (lead > 0 ? (lead - 1) % 4 : 2) ? accent : i >= 16 && i < 20 ? rest : main} />)}</g>
      }
      case 'steps': {
        const step = w / n
        const floor = Math.min(step * 0.62, h / n)
        return Array.from({ length: n }, (_, i) => {
          const tall = (h * (i + 1)) / n
          const lit = i === (lead ? at : n - 1)
          const colour = lit ? accent : i % 2 ? rest : main
          const floors = Math.max(1, Math.floor(tall / floor))
          const [x, y] = [i * step, h - tall]
          return (
            <g key={i}>
              <rect x={x} y={y} width={step * 0.94} height={tall} fill={colour} />
              <path d={Array.from({ length: floors }, (_, f) => box(x + step * 0.1, y + f * floor + floor * 0.26, step * 0.42, floor * 0.54) + box(x + step * 0.58, y + f * floor + floor * 0.26, step * 0.24, floor * 0.54)).join('')} fill={mix(colour, on, 0.6)} />
              <path d={line([x + step * 0.04, y - floor * 0.2], [x + step * 0.9, y - floor * 0.2]) + Array.from({ length: 8 }, (_, k) => line([x + step * (0.04 + k * 0.123), y - floor * 0.2], [x + step * (0.04 + k * 0.123), y])).join('')} fill="none" stroke={colour} strokeWidth={Math.max(1, floor * 0.03)} />
            </g>
          )
        })
      }
      case 'balconies': {
        const step = h / n
        const bays = Math.max(2, Math.round(w / (step * 1.5)))
        const bw = w / bays
        const thin = Math.max(1, step * 0.022)
        return Array.from({ length: n }, (_, i) => {
          const y = i * step
          const from = Math.round([0, 1, 0, 2][i % 4] * bw * 0.4)
          const lit = i === at
          const colour = lit ? accent : i % 2 ? rest : main
          const long = w - from - [0.5, 0, 0.9, 0.2][i % 4] * bw * 0.6
          const rails = Math.floor(long / (step * 0.12))
          return (
            <g key={i}>
              <path d={Array.from({ length: bays }, (_, b) => box(b * bw + bw * 0.08, y + step * 0.06, bw * 0.84, step * 0.66)).join('')} fill={mix(rest, on, lit ? 0.35 : 0.62)} />
              <path d={Array.from({ length: bays }, (_, b) => line([b * bw + bw * 0.5, y + step * 0.06], [b * bw + bw * 0.5, y + step * 0.72])).join('')} fill="none" stroke={on} strokeWidth={thin * 2} />
              <path d={Array.from({ length: rails + 1 }, (_, k) => line([from + (k * long) / rails, y + step * 0.4], [from + (k * long) / rails, y + step * 0.74])).join('')} fill="none" stroke={colour} strokeWidth={thin} />
              <rect x={from} y={y + step * 0.37} width={long} height={step * 0.04} fill={colour} />
              <rect x={from} y={y + step * 0.73} width={long} height={step * 0.17} fill={colour} />
            </g>
          )
        })
      }
      case 'blocks': {
        // One street grid at one scale. A wider page shows more of the city.
        const cell = g / n
        const cols = Math.ceil(w / cell) + 1
        const rows = Math.ceil(h / cell) + 3
        const pick: [number, number] = lead > 0 ? [(lead - 1) % cols, 1 + Math.floor((lead - 1) / cols)] : [Math.floor(cols * 0.55), Math.floor(rows / 2)]
        const at2 = (x: number, y: number): P => [x * cell, y * cell + x * cell * 0.1 - cell]
        const flat = (x: number, y: number, dx: number, dy: number) => { const q = [at2(x, y), at2(x + dx, y), at2(x + dx, y + dy), at2(x, y + dy)]; return `${line(...q)}Z` }
        return Array.from({ length: cols * rows }, (_, i) => {
          const [c, r] = [i % cols, Math.floor(i / cols)]
          const lit = c === pick[0] && r === pick[1]
          const kind = amount(i + 4 + seed * 17)
          const colour = lit ? accent : kind > 0.62 ? rest : main
          const inner = mix(colour, on, 0.45)
          const split = amount(i + 40 + seed) > 0.55
          const parts = split ? flat(c + 0.02, r + 0.02, 0.4, 0.84) + flat(c + 0.48, r + 0.02, 0.4, 0.84) : flat(c + 0.02, r + 0.02, 0.86, 0.84)
          const homes = kind > 0.9 && !lit ? '' : [0, 1, 2].flatMap((k) => [0.1, 0.52].map((y, j) => flat(c + 0.08 + k * 0.27 + (split && k ? 0.03 : 0), r + y + amount(i * 3 + k + j) * 0.05, 0.16, 0.2 + amount(i + k * 5 + j) * 0.05))).join('')
          return <g key={i}><path d={parts} fill={colour} /><path d={homes} fill={inner} /></g>
        })
      }
      case 'louvres': {
        const step = w / n
        return Array.from({ length: n }, (_, i) => <rect key={i} x={i * step} y={0} width={step * (0.14 + (0.72 * i) / n)} height={h} fill={i === at && lead ? accent : main} />)
      }
      case 'lights': {
        const cols = Math.max(3, Math.round(Math.sqrt((60 * w) / h)))
        const rows = Math.max(3, Math.round((cols * h) / w / 0.92))
        const cw = w / cols
        const ch = h / rows
        const total = cols * rows
        const lit = new Set<number>()
        for (let i = 1; lit.size < Math.min(n, total) && i < 4000; i += 1) lit.add(Math.floor(amount(i * 3 + 5) * total))
        return Array.from({ length: total }, (_, i) => shape(lean((i % cols) * cw + cw * 0.1, Math.floor(i / cols) * ch + ch * 0.1, cw * 0.8, ch * 0.8), lit.has(i) ? accent : main, i, lit.has(i) ? undefined : { opacity: 0.55 + amount(i) * 0.45 }))
      }
      case 'parcels': {
        // Two double rows of lots with a road between them, drawn past the edges and cropped.
        const u = g / 3.4
        const map = (x: number, y: number): P => [w * 0.1 + x * u * 0.98 + y * u * 0.24, h * 0.36 - x * u * 0.42 + y * u * 0.92]
        const cols = Math.ceil((w * 1.5) / u) + 4 + Math.ceil(h / u / 3)
        const out: ReactNode[] = []
        const pick = lead > 0 ? lead : Math.max(2, Math.round((w * 0.52) / u))
        for (let row = -3; row < Math.ceil((h * 1.8) / u) + 3; row += 1) {
          const y = row * 1.05 + Math.floor(row / 2) * 0.5
          for (let col = -4; col < cols; col += 1) {
            const lit = col === pick && row >= 0 && row <= 1
            const tone = lit ? accent : amount(col * 7 + row * 13 + 90) > 0.62 ? rest : main
            out.push(shape([map(col, y), map(col + 0.93, y), map(col + 0.93, y + 0.98), map(col, y + 0.98)], tone, `${row}.${col}`))
            // A home on each lot, set back from its street.
            const front = row % 2 ? y + 0.2 : y + 0.24
            const [a, b] = [col + 0.16 + amount(col + row * 5) * 0.08, front + amount(col * 3 + row) * 0.05]
            const home = [[a, b], [a + 0.56, b], [a + 0.56, b + 0.3], [a + 0.34, b + 0.3], [a + 0.34, b + 0.52], [a, b + 0.52]].map(([p, q]) => map(p, q))
            out.push(shape(home, mix(tone, on, 0.5), `${row}.${col}h`))
          }
        }
        return out
      }
      case 'divide': {
        const wide = w >= h
        const a: [number, number, number, number] = wide ? [0, 0, w * 0.44, h] : [0, 0, w, h * 0.44]
        const b: [number, number, number, number] = wide ? [w * 0.54, 0, w * 0.46, h] : [0, h * 0.54, w, h * 0.46]
        const cell = (i: number) => {
          const col = i % 2
          const row = Math.floor(i / 2)
          const [x, y, bw, bh] = b
          const split = [0.44, 0.58, 0.5][row]
          const gap = g * 0.02
          const x0 = x + (col ? bw * split + gap / 2 : 0)
          const x1 = x + (col ? bw : bw * split - gap / 2)
          const [y0, y1] = [y + (bh * row) / 3, y + (bh * (row + 1)) / 3 - gap]
          const tone = i === (lead ? Math.min(5, lead - 1) : 3) ? accent : i % 3 === 0 ? rest : main
          const s = Math.min(x1 - x0, y1 - y0)
          const [hx, hy] = [x0 + (x1 - x0) * 0.2, y0 + (y1 - y0) * 0.2]
          return (
            <g key={`d${i}`}>
              {shape([[x0, y0], [x1, y0 + gap * (col ? 1 : 0.5)], [x1, y1], [x0, y1]], tone)}
              <path d={box(hx, hy, s * 0.62, s * 0.34) + box(hx + s * 0.3, hy + s * 0.34, s * 0.32, s * 0.24)} fill={mix(tone, on, 0.55)} />
            </g>
          )
        }
        return <>{shape([[a[0], a[1] + a[3] * 0.05], [a[2], a[1]], [a[2], a[3] * 0.94], [a[0] + a[2] * 0.03, a[3]]], main)}<path d={[0.26, 0.5, 0.74].map((t) => line([a[2] * 0.08, a[3] * (t + 0.03)], [a[2] * 0.92, a[3] * t])).join('') + line([a[2] * 0.52, a[3] * 0.1], [a[2] * 0.5, a[3] * 0.9])} fill="none" stroke={mix(main, on, 0.6)} strokeWidth={Math.max(1.5, g * 0.008)} strokeDasharray={`${g * 0.03} ${g * 0.022}`} />{Array.from({ length: 6 }, (_, i) => cell(i))}</>
      }
      case 'route': {
        const wide = w >= h
        const s = Math.min(wide ? h : w, (wide ? w : h) / (n * 1.5))
        const pos = (i: number): P => (wide ? [((w - s) * i) / (n - 1 || 1), (h - s) / 2] : [(w - s) / 2, ((h - s) * i) / (n - 1 || 1)])
        const [a, b] = [pos(0), pos(n - 1)]
        return <><line x1={a[0] + s / 2} y1={a[1] + s / 2} x2={b[0] + s / 2} y2={b[1] + s / 2} stroke={rest} strokeWidth={Math.max(2, s * 0.07)} />{Array.from({ length: n }, (_, i) => shape(lean(...pos(i), s, s), i === (lead ? at : n - 1) ? accent : main, i))}</>
      }
      case 'pegs': {
        const l = g * 0.2
        const t = Math.max(2, g * 0.022)
        const corner = (x: number, y: number, dx: number, dy: number, key: number) => <path key={key} d={`M${x + dx * l} ${y}H${x}V${y + dy * l}`} fill="none" stroke={key === 2 ? accent : main} strokeWidth={t} />
        const m = t / 2
        return <>{corner(m, m, 1, 1, 0)}{corner(w - m, m, -1, 1, 1)}{corner(w - m, h - m, -1, -1, 2)}{corner(m, h - m, 1, -1, 3)}<path d={`M${w / 2 - l / 2} ${h / 2}h${l}M${w / 2} ${h / 2 - l / 2}v${l}`} fill="none" stroke={rest} strokeWidth={t} /></>
      }
      case 'blades': return Array.from({ length: n }, (_, i) => {
        const step = h / (n + 1.2)
        const y = i * step
        return shape([[0, y], [w, y + step * 1.5], [w, y + step * 1.5 + step * 0.32], [0, y + step * 0.72]], i === at ? accent : i % 2 ? rest : main, i)
      })
      case 'horizon': {
        let y = 0
        const weights = Array.from({ length: n }, (_, i) => (i + 1) ** 1.35)
        const total = weights.reduce((sum, item) => sum + item, 0)
        return weights.map((item, i) => {
          const band = (h * item) / total
          const from = y
          y += band
          return shape([[0, from], [w, from + band * 0.16], [w, from + band * 0.86], [0, from + band * 0.76]], i === at ? accent : i % 2 ? rest : main, i)
        })
      }
      case 'progress': {
        const step = w / n
        const done = lead > 0 ? lead : Math.ceil(n / 2)
        const t = Math.max(1.5, step * 0.035)
        return Array.from({ length: n }, (_, i) => {
          const box = lean(i * step + t, t, step * 0.78, h - t * 2, 0.2)
          if (i < done - 1) return shape(box, main, i)
          if (i > done - 1) return shape(box, main, i, { stroke: main, width: t })
          const bars = 7
          return (
            <g key={i}>
              <clipPath id={`pw${i}${Math.round(w)}`}><polygon points={pts(box)} /></clipPath>
              <g clipPath={`url(#pw${i}${Math.round(w)})`}>
                {Array.from({ length: bars }, (_, k) => <rect key={k} x={i * step} y={(h * k) / bars} width={step} height={h / bars / 2} fill={accent} />)}
              </g>
              {shape(box, accent, 'o', { stroke: accent, width: t })}
            </g>
          )
        })
      }
      case 'pattern': {
        const cw = g / n
        const ch = cw * 0.9
        const cols = Math.ceil(w / cw) + 1
        const rows = Math.ceil(h / ch) + 1
        return Array.from({ length: rows * cols }, (_, i) => {
          const r = Math.floor(i / cols)
          const c = i % cols
          const pick = r === Math.floor(rows / 2) && c === Math.floor(cols / 2)
          return shape(pane((c - (r % 2) / 2) * cw + cw * 0.2, r * ch + ch * 0.1, cw * 0.58, ch * 0.62), pick ? accent : main, i)
        })
      }
    }
  }
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: 'block', overflow: 'hidden', transform: mirror ? 'scaleX(-1)' : undefined, opacity: fade && fade < 100 ? fade / 100 : undefined }} aria-hidden="true">
      {draw()}
    </svg>
  )
}

export const PHOTO_SHAPES: { id: string; label: string }[] = [
  { id: 'square', label: 'Straight' },
  { id: 'window', label: 'Window' },
  { id: 'window-flip', label: 'Window, turned' },
  { id: 'slant', label: 'Sloped foot' },
  { id: 'slant-top', label: 'Sloped head' },
  { id: 'lot', label: 'Lot' },
  { id: 'step', label: 'Step' },
  { id: 'panes', label: 'Three windows' },
  { id: 'storeys', label: 'Storeys' },
  { id: 'terrace', label: 'Terrace' },
]

/** The outline a photo is cropped to, in page pixels. */
export function photoClip(shape: string | undefined, w: number, h: number): string | undefined {
  if (!shape || shape === 'square') return undefined
  const poly = (...shapes: P[][]) => `path("${shapes.map((points) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`).join('')}")`
  const flip = (points: P[]): P[] => points.map(([x, y]) => [w - x, y])
  const cut = Math.min(h * 0.22, w * 0.3)
  switch (shape) {
    case 'window': return poly(pane(0, 0, w, h))
    case 'window-flip': return poly(flip(pane(0, 0, w, h)))
    case 'slant': return poly([[0, 0], [w, 0], [w, h], [0, h - cut]])
    case 'slant-top': return poly([[0, 0], [w, cut], [w, h], [0, h]])
    case 'lot': return poly([[w * 0.03, h * 0.07], [w, 0], [w * 0.95, h * 0.94], [0, h]])
    case 'step': return poly([[0, h * 0.24], [w * 0.36, h * 0.24], [w * 0.36, 0], [w, 0], [w, h * 0.78], [w * 0.68, h * 0.78], [w * 0.68, h], [0, h]])
    case 'panes': return w >= h
      ? poly(...[0, 1, 2].map((i) => lean((i * w) / 3 + (i ? w * 0.01 : 0), 0, w / 3 - w * 0.02, h, 0.2)))
      : poly(...[0, 1, 2].map((i) => lean(0, (i * h) / 3, w, h / 3 - h * 0.02, 0.3)))
    case 'storeys': return poly(...Array.from({ length: 4 }, (_, i): P[] => {
      const left = (t: number) => h * t
      const right = (t: number) => h * 0.3 + h * 0.7 * t
      return [[0, left(i / 4)], [w, right(i / 4)], [w, right((i + 0.86) / 4)], [0, left((i + 0.86) / 4)]]
    }))
    case 'terrace': return poly(...[0, 1, 2, 3].map((i): P[] => [[(i * w) / 4, h * (0.36 - i * 0.12)], [((i + 1) * w) / 4 - w * 0.015, h * (0.36 - i * 0.12)], [((i + 1) * w) / 4 - w * 0.015, h], [(i * w) / 4, h]]))
  }
  return undefined
}
