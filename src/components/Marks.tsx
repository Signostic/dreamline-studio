import type { CSSProperties, ReactNode } from 'react'
import {
  accentColour,
  accentInk,
  ground,
  ink,
  logoSrc,
  windowGraphic,
} from '../lib/brand'
import type { Surface } from '../types'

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
}: {
  surface: Surface
  on: boolean
  label?: string
}) {
  if (!on) return null
  return (
    <div
      className="accent-mark"
      style={{ background: accentColour(surface), color: accentInk(surface) }}
    >
      {label ?? ''}
    </div>
  )
}

export function LotMark({
  surface,
  style,
}: {
  surface: Surface
  style?: CSSProperties
}) {
  const fill = surface === 'paper' || surface === 'mist' || surface === 'white' ? '#14171C' : '#F4F6F8'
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
}: {
  surface: Surface
  style?: CSSProperties
}) {
  const fill = surface === 'paper' || surface === 'mist' || surface === 'white' ? '#14171C' : '#F4F6F8'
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

export function WindowBuilding({
  surface,
  accent,
  style,
}: {
  surface: Surface
  accent: boolean
  style?: CSSProperties
}) {
  if (surface === 'cobalt' && accent) {
    return (
      <img
        className="window-building"
        src={windowGraphic(surface, accent)}
        alt=""
        style={style}
      />
    )
  }
  const fill = surface === 'cobalt' || surface === 'basalt' ? '#F4F6F8' : '#14171C'
  const cobalt = surface === 'paper' || surface === 'mist' || surface === 'white' ? '#2450E0' : '#F4F6F8'
  return (
    <svg className="window-building" viewBox="0 0 435.02 533.33" style={style} aria-hidden="true">
      <path d="M16.00 215.19 L201.51 99.27 L201.51 16.00 L16.00 154.94 L16.00 215.19" fill={fill} />
      <path d="M16.00 315.92 L201.51 238.67 L201.51 155.40 L16.00 255.68 L16.00 315.92" fill={fill} />
      <path d="M16.00 416.60 L201.51 378.00 L201.51 294.73 L16.00 356.41 L16.00 416.60" fill={fill} />
      <path d="M16.00 517.33 L201.51 517.33 L201.51 434.06 L16.00 457.15 L16.00 517.33" fill={fill} />
      <path d="M419.02 215.19 L233.50 99.27 L233.50 16.00 L419.02 154.94 L419.02 215.19" fill={fill} />
      <path d="M419.02 315.92 L233.50 238.67 L233.50 155.40 L419.02 255.68 L419.02 315.92" fill={cobalt} />
      <path d="M419.02 416.60 L233.50 378.00 L233.50 294.73 L419.02 356.41 L419.02 416.60" fill={fill} />
      <path d="M419.02 517.33 L233.50 517.33 L233.50 434.06 L419.02 457.15 L419.02 517.33" fill={fill} />
    </svg>
  )
}

const LOT_PATH = 'M201.51 176.53 L16.00 99.27 L16.00 16.00 L201.51 116.28 Z'

export function ProgressLot({
  state,
  surface,
  uid,
}: {
  state: 'done' | 'under-way' | 'to-come'
  surface: Surface
  uid: string
}) {
  const stroke = surface === 'basalt' ? '#F4F6F8' : '#2450E0'
  const fill = surface === 'basalt' ? '#F4F6F8' : '#2450E0'
  const clipId = `stripe-${uid}`
  return (
    <svg className="progress-lot" viewBox="0 0 217.51 192.53" aria-hidden="true">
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
