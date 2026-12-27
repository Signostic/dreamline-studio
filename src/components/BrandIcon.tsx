import { brandIcon } from '../data/brandIcons'

/** One icon, drawn the same way on the page and in every list. */
export function BrandIcon({ id, size = 22, w = size, h = size, colour = 'currentColor' }: { id?: string; size?: number; w?: number; h?: number; colour?: string }) {
  return (
    <svg width={w} height={h} viewBox="0 0 24 24" fill="none" stroke={colour} strokeWidth={1.8} strokeLinecap="square" aria-hidden="true">
      <path d={brandIcon(id).d} />
    </svg>
  )
}
