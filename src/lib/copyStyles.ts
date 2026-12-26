import { isColour, typeStyle } from '../data/brandKit'
import type { CopyStyle } from '../types'

export const COPY_SIZE_MIN = 25
export const COPY_SIZE_MAX = 400
export const PLAIN_COPY: CopyStyle = { dx: 0, dy: 0, size: 100 }

function clean(n: unknown, min: number, max: number, fallback: number): number {
  const value = Number(n)
  if (n == null || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value * 100) / 100))
}

export function normaliseCopyStyle(style: Partial<CopyStyle> | undefined): CopyStyle {
  const next: CopyStyle = {
    dx: clean(style?.dx, -150, 150, 0),
    dy: clean(style?.dy, -150, 150, 0),
    size: clean(style?.size, COPY_SIZE_MIN, COPY_SIZE_MAX, 100),
  }
  if (typeStyle(style?.type)) next.type = style!.type
  if (isColour(style?.colour)) next.colour = style!.colour
  if (style?.weight) next.weight = clean(style.weight, 400, 700, 400)
  if (style?.align) next.align = style.align
  return next
}

/** Drops anything still where the template put it, so an untouched page stays untouched. */
export function normaliseCopyStyles(
  styles: Record<string, Partial<CopyStyle>> | undefined,
): Record<string, CopyStyle> {
  const out: Record<string, CopyStyle> = {}
  for (const [id, style] of Object.entries(styles ?? {})) {
    const next = normaliseCopyStyle(style)
    if (next.dx !== 0 || next.dy !== 0 || next.size !== 100 || next.type || next.colour || next.weight || next.align) out[id] = next
  }
  return out
}
