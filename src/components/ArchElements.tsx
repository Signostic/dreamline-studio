import type { CSSProperties, MouseEvent } from 'react'
import { LotGrid, ProgressLot, WindowBuilding } from './Marks'
import { TreatedPhoto, photoFromRef } from './TreatedPhoto'
import { EditableText, useCanvas } from '../lib/canvas'
import { COLOUR, ink, isLight, windowClip } from '../lib/brand'
import { colourForPart, defaultPartFill, defaultPartStyle, mirrorForPart, partFill, styleForPart } from '../lib/parts'
import { htmlPartPaint, stripeAngle, stripePatternId } from '../lib/partPaint'
import { BarRows, LineChart } from './Charts'
import { parseSeries } from '../lib/series'
import { fitLines, lineWidth } from '../lib/fit'
import { apertureCells, elementBase } from '../lib/apertures'
import { layerPartId } from '../lib/elements'
import { edgeStart, fyLabel, fyList, settingsOf } from '../lib/elementSettings'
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

const LABEL_FONT = 'Hanken Grotesk, Arial, sans-serif'

/** Long labels wrap onto more lines and never widen the shape they belong to. */
const WRAP: CSSProperties = { hyphens: 'manual', overflowWrap: 'break-word', whiteSpace: 'pre-line', lineHeight: 1.25, minWidth: 0 }

function linePaint(style: PartStyle, colour: string, horizontal: boolean): CSSProperties {
  if (style === 'solid') return { background: colour }
  if (style === 'outlined') return { background: 'transparent', border: `1px solid ${colour}`, boxSizing: 'border-box' }
  return {
    backgroundImage: `repeating-linear-gradient(${horizontal ? 90 : 180}deg, ${colour} 0 6px, transparent 6px 10px)`,
  }
}

function stripeOverlay(colour: string, mirrored: boolean): CSSProperties {
  return {
    position: 'absolute',
    inset: 0,
    backgroundImage: `repeating-linear-gradient(${stripeAngle(mirrored)}deg, ${colour} 0 5px, transparent 5px 10px)`,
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
  base = elementBase(1080),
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
  /** The size the element is drawn at before it is scaled. */
  base?: { w: number; h: number }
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
  const styleOf = (id: string): PartStyle =>
    styleForPart(layout, pid(id), styleForPart(layout, id, defaultPartStyle(id)))
  const mirrorOf = (id: string) => mirrorForPart(layout, pid(id))
  const labelScale = settings.labelSize / 100
  const htmlPaint = (id: string, colour: string) => htmlPartPaint(styleOf(id), colour, mirrorOf(id))
  const svgPaint = (id: string, colour: string) => {
    const shape = styleOf(id)
    const patternId = stripePatternId(pid(id), colour, mirrorOf(id))
    return {
      shape,
      patternId,
      fill: shape === 'outlined' ? 'none' : shape === 'striped' ? `url(#${patternId})` : colour,
      stroke: shape === 'solid' ? 'none' : colour,
      strokeWidth: shape === 'outlined' ? 2.25 : shape === 'striped' ? 1.5 : 0,
    }
  }
  const stripeDefs = (id: string, colour: string) =>
    styleOf(id) === 'striped' ? (
      <defs>
        <pattern
          id={stripePatternId(pid(id), colour, mirrorOf(id))}
          patternUnits="userSpaceOnUse"
          width="8"
          height="8"
          patternTransform={`rotate(${stripeAngle(mirrorOf(id))})`}
        >
          <rect width="8" height="8" fill="transparent" />
          <rect width="4" height="8" fill={colour} />
        </pattern>
      </defs>
    ) : null
  const pick = (id: string) => ({
    'data-part': pid(id),
    className: interactive ? 'is-clickable' : undefined,
    onClick: (event: MouseEvent) => clickPrefixed(event, id, canvas, partPrefix),
  })
  const gridStroke = (id: string, weight: number) => {
    const shape = styleOf(id)
    return {
      stroke: partFill(surface, colourOf(id), hair),
      strokeWidth: shape === 'outlined' ? 2.25 : shape === 'striped' ? 1.5 : weight,
      strokeDasharray: shape === 'striped' ? '6 4' : undefined,
    }
  }
  const background = photo ?? photos?.[0]

  if (element === 'none' || element === 'giant-metric' || element === 'skyline-section' || element === 'stepped-facade') return null

  if (element === 'skewed-window' || element === 'twin-windows') {
    const twin = element === 'twin-windows'
    const chosenTint = colourOf('aperture-treatment')
    const tint = chosenTint !== 'default' ? chosenTint : settings.treatmentColour
    const borderColour = partFill(surface, colourOf('aperture-border'), COLOUR.cobalt)
    const borderStyle = styleOf('aperture-border')
    const borderPattern = stripePatternId(pid('aperture-border'), borderColour, mirrorOf('aperture-border'))
    return (
      <div style={{ ...style, position: 'relative', background: 'transparent' }}>
        {apertureCells(element, settings).map((cell, i) => {
          const id = twin ? `reveal-${i}` : 'aperture-treatment'
          const clip = windowClip(cell.mirror)
          const shape = twin ? styleOf(id) : 'solid'
          const colour = partFill(surface, colourOf(id), i === 1 ? COLOUR.cobalt : fill)
          const inPlace = cell.photo.follow === 'backdrop'
          const ownPhoto = inPlace
            ? undefined
            : photoFromRef(cell.photo, i === 1 && !settings.samePhoto ? (photos?.[1] ?? background) : background)
          // One photo across both windows: draw it over the whole element and let each window crop it.
          const shared: CSSProperties =
            twin && settings.samePhoto
              ? {
                  position: 'absolute',
                  left: `${(-cell.x / cell.w) * 100}%`,
                  top: `${(-cell.y / cell.h) * 100}%`,
                  width: `${10000 / cell.w}%`,
                  height: `${10000 / cell.h}%`,
                }
              : { width: '100%', height: '100%' }
          return (
            <div
              key={id}
              {...pick(id)}
              style={{
                position: 'absolute',
                left: `${cell.x}%`,
                top: `${cell.y}%`,
                width: `${cell.w}%`,
                height: `${cell.h}%`,
              }}
            >
              {/* When the page photo is treated in place, PhotoFrame paints it. This keeps the shape easy to grab. */}
              <div style={{ position: 'absolute', inset: 0, clipPath: clip, opacity: inPlace ? 1 : settings.photoOpacity / 100 }}>
                {ownPhoto ? (
                  <TreatedPhoto
                    photo={ownPhoto}
                    treatment={settings.photoTreatment}
                    colour={tint}
                    surface={surface}
                    rotate={settings.photoRotate}
                    style={shared}
                  />
                ) : inPlace ? null : (
                  <div style={{ width: '100%', height: '100%', ...htmlPaint(id, colour) }} />
                )}
              </div>
              {shape === 'striped' && (ownPhoto || inPlace) ? (
                <div style={{ ...stripeOverlay(colour, mirrorOf(id)), clipPath: clip }} />
              ) : null}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}
              >
                {shape === 'outlined' ? (
                  <polygon points={cell.mirror ? WINDOW_POINTS_MIRROR : WINDOW_POINTS} fill="none" stroke={colour} strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
                ) : null}
                {settings.borderOn ? (
                  <>
                    {stripeDefs('aperture-border', borderColour)}
                    <polygon
                      data-part={pid('aperture-border')}
                      className={interactive ? 'is-clickable' : undefined}
                      points={cell.mirror ? WINDOW_POINTS_MIRROR : WINDOW_POINTS}
                      fill="none"
                      stroke={borderStyle === 'striped' ? `url(#${borderPattern})` : borderColour}
                      strokeWidth={borderStyle === 'outlined' ? Math.max(1, settings.borderWeight - 0.5) : settings.borderWeight}
                      strokeDasharray={borderStyle === 'outlined' ? '3 2' : undefined}
                      strokeLinejoin="miter"
                      vectorEffect="non-scaling-stroke"
                      style={{ pointerEvents: interactive ? 'stroke' : 'none' }}
                      onClick={(event) => clickPrefixed(event, 'aperture-border', canvas, partPrefix)}
                    />
                  </>
                ) : null}
              </svg>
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
            const span = settings.frameSpans[item.side]
            const start = `${edgeStart(span.length, span.start)}%`
            return (
              <div
                key={item.id}
                data-part={pid(item.id)}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => clickPrefixed(event, item.id, canvas, partPrefix)}
                style={{
                  position: 'absolute',
                  left: horizontal ? start : item.side === 'right' ? 'auto' : 0,
                  right: item.side === 'right' ? 0 : 'auto',
                  top: horizontal ? (item.side === 'bottom' ? 'auto' : 0) : start,
                  bottom: item.side === 'bottom' ? 0 : 'auto',
                  width: horizontal ? `${span.length}%` : thickness,
                  height: horizontal ? thickness : `${span.length}%`,
                  ...htmlPaint(item.id, colour),
                }}
              />
            )
          })}
        </div>
      </div>
    )
  }

  if (element === 'massing-bars') {
    const bars = settings.bars
    const maxHeight = Math.max(...bars.map((bar) => bar.height), 1)
    const barLabel = (bars.length > 8 ? 11 : 15) * labelScale
    const columns: CSSProperties = {
      display: 'grid',
      // Bars share the width instead of spilling past it, so the first and last keep their outer edge.
      gridTemplateColumns: `repeat(${bars.length}, minmax(0, ${settings.barWidth}%))`,
      justifyContent: 'center',
      columnGap: Math.max(6, Math.round(18 - bars.length)),
    }
    return (
      <div style={style}>
        <div style={{ ...columns, gridTemplateRows: '100%', alignItems: 'end', height: `calc(100% - ${barLabel * 1.8}px)`, borderBottom: `1px solid ${hair}` }}>
          {bars.map((bar, i) => {
            const id = `bar-${i}`
            const colour = partFill(surface, colourOf(id), i === Math.min(2, bars.length - 1) ? COLOUR.cobalt : fill)
            const ratio = settings.barHeightMode === 'individual' ? bar.height / maxHeight : bar.height / 100
            return <div key={id} {...pick(id)} style={{ height: `${Math.max(8, ratio * 100)}%`, ...htmlPaint(id, colour) }} />
          })}
        </div>
        <div style={{ ...columns, marginTop: barLabel * 0.45, minHeight: barLabel * 1.35 }}>
          {bars.map((bar, i) => (
            <span
              key={i}
              data-label={i}
              style={{
                ...WRAP,
                textAlign: 'center',
                fontFamily: LABEL_FONT,
                fontSize: barLabel,
                fontVariantNumeric: 'tabular-nums',
                color: settings.barNumberMatchAccent
                  ? accentFallback(surface)
                  : partFill(surface, settings.barNumberColour, inkColour),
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
    const plain = partFill(surface, settings.datumNumberColour, inkColour)
    return (
      <div style={{ ...style, position: 'relative' }}>
        <div {...pick('datum-line')} style={{ position: 'absolute', left: 4, top: 0, bottom: 0, width: styleOf('datum-line') === 'solid' ? 1 : 3, ...linePaint(styleOf('datum-line'), partFill(surface, colourOf('datum-line'), fill), false) }} />
        {Array.from({ length: 9 }, (_, i) => {
          const major = i % 2 === 0
          const id = `datum-${i / 2}`
          const colour = major ? partFill(surface, colourOf(id), fill) : inkColour
          const matched = major && settings.datumMatchAccent
          return (
            <div
              key={i}
              data-tick={i}
              style={{ position: 'absolute', left: 0, top: `${(i / 8) * 100}%`, transform: 'translateY(-50%)', display: 'flex', alignItems: 'center', gap: 8 }}
            >
              {major ? (
                <div {...pick(id)} style={{ width: 10, height: 10, ...htmlPaint(id, colour) }} />
              ) : (
                <div style={{ width: 10 }} />
              )}
              <div style={{ width: major ? 22 : 10, height: matched ? 2 : 1, background: matched ? colour : inkColour }} />
              {major ? (
                <span style={{ color: matched ? colour : plain, fontSize: 14 * labelScale, fontVariantNumeric: 'tabular-nums', fontFamily: LABEL_FONT }}>{(8 - i) * 3}</span>
              ) : null}
            </div>
          )
        })}
      </div>
    )
  }

  if (element === 'stage-strip') {
    const n = Math.max(2, Math.min(10, settings.stages || stages))
    const labelColour = settings.stageLabelMatchAccent ? accentFallback(surface) : inkColour
    return (
      <div style={{ ...style, display: 'flex', alignItems: 'flex-start', gap: 0, height: 'auto' }}>
        {Array.from({ length: n }, (_, i) => {
          const label = settings.stageLabels[i]
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                <div style={{ width: n > 6 ? '100%' : '88%' }}>
                  <ProgressLot
                    state={stageStates[i] ?? 'to-come'}
                    surface={surface}
                    uid={`arch-stage-${partPrefix ?? 'native'}-${i}`}
                    index={i}
                    partPrefix={partPrefix}
                  />
                </div>
                <span
                  style={{
                    fontFamily: 'Hanken Grotesk, Arial, sans-serif',
                    fontSize: (n > 6 ? 11 : 15) * labelScale,
                    fontWeight: 600,
                    color: labelColour,
                    textAlign: 'center',
                    ...WRAP,
                    maxWidth: '100%',
                  }}
                >
                  {label?.code || String(i + 1).padStart(2, '0')}
                </span>
                {label?.title ? (
                  <span
                    style={{
                      fontFamily: 'Hanken Grotesk, Arial, sans-serif',
                      fontSize: (n > 6 ? 10 : n > 4 ? 11 : 12) * labelScale,
                      color: labelColour,
                      textAlign: 'center',
                      ...WRAP,
                      maxWidth: '100%',
                    }}
                  >
                    {label.title}
                  </span>
                ) : null}
              </div>
              {i < n - 1 ? <div style={{ width: n > 6 ? 4 : 10, height: 1, background: hair, flex: '0 0 auto' }} /> : null}
            </div>
          )
        })}
      </div>
    )
  }

  if (element === 'north-datum' || element === 'site-grid') {
    const accent = partFill(surface, colourOf('grid-accent'), accentFallback(surface))
    const accentPaint = svgPaint('grid-accent', accent)
    const cols = settings.gridCols
    const rows = settings.gridRows
    const xAt = (i: number) => 20 + (i * 160) / Math.max(cols - 1, 1)
    const yAt = (i: number) => 20 + (i * 160) / Math.max(rows - 1, 1)
    const north = element === 'north-datum' ? settings.northPosition : 'top'
    const nx = north.includes('left') ? -1 : north.includes('right') ? 1 : 0
    const ny = north === 'top' || north.startsWith('upper') ? -1 : north === 'bottom' || north.startsWith('lower') ? 1 : 0
    return (
      <svg viewBox="0 0 200 200" style={{ ...style, overflow: 'visible' }} aria-hidden={!interactive}>
        {Array.from({ length: cols }, (_, i) => (
          <line key={`v-${i}`} {...pick('grid-v')} x1={xAt(i)} y1="12" x2={xAt(i)} y2="188" {...gridStroke('grid-v', 0.7)} />
        ))}
        {Array.from({ length: rows }, (_, i) => (
          <line key={`h-${i}`} {...pick('grid-h')} x1="12" y1={yAt(i)} x2="188" y2={yAt(i)} {...gridStroke('grid-h', 0.9)} />
        ))}
        {stripeDefs('grid-accent', accent)}
        <rect
          {...pick('grid-accent')}
          x="96"
          y="96"
          width="8"
          height="8"
          fill={accentPaint.fill}
          stroke={accent}
          strokeWidth={styleOf('grid-accent') === 'solid' ? 0 : 1.5}
        />
        {/* The accent line always points at N. */}
        <line
          x1={100 - nx * 88}
          y1={100 - ny * 88}
          x2={100 + nx * 88}
          y2={100 + ny * 88}
          stroke={accent}
          strokeWidth={styleOf('grid-accent') === 'outlined' ? 2.25 : 1.2}
          strokeDasharray={styleOf('grid-accent') === 'striped' ? '6 4' : undefined}
        />
        {element === 'north-datum' ? (
          <text
            {...pick('north-label')}
            x={100 + nx * 95}
            y={100 + ny * 95}
            dy="0.35em"
            textAnchor="middle"
            fill={partFill(surface, colourOf('north-label'), inkColour)}
            fontSize={16 * labelScale}
            fontFamily={LABEL_FONT}
          >
            N
          </text>
        ) : null}
      </svg>
    )
  }

  if (element === 'pull-quote') {
    const bar = partFill(surface, colourOf('quote-bar'), accentFallback(surface))
    const quoteColour = partFill(surface, settings.quoteColour, inkColour)
    const row = settings.barSide === 'left' || settings.barSide === 'right'
    const start = `${edgeStart(settings.barLength, settings.barPosition)}%`
    // The track runs corner to corner, and the bar can sit anywhere along it.
    const barNode = (
      <div style={{ position: 'relative', flex: '0 0 auto', width: row ? settings.barThickness : '100%', height: row ? 'auto' : settings.barThickness }}>
        <div
          {...pick('quote-bar')}
          style={{
            position: 'absolute',
            left: row ? 0 : start,
            top: row ? start : 0,
            width: row ? '100%' : `${settings.barLength}%`,
            height: row ? `${settings.barLength}%` : '100%',
            ...htmlPaint('quote-bar', bar),
          }}
        />
      </div>
    )
    const textNode = (
      <div
        className="t-title"
        style={{ fontSize: settings.quoteSize, lineHeight: 1.15, color: quoteColour, padding: row ? '2px 0' : 0, flex: 1, minWidth: 0 }}
      >
        {layer ? settings.quote : <EditableText value={settings.quote || quote || 'Life, better placed'} copyKey="pull" />}
      </div>
    )
    return (
      <div
        style={{
          ...style,
          display: 'flex',
          flexDirection: row ? 'row' : 'column',
          gap: settings.barGap,
          alignItems: 'stretch',
          height: 'auto',
          background: 'transparent',
        }}
      >
        {settings.barSide === 'left' || settings.barSide === 'top' ? barNode : null}
        {textNode}
        {settings.barSide === 'right' || settings.barSide === 'bottom' ? barNode : null}
      </div>
    )
  }

  if (element === 'podium-tower') {
    const { blocks, ground: groundY } = massing(settings)
    return (
      <svg viewBox="0 0 280 180" style={{ ...style, overflow: 'visible' }} aria-hidden={!interactive}>
        {blocks.map((block) => {
          const colour = partFill(surface, colourOf(block.id), block.id.startsWith('tower') ? COLOUR.cobalt : fill)
          const paint = svgPaint(block.id, colour)
          return (
            <g key={block.id}>
              {stripeDefs(block.id, colour)}
              <polygon
                {...pick(block.id)}
                points={block.points.map((point) => point.map((n) => n.toFixed(2)).join(',')).join(' ')}
                fill={paint.fill}
                stroke={paint.stroke}
                strokeWidth={paint.strokeWidth}
                pointerEvents="all"
              />
            </g>
          )
        })}
        {settings.basementCount > 0 ? <line x1="6" x2="274" y1={groundY} y2={groundY} stroke={inkColour} strokeWidth="1" /> : null}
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
      <div style={{ ...style, position: 'relative' }}>
        <div style={{ position: 'absolute', left: 0, top: 'calc(50% - 46px)', display: 'flex', height: 44, width: '100%' }}>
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
                  marginLeft: i === 0 ? 0 : 2,
                }}
              />
            )
          })}
        </div>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 'calc(50% + 9px)',
            width: '100%',
            display: 'flex',
            color: labelColour,
            fontSize: (segments.length > 5 ? 12 : 15) * labelScale,
            fontVariantNumeric: 'tabular-nums',
            fontFamily: LABEL_FONT,
          }}
        >
          {segments.map((segment, i) => {
            const share = Math.max(0, segment.value) / total
            const mode = settings.ratioLabelMode
            const text =
              mode === 'numbers'
                ? String(segment.value)
                : mode === 'both' && segment.label && segment.label !== String(segment.value)
                  ? `${segment.value}\n${segment.label}`
                  : segment.label || String(segment.value)
            return (
              <span key={i} data-label={i} style={{ ...WRAP, flex: `0 0 ${share * 100}%`, maxWidth: `${share * 100}%`, padding: '0 2px', boxSizing: 'border-box', textAlign: 'center' }}>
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
    const across = settings.axisDirection === 'horizontal'
    const step = ((across ? 84 : 92) / Math.max(years.length - 1, 1)) * (settings.axisSpacing / 100)
    const at = (i: number) => 50 + (i - (years.length - 1) / 2) * step
    const lineStyle = styleOf('mile-line')
    const weight = lineStyle === 'outlined' ? Math.max(3, settings.axisLineWeight) : settings.axisLineWeight
    const reach = at(years.length - 1) - at(0)
    const cross = across ? '50%' : '18%'
    const labelColour = partFill(surface, settings.axisLabelColour, inkColour)
    // Labels shrink before they touch, so a long run of years still reads.
    const gapPx = (step / 100) * base.w
    const axisType = Math.max(7, Math.min(15, across ? gapPx / 2.75 : gapPx / 1.2)) * labelScale
    return (
      <div style={{ ...style, position: 'relative' }}>
        {settings.axisLineOn ? (
          <div
            {...pick('mile-line')}
            style={{
              position: 'absolute',
              left: across ? `${at(0)}%` : cross,
              top: across ? cross : `${at(0)}%`,
              width: across ? `${reach}%` : weight,
              height: across ? weight : `${reach}%`,
              transform: across ? 'translateY(-50%)' : 'translateX(-50%)',
              ...linePaint(lineStyle, partFill(surface, colourOf('mile-line'), hair), across),
            }}
          />
        ) : null}
        {years.map((year, i) => {
          const id = `mile-${i}`
          const highlighted = year === settings.fyHighlight
          const marker = partFill(surface, colourOf(id), highlighted ? COLOUR.cobalt : fill)
          const follows = highlighted || (settings.axisLabelMatch && colourOf(id) !== 'default')
          return (
            <div key={id} style={{ position: 'absolute', left: across ? `${at(i)}%` : cross, top: across ? cross : `${at(i)}%` }}>
              <div {...pick(id)} style={{ position: 'absolute', left: -6, top: -6, width: 12, height: 12, ...htmlPaint(id, marker) }} />
              <span
                data-year={year}
                style={{
                  position: 'absolute',
                  left: across ? 0 : 16,
                  top: across ? 14 : 0,
                  transform: across ? 'translateX(-50%)' : 'translateY(-50%)',
                  whiteSpace: 'nowrap',
                  color: follows ? marker : labelColour,
                  fontWeight: highlighted ? 700 : 400,
                  fontSize: axisType,
                  fontFamily: LABEL_FONT,
                }}
              >
                {fyLabel(year)}
              </span>
            </div>
          )
        })}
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
                outline: `1px solid ${hair}`,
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
    const row = settings.factDirection === 'row'
    const compact = facts.length > 6
    const upright = settings.factRuleSide === 'left' || settings.factRuleSide === 'right'
    const first = settings.factRuleSide === 'left' || settings.factRuleSide === 'top'
    const thick = styleOf('fact-rule') === 'outlined' ? 8 : 6
    const start = `${edgeStart(settings.factRuleLength, settings.factRulePosition)}%`
    const spread = settings.factGap === 0
    const cell = base.w / Math.max(facts.length, 1) - 12
    const factSize = fitLines(facts.map((fact) => fact.value), cell, 34)
    const ruleNode = (
      <div style={{ position: 'relative', flex: '0 0 auto', width: upright ? thick : '100%', height: upright ? 'auto' : thick }}>
        <div
          {...pick('fact-rule')}
          style={{
            position: 'absolute',
            left: upright ? 0 : start,
            top: upright ? start : 0,
            width: upright ? '100%' : `${settings.factRuleLength}%`,
            height: upright ? `${settings.factRuleLength}%` : '100%',
            ...htmlPaint('fact-rule', rule),
          }}
        />
      </div>
    )
    return (
      <div style={{ ...style, display: 'flex', flexDirection: upright ? 'row' : 'column', gap: upright ? 14 : 6, alignItems: 'stretch' }}>
        {first ? ruleNode : null}
        <div
          style={{
            display: 'flex',
            flexDirection: row ? 'row' : 'column',
            gap: spread ? (row ? 12 : 0) : settings.factGap,
            flex: '1 1 0',
            minWidth: 0,
            minHeight: 0,
            alignItems: row ? 'flex-start' : 'stretch',
          }}
        >
          {facts.map((fact, i) => {
            const id = `fact-${i}`
            return (
              <div
                key={id}
                {...pick(id)}
                style={{
                  display: 'flex',
                  flexDirection: row ? 'column' : 'row',
                  justifyContent: row ? 'flex-start' : 'space-between',
                  alignItems: row ? 'flex-start' : 'center',
                  gap: row ? 4 : 8,
                  borderTop: row ? 'none' : `1px solid ${hair}`,
                  padding: row ? 0 : compact ? '3px 0' : '6px 0',
                  color: partFill(surface, colourOf(id), inkColour),
                  minWidth: 0,
                  flex: spread ? '1 1 0' : '0 0 auto',
                }}
              >
                <span className="t-title" style={{ fontSize: (compact ? 17 : row ? factSize : 38) * labelScale, lineHeight: 1, flex: '0 0 auto', fontVariantNumeric: 'tabular-nums' }}>
                  {fact.value}
                </span>
                <span style={{ ...WRAP, fontFamily: LABEL_FONT, fontSize: (compact ? 12 : 15) * labelScale, textAlign: row ? 'left' : 'right' }}>
                  {fact.label}
                </span>
              </div>
            )
          })}
        </div>
        {first ? null : ruleNode}
      </div>
    )
  }

  if (element === 'bar-chart' || element === 'trend-line') {
    const points = parseSeries(settings.data)
    const type = 13 * labelScale
    const shared = {
      points,
      surface,
      type,
      lead: settings.dataLead > 0 ? Math.min(settings.dataLead, points.length) - 1 : undefined,
      leadColour: partFill(surface, colourOf('chart-lead'), isLight(surface) ? COLOUR.cobalt : COLOUR.lamp),
      restColour: partFill(surface, colourOf('chart-rest'), fill),
      onPart: interactive ? (id: string, event: MouseEvent) => clickPrefixed(event, id, canvas, partPrefix) : undefined,
    }
    const head = settings.dataUnit ? type * 2 : 0
    return (
      <div style={{ ...style, display: 'flex', flexDirection: 'column', height: element === 'bar-chart' ? Math.max(base.h, points.length * type * 4 + head) : base.h }}>
        {head ? <div style={{ height: head, fontFamily: LABEL_FONT, fontSize: type, fontWeight: 600, color: inkColour }}>{settings.dataUnit}</div> : null}
        {element === 'bar-chart' ? (
          <BarRows {...shared} style={{ flex: 1 }} />
        ) : (
          <LineChart {...shared} width={base.w} height={base.h - head} />
        )}
      </div>
    )
  }

  if (element === 'callout') {
    const line = partFill(surface, colourOf('callout-line'), inkColour)
    const row = settings.barSide === 'left' || settings.barSide === 'right'
    const first = settings.barSide === 'left' || settings.barSide === 'top'
    const reach = ((row ? base.w : base.h) * settings.barLength) / 100
    const dot = settings.barThickness + 7
    const leader = (
      <div
        {...pick('callout-line')}
        style={{ position: 'relative', flex: '0 0 auto', width: row ? reach : dot, height: row ? dot : reach }}
      >
        <div
          style={{
            position: 'absolute',
            ...(row ? { left: 0, right: 0, top: (dot - settings.barThickness) / 2, height: settings.barThickness } : { top: 0, bottom: 0, left: (dot - settings.barThickness) / 2, width: settings.barThickness }),
            ...linePaint(styleOf('callout-line'), line, row),
          }}
        />
        <div style={{ position: 'absolute', width: dot, height: dot, background: line, ...(row ? { [settings.barSide]: 0, top: 0 } : { [settings.barSide]: 0, left: 0 }) }} />
      </div>
    )
    return (
      <div style={{ ...style, width: 'max-content', maxWidth: base.w * 2, height: 'auto', display: 'flex', flexDirection: row ? 'row' : 'column', alignItems: row ? 'center' : 'flex-start', gap: 10 }}>
        {first ? leader : null}
        <span style={{ ...WRAP, fontFamily: LABEL_FONT, fontWeight: 600, fontSize: settings.quoteSize * labelScale, color: partFill(surface, settings.quoteColour, inkColour), maxWidth: base.w }}>
          {settings.quote}
        </span>
        {first ? null : leader}
      </div>
    )
  }

  if (element === 'scale-bar') {
    const mark = partFill(surface, colourOf('scale-mark'), inkColour)
    const type = 14 * labelScale
    const steps = [0, settings.scaleLength / 4, settings.scaleLength / 2, settings.scaleLength]
    return (
      <div style={{ ...style, height: 'auto', paddingRight: lineWidth(`${settings.scaleLength} m`) * type * 0.5, boxSizing: 'border-box' }}>
        <div {...pick('scale-mark')} style={{ position: 'relative', height: 10, border: `1.5px solid ${mark}`, boxSizing: 'border-box' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '25%', ...htmlPaint('scale-mark', mark) }} />
          <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, right: 0, ...htmlPaint('scale-mark', mark) }} />
        </div>
        <div style={{ position: 'relative', height: type * 1.5, marginTop: 6, fontFamily: LABEL_FONT, fontSize: type, color: inkColour, fontVariantNumeric: 'tabular-nums' }}>
          {steps.map((step, i) => (
            <span key={i} style={{ position: 'absolute', left: `${(step / settings.scaleLength) * 100}%`, transform: i === 0 ? undefined : 'translateX(-50%)', whiteSpace: 'nowrap' }}>
              {Number(step.toFixed(2))}
              {i === steps.length - 1 ? ' m' : ''}
            </span>
          ))}
        </div>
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
    const start = (edgeStart(settings.accentLength, settings.accentPosition) / 100) * 184
    const bar = accentBarRect(settings.accentSide, length, start)
    return (
      <svg viewBox="0 0 220 220" style={style} aria-hidden={!interactive}>
        {Array.from({ length: cols }, (_, i) => (
          <line key={`v-${i}`} {...pick('reg-v')} x1={xAt(i)} y1="16" x2={xAt(i)} y2="204" {...gridStroke('reg-v', 0.6)} />
        ))}
        {Array.from({ length: rows }, (_, i) => (
          <line key={`h-${i}`} {...pick('reg-h')} x1="16" y1={yAt(i)} x2="204" y2={yAt(i)} {...gridStroke('reg-h', 0.6)} />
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
        {stripeDefs('reg-accent', accent)}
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

function accentBarRect(side: AccentSide, length: number, start: number): { x: number; y: number; w: number; h: number } {
  if (side === 'top') return { x: 18 + start, y: 8, w: length, h: 8 }
  if (side === 'left') return { x: 8, y: 18 + start, w: 8, h: length }
  if (side === 'right') return { x: 204, y: 18 + start, w: 8, h: length }
  return { x: 18 + start, y: 204, w: length, h: 8 }
}

type Block = { id: string; points: [number, number][] }

function box(id: string, x: number, y: number, w: number, h: number): Block {
  return { id, points: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] }
}

/** Lays out podium, towers and basements inside a 280 by 180 box. */
function massing(settings: ElementSettings): { blocks: Block[]; ground: number } {
  const TOP = 4
  const HEIGHT = 172
  const count = settings.towerCount
  const basements = settings.basementCount
  const sideBySide = settings.towerLayout === 'side'
  const levels = (sideBySide ? 4 : count) + 1 + basements
  // Keep the gap readable but never let gaps outgrow the blocks when there are many levels.
  const gap = Math.min(settings.towerGap, (HEIGHT / levels) * 0.45)
  const below = basements > 0 ? 8 + (basements - 1) * 3 : 0
  const level = (HEIGHT - below - gap * (sideBySide ? 1 : count)) / levels
  const podiumW = (settings.podiumWidth / 100) * 240
  const podiumX = (280 - podiumW) / 2
  const podiumY = TOP + HEIGHT - below - basements * level - level
  const blocks: Block[] = [box('podium', podiumX, podiumY, podiumW, level)]

  if (sideBySide) {
    const slot = (podiumW - gap * (count - 1)) / count
    const w = slot * Math.min(1, settings.towerWidth / 80)
    const full = podiumY - gap - TOP
    settings.towers.forEach((tower, i) => {
      const h = (full * tower.height) / 100
      const x = podiumX + i * (slot + gap) + (slot - w) / 2
      const y = podiumY - gap - h
      const step = y + h * 0.45
      const out = tower.cantilever === 'none' ? 0 : (w * tower.overhang) / 100
      const left = tower.cantilever === 'left' ? x - out : x
      const right = tower.cantilever === 'right' ? x + w + out : x + w
      blocks.push({
        id: `tower-${i}`,
        points: out
          ? [[left, y], [right, y], [right, step], [x + w, step], [x + w, y + h], [x, y + h], [x, step], [left, step]]
          : box('', x, y, w, h).points,
      })
    })
  } else {
    settings.towers.forEach((tower, i) => {
      const shrink = 1 - i * (0.22 / count)
      const w = Math.max(24, Math.min(podiumW - 8, (settings.towerWidth / 100) * 200 * shrink))
      const direction = tower.cantilever === 'left' ? -1 : tower.cantilever === 'right' ? 1 : 0
      const x = (280 - w) / 2 + direction * ((w * tower.overhang) / 100)
      blocks.push(box(`tower-${i}`, x, podiumY - (i + 1) * (level + gap), w, level))
    })
  }

  for (let i = 0; i < basements; i += 1) {
    blocks.push(box(`basement-${i}`, podiumX, podiumY + level + 8 + i * (level + 3), podiumW, level))
  }
  return { blocks, ground: podiumY + level + 4 }
}

export type { ElementSettings }
