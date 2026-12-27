import type { CSSProperties, ReactNode } from 'react'
import { Logo } from '../components/Marks'
import { colourHex } from '../data/brandKit'
import { toneOn } from '../lib/tone'
import { PhotoFrame } from '../components/PhotoFrame'
import { COLOUR, ground, ink, isLight, pt, windowClip } from '../lib/brand'
import { CopyBlock, EditableText, slotAttr, useCanvas, useTextAlign, useTypeScale } from '../lib/canvas'
import type { LayoutState, PhotoState, SizeSpec, StudioDoc, Surface, TemplateDef, Tone } from '../types'

export type Pan = (slot: number, x: number, y: number) => void

export type CanvasProps = {
  template: TemplateDef
  size: SizeSpec
  doc: StudioDoc
  interactive?: boolean
  onPan?: Pan
}

export const WINDOW_RATIO = 192.53 / 217.51

export function photoAt(doc: StudioDoc, index: number): PhotoState {
  return doc.photos[index] ?? doc.photos[0]
}

export function copyOf(doc: StudioDoc, key: string, fallback = ''): string {
  return doc.copy[key] ?? fallback
}

export function unit(size: SizeSpec): number {
  return size.medium === 'social' ? (size.scale ?? size.width / 1080) : 1
}

export function pad(size: SizeSpec): number {
  // A spread is two pages wide, so its margin follows one page.
  if (size.edge) return size.edge
  const page = size.width > size.height * 1.3 ? size.height : size.width
  return size.medium === 'print' ? Math.round(page * 0.07) : Math.round(64 * unit(size))
}

/** Social sizes are set in pixels on a 1080 canvas, print sizes in points. */
export function typeSize(size: SizeSpec, socialPx: number, printPt: number): number {
  return size.medium === 'social' ? socialPx * unit(size) : pt(printPt) * (size.scale ?? 1)
}

type TextProps = {
  children: ReactNode
  size: number
  color: string
  weight?: number
  style?: CSSProperties
  copyKey?: string
  slot?: string
}

function Text({ children, size, color, weight, style, copyKey, slot, kind }: TextProps & { kind: 'title' | 'body' }) {
  const scale = useTypeScale()
  const align = useTextAlign()
  const title = kind === 'title'
  return (
    <div
      className={title ? 't-title' : 't-body'}
      {...slotAttr(copyKey, slot ?? (title ? 'headline' : 'body'))}
      style={{ fontSize: size * scale, color, fontWeight: weight, lineHeight: title ? 1.05 : 1.45, textAlign: align, ...style }}
    >
      {typeof children === 'string' ? (
        <EditableText value={children} copyKey={copyKey} multiline />
      ) : (
        <CopyBlock>{children}</CopyBlock>
      )}
    </div>
  )
}

export function Title(props: TextProps) {
  return <Text kind="title" {...props} />
}

export function Body(props: TextProps) {
  return <Text kind="body" weight={400} {...props} />
}

export function maskStyle(
  anchor: LayoutState['maskAnchor'],
  widthPct: number,
  canvasW: number,
  canvasH: number,
  bleed = false,
): CSSProperties {
  const w = (widthPct / 100) * canvasW
  const h = w * WINDOW_RATIO
  const side = bleed ? -w * 0.11 : canvasW * 0.04
  const top = canvasH * (bleed ? 0.06 : 0.08)
  const bottom = canvasH * (bleed ? 0.08 : 0.1)
  const map: Record<string, CSSProperties> = {
    'upper-left': { top, left: side },
    'upper-right': { top, right: side },
    'lower-left': { bottom, left: side },
    'lower-right': { bottom, right: side },
    centre: { top: (canvasH - h) / 2, left: (canvasW - w) / 2 },
    left: { top: canvasH * 0.2, left: side },
    right: { top: canvasH * 0.2, right: side },
  }
  return { position: 'absolute', width: w, height: h, ...map[anchor] }
}

export function Photo({
  doc,
  slot,
  interactive,
  onPan,
  clip,
  style,
}: {
  doc: StudioDoc
  slot: number
  interactive?: boolean
  onPan?: Pan
  clip?: string
  style?: CSSProperties
}) {
  return (
    <PhotoFrame
      photo={photoAt(doc, slot)}
      clipPath={clip}
      interactive={interactive}
      slot={slot}
      onPan={interactive && onPan ? (x, y) => onPan(slot, x, y) : undefined}
      style={style}
    />
  )
}

export function WindowPhoto({
  mirror,
  width,
  ...props
}: {
  doc: StudioDoc
  slot: number
  interactive?: boolean
  onPan?: Pan
  mirror?: boolean
  width: number | string
}) {
  return (
    <Photo
      {...props}
      clip={windowClip(Boolean(mirror))}
      style={{ width, aspectRatio: '217.51 / 192.53', height: 'auto', flex: '0 0 auto' }}
    />
  )
}

export function Mark({ template, doc, size, scale = 1 }: { template: TemplateDef; doc: StudioDoc; size: SizeSpec; scale?: number }) {
  const canvas = useCanvas()
  if (!doc.layout.showLogo) return null
  if (template.logo === 'svg') {
    return <Logo surface={doc.surface} height={(size.medium === 'social' ? 40 * unit(size) : 32) * scale} />
  }
  if (template.logo === 'name') {
    return (
      <Body size={typeSize(size, 30, 12)} color={ink(doc.surface)} weight={600} copyKey="name">
        {copyOf(doc, 'name', canvas?.brand?.companyName || 'Dreamline Developments')}
      </Body>
    )
  }
  return null
}

/** Thin rules carry the grid. A strong rule marks the one block that leads. */
export function Rule({ surface, strong, style }: { surface: Surface; strong?: boolean; style?: CSSProperties }) {
  const tone = useCanvas()?.layout.tone
  return (
    <div
      style={{
        height: strong ? 4 : 1,
        flex: '0 0 auto',
        background: strong ? leadColour(surface, tone) : hairline(surface),
        ...style,
      }}
    />
  )
}

export function hairline(surface: Surface): string {
  return isLight(surface) ? COLOUR.steel : 'rgba(255, 255, 255, 0.45)'
}

/** The colour that leads on a ground: the page accent where it shows, or Cobalt on light and Lamp on dark. */
export function leadColour(surface: Surface, tone?: Tone): string {
  const own = toneOn(tone, ground(surface))
  if (own) return colourHex(own)
  if (isLight(surface)) return COLOUR.cobalt
  return surface === 'basalt' ? COLOUR.lightBlue : COLOUR.white
}

/** A page with even margins, a heading at the top and content that fills what is left. */
export function Page({
  size,
  surface,
  report,
  children,
  style,
}: {
  size: SizeSpec
  surface: Surface
  report?: boolean
  children: ReactNode
  style?: CSSProperties
}) {
  const p = pad(size)
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: ground(surface),
        padding: p,
        paddingTop: report ? p + 40 : p,
        display: 'flex',
        flexDirection: 'column',
        ...style,
      }}
    >
      {children}
    </div>
  )
}
