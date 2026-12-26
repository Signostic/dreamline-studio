/** Letter widths of Red Hat Display Bold, as a percentage of the type size, from space to tilde. */
const WIDTHS = [
  20, 23, 40, 72, 59, 78, 67, 23, 40, 40, 47, 60, 25, 46, 25, 50, 63, 63, 63, 63, 63, 63, 63, 63, 63, 63, 25, 25, 60, 60, 60, 52,
  78, 72, 68, 72, 73, 64, 63, 79, 73, 26, 63, 67, 62, 87, 74, 81, 67, 81, 67, 62, 64, 72, 72, 92, 68, 68, 61, 38, 50, 38, 57, 49,
  60, 54, 62, 53, 62, 58, 41, 61, 58, 23, 23, 54, 23, 89, 58, 61, 62, 62, 39, 48, 41, 58, 56, 75, 54, 56, 49, 41, 31, 41, 59,
]

/** Width of a line of headline type, as a multiple of its size. */
export function lineWidth(text: string): number {
  let total = 0
  for (const char of text) total += WIDTHS[char.charCodeAt(0) - 32] ?? 60
  return total / 100
}

/** The largest size, up to `max`, at which every line stays inside `width`. */
export function fitLines(lines: string[], width: number, max: number): number {
  const widest = Math.max(...lines.map(lineWidth), 0.1)
  return Math.min(max, (width / widest) * 0.985)
}

/** The largest headline size that fits a box without breaking a word or running past `height`. */
export function fitTitle(text: string, width: number, height: number, max: number, min = 12): number {
  const words = text.split(/\s+/).filter(Boolean)
  let size = fitLines(words.length ? words : [''], width, max)
  while (size > min && titleLines(text, width, size) * size * 1.05 > height) size *= 0.95
  return Math.max(min, size)
}

export function titleLines(text: string, width: number, size: number): number {
  return text.split('\n').reduce((total, line) => {
    let used = 0
    let count = 1
    for (const word of line.split(/\s+/)) {
      const w = lineWidth(word) * size
      if (used > 0 && used + 0.2 * size + w > width) {
        count += 1
        used = w
      } else used += (used > 0 ? 0.2 * size : 0) + w
    }
    return total + count
  }, 0)
}
