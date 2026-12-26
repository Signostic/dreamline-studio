import type { CSSProperties } from 'react'
import { PhotoFrame } from './PhotoFrame'
import { LotGrid, ProgressLot } from './Marks'
import { BuildingGraphic } from './BuildingGraphic'
import { EditableText, useCanvas } from '../lib/canvas'
import { accentColour, COLOUR, ground, ink, isLight, windowClip } from '../lib/brand'
import type {
  AccentChoice,
  ArchElement,
  GraphicCorner,
  LandLot,
  PhotoState,
  StageState,
  Surface,
} from '../types'
import type { BuildingStyle } from '../types'

export const ARCH_ELEMENTS: { id: ArchElement; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'skewed-window', label: 'Skewed window mask' },
  { id: 'twin-windows', label: 'Twin / stepped windows' },
  { id: 'building', label: 'Building elevation' },
  { id: 'lot-grid', label: 'Land-lot parcel grid' },
  { id: 'l-frame', label: 'L-frame bracket' },
  { id: 'stepped-facade', label: 'Stepped facade' },
  { id: 'elevation-ruler', label: 'Elevation scale' },
  { id: 'stage-strip', label: 'Stage strip' },
  { id: 'north-datum', label: 'Site frontage / north' },
  { id: 'pull-quote', label: 'Pull-quote panel' },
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

export function ArchGraphic({
  element,
  surface,
  accent,
  choice,
  lots,
  photo,
  stages,
  stageStates,
  quote,
  floors,
  bays,
  style,
  corner,
}: {
  element: ArchElement
  surface: Surface
  accent: boolean
  choice: AccentChoice
  lots: LandLot[]
  photo?: PhotoState
  stages: number
  stageStates: StageState[]
  quote?: string
  floors: number
  bays: number
  style?: CSSProperties
  corner?: GraphicCorner
}) {
  const canvas = useCanvas()
  const accentHex = accentColour(surface, choice)
  const inkColour = ink(surface)
  const fill = isLight(surface) ? COLOUR.basalt : COLOUR.paper
  const interactive = Boolean(canvas?.interactive)

  if (element === 'none') return null

  if (element === 'skewed-window') {
    return (
      <div style={{ ...style, overflow: 'hidden' }}>
        {photo ? (
          <PhotoFrame
            photo={photo}
            clipPath={windowClip(false)}
            style={{ width: '100%', height: '100%' }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              background: accent ? accentHex : fill,
              clipPath: windowClip(false),
            }}
          />
        )}
      </div>
    )
  }

  if (element === 'twin-windows') {
    return (
      <div style={{ ...style, display: 'flex', gap: '6%', alignItems: 'flex-end' }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: `${72 + i * 12}%`,
              background: accent && canvas?.layout.accentIndex === i ? accentHex : i === 1 ? COLOUR.cobalt : fill,
              clipPath: windowClip(i === 1),
            }}
            className={interactive ? 'is-clickable' : undefined}
            onClick={(event) => {
              if (!interactive) return
              event.stopPropagation()
              canvas?.onAccentTarget?.('window', i)
            }}
          />
        ))}
      </div>
    )
  }

  if (element === 'building') {
    const buildingStyle = (canvas?.layout.buildingStyle ?? 'full') as BuildingStyle
    return (
      <BuildingGraphic
        surface={surface}
        accent={accent}
        choice={choice}
        floors={floors}
        bays={bays}
        mode={buildingStyle}
        corner={corner ?? canvas?.layout.graphicCorner}
        style={
          (canvas?.layout.buildingStyle ?? 'full') === 'cropped'
            ? style
            : { ...style, height: 'auto' }
        }
      />
    )
  }

  if (element === 'lot-grid') {
    return (
      <LotGrid
        surface={surface}
        lots={lots}
        accent={accent}
        choice={choice}
        lotStyle={canvas?.layout.lotStyle}
        style={style}
      />
    )
  }

  if (element === 'l-frame') {
    const edge =
      accent && (canvas?.layout.accentTarget === 'frame' || canvas?.layout.accentTarget === 'auto')
        ? accentHex
        : COLOUR.cobalt
    return (
      <div
        style={{ ...style, pointerEvents: interactive ? 'auto' : 'none' }}
        className={interactive ? 'is-clickable' : undefined}
        onClick={(event) => {
          if (!interactive) return
          event.stopPropagation()
          canvas?.onAccentTarget?.('frame', 0)
        }}
      >
        <div style={{ position: 'absolute', left: 0, top: 0, width: '18%', height: '100%', background: fill }} />
        <div style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: '16%', background: fill }} />
        <div style={{ position: 'absolute', left: 0, top: 0, width: 8, height: '100%', background: edge }} />
        <div style={{ position: 'absolute', left: 0, bottom: 0, width: '100%', height: 8, background: edge }} />
      </div>
    )
  }

  if (element === 'stepped-facade') {
    return (
      <div style={{ ...style, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
        {[0.42, 0.68, 1, 0.78].map((h, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: `${h * 100}%`,
              background: accent && canvas?.layout.accentIndex === i ? accentHex : i === 2 ? COLOUR.cobalt : fill,
            }}
            className={interactive ? 'is-clickable' : undefined}
            onClick={(event) => {
              if (!interactive) return
              event.stopPropagation()
              canvas?.onAccentTarget?.('window', i)
            }}
          />
        ))}
      </div>
    )
  }

  if (element === 'elevation-ruler') {
    return (
      <div
        style={{ ...style, display: 'flex', gap: 10 }}
        className={interactive ? 'is-clickable' : undefined}
        onClick={(event) => {
          if (!interactive) return
          event.stopPropagation()
          canvas?.onAccentTarget?.('datum', 0)
        }}
      >
        <div
          style={{
            width: 8,
            background: accent && canvas?.layout.accentTarget === 'datum' ? accentHex : fill,
          }}
        />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: i % 2 === 0 ? 28 : 16, height: 2, background: inkColour }} />
              {i % 2 === 0 ? (
                <span style={{ color: inkColour, fontSize: 11, fontFamily: 'Hanken Grotesk, Arial, sans-serif' }}>
                  {`${(8 - i) * 3} m`}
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
      <div style={{ ...style, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
        {Array.from({ length: n }, (_, i) => (
          <ProgressLot
            key={i}
            state={stageStates[i] ?? 'to-come'}
            surface={surface}
            uid={`arch-stage-${i}`}
            accent={accent}
            choice={choice}
            active={canvas?.layout.accentTarget === 'stage' && canvas.layout.accentIndex === i}
            index={i}
          />
        ))}
      </div>
    )
  }

  if (element === 'north-datum') {
    return (
      <svg viewBox="0 0 160 160" style={style} aria-hidden="true">
        <path d="M80 12 L96 78 L80 66 L64 78 Z" fill={accent ? accentHex : fill} />
        <rect x="76" y="66" width="8" height="70" fill={fill} />
        <rect x="28" y="132" width="104" height="8" fill={COLOUR.cobalt} />
        <text x="80" y="156" textAnchor="middle" fill={inkColour} fontSize="14" fontFamily="Hanken Grotesk, Arial, sans-serif">
          N
        </text>
      </svg>
    )
  }

  if (element === 'pull-quote') {
    const panel = isLight(surface) ? COLOUR.basalt : COLOUR.cobalt
    return (
      <div
        style={{
          ...style,
          background: panel,
          color: COLOUR.white,
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          borderLeft: `8px solid ${accent ? accentHex : COLOUR.cobalt}`,
        }}
      >
        <div className="t-title" style={{ fontSize: 22, lineHeight: 1.1, color: COLOUR.white }}>
          <EditableText value={quote || 'Life, better placed'} copyKey="pull" />
        </div>
      </div>
    )
  }

  return (
    <div style={{ ...style, background: ground(surface) }} />
  )
}
