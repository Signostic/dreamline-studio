import type { CSSProperties, MouseEvent } from 'react'
import { colourHex } from '../data/brandKit'
import {
  COLOUR,
  isLight,
  logoSrc,
} from '../lib/brand'
import { angledParcelLayout, formatM2, lotLabelSize, lotLabelText, parcelLayout, totalSqm } from '../lib/lots'
import {
  buildingWindowId,
  colourForPart,
  defaultPartFill,
  inkOnFill,
  mirrorForPart,
  partFill,
  styleForPart,
} from '../lib/parts'
import { ground } from '../lib/brand'
import { toneOn } from '../lib/tone'
import { layerPartId } from '../lib/elements'
import { useCanvas } from '../lib/canvas'
import { stripeAngle, stripePatternId } from '../lib/partPaint'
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

function lotFill(surface: Surface, colour: LotColour, partColour: ReturnType<typeof colourForPart>): string {
  const chosen = colour !== 'default' ? colour : partColour
  if (chosen === 'cobalt') return COLOUR.cobalt
  if (chosen === 'coral' || chosen === 'accent') return COLOUR.coral
  if (chosen === 'lamp') return COLOUR.lamp
  if (chosen === 'basalt') return COLOUR.basalt
  if (chosen === 'paper' || chosen === 'mist') return COLOUR.paper
  return colourHex(chosen) || defaultPartFill(surface)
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
  return <LotGrid surface={surface} lots={lots ?? []} style={style} lotStyle={lotStyle} tight />
}

export function LotGrid({
  surface,
  lots,
  style,
  lotStyle,
  partPrefix,
  tight,
}: {
  surface: Surface
  lots: LandLot[]
  style?: CSSProperties
  accent?: boolean
  choice?: AccentChoice
  showLabels?: boolean
  lotStyle?: LotStyle
  partPrefix?: string
  /** Crops the drawing to the lots, so it fills the space a layout gives it. */
  tight?: boolean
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
  const view = tight && angled ? boundsOf(parcels.map((parcel) => parcel.points)) : `0 0 ${width} ${height}`
  const interactive = Boolean(canvas?.interactive)
  const hairline = isLight(surface) ? COLOUR.basalt : COLOUR.paper

  return (
    <svg
      className="lot-grid"
      viewBox={view}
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
        const mirrored = mirrorForPart(layout, partId)
        const patternId = stripePatternId(partId, fill, mirrored)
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
                  <pattern id={patternId} patternUnits="userSpaceOnUse" width="10" height="10" patternTransform={`rotate(${stripeAngle(mirrored)})`}>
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
                <pattern id={patternId} patternUnits="userSpaceOnUse" width="10" height="10" patternTransform={`rotate(${stripeAngle(mirrored)})`}>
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

function boundsOf(shapes: string[]): string {
  const numbers = shapes.flatMap((points) => points.trim().split(/[\s,]+/).map(Number))
  const xs = numbers.filter((_, i) => i % 2 === 0)
  const ys = numbers.filter((_, i) => i % 2 === 1)
  if (xs.length === 0) return '0 0 640 400'
  const [left, top] = [Math.min(...xs) - 2, Math.min(...ys) - 2]
  return `${left} ${top} ${Math.max(...xs) + 2 - left} ${Math.max(...ys) + 2 - top}`
}

function isoWindow(
  x: number,
  y: number,
  w: number,
  h: number,
  slope: number,
  shear = 0,
): string {
  const drop = w * slope
  const shift = h * (shear / 100)
  return `M${x.toFixed(2)} ${(y + h + drop).toFixed(2)} L${(x + w).toFixed(2)} ${(y + h).toFixed(2)} L${(x + w + shift).toFixed(2)} ${y.toFixed(2)} L${(x + shift).toFixed(2)} ${(y + drop).toFixed(2)} Z`
}

function buildingWindows(
  floors: number,
  bays: number,
  mode: BuildingMode,
  isoSlope = 54,
  isoShear = 0,
): { d: string; id: string; floor: number }[] {
  const floorCount = Math.max(2, Math.min(40, Math.round(floors)))
  const bayCount =
    mode === 'single-wing' || mode === 'stacked'
      ? 1
      : mode === 'twin-towers'
        ? 2
        : Math.max(1, Math.min(40, Math.round(bays)))
  const dense = floorCount > 16 || bayCount > 8
  const gap = dense ? Math.max(1, 6 - Math.floor(Math.max(floorCount, bayCount) / 10)) : 8
  const paneH = Math.max(dense ? 6 : 18, Math.min(92, (dense ? 520 : 420) / floorCount - gap))
  const paneW =
    mode === 'twin-towers'
      ? 168
      : Math.max(dense ? 8 : 28, Math.min(bayCount >= 4 ? 92 : 168, (dense ? 520 : 420) / Math.max(bayCount, 1) - 8))
  const slope = isoSlope / 100
  const windows: { d: string; id: string; floor: number }[] = []

  if (mode === 'stacked') {
    for (let i = 0; i < floorCount; i += 1) {
      const floor = floorCount - i
      const y = 18 + i * (paneH + gap)
      windows.push({
        d: isoWindow(24, y, 280, paneH, Math.min(0.18, Math.abs(slope) || 0.18), isoShear),
        id: `window-L${floor}`,
        floor,
      })
    }
    return windows
  }

  const faces = mode === 'twin-towers' ? 2 : bayCount
  const bayGap = mode === 'twin-towers' ? 62 : dense ? 6 : 18
  for (let bay = 0; bay < faces; bay += 1) {
    const faceSlope = bay >= Math.ceil(faces / 2) ? -slope : slope
    const originX =
      mode === 'twin-towers'
        ? 18 + bay * (paneW + bayGap)
        : 16 + bay * (paneW + bayGap)
    for (let i = 0; i < floorCount; i += 1) {
      const floor = floorCount - i
      const y = 16 + i * (paneH + gap)
      windows.push({
        d: isoWindow(originX, y, paneW, paneH, faceSlope, isoShear),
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
  isoSlope,
  isoShear,
}: {
  surface: Surface
  accent?: boolean
  style?: CSSProperties
  choice?: AccentChoice
  floors?: number
  bays?: number
  mode?: BuildingMode
  partPrefix?: string
  isoSlope?: number
  isoShear?: number
}) {
  const canvas = useCanvas()
  const layout = canvas?.layout
  const fill = defaultPartFill(surface)
  const interactive = Boolean(canvas?.interactive)
  const floorCount = Math.max(2, Math.min(40, floors ?? layout?.buildingFloors ?? 4))
  const rawMode = mode ?? layout?.buildingMode ?? 'full'
  const buildingMode = rawMode === 'cropped' ? 'full' : rawMode
  const bayCount =
    buildingMode === 'single-wing' || buildingMode === 'stacked'
      ? 1
      : buildingMode === 'twin-towers'
        ? 2
        : Math.max(1, Math.min(40, bays ?? layout?.buildingBays ?? 2))
  const outline = buildingMode === 'outline'
  const windows = buildingWindows(floorCount, bayCount, buildingMode, isoSlope ?? 54, isoShear ?? 0)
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
  const viewBox = `${minX} ${minY} ${width} ${height}`
  const outlineId = partPrefix ? layerPartId(partPrefix, 'building-outline') : 'building-outline'
  const outlineChosen =
    colourForPart(layout ?? ({} as never), outlineId) !== 'default'
      ? colourForPart(layout ?? ({} as never), outlineId)
      : colourForPart(layout ?? ({} as never), 'building-outline')
  const outlineColour = partFill(
    surface,
    outlineChosen,
    outline ? (isLight(surface) ? COLOUR.basalt : COLOUR.paper) : 'none',
  )
  const outlineStyle = styleForPart(layout, outlineId, styleForPart(layout, 'building-outline', outline ? 'outlined' : 'solid'))
  const dense = floorCount > 16 || bayCount > 8
  const hairStroke = dense ? 0.55 : outline ? 1.6 : 1.05

  return (
    <svg
      className="window-building"
      viewBox={viewBox}
      style={style}
      aria-hidden={!interactive}
    >
      {windows.map((win) => {
        const partId = partPrefix ? layerPartId(partPrefix, win.id) : win.id
        const selected = interactive && (layout?.selectedPart === partId || layout?.selectedPart === win.id)
        const chosen =
          colourForPart(layout ?? ({} as never), partId) !== 'default'
            ? colourForPart(layout ?? ({} as never), partId)
            : colourForPart(layout ?? ({} as never), win.id)
        const painted = partFill(surface, chosen, fill)
        const colour =
          chosen === 'default' && win.id === 'window-R3'
            ? colourHex(toneOn(layout?.tone, ground(surface)), isLight(surface) ? COLOUR.cobalt : COLOUR.paper)
            : painted
        const shape = styleForPart(layout, partId, chosen === 'default' ? styleForPart(layout, win.id, 'solid') : 'solid')
        const mirrored = mirrorForPart(layout, partId)
        const patternId = stripePatternId(partId, colour, mirrored)
        const windowFill =
          outline || shape === 'outlined' ? 'none' : shape === 'striped' ? `url(#${patternId})` : colour
        const perimeter =
          outlineColour !== 'none'
            ? outlineColour
            : outline || shape === 'outlined' || shape === 'striped'
              ? colour
              : 'none'
        const strokeWidth =
          selected
            ? Math.max(1.2, hairStroke)
            : perimeter === 'none'
              ? 0
              : outlineStyle === 'striped'
                ? Math.max(0.8, hairStroke)
                : hairStroke
        return (
          <g key={partId}>
            {shape === 'striped' && !outline ? (
              <defs>
                <pattern id={patternId} patternUnits="userSpaceOnUse" width="8" height="8" patternTransform={`rotate(${stripeAngle(mirrored)})`}>
                  <rect width="8" height="8" fill="transparent" />
                  <rect width="4" height="8" fill={colour} />
                </pattern>
              </defs>
            ) : null}
          <path
            d={win.d}
            fill={windowFill}
            stroke={selected ? COLOUR.cobalt : perimeter}
            strokeWidth={strokeWidth}
            strokeDasharray={!selected && outlineStyle === 'striped' && perimeter !== 'none' ? '5 3' : undefined}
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
  const mirrored = mirrorForPart(canvas?.layout, partId || localId)
  const patternId = stripePatternId(partId || localId || uid, fill, mirrored)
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
            <pattern id={patternId} patternUnits="userSpaceOnUse" width="10" height="10" patternTransform={`rotate(${stripeAngle(mirrored)})`}>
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
