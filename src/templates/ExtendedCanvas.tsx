import type { CSSProperties } from 'react'
import { PhotoFrame } from '../components/PhotoFrame'
import { ArchGraphic, cornerSafeArea } from '../components/ArchElements'
import { Logo, LotDrawing, LotMark, ProgressLot } from '../components/Marks'
import { EditableText, slotAttr, useCanvas, useTextAlign, useTypeScale } from '../lib/canvas'
import { accentIsOn, COLOUR, ground, ink, mutedInk, pt, windowClip } from '../lib/brand'
import { formatM2, totalSqm } from '../lib/lots'
import { HeroNumber } from '../components/HeroNumber'
import { colourForPart, partFill } from '../lib/parts'
import type { LayoutState, PhotoState, SizeSpec, StudioDoc, Surface, TemplateDef } from '../types'

type Props = {
  template: TemplateDef
  size: SizeSpec
  doc: StudioDoc
  interactive?: boolean
  onPan?: (slot: number, x: number, y: number) => void
}

const WINDOW_RATIO = 192.53 / 217.51

function copy(doc: StudioDoc, key: string, fallback = ''): string {
  return doc.copy[key] ?? fallback
}

function distinctLines(doc: StudioDoc, keys: string[], title = ''): string[] {
  const seen = new Set(title.trim() ? [title.trim()] : [])
  const lines: string[] = []
  for (const key of keys) {
    const value = copy(doc, key).trim()
    if (!value || seen.has(value)) continue
    seen.add(value)
    lines.push(value)
  }
  return lines
}

function teaserLines(doc: StudioDoc): string[] {
  const title = copy(doc, 'title', copy(doc, 'heading', copy(doc, 'project')))
  return distinctLines(doc, ['line', 'caption', 'body', 'contact', 'web'], title)
}

function photoAt(doc: StudioDoc, index: number): PhotoState {
  return doc.photos[index] ?? doc.photos[0]
}

function unit(size: SizeSpec): number {
  return size.medium === 'social' ? size.width / 1080 : 1
}

function pad(size: SizeSpec): number {
  return size.medium === 'print' ? Math.round(size.width * 0.07) : Math.round(56 * unit(size))
}

function titleSize(size: SizeSpec, socialPx: number, printPt: number): number {
  return size.medium === 'social' ? socialPx * unit(size) : pt(printPt)
}

function bodySize(size: SizeSpec, socialPx: number, printPt: number): number {
  return size.medium === 'social' ? socialPx * unit(size) : pt(printPt)
}

function Title({
  children,
  size,
  color,
  style,
  copyKey,
  slot,
}: {
  children: string
  size: number
  color: string
  style?: CSSProperties
  copyKey?: string
  slot?: string
}) {
  const scale = useTypeScale()
  const align = useTextAlign()
  return (
    <div className="t-title" {...slotAttr(copyKey, slot ?? 'headline')} style={{ fontSize: size * scale, color, lineHeight: 1.05, textAlign: align, ...style }}>
      <EditableText value={children} copyKey={copyKey} multiline />
    </div>
  )
}

function Body({
  children,
  size,
  color,
  weight = 400,
  style,
  copyKey,
  slot,
}: {
  children: string
  size: number
  color: string
  weight?: number
  style?: CSSProperties
  copyKey?: string
  slot?: string
}) {
  const scale = useTypeScale()
  const align = useTextAlign()
  return (
    <div
      className="t-body"
      {...slotAttr(copyKey, slot ?? 'body')}
      style={{
        fontSize: size * scale,
        color,
        fontWeight: weight,
        lineHeight: 1.45,
        whiteSpace: 'pre-line',
        textAlign: align,
        ...style,
      }}
    >
      <EditableText value={children} copyKey={copyKey} multiline />
    </div>
  )
}

function maskStyle(
  anchor: LayoutState['maskAnchor'],
  widthPct: number,
  canvasW: number,
  canvasH: number,
): CSSProperties {
  const w = (widthPct / 100) * canvasW
  const h = w * WINDOW_RATIO
  const map: Record<string, CSSProperties> = {
    'upper-left': { top: canvasH * 0.08, left: canvasW * 0.04 },
    'upper-right': { top: canvasH * 0.08, right: canvasW * 0.04 },
    'lower-left': { bottom: canvasH * 0.1, left: canvasW * 0.04 },
    'lower-right': { bottom: canvasH * 0.1, right: canvasW * 0.04 },
    centre: { top: (canvasH - h) / 2, left: (canvasW - w) / 2 },
    left: { top: canvasH * 0.22, left: canvasW * 0.04 },
    right: { top: canvasH * 0.22, right: canvasW * 0.04 },
  }
  return { position: 'absolute', width: w, height: h, ...map[anchor] }
}

function Photo({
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
  onPan?: (slot: number, x: number, y: number) => void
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

function WindowPhoto({
  doc,
  slot,
  interactive,
  onPan,
  mirror,
  width,
}: {
  doc: StudioDoc
  slot: number
  interactive?: boolean
  onPan?: (slot: number, x: number, y: number) => void
  mirror?: boolean
  width: number | string
}) {
  return (
    <Photo
      doc={doc}
      slot={slot}
      interactive={interactive}
      onPan={onPan}
      clip={windowClip(Boolean(mirror))}
      style={{
        width,
        aspectRatio: '217.51 / 192.53',
        height: 'auto',
        flex: '0 0 auto',
      }}
    />
  )
}

function JoinBite({
  surface,
  photoFirst,
  vertical,
  photoW,
  photoH,
}: {
  surface: Surface
  photoFirst: boolean
  vertical: boolean
  photoW: number
  photoH: number
}) {
  const biteW = Math.min(
    Math.min(photoW, photoH) * 0.42,
    (vertical ? photoW : photoH) * 0.34,
    260,
  )
  const biteH = biteW * WINDOW_RATIO
  return (
    <div
      style={{
        position: 'absolute',
        width: biteW,
        height: biteH,
        background: ground(surface),
        clipPath: windowClip(!photoFirst),
        ...(vertical
          ? {
              top: (photoH - biteH) / 2,
              [photoFirst ? 'right' : 'left']: -biteW * 0.18,
            }
          : {
              left: (photoW - biteW) / 2,
              [photoFirst ? 'bottom' : 'top']: -biteH * 0.18,
            }),
      }}
    />
  )
}

function Mark({ template, doc, size }: { template: TemplateDef; doc: StudioDoc; size: SizeSpec }) {
  const canvas = useCanvas()
  if (!doc.layout.showLogo) return null
  if (template.logo === 'svg') {
    return <Logo surface={doc.surface} height={size.medium === 'social' ? 32 * unit(size) : 28} />
  }
  if (template.logo === 'name') {
    return (
      <Body size={bodySize(size, 28, 11)} color={ink(doc.surface)} weight={600}>
        {copy(doc, 'name', canvas?.brand?.companyName || 'Dreamline Developments')}
      </Body>
    )
  }
  return null
}

export function ExtendedCanvas({ template, size, doc, interactive, onPan }: Props) {
  const family = template.recipe?.family
  const surface = doc.surface
  const layout = doc.layout
  const p = pad(size)
  const topPad = template.category === 'report' ? p + 28 : p
  const inkColour = ink(surface)
  const canvas = useCanvas()

  if (family === 'window-reveal') {
    const panel = template.recipe?.panel ?? 'bottom'
    const sidePanel = panel === 'left' || panel === 'right'
    const title = copy(
      doc,
      'title',
      copy(doc, 'heading', copy(doc, 'belief', copy(doc, 'mainLine', copy(doc, 'project')))),
    )
    const lines = distinctLines(doc, ['line', 'body', 'caption', 'descriptor', 'contact'], title)
    return (
      <>
        <Photo doc={doc} slot={0} style={{ position: 'absolute', inset: 0 }} />
        <div style={{ position: 'absolute', inset: 0, background: '#14171c', opacity: 0.28 }} />
        <div style={maskStyle(layout.maskAnchor, layout.maskWidth, size.width, size.height)}>
          <Photo
            doc={doc}
            slot={0}
            interactive={interactive}
            onPan={onPan}
            clip={windowClip(layout.maskMirror)}
            style={{ width: '100%', height: '100%' }}
          />
        </div>
        <div
          style={{
            position: 'absolute',
            background: ground(surface),
            padding: p * 0.45,
            ...(sidePanel
              ? {
                  top: p,
                  bottom: p,
                  left: panel === 'left' ? p : undefined,
                  right: panel === 'right' ? p : undefined,
                  width: '38%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                }
              : {
                  left: p,
                  right: p,
                  top: panel === 'top' ? p : undefined,
                  bottom: panel === 'top' ? undefined : p,
                }),
          }}
        >
          <Title size={titleSize(size, sidePanel ? 48 : 72, 28)} color={inkColour}>
            {title}
          </Title>
          {lines.map((line, i) => (
            <Body
              key={`${line}-${i}`}
              size={bodySize(size, 28, 12)}
              color={i === 0 ? inkColour : mutedInk(surface)}
              style={{ marginTop: i === 0 ? 12 : 8 }}
            >
              {line}
            </Body>
          ))}
          <div style={{ marginTop: 16 }}>
            <Mark template={template} doc={doc} size={size} />
          </div>
        </div>
      </>
    )
  }

  if (family === 'dusk-split' || family === 'teaser' || family === 'quote-edge' || family === 'chapter') {
    const side = layout.photoSide
    const vertical = side === 'left' || side === 'right'
    const photoFirst = side !== 'bottom' && side !== 'right'
    const share = (layout.splitRatio || template.recipe?.photoShare || 62) / 100
    const photoW = vertical ? size.width * share : size.width
    const photoH = vertical ? size.height : size.height * share
    return (
      <>
        <div
          style={{
            position: 'absolute',
            overflow: 'hidden',
            ...(vertical
              ? {
                  top: 0,
                  bottom: 0,
                  left: photoFirst ? 0 : `${(1 - share) * 100}%`,
                  width: `${share * 100}%`,
                }
              : {
                  left: 0,
                  right: 0,
                  top: photoFirst ? 0 : `${(1 - share) * 100}%`,
                  height: `${share * 100}%`,
                }),
          }}
        >
          <Photo
            doc={doc}
            slot={0}
            interactive={interactive}
            onPan={onPan}
            style={{ width: '100%', height: '100%' }}
          />
          {layout.join === 'window' ? (
            <JoinBite
              surface={surface}
              photoFirst={photoFirst}
              vertical={vertical}
              photoW={photoW}
              photoH={photoH}
            />
          ) : null}
        </div>
        <div
          style={{
            position: 'absolute',
            background: ground(surface),
            color: inkColour,
            padding: p * 0.7,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: layout.textPos === 'bottom' ? 'flex-end' : 'space-between',
            ...(vertical
              ? {
                  top: 0,
                  bottom: 0,
                  left: photoFirst ? `${share * 100}%` : 0,
                  width: `${(1 - share) * 100}%`,
                }
              : {
                  left: 0,
                  right: 0,
                  top: photoFirst ? `${share * 100}%` : 0,
                  height: `${(1 - share) * 100}%`,
                }),
          }}
        >
          <div>
            <Title size={titleSize(size, family === 'quote-edge' ? 54 : 64, 28)} color={inkColour}>
              {copy(doc, 'title', copy(doc, 'heading', copy(doc, 'project')))}
            </Title>
            {teaserLines(doc).map((line, i) => (
              <Body
                key={`${line}-${i}`}
                size={bodySize(size, i === 0 ? 28 : 24, i === 0 ? 13 : 12)}
                color={i === 0 ? inkColour : mutedInk(surface)}
                style={{ marginTop: i === 0 ? 12 : 8 }}
              >
                {line}
              </Body>
            ))}
          </div>
          <Mark template={template} doc={doc} size={size} />
        </div>
      </>
    )
  }

  if (family === 'twin-window' || family === 'compare-photos') {
    const stacked = family === 'twin-window' && size.height > size.width
    const masked = family === 'twin-window'
    const innerW = size.width - p * 2
    const gapPx = ((layout.gap || 4) / 100) * innerW
    const reserved = p * 2 + titleSize(size, 52, 24) * 2.2 + bodySize(size, 24, 11) * 4 + 88
    const maxPhotoH = stacked ? Math.max(120, (size.height - reserved) / 2) : size.height * 0.62
    const photoW = stacked
      ? Math.min(innerW * 0.92, maxPhotoH / WINDOW_RATIO)
      : Math.min((innerW - gapPx) / 2, maxPhotoH / WINDOW_RATIO)
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Title size={titleSize(size, 52, 24)} color={inkColour}>
          {copy(doc, 'title', copy(doc, 'heading'))}
        </Title>
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: stacked ? 'column' : 'row',
            justifyContent: 'center',
            alignItems: stacked ? 'center' : 'stretch',
            gap: `${layout.gap || 4}%`,
            minHeight: 0,
          }}
        >
          {[0, 1].map((slot) => (
            <div
              key={slot}
              style={{
                flex: stacked ? undefined : 1,
                width: stacked ? photoW : undefined,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                minWidth: 0,
              }}
            >
              {masked ? (
                <WindowPhoto
                  doc={doc}
                  slot={slot}
                  interactive={interactive}
                  onPan={onPan}
                  mirror={slot === 1}
                  width="100%"
                />
              ) : (
                <Photo
                  doc={doc}
                  slot={slot}
                  interactive={interactive}
                  onPan={onPan}
                  style={{ width: '100%', flex: 1, minHeight: 0 }}
                />
              )}
              <Body size={bodySize(size, 24, 11)} color={inkColour} style={{ marginTop: 8 }}>
                {copy(doc, slot === 0 ? 'captionA' : 'captionB')}
              </Body>
            </div>
          ))}
        </div>
        <Mark template={template} doc={doc} size={size} />
      </div>
    )
  }

  if (family === 'stat' || family === 'hero-stat') {
    const align = layout.figurePos === 'centre' ? 'center' : layout.figurePos === 'right' ? 'flex-end' : 'flex-start'
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: align }}>
            <HeroNumber
              value={copy(doc, 'figure')}
              unit={copy(doc, 'figureUnit')}
              surface={surface}
              size={size.medium === 'social' ? 180 : 168}
              colour={layout.giantColour}
            />
            <Title size={titleSize(size, 48, 22)} color={inkColour} copyKey="finding" slot="subhead" style={{ marginTop: 12, maxWidth: '86%' }}>
              {copy(doc, 'finding')}
            </Title>
            <Body size={bodySize(size, 28, 13)} color={inkColour} style={{ marginTop: 16, maxWidth: '86%' }}>
              {copy(doc, 'credit', copy(doc, 'body'))}
            </Body>
          </div>
          {template.logo !== 'none' ? (
            <div style={{ paddingTop: 16 }}>
              <Mark template={template} doc={doc} size={size} />
            </div>
          ) : null}
        </div>
        {template.photoSlots > 0 ? (
          <Photo
            doc={doc}
            slot={0}
            interactive={interactive}
            onPan={onPan}
            style={{ width: '100%', height: `${layout.splitRatio || 28}%` }}
          />
        ) : null}
      </div>
    )
  }

  if (family === 'belief-stack') {
    const grounds: Surface[] = ['paper', 'mist', 'cobalt', 'basalt', 'paper']
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
        {Array.from({ length: layout.beliefCount }, (_, i) => {
          const g = grounds[i % grounds.length]
          return (
            <div
              key={i}
              style={{
                flex: 1,
                background: ground(g),
                padding: `${14 * unit(size)}px ${p}px`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <Title size={titleSize(size, 42, 18)} color={ink(g)} copyKey={`belief${i + 1}`}>
                {copy(doc, `belief${i + 1}`)}
              </Title>
              <Body size={bodySize(size, 24, 12)} color={ink(g)} style={{ marginTop: 4 }} copyKey={`beliefLine${i + 1}`}>
                {copy(doc, `beliefLine${i + 1}`)}
              </Body>
              {i === layout.beliefCount - 1 ? (
                <div style={{ marginTop: 16 }}>
                  <Mark template={template} doc={doc} size={size} />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    )
  }

  if (family === 'lot-divider') {
    const photoLeft = layout.photoSide !== 'right'
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Title size={titleSize(size, 52, 26)} color={inkColour}>
          {copy(doc, 'title', copy(doc, 'heading'))}
        </Title>
        <div style={{ flex: 1, display: 'flex', gap: 20, minHeight: 0, flexDirection: photoLeft ? 'row' : 'row-reverse' }}>
          {template.photoSlots > 0 && layout.photoOn ? (
            <Photo
              doc={doc}
              slot={0}
              interactive={interactive}
              onPan={onPan}
              style={{ width: '46%', height: '100%' }}
            />
          ) : null}
          {layout.drawing ? (
            <LotDrawing
              surface={surface}
              lots={layout.lots}
              accent={accentIsOn(doc.accentChoice, doc.accent)}
              choice={doc.accentChoice}
              style={{ width: template.photoSlots > 0 ? '36%' : '46%', alignSelf: 'center' }}
            />
          ) : (
            <LotMark surface={surface} style={{ width: '22%', alignSelf: 'center' }} />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <Body size={bodySize(size, 26, 13)} color={inkColour}>
              {copy(doc, 'body')}
            </Body>
            <Body size={bodySize(size, 22, 11)} color={mutedInk(surface)} style={{ marginTop: 12 }}>
              {copy(doc, 'drawingNote')}
            </Body>
          </div>
        </div>
        <Mark template={template} doc={doc} size={size} />
      </div>
    )
  }

  if (family === 'progress' || family === 'process') {
    const n = family === 'process' ? Math.max(layout.stages, 5) : layout.stages
    const vertical = family === 'process' ? layout.strip !== 'horizontal' : layout.strip === 'vertical'
    const words = {
      done: copy(doc, 'stateDone', 'Done'),
      'under-way': copy(doc, 'stateUnderWay', 'Under way'),
      'to-come': copy(doc, 'stateToCome', 'To come'),
    }
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column' }}>
        <Title size={titleSize(size, 48, 24)} color={inkColour}>
          {copy(doc, 'title', copy(doc, 'heading'))}
        </Title>
        <div
          style={{
            marginTop: 28,
            display: 'flex',
            flexDirection: vertical ? 'column' : 'row',
            gap: 18,
            flex: 1,
            justifyContent: vertical ? 'space-evenly' : 'flex-start',
          }}
        >
          {Array.from({ length: n }, (_, i) => {
            const state = layout.stageStates[i] ?? (i === 0 ? 'done' : i === 1 ? 'under-way' : 'to-come')
            return (
              <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center', flex: vertical ? undefined : 1 }}>
                <ProgressLot
                  state={family === 'process' ? 'to-come' : state}
                  surface={surface}
                  uid={`${template.id}-${i}`}
                  accent={accentIsOn(doc.accentChoice, doc.accent)}
                  choice={doc.accentChoice}
                  active={layout.selectedPart === `stage-${i}`}
                  index={i}
                />
                <div>
                  <Body size={bodySize(size, 26, 13)} color={inkColour} weight={600} copyKey={`s${i + 1}`}>
                    {copy(doc, `s${i + 1}`)}
                  </Body>
                  {family === 'progress' ? (
                    <Body
                      size={bodySize(size, 22, 12)}
                      color={inkColour}
                      copyKey={state === 'done' ? 'stateDone' : state === 'under-way' ? 'stateUnderWay' : 'stateToCome'}
                    >
                      {words[state]}
                    </Body>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
        {copy(doc, 'contact') ? (
          <Body size={bodySize(size, 22, 12)} color={inkColour}>
            {copy(doc, 'contact')}
          </Body>
        ) : null}
        <div style={{ marginTop: 16 }}>
          <Mark template={template} doc={doc} size={size} />
        </div>
      </div>
    )
  }

  if (family === 'lframe') {
    const side = layout.lSide
    const band = layout.sideBand / 100
    const bottom = layout.bottomBand / 100
    return (
      <>
        <div style={{ position: 'absolute', inset: 0, background: ground(surface) }} />
        <div
          style={{
            position: 'absolute',
            top: side === 'top' ? `${band * 100}%` : 0,
            bottom: `${bottom * 100}%`,
            left: side === 'left' ? `${band * 100}%` : 0,
            right: side === 'right' ? `${band * 100}%` : 0,
          }}
        >
          <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ width: '100%', height: '100%' }} />
        </div>
        <div
          style={{
            position: 'absolute',
            left: p,
            right: p,
            bottom: p * 0.4,
            height: `${bottom * 100}%`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
          }}
        >
          <Title size={titleSize(size, 42, 22)} color={inkColour}>
            {copy(doc, 'title', copy(doc, 'heading'))}
          </Title>
          {distinctLines(
            doc,
            ['body', 'caption'],
            copy(doc, 'title', copy(doc, 'heading')),
          ).map((line, i) => (
            <Body
              key={`${line}-${i}`}
              size={bodySize(size, 24, 12)}
              color={i === 0 ? inkColour : mutedInk(surface)}
              style={{ marginTop: 8 }}
            >
              {line}
            </Body>
          ))}
        </div>
        <div style={{ position: 'absolute', left: p, top: p }}>
          <Mark template={template} doc={doc} size={size} />
        </div>
      </>
    )
  }

  if (family === 'statement' || family === 'invite') {
    const justify = layout.textPos === 'bottom' ? 'flex-end' : layout.textPos === 'centre' ? 'center' : 'flex-start'
    const safe =
      (layout.drawing || template.recipe?.graphic) && layout.graphicCorner !== 'off'
        ? cornerSafeArea(
            layout.graphicCorner,
            size.width,
            size.height,
            p,
            0.3,
            layout.buildingMode === 'cropped',
          )
        : null
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: p, paddingTop: topPad,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: justify,
          gap: 16,
        }}
      >
        {safe ? (
          <ArchGraphic
            element={layout.archElement === 'none' ? 'lot-grid' : layout.archElement}
            surface={surface}
            accent={accentIsOn(doc.accentChoice, doc.accent)}
            choice={doc.accentChoice}
            lots={layout.lots}
            stages={layout.stages}
            stageStates={layout.stageStates}
            quote={copy(doc, 'title', copy(doc, 'heading'))}
            floors={layout.buildingFloors}
            bays={layout.buildingBays}
            corner={layout.graphicCorner}
            style={safe.graphic}
          />
        ) : null}
        {template.photoSlots > 0 ? (
          <WindowPhoto
            doc={doc}
            slot={0}
            interactive={interactive}
            onPan={onPan}
            width="54%"
          />
        ) : null}
        <Title
          size={titleSize(size, 64, 26)}
          color={inkColour}
          style={safe ? safe.text : { position: 'relative', maxWidth: '86%' }}
        >
          {copy(doc, 'title', copy(doc, 'heading'))}
        </Title>
        <Body
          size={bodySize(size, 28, 13)}
          color={inkColour}
          style={safe ? safe.text : { position: 'relative', maxWidth: '86%' }}
        >
          {copy(doc, 'body')}
        </Body>
        {copy(doc, 'when') ? (
          <Body
            size={bodySize(size, 26, 13)}
            color={inkColour}
            weight={600}
            style={safe ? safe.text : { position: 'relative' }}
          >
            {copy(doc, 'when')}
          </Body>
        ) : null}
        {copy(doc, 'contact') ? (
          <Body
            size={bodySize(size, 22, 12)}
            color={inkColour}
            style={safe ? safe.text : { position: 'relative' }}
          >
            {copy(doc, 'contact')}
          </Body>
        ) : null}
        <div style={safe ? safe.text : { position: 'relative' }}>
          <Mark template={template} doc={doc} size={size} />
        </div>
      </div>
    )
  }

  if (family === 'photo-band' || family === 'materials' || family === 'stepped-strip') {
    const stepped = family === 'stepped-strip'
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column' }}>
        <Title size={titleSize(size, 44, 24)} color={inkColour}>
          {copy(doc, 'title', copy(doc, 'heading'))}
        </Title>
        <div style={{ flex: 1, display: 'flex', gap: 16, marginTop: 20, alignItems: stepped ? 'stretch' : 'center' }}>
          {[0, 1, 2].map((slot) => (
            <div
              key={slot}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                marginTop: stepped ? slot * 28 : 0,
                minWidth: 0,
              }}
            >
              <WindowPhoto
                doc={doc}
                slot={slot}
                interactive={interactive}
                onPan={onPan}
                mirror={slot === 1}
                width="100%"
              />
              <Body size={bodySize(size, 22, 11)} color={inkColour} style={{ marginTop: 8 }}>
                {copy(doc, slot === 0 ? 'captionA' : slot === 1 ? 'captionB' : 'captionC')}
              </Body>
            </div>
          ))}
        </div>
        <Mark template={template} doc={doc} size={size} />
      </div>
    )
  }

  if (family === 'suburb-lockup' || family === 'suburb-context' || family === 'side-column') {
    const photoBottom = layout.photoSide === 'bottom' || family === 'side-column' && size.height > size.width * 1.2 && layout.photoSide === 'top'
    const share = (layout.splitRatio || 48) / 100
    if (family === 'suburb-lockup' || photoBottom) {
      return (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: p, paddingTop: topPad, flex: 1 }}>
            <Title size={titleSize(size, 72, 32)} color={inkColour}>
              {copy(doc, 'title', copy(doc, 'heading'))}
            </Title>
            {copy(doc, 'body') ? (
              <Body size={bodySize(size, 28, 13)} color={inkColour} style={{ marginTop: 12 }}>
                {copy(doc, 'body')}
              </Body>
            ) : null}
            {copy(doc, 'caption') ? (
              <Body
                size={bodySize(size, 28, 13)}
                color={copy(doc, 'body') ? mutedInk(surface) : inkColour}
                style={{ marginTop: copy(doc, 'body') ? 8 : 12 }}
              >
                {copy(doc, 'caption')}
              </Body>
            ) : null}
            <Body size={bodySize(size, 24, 12)} color={mutedInk(surface)} style={{ marginTop: 8 }}>
              {copy(doc, 'credit')}
            </Body>
          </div>
          <Photo
            doc={doc}
            slot={0}
            interactive={interactive}
            onPan={onPan}
            style={{ width: '100%', height: `${share * 100}%` }}
          />
          <div style={{ position: 'absolute', left: p, bottom: p }}>
            <Mark template={template} doc={doc} size={size} />
          </div>
        </div>
      )
    }
    const photoLeft = layout.photoSide !== 'right'
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: photoLeft ? 'row' : 'row-reverse' }}>
        <div style={{ width: `${share * 100}%`, height: '100%', position: 'relative', overflow: 'hidden' }}>
          <Photo
            doc={doc}
            slot={0}
            interactive={interactive}
            onPan={onPan}
            style={{ width: '100%', height: '100%' }}
          />
          {layout.photoEdge === 'window' || layout.join === 'window' ? (
            <JoinBite
              surface={surface}
              photoFirst={photoLeft}
              vertical
              photoW={size.width * share}
              photoH={size.height}
            />
          ) : null}
        </div>
        <div style={{ flex: 1, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <Title size={titleSize(size, 48, 26)} color={inkColour}>
              {copy(doc, 'title', copy(doc, 'heading'))}
            </Title>
            <Body size={bodySize(size, 26, 13)} color={inkColour} style={{ marginTop: 14 }}>
              {copy(doc, 'body', copy(doc, 'opening'))}
            </Body>
            <Body size={bodySize(size, 22, 12)} color={mutedInk(surface)} style={{ marginTop: 12 }}>
              {copy(doc, 'caption')}
            </Body>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start' }}>
            {family === 'side-column' ? (
              <LotMark surface={surface} style={{ width: 72, height: 64 }} />
            ) : null}
            <Mark template={template} doc={doc} size={size} />
          </div>
        </div>
      </div>
    )
  }

  if (family === 'spec-columns' || family === 'deal-sheet' || family === 'risk') {
    const n = layout.columns || template.recipe?.columns || 3
    const stacked = size.height > size.width && n >= 3
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column' }}>
        {template.photoSlots > 0 && layout.photoOn ? (
          <Photo
            doc={doc}
            slot={0}
            interactive={interactive}
            onPan={onPan}
            style={{ width: '100%', height: '28%', marginBottom: 18 }}
          />
        ) : null}
        <Title size={titleSize(size, 44, 26)} color={inkColour}>
          {copy(doc, 'heading')}
        </Title>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: stacked ? '1fr' : `repeat(${n}, minmax(0, 1fr))`,
            gap: stacked ? 22 : 20,
            marginTop: 24,
            flex: 1,
          }}
        >
          {Array.from({ length: n }, (_, i) => (
            <div key={i} style={{ minWidth: 0 }}>
              <Title size={titleSize(size, 28, 16)} color={inkColour}>
                {copy(doc, `c${i + 1}name`)}
              </Title>
              <Body size={bodySize(size, 24, 12)} color={inkColour} style={{ marginTop: 10 }}>
                {copy(doc, `c${i + 1}text`)}
              </Body>
            </div>
          ))}
        </div>
        {copy(doc, 'projects') ? (
          <Body size={bodySize(size, 22, 12)} color={inkColour} style={{ marginTop: 28 }}>
            {copy(doc, 'projects')}
          </Body>
        ) : null}
        {copy(doc, 'contact') ? (
          <Body size={bodySize(size, 22, 12)} color={inkColour} style={{ marginTop: 16 }}>
            {copy(doc, 'contact')}
          </Body>
        ) : null}
        <div style={{ marginTop: 12 }}>
          <Mark template={template} doc={doc} size={size} />
        </div>
      </div>
    )
  }

  if (family === 'apartment-frame' || family === 'breather' || family === 'impact') {
    const photoOn = template.photoSlots > 0 && layout.photoOn !== false
    const textWidth = photoOn ? '52%' : '80%'
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column' }}>
        <Title size={titleSize(size, 48, 28)} color={inkColour} style={{ maxWidth: textWidth }}>
          {copy(doc, 'heading', copy(doc, 'title'))}
        </Title>
        {copy(doc, 'figure') ? (
          <Title size={titleSize(size, 96, 48)} color={inkColour} style={{ marginTop: 16, maxWidth: textWidth }}>
            {copy(doc, 'figure')}
          </Title>
        ) : null}
        {copy(doc, 'finding') ? (
          <Title size={titleSize(size, 32, 18)} color={inkColour} style={{ marginTop: 8, maxWidth: textWidth }}>
            {copy(doc, 'finding')}
          </Title>
        ) : null}
        <Body size={bodySize(size, 26, 13)} color={inkColour} style={{ marginTop: 14, maxWidth: photoOn ? '52%' : '70%' }}>
          {copy(doc, 'body')}
        </Body>
        {photoOn ? (
          <div style={{ ...maskStyle(layout.maskAnchor, layout.maskWidth, size.width, size.height), position: 'absolute' }}>
            <Photo
              doc={doc}
              slot={0}
              interactive={interactive}
              onPan={onPan}
              clip={windowClip(layout.maskMirror)}
              style={{ width: '100%', height: '100%' }}
            />
          </div>
        ) : null}
        <Body size={bodySize(size, 22, 12)} color={mutedInk(surface)} style={{ marginTop: 'auto' }}>
          {copy(doc, 'caption')}
        </Body>
      </div>
    )
  }

  if (family === 'facts-stack' || family === 'pipeline') {
    const row = template.recipe?.grid === '1x4'
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column' }}>
        <Title size={titleSize(size, 40, 24)} color={inkColour}>
          {copy(doc, 'heading')}
        </Title>
        {layout.photoOn && template.photoSlots > 0 ? (
          <div style={{ marginTop: 16, width: '46%' }}>
            <WindowPhoto
              doc={doc}
              slot={0}
              interactive={interactive}
              onPan={onPan}
              width="100%"
            />
          </div>
        ) : null}
        <div
          style={{
            marginTop: 20,
            display: 'grid',
            gridTemplateColumns: row ? `repeat(${Math.min(layout.projectCount, 4)}, minmax(0, 1fr))` : '1fr',
            gap: row ? 16 : 18,
            flex: 1,
          }}
        >
          {Array.from({ length: layout.projectCount }, (_, i) => i + 1).map((n) => (
            <div key={n} style={{ minWidth: 0, display: 'flex', gap: 12 }}>
              {family === 'pipeline' ? (
                <LotMark
                  surface={surface}
                  style={{ width: row ? 54 : 78, height: row ? 48 : 69, flex: '0 0 auto' }}
                />
              ) : null}
              <div style={{ minWidth: 0 }}>
                <Title size={titleSize(size, 26, 16)} color={inkColour}>
                  {copy(doc, `p${n}name`)}
                </Title>
                <Body size={bodySize(size, 22, 12)} color={inkColour} style={{ marginTop: 6 }}>
                  {copy(doc, `p${n}facts`)}
                </Body>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (family === 'lockup') {
    const logoRight = layout.logoPos === 'lower-right'
    const safe =
      layout.graphic && layout.graphicCorner !== 'off'
        ? cornerSafeArea(
            layout.graphicCorner,
            size.width,
            size.height,
            p,
            0.26,
            layout.buildingMode === 'cropped',
          )
        : null
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: p, paddingTop: topPad,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: layout.textPos === 'centre' ? 'center' : 'space-between',
        }}
      >
        {safe ? (
          <ArchGraphic
            element={layout.archElement === 'none' ? 'building' : layout.archElement}
            surface={surface}
            accent={accentIsOn(doc.accentChoice, doc.accent)}
            choice={doc.accentChoice}
            lots={layout.lots}
            stages={layout.stages}
            stageStates={layout.stageStates}
            quote={copy(doc, 'mainLine', copy(doc, 'heading'))}
            floors={layout.buildingFloors}
            bays={layout.buildingBays}
            corner={layout.graphicCorner}
            style={safe.graphic}
          />
        ) : null}
        <div style={safe ? safe.text : { position: 'relative', maxWidth: '68%' }}>
          <Title size={titleSize(size, 56, 32)} color={inkColour}>
            {copy(doc, 'heading')}
          </Title>
          <Title size={titleSize(size, 28, 18)} color={inkColour} style={{ marginTop: 16 }}>
            {copy(doc, 'mainLine')}
          </Title>
        </div>
        <div
          style={{
            ...(safe ? safe.text : { position: 'relative' }),
            display: 'flex',
            flexDirection: logoRight ? 'row-reverse' : 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 20,
            marginTop: 28,
          }}
        >
          {layout.showLogo ? <Logo surface={surface} height={36} /> : <span />}
          <div style={{ textAlign: logoRight ? 'left' : 'right', maxWidth: '62%' }}>
            <Body size={bodySize(size, 24, 13)} color={inkColour}>
              {copy(doc, 'contact')}
            </Body>
            {copy(doc, 'web') && !copy(doc, 'contact').includes(copy(doc, 'web')) ? (
              <Body size={bodySize(size, 22, 12)} color={inkColour} style={{ marginTop: 6 }}>
                {copy(doc, 'web')}
              </Body>
            ) : null}
            {copy(doc, 'legal') ? (
              <Body size={bodySize(size, 18, 10.5)} color={inkColour} style={{ marginTop: 8 }}>
                {copy(doc, 'legal')}
              </Body>
            ) : null}
          </div>
        </div>
      </div>
    )
  }

  if (family === 'figure-grid') {
    const count = layout.figureCount || template.recipe?.figures || 4
    const cols = template.recipe?.grid === '1x4' ? 4 : 2
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', gap: 24 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Title size={titleSize(size, 40, 26)} color={inkColour}>
            {copy(doc, 'heading')}
          </Title>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gap: 18,
              marginTop: 28,
            }}
          >
            {Array.from({ length: count }, (_, i) => (
              <div key={i} style={{ minWidth: 0 }}>
                {i === 0 ? (
                  <HeroNumber
                    value={copy(doc, 'f1')}
                    unit={copy(doc, 'f1line')}
                    surface={surface}
                    size={140}
                    colour={layout.giantColour}
                    copyKey="f1"
                    unitKey="f1line"
                  />
                ) : (
                  <Title size={titleSize(size, 36, count > 4 ? 22 : 32)} color={inkColour} copyKey={`f${i + 1}`} slot="hero">
                    {copy(doc, `f${i + 1}`)}
                  </Title>
                )}
                {i === 0 ? null : (
                  <Body size={bodySize(size, 20, 11)} color={inkColour} style={{ marginTop: 6 }} copyKey={`f${i + 1}line`} slot="subhead">
                    {copy(doc, `f${i + 1}line`)}
                  </Body>
                )}
              </div>
            ))}
          </div>
        </div>
        {copy(doc, 'note') ? (
          <Body size={bodySize(size, 22, 12)} color={inkColour} style={{ width: '28%' }}>
            {copy(doc, 'note')}
          </Body>
        ) : null}
      </div>
    )
  }

  if (family === 'marginalia') {
    const noteRight = layout.photoSide !== 'left'
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', flexDirection: noteRight ? 'row' : 'row-reverse', gap: 28 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Title size={titleSize(size, 40, 24)} color={inkColour}>
            {copy(doc, 'heading')}
          </Title>
          <Body size={bodySize(size, 26, 13.5)} color={inkColour} style={{ marginTop: 18 }}>
            {copy(doc, 'body')}
          </Body>
        </div>
        <Body size={bodySize(size, 22, 12)} color={inkColour} style={{ width: '28%' }}>
          {copy(doc, 'note')}
        </Body>
      </div>
    )
  }

  if (family === 'compare-rows') {
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad }}>
        <Title size={titleSize(size, 40, 26)} color={inkColour}>
          {copy(doc, 'heading')}
        </Title>
        <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 22 }}>
          {Array.from({ length: layout.rowCount }, (_, i) => i + 1).map((n) => (
            <div key={n} style={{ display: 'grid', gridTemplateColumns: '32% 1fr', gap: 16 }}>
              <Title size={titleSize(size, 26, 16)} color={inkColour} copyKey={`c${n}name`}>
                {copy(doc, `c${n}name`)}
              </Title>
              <Body size={bodySize(size, 24, 12)} color={inkColour} copyKey={`c${n}text`}>
                {copy(doc, `c${n}text`)}
              </Body>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (family === 'lot-bars') {
    const lots = layout.lots
    const max = Math.max(...lots.map((lot) => lot.sqm), 1)
    const total = totalSqm(lots)
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad + 16, display: 'flex', flexDirection: 'column' }}>
        <Title size={titleSize(size, 40, 28)} color={inkColour} copyKey="heading">
          {copy(doc, 'heading')}
        </Title>
        <div style={{ marginTop: 18 }}>
          <HeroNumber
            value={Math.round(total).toLocaleString('en-AU')}
            unit="m² in all"
            surface={surface}
            size={size.medium === 'social' ? 140 : 148}
            colour={layout.giantColour}
            copyKey="figure"
          />
          <Body size={bodySize(size, 24, 13.5)} color={inkColour} copyKey="body" style={{ maxWidth: '88%', marginTop: 16 }}>
            {copy(doc, 'body')}
          </Body>
        </div>
        <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', gap: lots.length > 10 ? 7 : 14, flex: 1 }}>
          {lots.map((lot, i) => {
            const part = colourForPart(layout, `lot-${i}`)
            const fill =
              lot.colour !== 'default'
                ? lot.colour === 'cobalt'
                  ? COLOUR.cobalt
                  : lot.colour === 'coral' || lot.colour === 'accent'
                    ? COLOUR.coral
                    : lot.colour === 'lamp'
                      ? COLOUR.lamp
                      : lot.colour === 'basalt'
                        ? COLOUR.basalt
                        : COLOUR.paper
                : part !== 'default'
                  ? partFill(surface, part, COLOUR.cobalt)
                  : COLOUR.cobalt
            const selected = layout.selectedPart === `lot-${i}`
            return (
              <div
                key={lot.id}
                className="lot-bar-row"
                data-part={`lot-${i}`}
                style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
                onClick={(event) => {
                  event.stopPropagation()
                  canvas?.onSelectPart?.(`lot-${i}`, event.clientX, event.clientY)
                }}
              >
                {layout.showLotNumbers !== false ? (
                  <div style={{ width: 72, flex: '0 0 auto' }}>
                    <Body size={bodySize(size, 20, 12)} color={inkColour} slot="caption">
                      {lot.label}
                    </Body>
                  </div>
                ) : null}
                <div
                  data-lot-bar={i}
                  style={{
                    width: `${Math.max(6, (lot.sqm / max) * 62)}%`,
                    height: lots.length > 12 ? 10 : 22,
                    background: fill,
                    outline: selected ? `1.5px solid ${COLOUR.basalt}` : 'none',
                    outlineOffset: 2,
                  }}
                />
                {layout.showLotSqm !== false ? (
                  <Body size={bodySize(size, 22, 12)} color={inkColour} slot="caption">
                    {formatM2(lot.sqm)}
                  </Body>
                ) : null}
              </div>
            )
          })}
        </div>
        <div style={{ height: 1, background: COLOUR.steel, marginTop: 16 }} />
        <Body size={bodySize(size, 22, 12)} color={inkColour} style={{ marginTop: 10 }} copyKey="totalLabel" slot="caption">
          {`${copy(doc, 'totalLabel', 'Total area')}: ${formatM2(total)}`}
        </Body>
        <Body size={bodySize(size, 22, 12)} color={mutedInk(surface)} style={{ marginTop: 6 }} copyKey="drawingNote" slot="caption">
          {copy(doc, 'drawingNote')}
        </Body>
      </div>
    )
  }

  if (family === 'letter') {
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', gap: 24 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Title size={titleSize(size, 40, 24)} color={inkColour}>
            {copy(doc, 'heading')}
          </Title>
          <Body size={bodySize(size, 26, 13.5)} color={inkColour} style={{ marginTop: 18 }}>
            {copy(doc, 'body')}
          </Body>
          <Body size={bodySize(size, 24, 12)} color={inkColour} weight={600} style={{ marginTop: 20 }}>
            {copy(doc, 'signoff', copy(doc, 'contact'))}
          </Body>
          <div style={{ marginTop: 18 }}>
            <Mark template={template} doc={doc} size={size} />
          </div>
        </div>
        {template.photoSlots > 0 ? (
          <div style={{ width: `${layout.maskWidth || 40}%` }}>
            <WindowPhoto
              doc={doc}
              slot={0}
              interactive={interactive}
              onPan={onPan}
              mirror={layout.photoSide === 'left'}
              width="100%"
            />
            <Body size={bodySize(size, 20, 11)} color={inkColour} style={{ marginTop: 8 }}>
              {copy(doc, 'caption')}
            </Body>
          </div>
        ) : null}
      </div>
    )
  }

  if (family === 'qa') {
    const bands = copy(doc, 'q1')
      ? Array.from({ length: layout.qaCount }, (_, i) => ({
          title: copy(doc, `q${i + 1}`),
          text: copy(doc, `a${i + 1}`),
        }))
      : Array.from({ length: layout.qaCount }, (_, i) => ({
          title: '',
          text: copy(doc, `c${i + 1}text`),
        }))
    const grounds: Surface[] = ['mist', 'paper', 'cobalt', 'basalt', 'paper', 'mist']
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: p, paddingTop: topPad }}>
          <Title size={titleSize(size, 40, 24)} color={inkColour}>
            {copy(doc, 'heading')}
          </Title>
        </div>
        {bands.map((band, i) => (
          <div key={i} style={{ flex: 1, background: ground(grounds[i]), padding: `18px ${p}px` }}>
            {band.title ? (
              <Title size={titleSize(size, 28, 16)} color={ink(grounds[i])}>
                {band.title}
              </Title>
            ) : null}
            <Body size={bodySize(size, 24, 13)} color={ink(grounds[i])} style={{ marginTop: 8 }}>
              {band.text}
            </Body>
          </div>
        ))}
      </div>
    )
  }

  if (family === 'sign') {
    const photoLeft = layout.photoSide !== 'right'
    const share = (layout.splitRatio || 46) / 100
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: photoLeft ? 'row' : 'row-reverse' }}>
        <Photo
          doc={doc}
          slot={0}
          interactive={interactive}
          onPan={onPan}
          style={{ width: `${share * 100}%`, height: '100%' }}
        />
        <div
          style={{
            flex: 1,
            background: ground(surface),
            padding: p, paddingTop: topPad,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <Title size={titleSize(size, 48, 28)} color={inkColour}>
              {copy(doc, 'project', copy(doc, 'title'))}
            </Title>
            <Title size={titleSize(size, 32, 18)} color={inkColour} style={{ marginTop: 12 }}>
              {copy(doc, 'line', copy(doc, 'caption'))}
            </Title>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
            <Logo surface={surface} height={32} />
            <Body size={bodySize(size, 22, 12)} color={inkColour} style={{ overflowWrap: 'anywhere' }}>
              {copy(doc, 'web')}
            </Body>
          </div>
        </div>
      </div>
    )
  }

  if (family === 'briefing') {
    const sidePhoto =
      template.photoSlots > 0 &&
      layout.photoOn !== false &&
      (layout.photoSide === 'left' || layout.photoSide === 'right')
    const photoRight = layout.photoSide !== 'left'
    const copyBlock = (
      <>
        <Title size={titleSize(size, 40, 26)} color={inkColour}>
          {copy(doc, 'heading')}
        </Title>
        <Body size={bodySize(size, 24, 13)} color={inkColour}>
          {copy(doc, 'body', copy(doc, 'projects'))}
        </Body>
        {copy(doc, 'projects') && copy(doc, 'body') ? (
          <Body size={bodySize(size, 22, 12)} color={inkColour}>
            {copy(doc, 'projects')}
          </Body>
        ) : null}
        <Body size={bodySize(size, 22, 12)} color={mutedInk(surface)}>
          {copy(doc, 'caption')}
        </Body>
        <div style={{ marginTop: 'auto' }}>
          <Logo surface="paper" height={32} />
          <Body size={bodySize(size, 22, 12)} color={inkColour} style={{ marginTop: 8 }}>
            {copy(doc, 'contact')}
          </Body>
        </div>
      </>
    )
    if (sidePhoto) {
      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: photoRight ? 'row' : 'row-reverse',
          }}
        >
          <div style={{ flex: 1, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
            {copyBlock}
          </div>
          <Photo
            doc={doc}
            slot={0}
            interactive={interactive}
            onPan={onPan}
            style={{ width: `${layout.splitRatio || 38}%`, height: '100%' }}
          />
        </div>
      )
    }
    return (
      <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {template.photoSlots > 0 && layout.photoOn !== false ? (
          <Photo
            doc={doc}
            slot={0}
            interactive={interactive}
            onPan={onPan}
            style={{ width: '100%', height: `${layout.splitRatio || 28}%` }}
          />
        ) : null}
        {copyBlock}
      </div>
    )
  }

  if (family === 'photo-card') {
    const showFront = layout.cardView !== 'back'
    const showBack = layout.cardView !== 'front'
    const both = showFront && showBack
    const faceH = both ? size.height / 2 : size.height
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
        {showFront ? (
          <div className="card-face" style={{ height: faceH, position: 'relative', background: ground(surface), overflow: 'hidden' }}>
            <div style={maskStyle(layout.maskAnchor, layout.maskWidth, size.width, faceH)}>
              <Photo
                doc={doc}
                slot={0}
                interactive={interactive}
                onPan={onPan}
                clip={windowClip(false)}
                style={{ width: '100%', height: '100%' }}
              />
            </div>
            <div style={{ position: 'absolute', left: 24, top: 22, right: 24 }}>
              <Title size={pt(22)} color={inkColour}>
                {copy(doc, 'frontLine')}
              </Title>
            </div>
            <div style={{ position: 'absolute', left: 24, bottom: 18 }}>
              <Logo surface={surface} height={24} />
            </div>
          </div>
        ) : null}
        {showBack ? (
          <div
            className="card-face"
            style={{
              height: faceH,
              background: '#F4F6F8',
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <Body size={pt(12)} color="#14171C">
              {copy(doc, 'message')}
            </Body>
            <Body size={pt(12)} color="#14171C">
              {copy(doc, 'contact')}
            </Body>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <div style={{ position: 'absolute', inset: 0, padding: p, paddingTop: topPad }}>
      <Title size={titleSize(size, 48, 24)} color={inkColour}>
        {template.name}
      </Title>
    </div>
  )
}
