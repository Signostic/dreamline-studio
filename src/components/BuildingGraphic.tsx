import type { CSSProperties, MouseEvent } from 'react'
import { accentColour, COLOUR, isLight } from '../lib/brand'
import { BUILDING_WINDOWS } from '../lib/building'
import { useCanvas } from '../lib/canvas'
import type { AccentChoice, BuildingStyle, GraphicCorner, Surface } from '../types'

function paneFill(
  surface: Surface,
  lit: boolean,
  accent: boolean,
  accentHex: string,
  defaultCobalt: boolean,
): string {
  if (lit && accent) return accentHex
  if (defaultCobalt) return isLight(surface) ? COLOUR.cobalt : COLOUR.paper
  return surface === 'cobalt' || surface === 'basalt' ? COLOUR.paper : COLOUR.basalt
}

function strokeColour(surface: Surface): string {
  return surface === 'cobalt' || surface === 'basalt' ? COLOUR.paper : COLOUR.basalt
}

export function BuildingGraphic({
  surface,
  accent,
  style,
  choice,
  floors,
  bays,
  mode,
  corner,
}: {
  surface: Surface
  accent: boolean
  style?: CSSProperties
  choice?: AccentChoice
  floors?: number
  bays?: number
  mode?: BuildingStyle
  corner?: GraphicCorner
}) {
  const canvas = useCanvas()
  const buildingStyle = mode ?? canvas?.layout.buildingStyle ?? 'full'
  const accentHex = accentColour(surface, choice)
  const interactive = Boolean(canvas?.interactive)
  const floorCount = floors ?? canvas?.layout.buildingFloors ?? 4
  const bayCount = bays ?? canvas?.layout.buildingBays ?? 2
  const litParts = canvas?.layout.litParts ?? [5]
  const fill = surface === 'cobalt' || surface === 'basalt' ? COLOUR.paper : COLOUR.basalt
  const stroke = strokeColour(surface)

  const isLit = (id: number, fallbackCobalt: boolean) => {
    if (accent) return litParts.includes(id)
    return fallbackCobalt
  }

  const onPart = (event: MouseEvent, id: number) => {
    if (!interactive) return
    event.stopPropagation()
    canvas?.onLitPart?.(id)
    canvas?.onAccentTarget?.('window', id)
  }

  if (buildingStyle === 'stacked') {
    return (
      <StackedStoreys
        surface={surface}
        accent={accent}
        accentHex={accentHex}
        floors={floorCount}
        litParts={litParts}
        interactive={interactive}
        onPart={onPart}
        style={style}
      />
    )
  }

  if (buildingStyle === 'twin-towers') {
    return (
      <TwinTowers
        surface={surface}
        accent={accent}
        accentHex={accentHex}
        floors={floorCount}
        litParts={litParts}
        interactive={interactive}
        onPart={onPart}
        fill={fill}
        stroke={stroke}
        style={style}
      />
    )
  }

  if (buildingStyle === 'single-wing') {
    return (
      <SingleWing
        surface={surface}
        accent={accent}
        accentHex={accentHex}
        floors={floorCount}
        litParts={litParts}
        interactive={interactive}
        onPart={onPart}
        fill={fill}
        stroke={stroke}
        style={style}
      />
    )
  }

  const outline = buildingStyle === 'outline'
  const cropped = buildingStyle === 'cropped'
  const visible = BUILDING_WINDOWS.filter((_, i) => {
    const bay = i < 4 ? 0 : 1
    const floor = i % 4
    return bay < bayCount && floor < floorCount
  })

  const svg = (
    <svg
      className="window-building"
      viewBox="0 0 435.02 533.33"
      style={
        cropped
          ? {
              position: 'absolute',
              width: '188%',
              height: '188%',
              ...(corner === 'upper-left'
                ? { top: '-28%', left: '-34%' }
                : corner === 'upper-right'
                  ? { top: '-28%', right: '-34%' }
                  : corner === 'lower-left'
                    ? { bottom: '-40%', left: '-34%' }
                    : { bottom: '-40%', right: '-34%' }),
            }
          : { width: '100%', height: '100%', ...style }
      }
      aria-hidden={!interactive}
    >
      {BUILDING_WINDOWS.map((d, i) => {
        const bay = i < 4 ? 0 : 1
        const floor = i % 4
        if (bay >= bayCount || floor >= floorCount) return null
        const lit = isLit(i, !accent && i === 5)
        const fillColour = paneFill(surface, lit, accent, accentHex, !accent && i === 5)
        return (
          <path
            key={d}
            d={d}
            fill={outline && !lit ? 'none' : fillColour}
            stroke={outline ? (lit && accent ? accentHex : stroke) : 'none'}
            strokeWidth={outline ? 10 : 0}
            className={interactive ? 'is-clickable' : undefined}
            onClick={(event) => onPart(event, i)}
          />
        )
      })}
      {visible.length === 0 ? <path d={BUILDING_WINDOWS[0]} fill={fill} /> : null}
    </svg>
  )

  if (!cropped) return svg

  return (
    <div
      className="building-crop"
      style={{
        ...style,
        position: style?.position ?? 'relative',
        overflow: 'hidden',
      }}
    >
      {svg}
    </div>
  )
}

function StackedStoreys({
  surface,
  accent,
  accentHex,
  floors,
  litParts,
  interactive,
  onPart,
  style,
}: {
  surface: Surface
  accent: boolean
  accentHex: string
  floors: number
  litParts: number[]
  interactive: boolean
  onPart: (event: MouseEvent, id: number) => void
  style?: CSSProperties
}) {
  const fill = surface === 'cobalt' || surface === 'basalt' ? COLOUR.paper : COLOUR.basalt
  const gap = 10
  const band = (420 - gap * (floors - 1)) / floors
  const slope = 36

  return (
    <svg
      className="window-building"
      viewBox="0 0 420 460"
      style={{ width: '100%', height: '100%', ...style }}
      aria-hidden={!interactive}
    >
      {Array.from({ length: floors }, (_, i) => {
        const y = 16 + i * (band + gap)
        const lit = accent ? litParts.includes(i) : i === 1
        const colour = lit && accent ? accentHex : !accent && i === 1 ? COLOUR.cobalt : fill
        const points = `18,${y + slope} 402,${y} 402,${y + band} 18,${y + band + slope}`
        return (
          <polygon
            key={i}
            points={points}
            fill={colour}
            className={interactive ? 'is-clickable' : undefined}
            onClick={(event) => onPart(event, i)}
          />
        )
      })}
    </svg>
  )
}

function SingleWing({
  surface,
  accent,
  accentHex,
  floors,
  litParts,
  interactive,
  onPart,
  fill,
  stroke,
  style,
}: {
  surface: Surface
  accent: boolean
  accentHex: string
  floors: number
  litParts: number[]
  interactive: boolean
  onPart: (event: MouseEvent, id: number) => void
  fill: string
  stroke: string
  style?: CSSProperties
}) {
  void surface
  void stroke
  return (
    <svg
      className="window-building"
      viewBox="0 0 230 533.33"
      style={{ width: '100%', height: '100%', ...style }}
      aria-hidden={!interactive}
    >
      {BUILDING_WINDOWS.slice(0, 4).map((d, i) => {
        if (i >= floors) return null
        const lit = accent ? litParts.includes(i) : i === 1
        const colour = paneFill(surface, lit, accent, accentHex, !accent && i === 1)
        return (
          <path
            key={d}
            d={d}
            fill={colour}
            className={interactive ? 'is-clickable' : undefined}
            onClick={(event) => onPart(event, i)}
          />
        )
      })}
      {floors === 0 ? <path d={BUILDING_WINDOWS[0]} fill={fill} /> : null}
    </svg>
  )
}

function TwinTowers({
  surface,
  accent,
  accentHex,
  floors,
  litParts,
  interactive,
  onPart,
  fill,
  stroke,
  style,
}: {
  surface: Surface
  accent: boolean
  accentHex: string
  floors: number
  litParts: number[]
  interactive: boolean
  onPart: (event: MouseEvent, id: number) => void
  fill: string
  stroke: string
  style?: CSSProperties
}) {
  void fill
  void stroke
  const towers = [
    { x: 6, y: 58, scale: 0.86 },
    { x: 214, y: 8, scale: 0.96 },
  ]

  return (
    <svg
      className="window-building"
      viewBox="0 0 430 540"
      style={{ width: '100%', height: '100%', ...style }}
      aria-hidden={!interactive}
    >
      {towers.map((tower, towerIndex) => (
        <g key={towerIndex} transform={`translate(${tower.x} ${tower.y}) scale(${tower.scale})`}>
          {BUILDING_WINDOWS.slice(0, 4).map((d, floor) => {
            if (floor >= floors) return null
            const id = towerIndex * Math.min(floors, 4) + floor
            const lit = accent ? litParts.includes(id) : towerIndex === 1 && floor === 1
            const colour = paneFill(
              surface,
              lit,
              accent,
              accentHex,
              !accent && towerIndex === 1 && floor === 1,
            )
            return (
              <path
                key={`${towerIndex}-${d}`}
                d={d}
                fill={colour}
                className={interactive ? 'is-clickable' : undefined}
                onClick={(event) => onPart(event, id)}
              />
            )
          })}
        </g>
      ))}
    </svg>
  )
}
