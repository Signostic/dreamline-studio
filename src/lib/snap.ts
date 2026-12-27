/** Something on the page that a part can line up with, as shares of the page. */
export type Place = { l: number; t: number; r: number; b: number; kind: 'photo' | 'text' | 'part'; id: string; label: string }

const PARTS = '.photo-frame, [data-copy-id], [data-block], .element-layer'

/** Where every photo, set of words and shape sits. Words count twice: once as their box and once as the words themselves. */
export function placesOn(board: HTMLElement | null | undefined, skip: string[] = []): Place[] {
  if (!board) return []
  const page = board.getBoundingClientRect()
  if (!page.width || !page.height) return []
  const seen = new Set<string>()
  const out: Place[] = []
  const add = (rect: DOMRect, kind: Place['kind'], id: string, label: string) => {
    const place = { l: ((rect.left - page.left) / page.width) * 100, t: ((rect.top - page.top) / page.height) * 100, r: ((rect.right - page.left) / page.width) * 100, b: ((rect.bottom - page.top) / page.height) * 100 }
    if (place.r - place.l < 0.5 || place.b - place.t < 0.3) return
    const key = [place.l, place.t, place.r, place.b].map((n) => n.toFixed(1)).join()
    if (seen.has(key)) return
    seen.add(key)
    out.push({ ...place, kind, id, label })
  }
  let photos = 0
  for (const el of board.querySelectorAll<HTMLElement>(PARTS)) {
    const block = el.closest<HTMLElement>('[data-block]')
    const layer = el.closest<HTMLElement>('.element-layer')
    if ((block && skip.includes(block.dataset.block!)) || (layer && skip.includes(layer.dataset.elementId!))) continue
    if (el.matches('.photo-frame')) {
      photos += 1
      add(el.getBoundingClientRect(), 'photo', block?.dataset.block ?? `photo-${photos}`, `Photo ${photos}`)
    } else if (el.dataset.copyId) {
      const words = (el.textContent ?? '').trim()
      if (!words) continue
      const range = document.createRange()
      range.selectNodeContents(el)
      const name = words.length > 18 ? `${words.slice(0, 17).trim()}…` : words
      if (!block) add(el.getBoundingClientRect(), 'text', el.dataset.copyId, name)
      add(range.getBoundingClientRect(), 'text', el.dataset.copyId, name)
    } else if (block === el && el.dataset.kind !== 'photo') add(el.getBoundingClientRect(), 'part', el.dataset.block!, '')
    else if (layer === el) add(el.getBoundingClientRect(), 'part', el.dataset.elementId!, '')
  }
  return out
}

export type Snap = { by: number; line: number }

/** The nearest line within reach of any of the edges being moved. */
export function nearest(edges: number[], lines: number[], reach: number): Snap | null {
  let best: Snap | null = null
  for (const edge of edges) for (const line of lines) if (Math.abs(line - edge) <= reach && (!best || Math.abs(line - edge) < Math.abs(best.by) - 0.001)) best = { by: line - edge, line }
  return best
}

export const acrossLines = (places: Place[]) => places.flatMap((p) => [p.l, (p.l + p.r) / 2, p.r])
export const downLines = (places: Place[]) => places.flatMap((p) => [p.t, (p.t + p.b) / 2, p.b])

/** The photo or words whose corner has been met, so the page can outline it. */
export function cornerAt(places: Place[], x?: number, y?: number): Place | undefined {
  if (x == null || y == null) return undefined
  const near = (a: number, b: number) => Math.abs(a - b) < 0.05
  return places.find((p) => (near(p.l, x) || near(p.r, x)) && (near(p.t, y) || near(p.b, y)))
}
