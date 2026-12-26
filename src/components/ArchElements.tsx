import type { CSSProperties, MouseEvent } from 'react'
import { LotGrid, ProgressLot, WindowBuilding } from './Marks'
import { TreatedPhoto, photoFromRef } from './TreatedPhoto'
import { EditableText, useCanvas } from '../lib/canvas'
import { COLOUR, ink, isLight, windowClip } from '../lib/brand'
import { colourForPart, defaultPartFill, partFill, styleForPart } from '../lib/parts'
import { htmlPartPaint, stripePatternId } from '../lib/partPaint'
import { ELEMENT_KINDS, layerPartId } from '../lib/elements'
import { fyLabel, fyList, settingsOf } from '../lib/elementSettings'
import type {
  AccentSide,
  ArchElement,
  ArchElementLayer,
  BuildingMode,
  ElementSettings,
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
  { id: 'single-wing', label: 'Single-wing' },
  { id: 'twin-towers', label: 'Twin towers' },
  { id: 'stacked', label: 'Stacked storeys' },
]

const WINDOW_POINTS = '92.64,91.69 7.36,51.56 7.36,8.31 92.64,60.39'
const WINDOW_POINTS_MIRROR = '7.36,91.69 92.64,51.56 92.64,8.31 7.36,60.39'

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

function stripeOverlay(colour: string): CSSProperties {
  return {
    position: 'absolute',
    inset: 0,
    backgroundImage: `repeating-linear-gradient(-45deg, ${colour} 0 5px, transparent 5px 10px)`,
    pointerEvents: 'none',
  }
}

function accentFallback(surface: Surface): string {
  return isLight(surface) ? COLOUR.coral : COLOUR.lamp
}

export function ArchGraphic({
  element,
  surface,
  lots,
  photo,
  photos,
  stages,
  stageStates,
  quote,
  floors,
  bays,
  mode,
  style,
  partPrefix,
  layer,
}: {
  element: ArchElement
  surface: Surface
  accent?: boolean
  choice?: string
  lots: LandLot[]
  photo?: PhotoState
  photos?: PhotoState[]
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
  layer?: ArchElementLayer
}) {
  const canvas = useCanvas()
  const layout = canvas?.layout
  const settings = settingsOf(layer, layout)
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
    interactive && (layout?.selectedPart === pid(id) || layout?.selectedPart === id)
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
  const background = photo ?? photos?.[0]

  if (element === 'none' || element === 'giant-metric' || element === 'skyline-section') return null

  if (element === 'skewed-window') {
    const aperturePhoto = photoFromRef(settings.photo, background)
    const treatmentColour = colourOf('aperture-treatment') !== 'default' ? colourOf('aperture-treatment') : settings.treatmentColour
    const borderColour = partFill(surface, colourOf('aperture-border'), COLOUR.cobalt)
    const borderStyle = styleOf('aperture-border')
    return (
      <div style={{ ...style, overflow: 'hidden', position: 'relative', background: 'transparent' }}>
        <div
          data-part={pid('aperture-treatment')}
          className={interactive ? 'is-clickable' : undefined}
          onClick={(event) => clickPrefixed(event, 'aperture-treatment', canvas, partPrefix)}
          style={{
            position: 'absolute',
            inset: '-1.5%',
            clipPath: windowClip(false),
            background: COLOUR.basalt,
          }}
        >
          {aperturePhoto ? (
            <TreatedPhoto
              photo={aperturePhoto}
              treatment={settings.photoTreatment}
              colour={treatmentColour}
              surface={surface}
              rotate={settings.photoRotate}
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <div style={{ width: '100%', height: '100%', background: fill }} />
          )}
        </div>
        {settings.borderOn ? (
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: '-1.5%', width: '103%', height: '103%', pointerEvents: 'none' }}
          >
            {borderStyle === 'striped' ? (
              <defs>
                <pattern id={stripePatternId(pid('aperture-border'), borderColour)} patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(-45)">
                  <rect width="6" height="6" fill="transparent" />
                  <rect width="3" height="6" fill={borderColour} />
                </pattern>
              </defs>
            ) : null}
            <polygon
              data-part={pid('aperture-border')}
              className={interactive ? 'is-clickable' : undefined}
              points={WINDOW_POINTS}
              fill={borderStyle === 'solid' ? 'none' : 'none'}
              stroke={
                borderStyle === 'striped'
                  ? `url(#${stripePatternId(pid('aperture-border'), borderColour)})`
                  : borderColour
              }
              strokeWidth={borderStyle === 'outlined' ? Math.max(1, settings.borderWeight - 0.5) : settings.borderWeight}
              strokeDasharray={borderStyle === 'outlined' ? '3 2' : undefined}
              strokeLinejoin="miter"
              vectorEffect="non-scaling-stroke"
              style={{ pointerEvents: interactive ? 'stroke' : 'none' }}
              onClick={(event) => clickPrefixed(event, 'aperture-border', canvas, partPrefix)}
            />
          </svg>
        ) : null}
      </div>
    )
  }

  if (element === 'twin-windows') {
    const photoA = photoFromRef(settings.photo, background)
    const photoB = settings.samePhoto ? photoA : photoFromRef(settings.photoB, photos?.[1] ?? background)
    return (
      <div style={{ ...style, display: 'flex', gap: '8%', alignItems: 'flex-end', position: 'relative' }}>
        {[0, 1].map((i) => {
          const id = `reveal-${i}`
          const selected = selectedOf(id)
          const shape = styleOf(id)
          const colour = partFill(surface, colourOf(id), i === 1 ? COLOUR.cobalt : fill)
          const ownPhoto = i === 0 ? photoA : photoB
          const clip = windowClip(i === 1)
          return (
            <div
              key={id}
              data-part={pid(id)}
              className={interactive ? 'is-clickable' : undefined}
              onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
              style={{
                flex: 1,
                height: i === 0 ? '78%' : '100%',
                position: 'relative',
                outline: selected ? `1.5px solid ${COLOUR.cobalt}` : 'none',
                outlineOffset: 4,
              }}
            >
              {ownPhoto ? (
                settings.samePhoto ? (
                  <div style={{ width: '100%', height: '100%', clipPath: clip, overflow: 'hidden', background: COLOUR.basalt }}>
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: i === 0 ? 0 : '-116%',
                        width: '216%',
                        height: i === 0 ? '128%' : '100%',
                      }}
                    >
                      <TreatedPhoto
                        photo={ownPhoto}
                        treatment="original"
                        surface={surface}
                        rotate={settings.photoRotate}
                        style={{ width: '100%', height: '100%' }}
                      />
                    </div>
                  </div>
                ) : (
                  <TreatedPhoto
                    photo={ownPhoto}
                    treatment="original"
                    surface={surface}
                    rotate={settings.photoRotate}
                    clipPath={clip}
                    style={{ width: '100%', height: '100%' }}
                  />
                )
              ) : (
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    ...htmlPaint(id, colour),
                    clipPath: clip,
                  }}
                />
              )}
              {shape === 'striped' && ownPhoto ? <div style={{ ...stripeOverlay(colour), clipPath: clip }} /> : null}
              {shape === 'outlined' && ownPhoto ? (
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                  <polygon points={i === 1 ? WINDOW_POINTS_MIRROR : WINDOW_POINTS} fill="none" stroke={colour} strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
                </svg>
              ) : null}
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
        floors={settings.floors || floors}
        bays={settings.bays || bays}
        mode={settings.buildingMode || mode || layout?.buildingMode}
        partPrefix={partPrefix}
        isoSlope={settings.isoSlope}
        isoShear={settings.isoShear}
        style={{ ...style, height: 'auto' }}
      />
    )
  }

  if (element === 'lot-grid') {
    return <LotGrid surface={surface} lots={lots} lotStyle={layout?.lotStyle} style={style} partPrefix={partPrefix} />
  }

  if (element === 'l-frame') {
    const sides: { id: string; side: 'top' | 'right' | 'bottom' | 'left'; on: boolean }[] = [
      { id: 'frame-top', side: 'top', on: settings.frameSides.top },
      { id: 'frame-right', side: 'right', on: settings.frameSides.right },
      { id: 'frame-bottom', side: 'bottom', on: settings.frameSides.bottom },
      { id: 'frame-left', side: 'left', on: settings.frameSides.left },
    ]
    const boxW = `${settings.frameWidth}%`
    const boxH = `${settings.frameHeight}%`
    const thickness = settings.frameThickness
    return (
      <div style={{ ...style, pointerEvents: interactive ? 'auto' : 'none', position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: boxW,
            height: boxH,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {sides.map((item) => {
            if (!item.on) return null
            const colour = partFill(surface, colourOf(item.id), item.side === 'left' || item.side === 'top' ? COLOUR.cobalt : fill)
            const horizontal = item.side === 'top' || item.side === 'bottom'
            return (
              <div
                key={item.id}
                data-part={pid(item.id)}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => clickPrefixed(event, item.id, canvas, partPrefix)}
                style={{
                  position: 'absolute',
                  left: item.side === 'right' ? 'auto' : 0,
                  right: item.side === 'right' ? 0 : 'auto',
                  top: item.side === 'bottom' ? 'auto' : 0,
                  bottom: item.side === 'bottom' ? 0 : 'auto',
                  width: horizontal ? '100%' : thickness,
                  height: horizontal ? thickness : '100%',
                  ...htmlPaint(item.id, colour),
                }}
              />
            )
          })}
        </div>
      </div>
    )
  }

  if (element === 'stepped-facade' || element === 'massing-bars') {
    const bars =
      element === 'massing-bars'
        ? settings.bars
        : [0.42, 0.68, 1, 0.78].map((h, i) => ({ label: String(i + 1).padStart(2, '0'), height: h * 100 }))
    const maxHeight = Math.max(...bars.map((bar) => bar.height), 1)
    const numberColour = settings.barNumberMatchAccent
      ? accentFallback(surface)
      : partFill(surface, settings.barNumberColour, inkColour)
    const gap = Math.max(6, Math.round(18 - bars.length))
    return (
      <div style={{ ...style, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap,
            flex: '1 1 auto',
            minHeight: 0,
            height: 'calc(100% - 22px)',
          }}
        >
          {bars.map((bar, i) => {
            const id = `bar-${i}`
            const selected = selectedOf(id)
            const colour = partFill(surface, colourOf(id), i === Math.min(2, bars.length - 1) ? COLOUR.cobalt : fill)
            const ratio =
              element === 'massing-bars' && settings.barHeightMode === 'individual'
                ? bar.height / maxHeight
                : bar.height / 100
            return (
              <div
                key={id}
                data-part={pid(id)}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
                style={{
                  width: element === 'massing-bars' ? `${settings.barWidth}%` : undefined,
                  flex: element === 'massing-bars' ? '0 0 auto' : 1,
                  maxWidth: element === 'massing-bars' ? `${Math.max(12, 92 / bars.length)}%` : undefined,
                  height: `${Math.max(8, ratio * 100)}%`,
                  ...htmlPaint(id, colour),
                  outline: selected ? `1.5px solid ${COLOUR.cobalt}` : 'none',
                  outlineOffset: 3,
                }}
              />
            )
          })}
        </div>
        {element === 'stepped-facade' ? <div style={{ height: 1, background: hair, marginTop: 8 }} /> : null}
        <div style={{ display: 'flex', justifyContent: 'center', gap, marginTop: 6, flex: '0 0 16px', alignItems: 'center' }}>
          {bars.map((bar, i) => (
            <span
              key={i}
              style={{
                width: element === 'massing-bars' ? `${settings.barWidth}%` : undefined,
                flex: element === 'massing-bars' ? '0 0 auto' : 1,
                maxWidth: element === 'massing-bars' ? `${Math.max(12, 92 / bars.length)}%` : undefined,
                textAlign: 'center',
                fontFamily: 'Hanken Grotesk, Arial, sans-serif',
                fontSize: 10,
                color: element === 'massing-bars' ? numberColour : inkColour,
              }}
            >
              {bar.label}
            </span>
          ))}
        </div>
      </div>
    )
  }

  if (element === 'elevation-ruler') {
    const numberColour = settings.datumMatchAccent
      ? accentFallback(surface)
      : partFill(surface, settings.datumNumberColour, inkColour)
    return (
      <div style={{ ...style, display: 'flex', gap: 12 }}>
        <div style={{ width: 1, background: fill, position: 'relative' }}>
          {Array.from({ length: 5 }, (_, i) => {
            const id = `datum-${i}`
            const selected = selectedOf(id)
            const colour = partFill(surface, colourOf(id), fill)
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
                  outline: selected ? `1.5px solid ${COLOUR.cobalt}` : 'none',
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
                <span style={{ color: numberColour, fontSize: 10, fontFamily: 'Hanken Grotesk, Arial, sans-serif' }}>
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
    const n = Math.max(2, Math.min(10, settings.stages || stages))
    const labelColour = settings.stageLabelMatchAccent ? accentFallback(surface) : inkColour
    return (
      <div style={{ ...style, display: 'flex', alignItems: 'center', gap: 0, overflow: 'hidden' }}>
        {Array.from({ length: n }, (_, i) => {
          const label = settings.stageLabels[i]
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, flex: 1, minWidth: 0 }}>
                <div style={{ width: '100%', maxWidth: 54 }}>
                  <ProgressLot
                    state={stageStates[i] ?? 'to-come'}
                    surface={surface}
                    uid={`arch-stage-${partPrefix ?? 'native'}-${i}`}
                    active={selectedOf(`stage-${i}`)}
                    index={i}
                    partPrefix={partPrefix}
                  />
                </div>
                <span
                  style={{
                    fontFamily: 'Hanken Grotesk, Arial, sans-serif',
                    fontSize: 11,
                    fontWeight: 600,
                    color: labelColour,
                    textAlign: 'center',
                    lineHeight: 1.15,
                  }}
                >
                  {label?.code || String(i + 1).padStart(2, '0')}
                </span>
                {label?.title ? (
                  <span
                    style={{
                      fontFamily: 'Hanken Grotesk, Arial, sans-serif',
                      fontSize: 9,
                      color: labelColour,
                      textAlign: 'center',
                      lineHeight: 1.15,
                    }}
                  >
                    {label.title}
                  </span>
                ) : null}
              </div>
              {i < n - 1 ? <div style={{ width: 12, height: 1, background: hair, flex: '0 0 auto' }} /> : null}
            </div>
          )
        })}
      </div>
    )
  }

  if (element === 'north-datum' || element === 'site-grid') {
    const accent = partFill(surface, colourOf('grid-accent'), accentFallback(surface))
    const horiz = partFill(surface, colourOf('grid-h'), hair)
    const cols = settings.gridCols
    const rows = settings.gridRows
    const xAt = (i: number) => 20 + (i * 160) / Math.max(cols - 1, 1)
    const yAt = (i: number) => 20 + (i * 160) / Math.max(rows - 1, 1)
    return (
      <svg viewBox="0 0 200 200" style={style} aria-hidden={!interactive}>
        {Array.from({ length: cols }, (_, i) => (
          <line key={`v-${i}`} x1={xAt(i)} y1="12" x2={xAt(i)} y2="188" stroke={hair} strokeWidth="0.7" />
        ))}
        {Array.from({ length: rows }, (_, i) => (
          <line
            key={`h-${i}`}
            data-part={pid('grid-h')}
            className={interactive ? 'is-clickable' : undefined}
            x1="12"
            y1={yAt(i)}
            x2="188"
            y2={yAt(i)}
            stroke={styleOf('grid-h') === 'striped' ? horiz : horiz}
            strokeWidth={styleOf('grid-h') === 'outlined' ? 2.25 : styleOf('grid-h') === 'striped' ? 1.5 : 0.9}
            strokeDasharray={styleOf('grid-h') === 'striped' ? '6 4' : undefined}
            onClick={(event) => clickPrefixed(event, 'grid-h', canvas, partPrefix)}
          />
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
          data-part={pid('grid-accent')}
          className={interactive ? 'is-clickable' : undefined}
          x="96"
          y="96"
          width="8"
          height="8"
          fill={svgPaint('grid-accent', accent).fill}
          stroke={svgPaint('grid-accent', accent).stroke === 'none' ? accent : svgPaint('grid-accent', accent).stroke}
          strokeWidth={styleOf('grid-accent') === 'solid' ? 0 : 1.5}
          onClick={(event) => clickPrefixed(event, 'grid-accent', canvas, partPrefix)}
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
    const bar = partFill(surface, colourOf('quote-bar'), accentFallback(surface))
    const quoteColour = partFill(surface, settings.quoteColour, inkColour)
    const vertical = settings.barSide === 'left' || settings.barSide === 'right'
    const barStyle: CSSProperties = vertical
      ? {
          width: settings.barThickness,
          height: `${settings.barLength}%`,
          alignSelf: 'center',
          marginTop: settings.barOffset,
        }
      : {
          height: settings.barThickness,
          width: `${settings.barLength}%`,
          alignSelf: settings.barSide === 'top' ? 'flex-start' : 'flex-end',
          marginLeft: settings.barOffset,
        }
    const barNode = (
      <div
        data-part={pid('quote-bar')}
        className={interactive ? 'is-clickable' : undefined}
        onClick={(event) => clickPrefixed(event, 'quote-bar', canvas, partPrefix)}
        style={{ flex: '0 0 auto', ...barStyle, ...htmlPaint('quote-bar', bar) }}
      />
    )
    const textNode = (
      <div
        className="t-title"
        style={{ fontSize: settings.quoteSize, lineHeight: 1.15, color: quoteColour, padding: '10px 0', flex: 1 }}
      >
        <EditableText value={settings.quote || quote || 'Life, better placed'} copyKey={layer ? undefined : 'pull'} />
      </div>
    )
    const row = settings.barSide === 'left' || settings.barSide === 'right'
    return (
      <div
        style={{
          ...style,
          display: 'flex',
          flexDirection: row ? 'row' : 'column',
          gap: 16,
          alignItems: 'stretch',
          background: 'transparent',
          padding: '8px 0',
        }}
      >
        {settings.barSide === 'left' || settings.barSide === 'top' ? barNode : null}
        {textNode}
        {settings.barSide === 'right' || settings.barSide === 'bottom' ? barNode : null}
      </div>
    )
  }

  if (element === 'podium-tower') {
    const podiumW = (settings.podiumWidth / 100) * 240
    const towerW = (settings.towerWidth / 100) * 200
    const podiumX = (280 - podiumW) / 2
    const gap = 2
    const available = 156
    const blockH = Math.max(16, Math.floor((available - gap * settings.towerCount) / (settings.towerCount + 1)))
    const podiumH = blockH
    const podiumY = 168 - podiumH
    const tiers = [
      { id: 'podium', x: podiumX, y: podiumY, w: podiumW, h: podiumH },
      ...Array.from({ length: settings.towerCount }, (_, i) => {
        const shrink = 1 - i * (0.22 / Math.max(settings.towerCount, 1))
        const w = Math.max(24, Math.min(podiumW - 8, towerW * shrink))
        return {
          id: `tower-${i}`,
          x: (280 - w) / 2,
          y: podiumY - (i + 1) * (blockH + gap),
          w,
          h: blockH,
        }
      }),
    ]
    return (
      <svg viewBox="0 0 280 180" style={style} aria-hidden={!interactive}>
        {tiers.map((tier, i) => {
          const colour = partFill(surface, colourOf(tier.id), i === 0 ? fill : COLOUR.cobalt)
          const paint = svgPaint(tier.id, colour)
          const top = tier.y
          const bottom = tier.y + tier.h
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
              <rect
                data-part={pid(tier.id)}
                className={interactive ? 'is-clickable' : undefined}
                x={tier.x}
                y={top}
                width={tier.w}
                height={bottom - top}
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
    const segments = settings.segments
    const total = Math.max(
      segments.reduce((sum, item) => sum + Math.max(0, item.value), 0),
      1,
    )
    const labelColour = settings.ratioMatchAccent ? accentFallback(surface) : inkColour
    return (
      <div style={{ ...style, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
        <div style={{ display: 'flex', height: 28, width: '100%' }}>
          {segments.map((segment, i) => {
            const id = `ratio-${i}`
            const colour = partFill(surface, colourOf(id), i === 0 ? COLOUR.cobalt : fill)
            const share = Math.max(0, segment.value) / total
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
                  marginLeft: i === 0 ? 0 : 2,
                }}
              />
            )
          })}
        </div>
        <div
          style={{
            display: 'flex',
            color: labelColour,
            fontSize: 11,
            fontFamily: 'Hanken Grotesk, Arial, sans-serif',
          }}
        >
          {segments.map((segment, i) => {
            const share = Math.max(0, segment.value) / total
            const text = settings.ratioKeepNumbers ? String(segment.value) : segment.label || String(segment.value)
            return (
              <span key={i} style={{ width: `${share * 100}%`, textAlign: 'center' }}>
                {text}
              </span>
            )
          })}
        </div>
      </div>
    )
  }

  if (element === 'milestone-axis') {
    const years = fyList(settings.fyStart, settings.fyEnd)
    return (
      <div style={{ ...style, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ position: 'relative', height: 48 }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 22, height: 1, background: hair }} />
          {years.map((year, i) => {
            const id = `mile-${i}`
            const highlighted = year === settings.fyHighlight
            const colour = partFill(surface, colourOf(id), highlighted ? COLOUR.cobalt : fill)
            const left = years.length === 1 ? 50 : 8 + (i * 84) / (years.length - 1)
            return (
              <div
                key={id}
                data-part={pid(id)}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => clickPrefixed(event, id, canvas, partPrefix)}
                style={{
                  position: 'absolute',
                  left: `${left}%`,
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
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            color: inkColour,
            fontSize: years.length > 8 ? 9 : 11,
            fontFamily: 'Hanken Grotesk, Arial, sans-serif',
          }}
        >
          {years.map((year) => (
            <span key={year} style={{ color: year === settings.fyHighlight ? COLOUR.cobalt : inkColour }}>
              {fyLabel(year)}
            </span>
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
    const facts = settings.facts
    const rule = partFill(surface, colourOf('fact-rule'), accentFallback(surface))
    const compact = facts.length > 6
    return (
      <div style={{ ...style, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
        <div
          data-part={pid('fact-rule')}
          className={interactive ? 'is-clickable' : undefined}
          onClick={(event) => clickPrefixed(event, 'fact-rule', canvas, partPrefix)}
          style={{ height: styleOf('fact-rule') === 'outlined' ? 8 : 6, marginBottom: 6, flex: '0 0 auto', ...htmlPaint('fact-rule', rule) }}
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
                alignItems: 'center',
                gap: 8,
                borderTop: `1px solid ${hair}`,
                padding: compact ? '3px 0' : '6px 0',
                color: partFill(surface, colourOf(id), inkColour),
                minWidth: 0,
                flex: '1 1 0',
                minHeight: 0,
              }}
            >
              <span className="t-title" style={{ fontSize: compact ? 14 : 20, lineHeight: 1, flex: '0 0 auto' }}>
                {fact.value}
              </span>
              <span
                style={{
                  fontFamily: 'Hanken Grotesk, Arial, sans-serif',
                  fontSize: compact ? 10 : 12,
                  textAlign: 'right',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {fact.label}
              </span>
            </div>
          )
        })}
      </div>
    )
  }

  if (element === 'registration-grid') {
    const accent = partFill(surface, colourOf('reg-accent'), accentFallback(surface))
    const cols = settings.regCols
    const rows = settings.regRows
    const xAt = (i: number) => 20 + (i * 180) / Math.max(cols - 1, 1)
    const yAt = (i: number) => 20 + (i * 180) / Math.max(rows - 1, 1)
    const length = (settings.accentLength / 100) * 184
    const bar = accentBarRect(settings.accentSide, length)
    return (
      <svg viewBox="0 0 220 220" style={style} aria-hidden={!interactive}>
        {Array.from({ length: cols }, (_, i) => (
          <line key={`v-${i}`} x1={xAt(i)} y1="16" x2={xAt(i)} y2="204" stroke={hair} strokeWidth="0.6" />
        ))}
        {Array.from({ length: rows }, (_, i) => (
          <line key={`h-${i}`} x1="16" y1={yAt(i)} x2="204" y2={yAt(i)} stroke={hair} strokeWidth="0.6" />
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
          x={bar.x}
          y={bar.y}
          width={bar.w}
          height={bar.h}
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

function accentBarRect(side: AccentSide, length: number): { x: number; y: number; w: number; h: number } {
  if (side === 'top') return { x: 18, y: 8, w: length, h: 8 }
  if (side === 'left') return { x: 8, y: 18, w: 8, h: length }
  if (side === 'right') return { x: 204, y: 18, w: 8, h: length }
  return { x: 18, y: 204, w: length, h: 8 }
}

export type { ElementSettings }
