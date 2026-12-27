import type { CSSProperties, ReactNode } from 'react'
import { ArchGraphic, cornerSafeArea } from '../components/ArchElements'
import { LotDrawing, LotMark, Logo } from '../components/Marks'
import { HeroNumber } from '../components/HeroNumber'
import { useCanvas } from '../lib/canvas'
import { accentIsOn, COLOUR, ground, ink, mutedInk, windowClip } from '../lib/brand'
import { fitTitle, titleLines } from '../lib/fit'
import { formatM2, totalSqm } from '../lib/lots'
import { colourHex } from '../data/brandKit'
import { colourForPart, partFill } from '../lib/parts'
import { hasInfoView, InfoCanvas } from './InfoCanvas'
import {
  Body,
  copyOf,
  hairline,
  Mark,
  maskStyle,
  pad,
  Page,
  Photo,
  Rule,
  Title,
  typeSize,
  unit,
  WINDOW_RATIO,
  WindowPhoto,
  type CanvasProps,
} from './kit'
import type { Family, SizeSpec, StudioDoc, Surface } from '../types'

const VIEWS: Partial<Record<Family, (props: CanvasProps) => ReactNode>> = {
  'window-reveal': WindowReveal,
  'dusk-split': PhotoSplit,
  teaser: PhotoSplit,
  'quote-edge': PhotoSplit,
  chapter: PhotoSplit,
  sign: Sign,
  'twin-window': TwinWindow,
  'compare-photos': ComparePhotos,
  'lot-divider': LotDivider,
  lframe: LFrame,
  statement: Statement,
  invite: Statement,
  'photo-band': PhotoBand,
  materials: PhotoBand,
  'stepped-strip': PhotoBand,
  'suburb-lockup': Suburb,
  'suburb-context': Suburb,
  'side-column': Suburb,
  'apartment-frame': MaskedPage,
  breather: MaskedPage,
  impact: MaskedPage,
  lockup: Lockup,
  'lot-bars': LotBars,
  briefing: Briefing,
}

export function ExtendedCanvas(props: CanvasProps) {
  const family = props.template.recipe?.family
  if (hasInfoView(family)) return <InfoCanvas {...props} />
  const View = family && VIEWS[family]
  return View ? <View {...props} /> : null
}

/** Reads the copy a layout needs, skipping lines that repeat the title or each other. */
function distinct(doc: StudioDoc, keys: string[], title: string): { key: string; text: string }[] {
  const seen = new Set([title.trim()])
  return keys.flatMap((key) => {
    const text = copyOf(doc, key).trim()
    if (!text || seen.has(text)) return []
    seen.add(text)
    return [{ key, text }]
  })
}

function titleOf(doc: StudioDoc): { key: string; text: string } {
  const key = ['title', 'heading', 'mainLine', 'project'].find((name) => doc.copy[name] != null) ?? 'title'
  return { key, text: copyOf(doc, key) }
}

function frame({ size, doc, template }: CanvasProps) {
  const p = pad(size)
  return {
    p,
    report: template.category === 'report',
    top: template.category === 'report' ? p + 40 : p,
    surface: doc.surface,
    colour: ink(doc.surface),
    title: titleOf(doc),
    layout: doc.layout,
    wide: size.width > size.height,
    gap: size.medium === 'social' ? 28 * unit(size) : 24,
  }
}

/** Splits the page between photo and panel, on whichever side the photo sits. */
function splitBoxes(size: SizeSpec, side: string, share: number) {
  const vertical = side === 'left' || side === 'right'
  const first = side !== 'bottom' && side !== 'right'
  const box = (from: number, length: number): CSSProperties =>
    vertical
      ? { position: 'absolute', top: 0, bottom: 0, left: `${from * 100}%`, width: `${length * 100}%` }
      : { position: 'absolute', left: 0, right: 0, top: `${from * 100}%`, height: `${length * 100}%` }
  return {
    vertical,
    first,
    photo: box(first ? 0 : 1 - share, share),
    panel: box(first ? share : 0, 1 - share),
    panelW: vertical ? size.width * (1 - share) : size.width,
    panelH: vertical ? size.height : size.height * (1 - share),
    photoW: vertical ? size.width * share : size.width,
    photoH: vertical ? size.height : size.height * share,
  }
}

function JoinBite({ surface, first, vertical, w, h }: { surface: Surface; first: boolean; vertical: boolean; w: number; h: number }) {
  const biteW = Math.min(Math.min(w, h) * 0.42, (vertical ? w : h) * 0.34, 260)
  const biteH = biteW * WINDOW_RATIO
  return (
    <div
      style={{
        position: 'absolute',
        width: biteW,
        height: biteH,
        background: ground(surface),
        clipPath: windowClip(!first),
        ...(vertical
          ? { top: (h - biteH) / 2, [first ? 'right' : 'left']: -biteW * 0.18 }
          : { left: (w - biteW) / 2, [first ? 'bottom' : 'top']: -biteH * 0.18 }),
      }}
    />
  )
}

function WindowReveal(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, surface, colour, layout, title } = frame(props)
  const panel = template.recipe?.panel ?? 'bottom'
  const side = panel === 'left' || panel === 'right'
  const inner = side ? size.width * 0.38 - p : size.width - p * 3
  const lines = distinct(doc, ['line', 'body', 'caption', 'descriptor', 'contact'], title.text)
  return (
    <>
      <Photo doc={doc} slot={0} style={{ position: 'absolute', inset: 0 }} />
      <div style={{ position: 'absolute', inset: 0, background: COLOUR.basalt, opacity: 0.42 }} />
      <div style={maskStyle(layout.maskAnchor, layout.maskWidth, size.width, size.height)}>
        <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} clip={windowClip(layout.maskMirror)} style={{ width: '100%', height: '100%' }} />
      </div>
      <div
        style={{
          position: 'absolute',
          background: ground(surface),
          padding: p * 0.5,
          ...(side
            ? { top: p, bottom: p, [panel]: p, width: '38%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }
            : { left: p, right: p, [panel === 'top' ? 'top' : 'bottom']: p }),
        }}
      >
        <Title size={fitTitle(title.text, inner, size.height * (side ? 0.5 : 0.2), typeSize(size, 112, side ? 38 : 48))} color={colour} copyKey={title.key}>
          {title.text}
        </Title>
        {lines.map((line, i) => (
          <Body key={line.key} size={typeSize(size, 34, 14)} color={i === 0 ? colour : mutedInk(surface)} copyKey={line.key} style={{ marginTop: i === 0 ? 14 : 8 }}>
            {line.text}
          </Body>
        ))}
        {template.logo !== 'none' ? <div style={{ marginTop: p * 0.4 }}><Mark template={template} doc={doc} size={size} /></div> : null}
      </div>
    </>
  )
}

function PhotoSplit(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, surface, colour, layout, title } = frame(props)
  const share = (layout.splitRatio || template.recipe?.photoShare || 62) / 100
  const box = splitBoxes(size, layout.photoSide, share)
  const inset = Math.min(p, box.panelH * 0.14, box.panelW * 0.12)
  const lines = distinct(doc, ['line', 'caption', 'body', 'contact', 'web'], title.text)
  const words = lines.reduce((total, line) => total + line.text.length, 0)
  const room = box.panelH - inset * 2 - (template.logo === 'none' ? 0 : 60 * unit(size))
  return (
    <>
      <div style={{ ...box.photo, overflow: 'hidden' }}>
        <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ width: '100%', height: '100%' }} />
        {layout.join === 'window' ? <JoinBite surface={surface} first={box.first} vertical={box.vertical} w={box.photoW} h={box.photoH} /> : null}
      </div>
      <div style={{ ...box.panel, background: ground(surface), padding: inset, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'space-between', gap: 20 }}>
        <div>
          <Title size={fitTitle(title.text, box.panelW - inset * 2, room * (words > 160 ? 0.4 : 0.6), typeSize(size, 124, 54))} color={colour} copyKey={title.key}>
            {title.text}
          </Title>
          {lines.map((line, i) => (
            <Body key={line.key} size={typeSize(size, i === 0 ? 34 : 28, i === 0 ? 14 : 12)} color={i === 0 ? colour : mutedInk(surface)} copyKey={line.key} style={{ marginTop: i === 0 ? 14 : 10 }}>
              {line.text}
            </Body>
          ))}
        </div>
        <Mark template={template} doc={doc} size={size} />
      </div>
    </>
  )
}

/** Read from a moving car, so everything is scaled to the height of the board. */
function Sign(props: CanvasProps) {
  const { doc, size, interactive, onPan } = props
  const { surface, colour, layout } = frame(props)
  const h = size.height
  const box = splitBoxes(size, layout.photoSide === 'right' ? 'right' : 'left', (layout.splitRatio || 46) / 100)
  const inset = h * 0.1
  const name = copyOf(doc, 'project', copyOf(doc, 'title'))
  const line = copyOf(doc, 'line', copyOf(doc, 'caption'))
  const w = box.panelW - inset * 2
  return (
    <>
      <div style={box.photo}><Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ width: '100%', height: '100%' }} /></div>
      <div style={{ ...box.panel, background: ground(surface), padding: inset, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <Title size={fitTitle(name, w, h * 0.34, h * 0.24)} color={colour} copyKey="project">{name}</Title>
          <Title size={fitTitle(line, w, h * 0.2, h * 0.075)} color={colour} copyKey="line" style={{ marginTop: h * 0.035 }}>{line}</Title>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: h * 0.04 }}>
          {layout.showLogo ? <Logo surface={surface} height={h * 0.1} /> : null}
          <Title size={fitTitle(copyOf(doc, 'web'), w, h * 0.1, h * 0.07)} color={colour} copyKey="web" slot="footer">{copyOf(doc, 'web')}</Title>
        </div>
      </div>
    </>
  )
}

function TwinWindow(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, report, surface, colour, title, gap } = frame(props)
  const wide = size.width >= size.height
  const inner = size.width - p * 2
  const titlePx = fitTitle(title.text, inner, size.height * 0.16, typeSize(size, 88, 40))
  const caption = typeSize(size, 28, 12)
  const spare = size.height - p * 2 - (report ? 40 : 0) - titlePx * 1.05 * titleLines(title.text, inner, titlePx) - caption * 2.6 - gap * 2.2 - (template.logo === 'none' ? 0 : 68 * unit(size))
  // Windows that lean the same way nest, so the second sits half a window lower, as in the logo.
  const nest = 0.52
  const w = wide ? (inner - gap) / 2 : Math.min(inner, spare / (1 + nest) / WINDOW_RATIO)
  const h = w * WINDOW_RATIO
  return (
    <Page size={size} surface={surface} report={report}>
      <Title size={titlePx} color={colour} copyKey={title.key}>{title.text}</Title>
      <div style={{ position: 'relative', flex: 1, minHeight: 0, marginTop: gap }}>
        {[0, 1].map((slot) => (
          <div key={slot} style={{ position: 'absolute', width: w, left: wide ? slot * (w + gap) : (inner - w) / 2, top: wide ? 0 : slot * h * nest }}>
            <WindowPhoto doc={doc} slot={slot} interactive={interactive} onPan={onPan} mirror={wide && slot === 1} width="100%" />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap, marginBottom: template.logo === 'none' ? 0 : gap }}>
        {['captionA', 'captionB'].map((key) => (
          <div key={key} style={{ flex: 1, borderTop: `1px solid ${hairline(surface)}`, paddingTop: 12 }}>
            <Body size={caption} color={colour} copyKey={key}>{copyOf(doc, key)}</Body>
          </div>
        ))}
      </div>
      <Mark template={template} doc={doc} size={size} />
    </Page>
  )
}

function ComparePhotos(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, surface, colour, title, layout, gap } = frame(props)
  const share = (layout.splitRatio || 50) / 100
  return (
    <div style={{ position: 'absolute', inset: 0, background: ground(surface), display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, display: 'flex', gap: 4, minHeight: 0 }}>
        {[share, 1 - share].map((part, slot) => (
          <Photo key={slot} doc={doc} slot={slot} interactive={interactive} onPan={onPan} style={{ flex: `${part} 1 0`, height: '100%' }} />
        ))}
      </div>
      <div style={{ padding: `${p * 0.6}px ${p}px`, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap }}>
        <div style={{ minWidth: 0 }}>
          <Title size={typeSize(size, size.id === 'linkedin' ? 60 : 84, 40)} color={colour} copyKey={title.key}>{title.text}</Title>
          <div style={{ display: 'flex', gap, marginTop: 10 }}>
            {['captionA', 'captionB'].map((key) => <Body key={key} size={typeSize(size, 26, 12)} color={colour} copyKey={key}>{copyOf(doc, key)}</Body>)}
          </div>
        </div>
        <Mark template={template} doc={doc} size={size} />
      </div>
    </div>
  )
}

function LotDivider(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, surface, colour, title, layout, gap } = frame(props)
  const photo = template.photoSlots > 0 && layout.photoOn
  const share = photo ? 0.36 : 0
  const w = size.width * (1 - share) - p * (photo ? 1.7 : 2)
  return (
    <div style={{ position: 'absolute', inset: 0, background: ground(surface), display: 'flex', flexDirection: layout.photoSide === 'right' ? 'row-reverse' : 'row' }}>
      {photo ? <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ width: `${share * 100}%`, height: '100%', flex: '0 0 auto' }} /> : null}
      <div style={{ flex: 1, minWidth: 0, padding: photo ? `${p}px ${p * 0.85}px` : p, display: 'flex', flexDirection: 'column' }}>
        <Title size={fitTitle(title.text, w, size.height * 0.24, typeSize(size, 104, 44))} color={colour} copyKey={title.key}>{title.text}</Title>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', minHeight: 0, padding: `${gap * 0.6}px 0` }}>
          {layout.drawing ? (
            <LotDrawing surface={surface} lots={layout.lots} accent={accentIsOn(doc.accentChoice, doc.accent)} choice={doc.accentChoice} style={{ width: '100%', maxHeight: '100%' }} />
          ) : (
            <LotMark surface={surface} style={{ width: '56%' }} />
          )}
        </div>
        <Body size={typeSize(size, 30, 14)} color={colour} copyKey="body">{copyOf(doc, 'body')}</Body>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap, marginTop: gap * 0.8 }}>
          <Body size={typeSize(size, 24, 11)} color={mutedInk(surface)} copyKey="drawingNote">{copyOf(doc, 'drawingNote')}</Body>
          <Mark template={template} doc={doc} size={size} />
        </div>
      </div>
    </div>
  )
}

function LFrame(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, surface, colour, title, layout, gap } = frame(props)
  const side = `${layout.lSide === 'top' ? Math.min(layout.sideBand, 12) : layout.sideBand}%`
  const bottom = size.height * Math.max(layout.bottomBand / 100, size.medium === 'social' ? 0.3 : 0.24)
  const lines = distinct(doc, ['body', 'caption'], title.text)
  return (
    <>
      <div style={{ position: 'absolute', top: layout.lSide === 'top' ? side : 0, bottom, left: layout.lSide === 'left' ? side : 0, right: layout.lSide === 'right' ? side : 0 }}>
        <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ width: '100%', height: '100%' }} />
      </div>
      <div style={{ position: 'absolute', left: p, right: p, bottom: 0, height: bottom, display: 'flex', alignItems: 'center', gap: gap * 1.4 }}>
        <div style={{ flex: '0 0 46%' }}>
          <Title size={fitTitle(title.text, (size.width - p * 2) * 0.46, bottom * 0.76, typeSize(size, 84, 42))} color={colour} copyKey={title.key}>{title.text}</Title>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {lines.map((line, i) => (
            <Body key={line.key} size={typeSize(size, 28, 13)} color={i === 0 ? colour : mutedInk(surface)} copyKey={line.key}>{line.text}</Body>
          ))}
        </div>
      </div>
      <div style={{ position: 'absolute', left: p, top: p }}><Mark template={template} doc={doc} size={size} /></div>
    </>
  )
}

function Statement(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, surface, colour, title, layout, gap } = frame(props)
  const corner = (layout.drawing || template.recipe?.graphic) && layout.graphicCorner !== 'off'
  const inner = size.width - p * 2
  const max = size.medium === 'social' ? 168 * unit(size) : Math.min(size.width, size.height) * 0.13
  const when = copyOf(doc, 'when')
  const contact = copyOf(doc, 'contact')
  const text = copyOf(doc, 'body')
  const graphicW = inner * 0.52
  return (
    <Page size={size} surface={surface}>
      {corner ? (
        <ArchGraphic
          element={layout.archElement === 'none' ? 'lot-grid' : layout.archElement}
          surface={surface}
          lots={layout.lots}
          stages={layout.stages}
          stageStates={layout.stageStates}
          quote={title.text}
          floors={layout.buildingFloors}
          bays={layout.buildingBays}
          style={{ position: 'absolute', width: graphicW, height: 'auto', zIndex: 2, [layout.graphicCorner.startsWith('upper') ? 'top' : 'bottom']: layout.graphicCorner.startsWith('upper') ? p : p + 90, [layout.graphicCorner.endsWith('left') ? 'left' : 'right']: p }}
        />
      ) : null}
      {template.photoSlots > 0 ? <WindowPhoto doc={doc} slot={0} interactive={interactive} onPan={onPan} width="54%" /> : null}
      <div style={{ marginTop: layout.textPos === 'top' ? 0 : 'auto', marginBottom: layout.textPos === 'bottom' ? 0 : 'auto', position: 'relative', zIndex: 3 }}>
        <Title size={fitTitle(title.text, inner, size.height * 0.42, max)} color={colour} copyKey={title.key}>{title.text}</Title>
        <Body size={typeSize(size, 40, 15)} color={colour} copyKey="body" style={{ marginTop: gap, maxWidth: size.width > size.height * 1.6 ? '58%' : '88%', lineHeight: 1.4 }}>{text}</Body>
        {when ? <Title size={typeSize(size, 52, 22)} color={colour} copyKey="when" slot="body" style={{ marginTop: gap }}>{when}</Title> : null}
      </div>
      <div style={{ marginTop: gap, position: 'relative', zIndex: 3 }}>
        <Rule surface={surface} style={{ marginBottom: gap * 0.8 }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap, flexWrap: 'wrap' }}>
          {contact ? <Body size={typeSize(size, 28, 11.5)} color={colour} copyKey="contact">{contact}</Body> : null}
          <Mark template={template} doc={doc} size={size} />
        </div>
      </div>
    </Page>
  )
}

/** Three photos set edge to edge. The first leads, or each steps down in turn. */
function PhotoBand(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, top, surface, colour, title, gap } = frame(props)
  const stepped = template.recipe?.family === 'stepped-strip'
  const flat = size.id === 'linkedin'
  return (
    <div style={{ position: 'absolute', inset: 0, background: ground(surface), display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: `${flat ? p * 0.6 : top}px ${p}px ${gap}px`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap }}>
        <Title size={fitTitle(title.text, (size.width - p * 2) * (template.logo === 'none' ? 0.8 : 0.66), size.height * 0.2, typeSize(size, flat ? 56 : 84, 44))} color={colour} copyKey={title.key}>{title.text}</Title>
        <Mark template={template} doc={doc} size={size} />
      </div>
      <div style={{ flex: 1, display: 'flex', gap: 4, minHeight: 0 }}>
        {['captionA', 'captionB', 'captionC'].map((key, slot) => (
          <div key={key} style={{ flex: stepped ? '1 1 0' : `${slot === 0 ? 1.7 : 1} 1 0`, minWidth: 0, display: 'flex', flexDirection: 'column', paddingTop: stepped ? `${slot * 5}%` : 0 }}>
            <Photo doc={doc} slot={slot} interactive={interactive} onPan={onPan} style={{ width: '100%', flex: 1, minHeight: 0 }} />
            <div style={{ padding: `${gap * 0.5}px ${gap * 0.5}px ${flat ? gap * 0.6 : p * 0.6}px ${slot === 0 ? p : 0}px` }}>
              <Body size={typeSize(size, 26, 12)} color={colour} copyKey={key}>{copyOf(doc, key)}</Body>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Suburb(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, top, surface, colour, title, layout, gap } = frame(props)
  const family = template.recipe?.family
  const share = (layout.splitRatio || 48) / 100
  const across = family === 'suburb-lockup' || layout.photoSide === 'bottom' || layout.photoSide === 'top' || (family === 'suburb-context' && size.height > size.width)
  const side = across ? (layout.photoSide === 'top' ? 'top' : family === 'side-column' ? 'top' : 'bottom') : layout.photoSide === 'right' ? 'right' : 'left'
  const box = splitBoxes(size, side, share)
  const inset = across ? p : Math.min(p, box.panelW * 0.12)
  const w = box.panelW - inset * 2
  const lead = ['body', 'opening', 'caption'].find((key) => copyOf(doc, key)) ?? 'body'
  const rest = distinct(doc, ['opening', 'body', 'caption', 'credit'].filter((key) => key !== lead), copyOf(doc, lead))
  const columns = across && size.medium === 'print'
  return (
    <>
      <div style={{ ...box.photo, overflow: 'hidden' }}>
        <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ width: '100%', height: '100%' }} />
        {layout.photoEdge === 'window' || layout.join === 'window' ? <JoinBite surface={surface} first={box.first} vertical={box.vertical} w={box.photoW} h={box.photoH} /> : null}
      </div>
      <div style={{ ...box.panel, background: ground(surface), padding: inset, paddingTop: side === 'top' ? inset * 0.9 : top, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap }}>
        <Title size={fitTitle(title.text, w, box.panelH * (across ? 0.36 : 0.44), typeSize(size, 128, 56))} color={colour} copyKey={title.key}>{title.text}</Title>
        <div style={{ display: 'flex', flexDirection: 'column', gap: gap * 0.8 }}>
          <div style={{ display: 'flex', flexDirection: columns ? 'row' : 'column', gap: columns ? gap : 10 }}>
            <Body size={typeSize(size, 34, 14.5)} color={colour} copyKey={lead} style={{ flex: columns ? 1.5 : undefined }}>{copyOf(doc, lead)}</Body>
            {rest.length ? (
              <div style={{ flex: columns ? 1 : undefined, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {rest.map((line) => <Body key={line.key} size={typeSize(size, 27, 12)} color={mutedInk(surface)} copyKey={line.key}>{line.text}</Body>)}
              </div>
            ) : null}
          </div>
          <Mark template={template} doc={doc} size={size} />
        </div>
      </div>
    </>
  )
}

function MaskedPage(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, report, surface, colour, title, layout, gap, wide } = frame(props)
  const photo = template.photoSlots > 0 && layout.photoOn !== false
  const quiet = template.recipe?.family === 'breather'
  const figure = copyOf(doc, 'figure')
  const inner = size.width - p * 2
  const maskW = quiet ? Math.max(layout.maskWidth, wide ? 56 : 78) : layout.maskWidth
  const textW = photo && wide ? inner * 0.44 : inner
  return (
    <Page size={size} surface={surface} report={report}>
      {photo ? (
        <div style={quiet || !figure ? maskStyle(layout.maskAnchor, maskW, size.width, size.height) : maskStyle(layout.maskAnchor === 'right' ? 'upper-right' : layout.maskAnchor, Math.max(maskW, 48), size.width, size.height)}>
          <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} clip={windowClip(layout.maskMirror)} style={{ width: '100%', height: '100%' }} />
        </div>
      ) : null}
      <div style={{ position: 'relative', width: figure && photo ? inner * 0.5 : textW, marginTop: layout.textPos === 'centre' && quiet ? 'auto' : 0, marginBottom: layout.textPos === 'centre' && quiet ? 'auto' : 0 }}>
        <Title size={fitTitle(title.text, figure && photo ? inner * 0.5 : textW, size.height * 0.22, typeSize(size, 96, quiet ? 64 : 48))} color={colour} copyKey={title.key}>{title.text}</Title>
      </div>
      <div style={{ marginTop: 'auto', position: 'relative' }}>
        {figure ? (
          <>
            <HeroNumber value={figure} surface={surface} size={typeSize(size, 260, 170)} width={inner} lead colour={layout.giantColour} />
            <Title size={typeSize(size, 48, 24)} color={colour} copyKey="finding" slot="subhead" style={{ marginTop: figure.startsWith('[') ? 40 : 18 }}>{copyOf(doc, 'finding')}</Title>
          </>
        ) : null}
        {copyOf(doc, 'body') ? (
          <Body size={typeSize(size, 32, 15)} color={colour} copyKey="body" style={{ marginTop: 14, maxWidth: wide ? '44%' : '78%' }}>{copyOf(doc, 'body')}</Body>
        ) : null}
        <Rule surface={surface} style={{ margin: `${gap}px 0 12px` }} />
        <Body size={typeSize(size, 26, 11.5)} color={mutedInk(surface)} copyKey="caption">{copyOf(doc, 'caption')}</Body>
      </div>
    </Page>
  )
}

/** Closing page. Contact details run the full width under a rule, so no address breaks mid-word. */
export function Lockup(props: CanvasProps) {
  const { doc, size, template } = props
  const { p, report, surface, colour, layout, gap, wide } = frame(props)
  const graphic = layout.graphic && layout.graphicCorner !== 'off'
  const inner = size.width - p * 2
  const safe = cornerSafeArea(layout.graphicCorner === 'off' ? 'upper-right' : layout.graphicCorner, size.width, size.height, p, wide ? 0.26 : 0.36)
  const upper = layout.graphicCorner.startsWith('upper')
  const headW = graphic && (upper || wide) ? inner - safe.graphicWidth - gap : inner
  const contact = copyOf(doc, 'contact')
  const web = copyOf(doc, 'web')
  const small = ['legal', 'disclaimer'].filter((key) => layout.showLegal && copyOf(doc, key))
  const onLeft = graphic && upper && layout.graphicCorner.endsWith('left')
  return (
    <Page size={size} surface={surface} report={report}>
      {graphic ? (
        <ArchGraphic
          element={layout.archElement === 'none' ? 'building' : layout.archElement}
          surface={surface}
          lots={layout.lots}
          stages={layout.stages}
          stageStates={layout.stageStates}
          quote={copyOf(doc, 'mainLine')}
          floors={layout.buildingFloors}
          bays={layout.buildingBays}
          style={{ ...safe.graphic, ...(upper ? { top: report ? p + 40 : p } : { bottom: size.height * 0.3 }) }}
        />
      ) : null}
      <div style={{ width: headW, marginLeft: onLeft ? 'auto' : 0 }}>
        <Title size={fitTitle(copyOf(doc, 'heading'), headW, size.height * 0.3, typeSize(size, 120, 64))} color={colour} copyKey="heading">{copyOf(doc, 'heading')}</Title>
        <Title size={typeSize(size, 48, 24)} color={colour} copyKey="mainLine" style={{ marginTop: gap }}>{copyOf(doc, 'mainLine')}</Title>
      </div>
      <div style={{ marginTop: 'auto' }}>
        {layout.showLogo ? (
          <div style={{ display: 'flex', justifyContent: layout.logoPos === 'lower-right' ? 'flex-end' : 'flex-start' }}>
            <Logo surface={surface} height={template.category === 'social' ? 60 * unit(size) : 52} />
          </div>
        ) : null}
        <Rule surface={surface} style={{ margin: `${gap * 1.3}px 0 ${gap * 0.8}px` }} />
        <Body size={typeSize(size, 34, 14)} color={colour} weight={600} copyKey="contact">{contact}</Body>
        {web && !contact.includes(web) ? <Body size={typeSize(size, 30, 13)} color={colour} copyKey="web" style={{ marginTop: 6 }}>{web}</Body> : null}
        {small.map((key) => (
          <Body key={key} size={typeSize(size, 22, 10.5)} color={mutedInk(surface)} copyKey={key} style={{ marginTop: 10 }}>{copyOf(doc, key)}</Body>
        ))}
      </div>
    </Page>
  )
}

const LOT_FILL: Record<string, string> = {
  cobalt: COLOUR.cobalt,
  coral: COLOUR.coral,
  accent: COLOUR.coral,
  lamp: COLOUR.lamp,
  basalt: COLOUR.basalt,
}

function LotBars(props: CanvasProps) {
  const { doc, size } = props
  const { p, report, surface, colour, title, layout, gap, wide } = frame(props)
  const canvas = useCanvas()
  const lots = layout.lots
  const max = Math.max(...lots.map((lot) => lot.sqm), 1)
  const total = totalSqm(lots)
  const inner = size.width - p * 2
  const label = lots.length > 12 ? typeSize(size, 20, 10) : typeSize(size, 28, 13)
  return (
    <Page size={size} surface={surface} report={report}>
      <Title size={fitTitle(title.text, inner, size.height * 0.1, typeSize(size, 72, 36))} color={colour} copyKey={title.key}>{title.text}</Title>
      <div style={{ marginTop: gap, display: 'flex', flexDirection: wide ? 'row' : 'column', gap }}>
        <HeroNumber value={Math.round(total).toLocaleString('en-AU')} unit="m² in all" unitSize={typeSize(size, 34, 18)} surface={surface} size={typeSize(size, 220, wide ? 84 : 128)} width={wide ? inner * 0.5 : inner} colour={layout.giantColour} lead />
        <Body size={typeSize(size, 30, 14)} color={colour} copyKey="body" style={{ maxWidth: wide ? undefined : '88%', flex: wide ? 1 : undefined }}>{copyOf(doc, 'body')}</Body>
      </div>
      <div style={{ marginTop: gap, display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        {lots.map((lot, i) => {
          const part = colourForPart(layout, `lot-${i}`)
          const fill = lot.colour !== 'default' ? (LOT_FILL[lot.colour] || colourHex(lot.colour, COLOUR.paper)) : partFill(surface, part, COLOUR.cobalt)
          return (
            <div
              key={lot.id}
              className="lot-bar-row"
              data-part={`lot-${i}`}
              style={{ flex: '1 1 0', minHeight: 0, display: 'flex', alignItems: 'center', gap: 14, borderTop: `1px solid ${hairline(surface)}`, cursor: 'pointer' }}
              onClick={(event) => {
                event.stopPropagation()
                canvas?.onSelectPart?.(`lot-${i}`, event.clientX, event.clientY)
              }}
            >
              {layout.showLotNumbers !== false ? (
                <div style={{ width: label * 5, flex: '0 0 auto' }}><Body size={label} color={colour} weight={600} slot="caption">{lot.label}</Body></div>
              ) : null}
              <div style={{ flex: 1, height: '62%', maxHeight: 44 }}>
                <div
                  data-lot-bar={i}
                  style={{ width: `${Math.max(3, (lot.sqm / max) * 100)}%`, height: '100%', background: fill, outline: canvas?.interactive && layout.selectedPart === `lot-${i}` ? `1.5px solid ${COLOUR.basalt}` : 'none', outlineOffset: 2 }}
                />
              </div>
              {layout.showLotSqm !== false ? (
                <div style={{ width: label * 5.6, flex: '0 0 auto' }}><Body size={label} color={colour} slot="caption" style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatM2(lot.sqm)}</Body></div>
              ) : null}
            </div>
          )
        })}
      </div>
      <Rule surface={surface} />
      <div style={{ display: 'flex', justifyContent: 'space-between', gap, marginTop: 12 }}>
        <Body size={typeSize(size, 26, 12)} color={mutedInk(surface)} copyKey="drawingNote" slot="caption">{copyOf(doc, 'drawingNote')}</Body>
        <Body size={typeSize(size, 26, 12)} color={colour} weight={600} copyKey="totalLabel" slot="caption">{`${copyOf(doc, 'totalLabel', 'Total area')}: ${formatM2(total)}`}</Body>
      </div>
    </Page>
  )
}

function Briefing(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const { p, surface, colour, title, layout, gap } = frame(props)
  const photo = template.photoSlots > 0 && layout.photoOn !== false
  const share = photo ? (layout.splitRatio || 38) / 100 : 0
  const box = splitBoxes(size, layout.photoSide, share)
  const inset = Math.min(p, box.panelW * 0.12)
  const lines = distinct(doc, ['body', 'projects', 'caption'], title.text)
  return (
    <>
      {photo ? <div style={box.photo}><Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ width: '100%', height: '100%' }} /></div> : null}
      <div style={{ ...box.panel, background: ground(surface), padding: inset, display: 'flex', flexDirection: 'column' }}>
        <Title size={fitTitle(title.text, box.panelW - inset * 2, box.panelH * 0.24, typeSize(size, 100, 50))} color={colour} copyKey={title.key}>{title.text}</Title>
        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: gap * 0.7 }}>
          {lines.map((line, i) => (
            <Body key={line.key} size={typeSize(size, i === 0 ? 32 : 26, i === 0 ? 16 : 12)} color={i === 0 ? colour : mutedInk(surface)} copyKey={line.key}>{line.text}</Body>
          ))}
        </div>
        <Rule surface={surface} style={{ margin: `${gap * 1.4}px 0 ${gap}px` }} />
        <Mark template={template} doc={doc} size={size} />
        <Body size={typeSize(size, 26, 11.5)} color={colour} copyKey="contact" style={{ marginTop: 14 }}>{copyOf(doc, 'contact')}</Body>
      </div>
    </>
  )
}
