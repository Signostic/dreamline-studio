import { useRef, type CSSProperties } from 'react'
import type { PhotoState } from '../types'

type Props = {
  photo: PhotoState
  clipPath?: string
  treated?: boolean
  interactive?: boolean
  onPan?: (focalX: number, focalY: number) => void
  className?: string
  style?: CSSProperties
}

export function PhotoFrame({
  photo,
  clipPath,
  treated,
  interactive,
  onPan,
  className,
  style,
}: Props) {
  const drag = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null)

  return (
    <div
      className={`photo-frame${interactive ? ' is-live' : ''}${className ? ` ${className}` : ''}`}
      style={{ ...style, clipPath }}
      onPointerDown={(e) => {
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
      {treated ? <div className="blue-grey-wash" /> : null}
    </div>
  )
}
