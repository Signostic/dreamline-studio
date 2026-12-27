import { useEffect, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { drawFilm, filmLength, type Shot } from '../lib/animate'

/** Plays the animation over the page. The same drawing is used for the saved video. */
export function MotionPlayer({ load, watch, scale, width, height, once, onClose, onError }: {
  load: () => Promise<Shot[]>
  /** Reads the page again whenever this changes. */
  watch: unknown
  scale: number
  width: number
  height: number
  once: boolean
  onClose: () => void
  onError: (message: string) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const barRef = useRef<HTMLInputElement>(null)
  const timeRef = useRef<HTMLSpanElement>(null)
  const over = useRef<{ x: number; y: number } | null>(null)
  const wake = useRef<() => void>(() => undefined)
  const at = useRef(0)
  const [shots, setShots] = useState<Shot[] | null>(null)
  const [playing, setPlaying] = useState(true)
  const latest = useRef({ load, onClose, onError })
  latest.current = { load, onClose, onError }
  const total = shots ? filmLength(shots) : 0
  const ratio = Math.min(2, Math.max(0.2, scale * window.devicePixelRatio))

  useEffect(() => {
    let live = true
    const timer = window.setTimeout(() => {
      latest.current.load().then((next) => { if (live) setShots(next) }, () => { if (live) { latest.current.onError('This page could not be played.'); latest.current.onClose() } })
    }, 80)
    return () => { live = false; window.clearTimeout(timer) }
  }, [watch])

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx || !shots) return
    at.current = Math.min(at.current, total)
    let frame = 0
    let before = performance.now()
    const show = () => {
      drawFilm(ctx, shots, at.current, ratio)
      if (barRef.current) barRef.current.value = String(at.current)
      if (timeRef.current) timeRef.current.textContent = `${at.current.toFixed(1)} of ${total} seconds`
    }
    /** Hands the lead to whatever the pointer is over, on the page that is showing. */
    const roll = (past: number) => {
      let before = 0
      let i = 0
      while (i < shots.length - 1 && at.current >= before + shots[i].seconds) before += shots[i++].seconds
      const [first, page] = [shots[0].scene, shots[i].scene]
      const k = Math.min(first.width / page.width, first.height / page.height)
      const spot = over.current
      shots[i].roll?.point(...(spot ? [(spot.x * first.width - (first.width - page.width * k) / 2) / k, (spot.y * first.height - (first.height - page.height * k) / 2) / k] : []))
      return shots[i].roll?.step(past) ?? false
    }
    const tick = (now: number) => {
      const past = Math.min(0.1, (now - before) / 1000)
      before = now
      frame = 0
      const busy = roll(past)
      if (playing) {
        at.current += past
        if (at.current >= total) {
          if (once) return latest.current.onClose()
          at.current %= total
        }
      }
      show()
      if (playing || busy) frame = window.requestAnimationFrame(tick)
    }
    wake.current = () => { if (!frame) { before = performance.now(); frame = window.requestAnimationFrame(tick) } }
    show()
    if (playing) frame = window.requestAnimationFrame(tick)
    return () => { window.cancelAnimationFrame(frame); wake.current = () => undefined }
  }, [shots, playing, ratio, total, once])

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') latest.current.onClose()
      else if (event.key === ' ' && !/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(document.activeElement?.tagName ?? '')) setPlaying((on) => !on)
      else return
      event.preventDefault()
      event.stopPropagation()
    }
    // A layout that plays itself gives way to whatever is pressed next. One that was asked to play stops when the page is pressed.
    const press = (event: PointerEvent) => {
      const target = event.target as Element
      if (!target.closest('.motion-bar') && (once || target === canvasRef.current)) latest.current.onClose()
    }
    window.addEventListener('keydown', key, true)
    window.addEventListener('pointerdown', press, true)
    return () => {
      window.removeEventListener('keydown', key, true)
      window.removeEventListener('pointerdown', press, true)
    }
  }, [once])

  return (
    <div className="motion-player" onContextMenu={(event) => event.stopPropagation()}>
      <canvas ref={canvasRef} width={Math.round(width * ratio)} height={Math.round(height * ratio)} role="img" aria-label="Animation preview"
        onPointerMove={(event) => { const box = event.currentTarget.getBoundingClientRect(); over.current = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }; wake.current() }}
        onPointerLeave={() => { over.current = null; wake.current() }} />
      <div className="motion-bar">
        <button type="button" className="icon-button" aria-label={playing ? 'Pause' : 'Play'} title={playing ? 'Pause' : 'Play'} disabled={!shots} onClick={() => setPlaying(!playing)}>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <input
          ref={barRef}
          type="range"
          aria-label="Place in the animation"
          min={0}
          max={total || 1}
          step={0.02}
          defaultValue={0}
          disabled={!shots}
          onChange={(event) => {
            at.current = Number(event.target.value)
            setPlaying(false)
            const ctx = canvasRef.current?.getContext('2d')
            if (ctx && shots) drawFilm(ctx, shots, at.current, ratio)
            if (timeRef.current) timeRef.current.textContent = `${at.current.toFixed(1)} of ${total} seconds`
          }}
        />
        <span ref={timeRef} />
        <button type="button" className="ghost" onClick={onClose}>Back to editing</button>
      </div>
    </div>
  )
}
