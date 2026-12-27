import type { SizeSpec } from '../types'

/** Parts hidden by a profile picture or cropped on a phone, as shares of the page: x, y, width, height. */
const COVERED: Record<string, [number, number, number, number][]> = {
  'linkedin-cover': [[0, 0.42, 0.24, 0.58]],
  'linkedin-company': [[0, 0.42, 0.18, 0.58]],
  'x-header': [[0, 0.62, 0.2, 0.38]],
  'facebook-cover': [[0, 0, 0.16, 1], [0.84, 0, 0.16, 1]],
}

/** Margins, columns and the parts of a post that apps cover or crop. Never exported. */
export function Guides({ size }: { size: SizeSpec }) {
  const { width: w, height: h } = size
  const margin = Math.min(w, h) * 0.07
  const columns = w > h * 1.2 ? 12 : 6
  const gap = 20
  const column = (w - margin * 2 - gap * (columns - 1)) / columns
  const story = size.id === 'story'
  const crop = size.medium === 'social' && w <= 1080 && !story && w / h > 0.76 ? (w - h * 0.75) / 2 : 0
  const covered = COVERED[size.id] ?? []
  const strong = Math.max(w, h) / 500
  return (
    <svg className="guides" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {Array.from({ length: columns }, (_, i) => (
        <rect key={i} x={margin + i * (column + gap)} y={margin} width={column} height={h - margin * 2} fill="#2450e0" opacity="0.08" />
      ))}
      <rect x={margin} y={margin} width={w - margin * 2} height={h - margin * 2} fill="none" stroke="#2450e0" strokeWidth={strong} />
      {size.id.includes('spread') ? <line x1={w / 2} x2={w / 2} y1="0" y2={h} stroke="#c93312" strokeWidth={strong} strokeDasharray="12 8" /> : null}
      {(story ? [[0, 0, w, 250], [0, h - 340, w, 340]] : crop > 0 ? [[0, 0, crop, h], [w - crop, 0, crop, h]] : covered.map(([x, y, width, height]) => [x * w, y * h, width * w, height * h])).map(([x, y, width, height], i) => (
        <rect key={i} x={x} y={y} width={width} height={height} fill="#c93312" opacity="0.28" />
      ))}
    </svg>
  )
}

export function guideNote(size: SizeSpec): string {
  if (size.id === 'story') return 'Red: covered by the account name and the reply bar'
  if (size.id === 'facebook-cover') return 'Red: cropped on phones'
  if (COVERED[size.id]) return 'Red: covered by the profile picture'
  if (size.medium === 'social' && size.width <= 1080 && size.width / size.height > 0.76) return 'Red: cropped in the 3:4 profile grid'
  return size.id.includes('spread') ? 'Margins, columns and the fold' : 'Margins and columns'
}
