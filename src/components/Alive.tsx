import { useEffect, useState, type ReactNode } from 'react'
import { LiveClock } from './LiveArt'

/** Plays the moving drawings inside it while the pointer or the keyboard is on them. */
export function Alive({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false)
  const [t, setT] = useState(0)
  useEffect(() => {
    if (!on || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const began = performance.now()
    let frame = window.requestAnimationFrame(function tick(now) {
      setT((Math.max(0, now - began) / 6000) % 1)
      frame = window.requestAnimationFrame(tick)
    })
    return () => { window.cancelAnimationFrame(frame); setT(0) }
  }, [on])
  return <div onPointerOver={() => setOn(true)} onPointerLeave={() => setOn(false)} onFocus={() => setOn(true)} onBlur={() => setOn(false)} style={{ display: 'contents' }}><LiveClock value={t}>{children}</LiveClock></div>
}
