import type { LibraryPhoto, PhotoState } from '../types'
import { assetUrl } from '../lib/asset'

export const EVENING_PHOTOS: LibraryPhoto[] = [
  {
    id: 'aerial',
    name: 'Sky Gardens, aerial at dusk',
    src: assetUrl('/system/photos/evening/sky-gardens-evening-aerial.webp'),
    skyGardens: true,
    custom: false,
  },
  {
    id: 'front',
    name: 'Sky Gardens, street front at dusk',
    src: assetUrl('/system/photos/evening/sky-gardens-evening-front.webp'),
    skyGardens: true,
    custom: false,
  },
  {
    id: 'entry',
    name: 'Sky Gardens, entry at dusk',
    src: assetUrl('/system/photos/evening/sky-gardens-evening-entry.webp'),
    skyGardens: true,
    custom: false,
  },
  {
    id: 'balcony',
    name: 'Sky Gardens, balcony at dusk',
    src: assetUrl('/system/photos/evening/sky-gardens-evening-balcony.webp'),
    skyGardens: true,
    custom: false,
  },
  {
    id: 'living',
    name: 'Sky Gardens, living room at dusk',
    src: assetUrl('/system/photos/evening/sky-gardens-evening-living.webp'),
    skyGardens: true,
    custom: false,
  },
  {
    id: 'kitchen',
    name: 'Sky Gardens, kitchen at dusk',
    src: assetUrl('/system/photos/evening/sky-gardens-evening-kitchen.webp'),
    skyGardens: true,
    custom: false,
  },
]

export function photoFromLibrary(item: LibraryPhoto): PhotoState {
  return {
    src: item.src,
    name: item.name,
    focalX: 50,
    focalY: 50,
    zoom: 100,
    custom: item.custom,
    skyGardens: item.skyGardens,
  }
}

const DEFAULT_PHOTO_IDS = ['front', 'balcony', 'aerial', 'entry'] as const

export function photosFromIds(ids: string[], count: number): PhotoState[] {
  const picks = ids
    .map((id) => EVENING_PHOTOS.find((photo) => photo.id === id))
    .filter((photo): photo is LibraryPhoto => Boolean(photo))
  const fallback = DEFAULT_PHOTO_IDS.map(
    (id) => EVENING_PHOTOS.find((photo) => photo.id === id) ?? EVENING_PHOTOS[0],
  )
  const source = picks.length ? picks : fallback
  return Array.from({ length: Math.max(count, 1) }, (_, i) =>
    photoFromLibrary(source[i % source.length]),
  )
}

export function defaultPhotos(count: number): PhotoState[] {
  return photosFromIds([...DEFAULT_PHOTO_IDS], count)
}

export async function isMostlyGrey(src: string): Promise<boolean> {
  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.src = src
  await img.decode()
  const canvas = document.createElement('canvas')
  const w = 48
  const h = 48
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return false
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h).data
  let sat = 0
  const n = data.length / 4
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255
    const g = data[i + 1] / 255
    const b = data[i + 2] / 255
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    sat += max === 0 ? 0 : (max - min) / max
  }
  return sat / n < 0.08
}
