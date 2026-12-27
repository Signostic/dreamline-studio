import type { ReactNode } from 'react'

/**
 * Brand shapes. Every one grows from the logo: the four-sided window, the way its storeys
 * ease to flat at the ground, and the lots seen from above. Square corners, flat colour, no pitched roofs.
 */

export type MotifId =
  | 'window' | 'windows' | 'pair' | 'frame' | 'shadow' | 'storeys' | 'corner' | 'skyline' | 'steps' | 'balconies' | 'louvres' | 'lights'
  | 'parcels' | 'divide' | 'street' | 'blocks' | 'contours' | 'route' | 'pegs' | 'plan' | 'blades' | 'horizon' | 'door' | 'progress' | 'pattern' | 'towers'

export const MOTIFS: { id: MotifId; label: string; group: 'Window' | 'Building' | 'Land' | 'Pattern'; count?: [number, number, number]; about: string }[] = [
  { id: 'window', label: 'Window', group: 'Window', about: 'The logo window on its own, large' },
  { id: 'windows', label: 'Row of windows', group: 'Window', count: [2, 5, 12], about: 'One window lit in a row' },
  { id: 'pair', label: 'Crossed windows', group: 'Window', about: 'Two windows that share a corner' },
  { id: 'frame', label: 'Window frame', group: 'Window', about: 'The window as an outline' },
  { id: 'shadow', label: 'Window and shadow', group: 'Window', about: 'The window and the ground it covers' },
  { id: 'door', label: 'Open door', group: 'Window', about: 'A doorway with the light on' },
  { id: 'progress', label: 'Progress windows', group: 'Window', count: [2, 5, 10], about: 'Solid is done, striped is under way, empty is to come' },
  { id: 'storeys', label: 'Storeys', group: 'Building', count: [2, 5, 14], about: 'Floors that ease to flat, as they do in the logo' },
  { id: 'corner', label: 'Building corner', group: 'Building', count: [3, 5, 9], about: 'The logo building, cropped large' },
  { id: 'towers', label: 'Two towers', group: 'Building', count: [4, 9, 16], about: 'Two towers side by side' },
  { id: 'skyline', label: 'Skyline', group: 'Building', count: [4, 9, 16], about: 'A run of buildings along the ground' },
  { id: 'steps', label: 'Terrace steps', group: 'Building', count: [3, 6, 12], about: 'Blocks that step up a hill' },
  { id: 'balconies', label: 'Balconies', group: 'Building', count: [4, 8, 16], about: 'Slabs that shift from floor to floor' },
  { id: 'louvres', label: 'Louvres', group: 'Building', count: [6, 14, 30], about: 'Sun shades that open across the page' },
  { id: 'lights', label: 'Lights on', group: 'Building', count: [1, 7, 60], about: 'A wall of windows, some with the lights on' },
  { id: 'parcels', label: 'Lots from above', group: 'Land', count: [3, 7, 10], about: 'Two streets of lots with one that leads' },
  { id: 'divide', label: 'Land divides', group: 'Land', about: 'One block becomes six lots' },
  { id: 'street', label: 'Street of lots', group: 'Land', count: [3, 6, 12], about: 'Lots of different widths along a road' },
  { id: 'blocks', label: 'City blocks', group: 'Land', count: [3, 6, 10], about: 'A street map with one block that leads' },
  { id: 'contours', label: 'Site contours', group: 'Land', count: [3, 7, 14], about: 'The rise of the land, drawn square' },
  { id: 'route', label: 'Route', group: 'Land', count: [2, 5, 9], about: 'Stops from land to keys' },
  { id: 'pegs', label: 'Survey pegs', group: 'Land', about: 'The four corners of a site' },
  { id: 'plan', label: 'Floor plan', group: 'Land', about: 'Rooms drawn as walls' },
  { id: 'blades', label: 'Roof blades', group: 'Pattern', count: [2, 5, 12], about: 'The band at the top of the logo, repeated' },
  { id: 'horizon', label: 'Horizon', group: 'Pattern', count: [2, 5, 9], about: 'Bands of dusk in flat colour' },
  { id: 'pattern', label: 'Window pattern', group: 'Pattern', count: [3, 6, 14], about: 'Small windows across a page' },
]

export const motifById = (id: string | undefined) => MOTIFS.find((item) => item.id === id) ?? MOTIFS[0]

type P = [number, number]
const pts = (points: P[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
/** The logo window, point for point, inside a box. */
const pane = (x: number, y: number, w: number, h: number): P[] => [[x, y], [x + w, y + h * 0.6246], [x + w, y + h], [x, y + h * 0.5187]]
/** A calmer window for small sizes. */
const lean = (x: number, y: number, w: number, h: number, slope = 0.28): P[] => [[x, y], [x + w, y + h * slope], [x + w, y + h], [x, y + h * (1 - slope * 0.4)]]
/** Fixed variety, so a shape looks the same on every page and in every export. */
const vary = (i: number) => (Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1
const amount = (i: number) => Math.abs(vary(i))

export function Motif({ id, w, h, main, rest, accent, lead = 0, count, mirror }: {
  id: string
  w: number
  h: number
  main: string
  rest: string
  accent: string
  lead?: number
  count?: number
  mirror?: boolean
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
    switch (spec.id) {
      case 'window': return shape(pane(0, 0, w, h), main)
      case 'frame': {
        const t = g * 0.05
        return shape(pane(t, t * 1.6, w - t * 2, h - t * 3.2), main, 0, { stroke: main, width: t })
      }
      case 'shadow': return <>{shape(pane(w * 0.18, h * 0.16, w * 0.82, h * 0.84), rest)}{shape(pane(0, 0, w * 0.82, h * 0.84), main)}</>
      case 'pair': return <>{shape(pane(0, 0, w * 0.66, h * 0.78), main)}{shape(pane(w * 0.34, h * 0.22, w * 0.66, h * 0.78), rest)}{shape(pane(w * 0.34, h * 0.4, w * 0.32, h * 0.3), accent)}</>
      case 'windows': {
        const across = w >= h
        const step = (across ? w : h) / n
        return Array.from({ length: n }, (_, i) => shape(across ? lean(i * step, 0, step * 0.8, h) : lean(0, i * step, w, step * 0.8), i === at ? accent : main, i))
      }
      case 'storeys': return face(0, w, 0, h * 0.42, n, (i) => (i === at ? accent : main), 'f')
      case 'corner': {
        const x = w * 0.36
        const thick = h * 0.13
        return (
          <>
            {shape([[x, 0], [w, h * 0.36], [w, h * 0.36 + thick * 0.62], [x, thick]], rest, 'r1')}
            {shape([[x, 0], [0, h * 0.24], [0, h * 0.24 + thick * 0.7], [x, thick]], rest, 'r2')}
            {face(w * 0.02, x - w * 0.025, h * 0.4, h * 0.2, n, () => main, 'l')}
            {face(x + w * 0.025, w * 0.8, h * 0.2, h * 0.42, n, (i) => (i === at ? accent : main), 'c')}
            {face(w * 0.84, w, h * 0.45, h * 0.53, n, () => main, 'e')}
          </>
        )
      }
      case 'towers': return <>{face(0, w * 0.44, h * 0.3, 0, n, (i) => (i === at ? accent : main), 'a')}{face(w * 0.54, w, h * 0.16, h * 0.42, Math.max(3, n - 1), () => rest, 'b')}</>
      case 'skyline': {
        const step = w / n
        return Array.from({ length: n }, (_, i) => {
          const tall = h * (0.3 + amount(i + 3) * 0.66)
          const cut = Math.min(step * 0.34, tall * 0.3) * (i % 2 ? -1 : 1)
          const a = h - tall + Math.max(0, cut)
          const b = h - tall + Math.max(0, -cut)
          return shape([[i * step, a], [(i + 0.86) * step, b], [(i + 0.86) * step, h], [i * step, h]], i === at ? accent : i % 3 === 1 ? rest : main, i)
        })
      }
      case 'steps': {
        const step = w / n
        return Array.from({ length: n }, (_, i) => <rect key={i} x={i * step} y={h - (h * (i + 1)) / n} width={step * 0.92} height={(h * (i + 1)) / n} fill={i === (lead ? at : n - 1) ? accent : i % 2 ? rest : main} />)
      }
      case 'balconies': {
        const step = h / n
        return Array.from({ length: n }, (_, i) => {
          const from = [0, 0.16, 0.06, 0.24][i % 4] * w
          return <rect key={i} x={from} y={i * step} width={w * [0.72, 0.84, 0.78, 0.7][i % 4]} height={step * 0.52} fill={i === at ? accent : i % 2 ? rest : main} />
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
        const cols = Math.ceil((w * 1.5) / u) + 4
        const out: ReactNode[] = []
        const pick = lead > 0 ? lead : Math.max(2, Math.round((w * 0.52) / u))
        for (let row = -3; row < Math.ceil((h * 1.8) / u) + 3; row += 1) {
          const y = row * 1.05 + Math.floor(row / 2) * 0.5
          for (let col = -4; col < cols; col += 1) {
            const on = col === pick && row >= 0 && row <= 1
            out.push(shape([map(col, y), map(col + 0.93, y), map(col + 0.93, y + 0.98), map(col, y + 0.98)], on ? accent : amount(col * 7 + row * 13 + 90) > 0.62 ? rest : main, `${row}.${col}`))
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
          return shape([[x0, y + (bh * row) / 3], [x1, y + (bh * row) / 3 + gap * (col ? 1 : 0.5)], [x1, y + (bh * (row + 1)) / 3 - gap], [x0, y + (bh * (row + 1)) / 3 - gap]], i === (lead ? Math.min(5, lead - 1) : 3) ? accent : i % 3 === 0 ? rest : main, `d${i}`)
        }
        return <>{shape([[a[0], a[1] + a[3] * 0.05], [a[2], a[1]], [a[2], a[3] * 0.94], [a[0] + a[2] * 0.03, a[3]]], main)}{Array.from({ length: 6 }, (_, i) => cell(i))}</>
      }
      case 'street': {
        const widths = Array.from({ length: n }, (_, i) => 0.7 + amount(i + 8) * 0.9)
        const total = widths.reduce((sum, item) => sum + item, 0)
        let x = 0
        return (
          <>
            {widths.map((item, i) => {
              const width = (w * item) / total
              const from = x
              x += width
              const top = h * 0.16 * amount(i + 20)
              const nextTop = h * 0.16 * amount(i + 21)
              return shape([[from, top], [from + width - g * 0.02, nextTop], [from + width - g * 0.02, h * 0.8], [from, h * 0.8]], i === at ? accent : i % 3 === 2 ? rest : main, i)
            })}
            <rect x={0} y={h * 0.88} width={w} height={h * 0.12} fill={rest} />
          </>
        )
      }
      case 'blocks': {
        const cols = n
        const rows = Math.max(2, Math.round((n * h) / w))
        const cw = w / cols
        const ch = h / rows
        const pick = lead > 0 ? lead - 1 : Math.floor(cols * 0.6) + cols * Math.floor(rows / 2)
        return Array.from({ length: cols * rows }, (_, i) => {
          const c = i % cols
          const r = Math.floor(i / cols)
          const cut = amount(i + 40) > 0.6
          const shift = c * ch * 0.1 - (cols * ch * 0.1) / 2
          const box: P[] = [[c * cw, r * ch + shift], [(c + (cut ? 0.44 : 0.88)) * cw, r * ch + shift + ch * 0.08], [(c + (cut ? 0.44 : 0.88)) * cw, (r + 0.84) * ch + shift + ch * 0.08], [c * cw, (r + 0.84) * ch + shift]]
          return shape(box, i === pick ? accent : amount(i + 4) > 0.55 ? rest : main, i)
        })
      }
      case 'contours': return Array.from({ length: n }, (_, i) => {
        const t = i / n
        const x = w * 0.46 * t
        const y = h * 0.42 * t
        const wob = (k: number) => (amount(k + i * 0.02) - 0.5) * g * 0.14 * (1 - t)
        const x1 = w * (1 - 0.34 * t)
        const y1 = h * (1 - 0.4 * t)
        return shape([[x, y + wob(1) + g * 0.07], [w * 0.5 + wob(2), y], [x1, y + g * 0.1 + wob(3)], [x1 - g * 0.02, y1 - g * 0.08], [w * 0.58 + wob(4), y1], [x + g * 0.03, y1 - g * 0.1]], main, i, { stroke: i === n - 1 ? accent : i % 3 === 0 ? main : rest, width: Math.max(1.5, g * (i === n - 1 ? 0.018 : 0.007)) })
      })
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
      case 'plan': {
        const t = Math.max(3, g * 0.03)
        const m = t / 2
        return <><rect x={w * 0.56} y={h * 0.5} width={w * 0.44 - t} height={h * 0.5 - t} fill={accent} /><path d={`M${m} ${m}H${w - m}V${h - m}H${m}ZM${w * 0.56} ${m}V${h * 0.3}M${w * 0.56} ${h * 0.42}V${h - m}M${w * 0.56} ${h * 0.5}H${w - m}M${m} ${h * 0.62}H${w * 0.2}M${w * 0.34} ${h * 0.62}H${w * 0.56}M${w * 0.28} ${h * 0.62}V${h - m}`} fill="none" stroke={main} strokeWidth={t} /></>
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
      case 'door': return <><rect x={w * 0.28} y={0} width={w * 0.34} height={h * 0.66} fill={accent} />{shape([[w * 0.62, 0], [w * 0.84, h * 0.1], [w * 0.84, h * 0.8], [w * 0.62, h * 0.66]], main)}{shape([[w * 0.28, h * 0.66], [w * 0.62, h * 0.66], [w * 0.5, h], [0, h]], rest)}</>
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
        const cw = w / n
        const ch = cw * 0.9
        const rows = Math.ceil(h / ch) + 1
        return Array.from({ length: rows * (n + 1) }, (_, i) => {
          const r = Math.floor(i / (n + 1))
          const c = i % (n + 1)
          const pick = r === Math.floor(rows / 2) && c === Math.floor(n / 2)
          return shape(pane((c - (r % 2) / 2) * cw + cw * 0.2, r * ch + ch * 0.1, cw * 0.58, ch * 0.62), pick ? accent : main, i)
        })
      }
    }
  }
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: 'block', overflow: 'hidden', transform: mirror ? 'scaleX(-1)' : undefined }} aria-hidden="true">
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
