/** Makes a QR code in the browser, so nothing about the link leaves this computer. Byte mode, medium error correction, versions 1 to 10. */

const EC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26]
const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5]
const TOTAL = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346]
const ALIGN: number[][] = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]]

function multiply(x: number, y: number): number {
  let z = 0
  for (let i = 7; i >= 0; i -= 1) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z & 255
}

function divisor(degree: number): number[] {
  const result = [...Array<number>(degree - 1).fill(0), 1]
  let root = 1
  for (let i = 0; i < degree; i += 1) {
    for (let j = 0; j < degree; j += 1) {
      result[j] = multiply(result[j], root)
      if (j + 1 < degree) result[j] ^= result[j + 1]
    }
    root = multiply(root, 2)
  }
  return result
}

function remainder(data: number[], by: number[]): number[] {
  const result = Array<number>(by.length).fill(0)
  for (const byte of data) {
    const factor = byte ^ result.shift()!
    result.push(0)
    by.forEach((item, i) => (result[i] ^= multiply(item, factor)))
  }
  return result
}

/** Rows of dark and light squares, or null when the text is too long. */
export function qrCode(text: string): boolean[][] | null {
  const data = [...new TextEncoder().encode(text)]
  let version = 1
  const room = (v: number) => TOTAL[v] - EC_PER_BLOCK[v] * BLOCKS[v]
  while (version <= 10 && Math.ceil((4 + (version < 10 ? 8 : 16) + data.length * 8) / 8) > room(version)) version += 1
  if (version > 10) return null

  const bits: number[] = []
  const add = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1)
  }
  add(4, 4)
  add(data.length, version < 10 ? 8 : 16)
  data.forEach((byte) => add(byte, 8))
  const capacity = room(version) * 8
  add(0, Math.min(4, capacity - bits.length))
  add(0, (8 - (bits.length % 8)) % 8)
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) add(pad, 8)
  const words = Array.from({ length: bits.length / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((sum, bit) => sum * 2 + bit, 0))

  const count = BLOCKS[version]
  const ec = EC_PER_BLOCK[version]
  const short = count - (TOTAL[version] % count)
  const shortLength = Math.floor(TOTAL[version] / count) - ec
  const by = divisor(ec)
  const blocks: { data: number[]; ec: number[] }[] = []
  for (let i = 0, at = 0; i < count; i += 1) {
    const length = shortLength + (i < short ? 0 : 1)
    const part = words.slice(at, at + length)
    at += length
    blocks.push({ data: part, ec: remainder(part, by) })
  }
  const all: number[] = []
  for (let i = 0; i <= shortLength; i += 1) for (const block of blocks) if (i < block.data.length) all.push(block.data[i])
  for (let i = 0; i < ec; i += 1) for (const block of blocks) all.push(block.ec[i])

  const size = version * 4 + 17
  const grid = Array.from({ length: size }, () => Array<boolean>(size).fill(false))
  const fixed = Array.from({ length: size }, () => Array<boolean>(size).fill(false))
  const set = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return
    grid[y][x] = dark
    fixed[y][x] = true
  }
  for (let i = 0; i < size; i += 1) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy))
        set(cx + dx, cy + dy, ring !== 2 && ring !== 4)
      }
    }
  }
  const spots = ALIGN[version]
  spots.forEach((x, i) => spots.forEach((y, j) => {
    const last = spots.length - 1
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return
    for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
  }))
  const format = (mask: number) => {
    // Medium error correction is level 0.
    let rem = mask
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    const value = ((mask << 10) | rem) ^ 0x5412
    const bit = (i: number) => ((value >>> i) & 1) === 1
    for (let i = 0; i <= 5; i += 1) set(8, i, bit(i))
    set(8, 7, bit(6))
    set(8, 8, bit(7))
    set(7, 8, bit(8))
    for (let i = 9; i < 15; i += 1) set(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i += 1) set(size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i += 1) set(8, size - 15 + i, bit(i))
    set(8, size - 8, true)
  }
  format(0)
  if (version >= 7) {
    let rem = version
    for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
    const value = (version << 12) | rem
    for (let i = 0; i < 18; i += 1) {
      const dark = ((value >>> i) & 1) === 1
      set(size - 11 + (i % 3), Math.floor(i / 3), dark)
      set(Math.floor(i / 3), size - 11 + (i % 3), dark)
    }
  }
  let at = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let step = 0; step < size; step += 1) {
      for (let j = 0; j < 2; j += 1) {
        const x = right - j
        const y = ((right + 1) & 2) === 0 ? size - 1 - step : step
        if (!fixed[y][x] && at < all.length * 8) {
          grid[y][x] = ((all[at >>> 3] >>> (7 - (at & 7))) & 1) === 1
          at += 1
        }
      }
    }
  }
  const masks: ((x: number, y: number) => boolean)[] = [
    (x, y) => (x + y) % 2 === 0,
    (_x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
  ]
  const flip = (mask: number) => grid.forEach((row, y) => row.forEach((_, x) => {
    if (!fixed[y][x] && masks[mask](x, y)) grid[y][x] = !grid[y][x]
  }))
  let best = 0
  let least = Infinity
  masks.forEach((_, mask) => {
    flip(mask)
    format(mask)
    const score = penalty(grid)
    if (score < least) {
      least = score
      best = mask
    }
    flip(mask)
  })
  flip(best)
  format(best)
  return grid
}

function penalty(grid: boolean[][]): number {
  const size = grid.length
  let score = 0
  const lines = [...grid, ...grid.map((_, x) => grid.map((row) => row[x]))]
  for (const line of lines) {
    let run = 1
    for (let i = 1; i <= size; i += 1) {
      if (i < size && line[i] === line[i - 1]) run += 1
      else {
        if (run >= 5) score += run - 2
        run = 1
      }
    }
    const text = line.map((dark) => (dark ? '1' : '0')).join('')
    for (const finder of ['10111010000', '00001011101']) for (let i = text.indexOf(finder); i >= 0; i = text.indexOf(finder, i + 1)) score += 40
  }
  let dark = 0
  grid.forEach((row, y) => row.forEach((cell, x) => {
    if (cell) dark += 1
    if (x + 1 < size && y + 1 < size && cell === row[x + 1] && cell === grid[y + 1][x] && cell === grid[y + 1][x + 1]) score += 3
  }))
  return score + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10
}
