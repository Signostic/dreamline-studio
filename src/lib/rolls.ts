import type { Piece, Scene } from './scene'

/**
 * Moves the lead from one figure, bar or row to the next, and hands it to whatever the pointer is over.
 * Colours, size and strength are worked out for a moment in time, so a video gives the same frames every time.
 */
type Box = { x: number; y: number; w: number; h: number }
type Group = { id: string; n: number; lead: number; boxes: Box[]; pieces: Piece[] }
export type Roll = {
  /** Sets how every piece looks at this moment. */
  at: (t: number) => void
  /** Tells the page where the pointer is, in page pixels. */
  point: (x?: number, y?: number) => void
  /** Moves on by a slice of time. Returns true while something is still changing. */
  step: (seconds: number) => boolean
}

const smooth = (n: number) => { const p = Math.min(1, Math.max(0, n)); return p * p * (3 - 2 * p) }

const read = new Map<string, [number, number, number, number]>()
function channels(colour: string): [number, number, number, number] {
  const known = read.get(colour)
  if (known) return known
  const hex = colour.match(/^#(..)(..)(..)$/)
  const list = hex ? hex.slice(1).map((part) => Number.parseInt(part, 16)) : (colour.match(/[\d.]+/g) ?? []).map(Number)
  const out: [number, number, number, number] = [list[0] ?? 0, list[1] ?? 0, list[2] ?? 0, list[3] ?? 1]
  read.set(colour, out)
  return out
}
function mix(from: string, to: string, p: number): string {
  if (p <= 0) return from
  if (p >= 1) return to
  const [a, b] = [[...channels(from)], [...channels(to)]]
  // A colour that starts from nothing keeps its own hue as it appears.
  if (a[3] === 0) a.splice(0, 3, ...b.slice(0, 3))
  if (b[3] === 0) b.splice(0, 3, ...a.slice(0, 3))
  const c = a.map((value, i) => value + (b[i] - value) * p)
  return `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${c[3].toFixed(3)})`
}

export function rollsOf(scene: Scene, style: string, span: [number, number] | undefined, every: number): Roll | undefined {
  const groups = new Map<string, Group>()
  for (const piece of scene.pieces) {
    if (!piece.item) continue
    const { g, i, lead } = piece.item
    const group = groups.get(g) ?? { id: g, n: 0, lead: -1, boxes: [], pieces: [] }
    groups.set(g, group)
    group.n = Math.max(group.n, i + 1)
    if (lead) group.lead = i
    group.pieces.push(piece)
    const box = group.boxes[i]
    const [x, y] = [Math.min(piece.x, box?.x ?? Infinity), Math.min(piece.y, box?.y ?? Infinity)]
    group.boxes[i] = { x, y, w: Math.max(piece.x + piece.w, box ? box.x + box.w : 0) - x, h: Math.max(piece.y + piece.h, box ? box.y + box.h : 0) - y }
  }
  const sets = [...groups.values()].filter((group) => group.n > 1)
  if (sets.length === 0) return undefined
  // One set at a time takes turns, or the page would never sit still. The largest is the one people look at.
  const area = (group: Group) => group.boxes.reduce((sum, box) => sum + (box ? box.w * box.h : 0), 0)
  const main = [...sets].sort((a, b) => area(b) - area(a))[0]
  const stops = main.lead >= 0 ? main.n : main.n + 1
  const room = span ? span[1] - span[0] : 0
  const rounds = Math.max(1, Math.floor(room / (stops * every)))
  const dwell = room / (stops * rounds + (main.lead >= 0 ? 0.4 : 0))
  const moves = room > 1 && dwell > 0.28
  const change = Math.min(0.45, dwell * 0.6)
  /** Which one leads at a stop. Minus one is nobody. */
  const who = (k: number) => (main.lead >= 0 ? (main.lead + (k % main.n)) % main.n : k % stops === 0 ? -1 : (k % stops) - 1)
  const lift = Math.min(scene.width, scene.height) * 0.014

  const over = new Map<string, { weights: number[]; mix: number }>()
  let held: { id: string; i: number } | undefined

  return {
    at(t) {
      for (const group of sets) {
        const weights = Array.from({ length: group.n }, (_, i): number => (i === group.lead ? 1 : 0))
        let busy = 0
        if (group === main && moves && span && t > span[0] && t < span[1]) {
          const past = t - span[0]
          const k = Math.min(stops * rounds, Math.floor(past / dwell))
          // The first stop is the lead itself, so the first change comes after one wait.
          const p: number = k === 0 ? 1 : smooth((past - k * dwell) / change)
          for (let i = 0; i < group.n; i += 1) weights[i] = (who(k) === i ? p : 0) + (k > 0 && who(k - 1) === i ? 1 - p : 0)
          busy = Math.min(smooth((past - dwell) / change), smooth((span[1] - t) / 0.3), smooth((stops * rounds * dwell + change - past) / change))
        }
        const hand = over.get(group.id)
        if (hand) for (let i = 0; i < group.n; i += 1) weights[i] += ((hand.weights[i] ?? 0) - weights[i]) * hand.mix
        busy = Math.max(busy, hand?.mix ?? 0)
        for (const piece of group.pieces) {
          const { i, lead, on, off, thick } = piece.item!
          const w = weights[i]
          if (busy < 0.001 && w === (lead ? 1 : 0)) { piece.live = undefined; continue }
          const box = group.boxes[i]
          piece.live = {
            fill: on && off ? mix(off, on, w) : undefined,
            h: thick ? thick[1] + (thick[0] - thick[1]) * w : undefined,
            scale: style === 'grow' ? 1 + 0.07 * w * busy : 1,
            x: box.x,
            y: box.y + box.h / 2,
            dy: style === 'lift' ? -lift * w * busy : 0,
            alpha: style === 'dim' ? 1 - 0.68 * (1 - w) * busy : 1,
          }
        }
      }
    },
    point(x, y) {
      held = undefined
      if (x === undefined || y === undefined) return
      let best = Infinity
      for (const group of sets) {
        group.boxes.forEach((box, i) => {
          if (!box) return
          // A small margin, so a thin bar is easy to land on.
          const near = Math.max(8, Math.min(scene.width, scene.height) * 0.012)
          if (x < box.x - near || x > box.x + box.w + near || y < box.y - near || y > box.y + box.h + near) return
          const far = Math.hypot(x - box.x - box.w / 2, y - box.y - box.h / 2)
          if (far < best) { best = far; held = { id: group.id, i } }
        })
      }
    },
    step(seconds) {
      const pull = 1 - Math.exp(-seconds * 11)
      let moving = false
      for (const group of sets) {
        const here = held?.id === group.id
        let hand = over.get(group.id)
        if (!hand) {
          if (!here) continue
          hand = { weights: Array.from({ length: group.n }, (_, i) => (i === group.lead ? 1 : 0)), mix: 0 }
          over.set(group.id, hand)
        }
        const goal = here ? 1 : 0
        hand.mix += (goal - hand.mix) * pull
        if (here) for (let i = 0; i < group.n; i += 1) hand.weights[i] += ((i === held!.i ? 1 : 0) - hand.weights[i]) * pull
        if (!here && hand.mix < 0.004) over.delete(group.id)
        if (Math.abs(goal - hand.mix) > 0.004 || (here && hand.weights.some((w, i) => Math.abs((i === held!.i ? 1 : 0) - w) > 0.004))) moving = true
      }
      return moving
    },
  }
}
