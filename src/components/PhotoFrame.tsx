import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { TreatedPhoto } from './TreatedPhoto'
import { backdropsFor } from '../lib/apertures'
import { useCanvas } from '../lib/canvas'
import type { PhotoState } from '../types'

type Props = {
  photo: PhotoState
  clipPath?: string
  treated?: boolean
  interactive?: boolean
  onPan?: (focalX: number, focalY: number) => void
  onSelect?: () => void
  className?: string
  style?: CSSProperties
  slot?: number
}

export function PhotoFrame({
  photo,
  clipPath,
  treated,
  interactive,
  onPan,
  onSelect,
  className,
  style,
  slot,
}: Props) {
  const drag = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null)
  const canvas = useCanvas()
  const frame = useRef<HTMLDivElement>(null)
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null)
  const backdrops = canvas && photo.src ? backdropsFor(canvas.layout, canvas.page) : []
  const hasBackdrops = backdrops.length > 0

  // Windows are placed on the page, so find where this photo sits on it.
  useLayoutEffect(() => {
    if (!hasBackdrops) return
    const board = frame.current?.closest('.artboard') as HTMLElement | null
    if (!frame.current || !board) return
    const page = board.getBoundingClientRect()
    const box = frame.current.getBoundingClientRect()
    const scale = page.width / board.offsetWidth || 1
    const x = (box.left - page.left) / scale
    const y = (box.top - page.top) / scale
    if (!origin || Math.abs(origin.x - x) > 0.25 || Math.abs(origin.y - y) > 0.25) setOrigin({ x, y })
  })

  const selectSlot = () => {
    onSelect?.()
    if (slot != null) canvas?.onSelectPhoto?.(slot)
  }

  return (
    <div
      ref={frame}
      className={`photo-frame${interactive ? ' is-live' : ''}${className ? ` ${className}` : ''}`}
      data-photo-slot={slot}
      style={{ ...style, clipPath }}
      onClick={() => {
        if (interactive) selectSlot()
      }}
      onPointerDown={(e) => {
        if (interactive) selectSlot()
        if (!interactive || !onPan) return
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { x: e.clientX, y: e.clientY, fx: photo.focalX, fy: photo.focalY }
      }}
      onPointerMove={(e) => {
        if (!drag.current || !onPan) return
        const box = e.currentTarget.getBoundingClientRect()
        const dx = ((e.clientX - drag.current.x) / box.width) * 100
        const dy = ((e.clientY - drag.current.y) / box.height) * 100
        const nextX = Math.min(100, Math.max(0, drag.current.fx - dx))
        const nextY = Math.min(100, Math.max(0, drag.current.fy - dy))
        onPan(nextX, nextY)
      }}
      onPointerUp={() => {
        drag.current = null
      }}
      onPointerCancel={() => {
        drag.current = null
      }}
    >
      {photo.src ? (
      <img
        src={photo.src}
        alt=""
        draggable={false}
        style={{
          objectPosition: `${photo.focalX}% ${photo.focalY}%`,
          transform: `scale(${photo.zoom / 100})`,
          transformOrigin: `${photo.focalX}% ${photo.focalY}%`,
          filter: treated ? 'grayscale(1) brightness(0.78) contrast(1.04)' : undefined,
        }}
      />
      ) : null}
      {origin
        ? backdrops.map((item) => (
            <div
              key={item.id}
              data-backdrop={item.id}
              style={{
                position: 'absolute',
                inset: 0,
                opacity: item.opacity / 100,
                clipPath: `polygon(${item.points.map(([x, y]) => `${(x - origin.x).toFixed(2)}px ${(y - origin.y).toFixed(2)}px`).join(', ')})`,
                pointerEvents: 'none',
              }}
            >
              <TreatedPhoto
                photo={photo}
                treatment={item.treatment}
                colour={item.colour}
                surface={canvas!.surface}
                style={{ width: '100%', height: '100%' }}
              />
            </div>
          ))
        : null}
      {treated ? <div className="blue-grey-wash" /> : null}
    </div>
  )
}
