import { contentBox, sizeWithin } from '../lib/room'
import { both, chosenLead, leadItem } from '../lib/leads'
import { memo, useRef, type CSSProperties } from 'react'
import { useCopyPlacement } from '../lib/useCopyPlacement'
import { ExtendedCanvas, Lockup } from './ExtendedCanvas'
import { Steps } from './InfoCanvas'
import { PhotoFrame } from '../components/PhotoFrame'
import { ArchGraphic, cornerSafeArea } from '../components/ArchElements'
import { ElementLayers } from '../components/ElementLayers'
import { BlockLayer, type BlockHandlers } from '../components/BlockLayer'
import { blocksOf } from '../lib/blocks'
import {
  Logo,
  LotDrawing,
  LotMark,
} from '../components/Marks'
import { CanvasProvider, canvasValue } from '../lib/canvas'
import { countLines, fitLines, fitTitle, titleLines } from '../lib/fit'
import { Body, hairline, leadColour, maskStyle, pad, Page, photoAt, Rule, Title, unit as socialScale } from './kit'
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
  blockHandlers?: BlockHandlers
  brand?: import('../types').BrandProfile
  pageNumber?: number
  pageCount?: number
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

export const TemplateCanvas = memo(function TemplateCanvas({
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
  blockHandlers,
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
  const blocks = blocksOf(template, doc, size)
  // On the first layouts, anything sent to the back goes behind the page's own artwork.
  const behind = template.blocks ? [] : blocks.filter((block) => (block.z ?? 0) < 0)
  const front = template.blocks ? blocks : blocks.filter((block) => (block.z ?? 0) >= 0)
  // The running title gives way where artwork fills the head of the page.
  const headTaken = Boolean(template.blocks) && blocks.some((block) => block.kind !== 'text' && !block.hidden && block.y < 2 && block.h > 3)
  // Once someone has set it up by hand, it shows on any page and over any artwork.
  const folio = doc.layout.folio ? true : template.category === 'report' && !headTaken
  const surface = doc.surface
  const room = template.blocks ? { x: 0, y: 0, w: 100, h: 100 } : contentBox(template, doc.layout)
  const within = sizeWithin(size, room)
  const inner = within === size ? size : { ...within, edge: Math.round(pad(size) * (room.w >= 100 ? 1 : within.scale ?? 1)) }
  const s = socialScale(inner)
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
      {behind.length > 0 ? <BlockLayer blocks={behind} doc={doc} size={size} interactive={interactive} handlers={blockHandlers} /> : null}
      <div className="page-room" data-room style={room.w < 100 || room.h < 100 ? { position: 'absolute', left: `${room.x}%`, top: `${room.y}%`, width: inner.width, height: inner.height, overflow: 'hidden' } : { display: 'contents' }}>
      {template.id === 'S01' && (
        <S01
          size={inner}
          doc={doc}
          s={s}
          photo={photo}
          interactive={interactive}
          pan={pan(0)}
        />
      )}
      {template.id === 'S02' && (
        <S02 size={inner} doc={doc} s={s} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'S03' && <S03 size={inner} doc={doc} s={s} />}
      {template.id === 'S04' && <S04 size={inner} doc={doc} s={s} />}
      {template.id === 'S05' && (
        <S05 size={inner} doc={doc} s={s} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'S06' && <S06 size={inner} doc={doc} s={s} />}
      {template.id === 'B01' && (
        <B01 size={inner} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'B02' && (
        <B02 size={inner} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'B03' && (
        <B03
          size={inner}
          doc={doc}
          photoA={photo}
          photoB={photoB}
          interactive={interactive}
          panA={pan(0)}
          panB={pan(1)}
        />
      )}
      {template.id === 'B04' && (
        <B04 size={inner} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'B05' && (
        <B05 size={inner} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'B06' && <Lockup template={template} size={inner} doc={doc} />}
      {template.id === 'R01' && (
        <R01 size={inner} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'R02' && <R02 size={inner} doc={doc} />}
      {template.id === 'R03' && (
        <R03 size={inner} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'R04' && <R04 size={inner} doc={doc} />}
      {template.id === 'R05' && <Steps template={template} size={inner} doc={doc} />}
      {template.id === 'L01' && <L01 size={inner} doc={doc} />}
      {template.id === 'L02' && (
        <L02 size={inner} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.id === 'L03' && (
        <L03 size={inner} doc={doc} photo={photo} interactive={interactive} pan={pan(0)} />
      )}
      {template.recipe ? (
        <ExtendedCanvas
          template={template}
          size={inner}
          doc={doc}
          interactive={interactive}
          onPan={onPan}
        />
      ) : null}
      </div>
      {front.length > 0 ? <BlockLayer blocks={front} doc={doc} size={size} interactive={interactive} handlers={blockHandlers} /> : null}
      {folio ? <Folio surface={surface} page={pageNumber} pages={pageCount} pad={pad(size)} scale={size.medium === 'social' ? socialScale(size) * 2 : 1} /> : null}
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
            width={size.width - pad(size) * 2}
            colour={doc.layout.giantColour}
          />
        </div>
      ) : null}
    </div>
    </CanvasProvider>
  )
})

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
      <div style={maskStyle(layout.maskAnchor, layout.maskWidth, size.width, size.height, true)}>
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
        <Logo surface={surface} height={40 * s} />
      </div>
    </>
  )
}

function S03({ size, doc, s = 1 }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const p = pad(size)
  const wide = size.width > size.height * 1.3
  const drawing = layout.drawing && layout.archElement === 'none'
  const textAlign = layout.figurePos === 'centre' ? 'center' : layout.figurePos
  const inner = size.width - p * 2
  const textW = wide && drawing ? inner * 0.46 : inner
  // On square and tall pages the figure and the drawing share the top, with the finding beneath.
  const beside = drawing && !wide && textAlign !== 'center'
  const reverse = textAlign === 'right' || (textAlign === 'left' && layout.drawingSide === 'left')
  const lots = drawing ? (
    <LotDrawing
      surface={surface}
      lots={layout.lots}
      accent={accentIsOn(doc.accentChoice, doc.accent)}
      choice={doc.accentChoice}
      style={wide ? { position: 'absolute', [layout.drawingSide]: p, top: p, width: inner * 0.5, maxHeight: size.height - p * 2 } : beside ? { flex: 1, minWidth: 0, height: size.height * 0.48 } : { width: '100%', flex: 1, minHeight: 0 }}
    />
  ) : null
  return (
    <Page size={size} surface={surface} style={{ alignItems: wide && layout.drawingSide === 'left' ? 'flex-end' : 'stretch', gap: (wide ? 12 : 24) * s }}>
      <div style={{ width: textW, display: 'flex', gap: 28 * s, ...(beside ? { flexDirection: reverse ? 'row-reverse' : 'row', justifyContent: 'space-between' } : { flexDirection: 'column' }) }}>
        <HeroNumber
          value={doc.copy.figure}
          unit={doc.copy.figureUnit}
          unitSize={(wide ? 32 : 44) * s}
          surface={surface}
          size={Math.min(beside ? 420 * s : 340 * s, size.height * (beside ? 0.4 : wide ? 0.26 : 0.34))}
          width={textW * (beside ? 0.42 : 0.8)}
          colour={layout.giantColour}
          style={{ textAlign, flex: '0 0 auto' }}
        />
        {beside ? lots : null}
      </div>
      <Title size={Math.min((beside ? 88 : 76) * s, size.height * (wide ? 0.08 : 0.1))} color={ink(surface)} copyKey="finding" slot="subhead" style={{ width: textW, textAlign }}>
        {doc.copy.finding}
      </Title>
      {beside ? null : lots}
      <div style={{ width: textW, marginTop: 'auto' }}>
        <Body size={wide ? 24 * s : 34 * s} color={ink(surface)} copyKey="credit" style={{ textAlign }}>
          {doc.copy.credit}
        </Body>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 24 * s, marginTop: (wide ? 14 : 24) * s }}>
          {drawing && layout.showCaption ? (
            <Body size={24 * s} color={mutedInk(surface)} copyKey="drawingNote">{doc.copy.drawingNote}</Body>
          ) : <span />}
          <Logo surface={surface} height={40 * s} />
        </div>
      </div>
    </Page>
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
        <Title size={Math.min(168 * s, size.width * 0.15)} color={ink(surface)}>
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
      <Logo surface={surface} height={40 * s} />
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
          <Logo surface={surface} height={cover ? 26 * s : 38 * s} />
        </div>
      </div>
    </>
  )
}

function S06({ size, doc, s: full = 1 }: Inner) {
  // A shallow page steps the type down together, so the block keeps its margins.
  const s = Math.min(full, size.height / 900)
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
        flexDirection: 'column',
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
            <Logo surface={surface} height={40 * s} />
          </div>
        ) : null}
      </div>
    </div>
  )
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
  const maskW = size.width * 0.43
  const maskH = maskW * (192.53 / 217.51)
  const raise = layout.pairPos === 'raised-left' ? -28 : layout.pairPos === 'raised-right' ? 28 : 0
  return (
    <div style={{ position: 'absolute', inset: 0, background: ground(surface), padding: p }}>
      <Title size={pt(50)} color={ink(surface)} copyKey="heading">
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
  // On an upright page the photo sits above the story, because half the width is too narrow for two columns.
  const tall = size.height > size.width
  const half = tall ? size.width : size.width / 2
  const photoH = size.height * 0.5
  const p = pad(size)
  const paras = doc.copy.body.split(/\n\n+/).filter(Boolean)
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, background: ground(surface) }} />
      <div
        style={{
          position: 'absolute',
          top: 0,
          bottom: tall ? undefined : 0,
          height: tall ? photoH : undefined,
          left: photoLeft || tall ? 0 : half,
          width: half,
        }}
      >
        <PhotoFrame
          photo={photo!}
        slot={0}
          clipPath={layout.photoEdge === 'window' ? windowClip(!photoLeft) : undefined}
          interactive={interactive}
          onPan={pan}
          style={{ width: tall ? '78%' : '100%', height: '72%', marginLeft: tall && !photoLeft ? 'auto' : undefined }}
        />
        <div style={{ padding: `${p * 0.5}px ${p}px 0` }}>
          <Title size={fitTitle(doc.copy.heading, half - p * 2, size.height * (tall ? 0.1 : 0.2), pt(48))} color={ink(surface)} copyKey="heading">
            {doc.copy.heading}
          </Title>
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          top: tall ? photoH : 0,
          bottom: 0,
          left: photoLeft && !tall ? half : 0,
          width: half,
          padding: tall ? `0 ${p}px ${p}px` : p,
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
  const cols = Array.from({ length: doc.layout.projectCount }, (_, i) => i + 1)
  const across = cols.length > 4 ? Math.ceil(cols.length / 2) : cols.length
  const rows = Math.ceil(cols.length / across)
  const gap = 28 / rows
  // Two rows share the height, and narrower columns take smaller type.
  const k = rows > 1 || size.scale ? Math.min(1, Math.max(0.62, (((size.width - pad(size) * 2) / across) / pt(210)) * (rows > 1 ? 0.8 : 1))) : 1
  const words = (pt(26) * 1.1 + pt(13.5) * 1.45 * 5 + pt(12) * 1.45 * 2) * k + 34
  const visual = rows > 1 || size.scale ? Math.max(40, Math.min(size.height * 0.36, (size.height - pad(size) * 2 - pt(54) * 2.2) / rows - words - 24)) : size.height * 0.36
  const weedon = cols.find((n) => /weedon/i.test(doc.copy[`p${n}name`] ?? '')) ?? 3
  return (
    <Page size={size} surface={surface}>
      <Title size={pt(54) * (size.scale ?? 1)} color={ink(surface)} copyKey="heading" style={{ maxWidth: '64%' }}>{doc.copy.heading}</Title>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))`, columnGap: 28, rowGap: gap, marginTop: 'auto' }}>
        {cols.map((n) => (
          <div key={n} style={{ minWidth: 0 }}>
            <div style={{ height: visual, marginBottom: 24 / rows, overflow: 'hidden', display: 'flex', alignItems: 'flex-end', background: n === 1 ? undefined : '#DFE3E8', padding: n === 1 ? 0 : 20 / rows }}>
              {n === 1 && doc.layout.photoOn ? (
                <PhotoFrame photo={photo!} slot={0} interactive={interactive} onPan={pan} style={{ width: '100%', height: '100%' }} />
              ) : n === weedon ? (
                <LotDrawing surface="mist" lots={doc.layout.lots} accent={accentIsOn(doc.accentChoice, doc.accent)} choice={doc.accentChoice} style={{ width: '100%', height: rows > 1 || size.scale ? '100%' : 'auto' }} />
              ) : (
                <LotMark surface="mist" style={{ width: '62%', height: 'auto', maxHeight: '100%' }} />
              )}
            </div>
            <Rule surface={surface} />
            <Title size={pt(26) * k} color={ink(surface)} copyKey={`p${n}name`} style={{ marginTop: 16 / rows }}>{doc.copy[`p${n}name`]}</Title>
            <Body size={pt(13.5) * k} color={ink(surface)} copyKey={`p${n}facts`} style={{ marginTop: 12 / rows, minHeight: rows > 1 ? 0 : pt(13.5) * k * 1.45 * 6 }}>{doc.copy[`p${n}facts`]}</Body>
            <Body size={pt(12) * k} color={ink(surface)} weight={600} copyKey={`p${n}credit`} style={{ marginTop: 12 / rows, minHeight: rows > 1 ? 0 : pt(12) * k * 1.45 * 2 }}>{doc.copy[`p${n}credit`]}</Body>
          </div>
        ))}
      </div>
    </Page>
  )
}

function R01({ size, doc, photo, interactive, pan }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const p = pad(size)
  const inner = size.width - p * 2
  const count = layout.figureCount
  const gap = 24
  const top = chosenLead(layout.accentIndex, count)
  // More than five figures sit on two rows, so each stays large enough to read.
  const across = count > 5 ? Math.ceil(count / 2) : count
  const cell = (inner - gap * (across - 1)) / across
  const list = Array.from({ length: count }, (_, i) => i + 1)
  const rows = Math.ceil(count / across)
  // With less room, or more figures, everything steps down together until it fits.
  const headline = fitTitle(doc.copy.heading, inner * 0.86, size.height * 0.24, pt(50))
  const room = size.height - p * 2 - 30
  let k = 1
  const biggest = fitLines(list.map((n) => doc.copy[`f${n}`] ?? ''), cell, count === 1 ? 260 : 150)
  const needs = () => titleLines(doc.copy.heading ?? '', inner * 0.86, headline * k) * headline * k * 1.05 + 88 * k
    + rows * (biggest * k + 24 + Math.max(...list.map((n) => countLines(doc.copy[`f${n}line`] ?? '', cell, pt(13) * k, false))) * pt(13) * k * 1.45) + gap * (rows - 1)
    + countLines(doc.copy.body ?? '', (inner - 32) * 0.6, pt(14) * k, false) * pt(14) * k * 1.45
  while (k > 0.6 && needs() > room) k -= 0.04
  const figure = biggest * k
  const figures = (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))`, gap }}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} {...leadItem(i, top)} data-rule={`${both(leadColour(surface, layout.tone), hairline(surface))}|4|1`} style={{ borderTop: `${i === top ? 4 : 1}px solid ${i === top ? leadColour(surface, layout.tone) : hairline(surface)}`, paddingTop: i === top ? 17 : 20 }}>
          <HeroNumber value={doc.copy[`f${i + 1}`]} unit={doc.copy[`f${i + 1}line`]} unitSize={pt(13) * k} surface={surface} size={figure} width={cell} colour={layout.giantColour} lead={i === top} copyKey={`f${i + 1}`} unitKey={`f${i + 1}line`} />
        </div>
      ))}
    </div>
  )
  const body = (
    <div style={{ flex: 1, display: 'flex', gap: 32, minHeight: 0, alignItems: layout.figureRow === 'above' ? 'flex-end' : 'flex-start' }}>
      <Body size={pt(14) * k} color={ink(surface)} copyKey="body" style={{ flex: 1.5 }}>{doc.copy.body}</Body>
      {layout.photoOn ? (
        <PhotoFrame photo={photo!} slot={0} interactive={interactive} onPan={pan} style={{ flex: 1, height: '100%' }} />
      ) : (
        <Body size={pt(12)} color={mutedInk(surface)} copyKey="exampleNote" style={{ flex: 0.8 }}>{doc.copy.exampleNote || ''}</Body>
      )}
    </div>
  )
  return (
    <Page size={size} surface={surface} report style={{ gap: 44 * k }}>
      <Title size={headline * k} color={ink(surface)} copyKey="heading" style={{ maxWidth: '86%' }}>{doc.copy.heading}</Title>
      {layout.figureRow === 'above' ? figures : body}
      {layout.figureRow === 'above' ? body : figures}
    </Page>
  )
}

function R02({ size, doc }: Inner) {
  const surface = doc.surface
  const layout = doc.layout
  const inner = size.width - pad(size) * 2
  const long = doc.copy.body.length > 700
  return (
    <Page size={size} surface={surface} report>
      <HeroNumber value={doc.copy.figure} unit={doc.copy.figureUnit} unitSize={pt(24)} surface={surface} size={long ? 220 : 380} width={inner} colour={layout.giantColour} lead style={{ textAlign: layout.figurePos === 'right' ? 'right' : 'left' }} />
      <Rule surface={surface} strong style={{ marginTop: long ? 28 : 'auto' }} />
      <Title size={fitTitle(doc.copy.finding, inner * 0.86, size.height * 0.16, pt(38))} color={ink(surface)} copyKey="finding" slot="subhead" style={{ marginTop: 22, maxWidth: '86%' }}>{doc.copy.finding}</Title>
      <Body size={pt(long ? 13.5 : 15)} color={ink(surface)} copyKey="body" style={{ maxWidth: '82%', marginTop: 24 }}>{doc.copy.body}</Body>
    </Page>
  )
}

function R03({ size, doc, photo, interactive, pan }: Inner) {
  const layout = doc.layout
  const surface = doc.surface
  const p = pad(size) + 24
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
  const n = doc.layout.columns
  const surface = doc.surface
  const wide = size.width > size.height
  const panels: Surface[] = n === 2 ? ['mist', 'cobalt'] : ['mist', 'basalt', 'cobalt', 'mist']
  // More columns, or more bands on an upright page, take smaller type and tighter edges.
  const k = Math.max(0.6, Math.min(1, (wide ? 4 : 4.4) / n, Math.sqrt(size.scale ?? 1)))
  return (
    <Page size={size} surface={surface} report>
      <Title size={pt(50)} color={ink(surface)} copyKey="heading">{doc.copy.heading}</Title>
      {doc.copy.optionsNote ? <Body size={pt(12)} color={mutedInk(surface)} style={{ marginTop: 10 }} copyKey="optionsNote">{doc.copy.optionsNote}</Body> : null}
      <div style={{ flex: 1, display: 'flex', flexDirection: wide ? 'row' : 'column', gap: 12, marginTop: 32, minHeight: 0 }}>
        {Array.from({ length: n }, (_, i) => {
          const g = panels[i % panels.length]
          return (
            <div key={i} style={{ flex: '1 1 0', background: ground(g), padding: 28 * k, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: !wide && n > 4 ? 'row' : 'column', justifyContent: 'space-between', gap: 20 * k }}>
              <Title size={pt(28) * k} color={ink(g)} copyKey={`c${i + 1}name`}>{doc.copy[`c${i + 1}name`]}</Title>
              <Body size={pt(14) * Math.max(0.78, k)} color={ink(g)} copyKey={`c${i + 1}text`} style={{ maxWidth: wide ? undefined : !wide && n > 4 ? '62%' : '78%' }}>{doc.copy[`c${i + 1}text`]}</Body>
            </div>
          )
        })}
      </div>
    </Page>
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
              style={{ position: 'absolute', right: 28, top: 28, width: '40%', height: faceH - 56 }}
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
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${layout.columns > 4 ? Math.ceil(layout.columns / 2) : layout.columns}, minmax(0, 1fr))`, gap: 20 }}>
        {Array.from({ length: layout.columns }, (_, i) => i + 1).map((n) => (
          <div key={n}>
            <Title size={pt(layout.columns > 3 ? 15 : 19)} color="#14171C" copyKey={`c${n}lead`}>
              {doc.copy[`c${n}lead`]}
            </Title>
            <Body size={pt(layout.columns > 3 ? 10.5 : 12)} color="#14171C" copyKey={`c${n}text`} style={{ marginTop: 8 }}>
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

