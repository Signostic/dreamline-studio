import { useRef, type CSSProperties, type ReactNode } from 'react'
import { useCopyPlacement } from '../lib/useCopyPlacement'
import { ExtendedCanvas } from './ExtendedCanvas'
import { PhotoFrame } from '../components/PhotoFrame'
import { ArchGraphic, cornerSafeArea } from '../components/ArchElements'
import { ElementLayers } from '../components/ElementLayers'
import {
  Logo,
  LotDrawing,
  LotMark,
  ProgressLot,
} from '../components/Marks'
import { CanvasProvider, CopyBlock, EditableText, canvasValue, slotAttr, useTextAlign, useTypeScale } from '../lib/canvas'
import { accentIsOn, ground, ink, mutedInk, pt, windowClip } from '../lib/brand'
import { artboardSlotClass } from '../lib/slots'
import { Folio } from '../components/Folio'
import { HeroNumber } from '../components/HeroNumber'
import type { CopyStyle, LayoutState, PhotoState, SizeSpec, StudioDoc, Surface, TemplateDef } from '../types'

type Props = {
  template: TemplateDef
  size: SizeSpec
  doc: StudioDoc
  interactive?: boolean
  exportId?: string
  onPan?: (slot: number, x: number, y: number) => void
  onCopy?: (key: string, value: string) => void
  selectedCopy?: string[]
  onSelectCopy?: (ids: string[]) => void
  onCopyStyles?: (styles: Record<string, CopyStyle>) => void
  onSelectPart?: (partId: string, x: number, y: number) => void
  onSelectElement?: (layerId: string) => void
  onMoveElement?: (layerId: string, x: number, y: number) => void
  onSelectPhoto?: (slot: number) => void
  brand?: import('../types').BrandProfile
  pageNumber?: number
  pageCount?: number
}

function socialScale(size: SizeSpec): number {
  if (size.medium !== 'social') return 1
  return size.width / 1080
}

function pad(size: SizeSpec): number {
  return size.medium === 'print' ? Math.round(size.width * 0.07) : Math.round(56 * socialScale(size))
}

function Title({
  children,
  size,
  color,
  style,
  copyKey,
  slot,
}: {
  children: ReactNode
  size: number
  color: string
  style?: CSSProperties
  copyKey?: string
  slot?: string
}) {
  const scale = useTypeScale()
  const align = useTextAlign()
  return (
    <div
      className="t-title"
      {...slotAttr(copyKey, slot ?? 'headline')}
      style={{ fontSize: size * scale, color, lineHeight: 1.05, textAlign: align, ...style }}
    >
      {typeof children === 'string' ? (
        <EditableText value={children} copyKey={copyKey} multiline />
      ) : (
        <CopyBlock>{children}</CopyBlock>
      )}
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
  children: ReactNode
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
        textAlign: align,
        ...style,
      }}
    >
      {typeof children === 'string' ? (
        <EditableText value={children} copyKey={copyKey} multiline />
      ) : (
        <CopyBlock>{children}</CopyBlock>
      )}
    </div>
  )
}

function photoAt(doc: StudioDoc, i: number): PhotoState {
  return doc.photos[i] ?? doc.photos[0]
}

function maskBox(
  anchor: LayoutState['maskAnchor'],
  widthPct: number,
  canvasW: number,
  canvasH: number,
): CSSProperties {
  const w = (widthPct / 100) * canvasW
  const h = w * (192.53 / 217.51)
  const map: Record<string, CSSProperties> = {
    'upper-left': { top: canvasH * 0.06, left: -w * 0.12 },
    'upper-right': { top: canvasH * 0.06, right: -w * 0.12 },
    'lower-left': { bottom: canvasH * 0.08, left: -w * 0.1 },
    'lower-right': { bottom: canvasH * 0.08, right: -w * 0.1 },
    centre: { top: (canvasH - h) / 2, left: (canvasW - w) / 2 },
    left: { top: canvasH * 0.18, left: -w * 0.08 },
    right: { top: canvasH * 0.18, right: -w * 0.08 },
  }
  return { position: 'absolute', width: w, height: h, ...map[anchor] }
}

function showGraphic(layout: LayoutState): boolean {
  return layout.graphic && layout.graphicCorner !== 'off'
}

function leadIns(text: string): { lead: string; rest: string }[] {
  return text
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const m = p.match(/^(.+?[.!?])\s+([\s\S]+)$/)
      if (m) return { lead: m[1], rest: m[2] }
      return { lead: p, rest: '' }
    })
}

export function TemplateCanvas({
  template,
  size,
  doc,
  interactive,
  exportId,
  onPan,
  onCopy,
  selectedCopy,
  onSelectCopy,
  onCopyStyles,
  onSelectPart,
  onSelectElement,
  onMoveElement,
  onSelectPhoto,
  brand,
  pageNumber,
  pageCount,
}: Props) {
  const board = useRef<HTMLDivElement>(null)
  useCopyPlacement(board, {
    page: size,
    styles: doc.layout.copyStyles,
    interactive: Boolean(interactive),
    selected: selectedCopy ?? [],
    onSelect: onSelectCopy,
    onChange: onCopyStyles,
  })
  const surface = doc.surface
  const s = socialScale(size)
  const colour = ink(surface)
  const bg = ground(surface)
  const photo = photoAt(doc, 0)
  const photoB = photoAt(doc, 1)
  const pan = (slot: number) =>
    interactive && onPan
      ? (x: number, y: number) => onPan(slot, x, y)
      : undefined

  const canvasStyle: CSSProperties = {
    width: size.width,
    height: size.height,
    background: bg,
    color: colour,
  }

  const nativeHero =
    template.slots.some((slot) => slot.kind === 'figure' || slot.key === 'figure') ||
    template.recipe?.family === 'hero-stat' ||
    template.recipe?.family === 'stat' ||
    template.recipe?.family === 'figure-grid' ||
    template.recipe?.family === 'lot-bars' ||
    Boolean(template.recipe?.figures)

  return (
    <CanvasProvider
      value={canvasValue(doc, size, interactive, { onCopy, onSelectPart, onSelectElement, onMoveElement, onSelectPhoto, brand })}
    >
    <div
      ref={board}
      className={`artboard ${artboardSlotClass(doc.layout)}`}
      id={exportId}
      data-template={template.id}
      style={{
        ...canvasStyle,
        ['--copy-x' as string]: `${doc.layout.copyOffsetX ?? 0}%`,
        ['--copy-y' as string]: `${doc.layout.copyOffsetY ?? 0}%`,
      }}
    >
      {template.category === 'report' ? (
        <Folio surface={surface} page={pageNumber} pages={pageCount} pad={pad(size)} />
      ) : null}
      {template.id === 'S01' && (
        <S01
          size={size}
          doc={doc}
          s={s}
          photo={photo}
          interactive={interactive}
          pan={pan(0)}
        />
      )}
      {template.id === 'S02' && (
        <S02 size={size} doc={doc} s={s} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'S03' && <S03 size={size} doc={doc} s={s} />}
      {template.id === 'S04' && <S04 size={size} doc={doc} s={s} />}
      {template.id === 'S05' && (
        <S05 size={size} doc={doc} s={s} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'S06' && <S06 size={size} doc={doc} s={s} />}
      {template.id === 'B01' && (
        <B01 size={size} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'B02' && (
        <B02 size={size} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'B03' && (
        <B03
          size={size}
          doc={doc}
          photoA={photo}
          photoB={photoB}
          interactive={interactive}
          panA={pan(0)}
          panB={pan(1)}
        />
      )}
      {template.id === 'B04' && (
        <B04 size={size} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'B05' && (
        <B05 size={size} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'B06' && <B06 size={size} doc={doc} />}
      {template.id === 'R01' && (
        <R01 size={size} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'R02' && <R02 size={size} doc={doc} />}
      {template.id === 'R03' && (
        <R03 size={size} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'R04' && <R04 size={size} doc={doc} />}
      {template.id === 'R05' && <R05 size={size} doc={doc} />}
      {template.id === 'L01' && <L01 size={size} doc={doc} />}
      {template.id === 'L02' && (
        <L02 size={size} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'L03' && (
        <L03 size={size} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.recipe ? (
        <ExtendedCanvas
          template={template}
          size={size}
          doc={doc}
          interactive={interactive}
          onPan={onPan}
        />
      ) : null}
      <ElementLayers doc={doc} size={size} surface={surface} photo={photo} />
      {doc.layout.showGiantNumber && !nativeHero ? (
        <div
          className="giant-overlay"
          data-slot="hero"
          style={{
            position: 'absolute',
            left: pad(size),
            top: pad(size) + (template.category === 'report' ? 28 : 0),
            zIndex: 5,
            pointerEvents: interactive ? 'auto' : 'none',
          }}
        >
          <HeroNumber
            value={doc.copy.figure || '112'}
            unit={doc.copy.figureUnit || ''}
            surface={surface}
            size={Math.min(200, Math.max(140, size.height * 0.16))}
            colour={doc.layout.giantColour}
          />
        </div>
      ) : null}
    </div>
    </CanvasProvider>
  )
}

type Inner = {
  size: SizeSpec
  doc: StudioDoc
  s?: number
  photo?: PhotoState
  photoA?: PhotoState
  photoB?: PhotoState
  interactive?: boolean
  pan?: (x: number, y: number) => void
  panA?: (x: number, y: number) => void
  panB?: (x: number, y: number) => void
}

function S01({ size, doc, s = 1, photo, interactive, pan }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const p = pad(size)
  const titleTop = layout.maskAnchor.startsWith('lower')
  return (
    <>
      <PhotoFrame photo={photo!} treated slot={0} style={{ position: 'absolute', inset: 0 }} />
      <div style={maskBox(layout.maskAnchor, layout.maskWidth, size.width, size.height)}>
        <PhotoFrame
          photo={photo!}
        slot={0}
          clipPath={windowClip(layout.maskMirror)}
          interactive={interactive}
          onPan={pan}
          style={{ width: '100%', height: '100%' }}
        />
      </div>
      <div
        className="title-panel"
        style={{
          position: 'absolute',
          left: p,
          top: titleTop ? p : undefined,
          bottom: titleTop ? undefined : p,
          width: size.width * 0.62,
          background: ground(surface),
          color: ink(surface),
          padding: 28 * s,
        }}
      >
        <Title size={104 * s} color={ink(surface)} copyKey="title">
          {doc.copy.title}
        </Title>
        <Body size={34 * s} color={ink(surface)} style={{ marginTop: 16 * s }} copyKey="caption" slot="caption">
          {doc.copy.caption}
        </Body>
        <div style={{ marginTop: 22 * s }}>
          <Logo surface={surface} height={36 * s} />
        </div>
      </div>
    </>
  )
}

function S02({ size, doc, s = 1, photo, interactive, pan }: Inner) {
  const layout = doc.layout
  const surface = doc.surface
  const side = layout.photoSide === 'left' || layout.photoSide === 'right'
  const photoFirst = layout.photoSide !== 'bottom' && layout.photoSide !== 'right'
  const photoShare = layout.splitRatio / 100
  const photoH = size.height * photoShare
  const panelH = size.height - photoH
  const photoW = size.width * photoShare
  const panelW = size.width - photoW
  return (
    <>
      <div
        style={{
          position: 'absolute',
          ...(side
            ? {
                top: 0,
                bottom: 0,
                left: photoFirst ? 0 : panelW,
                width: photoW,
              }
            : {
                left: 0,
                right: 0,
                top: photoFirst ? 0 : panelH,
                height: photoH,
              }),
        }}
      >
        <PhotoFrame
          photo={photo!}
        slot={0}
          interactive={interactive}
          onPan={pan}
          style={{ width: '100%', height: '100%' }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          ...(side
            ? {
                top: 0,
                bottom: 0,
                left: photoFirst ? photoW : 0,
                width: panelW,
              }
            : {
                left: 0,
                right: 0,
                top: photoFirst ? photoH : 0,
                height: panelH,
              }),
          background: ground(surface),
          padding: `${36 * s}px ${56 * s}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <Title size={Math.min(108 * s, panelH * 0.38)} color={ink(surface)}>
            {doc.copy.title}
          </Title>
          <Body size={38 * s} color={ink(surface)} style={{ marginTop: 14 * s }}>
            {doc.copy.caption}
          </Body>
          <Body size={34 * s} color={mutedInk(surface)} style={{ marginTop: 8 * s }}>
            {doc.copy.address}
          </Body>
        </div>
        <Logo surface={surface} height={32 * s} />
      </div>
    </>
  )
}

function S03({ size, doc, s = 1 }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const align =
    layout.figurePos === 'centre' ? 'center' : layout.figurePos === 'right' ? 'flex-end' : 'flex-start'
  const textAlign =
    layout.figurePos === 'centre' ? 'center' : layout.figurePos === 'right' ? 'right' : 'left'
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        padding: pad(size),
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {layout.drawing && layout.archElement === 'none' ? (
        <LotDrawing
          surface={surface}
          lots={layout.lots}
          accent={accentIsOn(doc.accentChoice, doc.accent)}
          choice={doc.accentChoice}
          style={{
            position: 'absolute',
            width: size.width * 0.5,
            [layout.drawingSide]: pad(size) * 0.4,
            top: size.height * 0.12,
            opacity: 0.95,
            zIndex: 4,
          }}
        />
      ) : null}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: align,
          pointerEvents: 'none',
          zIndex: 3,
        }}
      >
        <HeroNumber
          value={doc.copy.figure}
          unit={doc.copy.figureUnit}
          surface={surface}
          size={Math.min(220, Math.max(140, size.height * 0.22))}
          colour={layout.giantColour}
          style={{ textAlign }}
        />
        <Title size={Math.min(96 * s, size.width * 0.09)} color={ink(surface)} copyKey="finding" slot="subhead" style={{ textAlign, marginTop: 12 * s, maxWidth: layout.drawing ? '58%' : '80%' }}>
          {doc.copy.finding}
        </Title>
        <Body size={36 * s} color={ink(surface)} copyKey="credit" style={{ textAlign, marginTop: 20 * s, maxWidth: layout.drawing ? '58%' : '78%' }}>
          {doc.copy.credit}
        </Body>
        {layout.drawing && layout.showCaption ? (
          <Body size={32 * s} color={mutedInk(surface)} style={{ marginTop: 16 * s }}>
            {doc.copy.drawingNote}
          </Body>
        ) : null}
      </div>
      <div style={{ alignSelf: align }}>
        <Logo surface={surface} height={32 * s} />
      </div>
    </div>
  )
}

function S04({ size, doc, s = 1 }: Inner) {
  const layout = doc.layout
  if (layout.beliefMode === 'five') {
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
                color: ink(g),
                padding: `${18 * s}px ${48 * s}px`,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <Title size={Math.min(64 * s, size.height * 0.055)} color={ink(g)} copyKey={`belief${i + 1}`}>
                {doc.copy[`belief${i + 1}`] || ''}
              </Title>
              <Body size={28 * s} color={ink(g)} style={{ marginTop: 6 * s }} copyKey={`beliefLine${i + 1}`}>
                {doc.copy[`beliefLine${i + 1}`] || ''}
              </Body>
            </div>
          )
        })}
      </div>
    )
  }
  const surface = doc.surface
  const align = layout.align === 'centre' ? 'center' : 'flex-start'
  const textAlign = layout.align === 'centre' ? 'center' : 'left'
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        padding: pad(size),
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: align,
        textAlign,
      }}
    >
      <div />
      <div>
        <Title size={Math.min(112 * s, size.width * 0.12)} color={ink(surface)}>
          {doc.copy.belief}
        </Title>
        <Body size={46 * s} color={ink(surface)} style={{ marginTop: 24 * s, maxWidth: '90%' }}>
          {doc.copy.line}
        </Body>
        {doc.copy.draftNote ? (
          <Body size={32 * s} color={mutedInk(surface)} style={{ marginTop: 16 * s }} copyKey="draftNote">
            {doc.copy.draftNote}
          </Body>
        ) : null}
      </div>
      <Logo surface={surface} height={32 * s} />
    </div>
  )
}

function S05({ size, doc, s = 1, photo, interactive, pan }: Inner) {
  const layout = doc.layout
  const surface = doc.surface
  const photoLeft = layout.photoSide !== 'right'
  const photoW = size.width * (layout.splitRatio / 100)
  const panelW = size.width - photoW
  const cover = size.id === 'linkedin-cover'
  return (
    <>
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: photoLeft ? 0 : panelW,
          width: photoW,
        }}
      >
        <PhotoFrame
          photo={photo!}
        slot={0}
          interactive={interactive}
          onPan={pan}
          style={{ width: '100%', height: '100%' }}
        />
        {layout.join === 'window' ? (
          <div
            style={{
              position: 'absolute',
              top: '18%',
              [photoLeft ? 'right' : 'left']: '-8%',
              width: '42%',
              height: '64%',
              background: ground(surface),
              clipPath: windowClip(!photoLeft),
            }}
          />
        ) : null}
      </div>
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: photoLeft ? photoW : 0,
          width: panelW,
          background: ground(surface),
          padding: cover ? 28 * s : 40 * s,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 12 * s,
        }}
      >
        <Title size={cover ? 42 * s : 84 * s} color={ink(surface)}>
          {doc.copy.project}
        </Title>
        <Body size={cover ? 22 * s : 40 * s} color={ink(surface)}>
          {doc.copy.finding}
        </Body>
        {!cover ? (
          <Body size={32 * s} color={mutedInk(surface)}>
            {doc.copy.credit}
          </Body>
        ) : null}
        <div style={{ marginTop: 12 * s }}>
          <Logo surface={surface} height={cover ? 22 * s : 28 * s} />
        </div>
      </div>
    </>
  )
}

function S06({ size, doc, s = 1 }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const justify =
    layout.textPos === 'top' ? 'flex-start' : layout.textPos === 'bottom' ? 'flex-end' : 'center'
  const safe = showGraphic(layout)
    ? cornerSafeArea(
        layout.graphicCorner,
        size.width,
        size.height,
        pad(size),
        0.3,
        layout.buildingMode === 'cropped',
      )
    : null
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        padding: pad(size),
        display: 'flex',
        flexDirection: columnSafe(justify),
        justifyContent: justify,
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
          quote={doc.copy.line}
          floors={layout.buildingFloors}
          bays={layout.buildingBays}
          corner={layout.graphicCorner}
          style={safe.graphic}
        />
      ) : null}
      <div style={safe ? safe.text : { position: 'relative', maxWidth: '86%', pointerEvents: 'none' }}>
        <Title size={Math.min(120 * s, size.width * 0.12)} color={ink(surface)}>
          {doc.copy.line}
        </Title>
        {layout.showSubtitle ? (
          <Body size={44 * s} color={ink(surface)} style={{ marginTop: 24 * s }} copyKey="supporting" slot="subhead">
            {doc.copy.supporting}
          </Body>
        ) : null}
        {layout.showFooter ? (
          <Body size={36 * s} color={mutedInk(surface)} style={{ marginTop: 28 * s }} copyKey="web" slot="footer">
            {doc.copy.web}
          </Body>
        ) : null}
        {layout.showLogo ? (
          <div style={{ marginTop: 28 * s }}>
            <Logo surface={surface} height={32 * s} />
          </div>
        ) : null}
      </div>
    </div>
  )
}

function columnSafe(justify: string): 'column' {
  void justify
  return 'column'
}

function B01({ size, doc, photo, interactive, pan }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const p = pad(size)
  const band = Math.min(48, Math.max(34, layout.maskWidth || 38))
  return (
    <>
      <PhotoFrame
        photo={photo!}
        slot={0}
        interactive={interactive}
        onPan={pan}
        style={{ position: 'absolute', inset: 0 }}
      />
      <div
        data-band="vertical"
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: `${band}%`,
          background: ground(surface),
          padding: `${p * 0.9}px ${p * 0.72}px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        <div
          className="copy-stack"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            maxWidth: '100%',
            overflowWrap: 'anywhere',
          }}
        >
          {layout.showHeadline !== false ? (
            <Title
              size={pt(34)}
              color={ink(surface)}
              copyKey="mainLine"
              style={{ whiteSpace: 'pre-line', maxWidth: '100%', overflowWrap: 'anywhere' }}
            >
              {doc.copy.mainLine}
            </Title>
          ) : null}
          {layout.showSubtitle !== false ? (
            <Body size={pt(14)} color={mutedInk(surface)} copyKey="descriptor" slot="subhead">
              {doc.copy.descriptor}
            </Body>
          ) : null}
          {layout.showFooter !== false ? (
            <Body size={pt(13)} color={ink(surface)} weight={600} copyKey="name" slot="footer">
              {doc.copy.name}
            </Body>
          ) : null}
        </div>
      </div>
    </>
  )
}

function B02({ size, doc, photo, interactive, pan }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const side = (layout.sideBand / 100) * size.width
  const bottom = (layout.bottomBand / 100) * size.height
  const l = layout.lSide
  const photoStyle: CSSProperties =
    l === 'top'
      ? { position: 'absolute', left: 0, right: 0, top: side * 0.7, bottom: 0 }
      : l === 'right'
        ? { position: 'absolute', top: 0, bottom: bottom, left: 0, right: side }
        : { position: 'absolute', top: 0, bottom: bottom, left: side, right: 0 }
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: ground(surface) }} />
      <div style={photoStyle}>
        <PhotoFrame
          photo={photo!}
        slot={0}
          interactive={interactive}
          onPan={pan}
          style={{ width: '100%', height: '100%' }}
        />
      </div>
      {l !== 'top' ? (
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: bottom,
            [l]: 0,
            width: side,
            padding: pad(size) * 0.55,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            gap: 16,
          }}
        >
          <Title size={pt(42)} color={ink(surface)}>
            {doc.copy.heading}
          </Title>
          <Body size={pt(13.5)} color={ink(surface)}>
            {doc.copy.body}
          </Body>
        </div>
      ) : (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: side * 0.7,
            padding: pad(size) * 0.5,
          }}
        >
          <Title size={pt(42)} color={ink(surface)}>
            {doc.copy.heading}
          </Title>
        </div>
      )}
      {l !== 'top' ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: bottom,
            padding: `0 ${pad(size) * 0.55}px`,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Body size={pt(12)} color={ink(surface)}>
            {doc.copy.caption}
          </Body>
        </div>
      ) : null}
    </>
  )
}

function B03({ size, doc, photoA, photoB, interactive, panA, panB }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const p = pad(size)
  const maskW = size.width * 0.38
  const maskH = maskW * (192.53 / 217.51)
  const raise = layout.pairPos === 'raised-left' ? -28 : layout.pairPos === 'raised-right' ? 28 : 0
  return (
    <div style={{ position: 'absolute', inset: 0, background: ground(surface), padding: p }}>
      <Title size={pt(36)} color={ink(surface)}>
        {doc.copy.heading}
      </Title>
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: `${layout.gap}%`,
          marginTop: 36,
        }}
      >
        <div style={{ width: maskW, transform: `translateY(${raise}px)` }}>
          <PhotoFrame
            photo={photoA!}
            slot={0}
            clipPath={windowClip(false)}
            interactive={interactive}
            onPan={panA}
            style={{ width: maskW, height: maskH }}
          />
          <Body size={pt(12)} color={ink(surface)} style={{ marginTop: 16 }}>
            {doc.copy.captionA}
          </Body>
        </div>
        <div style={{ width: maskW, transform: `translateY(${-raise}px)` }}>
          <PhotoFrame
            photo={photoB!}
            slot={1}
            clipPath={windowClip(true)}
            interactive={interactive}
            onPan={panB}
            style={{ width: maskW, height: maskH }}
          />
          <Body size={pt(12)} color={ink(surface)} style={{ marginTop: 16 }}>
            {doc.copy.captionB}
          </Body>
        </div>
      </div>
    </div>
  )
}

function B04({ size, doc, photo, interactive, pan }: Inner) {
  const layout = doc.layout
  const surface = doc.surface
  const photoLeft = layout.photoSide !== 'right'
  const half = size.width / 2
  const p = pad(size)
  const paras = doc.copy.body.split(/\n\n+/).filter(Boolean)
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: ground(surface) }} />
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: photoLeft ? 0 : half,
          width: half,
        }}
      >
        <PhotoFrame
          photo={photo!}
        slot={0}
          clipPath={layout.photoEdge === 'window' ? windowClip(!photoLeft) : undefined}
          interactive={interactive}
          onPan={pan}
          style={{ width: '100%', height: '78%' }}
        />
        <div style={{ padding: p }}>
          <Title size={pt(42)} color={ink(surface)}>
            {doc.copy.heading}
          </Title>
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: photoLeft ? half : 0,
          width: half,
          padding: p,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        <Body size={pt(18)} color={ink(surface)}>
          {doc.copy.opening}
        </Body>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 24, flex: 1 }}>
          <Body size={pt(13.5)} color={ink(surface)} style={{ minWidth: 0 }}>
            {paras.filter((_, i) => i % 2 === 0).join('\n\n')}
          </Body>
          <Body size={pt(13.5)} color={ink(surface)} style={{ minWidth: 0 }}>
            {paras.filter((_, i) => i % 2 === 1).join('\n\n')}
          </Body>
        </div>
        <div style={{ background: '#DFE3E8', padding: 20 }}>
          <Title size={pt(24)} color="#14171C">
            {doc.copy.pull}
          </Title>
        </div>
      </div>
    </>
  )
}

function B05({ size, doc, photo, interactive, pan }: Inner) {
  const surface = doc.surface
  const p = pad(size)
  const cols = Array.from({ length: doc.layout.projectCount }, (_, i) => i + 1)
  return (
    <div style={{ position: 'absolute', inset: 0, background: ground(surface), padding: p }}>
      <Title size={pt(36)} color={ink(surface)}>
        {doc.copy.heading}
      </Title>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.min(cols.length, 4)}, minmax(0, 1fr))`,
          gap: 24,
          marginTop: 36,
        }}
      >
        {cols.map((n) => (
          <div key={n} style={{ minWidth: 0 }}>
            <div style={{ height: 180, marginBottom: 16, display: 'flex', alignItems: 'flex-end' }}>
              {n === 1 && doc.layout.photoOn ? (
                <PhotoFrame
                  photo={photo!}
            slot={0}
                  clipPath={windowClip(false)}
                  interactive={interactive}
                  onPan={pan}
                  style={{ width: '100%', height: 180 }}
                />
              ) : n === 3 ? (
                <LotDrawing
                  surface={surface}
                  lots={doc.layout.lots}
                  accent={accentIsOn(doc.accentChoice, doc.accent)}
                  choice={doc.accentChoice}
                  style={{ width: '100%', height: 'auto' }}
                />
              ) : n !== 1 ? (
                <LotMark surface={surface} style={{ width: '46%', height: 'auto' }} />
              ) : null}
            </div>
            <Title size={pt(19)} color={ink(surface)}>
              {doc.copy[`p${n}name`]}
            </Title>
            <Body size={pt(12)} color={ink(surface)} style={{ marginTop: 10, overflowWrap: 'anywhere' }}>
              {doc.copy[`p${n}facts`]}
            </Body>
            <Body size={pt(12)} color={ink(surface)} weight={500} style={{ marginTop: 10 }}>
              {doc.copy[`p${n}credit`]}
            </Body>
          </div>
        ))}
      </div>
    </div>
  )
}

function B06({ size, doc }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const p = pad(size)
  const logoRight = layout.logoPos === 'lower-right'
  const safe = showGraphic(layout)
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
        background: ground(surface),
        padding: p,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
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
          quote={doc.copy.mainLine}
          floors={layout.buildingFloors}
          bays={layout.buildingBays}
          corner={layout.graphicCorner}
          style={safe.graphic}
        />
      ) : null}
      <div style={safe ? { ...safe.text, alignSelf: safe.text.alignSelf } : { position: 'relative', pointerEvents: 'none' }}>
        <Title size={pt(48)} color={ink(surface)} style={{ maxWidth: '100%' }}>
          {doc.copy.heading}
        </Title>
        <Title size={pt(24)} color={ink(surface)} style={{ marginTop: 28 }}>
          {doc.copy.mainLine}
        </Title>
      </div>
      <div
        style={{
          ...(safe ? safe.text : { position: 'relative' }),
          display: 'flex',
          flexDirection: logoRight ? 'row-reverse' : 'row',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 24,
        }}
      >
        <Logo surface={surface} height={42} />
        <div style={{ textAlign: logoRight ? 'left' : 'right', maxWidth: '62%' }}>
          <Body size={pt(15)} color={ink(surface)}>
            {doc.copy.contact}
          </Body>
          {layout.showLegal ? (
            <>
              <Body size={pt(12)} color={mutedInk(surface)} style={{ marginTop: 12 }}>
                {doc.copy.legal}
              </Body>
              <Body size={pt(12)} color={mutedInk(surface)} style={{ marginTop: 8 }}>
                {doc.copy.disclaimer}
              </Body>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function R01({ size, doc, photo, interactive, pan }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const p = pad(size) + 22
  const count = layout.figureCount
  const figures = (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
        gap: 16,
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          {i === 0 ? (
            <HeroNumber
              value={doc.copy.f1}
              unit={doc.copy.f1line}
              surface={surface}
              size={count === 1 ? 200 : 140}
              colour={layout.giantColour}
              copyKey="f1"
              unitKey="f1line"
            />
          ) : (
            <Title size={count === 4 ? pt(36) : pt(48)} color={ink(surface)} copyKey={`f${i + 1}`} slot="hero">
              {doc.copy[`f${i + 1}`]}
            </Title>
          )}
          {i === 0 ? null : (
            <Body size={pt(12)} color={ink(surface)} style={{ marginTop: 8 }} copyKey={`f${i + 1}line`} slot="subhead">
              {doc.copy[`f${i + 1}line`]}
            </Body>
          )}
        </div>
      ))}
    </div>
  )
  const body = (
    <div style={{ display: 'grid', gridTemplateColumns: layout.photoOn ? '1.4fr 0.8fr' : '1fr 1fr', gap: 24 }}>
      <Body size={pt(13.5)} color={ink(surface)} style={{ whiteSpace: 'pre-line' }}>
        {doc.copy.body}
      </Body>
      {layout.photoOn ? (
        <PhotoFrame
          photo={photo!}
        slot={0}
          clipPath={windowClip(false)}
          interactive={interactive}
          onPan={pan}
          style={{ width: '100%', minHeight: 180 }}
        />
      ) : (
        <Body size={pt(13.5)} color={ink(surface)} copyKey="exampleNote">
          {doc.copy.exampleNote || ''}
        </Body>
      )}
    </div>
  )
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: ground(surface),
        padding: p,
        paddingTop: p + 18,
        display: 'flex',
        flexDirection: 'column',
        gap: 28,
      }}
    >
      <Title size={pt(42)} color={ink(surface)} copyKey="heading">
        {doc.copy.heading}
      </Title>
      {layout.figureRow === 'above' ? figures : body}
      {layout.figureRow === 'above' ? body : figures}
    </div>
  )
}

function R02({ size, doc }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const p = pad(size) + 18
  const left = layout.figurePos !== 'right'
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: ground(surface),
        padding: p,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: left ? 'row' : 'row-reverse',
          gap: 36,
          alignItems: 'flex-end',
          marginTop: 36,
        }}
      >
        <HeroNumber
          value={doc.copy.figure}
          unit={doc.copy.figureUnit}
          surface={surface}
          size={doc.copy.figure.replace(/\D/g, '').length > 4 ? 148 : 200}
          colour={layout.giantColour}
        />
        <Title size={pt(28)} color={ink(surface)} copyKey="finding" slot="subhead" style={{ overflowWrap: 'anywhere', maxWidth: '42%', paddingBottom: 12 }}>
          {doc.copy.finding}
        </Title>
      </div>
      <div style={{ height: 1, background: '#8D949D', marginTop: 40, width: '42%' }} />
      <Body size={pt(15)} color={ink(surface)} copyKey="body" style={{ maxWidth: '78%', marginTop: 28 }}>
        {doc.copy.body}
      </Body>
    </div>
  )
}

function R03({ size, doc, photo, interactive, pan }: Inner) {
  const layout = doc.layout
  const surface = doc.surface
  const p = pad(size) + 22
  const photoRight = layout.photoSide !== 'left'
  const photoW = size.width * (layout.maskWidth / 100)
  const paras = leadIns(doc.copy.body)
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: ground(surface),
        padding: p,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Title size={pt(36)} color={ink(surface)} style={{ maxWidth: '78%' }}>
        {doc.copy.heading}
      </Title>
      <div
        style={{
          display: 'flex',
          flexDirection: photoRight ? 'row' : 'row-reverse',
          gap: 28,
          marginTop: 28,
          flex: 1,
          minHeight: 0,
        }}
      >
        <div style={{ flex: 1 }}>
          {paras.map((para) => (
            <Body key={para.lead} size={pt(13.5)} color={ink(surface)} style={{ marginBottom: 16 }}>
              <span style={{ fontWeight: 700 }}>{para.lead}</span>
              {para.rest ? ` ${para.rest}` : ''}
            </Body>
          ))}
        </div>
        <div style={{ width: photoW, display: 'flex', flexDirection: 'column' }}>
          <PhotoFrame
            photo={photo!}
            slot={0}
            clipPath={windowClip(layout.maskMirror)}
            interactive={interactive}
            onPan={pan}
            style={{ width: '100%', flex: 1, minHeight: photoW * 0.9 }}
          />
          <Body size={pt(12)} color={ink(surface)} style={{ marginTop: 12 }}>
            {doc.copy.caption}
          </Body>
        </div>
      </div>
    </div>
  )
}

function R04({ size, doc }: Inner) {
  const layout = doc.layout
  const p = pad(size)
  const n = layout.columns
  const panels: Surface[] = n === 2 ? ['mist', 'cobalt'] : ['mist', 'paper', 'cobalt']
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#F4F6F8', padding: p, paddingTop: p + 22 }}>
      <Title size={pt(36)} color="#14171C">
        {doc.copy.heading}
      </Title>
      {doc.copy.optionsNote ? (
        <Body size={pt(12)} color="#14171C" style={{ marginTop: 8 }} copyKey="optionsNote">
          {doc.copy.optionsNote}
        </Body>
      ) : null}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`,
          gap: 20,
          marginTop: 28,
        }}
      >
        {Array.from({ length: n }, (_, i) => {
          const g = panels[i]
          return (
            <div key={i} style={{ background: ground(g), padding: 22, minHeight: 280, minWidth: 0, overflow: 'hidden' }}>
              <Title size={pt(19)} color={ink(g)}>
                {doc.copy[`c${i + 1}name`]}
              </Title>
              <Body size={pt(12)} color={ink(g)} style={{ marginTop: 14, overflowWrap: 'anywhere' }}>
                {doc.copy[`c${i + 1}text`]}
              </Body>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function R05({ size, doc }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const p = pad(size)
  const n = layout.stages
  const states = Array.from({ length: n }, (_, i) => layout.stageStates[i] ?? 'to-come')
  const words = {
    done: doc.copy.stateDone || 'Done',
    'under-way': doc.copy.stateUnderWay || 'Under way',
    'to-come': doc.copy.stateToCome || 'To come',
  }
  const vertical = layout.strip === 'vertical'
  return (
    <div style={{ position: 'absolute', inset: 0, background: ground(surface), padding: p }}>
      <Title size={pt(36)} color={ink(surface)}>
        {doc.copy.heading}
      </Title>
      <div
        style={{
          display: 'flex',
          flexDirection: vertical ? 'column' : 'row',
          gap: 20,
          marginTop: 40,
          alignItems: vertical ? 'flex-start' : 'flex-end',
        }}
      >
        {states.map((state, i) => (
          <div
            key={i}
            style={{
              flex: vertical ? undefined : 1,
              display: 'flex',
              flexDirection: vertical ? 'row' : 'column',
              gap: 12,
              alignItems: vertical ? 'center' : 'flex-start',
            }}
          >
            <ProgressLot
              state={state}
              surface={surface}
              uid={`${doc.templateId}-${i}-${surface}`}
              accent={accentIsOn(doc.accentChoice, doc.accent)}
              choice={doc.accentChoice}
              active={doc.layout.selectedPart === `stage-${i}`}
              index={i}
            />
            <div>
              <Body size={pt(13.5)} color={ink(surface)} weight={600} copyKey={`s${i + 1}`}>
                {doc.copy[`s${i + 1}`]}
              </Body>
              <Body
                size={pt(12)}
                color={ink(surface)}
                copyKey={state === 'done' ? 'stateDone' : state === 'under-way' ? 'stateUnderWay' : 'stateToCome'}
              >
                {words[state]}
              </Body>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function L01({ size, doc }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const showFront = layout.cardView !== 'back'
  const showBack = layout.cardView !== 'front'
  const both = showFront && showBack
  const faceH = both ? size.height / 2 : size.height
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        background: '#14171C',
      }}
    >
      {showFront ? (
        <div
          className="card-face"
          data-face="front"
          style={{
            width: size.width,
            height: faceH,
            background: ground(surface),
            padding: 28,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {layout.drawing ? (
            <LotDrawing
              surface={surface}
              lots={layout.lots}
              accent={accentIsOn(doc.accentChoice, doc.accent)}
              choice={doc.accentChoice}
              style={{ position: 'absolute', right: 16, bottom: 16, width: '52%' }}
            />
          ) : null}
          <Title size={pt(30)} color={ink(surface)} style={{ position: 'relative', maxWidth: '70%' }}>
            {doc.copy.frontLine}
          </Title>
          <Title size={pt(14)} color={ink(surface)} style={{ position: 'relative', marginTop: 12 }}>
            {doc.copy.mainLine}
          </Title>
          <div style={{ position: 'absolute', left: 28, bottom: 24 }}>
            <Logo surface={surface} height={28} />
          </div>
        </div>
      ) : null}
      {showBack ? (
        <div
          className="card-face"
          data-face="back"
          style={{
            width: size.width,
            height: faceH,
            background: '#F4F6F8',
            color: '#14171C',
            padding: 28,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <Body size={pt(12)} color="#14171C">
              {doc.copy.message}
            </Body>
            <Body size={pt(12)} color="#14171C" style={{ marginTop: 12, whiteSpace: 'pre-line' }}>
              {doc.copy.ways}
            </Body>
          </div>
          <Body size={pt(12)} color="#14171C">
            {doc.copy.contact}
          </Body>
        </div>
      ) : null}
    </div>
  )
}

function L02({ size, doc, photo, interactive, pan }: Inner) {
  const layout = doc.layout
  const p = pad(size)
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: '#F4F6F8',
        padding: p,
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
      }}
    >
      {layout.photoOn ? (
        <PhotoFrame
          photo={photo!}
        slot={0}
          clipPath={layout.photoSide === 'side' ? windowClip(false) : undefined}
          interactive={interactive}
          onPan={pan}
          style={{
            width: layout.photoSide === 'side' ? '38%' : '100%',
            height: layout.photoSide === 'side' ? 220 : 200,
            alignSelf: layout.photoSide === 'side' ? 'flex-end' : 'stretch',
          }}
        />
      ) : null}
      <Title size={pt(42)} color="#14171C">
        {doc.copy.heading}
      </Title>
      <Body size={pt(15)} color="#14171C">
        {doc.copy.opening}
      </Body>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 20 }}>
        {[1, 2, 3].map((n) => (
          <div key={n}>
            <Title size={pt(19)} color="#14171C">
              {doc.copy[`c${n}lead`]}
            </Title>
            <Body size={pt(12)} color="#14171C" style={{ marginTop: 8 }}>
              {doc.copy[`c${n}text`]}
            </Body>
          </div>
        ))}
      </div>
      <Body size={pt(12)} color="#14171C" style={{ whiteSpace: 'pre-line' }}>
        {doc.copy.projects}
      </Body>
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Logo surface="paper" height={36} />
        <Body size={pt(12)} color="#14171C">
          {doc.copy.contact}
        </Body>
      </div>
    </div>
  )
}

function L03({ size, doc, photo, interactive, pan }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const photoShare = layout.splitRatio / 100
  const side = layout.photoSide === 'left' || layout.photoSide === 'right'
  const photoFirst = layout.photoSide !== 'bottom' && layout.photoSide !== 'right'
  return (
    <>
      <div
        style={{
          position: 'absolute',
          ...(side
            ? {
                top: 0,
                bottom: 0,
                left: photoFirst ? 0 : `${(1 - photoShare) * 100}%`,
                width: `${photoShare * 100}%`,
              }
            : {
                left: 0,
                right: 0,
                top: photoFirst ? 0 : `${(1 - photoShare) * 100}%`,
                height: `${photoShare * 100}%`,
              }),
        }}
      >
        <PhotoFrame
          photo={photo!}
        slot={0}
          clipPath={layout.join === 'window' ? windowClip(false) : undefined}
          interactive={interactive}
          onPan={pan}
          style={{ width: '100%', height: '100%' }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          background: ground(surface),
          ...(side
            ? {
                top: 0,
                bottom: 0,
                left: photoFirst ? `${photoShare * 100}%` : 0,
                width: `${(1 - photoShare) * 100}%`,
              }
            : {
                left: 0,
                right: 0,
                top: photoFirst ? `${photoShare * 100}%` : 0,
                height: `${(1 - photoShare) * 100}%`,
              }),
          padding: pad(size) * 0.7,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <Title size={pt(60)} color={ink(surface)}>
            {doc.copy.project}
          </Title>
          <Title size={pt(30)} color={ink(surface)} style={{ marginTop: 12 }}>
            {doc.copy.line}
          </Title>
          <Title size={pt(18)} color={ink(surface)} style={{ marginTop: 16 }}>
            {doc.copy.mainLine}
          </Title>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <Logo surface={surface} height={36} />
          <Body size={pt(14)} color={ink(surface)}>
            {doc.copy.web}
          </Body>
        </div>
      </div>
    </>
  )
}

