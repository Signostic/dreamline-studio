import { chance, keep, levelLines, sheet, type Art } from './draw'

/**
 * Contours come from one rolling surface, cut at even heights, the way a survey does it.
 * Two lines of the same surface cannot meet. A wider or taller box shows more land.
 */
export function contours({ w, h, g, n, lead, main, rest, accent, seed, extra }: Art) {
  const made = keep(`contours${[w, h, n, seed, extra].map((v) => v.toFixed(1)).join()}`, () => {
    const step = g / 72
    const cols = Math.ceil(w / step)
    const rows = Math.ceil(h / step)
    const hills: [number, number, number, number][] = []
    const size = 0.62
    for (let j = -1; j <= Math.ceil(h / g / size); j += 1) for (let i = -1; i <= Math.ceil(w / g / size); i += 1) {
      const up = chance(i, j, seed, 1)
      hills.push([(i + 0.15 + chance(i, j, seed, 2) * 0.7) * size, (j + 0.15 + chance(i, j, seed, 3) * 0.7) * size, 0.2 + chance(i, j, seed, 4) * 0.2, up > 0.3 ? up : -up * 1.6])
    }
    // Hills added by hand land anywhere on the page and lift the ground with the rest.
    for (let k = 0; k < extra; k += 1) hills.push([(0.12 + chance(k, 5, seed, 6) * 0.76) * (w / g), (0.12 + chance(k, 9, seed, 7) * 0.76) * (h / g), 0.1 + chance(k, 3, seed, 8) * 0.1, 0.9])
    const value = new Float64Array((cols + 1) * (rows + 1))
    let low = Infinity
    let high = -Infinity
    for (let r = 0; r <= rows; r += 1) for (let c = 0; c <= cols; c += 1) {
      const x = c / 72
      const y = r / 72
      let v = (x * 0.35 - y * 0.25) * 0.5
      for (const [hx, hy, size, up] of hills) {
        const d = ((x - hx) ** 2 + (y - hy) ** 2) / (2 * size * size)
        if (d < 12) v += up * Math.exp(-d)
      }
      value[r * (cols + 1) + c] = v
      if (v < low) low = v
      if (v > high) high = v
    }
    // The steepest ground decides how thick a line may be, so close lines stay apart.
    let steep = 0
    for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) {
      const at = r * (cols + 1) + c
      steep = Math.max(steep, Math.hypot(value[at + 1] - value[at], value[at + cols + 1] - value[at]) / step)
    }
    const rise = (high - low) / n
    const levels = Array.from({ length: n }, (_, i) => levelLines(value, cols, rows, step, low + rise * (i + 0.5)))
    return { levels, gap: rise / steep }
  })
  const thin = Math.max(0.8, Math.min(g * 0.0052, made.gap * 0.5))
  const { out, ink } = sheet()
  made.levels.forEach((d, i) => {
    const on = lead > 0 ? i === Math.min(lead, n) - 1 : i === n - 2
    ink(d, on ? accent : i % 4 === 0 ? main : rest, on || i % 4 === 0 ? Math.min(thin * 1.9, made.gap * 0.75) : thin)
  })
  return out
}

