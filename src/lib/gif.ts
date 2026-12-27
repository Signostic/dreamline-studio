import { drawFilm, filmLength, type Shot } from './animate'

/** Email programs show pictures at about this width, and many cut off a heavy message. */
const SIZES: [width: number, rate: number][] = [[600, 12.5], [600, 8], [480, 8], [400, 6], [320, 5]]
/** A heavier GIF than this is slow to open in an email. */
const HEAVIEST = 2_500_000
const LONGEST = 12

class Bytes {
  data = new Uint8Array(1 << 16)
  length = 0
  push(...values: number[]) { for (const value of values) this.one(value) }
  one(value: number) {
    if (this.length === this.data.length) { const bigger = new Uint8Array(this.data.length * 2); bigger.set(this.data); this.data = bigger }
    this.data[this.length++] = value
  }
  short(n: number) { this.push(n & 255, (n >> 8) & 255) }
  text(value: string) { for (const c of value) this.one(c.charCodeAt(0)) }
}

const keyOf = (r: number, g: number, b: number) => ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)

/** Picks 255 colours. Flat brand colours keep their exact value, and photos share the rest. */
function palette(frames: Uint8ClampedArray[]): number[][] {
  const exact = new Map<number, number>()
  for (const data of frames) for (let i = 0; i < data.length; i += 4) { const k = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]; exact.set(k, (exact.get(k) ?? 0) + 1) }
  const total = [...exact.values()].reduce((sum, n) => sum + n, 0)
  const flat = [...exact].filter(([, n]) => n > total * 0.002).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k]) => [k >> 16, (k >> 8) & 255, k & 255])
  type Group = { list: [number, number][]; count: number }
  const groups: Group[] = [{ list: [...exact], count: total }]
  const span = (group: Group): [number, number] => {
    let best: [number, number] = [0, 0]
    for (const shift of [16, 8, 0]) {
      let [low, high] = [255, 0]
      for (const [k] of group.list) { const v = (k >> shift) & 255; if (v < low) low = v; if (v > high) high = v }
      if (high - low >= best[1]) best = [shift, high - low]
    }
    return best
  }
  const spans = new Map<Group, [number, number]>()
  const spanOf = (group: Group) => { if (!spans.has(group)) spans.set(group, span(group)); return spans.get(group)! }
  while (groups.length < 255 - flat.length) {
    let pick = -1
    let most = 0
    groups.forEach((group, i) => { const worth = group.list.length > 1 ? spanOf(group)[1] * Math.sqrt(group.count) : 0; if (worth > most) { most = worth; pick = i } })
    if (pick < 0) break
    const group = groups[pick]
    const [shift] = spanOf(group)
    group.list.sort((a, b) => ((a[0] >> shift) & 255) - ((b[0] >> shift) & 255))
    let sum = 0
    let cut = 1
    for (; cut < group.list.length - 1; cut += 1) { sum += group.list[cut - 1][1]; if (sum >= group.count / 2) break }
    const make = (list: [number, number][]): Group => ({ list, count: list.reduce((n, item) => n + item[1], 0) })
    groups.splice(pick, 1, make(group.list.slice(0, cut)), make(group.list.slice(cut)))
  }
  return [...flat, ...groups.map(({ list, count }) => { const s = [0, 0, 0]; for (const [k, n] of list) { s[0] += (k >> 16) * n; s[1] += ((k >> 8) & 255) * n; s[2] += (k & 255) * n } return s.map((v) => Math.round(v / count)) })]
}

/** The compression every GIF uses. */
function lzw(out: Bytes, pixels: Uint8Array) {
  const start = 8
  out.one(start)
  const [clear, end] = [1 << start, (1 << start) + 1]
  let size = start + 1
  let next = end + 1
  let table = new Map<number, number>()
  let bits = 0
  let held = 0
  let block: number[] = []
  const flush = () => { if (block.length) { out.one(block.length); out.push(...block); block = [] } }
  const write = (code: number) => {
    bits |= code << held
    held += size
    while (held >= 8) { block.push(bits & 255); bits >>>= 8; held -= 8; if (block.length === 255) flush() }
  }
  write(clear)
  let prefix = pixels[0]
  for (let i = 1; i < pixels.length; i += 1) {
    const key = (prefix << 8) | pixels[i]
    const known = table.get(key)
    if (known !== undefined) { prefix = known; continue }
    write(prefix)
    if (next === 4096) { write(clear); table = new Map(); size = start + 1; next = end + 1 }
    else { if (next === 1 << size) size += 1; table.set(key, next); next += 1 }
    prefix = pixels[i]
  }
  write(prefix)
  write(end)
  if (held > 0) block.push(bits & 255)
  flush()
  out.one(0)
}

/** A looping picture for email. It opens on the finished page, because some email programs only ever show the first frame. */
export async function makeGif(shots: Shot[], onProgress: (share: number) => void, stopped: () => boolean): Promise<Blob> {
  for (const [i, [width, rate]] of SIZES.entries()) {
    const gif = await tryGif(shots, onProgress, stopped, width, rate, i === SIZES.length - 1 ? Infinity : HEAVIEST)
    if (gif) return gif
  }
  throw new Error('The GIF could not be made.')
}

/** Makes one at this size, or gives up as soon as it is clear it will be too heavy. */
async function tryGif(shots: Shot[], onProgress: (share: number) => void, stopped: () => boolean, widest: number, rate: number, heaviest: number): Promise<Blob | null> {
  const { width: w, height: h } = shots[0].scene
  const width = Math.min(widest, Math.round(w))
  const height = Math.round((width * h) / w)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  if (!ctx) throw new Error('This browser could not draw the picture.')
  // It always loops, so each page clears for the next and the last for the first.
  const film = shots.map((shot) => ({ ...shot, loops: true, clears: true }))
  const whole = filmLength(film)
  const seconds = Math.min(LONGEST, whole)
  const count = Math.max(2, Math.round(seconds * rate))
  // The finished page, just before it clears.
  const from = Math.max(0, film[0].seconds - 1.6)
  const frame = (i: number) => {
    drawFilm(ctx, film, (from + (i / count) * whole) % whole, width / w)
    return ctx.getImageData(0, 0, width, height).data
  }
  const halt = () => { if (stopped()) throw new Error('GIF stopped.') }
  const samples = [0, 0.3, 0.45, 0.6, 0.8].map((share) => { const data = frame(Math.round(share * count)); const small = new Uint8ClampedArray(Math.ceil(data.length / 12) * 4); for (let i = 0, k = 0; i < data.length; i += 12, k += 4) small.set(data.subarray(i, i + 4), k); return small })
  const colours = palette(samples)
  const exact = new Map(colours.map(([r, g, b], i) => [(r << 16) | (g << 8) | b, i]))
  const near = new Int16Array(32768).fill(-1)
  const nearest = (r: number, g: number, b: number) => {
    const known = exact.get((r << 16) | (g << 8) | b)
    if (known !== undefined) return known
    const k = keyOf(r, g, b)
    if (near[k] >= 0) return near[k]
    let [best, least] = [0, Infinity]
    colours.forEach(([x, y, z], i) => { const d = 2 * (x - r) ** 2 + 4 * (y - g) ** 2 + 3 * (z - b) ** 2; if (d < least) { least = d; best = i } })
    near[k] = best
    return best
  }
  const CLEAR = 255
  const out = new Bytes()
  out.text('GIF89a')
  out.short(width)
  out.short(height)
  out.push(0xf7, 0, 0)
  for (let i = 0; i < 256; i += 1) out.push(...(colours[i] ?? [0, 0, 0]))
  out.push(0x21, 0xff, 11)
  out.text('NETSCAPE2.0')
  out.push(3, 1, 0, 0, 0)
  const delay = Math.max(2, Math.round((whole / count) * 100))
  const shown = new Uint8Array(width * height).fill(CLEAR)
  let waiting: { pixels: Uint8Array; box: [number, number, number, number]; time: number } | undefined
  const send = () => {
    if (!waiting) return
    const [x, y, bw, bh] = waiting.box
    out.push(0x21, 0xf9, 4, (1 << 2) | 1)
    out.short(waiting.time)
    out.push(CLEAR, 0, 0x2c)
    out.short(x)
    out.short(y)
    out.short(bw)
    out.short(bh)
    out.one(0)
    lzw(out, waiting.pixels)
  }
  for (let i = 0; i < count; i += 1) {
    halt()
    const data = frame(i)
    const next = new Uint8Array(width * height)
    let [left, top, right, bottom] = [width, height, -1, -1]
    for (let p = 0; p < next.length; p += 1) {
      const colour = nearest(data[p * 4], data[p * 4 + 1], data[p * 4 + 2])
      next[p] = colour
      if (colour === shown[p]) continue
      const [x, y] = [p % width, (p / width) | 0]
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
    if (right < 0) waiting!.time += delay
    else {
      send()
      const [bw, bh] = [right - left + 1, bottom - top + 1]
      const pixels = new Uint8Array(bw * bh)
      // Only what changed is stored, so the file stays light.
      for (let y = 0; y < bh; y += 1) for (let x = 0; x < bw; x += 1) { const p = (y + top) * width + x + left; pixels[y * bw + x] = next[p] === shown[p] ? CLEAR : next[p] }
      waiting = { pixels, box: [left, top, bw, bh], time: delay }
      shown.set(next)
    }
    if (out.length > heaviest) return null
    if (i % 3 === 0) {
      onProgress(i / count)
      await new Promise((resolve) => window.setTimeout(resolve, 0))
    }
  }
  send()
  out.one(0x3b)
  return new Blob([out.data.slice(0, out.length)], { type: 'image/gif' })
}
