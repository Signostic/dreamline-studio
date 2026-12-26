import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import {
  COLOUR,
  ground,
  ink,
  isLight,
  logoSrc,
} from '../lib/brand'
import { angledParcelLayout, formatM2, lotLabelSize, lotLabelText, parcelLayout, totalSqm } from '../lib/lots'
import {
  buildingWindowId,
  colourForPart,
  defaultPartFill,
  inkOnFill,
  partFill,
  styleForPart,
} from '../lib/parts'
import { layerPartId } from '../lib/elements'
import { useCanvas } from '../lib/canvas'
import { stripePatternId, svgStrokeWidth } from '../lib/partPaint'
import { styleForPart as readPartStyle } from '../lib/parts'
import type { AccentChoice, BuildingMode, LandLot, LotColour, LotStyle, StageState, Surface } from '../types'

export function Logo({
  surface,
  height,
  stacked,
}: {
  surface: Surface
  height: number
  stacked?: boolean
}) {
  const canvas = useCanvas()
  const brand = canvas?.brand
  const custom = isLight(surface) ? brand?.logo : brand?.logoDark || brand?.logo
  const src = custom || logoSrc(surface, stacked)
  const alt = brand?.companyName || 'Dreamline Developments'
  return (
    <img
      className="brand-logo"
      data-slot="logo"
      src={src}
      alt={alt}
      style={{
        height,
        width: 'auto',
        maxWidth: '100%',
        objectFit: 'contain',
        objectPosition: 'left center',
      }}
    />
  )
}

export function AccentMark({
  surface,
  on,
  label,
}: {
  surface: Surface
  on: boolean
  label?: string
  choice?: AccentChoice
}) {
  if (!on) return null
  return (
    <div className="accent-mark" style={{ background: isLight(surface) ? COLOUR.coral : COLOUR.lamp, color: COLOUR.white }}>
      {label ?? ''}
    </div>
  )
}

function lotFill(surface: Surface, colour: LotColour, partColour: ReturnType<typeof colourForPart>): string {
  const chosen = colour !== 'default' ? colour : partColour
  if (chosen === 'cobalt') return COLOUR.cobalt
  if (chosen === 'coral' || chosen === 'accent') return COLOUR.coral
  if (chosen === 'lamp') return COLOUR.lamp
  if (chosen === 'basalt') return COLOUR.basalt
  if (chosen === 'paper' || chosen === 'mist') return COLOUR.paper
  return defaultPartFill(surface)
}

export function LotMark({
  surface,
  style,
}: {
  surface: Surface
  style?: CSSProperties
}) {
  const fill = defaultPartFill(surface)
  return (
    <svg
      className="lot-mark"
      viewBox="0 0 217.51 192.53"
      style={{ width: '100%', height: 'auto', ...style }}
      aria-hidden="true"
    >
      <path d="M201.51 176.53 L16.00 99.27 L16.00 16.00 L201.51 116.28 Z" fill={fill} />
    </svg>
  )
}

export function LotDrawing({
  surface,
  style,
  lots,
  lotStyle,
}: {
  surface: Surface
  style?: CSSProperties
  lots?: LandLot[]
  accent?: boolean
  choice?: AccentChoice
  lotStyle?: LotStyle
}) {
  if (lots && lots.length > 0) {
    return <LotGrid surface={surface} lots={lots} style={style} lotStyle={lotStyle} />
  }
  return <LotGrid surface={surface} lots={[]} style={style} lotStyle={lotStyle} />
}

export function LotGrid({
  surface,
  lots,
  style,
  lotStyle,
  partPrefix,
}: {
  surface: Surface
  lots: LandLot[]
  style?: CSSProperties
  accent?: boolean
  choice?: AccentChoice
  showLabels?: boolean
  lotStyle?: LotStyle
  partPrefix?: string
}) {
  const canvas = useCanvas()
  const layout = canvas?.layout
  const mode = lotStyle ?? layout?.lotStyle ?? 'angled'
  const angled = mode === 'angled'
  const showNumbers = layout?.showLotNumbers !== false
  const showSqm = layout?.showLotSqm !== false
  const width = 640
  const height = 400
  const boxes = parcelLayout(lots, width, height, 8)
  const parcels = angledParcelLayout(lots, width, height, 10)
  const interactive = Boolean(canvas?.interactive)
  const hairline = isLight(surface) ? COLOUR.basalt : COLOUR.paper

  return (
    <svg
      className="lot-grid"
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', ...style }}
      role="img"
      aria-label={`${lots.length} land lots, ${formatM2(totalSqm(lots))} in all`}
    >
      {lots.map((lot, i) => {
        const localId = `lot-${i}`
        const partId = partPrefix ? layerPartId(partPrefix, localId) : localId
        const selected = layout?.selectedPart === partId || layout?.selectedPart === localId
        const fill = lotFill(
          surface,
          lot.colour,
          colourForPart(layout ?? ({} as never), partId) !== 'default'
            ? colourForPart(layout ?? ({} as never), partId)
            : colourForPart(layout ?? ({} as never), localId),
        )
        const shape = readPartStyle(layout, partId, readPartStyle(layout, localId, 'solid'))
        const patternId = stripePatternId(partId, fill)
        const paintFill = shape === 'outlined' ? 'none' : shape === 'striped' ? `url(#${patternId})` : fill
        const paintStroke = selected ? COLOUR.cobalt : shape === 'solid' ? hairline : fill
        const paintWidth = selected ? 2.2 : shape === 'outlined' ? 2.25 : shape === 'striped' ? 1.5 : 1
        const text = shape === 'outlined' ? fill : inkOnFill(fill)
        const onClick = (event: MouseEvent<SVGGElement>) => {
          if (!interactive) return
          event.stopPropagation()
          canvas?.onSelectPart?.(partId, event.clientX, event.clientY)
        }

        if (angled) {
          const parcel = parcels[i]
          if (!parcel) return null
          const clipId = `lot-clip-${partPrefix ?? 'native'}-${lot.id}`
          const compact = parcel.w < 78 || lots.length >= 12
          const labelSize = lotLabelSize(parcel.w, parcel.h, lots.length)
          const showSqmHere = showSqm && parcel.h > 22 && parcel.w > 36 && lots.length < 18
          return (
            <g
              key={lot.id}
              className={interactive ? 'is-clickable' : undefined}
              data-part={partId}
              onClick={onClick}
            >
              <defs>
                <clipPath id={clipId}>
                  <polygon points={parcel.points} />
                </clipPath>
                {shape === 'striped' ? (
                  <pattern id={patternId} patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(-45)">
                    <rect width="10" height="10" fill="transparent" />
                    <rect width="5" height="10" fill={fill} />
                  </pattern>
                ) : null}
              </defs>
              <polygon
                points={parcel.points}
                fill={paintFill}
                stroke={paintStroke}
                strokeWidth={paintWidth}
                strokeLinejoin="miter"
              />
              {showNumbers || showSqmHere ? (
                <g clipPath={`url(#${clipId})`}>
                  {showNumbers ? (
                    <text
                      x={parcel.cx}
                      y={showSqmHere ? parcel.cy - 2 : parcel.cy + labelSize * 0.35}
                      textAnchor="middle"
                      fill={text}
                      fontFamily="Hanken Grotesk, Arial, sans-serif"
                      fontSize={labelSize}
                      fontWeight="600"
                    >
                      {lotLabelText(lot.label, compact)}
                    </text>
                  ) : null}
                  {showSqmHere ? (
                    <text
                      x={parcel.cx}
                      y={showNumbers ? parcel.cy + labelSize : parcel.cy + 4}
                      textAnchor="middle"
                      fill={text}
                      fontFamily="Hanken Grotesk, Arial, sans-serif"
                      fontSize={Math.max(7, labelSize - 2)}
                    >
                      {formatM2(lot.sqm)}
                    </text>
                  ) : null}
                </g>
              ) : null}
            </g>
          )
        }

        const box = boxes[i]
        if (!box) return null
        const cx = box.x + box.w / 2
        const cy = box.y + box.h / 2
        const compact = box.w < 70 || lots.length >= 12
        const labelSize = lotLabelSize(box.w, box.h, lots.length)
        const showSqmHere = showSqm && box.h > 22 && lots.length < 18
        return (
          <g
            key={lot.id}
            className={interactive ? 'is-clickable' : undefined}
            data-part={partId}
            onClick={onClick}
          >
            {shape === 'striped' ? (
              <defs>
                <pattern id={patternId} patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(-45)">
                  <rect width="10" height="10" fill="transparent" />
                  <rect width="5" height="10" fill={fill} />
                </pattern>
              </defs>
            ) : null}
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              fill={paintFill}
              stroke={paintStroke}
              strokeWidth={paintWidth}
            />
            {showNumbers || showSqmHere ? (
              <>
                {showNumbers ? (
                  <text
                    x={cx}
                    y={showSqmHere ? cy - 2 : cy + labelSize * 0.35}
                    textAnchor="middle"
                    fill={text}
                    fontFamily="Hanken Grotesk, Arial, sans-serif"
                    fontSize={labelSize}
                    fontWeight="600"
                  >
                    {lotLabelText(lot.label, compact)}
                  </text>
                ) : null}
                {showSqmHere ? (
                  <text
                    x={cx}
                    y={showNumbers ? cy + labelSize : cy + 4}
                    textAnchor="middle"
                    fill={text}
                    fontFamily="Hanken Grotesk, Arial, sans-serif"
                    fontSize={Math.max(7, labelSize - 2)}
                  >
                    {formatM2(lot.sqm)}
                  </text>
                ) : null}
              </>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}

function isoWindow(
  x: number,
  y: number,
  w: number,
  h: number,
  slope: number,
): string {
  const drop = w * slope
  return `M${x.toFixed(2)} ${(y + h + drop).toFixed(2)} L${(x + w).toFixed(2)} ${(y + h).toFixed(2)} L${(x + w).toFixed(2)} ${y.toFixed(2)} L${x.toFixed(2)} ${(y + drop).toFixed(2)} Z`
}

function buildingWindows(
  floors: number,
  bays: number,
  mode: BuildingMode,
): { d: string; id: string; floor: number }[] {
  const floorCount = Math.max(2, Math.min(12, Math.round(floors)))
  const bayCount =
    mode === 'single-wing' || mode === 'stacked'
      ? 1
      : mode === 'twin-towers'
        ? 2
        : Math.max(1, Math.min(6, Math.round(bays)))
  const gap = 8
  const paneH = Math.max(28, 92 - floorCount * 3)
  const paneW = bayCount >= 4 ? 92 : 168
  const slope = 0.54
  const windows: { d: string; id: string; floor: number }[] = []

  if (mode === 'stacked') {
    for (let i = 0; i < floorCount; i += 1) {
      const floor = floorCount - i
      const y = 18 + i * (paneH + gap)
      windows.push({
        d: isoWindow(24, y, 280, paneH, 0.18),
        id: `window-L${floor}`,
        floor,
      })
    }
    return windows
  }

  const faces = mode === 'twin-towers' ? 2 : bayCount
  for (let bay = 0; bay < faces; bay += 1) {
    const faceSlope = bay >= Math.ceil(faces / 2) ? -slope : slope
    const originX =
      mode === 'twin-towers'
        ? 18 + bay * 230
        : 16 + bay * (paneW + 18)
    for (let i = 0; i < floorCount; i += 1) {
      const floor = floorCount - i
      const y = 16 + i * (paneH + gap)
      windows.push({
        d: isoWindow(originX, y, paneW, paneH, faceSlope),
        id: buildingWindowId(bay, floor, faces),
        floor,
      })
    }
  }
  return windows
}

export function WindowBuilding({
  surface,
  style,
  floors,
  bays,
  mode,
  partPrefix,
}: {
  surface: Surface
  accent?: boolean
  style?: CSSProperties
  choice?: AccentChoice
  floors?: number
  bays?: number
  mode?: BuildingMode
  partPrefix?: string
}) {
  const canvas = useCanvas()
  const layout = canvas?.layout
  const fill = defaultPartFill(surface)
  const interactive = Boolean(canvas?.interactive)
  const floorCount = Math.max(2, Math.min(12, floors ?? layout?.buildingFloors ?? 4))
  const buildingMode = mode ?? layout?.buildingMode ?? 'full'
  const bayCount =
    buildingMode === 'single-wing' || buildingMode === 'stacked'
      ? 1
      : buildingMode === 'twin-towers'
        ? 2
        : (bays ?? layout?.buildingBays ?? 2)
  const outline = buildingMode === 'outline'
  const cropped = buildingMode === 'cropped'
  const windows = buildingWindows(floorCount, bayCount, buildingMode)
  const points = windows.flatMap((win) =>
    [...win.d.matchAll(/-?\d+(?:\.\d+)?/g)].map((match, index, all) =>
      index % 2 === 0 ? [Number(match[0]), Number(all[index + 1]?.[0] ?? 0)] : null,
    ),
  ).filter((point): point is [number, number] => Boolean(point))
  const minX = Math.min(...points.map((point) => point[0]), 0) - 12
  const minY = Math.min(...points.map((point) => point[1]), 0) - 12
  const maxX = Math.max(...points.map((point) => point[0]), 100) + 12
  const maxY = Math.max(...points.map((point) => point[1]), 100) + 12
  const width = Math.max(maxX - minX, 1)
  const height = Math.max(maxY - minY, 1)
  const viewBox = cropped
    ? `${minX + width * 0.12} ${minY + height * 0.08} ${width * 0.78} ${height * 0.78}`
    : `${minX} ${minY} ${width} ${height}`

  return (
    <svg
      className="window-building"
      viewBox={viewBox}
      style={style}
      aria-hidden={!interactive}
    >
      {buildingMode === 'twin-towers' ? (
        <line
          x1={(minX + maxX) / 2}
          y1={minY + 8}
          x2={(minX + maxX) / 2}
          y2={maxY - 8}
          stroke={fill}
          strokeWidth="0.8"
          opacity="0.35"
        />
      ) : null}
      {windows.map((win) => {
        const partId = partPrefix ? layerPartId(partPrefix, win.id) : win.id
        const selected = layout?.selectedPart === partId || layout?.selectedPart === win.id
        const chosen =
          colourForPart(layout ?? ({} as never), partId) !== 'default'
            ? colourForPart(layout ?? ({} as never), partId)
            : colourForPart(layout ?? ({} as never), win.id)
        const painted = partFill(surface, chosen, fill)
        const cobaltDefault = chosen === 'default' && (win.id === 'window-R3' || win.id === 'window-L3')
        const colour = cobaltDefault && win.id.endsWith('3') && win.id.includes('R')
          ? isLight(surface)
            ? COLOUR.cobalt
            : COLOUR.paper
          : painted
        const shape = styleForPart(layout, partId, chosen === 'default' ? styleForPart(layout, win.id, 'solid') : 'solid')
        const patternId = stripePatternId(partId, colour)
        const windowFill =
          outline || shape === 'outlined' ? 'none' : shape === 'striped' ? `url(#${patternId})` : colour
        return (
          <g key={partId}>
            {shape === 'striped' && !outline ? (
              <defs>
                <pattern id={patternId} patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(-45)">
                  <rect width="8" height="8" fill="transparent" />
                  <rect width="4" height="8" fill={colour} />
                </pattern>
              </defs>
            ) : null}
          <path
            d={win.d}
            fill={windowFill}
            stroke={selected ? COLOUR.cobalt : outline || shape === 'outlined' || shape === 'striped' ? colour : 'none'}
            strokeWidth={svgStrokeWidth(shape, selected) || (outline ? 1.6 : 0)}
            className={interactive ? 'is-clickable' : undefined}
            data-part={partId}
            onClick={(event) => {
              if (!interactive) return
              event.stopPropagation()
              canvas?.onSelectPart?.(partId, event.clientX, event.clientY)
            }}
          />
          </g>
        )
      })}
    </svg>
  )
}

const LOT_PATH = 'M201.51 176.53 L16.00 99.27 L16.00 16.00 L201.51 116.28 Z'

export function ProgressLot({
  state,
  surface,
  uid,
  active,
  index,
  partPrefix,
}: {
  state: StageState
  surface: Surface
  uid: string
  accent?: boolean
  choice?: AccentChoice
  active?: boolean
  index?: number
  partPrefix?: string
}) {
  const canvas = useCanvas()
  const localId = index == null ? '' : `stage-${index}`
  const partId = localId && partPrefix ? layerPartId(partPrefix, localId) : localId
  const chosen = partId
    ? colourForPart(canvas?.layout ?? ({} as never), partId) !== 'default'
      ? colourForPart(canvas?.layout ?? ({} as never), partId)
      : colourForPart(canvas?.layout ?? ({} as never), localId)
    : 'default'
  const selected = Boolean(active) || canvas?.layout.selectedPart === partId || canvas?.layout.selectedPart === localId
  const fill =
    chosen !== 'default'
      ? partFill(surface, chosen, defaultPartFill(surface))
      : selected
        ? isLight(surface)
          ? COLOUR.coral
          : COLOUR.lamp
        : surface === 'basalt'
          ? COLOUR.paper
          : COLOUR.cobalt
  const stroke = fill
  const clipId = `stripe-${uid}-${(partId || localId || 'stage').replace(/[^a-zA-Z0-9_-]/g, '_')}`
  const patternId = stripePatternId(partId || localId || uid, fill)
  const interactive = Boolean(canvas?.interactive)
  const shape = styleForPart(
    canvas?.layout,
    partId || localId,
    canvas?.layout?.partStyles?.[localId] ? styleForPart(canvas.layout, localId, state) : state,
  )
  return (
    <svg
      className={`progress-lot${interactive ? ' is-clickable' : ''}`}
      viewBox="0 0 217.51 192.53"
      aria-hidden={!interactive}
      data-part={partId}
      onClick={(event) => {
        if (!interactive || index == null) return
        event.stopPropagation()
        canvas?.onSelectPart?.(partId, event.clientX, event.clientY)
      }}
    >
      {shape === 'striped' ? (
        <>
          <defs>
            <clipPath id={clipId}>
              <path d={LOT_PATH} />
            </clipPath>
            <pattern id={patternId} patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(-45)">
              <rect width="10" height="10" fill="transparent" />
              <rect width="5" height="10" fill={fill} />
            </pattern>
          </defs>
          <path d={LOT_PATH} fill={`url(#${patternId})`} />
          <path d={LOT_PATH} fill="none" stroke={stroke} strokeWidth="1.5" />
        </>
      ) : shape === 'solid' ? (
        <path d={LOT_PATH} fill={fill} />
      ) : (
        <path d={LOT_PATH} fill="none" stroke={stroke} strokeWidth="2.25" />
      )}
    </svg>
  )
}

export function Panel({
  surface,
  children,
  style,
}: {
  surface: Surface
  children: ReactNode
  style?: CSSProperties
}) {
  return (
    <div className="solid-panel" style={{ background: ground(surface), color: ink(surface), ...style }}>
      {children}
    </div>
  )
}
