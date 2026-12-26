import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import {
  COLOUR,
  ground,
  ink,
  isLight,
  logoSrc,
} from '../lib/brand'
import { angledParcelLayout, formatM2, parcelLayout, totalSqm } from '../lib/lots'
import { colourForPart, defaultPartFill, inkOnFill, partFill } from '../lib/parts'
import { useCanvas } from '../lib/canvas'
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
  return (
    <img
      className="brand-logo"
      data-slot="logo"
      src={logoSrc(surface, stacked)}
      alt="Dreamline Developments"
      style={{ height, width: 'fit-content', maxWidth: '100%' }}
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
}: {
  surface: Surface
  lots: LandLot[]
  style?: CSSProperties
  accent?: boolean
  choice?: AccentChoice
  showLabels?: boolean
  lotStyle?: LotStyle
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
        const selected = layout?.selectedPart === `lot-${i}`
        const fill = lotFill(surface, lot.colour, colourForPart(layout ?? ({} as never), `lot-${i}`))
        const text = inkOnFill(fill)
        const onClick = (event: MouseEvent<SVGGElement>) => {
          if (!interactive) return
          event.stopPropagation()
          canvas?.onSelectPart?.(`lot-${i}`, event.clientX, event.clientY)
        }

        if (angled) {
          const parcel = parcels[i]
          if (!parcel) return null
          const clipId = `lot-clip-${lot.id}`
          const labelSize = Math.max(11, Math.min(18, parcel.w * 0.16, parcel.h * 0.28))
          return (
            <g
              key={lot.id}
              className={interactive ? 'is-clickable' : undefined}
              data-part={`lot-${i}`}
              onClick={onClick}
            >
              <defs>
                <clipPath id={clipId}>
                  <polygon points={parcel.points} />
                </clipPath>
              </defs>
              <polygon
                points={parcel.points}
                fill={fill}
                stroke={selected ? COLOUR.cobalt : hairline}
                strokeWidth={selected ? 1.6 : 1}
                strokeLinejoin="miter"
              />
              {(showNumbers || showSqm) && parcel.w > 42 && parcel.h > 26 ? (
                <g clipPath={`url(#${clipId})`}>
                  {showNumbers ? (
                    <text
                      x={parcel.cx}
                      y={showSqm ? parcel.cy - 3 : parcel.cy + 4}
                      textAnchor="middle"
                      fill={text}
                      fontFamily="Hanken Grotesk, Arial, sans-serif"
                      fontSize={labelSize}
                      fontWeight="600"
                    >
                      {lot.label}
                    </text>
                  ) : null}
                  {showSqm && parcel.h > 38 ? (
                    <text
                      x={parcel.cx}
                      y={showNumbers ? parcel.cy + 14 : parcel.cy + 4}
                      textAnchor="middle"
                      fill={text}
                      fontFamily="Hanken Grotesk, Arial, sans-serif"
                      fontSize={Math.max(10, labelSize - 2)}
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
        return (
          <g
            key={lot.id}
            className={interactive ? 'is-clickable' : undefined}
            data-part={`lot-${i}`}
            onClick={onClick}
          >
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              fill={fill}
              stroke={selected ? COLOUR.cobalt : hairline}
              strokeWidth={selected ? 1.6 : 1}
            />
            {box.w > 46 && box.h > 28 && (showNumbers || showSqm) ? (
              <>
                {showNumbers ? (
                  <text
                    x={cx}
                    y={showSqm ? cy - 4 : cy + 4}
                    textAnchor="middle"
                    fill={text}
                    fontFamily="Hanken Grotesk, Arial, sans-serif"
                    fontSize="13"
                    fontWeight="600"
                  >
                    {lot.label}
                  </text>
                ) : null}
                {showSqm ? (
                  <text
                    x={cx}
                    y={showNumbers ? cy + 14 : cy + 4}
                    textAnchor="middle"
                    fill={text}
                    fontFamily="Hanken Grotesk, Arial, sans-serif"
                    fontSize="11"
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

const LEFT_WINDOWS = [
  'M16.00 215.19 L201.51 99.27 L201.51 16.00 L16.00 154.94 L16.00 215.19',
  'M16.00 315.92 L201.51 238.67 L201.51 155.40 L16.00 255.68 L16.00 315.92',
  'M16.00 416.60 L201.51 378.00 L201.51 294.73 L16.00 356.41 L16.00 416.60',
  'M16.00 517.33 L201.51 517.33 L201.51 434.06 L16.00 457.15 L16.00 517.33',
]
const RIGHT_WINDOWS = [
  'M419.02 215.19 L233.50 99.27 L233.50 16.00 L419.02 154.94 L419.02 215.19',
  'M419.02 315.92 L233.50 238.67 L233.50 155.40 L419.02 255.68 L419.02 315.92',
  'M419.02 416.60 L233.50 378.00 L233.50 294.73 L419.02 356.41 L419.02 416.60',
  'M419.02 517.33 L233.50 517.33 L233.50 434.06 L419.02 457.15 L419.02 517.33',
]

export function WindowBuilding({
  surface,
  style,
  floors,
  bays,
  mode,
}: {
  surface: Surface
  accent?: boolean
  style?: CSSProperties
  choice?: AccentChoice
  floors?: number
  bays?: number
  mode?: BuildingMode
}) {
  const canvas = useCanvas()
  const layout = canvas?.layout
  const fill = defaultPartFill(surface)
  const interactive = Boolean(canvas?.interactive)
  const floorCount = floors ?? layout?.buildingFloors ?? 4
  const buildingMode = mode ?? layout?.buildingMode ?? 'full'
  const bayCount =
    buildingMode === 'single-wing' ? 1 : (bays ?? layout?.buildingBays ?? 2)
  const outline = buildingMode === 'outline'
  const cropped = buildingMode === 'cropped'
  const stacked = buildingMode === 'stacked'
  const twin = buildingMode === 'twin-towers'
  const viewBox = cropped ? '40 40 360 420' : stacked ? '80 8 280 530' : twin ? '-10 8 460 530' : '0 0 435.02 533.33'

  const windows: { d: string; id: string; floor: number; side: 'L' | 'R' }[] = []
  for (let i = 0; i < 4; i += 1) {
    const floor = 4 - i
    if (floor > floorCount) continue
    if (buildingMode === 'single-wing' || (bayCount >= 1 && buildingMode !== 'twin-towers')) {
      windows.push({ d: LEFT_WINDOWS[i], id: `window-L${floor}`, floor, side: 'L' })
    }
    if (buildingMode !== 'single-wing' && (bayCount >= 2 || buildingMode === 'twin-towers')) {
      windows.push({ d: RIGHT_WINDOWS[i], id: `window-R${floor}`, floor, side: 'R' })
    }
  }

  const unique = windows.filter((item, index, arr) => arr.findIndex((w) => w.id === item.id) === index)

  return (
    <svg
      className="window-building"
      viewBox={viewBox}
      style={style}
      aria-hidden={!interactive}
    >
      {twin ? (
        <line x1="217" y1="20" x2="217" y2="520" stroke={fill} strokeWidth="0.8" opacity="0.35" />
      ) : null}
      {unique.map((win) => {
        const selected = layout?.selectedPart === win.id
        const painted = partFill(surface, colourForPart(layout ?? ({} as never), win.id), fill)
        const cobaltDefault = colourForPart(layout ?? ({} as never), win.id) === 'default' && win.id === 'window-R3'
        const colour = cobaltDefault ? (isLight(surface) ? COLOUR.cobalt : COLOUR.paper) : painted
        return (
          <path
            key={win.id}
            d={win.d}
            fill={outline ? 'none' : colour}
            stroke={selected ? COLOUR.cobalt : outline ? colour : 'none'}
            strokeWidth={outline || selected ? 1.4 : 0}
            className={interactive ? 'is-clickable' : undefined}
            data-part={win.id}
            onClick={(event) => {
              if (!interactive) return
              event.stopPropagation()
              canvas?.onSelectPart?.(win.id, event.clientX, event.clientY)
            }}
          />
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
}: {
  state: StageState
  surface: Surface
  uid: string
  accent?: boolean
  choice?: AccentChoice
  active?: boolean
  index?: number
}) {
  const canvas = useCanvas()
  const partId = index == null ? '' : `stage-${index}`
  const chosen = partId ? colourForPart(canvas?.layout ?? ({} as never), partId) : 'default'
  const selected = Boolean(active) || canvas?.layout.selectedPart === partId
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
  const clipId = `stripe-${uid}`
  const interactive = Boolean(canvas?.interactive)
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
      {state === 'under-way' ? (
        <>
          <defs>
            <clipPath id={clipId}>
              <path d={LOT_PATH} />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            {Array.from({ length: 10 }, (_, i) => (
              <polygon
                key={i}
                points={`${-30 + i * 28},0 ${-18 + i * 28},0 ${62 + i * 28},193 ${50 + i * 28},193`}
                fill={fill}
              />
            ))}
          </g>
          <path d={LOT_PATH} fill="none" stroke={stroke} strokeWidth="1.5" />
        </>
      ) : state === 'done' ? (
        <path d={LOT_PATH} fill={fill} />
      ) : (
        <path d={LOT_PATH} fill="none" stroke={stroke} strokeWidth="1.5" />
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
