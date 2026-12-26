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
import { angledParcelLayout, formatM2, formatSqm, parcelLayout, totalSqm } from '../lib/lots'
import { useCanvas } from '../lib/canvas'
import { BuildingGraphic } from './BuildingGraphic'
import type { AccentChoice, LandLot, LotColour, LotStyle, StageState, Surface } from '../types'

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

function lotLabelInk(fill: string): { label: string; meta: string } {
  if (fill === COLOUR.paper || fill === COLOUR.mist || fill === COLOUR.lamp) {
    return { label: COLOUR.basalt, meta: COLOUR.basalt }
  }
  return { label: COLOUR.white, meta: COLOUR.mist }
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
    return (
      <LotGrid
        surface={surface}
        lots={lots}
        style={style}
        accent={accent}
        choice={choice}
        lotStyle={lotStyle}
      />
    )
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
  const accentHex = accentColour(surface, choice)
  const accentOn = Boolean(accent)
  const width = 640
  const height = 400
  const mode = lotStyle ?? canvas?.layout.lotStyle ?? 'angled'
  const boxes = parcelLayout(lots, width, height, 8)
  const angled = angledParcelLayout(lots, width, height, 10)
  const interactive = Boolean(canvas?.interactive)
  const stroke = isLight(surface) ? COLOUR.paper : COLOUR.basalt

  return (
    <svg
      className="lot-grid"
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: '100%', height: 'auto', ...style }}
      role="img"
      aria-label={`${lots.length} land lots, ${formatSqm(totalSqm(lots))} in all`}
    >
      {lots.map((lot, i) => {
        const selected =
          canvas?.layout.accentTarget === 'lot' && canvas.layout.accentIndex === i
        const resolvedFill = lotFill(
          surface,
          lot.colour !== 'default' ? lot.colour : accentOn && selected ? 'accent' : 'default',
          accentHex,
        )
        const ink = lotLabelInk(resolvedFill)
        const onClick = (event: MouseEvent<SVGGElement>) => {
          if (!interactive) return
          event.stopPropagation()
          canvas?.onLotClick?.(i)
          canvas?.onAccentTarget?.('lot', i)
        }

        if (mode === 'angled') {
          const parcel = angled[i]
          if (!parcel) return null
          const show = showLabels && parcel.w > 42 && parcel.h > 26
          const labelSize = Math.max(11, Math.min(20, parcel.w * 0.16, parcel.h * 0.28))
          const metaSize = Math.max(10, Math.min(15, labelSize - 3))
          const clipId = `lot-clip-${lot.id}`
          return (
            <g
              key={lot.id}
              className={interactive ? 'is-clickable' : undefined}
              onClick={onClick}
            >
              <defs>
                <clipPath id={clipId}>
                  <polygon points={parcel.points} />
                </clipPath>
              </defs>
              <polygon
                className="lot-parcel"
                points={parcel.points}
                fill={resolvedFill}
                stroke={selected ? accentHex : stroke}
                strokeWidth={selected ? 5 : 2.5}
                strokeLinejoin="miter"
              />
              {show ? (
                <g clipPath={`url(#${clipId})`}>
                  <text
                    x={parcel.cx}
                    y={parcel.cy - 3}
                    textAnchor="middle"
                    fill={ink.label}
                    fontFamily="Hanken Grotesk, Arial, sans-serif"
                    fontSize={labelSize}
                    fontWeight="600"
                  >
                    {lot.label}
                  </text>
                  {parcel.h > 38 ? (
                    <text
                      x={parcel.cx}
                      y={parcel.cy + metaSize + 3}
                      textAnchor="middle"
                      fill={ink.meta}
                      fontFamily="Hanken Grotesk, Arial, sans-serif"
                      fontSize={metaSize}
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
        const show = showLabels && box.w > 54 && box.h > 36
        return (
          <g
            key={lot.id}
            className={interactive ? 'is-clickable' : undefined}
            onClick={onClick}
          >
            <rect
              className="lot-parcel"
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              fill={resolvedFill}
              stroke={selected ? accentHex : stroke}
              strokeWidth={selected ? 6 : 3}
            />
            {show ? (
              <>
                <text
                  x={box.x + 10}
                  y={box.y + 22}
                  fill={ink.label}
                  fontFamily="Hanken Grotesk, Arial, sans-serif"
                  fontSize="16"
                  fontWeight="600"
                >
                  {lot.label}
                </text>
                <text
                  x={box.x + 10}
                  y={box.y + 42}
                  fill={ink.meta}
                  fontFamily="Hanken Grotesk, Arial, sans-serif"
                  fontSize="13"
                >
                  {formatM2(lot.sqm)}
                </text>
              </>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}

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
  return (
    <BuildingGraphic
      surface={surface}
      accent={accent}
      style={style}
      choice={choice}
      floors={floors}
      bays={bays}
    />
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
