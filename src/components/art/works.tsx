import { box, chance, disc, line, mix, sheet, shut, solids, type Art, type P } from './draw'

/** A braced mast or arm between two points, the way a crane is made. */
function truss(a: P, b: P, wide: number, bays: number, taper = 1) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const long = Math.hypot(dx, dy)
  const [nx, ny] = [-dy / long, dx / long]
  const at = (t: number, side: number): P => { const s = (wide / 2) * (1 + (taper - 1) * t) * side; return [a[0] + dx * t + nx * s, a[1] + dy * t + ny * s] }
  const web: P[] = Array.from({ length: bays + 1 }, (_, i) => at(i / bays, i % 2 ? 1 : -1))
  return { rails: line(at(0, -1), at(1, -1)) + line(at(0, 1), at(1, 1)), web: line(...web) + Array.from({ length: bays + 1 }, (_, i) => line(at(i / bays, -1), at(i / bays, 1))).join('') }
}

/** A tower crane lifting a beam over a frame that is going up. */
export function crane({ w, h, g, n, at, main, rest, accent, on }: Art) {
  const { out, fill, ink } = sheet()
  const u = Math.min(g / 8, h / 8.6)
  const base = h - u * 0.3
  const thin = Math.max(1, u * 0.055)
  // The frame fills the width; its height follows the page.
  const mast = Math.max(u * 1.5, w * 0.24)
  const top = u * 1.75
  const left = mast + u * 0.95
  const bay = u * 1.25
  const bays = Math.max(2, Math.floor((w - left - u * 0.2) / bay))
  const floor = Math.min(u * 0.95, (base - top - u * 2.5) / n)
  for (let f = 0; f < n; f += 1) {
    const y = base - (f + 1) * floor
    // Upper floors are still open: fewer bays, props instead of glass.
    const open = f >= n - 2
    const count = f === n - 1 ? Math.max(1, bays - 1 - Math.floor(bays / 4)) : bays
    if (!open) fill(Array.from({ length: count }, (_, i) => box(left + i * bay + u * 0.14, y + floor * 0.2, bay - u * 0.22, floor * 0.8)).join(''), f === at ? accent : mix(rest, on, 0.35))
    if (!open) ink(Array.from({ length: count }, (_, i) => line([left + (i + 0.5) * bay + u * 0.03, y + floor * 0.2], [left + (i + 0.5) * bay + u * 0.03, y + floor])).join(''), main, thin)
    if (open) ink(Array.from({ length: count * 3 }, (_, i) => line([left + ((i + 0.5) * bay) / 3, y + floor * 0.16], [left + ((i + 0.5) * bay) / 3, y + floor])).join(''), rest, thin)
    fill(Array.from({ length: count + 1 }, (_, i) => box(left + i * bay - u * 0.02, y, u * 0.12, floor)).join('') + box(left - u * 0.16, y, count * bay + u * 0.4, floor * 0.17), main)
    if (open) ink(line([left - u * 0.1, y - u * 0.3], [left + count * bay + u * 0.2, y - u * 0.3]) + Array.from({ length: count * 2 + 1 }, (_, i) => line([left + (i * bay) / 2, y - u * 0.3], [left + (i * bay) / 2, y])).join(''), rest, thin)
    if (f === n - 1) ink(Array.from({ length: count * 4 + 1 }, (_, i) => line([left + (i * bay) / 4, y - u * 0.28], [left + (i * bay) / 4, y])).join(''), main, thin * 0.8)
  }
  // Mast, cab and arms.
  const m = u * 0.5
  const tower = truss([mast, base], [mast, top + u * 0.3], m, Math.max(6, Math.round((base - top) / (m * 0.95))))
  ink(tower.web, main, thin)
  ink(tower.rails, main, thin * 2)
  const reach = w - u * 0.15
  const arm = truss([mast + m / 2, top], [reach, top], u * 0.34, Math.round((reach - mast) / (u * 0.36)), 0.6)
  const tail = truss([mast - m / 2, top], [Math.max(u * 0.1, mast - u * 2.5), top], u * 0.3, 6)
  ink(arm.web + tail.web, main, thin)
  ink(arm.rails + tail.rails, main, thin * 1.6)
  const peak: P = [mast, top - u * 1.35]
  ink(line([mast - m / 2, top], peak, [mast + m / 2, top]) + line([mast - m / 4, top - u * 0.67], [mast + m / 4, top - u * 0.67]), main, thin * 1.8)
  ink(line(peak, [mast + (reach - mast) * 0.72, top - u * 0.14]) + line(peak, [mast + (reach - mast) * 0.36, top - u * 0.17]) + line(peak, [Math.max(u * 0.4, mast - u * 2.1), top - u * 0.14]), rest, thin)
  fill(box(Math.max(u * 0.1, mast - u * 2.5), top + u * 0.05, u * 0.75, u * 0.72), main)
  fill(shut([mast + m * 0.55, top + u * 0.22], [mast + m * 0.55 + u * 0.55, top + u * 0.22], [mast + m * 0.55 + u * 0.4, top + u * 0.85], [mast + m * 0.55, top + u * 0.85]), accent)
  // The load.
  const hook = left + bays * bay * 0.56
  const hang = Math.max(top + u * 0.8, base - n * floor - u * 1.2)
  ink(line([hook - u * 0.07, top + u * 0.17], [hook - u * 0.07, hang - u * 0.5]) + line([hook + u * 0.07, top + u * 0.17], [hook + u * 0.07, hang - u * 0.5]) + line([hook - u * 0.85, hang], [hook, hang - u * 0.5], [hook + u * 0.85, hang]), rest, thin)
  fill(box(hook - u * 0.16, top + u * 0.13, u * 0.32, u * 0.14) + box(hook - u * 0.1, hang - u * 0.55, u * 0.2, u * 0.16), main)
  fill(box(hook - u * 1.05, hang, u * 2.1, u * 0.09) + box(hook - u * 1.05, hang + u * 0.2, u * 2.1, u * 0.09) + box(hook - u * 1.05, hang + u * 0.09, u * 2.1, u * 0.03), accent)
  // Hoarding along the street.
  fill(box(0, base, w, h - base), main)
  const panel = u * 0.72
  const until = left - u * 0.4
  fill(Array.from({ length: Math.max(1, Math.floor(until / panel)) }, (_, i) => box(i * panel, base - u * 0.7, panel * 0.94, u * 0.7)).join(''), rest)
  fill(box(mast - m, base - u * 0.24, m * 2, u * 0.24), main)
  return out
}

/** A face wrapped in scaffold: tubes, boards, ladders and braces. */
export function scaffold({ w, h, g, n, at, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  const lift = h / (n + 0.35)
  const bays = Math.max(2, Math.round(w / (lift * 1.25)))
  const bw = w / bays
  const tube = Math.max(1.6, g * 0.009)
  const wall = mix(rest, on, 0.55)
  // The building behind.
  fill(box(0, lift * 0.35, w, h), wall)
  for (let f = 0; f < n; f += 1) for (let i = 0; i < bays; i += 1) {
    const [x, y] = [i * bw, h - (f + 1) * lift]
    fill(box(x + bw * 0.24, y + lift * 0.22, bw * 0.52, lift * 0.52), f === at && i === Math.floor(bays * 0.6) ? accent : mix(main, on, 0.42))
    ink(line([x + bw * 0.5, y + lift * 0.22], [x + bw * 0.5, y + lift * 0.74]), wall, tube)
  }
  // Braces, tubes and boards in front.
  let braces = ''
  let ladder = ''
  for (let f = 0; f < n; f += 1) {
    const y = h - (f + 1) * lift
    for (let i = 0; i < bays; i += 1) {
      const pick = (i + f * 2) % 4
      if (pick === 0) braces += line([i * bw + tube, y + lift], [(i + 1) * bw, y + lift * 0.08])
      if (pick === 2 && chance(i, f, seed) > 0.25) {
        const [x0, x1] = [i * bw + bw * 0.3, i * bw + bw * 0.62]
        const wide = Math.min(bw * 0.12, lift * 0.14)
        ladder += line([x0, y + lift], [x1, y - lift * 0.02]) + line([x0 + wide, y + lift], [x1 + wide, y - lift * 0.02])
        for (let k = 1; k < 9; k += 1) { const t = k / 9; ladder += line([x0 + (x1 - x0) * t, y + lift * (1 - t * 1.02)], [x0 + (x1 - x0) * t + wide, y + lift * (1 - t * 1.02)]) }
      }
    }
  }
  ink(braces, rest, tube)
  ink(ladder, accent, tube)
  ink(Array.from({ length: bays + 1 }, (_, i) => { const x = Math.min(w - tube * 0.7, Math.max(tube * 0.7, i * bw)); return line([x, 0], [x, h]) }).join(''), main, tube * 1.5)
  for (let f = 0; f <= n; f += 1) {
    const y = h - f * lift
    if (f) ink(line([0, y - lift * 0.42], [w, y - lift * 0.42]) + line([0, y - lift * 0.22], [w, y - lift * 0.22]), main, tube * 0.8)
    fill(box(0, y - lift * 0.035, w, lift * 0.07), main)
    fill(Array.from({ length: bays * 2 }, (_, i) => box((i * bw) / 2 + bw * 0.02, y - lift * 0.022, bw * 0.46, lift * 0.044)).join(''), rest)
  }
  return out
}

/** A timber frame standing on its slab: studs, noggings, joists and beams. */
export function timber(art: Art) {
  const { w, h, n, at, main, rest, accent, on } = art
  const s = solids()
  const wide = Math.min(2.2, Math.max(0.8, w / h))
  const X = Math.round(5 * wide)
  const Y = 4
  const H = 2.1
  const t = 0.12
  const [top, left, right] = [rest, main, mix(main, on, 0.36)]
  const put = (x: number, y: number, z: number, dx: number, dy: number, dz: number, lit = false) => (lit ? s.block(x, y, z, dx, dy, dz, accent, mix(accent, on, 0.18), mix(accent, on, 0.36)) : s.block(x, y, z, dx, dy, dz, top, left, right))
  s.block(-0.5, -0.5, -0.3, X + 1, Y + 1, 0.3, mix(rest, on, 0.45), mix(rest, on, 0.2), mix(rest, on, 0.32))
  for (let f = 0; f < n; f += 1) {
    const z = f * (H + 0.42)
    const lit = f === at
    const run = (along: 'x' | 'y', fixed: number, len: number, open: [number, number][]) => {
      const bar = (from: number, size: number, up: number, tall: number, hot = false) => (along === 'x' ? put(from, fixed, z + up, size, t, tall, hot) : put(fixed, from, z + up, t, size, tall, hot))
      const inside = (p: number) => open.find(([a, b]) => p > a - 0.02 && p < b)
      bar(0, len, 0, 0.1)
      const count = Math.round(len / 0.5)
      for (let i = 0; i <= count; i += 1) { const p = Math.min(len - t, (i * len) / count); if (!inside(p)) bar(p, t, 0.1, H - 0.2) }
      for (let i = 0; i < count; i += 1) { const p = (i * len) / count + t; if (!inside(p) && !inside(p + 0.3)) bar(p, len / count - t, H * 0.48 + (i % 2) * 0.12, 0.09) }
      for (const [a, b] of open) { bar(a, b - a, H * 0.76, 0.18, lit); bar(a, b - a, H * 0.3, 0.09) }
      bar(0, len, H - 0.1, 0.1, lit)
    }
    run('x', 0, X, [[1, 2.2]])
    run('y', 0, Y, [[1.4, 2.6]])
    if (X > 5) run('y', Math.round(X / 2), Y, [[1.5, 2.5]])
    for (let i = 0; i <= X * 2; i += 1) put(Math.min(X - 0.09, i / 2), 0, z + H, 0.09, Y, 0.3)
    run('x', Y - t, X, [[1, 2.5], ...(X > 5 ? [[X - 2.5, X - 1] as [number, number]] : [])])
    run('y', X - t, Y, [[1.5, 2.6]])
    put(0, Y - t, z + H, X, t, 0.32)
    put(X - t, 0, z + H, t, Y, 0.32)
  }
  return s.draw(w, h, 'whole', undefined, 0.6).out.out
}

/** Steel columns and beams, bolted at every joint. */
export function steel(art: Art) {
  const { w, h, n, at, main, rest, accent, on } = art
  const s = solids()
  const X = Math.max(2, Math.round(2.6 * Math.min(2.2, Math.max(0.75, w / h))))
  const Y = 2
  const t = 0.13
  const H = 0.92
  const tone = [rest, main, mix(main, on, 0.38)] as const
  const hot = [accent, mix(accent, on, 0.18), mix(accent, on, 0.38)] as const
  for (let f = 0; f < n; f += 1) {
    const z = f * H
    const gone = f === n - 1
    for (let x = 0; x <= X; x += 1) for (let y = 0; y <= Y; y += 1) {
      if (gone && x > X * 0.6 && y > 0) continue
      const c = f === at ? hot : tone
      s.block(x - t / 2, y - t / 2, z, t, t, H, ...tone)
      if (x < X && !(gone && x + 1 > X * 0.6 && y > 0)) s.block(x + t / 2, y - t / 2, z + H - 0.16, 1 - t, t * 0.7, 0.16, ...c)
      if (y < Y && !(gone && x > X * 0.6)) s.block(x - t / 2, y + t / 2, z + H - 0.16, t * 0.7, 1 - t, 0.16, ...c)
    }
    if (f % 2 === 0) for (let x = 0; x < X; x += 2) s.face([[x + 0.06, Y, z + 0.02], [x + 0.13, Y, z + 0.02], [x + 0.95, Y, z + H - 0.18], [x + 0.88, Y, z + H - 0.18]], tone[0])
    if (!gone && f < n - 2) for (let x = 0; x < X; x += 1) s.face([[x + t, t, z + H], [x + 1 - t, t, z + H], [x + 1 - t, Y - t, z + H], [x + t, Y - t, z + H]], mix(rest, on, 0.5))
  }
  return s.draw(w, h, 'whole').out.out
}

/** An excavator cutting into layered ground. */
export function digger({ w, h, g, lead, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  const u = Math.min(w / 7.4, g / 4.4)
  const ground = Math.min(h - u * 1.1, h * 0.74)
  const x = w * 0.5 - u * 2.4
  const p = (a: number, b: number): P => [x + a * u, ground - b * u]
  const thin = Math.max(1.2, u * 0.03)
  // Ground, cut in steps with its layers showing.
  const cut: P[] = [[0, ground], p(3.1, 0), p(3.25, -0.55), p(3.95, -0.55), p(4.15, -1.02), p(5.1, -1.02), p(5.35, 0.06), p(5.9, 0.42), p(6.5, 0.12), [w, ground - u * 0.05], [w, h], [0, h]]
  fill(shut(...cut), main)
  const deep = h - ground
  for (let i = 0; i < 3; i += 1) {
    const y = ground + u * 1.1 + ((deep - u * 1.1) * (i + 0.3)) / 3
    if (y < h) ink(line(...Array.from({ length: 13 }, (_, k): P => [(w * k) / 12, y + (chance(k, i, seed) - 0.5) * u * 0.12])), rest, Math.max(1.5, u * 0.05))
  }
  fill(Array.from({ length: 26 }, (_, i) => { const [a, b] = [chance(i, 1, seed) * w, ground + u * 1.2 + chance(i, 2, seed) * Math.max(0, deep - u * 1.4)]; const r = u * (0.03 + chance(i, 3, seed) * 0.05); return b + r < h ? shut([a - r, b], [a, b - r], [a + r * 1.3, b], [a, b + r]) : '' }).join(''), rest)
  // Tracks.
  const track = (r: number) => { const [a, b] = p(0.35 + r, 0.34); return `M${a.toFixed(1)} ${(b - 0.32 * u + r * u).toFixed(1)}h${((2.2 - r * 2) * u).toFixed(1)}a${((0.32 - r) * u).toFixed(1)} ${((0.32 - r) * u).toFixed(1)} 0 0 1 0 ${((0.64 - r * 2) * u).toFixed(1)}h${(-(2.2 - r * 2) * u).toFixed(1)}a${((0.32 - r) * u).toFixed(1)} ${((0.32 - r) * u).toFixed(1)} 0 0 1 0 ${(-(0.64 - r * 2) * u).toFixed(1)}Z` }
  fill(track(0), main)
  fill(track(0.09), rest)
  fill([0.4, 0.83, 1.26, 1.69, 2.12, 2.52].map((a) => disc(...p(a, 0.34), u * 0.13)).join(''), main)
  // Body, cab and arm.
  const lit = lead === 2
  const [body, arm] = lit ? [rest, accent] : [accent, accent]
  fill(shut(p(0.72, 0.68), p(2.2, 0.68), p(2.2, 0.82), p(0.72, 0.82)), main)
  fill(shut(p(0.05, 0.86), p(2.62, 0.86), p(2.62, 1.2), p(1.62, 1.42), p(1.5, 1.62), p(0.22, 1.62), p(0.05, 1.42)), body)
  ink([0.32, 0.45, 0.58, 0.71].map((a) => line(p(a, 1.05), p(a, 1.45))).join(''), main, thin * 1.4)
  const boom: P[] = [p(2.2, 1.1), p(2.5, 1.35), p(3.0, 2.75), p(3.35, 3.02), p(4.55, 2.55), p(4.5, 2.36), p(3.42, 2.66), p(3.24, 2.5), p(2.78, 1.05)]
  fill(shut(...boom), arm)
  fill(shut(p(4.3, 2.75), p(4.56, 2.8), p(4.98, 0.62), p(4.76, 0.55), p(4.36, 2.2)), arm)
  fill(shut(p(1.4, 1.5), p(1.46, 2.5), p(2.2, 2.5), p(2.48, 1.72), p(2.48, 1.2), p(1.4, 1.2)), main)
  fill(shut(p(1.55, 1.62), p(1.6, 2.38), p(2.12, 2.38), p(2.36, 1.72), p(2.36, 1.62)), mix(rest, on, 0.4))
  ink(line(p(1.9, 1.62), p(1.9, 2.38)), main, thin * 1.5)
  ink(line(p(2.7, 1.28), p(3.12, 2.3)) + line(p(3.55, 2.92), p(4.4, 2.72)), main, thin * 3.4)
  ink(line(p(2.95, 1.9), p(3.12, 2.3)) + line(p(4.05, 2.8), p(4.4, 2.72)), rest, thin * 1.7)
  fill(shut(p(5.05, 0.72), p(4.62, 0.62), p(4.28, 0.2), p(4.3, -0.28), p(4.55, -0.5), p(4.95, -0.42), p(5.12, 0.1)), main)
  fill([0, 1, 2].map((k) => shut(p(4.33 + k * 0.17, -0.3 - k * 0.07), p(4.27 + k * 0.17, -0.56 - k * 0.06), p(4.46 + k * 0.17, -0.42 - k * 0.05))).join(''), rest)
  fill([p(2.45, 1.22), p(3.22, 2.8), p(4.48, 2.6), p(4.9, 0.66)].map((q) => disc(...q, u * 0.07)).join(''), main)
  return out
}

/** A drawing sheet: a corner of the building with grid, sizes, notes and a title block. */
export function drawing({ w, h, g, n, lead, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  const m = g * 0.035
  const thin = Math.max(1, g * 0.0028)
  const u = g / 11
  // Paper grid.
  let fine = ''
  let bold = ''
  const cell = u / 2
  for (let i = 1, x = m + cell; x < w - m; i += 1, x += cell) { if (i % 4) fine += line([x, m], [x, h - m]); else bold += line([x, m], [x, h - m]) }
  for (let i = 1, y = m + cell; y < h - m; i += 1, y += cell) { if (i % 4) fine += line([m, y], [w - m, y]); else bold += line([m, y], [w - m, y]) }
  ink(fine, mix(rest, on, 0.62), thin * 0.8)
  ink(bold, mix(rest, on, 0.3), thin)
  // The plan of a floor of homes, sized to the sheet.
  const [l, t] = [m + u * 1.7, m + u * 1.7]
  const [r, b] = [w - m - u * 0.9, h - m - u * 2.4]
  const cols = Math.max(2, Math.round((r - l) / (u * 2.6)))
  const rows = Math.max(2, Math.round((b - t) / (u * 2.6)))
  const [cw, ch] = [(r - l) / cols, (b - t) / rows]
  const pick = lead > 0 ? (lead - 1) % (cols * rows) : Math.floor(cols * 0.6) + Math.floor(rows / 2) * cols
  fill(box(l + (pick % cols) * cw, t + Math.floor(pick / cols) * ch, cw, ch), accent, 0.9)
  for (let i = 0; i <= cols; i += 1) { const x = l + i * cw; ink(line([x, m + u * 1.05], [x, b + u * 0.3]) + disc(x, m + u * 0.72, u * 0.32), rest, thin * 1.4); ink(i % 2 ? line([x - u * 0.09, m + u * 0.72], [x + u * 0.09, m + u * 0.72]) : line([x, m + u * 0.62], [x, m + u * 0.82]), main, thin * 1.6) }
  for (let i = 0; i <= rows; i += 1) { const y = t + i * ch; ink(line([m + u * 1.05, y], [r + u * 0.3, y]) + disc(m + u * 0.72, y, u * 0.32), rest, thin * 1.4); ink(i % 2 ? line([m + u * 0.63, y], [m + u * 0.81, y]) : line([m + u * 0.72, y - u * 0.1], [m + u * 0.72, y + u * 0.1]), main, thin * 1.6) }
  const T = u * 0.15
  const door = u * 0.62
  let walls = ''
  let swings = ''
  let fit = ''
  for (let c = 0; c < cols; c += 1) for (let q = 0; q < rows; q += 1) {
    const [x, y] = [l + c * cw, t + q * ch]
    if (c) { const from = ch * 0.56; walls += box(x - T / 2, y, T, from) + box(x - T / 2, y + from + door, T, Math.max(0, ch - from - door)); swings += line([x, y + from], [x - door, y + from]) + `M${(x - door).toFixed(1)} ${(y + from).toFixed(1)}A${door.toFixed(1)} ${door.toFixed(1)} 0 0 0 ${x.toFixed(1)} ${(y + from + door).toFixed(1)}` }
    if (q) walls += box(x, y - T / 2, cw * 0.34, T) + box(x + cw * 0.34 + door, y - T / 2, Math.max(0, cw * 0.66 - door), T)
    const kind = Math.floor(chance(c, q, seed) * 3)
    if (kind === 0) fit += box(x + cw * 0.14, y + ch * 0.16, cw * 0.42, ch * 0.32) + line([x + cw * 0.26, y + ch * 0.16], [x + cw * 0.26, y + ch * 0.48])
    if (kind === 1) fit += disc(x + cw * 0.4, y + ch * 0.42, Math.min(cw, ch) * 0.15) + disc(x + cw * 0.4, y + ch * 0.42, Math.min(cw, ch) * 0.05)
    if (kind === 2) fit += box(x + cw * 0.14, y + ch * 0.12, cw * 0.62, ch * 0.13) + box(x + cw * 0.3, y + ch * 0.14, cw * 0.12, ch * 0.08) + box(x + cw * 0.2, y + ch * 0.55, cw * 0.36, ch * 0.2)
  }
  ink(fit, rest, thin * 1.4)
  fill(walls, main)
  ink(swings, main, thin * 1.4)
  const O = T * 1.7
  fill(box(l - O / 2, t - O / 2, r - l + O, O) + box(l - O / 2, b - O / 2, r - l + O, O) + box(l - O / 2, t, O, b - t) + box(r - O / 2, t, O, b - t), main)
  ink(Array.from({ length: cols }, (_, i) => box(l + (i + 0.28) * cw, t - O / 2, cw * 0.44, O) + box(l + (i + 0.28) * cw, b - O / 2, cw * 0.44, O)).join(''), on, thin * 1.6)
  // Size line, scale bar and title block.
  const y = b + u * 0.62
  ink(line([l, y], [r, y]) + Array.from({ length: cols + 1 }, (_, i) => line([l + i * cw - u * 0.1, y + u * 0.1], [l + i * cw + u * 0.1, y - u * 0.1])).join(''), main, thin * 1.4)
  const foot = h - m - u * 1.25
  fill(Array.from({ length: Math.max(3, Math.min(8, n)) }, (_, i) => box(l + i * u * 0.6, foot + (i % 2 ? u * 0.2 : 0), u * 0.6, u * 0.2)).join(''), main)
  const tw = Math.min(u * 4.4, (w - m * 2) * 0.42)
  const [tx, ty] = [w - m - tw, h - m - u * 1.45]
  fill(box(tx, ty, tw, u * 1.45), mix(rest, on, 0.75))
  fill(box(tx, ty, u * 0.28, u * 1.45), accent)
  fill([0, 1, 2].map((i) => box(tx + u * 0.55, ty + u * (0.28 + i * 0.36), (tw - u * 1) * [0.8, 0.55, 0.66][i], u * 0.13)).join(''), main)
  ink(box(m, m, w - m * 2, h - m * 2) + box(tx, ty, tw, u * 1.45), main, thin * 2)
  return out
}

/** A finished corner of a street: homes, trees, people and a lamp. */
export function streetscape({ w, h, g, n, at, main, rest, accent, on, seed }: Art) {
  const { out, fill, ink } = sheet()
  const base = h * 0.86
  const thin = Math.max(1, g * 0.003)
  const glass = mix(rest, on, 0.5)
  // Quiet buildings behind.
  const back = Math.max(5, Math.round((w / g) * 6))
  fill(Array.from({ length: back }, (_, i) => { const tall = base * (0.5 + chance(i, 1, seed) * 0.46); return box((i * w) / back, base - tall, (w / back) * 0.94, tall) }).join(''), mix(rest, on, 0.68))
  let x = -g * 0.03
  const widths = Array.from({ length: n }, (_, i) => 0.75 + chance(i, 4, seed) * 0.8)
  const total = widths.reduce((a, b) => a + b, 0)
  const u = Math.min(g * 0.15, base * 0.2)
  widths.forEach((share, i) => {
    const bw = ((w + g * 0.06) * share) / total
    const floors = Math.max(2, Math.round((base * (0.4 + chance(i, 5, seed) * 0.42)) / u))
    const top = base - floors * u
    const tone = [main, mix(main, on, 0.22), mix(main, rest, 0.45)][i % 3]
    fill(box(x, top, bw * 1.002, floors * u), tone)
    fill(box(x, top - u * 0.09, bw, u * 0.09), mix(tone, on, 0.3))
    const cols = Math.max(2, Math.round(bw / (u * 0.95)))
    const cw = bw / cols
    for (let f = 0; f < floors; f += 1) for (let c = 0; c < cols; c += 1) {
      const [px, py] = [x + c * cw, base - (f + 1) * u]
      const style = i % 3
      if (f === 0) { fill(box(px + cw * 0.08, py + u * 0.2, cw * 0.84, u * 0.8), c === cols - 1 && i === at ? accent : glass); continue }
      const lit = i === at && f === Math.min(2, floors - 1) && c === 0
      if (style === 0) fill(box(px + cw * 0.18, py + u * 0.16, cw * 0.64, u * 0.62), lit ? accent : glass)
      else if (style === 1) { fill(box(px + cw * 0.3, py + u * 0.14, cw * 0.4, u * 0.74), lit ? accent : glass); fill(box(px + cw * 0.2, py + u * 0.86, cw * 0.6, u * 0.05), rest) }
      else { fill(box(px + cw * 0.06, py + u * 0.14, cw * 0.88, u * 0.66), lit ? accent : glass); ink(Array.from({ length: 6 }, (_, k) => line([px + cw * (0.1 + k * 0.16), py + u * 0.5], [px + cw * (0.1 + k * 0.16), py + u * 0.8])).join('') + line([px + cw * 0.06, py + u * 0.5], [px + cw * 0.94, py + u * 0.5]), rest, thin) }
    }
    if (i % 2 === 0) fill(shut([x + bw * 0.08, base - u * 0.82], [x + bw * 0.92, base - u * 0.82], [x + bw * 0.96, base - u * 0.66], [x + bw * 0.04, base - u * 0.66]), rest)
    x += bw
  })
  fill(box(0, base, w, h - base), rest)
  fill(box(0, base + (h - base) * 0.42, w, h), main)
  fill(Array.from({ length: Math.ceil(w / (u * 1.1)) }, (_, i) => box(i * u * 1.1, base + (h - base) * 0.68, u * 0.55, Math.max(1.5, (h - base) * 0.05))).join(''), on)
  const trees = Math.max(2, Math.round((w / g) * 3))
  for (let i = 0; i < trees; i += 1) {
    const [tx, r] = [((i + 0.3 + chance(i, 7, seed) * 0.4) * w) / trees, u * (0.5 + chance(i, 8, seed) * 0.25)]
    const y = base + (h - base) * 0.18
    const leaf = mix(rest, main, 0.55)
    fill(box(tx - r * 0.05, y - r * 2, r * 0.1, r * 2), leaf)
    fill(disc(tx, y - r * 2.5, r) + disc(tx - r * 0.7, y - r * 1.9, r * 0.66) + disc(tx + r * 0.72, y - r * 2, r * 0.62), leaf)
    fill(disc(tx - r * 0.24, y - r * 2.75, r * 0.5) + disc(tx + r * 0.6, y - r * 2.2, r * 0.3), mix(leaf, on, 0.25))
  }
  fill(Array.from({ length: trees + 1 }, (_, i) => { const px = ((i + chance(i, 9, seed)) * w) / (trees + 1); const s = u * 0.62; const y = base + (h - base) * 0.3; return disc(px, y - s * 0.9, s * 0.1) + shut([px - s * 0.13, y - s * 0.76], [px + s * 0.13, y - s * 0.76], [px + s * 0.09, y], [px + s * 0.015, y], [px, y - s * 0.36], [px - s * 0.015, y], [px - s * 0.09, y]) }).join(''), on)
  return out
}
