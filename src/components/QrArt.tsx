import { qrCode } from '../lib/qr'
import type { QrColours } from '../lib/qrLook'

/** A QR code. The three big corner squares can take a colour of their own. */
export function QrArt({ text, w, h, colours }: { text: string; w: number; h: number; colours: QrColours }) {
  const cells = qrCode(text)
  if (!cells) return <div style={{ width: w, height: h, background: '#fff', color: '#14171C', padding: 8 }}>This link is too long for a code.</div>
  const n = cells.length
  const corner = (x: number, y: number) => (x < 7 && (y < 7 || y >= n - 7)) || (x >= n - 7 && y < 7)
  const draw = (corners: boolean) => cells.flatMap((row, y) => row.map((dark, x) => (dark && corner(x, y) === corners ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${n + 8} ${n + 8}`} shapeRendering="crispEdges" aria-hidden="true">
      {colours.ground ? <rect width={n + 8} height={n + 8} fill={colours.ground} /> : null}
      <path fill={colours.code} d={draw(false)} />
      <path fill={colours.corners} d={draw(true)} />
    </svg>
  )
}
