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
  return {
    dx: clean(style?.dx, -150, 150, 0),
    dy: clean(style?.dy, -150, 150, 0),
    size: clean(style?.size, COPY_SIZE_MIN, COPY_SIZE_MAX, 100),
  }
}

/** Drops anything still where the template put it, so an untouched page stays untouched. */
export function normaliseCopyStyles(
  styles: Record<string, Partial<CopyStyle>> | undefined,
): Record<string, CopyStyle> {
  const out: Record<string, CopyStyle> = {}
  for (const [id, style] of Object.entries(styles ?? {})) {
    const next = normaliseCopyStyle(style)
    if (next.dx !== 0 || next.dy !== 0 || next.size !== 100) out[id] = next
  }
  return out
}
