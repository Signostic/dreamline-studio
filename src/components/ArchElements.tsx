import type { CSSProperties, MouseEvent } from 'react'
import { PhotoFrame } from './PhotoFrame'
import { LotGrid, ProgressLot, WindowBuilding } from './Marks'
import { EditableText, useCanvas } from '../lib/canvas'
import { COLOUR, ink, isLight, windowClip } from '../lib/brand'
import { colourForPart, defaultPartFill, partFill } from '../lib/parts'
import type {
  ArchElement,
  BuildingMode,
  GraphicCorner,
  LandLot,
  PhotoState,
  StageState,
  Surface,
} from '../types'

export const ARCH_ELEMENTS: { id: ArchElement; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'building', label: 'Isometric building' },
  { id: 'lot-grid', label: 'Subdivision parcels' },
  { id: 'skewed-window', label: 'Skewed aperture' },
  { id: 'twin-windows', label: 'Twin photo reveals' },
  { id: 'elevation-ruler', label: 'Datum ruler' },
  { id: 'massing-bars', label: 'Massing bars' },
  { id: 'stage-strip', label: 'Delivery sequence' },
  { id: 'pull-quote', label: 'Pull-quote anchor' },
  { id: 'site-grid', label: 'Site-grid overlay' },
  { id: 'l-frame', label: 'Hairline frame' },
  { id: 'stepped-facade', label: 'Stepped facade' },
  { id: 'north-datum', label: 'North datum' },
]

export const BUILDING_MODES: { id: BuildingMode; label: string }[] = [
  { id: 'full', label: 'Full isometric' },
  { id: 'outline', label: 'Architectural outline' },
  { id: 'cropped', label: 'Cropped corner bleed' },
  { id: 'single-wing', label: 'Single-wing' },
  { id: 'twin-towers', label: 'Twin towers' },
  { id: 'stacked', label: 'Stacked storeys' },
]

export function graphicCornerStyle(
  corner: GraphicCorner,
  w: number,
  canvasW: number,
  canvasH: number,
  pad: number,
): CSSProperties {
  if (corner === 'off') return { display: 'none' }
  const h = w * 1.12
  const map: Record<Exclude<GraphicCorner, 'off'>, CSSProperties> = {
    'upper-left': { top: pad, left: pad },
    'upper-right': { top: pad, right: pad },
    'lower-left': { bottom: pad, left: pad },
    'lower-right': { bottom: pad, right: pad },
  }
  return {
    position: 'absolute',
    width: Math.min(w, canvasW - pad * 2),
    height: Math.min(h, canvasH - pad * 2),
    zIndex: 5,
    ...map[corner],
  }
}

export type CornerSafeArea = {
  graphic: CSSProperties
  text: CSSProperties
  graphicWidth: number
  graphicHeight: number
  gap: number
}

export function cornerSafeArea(
  corner: GraphicCorner,
  canvasW: number,
  canvasH: number,
  pad: number,
  share = 0.3,
  bleed = false,
): CornerSafeArea {
  if (corner === 'off') {
    return {
      graphic: { display: 'none' },
      text: { position: 'relative', maxWidth: '100%' },
      graphicWidth: 0,
      graphicHeight: 0,
      gap: 0,
    }
  }

  const gap = Math.max(18, Math.round(pad * 0.4))
  const inset = bleed ? 0 : pad
  const maxW = Math.min(canvasW * (bleed ? Math.max(share, 0.32) : share), canvasW - inset * 2)
  const maxH = Math.min(canvasH * (bleed ? 0.46 : 0.4), canvasH - inset * 2)
  let graphicWidth = maxW
  let graphicHeight = graphicWidth * 1.22
  if (graphicHeight > maxH) {
    graphicHeight = maxH
    graphicWidth = graphicHeight / 1.22
  }

  const graphic = graphicCornerStyle(corner, graphicWidth, canvasW, canvasH, inset)
  graphic.width = graphicWidth
  graphic.height = graphicHeight

  const reserve = graphicWidth + gap
  const textWidth = Math.max(120, canvasW - pad * 2 - reserve)
  const onLeft = corner === 'upper-left' || corner === 'lower-left'

  return {
    graphic,
    text: {
      position: 'relative',
      zIndex: 3,
      pointerEvents: 'none',
      width: textWidth,
      maxWidth: textWidth,
      marginLeft: onLeft ? reserve : 0,
      marginRight: onLeft ? 0 : reserve,
      alignSelf: onLeft ? 'flex-end' : 'flex-start',
    },
    graphicWidth,
    graphicHeight,
    gap,
  }
}

function clickPart(
  event: MouseEvent,
  id: string,
  canvas: ReturnType<typeof useCanvas>,
) {
  if (!canvas?.interactive) return
  event.stopPropagation()
  canvas.onSelectPart?.(id, event.clientX, event.clientY)
}

export function ArchGraphic({
  element,
  surface,
  lots,
  photo,
  stages,
  stageStates,
  quote,
  floors,
  bays,
  mode,
  style,
}: {
  element: ArchElement
  surface: Surface
  accent?: boolean
  choice?: string
  lots: LandLot[]
  photo?: PhotoState
  stages: number
  stageStates: StageState[]
  quote?: string
  floors: number
  bays: number
  mode?: BuildingMode
  style?: CSSProperties
  corner?: GraphicCorner
}) {
  const canvas = useCanvas()
  const layout = canvas?.layout
  const inkColour = ink(surface)
  const fill = defaultPartFill(surface)
  const hair = isLight(surface) ? COLOUR.steel : COLOUR.mist
  const interactive = Boolean(canvas?.interactive)

  if (element === 'none') return null

  if (element === 'skewed-window') {
    return (
      <div style={{ ...style, overflow: 'visible' }}>
        <svg viewBox="0 0 220 196" style={{ position: 'absolute', inset: '-8%', width: '116%', height: '116%', pointerEvents: 'none' }}>
          <line x1="8" y1="28" x2="212" y2="118" stroke={hair} strokeWidth="0.8" />
          <line x1="8" y1="168" x2="212" y2="196" stroke={hair} strokeWidth="0.8" />
        </svg>
        {photo ? (
          <PhotoFrame photo={photo} clipPath={windowClip(false)} style={{ width: '100%', height: '100%' }} />
        ) : (
          <div
            data-part="reveal-0"
            className={interactive ? 'is-clickable' : undefined}
            onClick={(event) => clickPart(event, 'reveal-0', canvas)}
            style={{
              width: '100%',
              height: '100%',
              background: partFill(surface, colourForPart(layout ?? ({} as never), 'reveal-0'), fill),
              clipPath: windowClip(false),
            }}
          />
        )}
      </div>
    )
  }

  if (element === 'twin-windows') {
    return (
      <div style={{ ...style, display: 'flex', gap: '8%', alignItems: 'flex-end' }}>
        {[0, 1].map((i) => {
          const id = `reveal-${i}`
          const selected = layout?.selectedPart === id
          return (
            <div
              key={id}
              data-part={id}
              className={interactive ? 'is-clickable' : undefined}
              onClick={(event) => clickPart(event, id, canvas)}
              style={{
                flex: 1,
                height: i === 0 ? '78%' : '100%',
                outline: selected ? `1.5px solid ${COLOUR.cobalt}` : 'none',
                outlineOffset: 4,
              }}
            >
              {photo && i === 0 ? (
                <PhotoFrame photo={photo} clipPath={windowClip(false)} style={{ width: '100%', height: '100%' }} />
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    background: partFill(
                      surface,
                      colourForPart(layout ?? ({} as never), id),
                      i === 1 ? COLOUR.cobalt : fill,
                    ),
                    clipPath: windowClip(i === 1),
                  }}
                />
              )}
            </div>
          )
        })}
      </div>
    )
  }

  if (element === 'building') {
    return (
      <WindowBuilding
        surface={surface}
        floors={floors}
        bays={bays}
        mode={mode ?? layout?.buildingMode}
        style={{ ...style, height: 'auto' }}
      />
    )
  }

  if (element === 'lot-grid') {
    return <LotGrid surface={surface} lots={lots} lotStyle={layout?.lotStyle} style={style} />
  }

  if (element === 'l-frame') {
    const v = partFill(surface, colourForPart(layout ?? ({} as never), 'frame-v'), COLOUR.cobalt)
    const h = partFill(surface, colourForPart(layout ?? ({} as never), 'frame-h'), fill)
    return (
      <div style={{ ...style, pointerEvents: interactive ? 'auto' : 'none' }}>
        <div
          data-part="frame-v"
          className={interactive ? 'is-clickable' : undefined}
          onClick={(event) => clickPart(event, 'frame-v', canvas)}
          style={{ position: 'absolute', left: 0, top: 0, width: 2, height: '100%', background: v }}
        />
        <div
          data-part="frame-h"
          className={interactive ? 'is-clickable' : undefined}
          onClick={(event) => clickPart(event, 'frame-h', canvas)}
          style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: 2, background: h }}
        />
      </div>
    )
  }

  if (element === 'stepped-facade' || element === 'massing-bars') {
    const heights = element === 'massing-bars' ? [0.38, 0.62, 1, 0.74] : [0.42, 0.68, 1, 0.78]
    return (
      <div style={{ ...style, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, flex: 1 }}>
          {heights.map((h, i) => {
            const id = `bar-${i}`
            const selected = layout?.selectedPart === id
            const colour = partFill(
              surface,
              colourForPart(layout ?? ({} as never), id),
              i === 2 ? COLOUR.cobalt : fill,
            )
            return (
              <div
                key={id}
                data-part={id}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => clickPart(event, id, canvas)}
                style={{
                  flex: 1,
                  height: `${h * 100}%`,
                  background: colour,
                  outline: selected ? `1.5px solid ${COLOUR.cobalt}` : 'none',
                  outlineOffset: 3,
                }}
              />
            )
          })}
        </div>
        <div style={{ height: 1, background: hair, marginTop: 8 }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
          {heights.map((_, i) => (
            <span
              key={i}
              style={{
                flex: 1,
                textAlign: 'center',
                fontFamily: 'Hanken Grotesk, Arial, sans-serif',
                fontSize: 10,
                color: inkColour,
              }}
            >
              {String(i + 1).padStart(2, '0')}
            </span>
          ))}
        </div>
      </div>
    )
  }

  if (element === 'elevation-ruler') {
    return (
      <div style={{ ...style, display: 'flex', gap: 12 }}>
        <div style={{ width: 1, background: fill, position: 'relative' }}>
          {Array.from({ length: 5 }, (_, i) => {
            const id = `datum-${i}`
            const selected = layout?.selectedPart === id
            const colour = partFill(
              surface,
              colourForPart(layout ?? ({} as never), id),
              selected ? (isLight(surface) ? COLOUR.coral : COLOUR.lamp) : fill,
            )
            return (
              <div
                key={id}
                data-part={id}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => clickPart(event, id, canvas)}
                style={{
                  position: 'absolute',
                  left: -3,
                  top: `${i * 24}%`,
                  width: 7,
                  height: 7,
                  background: colour,
                }}
              />
            )
          })}
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: i % 2 === 0 ? 22 : 10, height: 1, background: inkColour }} />
              {i % 2 === 0 ? (
                <span style={{ color: inkColour, fontSize: 10, fontFamily: 'Hanken Grotesk, Arial, sans-serif' }}>
                  {`${(8 - i) * 3}`}
                </span>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (element === 'stage-strip') {
    const n = Math.max(2, Math.min(7, stages))
    return (
      <div style={{ ...style, display: 'flex', alignItems: 'center', gap: 0 }}>
        {Array.from({ length: n }, (_, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1 }}>
              <ProgressLot
                state={stageStates[i] ?? 'to-come'}
                surface={surface}
                uid={`arch-stage-${i}`}
                active={layout?.selectedPart === `stage-${i}`}
                index={i}
              />
              <span style={{ fontFamily: 'Hanken Grotesk, Arial, sans-serif', fontSize: 10, color: inkColour }}>
                {String(i + 1).padStart(2, '0')}
              </span>
            </div>
            {i < n - 1 ? <div style={{ width: 18, height: 1, background: hair, flex: '0 0 auto' }} /> : null}
          </div>
        ))}
      </div>
    )
  }

  if (element === 'north-datum' || element === 'site-grid') {
    const accent = partFill(
      surface,
      colourForPart(layout ?? ({} as never), 'grid-accent'),
      isLight(surface) ? COLOUR.coral : COLOUR.lamp,
    )
    return (
      <svg
        viewBox="0 0 200 200"
        style={style}
        aria-hidden={!interactive}
        data-part="grid-accent"
        className={interactive ? 'is-clickable' : undefined}
        onClick={(event) => clickPart(event, 'grid-accent', canvas)}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1={20 + i * 40} y1="12" x2={20 + i * 40} y2="188" stroke={hair} strokeWidth="0.7" />
            <line x1="12" y1={20 + i * 40} x2="188" y2={20 + i * 40} stroke={hair} strokeWidth="0.7" />
          </g>
        ))}
        <rect x="96" y="96" width="8" height="8" fill={accent} />
        <line x1="100" y1="12" x2="100" y2="188" stroke={accent} strokeWidth="1.2" />
        {element === 'north-datum' ? (
          <text x="100" y="198" textAnchor="middle" fill={inkColour} fontSize="11" fontFamily="Hanken Grotesk, Arial, sans-serif">
            N
          </text>
        ) : null}
      </svg>
    )
  }

  if (element === 'pull-quote') {
    const bar = partFill(
      surface,
      colourForPart(layout ?? ({} as never), 'quote-bar'),
      isLight(surface) ? COLOUR.coral : COLOUR.lamp,
    )
    return (
      <div
        style={{
          ...style,
          display: 'flex',
          gap: 16,
          alignItems: 'stretch',
          background: 'transparent',
          padding: '8px 0',
        }}
      >
        <div
          data-part="quote-bar"
          className={interactive ? 'is-clickable' : undefined}
          onClick={(event) => clickPart(event, 'quote-bar', canvas)}
          style={{ width: 3, background: bar, flex: '0 0 auto' }}
        />
        <div className="t-title" style={{ fontSize: 22, lineHeight: 1.15, color: inkColour, padding: '10px 0' }}>
          <EditableText value={quote || 'Life, better placed'} copyKey="pull" />
        </div>
      </div>
    )
  }

  return null
}
