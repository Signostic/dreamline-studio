import { useEffect, useRef, useState } from 'react'
import { drawFilm, makeShot, type Shot } from '../lib/animate'
import { easeOf } from '../lib/easing'
import { normaliseMotion } from '../lib/motion'
import type { PathPiece, Piece, Scene, TextPiece } from '../lib/scene'
import type { Motion } from '../types'

const [W, H] = [240, 136]
const BLUE = 'rgb(36, 80, 224)'
const INK = 'rgb(20, 24, 31)'
const FONT = "700 34px 'Red Hat Display'"
let picture: HTMLCanvasElement | undefined

/** A small street at dusk, standing in for a photo. */
function photo(): HTMLCanvasElement {
  if (picture) return picture
  picture = document.createElement('canvas')
  ;[picture.width, picture.height] = [W, H]
  const ctx = picture.getContext('2d')!
  const block = (colour: string, x: number, y: number, w: number, h: number) => { ctx.fillStyle = colour; ctx.fillRect(x, y, w, h) }
  block('#c9d6ff', 0, 0, W, H)
  block('#8fa8f5', 0, 78, W, 58)
  ;[[14, 40, 50], [72, 18, 44], [124, 54, 40], [172, 30, 54]].forEach(([x, y, w], i) => {
    block(i === 1 ? '#2450e0' : '#14181f', x, y, w, H)
    for (let a = 0; a < 3; a += 1) for (let b = 0; b < 5; b += 1) if ((a * 3 + b + i) % 4) block((a + b + i) % 3 ? '#5b7bea' : '#ffd37a', x + 7 + a * ((w - 8) / 3), y + 9 + b * 16, 7, 9)
  })
  return picture
}

function words(text: string, x: number, y: number, part: string): TextPiece[] {
  const pen = document.createElement('canvas').getContext('2d')!
  pen.font = FONT
  let at = x
  return text.split(' ').map((word) => {
    const w = pen.measureText(word).width
    const piece: TextPiece = { type: 'text', part, clips: [], alpha: 1, x: at, y, w, h: 42, text: word, base: y + 33, font: FONT, fill: INK, spacing: '0px', line: 0, run: 1, numeric: /^\d+$/.test(word) ? word : undefined }
    at += w + 9
    return piece
  })
}

function bars(part: string, x: number, w: number): PathPiece[] {
  return [40, 72, 56, 96, 64, 84].map((h, i) => {
    const width = w / 6 - 5
    const [left, top] = [x + (i * w) / 6, H - h - 8]
    const path = new Path2D()
    path.moveTo(left, top)
    path.lineTo(left + width, top + 7)
    path.lineTo(left + width, H - 8)
    path.lineTo(left, H - 8)
    path.closePath()
    return { type: 'path', part, clips: [], alpha: 1, x: left, y: top, w: width, h, path, matrix: new DOMMatrix(), fill: i === 3 ? BLUE : '#9db2f5', stroke: '', width: 1, cap: 'butt', join: 'miter', dash: [], length: 2 * (h + width) }
  })
}

/** A tiny page with the kind of part the movement is for. */
function scene(kind: string, number: boolean): Scene {
  let pieces: Piece[]
  let parts: Scene['parts']
  if (kind === 'text') {
    pieces = words(number ? '1,250 homes' : 'Look up', number ? 16 : 48, 47, 'a')
    parts = [{ id: 'a', kind: 'text', x: pieces[0].x, y: 47, w: pieces[1].x + pieces[1].w - pieces[0].x, h: 42 }]
  } else if (kind === 'photo') {
    pieces = [{ type: 'image', part: 'a', clips: [], alpha: 1, x: 40, y: 16, w: 160, h: 104, image: photo(), photo: true }]
    parts = [{ id: 'a', kind, x: 40, y: 16, w: 160, h: 104 }]
  } else if (kind === 'page') {
    pieces = [{ type: 'image', part: 'p', clips: [], alpha: 1, x: 0, y: 0, w: 120, h: H, image: photo(), photo: true }, ...words('Home', 128, 8, 'a'), ...bars('m', 130, 104)]
    parts = [{ id: 'p', kind: 'photo', x: 0, y: 0, w: 120, h: H }, { id: 'a', kind: 'text', x: 128, y: 8, w: 100, h: 42 }, { id: 'm', kind: 'motif', make: 'skyline', x: 130, y: 32, w: 104, h: 96 }]
    for (const piece of pieces) if (piece.type === 'path') { piece.path = new Path2D(); const top = H - 8 - piece.h * 0.7; piece.path.rect(piece.x, top, piece.w, piece.h * 0.7); piece.y = top; piece.h *= 0.7 }
  } else {
    pieces = bars('a', 48, 144)
    parts = [{ id: 'a', kind: 'motif', make: 'skyline', x: 48, y: 32, w: 144, h: 96 }]
  }
  return { width: W, height: H, ground: 'rgb(255, 255, 255)', pieces, parts }
}

/** A picture of one movement. It plays once as it comes into view, rests part of the way through so each one looks different, and plays again under the pointer. */
export function MotionTile({ label, about, kind, motion, on, number, onPick }: { label: string; about?: string; kind: string; motion: Partial<Motion>; on: boolean; number?: boolean; onPick: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [over, setOver] = useState(false)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.6 })
    io.observe(canvas.current!)
    return () => io.disconnect()
  }, [])
  const key = JSON.stringify(motion)
  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    let live = true
    let frame = 0
    const start = () => {
      if (!live) return
      const shot: Shot = makeShot(scene(kind, Boolean(number)), normaliseMotion({ seconds: 3.4, pace: 'steady', ending: 'hold', ...(JSON.parse(key) as Partial<Motion>) })!)
      const began = performance.now()
      const scale = el.width / W
      const rest = kind === 'page' ? 0.95 : 0.42
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const tick = (now: number) => {
        const t = (now - began) / 1000
        const done = !over && (still || !seen || t > 2.6)
        drawFilm(ctx, [shot], done ? rest : t % shot.seconds, scale)
        if (!done) frame = window.requestAnimationFrame(tick)
      }
      tick(began)
    }
    // Resting pictures are drawn when the panel has a moment, so it opens at once.
    const timer = window.setTimeout(() => void document.fonts.load(FONT).then(start), over ? 0 : 30)
    return () => { live = false; window.clearTimeout(timer); window.cancelAnimationFrame(frame) }
  }, [over, seen, key, kind, number])
  return (
    <button type="button" className={`motion-tile${on ? ' is-on' : ''}`} aria-pressed={on} title={about} onClick={onPick} onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)} onFocus={() => setOver(true)} onBlur={() => setOver(false)}>
      <canvas ref={canvas} width={W} height={H} aria-hidden="true" />
      <span>{label}</span>
    </button>
  )
}

/** The shape of an easing curve, from left to right. */
export function EaseCurve({ id }: { id: string }) {
  const f = easeOf(id)
  const points = Array.from({ length: 41 }, (_, i) => `${(4 + (i / 40) * 40).toFixed(1)},${(30 - f(i / 40) * 20).toFixed(1)}`).join(' ')
  return (
    <svg viewBox="0 0 48 36" aria-hidden="true">
      <path d="M4 30H44M4 10H44" stroke="currentColor" strokeWidth="1" opacity=".22" fill="none" />
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}
