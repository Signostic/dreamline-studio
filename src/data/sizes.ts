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

export const SQ = social('square', 'Square post 1080 × 1080', 1080, 1080)
export const PT = social('portrait', 'Portrait post 1080 × 1350', 1080, 1350)
export const PT34 = social('portrait-34', 'Tall post 1080 × 1440', 1080, 1440)
export const STORY = social('story', 'Story or reel 1080 × 1920', 1080, 1920)
export const LI = social('linkedin', 'Link post 1200 × 627', 1200, 627)
export const WIDE = social('wide', 'Wide post 1280 × 720', 1280, 720)
export const LI_COVER = social('linkedin-cover', 'LinkedIn profile banner 1584 × 396', 1584, 396)
export const LI_COMPANY = social('linkedin-company', 'LinkedIn company cover 2100 × 350', 2100, 350)
export const FB_COVER = social('facebook-cover', 'Facebook page cover 1200 × 444', 1200, 444)
export const FB_EVENT = social('facebook-event', 'Facebook event cover 1200 × 628', 1200, 628)
export const X_HEADER = social('x-header', 'X header 1500 × 500', 1500, 500)

/** Where a social picture goes, and the sizes that suit it, best first. */
export const PLACES: { id: string; app: string; label: string; sizes: string[] }[] = [
  { id: 'instagram-post', app: 'Instagram', label: 'Instagram post', sizes: ['portrait', 'portrait-34', 'square'] },
  { id: 'instagram-story', app: 'Instagram', label: 'Instagram story or reel', sizes: ['story'] },
  { id: 'facebook-post', app: 'Facebook', label: 'Facebook post', sizes: ['portrait', 'square', 'linkedin'] },
  { id: 'facebook-story', app: 'Facebook', label: 'Facebook story', sizes: ['story'] },
  { id: 'facebook-cover', app: 'Facebook', label: 'Facebook page cover', sizes: ['facebook-cover'] },
  { id: 'facebook-event', app: 'Facebook', label: 'Facebook event cover', sizes: ['facebook-event'] },
  { id: 'linkedin-post', app: 'LinkedIn', label: 'LinkedIn post', sizes: ['linkedin', 'square', 'portrait', 'wide'] },
  { id: 'linkedin-profile', app: 'LinkedIn', label: 'LinkedIn profile banner', sizes: ['linkedin-cover'] },
  { id: 'linkedin-company', app: 'LinkedIn', label: 'LinkedIn company cover', sizes: ['linkedin-company'] },
  { id: 'x-post', app: 'X', label: 'X post', sizes: ['wide', 'square'] },
  { id: 'x-header', app: 'X', label: 'X header', sizes: ['x-header'] },
  { id: 'youtube', app: 'YouTube', label: 'YouTube thumbnail', sizes: ['wide'] },
  { id: 'tiktok', app: 'TikTok', label: 'TikTok video', sizes: ['story'] },
]

/** Short enough to sit under a small picture. */
const SHORT: Record<string, string> = {
  square: 'Feed post, any app',
  portrait: 'Instagram or Facebook post',
  'portrait-34': 'Instagram post, tall',
  story: 'Story, reel or TikTok',
  linkedin: 'LinkedIn or Facebook link',
  wide: 'X, LinkedIn or YouTube',
  'linkedin-cover': 'LinkedIn profile banner',
  'linkedin-company': 'LinkedIn company cover',
  'facebook-cover': 'Facebook page cover',
  'facebook-event': 'Facebook event cover',
  'x-header': 'X profile header',
}
export const shortPlace = (size: SizeSpec): string => SHORT[size.id] ?? ''
/** Every spot a size suits, for the note beside the page. */
export const placesFor = (size: SizeSpec): string => {
  const names = PLACES.filter((place) => place.sizes.includes(size.id)).map((place) => place.label)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}` : (names[0] ?? '')
}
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
