import { stagesShown } from '../lib/lists'
import { both, chosenLead, leadItem } from '../lib/leads'
import type { ReactNode } from 'react'
import { BarRows, LineChart, ShareStack } from '../components/Charts'
import { HeroNumber } from '../components/HeroNumber'
import { LotMark, ProgressLot } from '../components/Marks'
import { accentIsOn, COLOUR, ground, ink, mutedInk, windowClip } from '../lib/brand'
import { countLines, fitLines, fitTitle } from '../lib/fit'
import { pairs, parseSeries, parseTable } from '../lib/series'
import {
  Body,
  copyOf,
  hairline,
  leadColour,
  Mark,
  pad,
  Page,
  Photo,
  Rule,
  Title,
  typeSize,
  unit,
  WindowPhoto,
  type CanvasProps,
} from './kit'
import type { Family, Surface } from '../types'

/** Pages that carry figures, lists, steps and running text. They share one grid and always use the full page. */
const VIEWS: Partial<Record<Family, (props: CanvasProps) => ReactNode>> = {
  'figure-grid': FigureGrid,
  stat: Stat,
  'hero-stat': Stat,
  'compare-rows': CompareRows,
  'facts-stack': Projects,
  pipeline: Projects,
  'spec-columns': Columns,
  'deal-sheet': Columns,
  risk: Columns,
  progress: Steps,
  process: Steps,
  marginalia: Marginalia,
  letter: Letter,
  qa: Questions,
  contents: Contents,
  'bar-chart': Chart,
  'line-chart': Chart,
  share: Chart,
  table: Table,
  timeline: Timeline,
  'case-study': CaseStudy,
  divider: Divider,
  'slide-cover': SlideCover,
  'slide-point': SlidePoint,
  'slide-close': SlideClose,
}

export function hasInfoView(family?: Family): boolean {
  return Boolean(family && VIEWS[family])
}

export function InfoCanvas(props: CanvasProps) {
  const View = VIEWS[props.template.recipe!.family]!
  return <View {...props} />
}

function metrics({ size, doc, template }: CanvasProps) {
  const p = pad(size)
  const report = template.category === 'report'
  const top = report ? p + 40 : p
  return {
    p,
    report,
    surface: doc.surface,
    colour: ink(doc.surface),
    tone: doc.layout.tone,
    inner: size.width - p * 2,
    innerH: size.height - top - p,
    wide: size.width > size.height,
    gap: size.medium === 'social' ? 28 * unit(size) : 24,
    text: (key: string, fallback?: string) => copyOf(doc, key, fallback),
    heading: copyOf(doc, 'heading', copyOf(doc, 'title')),
  }
}

/** Page headings are set as large as their length allows, within a third of the page. */
function Heading({ props, max, share = 0.86, height = 0.26 }: { props: CanvasProps; max?: number; share?: number; height?: number }) {
  const m = metrics(props)
  const { size, doc } = props
  const cap = max ?? typeSize(size, 92, size.width > 1300 ? 66 : m.wide ? 44 : 48)
  const key = doc.copy.heading != null && doc.copy.heading === m.heading ? 'heading' : 'title'
  return (
    <Title size={fitTitle(m.heading, m.inner * share, m.innerH * height, cap)} color={m.colour} copyKey={key} style={{ maxWidth: `${share * 100}%` }}>
      {m.heading}
    </Title>
  )
}

function Foot({ props, children }: { props: CanvasProps; children?: ReactNode }) {
  const { template, doc, size } = props
  const m = metrics(props)
  const mark = template.logo !== 'none' && doc.layout.showLogo
  if (!children && !mark) return null
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: m.gap, marginTop: m.gap * 1.3, flex: '0 0 auto' }}>
      <div style={{ minWidth: 0, flex: 1 }}>{children}</div>
      {mark ? <Mark template={template} doc={doc} size={size} /> : null}
    </div>
  )
}

function Note({ props, children, copyKey }: { props: CanvasProps; children: string; copyKey?: string }) {
  if (!children) return null
  return (
    <Body size={typeSize(props.size, 26, 11)} color={mutedInk(props.doc.surface)} copyKey={copyKey} slot="caption">
      {children}
    </Body>
  )
}

/** Type gets smaller, a little at a time, until every row fits the room there is. */
function rowScale(rows: { text: string; width: number; size: number; heading?: boolean }[][], room: number, space: number): number {
  for (let k = 1; k > 0.5; k -= 0.04) {
    const height = rows.reduce((sum, cells) => sum + space * 2 * k + Math.max(...cells.map((cell) => countLines(cell.text, cell.width, cell.size * k, Boolean(cell.heading)) * cell.size * k * (cell.heading ? 1.05 : 1.45))), 0)
    if (height <= room) return k
  }
  return 0.5
}

function FigureGrid(props: CanvasProps) {
  const { doc, size, template } = props
  const m = metrics(props)
  const { layout } = doc
  const count = layout.figureCount || template.recipe?.figures || 4
  const note = m.text('note')
  const noteBeside = Boolean(note) && m.wide
  const cols = m.wide ? (count > 8 ? Math.ceil(count / 3) : count === 5 || count === 6 ? 3 : Math.min(4, count)) : count === 1 ? 1 : count > 8 ? 3 : 2
  const area = noteBeside ? m.inner * 0.74 - m.gap : m.inner
  const cell = (area - m.gap * (cols - 1)) / cols
  const values = Array.from({ length: count }, (_, i) => m.text(`f${i + 1}`))
  const rows = Math.ceil(count / cols)
  const top = chosenLead(layout.accentIndex, count)
  const figure = fitLines(values, cell, Math.min(typeSize(size, 190, 110), (m.innerH * 0.66) / rows / 1.9))
  return (
    <Page size={size} surface={m.surface} report={m.report}>
      <Heading props={props} />
      <div style={{ display: 'flex', gap: m.gap, flex: rows === 1 ? '0 0 auto' : 1, minHeight: rows === 1 ? '46%' : 0, marginTop: rows === 1 ? 'auto' : m.gap * 2 }}>
        <div style={{ flex: 1, minWidth: 0, display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridAutoRows: 'minmax(0, 1fr)', columnGap: m.gap }}>
          {values.map((value, i) => (
            <div key={i} {...leadItem(i, top)} style={{ minWidth: 0, borderTop: `1px solid ${hairline(m.surface)}`, paddingTop: m.gap * 0.8 }}>
              <HeroNumber
                value={value}
                unit={m.text(`f${i + 1}line`)}
                unitSize={typeSize(size, 30, rows > 2 ? 12 : 14)}
                surface={m.surface}
                size={figure}
                width={cell}
                colour={i === top && layout.giantColour === 'auto' ? undefined : layout.giantColour}
                lead={i === top}
                copyKey={`f${i + 1}`}
                unitKey={`f${i + 1}line`}
              />
            </div>
          ))}
        </div>
        {noteBeside ? (
          <div style={{ width: '26%', borderTop: `4px solid ${leadColour(m.surface, m.tone)}`, paddingTop: m.gap * 0.8 }}>
            <Body size={typeSize(size, 28, 14)} color={m.colour} copyKey="note" slot="caption">{note}</Body>
          </div>
        ) : null}
      </div>
      {note && !noteBeside ? (
        <div style={{ borderTop: `4px solid ${leadColour(m.surface, m.tone)}`, paddingTop: m.gap * 0.8 }}>
          <Body size={typeSize(size, 28, 14)} color={m.colour} copyKey="note" slot="caption" style={{ maxWidth: '64%' }}>{note}</Body>
        </div>
      ) : null}
      <Foot props={props} />
    </Page>
  )
}

function Stat(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const m = metrics(props)
  const { layout } = doc
  const social = size.medium === 'social'
  const photo = template.photoSlots > 0
  const share = photo ? (layout.splitRatio || 28) / 100 : 0
  const body = m.text('credit', m.text('body'))
  const long = body.length > 420
  const align = layout.figurePos === 'centre' ? 'center' : layout.figurePos === 'right' ? 'right' : 'left'
  const figure = Math.min(typeSize(size, 420, 260), m.innerH * (social ? 0.34 : 0.3))
  const inset = { paddingLeft: m.p, paddingRight: m.p }
  return (
    <Page size={size} surface={m.surface} report={m.report} style={{ paddingLeft: 0, paddingRight: 0, paddingBottom: photo ? 0 : m.p }}>
      <div style={{ ...inset, textAlign: align }}>
        <HeroNumber
          value={m.text('figure')}
          unit={m.text('figureUnit')}
          unitSize={typeSize(size, 44, 24)}
          surface={m.surface}
          size={figure}
          width={m.inner}
          colour={layout.giantColour}
          lead
        />
      </div>
      <div style={{ ...inset, marginTop: photo ? m.gap : 'auto', display: 'flex', flexDirection: social || long ? 'column' : 'row', gap: long ? m.gap * 0.7 : m.gap, flex: photo ? 1 : undefined }}>
        <div style={{ flex: social || long ? undefined : '0 0 44%', borderTop: social ? undefined : `4px solid ${leadColour(m.surface, m.tone)}`, paddingTop: social ? 0 : 16 }}>
          <Title size={typeSize(size, 58, long ? 22 : 28)} color={m.colour} copyKey="finding" slot="subhead" style={{ textAlign: social ? align : undefined }}>
            {m.text('finding')}
          </Title>
        </div>
        <div style={{ flex: social ? undefined : 1, borderTop: social || long ? undefined : `1px solid ${hairline(m.surface)}`, paddingTop: social || long ? 0 : 19 }}>
          <Body size={typeSize(size, 32, long ? 13.5 : 15)} color={m.colour} copyKey={m.text('credit') ? 'credit' : 'body'} style={{ textAlign: social ? align : undefined }}>
            {body}
          </Body>
        </div>
      </div>
      {template.logo !== 'none' ? (
        <div style={{ ...inset, paddingBottom: photo ? m.gap * 1.2 : 0, marginTop: m.gap }}>
          <Mark template={template} doc={doc} size={size} />
        </div>
      ) : null}
      {photo ? <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ width: '100%', height: size.height * share, flex: '0 0 auto' }} /> : null}
    </Page>
  )
}

function Row({ m, i, k = 1, name, nameKey, text, textKey, props, lead, children }: {
  i: number
  k?: number
  m: ReturnType<typeof metrics>
  name: string
  nameKey: string
  text: string
  textKey: string
  props: CanvasProps
  lead?: ReactNode
  children?: ReactNode
}) {
  const { size } = props
  return (
    <div {...leadItem(i, -1)} style={{ flex: '1 1 auto', borderTop: `1px solid ${hairline(m.surface)}`, padding: `${m.gap * 0.8 * k}px 0`, display: 'flex', gap: m.gap, minHeight: 0 }}>
      {lead}
      <div data-tone={both(leadColour(m.surface, m.tone), m.colour)} style={{ flex: '0 0 34%', minWidth: 0 }}>
        <Title size={typeSize(size, 42, 22) * k} color={m.colour} copyKey={nameKey}>{name}</Title>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Body size={typeSize(size, 30, 14) * Math.max(0.72, k)} color={m.colour} copyKey={textKey}>{text}</Body>
        {children}
      </div>
    </div>
  )
}

function CompareRows(props: CanvasProps) {
  const { doc, size } = props
  const m = metrics(props)
  const k = rowScale(Array.from({ length: doc.layout.rowCount }, (_, i) => [
    { text: m.text(`c${i + 1}name`), width: m.inner * 0.33, size: typeSize(size, 42, 22), heading: true },
    { text: m.text(`c${i + 1}text`), width: m.inner * 0.62, size: typeSize(size, 30, 14) },
  ]), m.innerH * 0.66 - m.gap * 2, m.gap * 0.8)
  return (
    <Page size={size} surface={m.surface} report={m.report}>
      <Heading props={props} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', marginTop: m.gap * 2, minHeight: 0 }}>
        {Array.from({ length: doc.layout.rowCount }, (_, i) => (
          <Row key={i} i={i} k={k} m={m} props={props} name={m.text(`c${i + 1}name`)} nameKey={`c${i + 1}name`} text={m.text(`c${i + 1}text`)} textKey={`c${i + 1}text`} />
        ))}
      </div>
      <Rule surface={m.surface} />
      <Foot props={props} />
    </Page>
  )
}

function Projects(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const m = metrics(props)
  const { layout } = doc
  const pipeline = template.recipe?.family === 'pipeline'
  const photo = layout.photoOn && template.photoSlots > 0
  const list = Array.from({ length: layout.projectCount }, (_, i) => i + 1)
  const across = m.wide ? (list.length > 4 ? Math.ceil(list.length / 2) : list.length) : 2
  const [nameSize, textSize] = pipeline ? [typeSize(size, 42, 22), typeSize(size, 30, 14)] : [typeSize(size, 38, 20), typeSize(size, 28, 12.5)]
  const room = m.innerH * (photo ? 0.42 : 0.74) - m.gap * 2
  const wide = (m.inner - m.gap * (across - 1)) / across
  // Cards sit in even rows, so the tallest card sets the size for them all.
  const k = pipeline
    ? rowScale(list.map((n) => [{ text: m.text(`p${n}name`), width: m.inner * 0.3, size: nameSize, heading: true }, { text: `${m.text(`p${n}facts`)}\n${m.text(`p${n}credit`)}`, width: m.inner * 0.5, size: textSize }]), room, m.gap * 0.8)
    : Math.min(...list.map((n) => rowScale([[{ text: m.text(`p${n}name`), width: wide, size: nameSize, heading: true }], [{ text: m.text(`p${n}facts`), width: wide, size: textSize }]], room / Math.ceil(list.length / across) - m.gap * 1.6, 3)))
  return (
    <Page size={size} surface={m.surface} report={m.report} style={photo ? { paddingTop: 0 } : undefined}>
      {photo ? (
        <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ height: size.height * 0.36, margin: `0 ${-m.p}px ${m.gap * 1.4}px`, flex: '0 0 auto' }} />
      ) : null}
      <Heading props={props} height={photo ? 0.12 : 0.2} />
      {pipeline ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', marginTop: m.gap * 1.6, minHeight: 0 }}>
          {list.map((n) => (
            <Row
              key={n}
              i={n - 1}
              k={k}
              m={m}
              props={props}
              lead={<LotMark surface={m.surface} style={{ width: 72 * k, height: 64 * k, flex: '0 0 auto' }} />}
              name={m.text(`p${n}name`)}
              nameKey={`p${n}name`}
              text={m.text(`p${n}facts`)}
              textKey={`p${n}facts`}
            >
              <Note props={props} copyKey={`p${n}credit`}>{m.text(`p${n}credit`)}</Note>
            </Row>
          ))}
        </div>
      ) : (
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))`, gridAutoRows: 'minmax(0, 1fr)', gap: m.gap, marginTop: m.gap * 1.4, minHeight: 0 }}>
          {list.map((n) => (
            <div key={n} {...leadItem(n - 1, -1)} data-rule={`${both(leadColour(m.surface, m.tone), hairline(m.surface))}|4|1`} style={{ borderTop: `1px solid ${hairline(m.surface)}`, paddingTop: m.gap * 0.6, minWidth: 0 }}>
              <Title size={nameSize * k} color={m.colour} copyKey={`p${n}name`}>{m.text(`p${n}name`)}</Title>
              <Body size={textSize * Math.max(0.76, k)} color={m.colour} copyKey={`p${n}facts`} style={{ marginTop: 10 }}>{m.text(`p${n}facts`)}</Body>
            </div>
          ))}
        </div>
      )}
    </Page>
  )
}

function Columns(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const m = metrics(props)
  const { layout } = doc
  const n = layout.columns || template.recipe?.columns || 3
  const stacked = !m.wide && n >= 3
  const top = chosenLead(layout.accentIndex, n)
  const photo = template.photoSlots > 0 && layout.photoOn
  const extra = m.text('projects')
  // More than four columns go on two rows.
  const across = n > 4 ? Math.ceil(n / 2) : n
  const wide = (m.inner - m.gap * (across - 1)) / across
  const room = m.innerH * (photo ? 0.4 : 0.62) - (extra ? m.gap * 4 : 0)
  const [nameSize, textSize] = stacked ? [typeSize(size, 42, 22), typeSize(size, 30, 14)] : [typeSize(size, 42, size.width > 1300 ? 32 : n < 3 ? 28 : 24), typeSize(size, 30, size.width > 1300 || n < 3 ? 17 : 14)]
  const items = Array.from({ length: n }, (_, i) => [m.text(`c${i + 1}name`), m.text(`c${i + 1}text`)])
  const k = stacked
    ? rowScale(items.map(([name, text]) => [{ text: name, width: m.inner * 0.33, size: nameSize, heading: true }, { text, width: m.inner * 0.62, size: textSize }]), room, m.gap * 0.8)
    : n <= 4 && !size.scale ? 1 : Math.min(...items.map(([name, text]) => rowScale([[{ text: name, width: wide, size: nameSize, heading: true }], [{ text, width: wide, size: textSize }]], room / (n > 4 ? 2 : 1) - m.gap, 6)))
  return (
    <Page size={size} surface={m.surface} report={m.report} style={photo ? { paddingTop: 0 } : undefined}>
      {photo ? (
        <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ height: size.height * 0.36, margin: `0 ${-m.p}px ${m.gap * 1.4}px`, flex: '0 0 auto' }} />
      ) : null}
      <Heading props={props} height={photo ? 0.14 : 0.24} />
      {stacked ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', marginTop: m.gap * 2, minHeight: 0 }}>
          {Array.from({ length: n }, (_, i) => (
            <Row key={i} i={i} k={k} m={m} props={props} name={m.text(`c${i + 1}name`)} nameKey={`c${i + 1}name`} text={m.text(`c${i + 1}text`)} textKey={`c${i + 1}text`} />
          ))}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))`, gap: m.gap, marginTop: 'auto', paddingTop: m.gap }}>
          {Array.from({ length: n }, (_, i) => (
            <div key={i} {...leadItem(i, top)} data-rule={`${both(leadColour(m.surface, m.tone), hairline(m.surface))}|4|1`} style={{ minWidth: 0, borderTop: `${i === top ? 4 : 1}px solid ${i === top ? leadColour(m.surface, m.tone) : hairline(m.surface)}`, paddingTop: i === top ? 17 : 20 }}>
              <Title size={nameSize * k} color={m.colour} copyKey={`c${i + 1}name`}>{m.text(`c${i + 1}name`)}</Title>
              <Body size={textSize * Math.max(0.74, k)} color={m.colour} copyKey={`c${i + 1}text`} style={{ marginTop: 14 * k }}>{m.text(`c${i + 1}text`)}</Body>
            </div>
          ))}
        </div>
      )}
      {extra ? (
        <div style={{ borderTop: `1px solid ${hairline(m.surface)}`, marginTop: m.gap * 1.8, paddingTop: m.gap * 0.6 }}>
          <Body size={typeSize(size, 26, 12)} color={m.colour} copyKey="projects">{extra}</Body>
        </div>
      ) : null}
      <Foot props={props}>
        <Body size={typeSize(size, 26, 12)} color={m.colour} copyKey="contact">{m.text('contact')}</Body>
      </Foot>
    </Page>
  )
}

/** Stages sit on one line, so the order reads at a glance. */
export function Steps(props: CanvasProps) {
  const { template, doc, size } = props
  const m = metrics(props)
  const { layout } = doc
  const process = template.recipe?.family === 'process'
  const n = stagesShown(template, doc)
  const vertical = process ? layout.strip !== 'horizontal' : layout.strip === 'vertical'
  const words = {
    done: ['stateDone', m.text('stateDone', 'Done')],
    'under-way': ['stateUnderWay', m.text('stateUnderWay', 'Under way')],
    'to-come': ['stateToCome', m.text('stateToCome', 'To come')],
  } as const
  const headShare = 0.2
  const room = m.innerH * (1 - headShare) - m.gap * 4
  const marker = vertical ? Math.min((room / n) * 0.74, typeSize(size, 190, 96)) : Math.min((m.inner / n) * 0.72, typeSize(size, 180, 110))
  const label = vertical ? typeSize(size, 46, 20) : Math.min(typeSize(size, 40, 18), (m.inner / n) * 0.115)
  return (
    <Page size={size} surface={m.surface} report={m.report}>
      <Heading props={props} height={headShare} />
      <div style={{ flex: 1, display: 'flex', flexDirection: vertical ? 'column' : 'row', gap: vertical ? 0 : m.gap, marginTop: m.gap * 1.6, alignItems: vertical ? 'stretch' : 'flex-end', minHeight: 0 }}>
        {Array.from({ length: n }, (_, i) => {
          const state = layout.stageStates[i] ?? 'to-come'
          return (
            <div
              key={i}
              {...leadItem(i, -1)}
              data-tone={both(leadColour(m.surface, m.tone), m.colour)}
              style={{
                flex: '1 1 0',
                minWidth: 0,
                minHeight: 0,
                display: 'flex',
                flexDirection: vertical ? 'row' : 'column',
                alignItems: vertical ? 'center' : 'flex-start',
                gap: m.gap,
                borderTop: vertical ? `1px solid ${hairline(m.surface)}` : undefined,
              }}
            >
              <div className="stage-marker" style={{ width: marker, flex: '0 0 auto' }}>
                <ProgressLot
                  state={process ? 'to-come' : state}
                  surface={m.surface}
                  uid={`${template.id}-${i}`}
                  accent={accentIsOn(doc.accentChoice, doc.accent)}
                  choice={doc.accentChoice}
                  active={layout.selectedPart === `stage-${i}`}
                  index={i}
                />
              </div>
              <div style={{ minWidth: 0, width: vertical ? undefined : '100%', flex: vertical ? 1 : undefined, borderTop: vertical ? undefined : `${!process && state === 'under-way' ? 4 : 1}px solid ${!process && state === 'under-way' ? leadColour(m.surface, m.tone) : hairline(m.surface)}`, paddingTop: vertical ? 0 : m.gap * 0.6, minHeight: vertical ? undefined : label * 6 }}>
                <Title size={label} color={m.colour} copyKey={`s${i + 1}`} slot="body">{m.text(`s${i + 1}`)}</Title>
                {process ? null : (
                  <Body size={typeSize(size, 30, 13)} color={m.colour} copyKey={words[state][0]} style={{ marginTop: 6 }}>{words[state][1]}</Body>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <Foot props={props}>
        <Body size={typeSize(size, 26, 12)} color={m.colour} copyKey="contact">{m.text('contact')}</Body>
      </Foot>
    </Page>
  )
}

function Marginalia(props: CanvasProps) {
  const { doc, size } = props
  const m = metrics(props)
  const body = m.text('body')
  // Long text keeps the reading size, so a full page of imported copy still fits.
  const dense = body.length > 700
  const note = m.text('note')
  return (
    <Page size={size} surface={m.surface} report={m.report}>
      <Title size={dense ? typeSize(size, 40, 24) : fitTitle(m.heading, m.inner * 0.86, m.innerH * 0.3, typeSize(size, 92, 44))} color={m.colour} copyKey="heading" style={{ maxWidth: dense ? '72%' : '86%' }}>
        {m.heading}
      </Title>
      <div style={{ display: 'flex', flexDirection: doc.layout.photoSide === 'left' ? 'row-reverse' : 'row', gap: m.gap * 1.3, marginTop: dense ? 18 : 'auto' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          {dense ? null : <Rule surface={m.surface} style={{ marginBottom: 19 }} />}
          <Body size={typeSize(size, 30, dense ? 13.5 : 17)} color={m.colour} copyKey="body">{body}</Body>
        </div>
        <div style={{ width: '26%', flex: '0 0 auto' }}>
          {note ? (
            <>
              <Rule surface={m.surface} strong style={{ marginBottom: 16 }} />
              <Title size={typeSize(size, 30, 15)} color={m.colour} copyKey="note" slot="caption" style={{ lineHeight: 1.25 }}>{note}</Title>
            </>
          ) : null}
        </div>
      </div>
    </Page>
  )
}

function Letter(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const m = metrics(props)
  const body = m.text('body')
  const dense = body.length > 1100
  const signKey = doc.copy.signoff ? 'signoff' : 'contact'
  const role = m.text('signrole')
  return (
    <Page size={size} surface={m.surface} report={m.report}>
      <Heading props={props} height={0.24} max={typeSize(size, 92, dense ? 30 : 44)} />
      <div style={{ display: 'flex', gap: m.gap, marginTop: m.gap * 2, flex: 1, minHeight: 0 }}>
        <div style={{ width: '26%', flex: '0 0 auto', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <Rule surface={m.surface} strong />
          <Mark template={template} doc={doc} size={size} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Rule surface={m.surface} style={{ marginBottom: 19 }} />
          <Body size={typeSize(size, 30, dense ? 13 : body.length < 500 ? 18 : 15)} color={m.colour} copyKey="body">{body}</Body>
          <Title size={typeSize(size, 30, 16)} color={m.colour} copyKey={signKey} slot="subhead" style={{ marginTop: 28 }}>{m.text(signKey)}</Title>
          {role ? <Body size={typeSize(size, 26, 13)} color={m.colour} copyKey="signrole" slot="subhead" style={{ marginTop: 4 }}>{role}</Body> : null}
          {template.photoSlots > 0 ? <WindowPhoto doc={doc} slot={0} interactive={interactive} onPan={onPan} width="60%" /> : null}
        </div>
      </div>
    </Page>
  )
}

function Questions(props: CanvasProps) {
  const { doc, size } = props
  const m = metrics(props)
  const asked = Boolean(m.text('q1'))
  const grounds: Surface[] = ['mist', 'paper', 'cobalt', 'basalt', 'paper', 'mist']
  const n = doc.layout.qaCount
  // Every band is the same height, so the longest one sets the size.
  const k = Math.min(...Array.from({ length: n }, (_, i) => rowScale([[
    { text: asked ? m.text(`q${i + 1}`) : '', width: m.inner * 0.37, size: typeSize(size, 42, 22), heading: true },
    { text: m.text(asked ? `a${i + 1}` : `c${i + 1}text`), width: m.inner * (asked ? 0.58 : 0.96), size: typeSize(size, 30, 14.5) },
  ]], (size.height * 0.78) / n, m.gap)))
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', background: ground(m.surface) }}>
      <div style={{ padding: m.p, paddingTop: m.report ? m.p + 40 : m.p }}><Heading props={props} height={0.18} /></div>
      {Array.from({ length: doc.layout.qaCount }, (_, i) => {
        const g = grounds[i < 6 ? i : 1 + ((i - 6) % 5)]
        const key = asked ? `a${i + 1}` : `c${i + 1}text`
        return (
          <div key={i} {...leadItem(i, -1)} style={{ flex: 1, background: ground(g), padding: `${m.gap * k}px ${m.p}px`, display: 'flex', gap: m.gap, alignItems: 'flex-start', minHeight: 0 }}>
            {asked ? (
              <div style={{ flex: '0 0 38%' }}><Title size={typeSize(size, 42, 22) * k} color={ink(g)} copyKey={`q${i + 1}`}>{m.text(`q${i + 1}`)}</Title></div>
            ) : null}
            <Body size={typeSize(size, 30, 14.5) * Math.max(0.74, k)} color={ink(g)} copyKey={key} style={{ flex: 1 }}>{m.text(key)}</Body>
          </div>
        )
      })}
    </div>
  )
}

function Contents(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const m = metrics(props)
  const items = pairs(m.text('items'))
  const photo = template.photoSlots > 0 && doc.layout.photoOn
  const share = (doc.layout.splitRatio || 38) / 100
  const listH = m.innerH * 0.78
  const line = Math.min(typeSize(size, 44, 22), (listH / Math.max(items.length, 1)) * 0.36)
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: doc.layout.photoSide === 'left' ? 'row-reverse' : 'row', background: ground(m.surface) }}>
      <div style={{ flex: 1, minWidth: 0, padding: m.p, paddingTop: m.report ? m.p + 40 : m.p, display: 'flex', flexDirection: 'column' }}>
        <Title size={typeSize(size, 92, 44)} color={m.colour} copyKey="heading">{m.heading}</Title>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', marginTop: m.gap * 1.6, minHeight: 0 }}>
          {items.map(([label, page], i) => (
            <div key={i} style={{ flex: '1 1 0', maxHeight: line * 4.4, borderTop: `1px solid ${hairline(m.surface)}`, display: 'flex', gap: m.gap, paddingTop: line * 0.55, minHeight: 0 }}>
              <div className="t-title" style={{ fontSize: line, lineHeight: 1.1, width: '2.4em', flex: '0 0 auto', color: leadColour(m.surface, m.tone), fontVariantNumeric: 'tabular-nums' }}>{page}</div>
              <div className="t-title" style={{ fontSize: line, lineHeight: 1.1, minWidth: 0 }}>{label}</div>
            </div>
          ))}
        </div>
        <Note props={props} copyKey="note">{m.text('note')}</Note>
      </div>
      {photo ? <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ width: `${share * 100}%`, height: '100%', flex: '0 0 auto' }} /> : null}
    </div>
  )
}

function Chart(props: CanvasProps) {
  const { template, doc, size } = props
  const m = metrics(props)
  const family = template.recipe!.family
  const points = parseSeries(m.text('data'))
  const social = size.medium === 'social'
  const lead = doc.layout.accentIndex > 0 ? Math.min(doc.layout.accentIndex, points.length) - 1 : undefined
  const beside = m.wide
  const headW = beside ? 0.34 : 1
  const chartW = beside ? m.inner * (1 - headW) - m.gap * 1.5 : m.inner
  const chartH = m.innerH * (beside ? 1 : social ? 0.62 : 0.6)
  const type = Math.min(typeSize(size, 30, 13), family === 'bar-chart' ? chartH / Math.max(points.length, 1) / 3.9 : Infinity)
  const common = { points, surface: m.surface, type, lead }
  const chart =
    family === 'line-chart' ? (
      <LineChart {...common} width={chartW} height={chartH - (m.text('unit') ? type * 2 : 0)} />
    ) : family === 'share' ? (
      <ShareStack {...common} style={{ flex: 1 }} />
    ) : (
      <BarRows {...common} style={{ flex: 1 }} />
    )
  return (
    <Page size={size} surface={m.surface} report={m.report} style={{ flexDirection: beside ? 'row' : 'column', gap: beside ? m.gap * 1.5 : 0 }}>
      <div style={{ width: beside ? `${headW * 100}%` : undefined, flex: beside ? '0 0 auto' : undefined, display: 'flex', flexDirection: 'column' }}>
        <Title size={fitTitle(m.heading, m.inner * (beside ? headW : 0.92), m.innerH * (beside ? 0.5 : 0.2), typeSize(size, beside ? 60 : 84, beside ? 34 : 40))} color={m.colour} copyKey="heading">{m.heading}</Title>
        <Body size={typeSize(size, 32, 15)} color={m.colour} copyKey="finding" slot="subhead" style={{ marginTop: m.gap * 0.6, maxWidth: beside ? undefined : '80%' }}>{m.text('finding')}</Body>
        {beside ? (
          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: m.gap }}>
            <Note props={props} copyKey="note">{m.text('note')}</Note>
            <Mark template={template} doc={doc} size={size} />
          </div>
        ) : null}
      </div>
      <div style={{ flex: beside ? 1 : undefined, height: beside ? undefined : chartH, minWidth: 0, marginTop: beside ? 0 : 'auto', display: 'flex', flexDirection: 'column' }}>
        {m.text('unit') ? (
          <Body size={type} color={m.colour} weight={600} copyKey="unit" slot="caption" style={{ marginBottom: type * 0.5 }}>{m.text('unit')}</Body>
        ) : null}
        {chart}
      </div>
      {beside ? null : (
        <Foot props={props}><Note props={props} copyKey="note">{m.text('note')}</Note></Foot>
      )}
    </Page>
  )
}

function Table(props: CanvasProps) {
  const { size } = props
  const m = metrics(props)
  const [head = [], ...rows] = parseTable(m.text('data'))
  const cols = Math.max(head.length, 1)
  const type = Math.min(typeSize(size, 30, 14), (m.innerH * 0.66) / Math.max(rows.length + 1, 1) / 2.1, (m.inner / (cols + 0.7)) / 6.2)
  const gap = Math.min(m.gap, m.inner / cols / 7)
  const grid = `${cols > 1 ? 'minmax(0, 1.7fr)' : '1fr'} ${Array(Math.max(0, cols - 1)).fill('minmax(0, 1fr)').join(' ')}`
  const line = (cells: string[], top: boolean, i: number) => (
    <div key={i} style={{ display: 'grid', gridTemplateColumns: grid, gap, flex: '1 1 0', maxHeight: type * 5, alignItems: 'center', borderTop: `${i === 0 ? 4 : 1}px solid ${i === 0 ? leadColour(m.surface, m.tone) : hairline(m.surface)}`, minHeight: 0 }}>
      {cells.map((cell, c) => (
        <span key={c} style={{ fontSize: type, lineHeight: 1.25, fontWeight: top || c === 0 ? 600 : 400, textAlign: c === 0 ? 'left' : 'right', fontVariantNumeric: 'tabular-nums', color: !top && c === 1 ? leadColour(m.surface, m.tone) : m.colour }}>{cell}</span>
      ))}
    </div>
  )
  return (
    <Page size={size} surface={m.surface} report={m.report}>
      <Heading props={props} height={0.2} />
      <Body size={typeSize(size, 32, 15)} color={m.colour} copyKey="finding" slot="subhead" style={{ marginTop: m.gap * 0.6, maxWidth: '72%' }}>{m.text('finding')}</Body>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', marginTop: m.gap * 1.6, minHeight: 0 }}>
        {[head, ...rows].map((cells, i) => line(cells, i === 0, i))}
        <Rule surface={m.surface} />
      </div>
      <Foot props={props}><Note props={props} copyKey="note">{m.text('note')}</Note></Foot>
    </Page>
  )
}

function Timeline(props: CanvasProps) {
  const { size } = props
  const m = metrics(props)
  const items = pairs(m.text('items')).map(([label, text]) => (text ? { when: label, text } : { when: '', text: label }))
  const across = m.wide
  const dot = typeSize(size, 26, 11)
  const year = across ? fitLines(items.map((item) => item.when), (m.inner / Math.max(items.length, 1)) * 0.86, typeSize(size, 60, 30)) : Math.min(typeSize(size, 60, 28), ((m.innerH * 0.7) / Math.max(items.length, 1)) * 0.5)
  const reading = Math.min(typeSize(size, 30, 14), across ? Math.max(typeSize(size, 22, 10.5), (m.inner / Math.max(items.length, 1)) * 0.085) : ((m.innerH * 0.7) / Math.max(items.length, 1)) * 0.3)
  return (
    <Page size={size} surface={m.surface} report={m.report}>
      <Heading props={props} height={0.22} />
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: across ? 'row' : 'column', marginTop: m.gap * 2, minHeight: 0, gap: across ? m.gap : 0, alignItems: across ? 'flex-end' : 'stretch' }}>
        {items.map((item, i) => (
          <div key={i} {...leadItem(i, items.length - 1)} style={{ position: 'relative', flex: '1 1 0', minWidth: 0, minHeight: across ? '46%' : 0, paddingLeft: across ? 0 : dot * 3, paddingTop: across ? dot * 2.6 : 0 }}>
            <div style={{ position: 'absolute', background: hairline(m.surface), ...(across ? { left: 0, right: i === items.length - 1 ? 0 : -m.gap, top: dot / 2 - 1, height: 2 } : { left: dot / 2 - 1, top: dot * 0.4, bottom: i === items.length - 1 ? '40%' : 0, width: 2 }) }} />
            <div data-fill={both(leadColour(m.surface, m.tone), m.colour)} style={{ position: 'absolute', left: 0, top: across ? 0 : dot * 0.4, width: dot, height: dot, background: i === items.length - 1 ? leadColour(m.surface, m.tone) : m.colour }} />
            <div style={{ display: across ? 'block' : 'flex', gap: m.gap }}>
              <div className="t-title" style={{ fontSize: year, lineHeight: 1, color: m.colour, flex: '0 0 32%' }}>{item.when}</div>
              <div className="t-body" style={{ fontSize: reading, lineHeight: 1.4, color: m.colour, marginTop: across ? 12 : 4 }}>{item.text}</div>
            </div>
          </div>
        ))}
      </div>
      <Foot props={props}><Note props={props} copyKey="note">{m.text('note')}</Note></Foot>
    </Page>
  )
}

function CaseStudy(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const m = metrics(props)
  const facts = pairs(m.text('facts'))
  const share = (doc.layout.splitRatio || 50) / 100
  const side = m.wide
  const flip = doc.layout.photoSide === 'right' || doc.layout.photoSide === 'bottom'
  const social = size.medium === 'social'
  const bodyText = m.text('body')
  const width = side ? size.width * (1 - share) - m.p * 1.6 : m.inner
  const heading = (
    <Title size={fitTitle(m.heading, width, m.innerH * 0.2, typeSize(size, 88, side ? 48 : 46))} color={m.colour} copyKey="heading">{m.heading}</Title>
  )
  // More facts than fit at full size take smaller type and closer lines.
  const [factSize, factPad] = [typeSize(size, 28, 12), typeSize(size, 14, 6)]
  const textRoom = side ? size.height - m.p * 1.6 : size.height * (1 - share) - m.p * 1.5
  const used = typeSize(size, 88, side ? 48 : 46) * 1.1 + typeSize(size, 34, 16) * 1.6 + (side || social ? (bodyText ? countLines(bodyText, width, typeSize(size, 30, 13.5), false) * typeSize(size, 30, 13.5) * 1.45 : 0) : 0) + m.gap * 2 + typeSize(size, 80, 40)
  const f = Math.max(0.6, Math.min(1, (textRoom - used) / Math.max(1, facts.length * (factSize * 1.45 + factPad * 2))))
  const list = (
    <div style={{ width: side || social ? '100%' : '46%', flex: '0 0 auto' }}>
      {facts.map(([label, value], i) => (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, borderTop: `1px solid ${hairline(m.surface)}`, padding: `${factPad * (facts.length > 5 ? f : 1)}px 0` }}>
          <span className="t-body" style={{ fontSize: factSize * (facts.length > 5 ? f : 1), color: m.colour, flex: '0 0 auto' }}>{label}</span>
          <span className="t-body" style={{ fontSize: factSize * (facts.length > 5 ? f : 1), color: m.colour, fontWeight: 600, textAlign: 'right' }}>{value}</span>
        </div>
      ))}
    </div>
  )
  return (
    <div style={{ position: 'absolute', inset: 0, background: ground(m.surface), display: 'flex', flexDirection: side ? (flip ? 'row-reverse' : 'row') : flip ? 'column-reverse' : 'column' }}>
      <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={side ? { width: `${share * 100}%`, height: '100%', flex: '0 0 auto' } : { width: '100%', height: `${share * 100}%`, flex: '0 0 auto' }} />
      <div style={{ flex: 1, minHeight: 0, minWidth: 0, padding: side ? m.p * 0.8 : `${m.p * 0.7}px ${m.p}px ${m.p * 0.8}px`, display: 'flex', flexDirection: 'column' }}>
        {heading}
        <Body size={typeSize(size, 34, 16)} color={m.colour} copyKey="finding" slot="subhead" style={{ marginTop: 10 }}>{m.text('finding')}</Body>
        <div style={{ marginTop: 'auto', paddingTop: m.gap, display: 'flex', flexDirection: side || social ? 'column' : 'row', gap: m.gap * 1.2 }}>
          {bodyText ? <Body size={typeSize(size, 30, 13.5)} color={m.colour} copyKey="body" style={{ flex: 1 }}>{bodyText}</Body> : null}
          {list}
        </div>
        <Foot props={props} />
        {template.logo === 'none' ? <div style={{ marginTop: 10 }}><Note props={props} copyKey="caption">{m.text('caption')}</Note></div> : null}
      </div>
    </div>
  )
}

function Divider(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const m = metrics(props)
  const number = m.text('figure')
  const photo = template.photoSlots > 0 && doc.layout.photoOn
  return (
    <Page size={size} surface={m.surface} report={m.report}>
      {photo ? (
        <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} clip={windowClip(false)} style={{ position: 'absolute', right: -size.width * 0.06, top: size.height * 0.05, width: m.wide ? '56%' : '78%', aspectRatio: '217.51 / 192.53' }} />
      ) : null}
      <Title size={Math.min(typeSize(size, 420, 220), m.innerH * 0.42)} color={leadColour(m.surface, m.tone)} copyKey="figure" slot="hero" style={{ lineHeight: 0.85, position: 'relative' }}>{number}</Title>
      <div style={{ marginTop: 'auto', position: 'relative' }}>
        <Heading props={props} max={typeSize(size, 120, 60)} height={0.3} />
        <Rule surface={m.surface} style={{ margin: `${m.gap}px 0` }} />
        <Body size={typeSize(size, 34, 16)} color={m.colour} copyKey="body" style={{ maxWidth: '72%' }}>{m.text('body')}</Body>
      </div>
    </Page>
  )
}

function SlideCover(props: CanvasProps) {
  const { template, doc, size, interactive, onPan } = props
  const m = metrics(props)
  const share = (doc.layout.splitRatio || 54) / 100
  const panel = size.height * (1 - share)
  return (
    <div style={{ position: 'absolute', inset: 0, background: ground(m.surface), display: 'flex', flexDirection: 'column' }}>
      <Photo doc={doc} slot={0} interactive={interactive} onPan={onPan} style={{ width: '100%', height: `${share * 100}%`, flex: '0 0 auto' }} />
      <div style={{ flex: 1, padding: m.p, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <Title size={fitTitle(m.heading, m.inner, panel - m.p * 2 - 130 * unit(size), typeSize(size, 128, 60))} color={m.colour} copyKey="title">{m.heading}</Title>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: m.gap }}>
          <Body size={typeSize(size, 34, 14)} color={m.colour} copyKey="caption" style={{ flex: 1 }}>{m.text('caption')}</Body>
          <Mark template={template} doc={doc} size={size} />
        </div>
      </div>
    </div>
  )
}

function SlidePoint(props: CanvasProps) {
  const { size } = props
  const m = metrics(props)
  const number = m.text('figure')
  return (
    <Page size={size} surface={m.surface}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', borderTop: `${8 * unit(size)}px solid ${leadColour(m.surface, m.tone)}`, paddingTop: m.gap }}>
        <Title size={typeSize(size, 150, 80)} color={leadColour(m.surface, m.tone)} copyKey="figure" slot="hero" style={{ lineHeight: 0.9 }}>{number}</Title>
      </div>
      <div style={{ marginTop: 'auto' }}>
        <Title size={fitTitle(m.heading, m.inner, m.innerH * 0.42, typeSize(size, 124, 60))} color={m.colour} copyKey="title">{m.heading}</Title>
        <Body size={typeSize(size, 42, 18)} color={m.colour} copyKey="body" style={{ marginTop: m.gap, lineHeight: 1.35 }}>{m.text('body')}</Body>
      </div>
      <Foot props={props}><Note props={props} copyKey="caption">{m.text('caption')}</Note></Foot>
    </Page>
  )
}

function SlideClose(props: CanvasProps) {
  const { template, doc, size } = props
  const m = metrics(props)
  return (
    <Page size={size} surface={m.surface}>
      <Title size={fitTitle(m.heading, m.inner, m.innerH * 0.5, typeSize(size, 150, 60))} color={m.colour} copyKey="title">{m.heading}</Title>
      <Body size={typeSize(size, 42, 18)} color={m.colour} copyKey="body" style={{ marginTop: m.gap, lineHeight: 1.35, maxWidth: '86%' }}>{m.text('body')}</Body>
      <div style={{ marginTop: 'auto' }}>
        <Mark template={template} doc={doc} size={size} scale={1.6} />
        <Rule surface={m.surface} style={{ margin: `${m.gap * 1.3}px 0 ${m.gap}px` }} />
        <Body size={typeSize(size, 38, 15)} color={m.surface === 'paper' ? COLOUR.basalt : m.colour} weight={600} copyKey="web">{m.text('web')}</Body>
      </div>
    </Page>
  )
}
