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

/** Letter widths of Hanken Grotesk Regular, measured the same way. */
const READING = [
  26, 24, 34, 70, 56, 75, 69, 17, 22, 22, 40, 56, 24, 33, 24, 42, 56, 56, 56, 56, 56, 56, 56, 56, 56, 56, 24, 24, 56, 56, 56, 52,
  87, 64, 60, 70, 68, 58, 56, 73, 68, 25, 55, 63, 50, 84, 68, 75, 55, 77, 60, 56, 59, 66, 66, 96, 64, 60, 58, 26, 45, 26, 55, 40,
  29, 54, 59, 52, 59, 54, 34, 51, 55, 23, 23, 53, 26, 83, 55, 58, 59, 59, 41, 47, 35, 55, 52, 75, 52, 52, 47, 24, 26, 24, 56,
]

/** How many lines some words take in either typeface, with a little room to spare. */
export function countLines(text: string, width: number, size: number, heading: boolean, weight = 400): number {
  const table = heading ? WIDTHS : READING
  const spare = heading ? 1.01 : weight >= 600 ? 1.06 : 1.02
  const measure = (word: string) => {
    let total = 0
    for (const char of word) total += table[char.charCodeAt(0) - 32] ?? 58
    return (total / 100) * size * spare
  }
  const space = (table[0] / 100) * size
  return text.split('\n').reduce((total, line) => {
    let used = 0
    let count = 1
    for (const word of line.split(/\s+/).filter(Boolean)) {
      const w = measure(word)
      if (used > 0 && used + space + w > width) {
        count += 1
        used = w
      } else used += (used > 0 ? space : 0) + w
    }
    return total + count
  }, 0)
}

export function widestWord(text: string, size: number, heading: boolean): number {
  const table = heading ? WIDTHS : READING
  return Math.max(0, ...text.split(/\s+/).map((word) => [...word].reduce((sum, char) => sum + (table[char.charCodeAt(0) - 32] ?? 58), 0))) * size * 0.0102
}
