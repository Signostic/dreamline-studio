import { createContext, useContext } from 'react'
import { HEAD, liveShapes, type LiveArgs } from '../lib/live'

/** How far through its round a drawing in the studio is. Pages always hold the first moment. */
export const LiveClock = createContext(0)

/** One still moment of a moving background. A film reads the numbers on it and draws the rest. */
export function LiveArt({ args, fade }: { args: LiveArgs; fade?: number }) {
  const { w, h } = args
  const t = useContext(LiveClock)
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} data-live={JSON.stringify(args)} role={args.text ? 'img' : undefined} aria-label={args.text} aria-hidden={args.text ? undefined : 'true'}
      style={{ display: 'block', overflow: 'hidden', transform: args.mirror ? 'scaleX(-1)' : undefined, opacity: fade && fade < 100 ? fade / 100 : undefined }}>
      {liveShapes(args, t).map((shape, i) => ('text' in shape
        ? <text key={i} transform={`translate(${shape.x} ${shape.y})${shape.rot ? ` rotate(${(shape.rot * 180) / Math.PI})` : ''}`} fontFamily={HEAD} fontWeight={shape.weight} fontSize={shape.size} fill={shape.fill} opacity={shape.a} style={{ letterSpacing: 0 }}>{shape.text}</text>
        : <path key={i} d={shape.d} fill={shape.fill ?? 'none'} stroke={shape.stroke} strokeWidth={shape.sw} opacity={shape.a} strokeMiterlimit={4} />))}
    </svg>
  )
}
