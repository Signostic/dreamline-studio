import { mm } from '../lib/brand'
import type { SizeSpec } from '../types'

const social = (
  id: string,
  label: string,
  width: number,
  height: number,
): SizeSpec => ({ id, label, width, height, medium: 'social' })

const print = (
  id: string,
  label: string,
  widthMm: number,
  heightMm: number,
): SizeSpec => ({
  id,
  label,
  width: mm(widthMm),
  height: mm(heightMm),
  widthMm,
  heightMm,
  medium: 'print',
})

export const SQ = social('square', 'Square 1080 × 1080', 1080, 1080)
export const PT = social('portrait', 'Portrait 1080 × 1350', 1080, 1350)
export const PT34 = social('portrait-34', 'Tall post 1080 × 1440', 1080, 1440)
export const STORY = social('story', 'Story 1080 × 1920', 1080, 1920)
export const LI = social('linkedin', 'LinkedIn 1200 × 627', 1200, 627)
export const LI_COVER = social('linkedin-cover', 'LinkedIn cover 1584 × 396', 1584, 396)
export const A4P = print('a4-portrait', 'A4 portrait', 210, 297)
export const A4L = print('a4-landscape', 'A4 landscape', 297, 210)
export const SPREAD = print('a4-spread', 'A4 landscape spread', 420, 297)
export const DL = print('dl', 'DL 210 × 99 mm', 210, 99)
export const A5 = print('a5', 'A5 portrait', 148, 210)
export const A3 = print('a3', 'A3 portrait', 297, 420)
export const SIGN: SizeSpec = {
  id: 'sign',
  label: 'Site sign 1800 × 600',
  width: 1800,
  height: 600,
  widthMm: 476,
  heightMm: 159,
  medium: 'print',
}
