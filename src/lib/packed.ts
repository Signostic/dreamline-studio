import type { Motion } from '../types'
import { pathFrom, recipeOf, type PathRecipe, type Piece, type Scene, type ScenePart } from './scene'

/** A page written out so it can be stored in a file and drawn again somewhere else. */
type PackedPiece = Record<string, unknown> & { type: Piece['type']; clips: number[] }
export type PackedPage = { width: number; height: number; ground: string; parts: ScenePart[]; clips: PathRecipe[]; images: string[]; pieces: PackedPiece[]; motion?: Motion; words: string[] }

const tidy = (n: number) => Math.round(n * 1000) / 1000
const sizeOf = (image: CanvasImageSource): [number, number] =>
  image instanceof HTMLImageElement ? [image.naturalWidth, image.naturalHeight] : image instanceof HTMLCanvasElement ? [image.width, image.height] : [0, 0]

/** Photos are stored as pictures, and everything else as shapes and words, so the page stays sharp and small. */
function picture(image: CanvasImageSource, w: number, h: number, photo: boolean): string {
  const [iw, ih] = sizeOf(image)
  // A drawing such as the logo has no size of its own, so it is kept well above the size it is shown.
  const k = photo ? Math.min(1, 1800 / Math.max(iw, ih)) : Math.min(3, 1800 / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round((photo ? iw : w) * k))
  canvas.height = Math.max(1, Math.round((photo ? ih : h) * k))
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return photo ? canvas.toDataURL('image/webp', 0.84) : canvas.toDataURL('image/png')
}

export function pack(scene: Scene, motion: Motion | undefined): PackedPage {
  const clips: PathRecipe[] = []
  const at = new Map<string, number>()
  const images: string[] = []
  const clipOf = (path: Path2D) => {
    const recipe = recipeOf(path)
    const key = JSON.stringify(recipe)
    if (!at.has(key)) { at.set(key, clips.length); clips.push(recipe) }
    return at.get(key)!
  }
  const words = new Map<string, string[]>()
  const pieces = scene.pieces.map((piece): PackedPiece => {
    const base = { ...piece, x: tidy(piece.x), y: tidy(piece.y), w: tidy(piece.w), h: tidy(piece.h), clips: piece.clips.map(clipOf) }
    if (piece.type === 'text') words.set(piece.part, [...(words.get(piece.part) ?? []), piece.text])
    if (piece.type === 'path') {
      const m = piece.matrix
      return { ...base, path: recipeOf(piece.path), matrix: [m.a, m.b, m.c, m.d, m.e, m.f].map((n) => Math.round(n * 1e5) / 1e5) } as PackedPiece
    }
    if (piece.type === 'image') return { ...base, image: images.push(picture(piece.image, piece.w, piece.h, piece.photo)) - 1 } as PackedPiece
    return base as PackedPiece
  })
  return { width: scene.width, height: scene.height, ground: scene.ground, parts: scene.parts, clips, images, pieces, motion, words: [...words.values()].map((list) => list.join(' ')) }
}

export async function unpack(page: PackedPage): Promise<Scene> {
  const clips = page.clips.map(pathFrom)
  const images = await Promise.all(page.images.map(async (src) => { const image = new Image(); image.src = src; await image.decode(); return image }))
  const pieces = page.pieces.map((piece) => ({
    ...piece,
    clips: piece.clips.map((i) => clips[i]),
    ...(piece.type === 'path' ? { path: pathFrom(piece.path as PathRecipe), matrix: new DOMMatrix(piece.matrix as number[]) } : {}),
    ...(piece.type === 'image' ? { image: images[piece.image as number] } : {}),
  }) as unknown as Piece)
  return { width: page.width, height: page.height, ground: page.ground, pieces, parts: page.parts }
}
