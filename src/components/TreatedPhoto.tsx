import type { CSSProperties } from 'react'
import { COLOUR } from '../lib/brand'
import { coverScale } from '../lib/elementSettings'
import { partFill } from '../lib/parts'
import type { ElementPhotoRef, PartColour, PhotoState, PhotoTreatment, Surface } from '../types'

export function photoFromRef(
  ref: ElementPhotoRef | undefined,
  background?: PhotoState,
): PhotoState | undefined {
  if (!ref || ref.follow === 'background') return background
  if (!ref.src) return background
  return {
    src: ref.src,
    name: ref.name,
    focalX: ref.focalX,
    focalY: ref.focalY,
    zoom: ref.zoom,
    custom: true,
    skyGardens: false,
  }
}

export function treatmentFilter(treatment: PhotoTreatment): string | undefined {
  if (treatment === 'monochrome') return 'grayscale(1) contrast(1.08) brightness(0.96)'
  if (treatment === 'duotone') return 'grayscale(1) contrast(1.12)'
  if (treatment === 'grade') return 'saturate(1.18) contrast(1.08) brightness(0.94)'
  if (treatment === 'selective') return 'grayscale(0.15) contrast(1.06)'
  return undefined
}

export function TreatedPhoto({
  photo,
  treatment = 'original',
  colour = 'cobalt',
  surface,
  rotate = 0,
  clipPath,
  style,
}: {
  photo: PhotoState
  treatment?: PhotoTreatment
  colour?: PartColour
  surface: Surface
  rotate?: number
  clipPath?: string
  style?: CSSProperties
}) {
  const tint = partFill(surface, colour, COLOUR.cobalt)
  const scale = (photo.zoom / 100) * coverScale(rotate)
  return (
    <div
      className="photo-frame treated-photo"
      style={{
        ...style,
        clipPath,
        overflow: 'hidden',
        position: 'relative',
        background: COLOUR.basalt,
      }}
    >
      {photo.src ? (
        <img
          src={photo.src}
          alt=""
          draggable={false}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: `${photo.focalX}% ${photo.focalY}%`,
            transform: `rotate(${rotate}deg) scale(${scale})`,
            transformOrigin: `${photo.focalX}% ${photo.focalY}%`,
            filter: treatmentFilter(treatment),
          }}
        />
      ) : null}
      {treatment === 'duotone' ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: tint,
            mixBlendMode: 'color',
            pointerEvents: 'none',
          }}
        />
      ) : null}
      {treatment === 'grade' ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: tint,
            mixBlendMode: 'soft-light',
            opacity: 0.42,
            pointerEvents: 'none',
          }}
        />
      ) : null}
      {treatment === 'selective' ? (
        <>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: COLOUR.basalt,
              mixBlendMode: 'saturation',
              opacity: 0.55,
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: tint,
              mixBlendMode: 'color',
              opacity: 0.38,
              pointerEvents: 'none',
            }}
          />
        </>
      ) : null}
      {treatment === 'monochrome' ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: COLOUR.basalt,
            mixBlendMode: 'multiply',
            opacity: 0.08,
            pointerEvents: 'none',
          }}
        />
      ) : null}
    </div>
  )
}
