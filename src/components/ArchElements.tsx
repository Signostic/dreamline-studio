import type { CSSProperties, MouseEvent } from 'react'
import { PhotoFrame } from './PhotoFrame'
import { LotGrid, ProgressLot, WindowBuilding } from './Marks'
import { EditableText, useCanvas } from '../lib/canvas'
import { COLOUR, ink, isLight, windowClip } from '../lib/brand'
import { colourForPart, defaultPartFill, partFill, styleForPart } from '../lib/parts'
import { htmlPartPaint, stripePatternId } from '../lib/partPaint'
import { ELEMENT_KINDS, layerPartId } from '../lib/elements'
import { HeroNumber } from './HeroNumber'
import type {
  ArchElement,
  BuildingMode,
  GraphicCorner,
  LandLot,
  PartStyle,
  PhotoState,
  StageState,
  Surface,
} from '../types'

export const ARCH_ELEMENTS: { id: ArchElement; label: string }[] = [
  { id: 'none', label: 'None' },
  ...ELEMENT_KINDS,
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

function clickPrefixed(
  event: MouseEvent,
  id: string,
  canvas: ReturnType<typeof useCanvas>,
  partPrefix?: string,
) {
  clickPart(event, partPrefix ? layerPartId(partPrefix, id) : id, canvas)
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
  partPrefix,
  metric,
  metricUnit,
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
  partPrefix?: string
  metric?: string
  metricUnit?: string
}) {
  const canvas = useCanvas()
  const layout = canvas?.layout
  const inkColour = ink(surface)
  const fill = defaultPartFill(surface)
  const hair = isLight(surface) ? COLOUR.steel : COLOUR.mist
  const interactive = Boolean(canvas?.interactive)
  const pid = (id: string) => (partPrefix ? layerPartId(partPrefix, id) : id)
  const colourOf = (id: string) => {
    const prefixed = colourForPart(layout ?? ({} as never), pid(id))
    if (prefixed !== 'default') return prefixed
    return colourForPart(layout ?? ({} as never), id)
  }
  const selectedOf = (id: string) =>
    layout?.selectedPart === pid(id) || layout?.selectedPart === id
  const styleOf = (id: string): PartStyle =>
    styleForPart(layout, pid(id), styleForPart(layout, id, 'solid'))
  const htmlPaint = (id: string, colour: string) => htmlPartPaint(styleOf(id), colour)
  const svgPaint = (id: string, colour: string) => {
    const shape = styleOf(id)
    const patternId = stripePatternId(pid(id), colour)
    return {
      shape,
      patternId,
      fill: shape === 'outlined' ? 'none' : shape === 'striped' ? `url(#${patternId})` : colour,
      stroke: shape === 'solid' ? 'none' : colour,
      strokeWidth: shape === 'outlined' ? 2.25 : shape === 'striped' ? 1.5 : 0,
    }
  }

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
            data-part={pid('reveal-0')}
            className={interactive ? 'is-clickable' : undefined}
            onClick={(event) => clickPrefixed(event, 'reveal-0', canvas, partPrefix)}
            style={{
              width: '100%',
              height: '100%',
              ...htmlPaint('reveal-0', partFill(surface, colourOf('reveal-0'), fill)),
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
          const selected = selectedOf(id)
          return (
            <div
              key={id}
              data-part={pid(id)}
              className={interactive ? 'is-clickable' : undefined}
              onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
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
                    ...htmlPaint(id, partFill(surface, colourOf(id), i === 1 ? COLOUR.cobalt : fill)),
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
        partPrefix={partPrefix}
        style={{ ...style, height: 'auto' }}
      />
    )
  }

  if (element === 'lot-grid') {
    return <LotGrid surface={surface} lots={lots} lotStyle={layout?.lotStyle} style={style} partPrefix={partPrefix} />
  }

  if (element === 'l-frame') {
    const v = partFill(surface, colourOf('frame-v'), COLOUR.cobalt)
    const h = partFill(surface, colourOf('frame-h'), fill)
    return (
      <div style={{ ...style, pointerEvents: interactive ? 'auto' : 'none' }}>
        <div
          data-part={pid('frame-v')}
          className={interactive ? 'is-clickable' : undefined}
          onClick={(event) => clickPrefixed(event, 'frame-v', canvas, partPrefix)}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: styleOf('frame-v') === 'outlined' ? 8 : 6,
            height: '100%',
            ...htmlPaint('frame-v', v),
          }}
        />
        <div
          data-part={pid('frame-h')}
          className={interactive ? 'is-clickable' : undefined}
          onClick={(event) => clickPrefixed(event, 'frame-h', canvas, partPrefix)}
          style={{
            position: 'absolute',
            left: 0,
            bottom: 0,
            width: '100%',
            height: styleOf('frame-h') === 'outlined' ? 8 : 6,
            ...htmlPaint('frame-h', h),
          }}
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
            const selected = selectedOf(id)
            const colour = partFill(
              surface,
              colourOf(id),
              i === 2 ? COLOUR.cobalt : fill,
            )
            return (
              <div
                key={id}
                data-part={pid(id)}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
                style={{
                  flex: 1,
                  height: `${h * 100}%`,
                  ...htmlPaint(id, colour),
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
            const selected = selectedOf(id)
            const colour = partFill(
              surface,
              colourOf(id),
              selected ? (isLight(surface) ? COLOUR.coral : COLOUR.lamp) : fill,
            )
            return (
              <div
                key={id}
                data-part={pid(id)}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
                style={{
                  position: 'absolute',
                  left: -4,
                  top: `${i * 24}%`,
                  width: 10,
                  height: 10,
                  ...htmlPaint(id, colour),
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
                uid={`arch-stage-${partPrefix ?? 'native'}-${i}`}
                active={selectedOf(`stage-${i}`)}
                index={i}
                partPrefix={partPrefix}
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
      colourOf('grid-accent'),
      isLight(surface) ? COLOUR.coral : COLOUR.lamp,
    )
    return (
      <svg
        viewBox="0 0 200 200"
        style={style}
        aria-hidden={!interactive}
        data-part={pid('grid-accent')}
        className={interactive ? 'is-clickable' : undefined}
        onClick={(event) => clickPrefixed(event, 'grid-accent', canvas, partPrefix)}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1={20 + i * 40} y1="12" x2={20 + i * 40} y2="188" stroke={hair} strokeWidth="0.7" />
            <line x1="12" y1={20 + i * 40} x2="188" y2={20 + i * 40} stroke={hair} strokeWidth="0.7" />
          </g>
        ))}
        {styleOf('grid-accent') === 'striped' ? (
          <defs>
            <pattern id={stripePatternId(pid('grid-accent'), accent)} patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(-45)">
              <rect width="8" height="8" fill="transparent" />
              <rect width="4" height="8" fill={accent} />
            </pattern>
          </defs>
        ) : null}
        <rect
          x="96"
          y="96"
          width="8"
          height="8"
          fill={svgPaint('grid-accent', accent).fill}
          stroke={svgPaint('grid-accent', accent).stroke === 'none' ? accent : svgPaint('grid-accent', accent).stroke}
          strokeWidth={styleOf('grid-accent') === 'solid' ? 0 : 1.5}
        />
        <line
          x1="100"
          y1="12"
          x2="100"
          y2="188"
          stroke={accent}
          strokeWidth={styleOf('grid-accent') === 'outlined' ? 2.25 : 1.2}
          strokeDasharray={styleOf('grid-accent') === 'striped' ? '6 4' : undefined}
        />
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
      colourOf('quote-bar'),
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
          data-part={pid('quote-bar')}
          className={interactive ? 'is-clickable' : undefined}
          onClick={(event) => clickPrefixed(event, 'quote-bar', canvas, partPrefix)}
          style={{ width: styleOf('quote-bar') === 'outlined' ? 8 : 6, flex: '0 0 auto', ...htmlPaint('quote-bar', bar) }}
        />
        <div className="t-title" style={{ fontSize: 22, lineHeight: 1.15, color: inkColour, padding: '10px 0' }}>
          <EditableText value={quote || 'Life, better placed'} copyKey="pull" />
        </div>
      </div>
    )
  }

  if (element === 'giant-metric') {
    return (
      <div
        data-part={pid('metric-figure')}
        className={interactive ? 'is-clickable' : undefined}
        onClick={(event) => clickPrefixed(event, 'metric-figure', canvas, partPrefix)}
        style={{ ...style, display: 'flex', alignItems: 'flex-end' }}
      >
        <HeroNumber
          value={metric || '112'}
          unit={metricUnit || 'apartments'}
          surface={surface}
          size={140}
          colour={layout?.giantColour}
        />
      </div>
    )
  }

  if (element === 'skyline-section') {
    const heights = [0.42, 0.7, 1, 0.58, 0.84]
    return (
      <svg viewBox="0 0 320 180" style={style} aria-hidden={!interactive}>
        <line x1="8" y1="168" x2="312" y2="168" stroke={hair} strokeWidth="1" />
        {heights.map((h, i) => {
          const id = `sky-${i}`
          const colour = partFill(surface, colourOf(id), i === 2 ? COLOUR.cobalt : fill)
          const paint = svgPaint(id, colour)
          const w = 48
          const x = 18 + i * 60
          const barH = 140 * h
          return (
            <g key={id}>
              {paint.shape === 'striped' ? (
                <defs>
                  <pattern id={paint.patternId} patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(-45)">
                    <rect width="8" height="8" fill="transparent" />
                    <rect width="4" height="8" fill={colour} />
                  </pattern>
                </defs>
              ) : null}
            <rect
              data-part={pid(id)}
              className={interactive ? 'is-clickable' : undefined}
              x={x}
              y={168 - barH}
              width={w}
              height={barH}
              fill={paint.fill}
              stroke={selectedOf(id) ? COLOUR.cobalt : paint.stroke}
              strokeWidth={selectedOf(id) ? 2 : paint.strokeWidth}
              onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
            />
            </g>
          )
        })}
      </svg>
    )
  }

  if (element === 'podium-tower') {
    const tiers = [
      { id: 'podium', x: 28, y: 128, w: 220, h: 36 },
      { id: 'tower-low', x: 78, y: 92, w: 120, h: 36 },
      { id: 'tower-mid', x: 92, y: 56, w: 92, h: 36 },
      { id: 'tower-high', x: 108, y: 20, w: 60, h: 36 },
    ]
    return (
      <svg viewBox="0 0 280 180" style={style} aria-hidden={!interactive}>
        {tiers.map((tier, i) => {
          const colour = partFill(surface, colourOf(tier.id), i === 0 ? fill : COLOUR.cobalt)
          const paint = svgPaint(tier.id, colour)
          return (
            <g key={tier.id}>
              {paint.shape === 'striped' ? (
                <defs>
                  <pattern id={paint.patternId} patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(-45)">
                    <rect width="8" height="8" fill="transparent" />
                    <rect width="4" height="8" fill={colour} />
                  </pattern>
                </defs>
              ) : null}
            <polygon
              data-part={pid(tier.id)}
              className={interactive ? 'is-clickable' : undefined}
              points={`${tier.x},${tier.y + 18} ${tier.x + tier.w},${tier.y} ${tier.x + tier.w},${tier.y + tier.h} ${tier.x},${tier.y + tier.h + 18}`}
              fill={paint.fill}
              stroke={selectedOf(tier.id) ? COLOUR.cobalt : paint.stroke === 'none' ? hair : paint.stroke}
              strokeWidth={selectedOf(tier.id) ? 2 : Math.max(1, paint.strokeWidth)}
              onClick={(event) => clickPrefixed(event, tier.id, canvas, partPrefix)}
            />
            </g>
          )
        })}
      </svg>
    )
  }

  if (element === 'ratio-split') {
    const shares = [0.52, 0.31, 0.17]
    let x = 0
    return (
      <div style={{ ...style, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
        <div style={{ display: 'flex', height: 28, width: '100%' }}>
          {shares.map((share, i) => {
            const id = `ratio-${i}`
            const colour = partFill(surface, colourOf(id), i === 0 ? COLOUR.cobalt : fill)
            const left = x
            x += share * 100
            return (
              <div
                key={id}
                data-part={pid(id)}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
                style={{
                  width: `${share * 100}%`,
                  ...htmlPaint(id, colour),
                  outline: selectedOf(id) ? `1.5px solid ${COLOUR.cobalt}` : 'none',
                  outlineOffset: 2,
                  marginLeft: left === 0 ? 0 : 2,
                }}
              />
            )
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: inkColour, fontSize: 11, fontFamily: 'Hanken Grotesk, Arial, sans-serif' }}>
          <span>52</span>
          <span>31</span>
          <span>17</span>
        </div>
      </div>
    )
  }

  if (element === 'milestone-axis') {
    return (
      <div style={{ ...style, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ position: 'relative', height: 48 }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 22, height: 1, background: hair }} />
          {Array.from({ length: 5 }, (_, i) => {
            const id = `mile-${i}`
            const colour = partFill(surface, colourOf(id), i === 2 ? COLOUR.cobalt : fill)
            return (
              <div
                key={id}
                data-part={pid(id)}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
                style={{
                  position: 'absolute',
                  left: `${8 + i * 21}%`,
                  top: 16,
                  width: 12,
                  height: 12,
                  ...htmlPaint(id, colour),
                  outline: selectedOf(id) ? `1.5px solid ${COLOUR.cobalt}` : 'none',
                }}
              />
            )
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', color: inkColour, fontSize: 11, fontFamily: 'Hanken Grotesk, Arial, sans-serif' }}>
          {['FY22', 'FY23', 'FY24', 'FY25', 'FY26'].map((year) => (
            <span key={year}>{year}</span>
          ))}
        </div>
      </div>
    )
  }

  if (element === 'facade-matrix') {
    const floorCount = Math.max(2, Math.min(12, floors))
    const bayCount = Math.max(1, Math.min(6, bays || 4))
    return (
      <div
        style={{
          ...style,
          display: 'grid',
          gridTemplateColumns: `repeat(${bayCount}, 1fr)`,
          gridTemplateRows: `repeat(${floorCount}, 1fr)`,
          gap: 4,
        }}
      >
        {Array.from({ length: floorCount * bayCount }, (_, i) => {
          const floor = floorCount - Math.floor(i / bayCount)
          const bay = (i % bayCount) + 1
          const id = `facade-${bay}-${floor}`
          const colour = partFill(surface, colourOf(id), fill)
          return (
            <div
              key={id}
              data-part={pid(id)}
              className={interactive ? 'is-clickable' : undefined}
              onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
              style={{
                ...htmlPaint(id, colour),
                outline: selectedOf(id) ? `1.5px solid ${COLOUR.cobalt}` : `1px solid ${hair}`,
                minHeight: 10,
              }}
            />
          )
        })}
      </div>
    )
  }

  if (element === 'key-fact-stack') {
    const facts = [
      ['112', 'apartments'],
      ['6', 'lots'],
      ['42', 'homes'],
    ]
    const rule = partFill(surface, colourOf('fact-rule'), isLight(surface) ? COLOUR.coral : COLOUR.lamp)
    return (
      <div style={{ ...style, display: 'flex', flexDirection: 'column' }}>
        <div
          data-part={pid('fact-rule')}
          className={interactive ? 'is-clickable' : undefined}
          onClick={(event) => clickPrefixed(event, 'fact-rule', canvas, partPrefix)}
          style={{ height: styleOf('fact-rule') === 'outlined' ? 8 : 6, marginBottom: 10, ...htmlPaint('fact-rule', rule) }}
        />
        {facts.map((fact, i) => {
          const id = `fact-${i}`
          return (
            <div
              key={id}
              data-part={pid(id)}
              className={interactive ? 'is-clickable' : undefined}
              onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                borderTop: `1px solid ${hair}`,
                padding: '8px 0',
                color: partFill(surface, colourOf(id), inkColour),
              }}
            >
              <span className="t-title" style={{ fontSize: 22 }}>{fact[0]}</span>
              <span style={{ fontFamily: 'Hanken Grotesk, Arial, sans-serif', fontSize: 12 }}>{fact[1]}</span>
            </div>
          )
        })}
      </div>
    )
  }

  if (element === 'registration-grid') {
    const accent = partFill(surface, colourOf('reg-accent'), isLight(surface) ? COLOUR.coral : COLOUR.lamp)
    return (
      <svg viewBox="0 0 220 220" style={style} aria-hidden={!interactive}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i}>
            <line x1={20 + i * 36} y1="16" x2={20 + i * 36} y2="204" stroke={hair} strokeWidth="0.6" />
            <line x1="16" y1={20 + i * 36} x2="204" y2={20 + i * 36} stroke={hair} strokeWidth="0.6" />
          </g>
        ))}
        {[
          [16, 16],
          [196, 16],
          [16, 196],
          [196, 196],
        ].map(([x, y], i) => (
          <g key={i}>
            <line x1={x} y1={y - 8} x2={x} y2={y + 8} stroke={inkColour} strokeWidth="1" />
            <line x1={x - 8} y1={y} x2={x + 8} y2={y} stroke={inkColour} strokeWidth="1" />
          </g>
        ))}
        {styleOf('reg-accent') === 'striped' ? (
          <defs>
            <pattern id={stripePatternId(pid('reg-accent'), accent)} patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(-45)">
              <rect width="8" height="8" fill="transparent" />
              <rect width="4" height="8" fill={accent} />
            </pattern>
          </defs>
        ) : null}
        <rect
          data-part={pid('reg-accent')}
          className={interactive ? 'is-clickable' : undefined}
          x="18"
          y="204"
          width="64"
          height="8"
          fill={svgPaint('reg-accent', accent).fill}
          stroke={svgPaint('reg-accent', accent).stroke === 'none' ? 'none' : accent}
          strokeWidth={svgPaint('reg-accent', accent).strokeWidth}
          onClick={(event) => clickPrefixed(event, 'reg-accent', canvas, partPrefix)}
        />
      </svg>
    )
  }

  return null
}
