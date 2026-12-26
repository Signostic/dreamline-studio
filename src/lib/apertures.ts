import { settingsOf } from './elementSettings'
import type {
  ArchElementKind,
  ElementPhotoRef,
  ElementSettings,
  LayoutState,
  PartColour,
  PhotoTreatment,
} from '../types'

/** The logo window, in percentages of its box. */
const WINDOW: [number, number][] = [
  [92.64, 91.69],
  [7.36, 51.56],
  [7.36, 8.31],
  [92.64, 60.39],
]

export type ApertureCell = {
  x: number
  y: number
  w: number
  h: number
  mirror: boolean
  photo: ElementPhotoRef
}

export type Backdrop = {
  id: string
  points: [number, number][]
  treatment: PhotoTreatment
  colour: PartColour
  opacity: number
}

/** Elements are drawn at this size, then scaled, so type and lines grow with the shape. */
export function elementBase(pageWidth: number): { w: number; h: number } {
  const w = Math.min(pageWidth * 0.34, 360)
  return { w, h: w * 0.92 }
}

/** Where each window sits, in percentages of the element's own box. */
export function apertureCells(kind: ArchElementKind, settings: ElementSettings): ApertureCell[] {
  if (kind === 'skewed-window') {
    return [{ x: -1.5, y: -1.5, w: 103, h: 103, mirror: false, photo: settings.photo }]
  }
  if (kind !== 'twin-windows') return []
  const cell = (100 - settings.twinGap) / 2
  const photoB = settings.samePhoto ? settings.photo : settings.photoB
  const pair = [
    { size: settings.twinSizeA, mirror: settings.twinMirrorA, photo: settings.photo, at: 0 },
    { size: settings.twinSizeB, mirror: settings.twinMirrorB, photo: photoB, at: cell + settings.twinGap },
  ]
  return pair.map((item) =>
    settings.twinLayout === 'stacked'
      ? { x: 0, y: item.at, w: item.size, h: cell, mirror: item.mirror, photo: item.photo }
      : { x: item.at, y: 100 - item.size, w: cell, h: item.size, mirror: item.mirror, photo: item.photo },
  )
}

/** Outlines, in page pixels, of every window that treats the page photo in place. */
export function backdropsFor(layout: LayoutState, page: { width: number; height: number }): Backdrop[] {
  const base = elementBase(page.width)
  return layout.elements.flatMap((layer) => {
    if (layer.hidden || (layer.kind !== 'skewed-window' && layer.kind !== 'twin-windows')) return []
    const settings = settingsOf(layer, layout)
    const turn = (layer.angle * Math.PI) / 180
    const cos = Math.cos(turn) * (layer.scale / 100)
    const sin = Math.sin(turn) * (layer.scale / 100)
    const cx = (layer.x / 100) * page.width
    const cy = (layer.y / 100) * page.height
    const tint = layout.partColours[`${layer.id}::aperture-treatment`]
    return apertureCells(layer.kind, settings).flatMap((cell, i) => {
      if (cell.photo.follow !== 'backdrop') return []
      const points = WINDOW.map(([px, py]): [number, number] => {
        const qx = ((cell.x + (cell.w * (cell.mirror ? 100 - px : px)) / 100) / 100 - 0.5) * base.w
        const qy = ((cell.y + (cell.h * py) / 100) / 100 - 0.5) * base.h
        return [cx + qx * cos - qy * sin, cy + qx * sin + qy * cos]
      })
      return [
        {
          id: `${layer.id}-${i}`,
          points,
          treatment: settings.photoTreatment,
          colour: tint && tint !== 'default' ? tint : settings.treatmentColour,
          opacity: settings.photoOpacity,
        },
      ]
    })
  })
}
