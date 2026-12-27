import { colourHex, contrast, inkFor } from '../data/brandKit'
import { COLOUR } from './brand'
import type { Block } from '../types'

export type QrColours = { code: string; corners: string; /** Empty when the page shows through. */ ground: string; on: string }

/** What a code is drawn in. `third` is its ground, or 'none' to let the page show through. */
export function qrColours(block: Block, on: string): QrColours {
  const ground = block.third === 'none' ? '' : colourHex(block.third, COLOUR.white)
  const code = colourHex(block.colour, ground ? inkFor(ground) : inkFor(on))
  return { code, corners: colourHex(block.second, code), ground, on: ground || on }
}

/** Phones need the code well clear of its ground. This is a good deal more than the least they can manage. */
const CLEAR = 3.5

/** What could stop a phone from reading it, the worst first. */
export function qrTrouble({ code, corners, on }: QrColours, overPhoto: boolean): { level: 'fix' | 'look'; message: string } | undefined {
  const least = Math.min(contrast(code, on), contrast(corners, on))
  if (least < CLEAR) return { level: 'fix', message: `The QR code is too close to its ground to scan. Contrast is ${least.toFixed(1)} to 1, and it needs ${CLEAR}.` }
  if (overPhoto) return { level: 'look', message: 'The QR code sits on a picture with nothing behind it, so a phone may not read it. Give it a ground colour.' }
  if (contrast(code, COLOUR.white) < contrast(on, COLOUR.white)) return { level: 'look', message: 'The QR code is light on dark. Most phones read that, some older ones do not. Test it on two.' }
  return undefined
}

/** A photo right behind a clear code. */
export const overPhoto = (block: Block, blocks: Block[]) => block.third === 'none' && (() => {
  const [x, y] = [block.x + block.w / 2, block.y + block.h / 2]
  const under = blocks.filter((item) => item.id !== block.id && !item.hidden && (item.z ?? 0) <= (block.z ?? 0) && ['photo', 'panel', 'motif'].includes(item.kind) && x > item.x && x < item.x + item.w && y > item.y && y < item.y + item.h)
  return under.at(-1)?.kind === 'photo' || under.at(-1)?.kind === 'motif'
})()
