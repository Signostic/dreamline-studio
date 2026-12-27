import { both, leadItem } from '../lib/leads'
import type { CSSProperties, MouseEvent } from 'react'
import { colourHex } from '../data/brandKit'
import { COLOUR, ground, ink, isLight } from '../lib/brand'
import { useCanvas } from '../lib/canvas'
import { toneOn } from '../lib/tone'
import { hairline } from '../templates/kit'
import { formatNumber, niceScale, type SeriesPoint } from '../lib/series'
import type { Surface } from '../types'

const FONT = "'Hanken Grotesk', Arial, sans-serif"

type ChartProps = {
  points: SeriesPoint[]
  surface: Surface
  /** Size of the labels in pixels. Values are set a little larger. */
  type: number
  /** Which mark leads. The rest stay quiet so one reading stands out. */
  lead?: number
  leadColour?: string
  restColour?: string
  onPart?: (id: 'chart-lead' | 'chart-rest', event: MouseEvent) => void
  style?: CSSProperties
}

function useTones(surface: Surface, leadColour?: string, restColour?: string) {
  const light = isLight(surface)
  const own = toneOn(useCanvas()?.layout.tone, ground(surface))
  return {
    lead: leadColour ?? (own ? colourHex(own) : light ? COLOUR.cobalt : COLOUR.lamp),
    rest: restColour ?? (light ? COLOUR.basalt : COLOUR.mist),
    ink: ink(surface),
    line: hairline(surface),
  }
}

export function leadIndex(points: SeriesPoint[]): number {
  return points.reduce((best, point, i) => (point.value > points[best].value ? i : best), 0)
}

export function BarRows({ points, surface, type, lead = leadIndex(points), leadColour, restColour, onPart, style }: ChartProps) {
  const tone = useTones(surface, leadColour, restColour)
  const max = Math.max(...points.map((point) => point.value), 1)
  const digits = Math.max(...points.map((point) => point.text.length), 1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', fontFamily: FONT, color: tone.ink, minHeight: 0, ...style }}>
      {points.map((point, i) => (
        <div
          key={i}
          {...leadItem(i, lead)}
          style={{
            flex: '1 1 0',
            maxHeight: type * 8,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: type * 0.45,
            borderTop: `1px solid ${tone.line}`,
            minHeight: 0,
          }}
        >
          <span style={{ fontSize: type, lineHeight: 1.25, fontWeight: 500 }}>{point.label}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: type * 0.7 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                data-bar={i}
                data-fill={both(tone.lead, tone.rest)}
                className={onPart ? 'is-clickable' : undefined}
                onClick={(event) => onPart?.(i === lead ? 'chart-lead' : 'chart-rest', event)}
                style={{
                  width: `${Math.max(0.6, (Math.max(0, point.value) / max) * 100)}%`,
                  height: type * 1.7,
                  background: i === lead ? tone.lead : tone.rest,
                }}
              />
            </div>
            <span
              className="t-title"
              style={{ width: `${digits * 0.66}em`, fontSize: type * 1.7, lineHeight: 1, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}
            >
              {point.text}
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

export function LineChart({
  points,
  surface,
  type,
  lead = points.length - 1,
  leadColour,
  restColour,
  onPart,
  width,
  height,
  style,
}: ChartProps & { width: number; height: number }) {
  const tone = useTones(surface, leadColour, restColour)
  if (points.length === 0) return null
  const { top, ticks } = niceScale(Math.max(...points.map((point) => point.value)))
  const left = Math.max(...ticks.map((tick) => formatNumber(tick).length)) * type * 0.6 + type * 0.9
  const box = { left, right: width - type * 2.2, top: type * 2.4, bottom: height - type * 2.2 }
  const x = (i: number) => (points.length === 1 ? (box.left + box.right) / 2 : box.left + ((box.right - box.left) * i) / (points.length - 1))
  const y = (value: number) => box.bottom - ((box.bottom - box.top) * Math.max(0, value)) / top
  const end = points[Math.min(Math.max(lead, 0), points.length - 1)]
  const at = points.indexOf(end)
  /** Keeps the first and last labels inside the chart. */
  const half = (label: string) => Math.min(width / 2, label.length * type * 0.3)
  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', width, height, fontFamily: FONT, ...style }} role="img" aria-label={points.map((point) => `${point.label} ${point.text}`).join(', ')}>
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={box.left} x2={width} y1={y(tick)} y2={y(tick)} stroke={tone.line} strokeWidth={tick === 0 ? 1.5 : 0.75} />
          <text x={box.left - type * 0.7} y={y(tick)} dy="0.35em" textAnchor="end" fontSize={type} fill={tone.ink} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatNumber(tick)}
          </text>
        </g>
      ))}
      <polyline
        points={points.map((point, i) => `${x(i).toFixed(1)},${y(point.value).toFixed(1)}`).join(' ')}
        fill="none"
        stroke={tone.lead}
        strokeWidth={Math.max(2.5, type * 0.24)}
        strokeLinejoin="miter"
      />
      {points.map((point, i) => {
        const s = type * (i === at ? 0.9 : 0.6)
        return (
          <g key={i}>
            <rect data-point={i} className={onPart ? 'is-clickable' : undefined} onClick={(event) => onPart?.(i === at ? 'chart-lead' : 'chart-rest', event)} x={x(i) - s / 2} y={y(point.value) - s / 2} width={s} height={s} fill={i === at ? tone.lead : tone.rest} />
            <text x={Math.min(Math.max(x(i), half(point.label)), width - half(point.label))} y={height - type * 0.4} textAnchor="middle" fontSize={type} fontWeight={i === at ? 700 : 400} fill={tone.ink}>
              {point.label}
            </text>
          </g>
        )
      })}
      <text x={Math.min(x(at), width - type)} y={y(end.value) - type} textAnchor={at === points.length - 1 ? 'end' : 'middle'} fontSize={type * 1.7} fontWeight={700} fontFamily="'Red Hat Display', Arial, sans-serif" fill={tone.ink}>
        {end.text}
      </text>
    </svg>
  )
}

/** One bar split into shares of the whole, each named beside its own block. */
export function ShareStack({ points, surface, type, lead = leadIndex(points), leadColour, style }: ChartProps) {
  const tone = useTones(surface, leadColour)
  const total = points.reduce((sum, point) => sum + Math.max(0, point.value), 0) || 1
  const fills = [tone.lead, tone.rest, COLOUR.steel, isLight(surface) ? COLOUR.mist : COLOUR.paper]
  let quiet = 0
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minHeight: 0, color: tone.ink, fontFamily: FONT, ...style }}>
      {points.map((point, i) => {
        const share = Math.max(0, point.value) / total
        const fill = i === lead ? fills[0] : fills[1 + (quiet++ % 3)]
        return (
          <div key={i} {...leadItem(i, lead)} style={{ flex: `${Math.max(share, 0.04)} 1 0`, minHeight: type * 3, display: 'flex', gap: type * 1.4 }}>
            <div data-share={i} data-fill={both(fills[0], fills[1])} style={{ width: '38%', background: fill, flex: '0 0 auto' }} />
            <div style={{ flex: 1, borderTop: `1px solid ${tone.line}`, paddingTop: type * 0.6, minWidth: 0 }}>
              <div className="t-title" style={{ fontSize: type * 2.6, lineHeight: 1 }}>{point.text}</div>
              <div style={{ fontSize: type, marginTop: type * 0.4, lineHeight: 1.35 }}>
                {point.label}, {Math.round(share * 100)}%
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
