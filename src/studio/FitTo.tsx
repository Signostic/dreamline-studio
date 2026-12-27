import { useEffect, useState } from 'react'
import { placesOn, type Place } from '../lib/snap'
import type { Block, SizeSpec } from '../types'

/** Sizes the part to match a photo or a set of words, corner to corner. */
export function FitTo({ block, size, onFit }: { block: Block; size: SizeSpec; onFit: (box: Partial<Block>) => void }) {
  const [places, setPlaces] = useState<Place[]>([])
  const read = () => setPlaces(placesOn(document.querySelector<HTMLElement>('.stage .artboard'), [block.id]).filter((p) => p.kind !== 'part').filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i).slice(0, 8))
  // The page draws first, then its photos and words can be measured.
  useEffect(() => { const timer = window.setTimeout(read, 60); return () => window.clearTimeout(timer) }, [block.id, block.x, block.y, size.id])
  const fit = (place: Place) => {
    const now = placesOn(document.querySelector<HTMLElement>('.stage .artboard'), [block.id]).find((p) => p.id === place.id) ?? place
    const x = now.kind === 'text' ? 1.5 : 0
    const y = (x * size.width) / size.height
    onFit({ x: now.l - x, y: now.t - y, w: now.r - now.l + x * 2, h: now.b - now.t + y * 2 })
  }
  if (block.kind === 'text') return null
  return (
    <div className="field fit-to">
      <span className="label">Match the size of</span>
      <div className="reset-group">
        <button type="button" onClick={() => onFit({ x: 0, y: 0, w: 100, h: 100 })}>Whole page</button>
        {places.map((place) => <button key={place.id} type="button" onClick={() => fit(place)}>{place.kind === 'photo' ? place.label : `“${place.label}”`}</button>)}
      </div>
      <p className="hint">Dragging also snaps to the corners of photos and words. Hold Alt to turn that off.</p>
    </div>
  )
}
