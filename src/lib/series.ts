export type SeriesPoint = { label: string; value: number; text: string }

/** Reads chart data typed one row a line, as "Label: value". */
export function parseSeries(text: string): SeriesPoint[] {
  return pairs(text).map(([label, raw]) => {
    const value = Number(raw.replace(/[^\d.-]/g, ''))
    return { label, value: Number.isFinite(value) ? value : 0, text: raw }
  })
}

/** Splits each line at its last colon, so labels can hold a colon of their own. */
export function pairs(text: string): [string, string][] {
  return rows(text).map((line) => {
    const at = line.lastIndexOf(':')
    return at < 0 ? [line, ''] : [line.slice(0, at).trim(), line.slice(at + 1).trim()]
  })
}

/** Reads a table typed one row a line, with cells split by a bar. */
export function parseTable(text: string): string[][] {
  const cells = rows(text).map((line) => line.split('|').map((cell) => cell.trim()))
  const width = Math.max(1, ...cells.map((row) => row.length))
  return cells.map((row) => [...row, ...Array<string>(width - row.length).fill('')])
}

function rows(text: string): string[] {
  return text.split('\n').map((line) => line.trim()).filter(Boolean)
}

/** A round top for the axis, so gridlines land on whole steps. */
export function niceScale(max: number, steps = 4): { top: number; ticks: number[] } {
  if (!(max > 0)) return { top: 1, ticks: [0, 1] }
  const rough = max / steps
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough) ?? power * 10
  const count = Math.ceil(max / step - 1e-9)
  return { top: step * count, ticks: Array.from({ length: count + 1 }, (_, i) => Number((i * step).toPrecision(12))) }
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-AU', { maximumFractionDigits: 2 })
}
