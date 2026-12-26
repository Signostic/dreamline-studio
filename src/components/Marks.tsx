import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import {
  accentColour,
  accentInk,
  COLOUR,
  ground,
  ink,
  isLight,
  logoSrc,
} from '../lib/brand'
import { formatSqm, parcelLayout, totalSqm } from '../lib/lots'
import { useCanvas } from '../lib/canvas'
import type { AccentChoice, LandLot, LotColour, StageState, Surface } from '../types'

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
  choice,
}: {
  surface: Surface
  on: boolean
  label?: string
  choice?: AccentChoice
}) {
  if (!on) return null
  return (
    <div
      className="accent-mark"
      style={{ background: accentColour(surface, choice), color: accentInk(surface) }}
    >
      {label ?? ''}
    </div>
  )
}

function lotFill(surface: Surface, colour: LotColour, accent: string): string {
  if (colour === 'cobalt') return COLOUR.cobalt
  if (colour === 'accent') return accent
  if (colour === 'basalt') return COLOUR.basalt
  if (colour === 'mist') return COLOUR.mist
  return isLight(surface) ? COLOUR.basalt : COLOUR.paper
}

export function LotMark({
  surface,
  style,
}: {
  surface: Surface
  style?: CSSProperties
}) {
  const fill = isLight(surface) ? '#14171C' : '#F4F6F8'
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
  accent,
  choice,
}: {
  surface: Surface
  style?: CSSProperties
  lots?: LandLot[]
  accent?: boolean
  choice?: AccentChoice
}) {
  if (lots && lots.length > 0) {
    return <LotGrid surface={surface} lots={lots} style={style} accent={accent} choice={choice} />
  }
  const fill = isLight(surface) ? '#14171C' : '#F4F6F8'
  return (
    <svg
      className="lot-drawing"
      viewBox="0 0 625.65 370.01"
      style={style}
      aria-hidden="true"
    >
      <path d="M363.37 97.35 L436.12 60.84 L317.39 16.00 L243.99 44.24 L363.37 97.35" fill={fill} />
      <path d="M259.72 149.39 L350.45 103.85 L231.10 49.19 L142.08 83.45 L259.72 149.39" fill={fill} />
      <path d="M127.00 216.02 L243.39 157.58 L126.30 89.51 L16.00 131.93 L127.00 216.02" fill={fill} />
      <path d="M542.69 177.12 L609.65 126.38 L450.43 66.25 L377.98 103.85 L542.69 177.12" fill={fill} />
      <path d="M309.18 354.01 L427.31 264.53 L257.98 166.07 L141.12 226.69 L309.18 354.01" fill={fill} />
      <path d="M443.39 252.34 L530.56 186.31 L365.06 110.54 L274.35 157.58 L443.39 252.34" fill="#2450E0" />
    </svg>
  )
}

export function LotGrid({
  surface,
  lots,
  style,
  accent,
  choice,
  showLabels = true,
}: {
  surface: Surface
  lots: LandLot[]
  style?: CSSProperties
  accent?: boolean
  choice?: AccentChoice
  showLabels?: boolean
}) {
  const canvas = useCanvas()
  const accentHex = accentColour(surface, choice)
  const accentOn = Boolean(accent)
  const width = 640
  const height = 400
  const boxes = parcelLayout(lots, width, height, 8)
  const interactive = Boolean(canvas?.interactive)

  return (
    <svg
      className="lot-grid"
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', ...style }}
      role="img"
      aria-label={`${lots.length} land lots, ${formatSqm(totalSqm(lots))} in all`}
    >
      {lots.map((lot, i) => {
        const box = boxes[i]
        if (!box) return null
        const selected =
          canvas?.layout.accentTarget === 'lot' && canvas.layout.accentIndex === i
        const fill = lotFill(
          surface,
          lot.colour === 'default' && accentOn && selected ? 'accent' : lot.colour,
          accentHex,
        )
        return (
          <g
            key={lot.id}
            className={interactive ? 'is-clickable' : undefined}
            onClick={(event: MouseEvent<SVGGElement>) => {
              if (!interactive) return
              event.stopPropagation()
              canvas?.onLotClick?.(i)
              canvas?.onAccentTarget?.('lot', i)
            }}
          >
            <rect
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              fill={fill}
              stroke={selected ? accentHex : isLight(surface) ? COLOUR.paper : COLOUR.basalt}
              strokeWidth={selected ? 6 : 3}
            />
            {showLabels && box.w > 54 && box.h > 36 ? (
              <>
                <text
                  x={box.x + 10}
                  y={box.y + 22}
                  fill={fill === COLOUR.paper || fill === COLOUR.mist || fill === COLOUR.lamp ? COLOUR.basalt : COLOUR.white}
                  fontFamily="Hanken Grotesk, Arial, sans-serif"
                  fontSize="16"
                  fontWeight="600"
                >
                  {lot.label}
                </text>
                <text
                  x={box.x + 10}
                  y={box.y + 42}
                  fill={fill === COLOUR.paper || fill === COLOUR.mist || fill === COLOUR.lamp ? COLOUR.basalt : COLOUR.mist}
                  fontFamily="Hanken Grotesk, Arial, sans-serif"
                  fontSize="13"
                >
                  {formatSqm(lot.sqm)}
                </text>
              </>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}

const BUILDING_WINDOWS = [
  'M16.00 215.19 L201.51 99.27 L201.51 16.00 L16.00 154.94 L16.00 215.19',
  'M16.00 315.92 L201.51 238.67 L201.51 155.40 L16.00 255.68 L16.00 315.92',
  'M16.00 416.60 L201.51 378.00 L201.51 294.73 L16.00 356.41 L16.00 416.60',
  'M16.00 517.33 L201.51 517.33 L201.51 434.06 L16.00 457.15 L16.00 517.33',
  'M419.02 215.19 L233.50 99.27 L233.50 16.00 L419.02 154.94 L419.02 215.19',
  'M419.02 315.92 L233.50 238.67 L233.50 155.40 L419.02 255.68 L419.02 315.92',
  'M419.02 416.60 L233.50 378.00 L233.50 294.73 L419.02 356.41 L419.02 416.60',
  'M419.02 517.33 L233.50 517.33 L233.50 434.06 L419.02 457.15 L419.02 517.33',
]

export function WindowBuilding({
  surface,
  accent,
  style,
  choice,
  floors,
  bays,
}: {
  surface: Surface
  accent: boolean
  style?: CSSProperties
  choice?: AccentChoice
  floors?: number
  bays?: number
}) {
  const canvas = useCanvas()
  const fill = surface === 'cobalt' || surface === 'basalt' ? '#F4F6F8' : '#14171C'
  const cobalt = isLight(surface) ? '#2450E0' : '#F4F6F8'
  const accentHex = accentColour(surface, choice)
  const interactive = Boolean(canvas?.interactive)
  const targetIndex =
    canvas?.layout.accentTarget === 'window' || canvas?.layout.accentTarget === 'auto'
      ? canvas.layout.accentIndex
      : 5
  const floorCount = floors ?? canvas?.layout.buildingFloors ?? 4
  const bayCount = bays ?? canvas?.layout.buildingBays ?? 2
  const visible = BUILDING_WINDOWS.filter((_, i) => {
    const bay = i < 4 ? 0 : 1
    const floor = i % 4
    return bay < bayCount && floor < floorCount
  })

  return (
    <svg
      className="window-building"
      viewBox="0 0 435.02 533.33"
      style={style}
      aria-hidden={!interactive}
    >
      {BUILDING_WINDOWS.map((d, i) => {
        const bay = i < 4 ? 0 : 1
        const floor = i % 4
        if (bay >= bayCount || floor >= floorCount) return null
        const lit = accent && i === targetIndex
        const defaultCobalt = !accent && i === 5
        return (
          <path
            key={d}
            d={d}
            fill={lit ? accentHex : defaultCobalt ? cobalt : fill}
            className={interactive ? 'is-clickable' : undefined}
            onClick={(event) => {
              if (!interactive) return
              event.stopPropagation()
              canvas?.onAccentTarget?.('window', i)
            }}
          />
        )
      })}
      {visible.length === 0 ? <path d={BUILDING_WINDOWS[0]} fill={fill} /> : null}
    </svg>
  )
}

const LOT_PATH = 'M201.51 176.53 L16.00 99.27 L16.00 16.00 L201.51 116.28 Z'

export function ProgressLot({
  state,
  surface,
  uid,
  accent,
  choice,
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
  const accentHex = accentColour(surface, choice)
  const stroke = active && accent ? accentHex : surface === 'basalt' ? '#F4F6F8' : '#2450E0'
  const fill = active && accent ? accentHex : surface === 'basalt' ? '#F4F6F8' : '#2450E0'
  const clipId = `stripe-${uid}`
  const interactive = Boolean(canvas?.interactive)
  return (
    <svg
      className={`progress-lot${interactive ? ' is-clickable' : ''}`}
      viewBox="0 0 217.51 192.53"
      aria-hidden={!interactive}
      onClick={(event) => {
        if (!interactive || index == null) return
        event.stopPropagation()
        canvas?.onAccentTarget?.('stage', index)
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
            {Array.from({ length: 14 }, (_, i) => (
              <polygon
                key={i}
                points={`${-30 + i * 22},0 ${-16 + i * 22},0 ${70 + i * 22},193 ${56 + i * 22},193`}
                fill={fill}
              />
            ))}
          </g>
          <path d={LOT_PATH} fill="none" stroke={stroke} strokeWidth="6" />
        </>
      ) : state === 'done' ? (
        <path d={LOT_PATH} fill={fill} />
      ) : (
        <path d={LOT_PATH} fill="none" stroke={stroke} strokeWidth="6" />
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
