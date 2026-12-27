import { cloneElement, type CSSProperties, type ReactElement } from 'react'
import { both, leadItem } from '../lib/leads'
import { BarRows, LineChart, ShareStack, leadIndex } from './Charts'
import { colourHex, inkFor } from '../data/brandKit'
import { COLOUR } from '../lib/brand'
import { pairs, parseSeries, parseTable } from '../lib/series'
import type { Surface } from '../types'
import { isLive, mix as mixTo } from '../lib/live'
import { LiveArt } from './LiveArt'

export type WidgetId =
  | 'bars' | 'columns' | 'line' | 'share' | 'split' | 'lights' | 'dots' | 'slope' | 'areas' | 'levels'
  | 'gantt' | 'timeline' | 'steps' | 'agenda' | 'checks' | 'list' | 'contents'
  | 'table' | 'prices' | 'status' | 'compare' | 'facts' | 'people' | 'questions' | 'minutes' | 'quadrant'
  | 'ring' | 'loop' | 'passing' | 'rotate' | 'finder' | 'tank' | 'dial'

export const WIDGET_GROUPS = ['Charts', 'Time', 'Lists and tables', 'Moving words and dials'] as const

export const WIDGETS: { id: WidgetId; label: string; group: (typeof WIDGET_GROUPS)[number]; hint: string; sample: string }[] = [
  { id: 'bars', label: 'Bars', group: 'Charts', hint: 'One a line, as Label: number', sample: 'Sky Gardens: 112\nTrudgian Street approved: 42\nMenser Street approved: 23\nWeedon Street lots: 6' },
  { id: 'columns', label: 'Columns', group: 'Charts', hint: 'One a line, as Label: number', sample: 'Lot 1: 760\nLot 2: 1735\nLot 3: 2112\nLot 4: 2206\nLot 5: 2113\nLot 6: 5004' },
  { id: 'line', label: 'Line', group: 'Charts', hint: 'One a line, as Label: number', sample: 'Example 1: 2\nExample 2: 5\nExample 3: 4\nExample 4: 8' },
  { id: 'share', label: 'Shares, stacked', group: 'Charts', hint: 'One a line, as Label: number', sample: 'Townhouses: 24\nApartments: 18' },
  { id: 'split', label: 'One bar, split', group: 'Charts', hint: 'One a line, as Label: number', sample: 'Townhouses: 24\nApartments: 18' },
  { id: 'lights', label: 'Lights on, a count', group: 'Charts', hint: 'Lit: how many, then Total: how many', sample: 'Lots shown: 1\nLots in all: 6' },
  { id: 'dots', label: 'Dots on a line', group: 'Charts', hint: 'One a line, as Label: number', sample: 'Lot 1: 760\nLot 3: 2112\nLot 6: 5004' },
  { id: 'slope', label: 'Before and after', group: 'Charts', hint: 'One a line, as Label | before | after', sample: 'Blocks | 1 | 6\n[Measure] | 3 | 4' },
  { id: 'areas', label: 'Areas to scale', group: 'Charts', hint: 'One a line, as Label: number', sample: 'Lot 6: 5004\nLot 4: 2206\nLot 5: 2113\nLot 3: 2112\nLot 2: 1735\nLot 1: 760' },
  { id: 'levels', label: 'Progress levels', group: 'Charts', hint: 'One a line, as Label: percent', sample: '[Trade 1]: 80\n[Trade 2]: 45\n[Trade 3]: 10' },
  { id: 'gantt', label: 'Programme', group: 'Time', hint: 'One a line, as Label: start-end, in months', sample: 'Site and suburb: 1-3\nApproval: 3-8\nDelivery: 8-18\nKeys: 18-19' },
  { id: 'timeline', label: 'Timeline', group: 'Time', hint: 'One a line, as Date: what happens', sample: '[Date]: We walk the site\n[Date]: Plans go to council\n[Date]: Work starts\n[Date]: Keys' },
  { id: 'steps', label: 'Steps in order', group: 'Time', hint: 'One a line, as Step: a few words', sample: 'We look: We walk the block and read the plans\nWe talk: You hear what it could be, in plain words\nYou choose: Sell, wait or share' },
  { id: 'agenda', label: 'Agenda', group: 'Time', hint: 'One a line, as Time: what happens', sample: '[Time]: Doors open\n[Time]: A walk through the plans\n[Time]: Questions' },
  { id: 'checks', label: 'Checklist', group: 'Lists and tables', hint: 'One a line. End a line with : done, : under way or : to come', sample: 'Title search: done\nSite walk: under way\nCouncil meeting: to come' },
  { id: 'list', label: 'Window list', group: 'Lists and tables', hint: 'One a line. Label: text puts the label in bold', sample: 'Shops: A short walk away\nParks: Room to run\nBuses: At the end of the street' },
  { id: 'contents', label: 'Contents', group: 'Lists and tables', hint: 'One a line, as Heading: page', sample: 'The year in short: 02\nWhere we work: 04\nWhat comes next: 08' },
  { id: 'table', label: 'Table', group: 'Lists and tables', hint: 'One row a line, with | between cells. The first row is the heading', sample: 'Lot | Area\nLot 1 | 760 sqm\nLot 2 | 1,735 sqm\nLot 3 | 2,112 sqm' },
  { id: 'prices', label: 'Price list', group: 'Lists and tables', hint: 'One a line, as What: price', sample: 'One bedroom: [Price]\nTwo bedroom: [Price]\nThree bedroom: [Price]' },
  { id: 'status', label: 'Status table', group: 'Lists and tables', hint: 'One a line, as Item: On track, Watch or Action', sample: 'Programme: On track\nCost: Watch\nApprovals: Action' },
  { id: 'compare', label: 'Side by side', group: 'Lists and tables', hint: 'One row a line, with | between cells. The first row is the heading', sample: '| Sell now | Share it\nTime | [Months] | [Months]\nYour part | Sign once | Stay to the end' },
  { id: 'facts', label: 'Facts', group: 'Lists and tables', hint: 'One a line, as What it counts: figure', sample: 'Apartments at Sky Gardens: 112\nTowers: 2\nLots at Weedon Street: 6' },
  { id: 'people', label: 'People', group: 'Lists and tables', hint: 'One a line, as Name: role', sample: 'Ben Ferris: Director\n[Name]: [Role]\n[Name]: [Role]' },
  { id: 'questions', label: 'Questions', group: 'Lists and tables', hint: 'One a line, as Question?: answer', sample: 'Do I have to sell?: No. You can wait, or share\nWill you tell me what it is worth?: We show you the working' },
  { id: 'minutes', label: 'Minutes on foot', group: 'Lists and tables', hint: 'One a line, as Place: minutes', sample: '[Station]: 4\n[Shops]: 7\n[Park]: 9' },
  { id: 'quadrant', label: 'Likely and serious', group: 'Lists and tables', hint: 'One a line, as Risk: likely 1 to 3, serious 1 to 3', sample: '[Risk 1]: 1, 3\n[Risk 2]: 2, 2\n[Risk 3]: 3, 1' },
  { id: 'rotate', label: 'Changing word', group: 'Moving words and dials', hint: 'The line that stays, then one a line for the words that change', sample: 'A place to\ngrow up\nput down roots\ncook for ten' },
  { id: 'finder', label: 'One word in focus', group: 'Moving words and dials', hint: 'One short line. A frame moves from word to word', sample: 'Look north before you look at the kitchen' },
  { id: 'passing', label: 'Passing lines', group: 'Moving words and dials', hint: 'One a line. Each runs the opposite way to the last', sample: 'Land into addresses\nDreamline Developments' },
  { id: 'loop', label: 'Line on a curve', group: 'Moving words and dials', hint: 'One short line that runs along a bend', sample: 'Come and see where it goes' },
  { id: 'ring', label: 'Ring of words', group: 'Moving words and dials', hint: 'A few words that turn around the logo window', sample: 'Land into addresses' },
  { id: 'tank', label: 'Filling squares', group: 'Moving words and dials', hint: 'One a line, as Label: percent', sample: '[Homes sold]: 72\n[Homes let]: 40' },
  { id: 'dial', label: 'Dials', group: 'Moving words and dials', hint: 'One a line, as Label: percent', sample: '[Stage 1]: 80\n[Stage 2]: 35' },
]

export const widgetById = (id: string | undefined) => WIDGETS.find((item) => item.id === id) ?? WIDGETS[0]

const HEAD = "'Red Hat Display', Arial, sans-serif"
const TEXT = "'Hanken Grotesk', Arial, sans-serif"
const window4 = 'polygon(0 0, 100% 30%, 100% 100%, 0 88%)'

export type WidgetProps = { id: string; text: string; w: number; h: number; surface: Surface; on: string; label: number; floor: number; lead: number; accent?: string; main?: string }

export function Widget({ id, text, w, h, surface: page, on, label, floor, lead, accent, main }: WidgetProps) {
  const ink = inkFor(on)
  const dark = ink === COLOUR.white
  const red = on === COLOUR.coral || on === colourHex('alert-8') || on === colourHex('alert-9')
  const gold = on === COLOUR.lamp || on === colourHex('lamp-8')
  const blue = red || on === COLOUR.cobalt || on === colourHex('cobalt-8')
  // Charts read the ground they sit on, which may be a panel and not the page.
  const surface: Surface = dark ? (blue ? 'cobalt' : 'basalt') : page
  const hot = accent || (dark ? (blue ? COLOUR.white : COLOUR.lightBlue) : gold ? COLOUR.basalt : COLOUR.cobalt)
  const cool = main || (dark ? (red ? colourHex('alert-4') : blue ? colourHex('cobalt-5') : colourHex('stone-dark-5')) : gold ? colourHex('lamp-6') : colourHex('stone-4'))
  const line = dark ? 'rgba(255,255,255,0.4)' : COLOUR.steel
  const rows = pairs(text)
  const series = parseSeries(text)
  const count = Math.max(1, rows.length)
  const type = (perRow: number, across = 26) => Math.max(floor, Math.min(label * 1.35, h / (count * perRow), w / across))
  const pick = (max: number, fallback: number) => (lead > 0 ? Math.min(lead, max) - 1 : fallback)
  const base: CSSProperties = { width: w, height: h, color: ink, fontFamily: TEXT, fontSize: label, lineHeight: 1.35, overflow: 'hidden' }
  const strong = (size: number): CSSProperties => ({ fontFamily: HEAD, fontWeight: 700, fontSize: size, lineHeight: 1.08 })
  const glyph = (size: number, fill: string, state?: string, tone?: string) => (
    <span
      data-fill={tone}
      style={{
        flex: '0 0 auto', width: size, height: size, display: 'block', clipPath: window4,
        background: state === 'under way' ? `repeating-linear-gradient(180deg, ${fill} 0 ${size / 8}px, transparent ${size / 8}px ${size / 4}px)` : fill,
      }}
    />
  )
  const hollow = (size: number, colour: string) => (
    <svg width={size} height={size} viewBox="0 0 20 20" style={{ flex: '0 0 auto' }} aria-hidden="true"><polygon points="1.5,2 18.5,7 18.5,18.5 1.5,16.5" fill="none" stroke={colour} strokeWidth="2" /></svg>
  )
  /** The two colours a shape or some words can take as the lead comes and goes. */
  const shape = both(hot, cool)
  const words = both(hot, ink)
  const over = both(inkFor(hot), ink)
  const stackRows = (children: ReactElement[], at = -1) => <div style={{ ...base, display: 'flex', flexDirection: 'column' }}>{children.map((child, i) => cloneElement(child, leadItem(i, at)))}</div>
  const rule = (i: number): CSSProperties => ({ borderTop: i ? `1px solid ${line}` : 'none' })

  if (isLive(id)) return <LiveArt args={{ id, w, h, n: count, seed: 0, main: cool, rest: line.startsWith('rgba') ? mixTo(on, COLOUR.white, 0.24) : colourHex('stone-3'), accent: hot, on, ink, text, type: label }} />

  switch (id) {
    case 'bars': return <BarRows points={series} surface={surface} type={type(4.4, 22)} lead={pick(count, leadIndex(series))} leadColour={hot} restColour={cool} style={{ width: w, height: h }} />
    case 'line': return <LineChart points={series} surface={surface} type={Math.max(floor, Math.min(label, h / 9))} lead={pick(count, count - 1)} leadColour={hot} restColour={cool} width={w} height={h} />
    case 'share': return <ShareStack points={series} surface={surface} type={type(5.2, 20)} lead={pick(count, leadIndex(series))} leadColour={hot} style={{ width: w, height: h }} />
    case 'columns': {
      const size = Math.max(floor, Math.min(label, w / (count * 5.4)))
      const top = Math.max(...series.map((item) => item.value), 1)
      const at = pick(count, leadIndex(series))
      const room = h - size * 4.2
      return (
        <div style={{ ...base, display: 'flex', alignItems: 'flex-end', gap: w * 0.02 }}>
          {series.map((item, i) => (
            <div key={i} {...leadItem(i, at)} style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...strong(size * 1.25), marginBottom: size * 0.4, whiteSpace: 'nowrap' }}>{item.text}</div>
              <div data-fill={shape} style={{ height: Math.max(2, (room * Math.max(0, item.value)) / top), background: i === at ? hot : cool }} />
              <div style={{ fontSize: size, paddingTop: size * 0.4, lineHeight: 1.2, height: size * 2 }}>{item.label}</div>
            </div>
          ))}
        </div>
      )
    }
    case 'split': {
      const total = series.reduce((sum, item) => sum + Math.max(0, item.value), 0) || 1
      const at = pick(count, leadIndex(series))
      const size = Math.max(floor, Math.min(label, w / 30))
      return (
        <div style={{ ...base, display: 'flex', gap: 3 }}>
          {series.map((item, i) => (
            <div key={i} {...leadItem(i, at)} style={{ flex: `${Math.max(item.value / total, 0.08)} 1 0`, minWidth: 0, display: 'flex', flexDirection: 'column', gap: size * 0.6 }}>
              <div data-fill={shape} style={{ flex: 1, background: i === at ? hot : cool }} />
              <div style={strong(size * 2)}>{item.text}</div>
              <div style={{ fontSize: size, lineHeight: 1.25, minHeight: size * 2.5 }}>{item.label}</div>
            </div>
          ))}
        </div>
      )
    }
    case 'lights': {
      const lit = series[0]?.value ?? 0
      const total = Math.max(1, Math.min(400, Math.round(series[1]?.value ?? 100)))
      const size = Math.max(floor, Math.min(label, w / 22))
      const foot = size * 2.2
      let cols = 1
      let cell = 0
      for (let c = 1; c <= total; c += 1) {
        const side = Math.min(w / c, (h - foot) / Math.ceil(total / c))
        if (side > cell) [cell, cols] = [side, c]
      }
      return (
        <div style={base}>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${cell}px)` }}>
            {Array.from({ length: total }, (_, i) => <span key={i} style={{ width: cell * 0.82, height: cell * 0.82, marginBottom: cell * 0.18, background: i < lit ? hot : cool, clipPath: window4 }} />)}
          </div>
          <div style={{ fontSize: size, paddingTop: size * 0.5 }}>{series.map((item) => `${item.label}, ${item.text}`).join('. ')}</div>
        </div>
      )
    }
    case 'dots': {
      const size = type(3.4, 24)
      const top = Math.max(...series.map((item) => item.value), 1)
      const at = pick(count, leadIndex(series))
      return stackRows(series.map((item, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: size * 0.5 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: size }}><span>{item.label}</span><b style={{ fontFamily: HEAD }}>{item.text}</b></div>
          <div style={{ position: 'relative', height: size * 1.1 }}>
            <span style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: 2, marginTop: -1, background: cool }} />
            <span data-fill={words} style={{ position: 'absolute', left: `calc(${(Math.max(0, item.value) / top) * 100}% - ${size * 1.1 * (Math.max(0, item.value) / top)}px)`, width: size * 1.1, height: size * 1.1, background: i === at ? hot : ink, clipPath: window4 }} />
          </div>
        </div>
      )), at)
    }
    case 'slope': {
      const cells = parseTable(text)
      const num = (value = '') => Number(value.replace(/[^\d.-]/g, '')) || 0
      const top = Math.max(1, ...cells.flatMap((row) => [num(row[1]), num(row[2])]))
      const size = Math.max(floor, Math.min(label, w / 24, h / 9))
      const x = [size * 3.2, w - size * 3.2]
      const y = (value: number) => h - size * 2 - ((h - size * 5) * value) / top
      return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: 'block', fontFamily: TEXT }}>
          {x.map((at) => <line key={at} x1={at} x2={at} y1={size} y2={h - size * 1.4} stroke={line} strokeWidth={1} />)}
          {cells.map((row, i) => {
            const on1 = i === pick(cells.length, 0)
            const [a, b] = [y(num(row[1])), y(num(row[2]))]
            return (
              <g key={i} {...leadItem(i, pick(cells.length, 0))}>
                <line data-fill={shape} x1={x[0]} y1={a} x2={x[1]} y2={b} stroke={on1 ? hot : cool} strokeWidth={on1 ? size * 0.3 : size * 0.16} />
                <text x={x[0] - size * 0.6} y={a} dy="0.35em" textAnchor="end" fontSize={size * 1.3} fontWeight={700} fontFamily={HEAD} fill={ink}>{row[1]}</text>
                <text x={x[1] + size * 0.6} y={b} dy="0.35em" fontSize={size * 1.3} fontWeight={700} fontFamily={HEAD} fill={ink}>{row[2]}</text>
                <text x={x[0] + size * 0.8} y={a + (b < a ? size * 1.5 : -size * 0.9)} fontSize={size} fill={ink}>{row[0]}</text>
              </g>
            )
          })}
          <text x={x[0]} y={h - 3} textAnchor="middle" fontSize={size} fill={ink}>Before</text>
          <text x={x[1]} y={h - 3} textAnchor="middle" fontSize={size} fill={ink}>After</text>
        </svg>
      )
    }
    case 'areas': {
      const items = series.map((item, i) => ({ ...item, i })).filter((item) => item.value > 0).sort((a, b) => b.value - a.value)
      const at = pick(count, leadIndex(series))
      const boxes: { item: (typeof items)[number]; x: number; y: number; w: number; h: number }[] = []
      const lay = (list: typeof items, x: number, y: number, bw: number, bh: number) => {
        if (list.length === 0) return
        if (list.length === 1) return void boxes.push({ item: list[0], x, y, w: bw, h: bh })
        const total = list.reduce((sum, item) => sum + item.value, 0)
        let sum = 0
        let cut = 0
        while (cut < list.length - 1 && sum < total / 2 - list[cut].value / 3) sum += list[cut++].value
        cut = Math.max(1, cut)
        sum = list.slice(0, cut).reduce((all, item) => all + item.value, 0)
        const share = sum / total
        if (bw >= bh) { lay(list.slice(0, cut), x, y, bw * share, bh); lay(list.slice(cut), x + bw * share, y, bw * (1 - share), bh) }
        else { lay(list.slice(0, cut), x, y, bw, bh * share); lay(list.slice(cut), x, y + bh * share, bw, bh * (1 - share)) }
      }
      lay(items, 0, 0, w, h)
      return (
        <div style={{ ...base, position: 'relative' }}>
          {boxes.map((box) => {
            const fill = box.item.i === at ? hot : cool
            const size = Math.max(floor, Math.min(label, box.w / 7, box.h / 3.4))
            const roomy = box.w > size * 3.6 && box.h > size * 2.6
            return (
              <div key={box.item.i} {...leadItem(box.item.i, at)} data-fill={shape} data-tone={both(inkFor(hot), inkFor(cool))} style={{ position: 'absolute', left: box.x, top: box.y, width: box.w - 4, height: box.h - 4, background: fill, color: inkFor(fill), padding: size * 0.5, overflow: 'hidden', fontSize: size, lineHeight: 1.2 }}>
                {roomy ? <><div style={strong(size * 1.3)}>{box.item.text}</div>{box.item.label}</> : box.item.label}
              </div>
            )
          })}
        </div>
      )
    }
    case 'levels': {
      const size = type(3.6, 22)
      return stackRows(series.map((item, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: size * 0.4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: size }}><span>{item.label}</span><b style={{ fontFamily: HEAD }}>{Math.min(100, Math.max(0, item.value))}%</b></div>
          <div style={{ height: size * 0.9, background: cool }}><div style={{ width: `${Math.min(100, Math.max(0, item.value))}%`, height: '100%', background: hot }} /></div>
        </div>
      )))
    }
    case 'gantt': {
      const spans = rows.map(([name, span]) => {
        const [a, b] = (span.match(/\d+(\.\d+)?/g) ?? ['1', '2']).map(Number)
        return { name, a, b: Math.max(a + 0.5, b ?? a + 1), span }
      })
      const from = Math.min(...spans.map((item) => item.a))
      const to = Math.max(...spans.map((item) => item.b))
      const size = type(3.2, 24)
      const at = pick(count, 1)
      return stackRows(spans.map((item, i) => (
        <div key={i} style={{ flex: 1, ...rule(i), display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: size * 0.4 }}>
          <div style={{ fontSize: size, display: 'flex', justifyContent: 'space-between' }}><span>{item.name}</span><span>Months {item.span}</span></div>
          <div style={{ position: 'relative', height: size * 1.1 }}>
            <span data-fill={shape} style={{ position: 'absolute', left: `${((item.a - from) / (to - from)) * 100}%`, width: `${((item.b - item.a) / (to - from)) * 100}%`, top: 0, bottom: 0, background: i === at ? hot : cool }} />
          </div>
        </div>
      )), at)
    }
    case 'timeline': {
      const across = w > h * 1.5
      const at = pick(count, -1)
      if (across) {
        const size = Math.max(floor, Math.min(label, w / (count * 9)))
        return (
          <div style={{ ...base, display: 'flex', gap: w * 0.02 }}>
            {rows.map(([date, what], i) => (
              <div key={i} {...leadItem(i, at)} style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', marginRight: i < count - 1 ? -w * 0.02 : 0 }}>{glyph(size * 1.7, i === at ? hot : i < at || at < 0 ? ink : cool, undefined, both(hot, i < at || at < 0 ? ink : cool))}<span style={{ flex: 1, height: 2, background: i < count - 1 ? line : 'transparent' }} /></div>
                <div style={{ ...strong(size * 1.3), margin: `${size * 0.8}px 0 ${size * 0.4}px` }}>{date}</div>
                <div style={{ fontSize: size }}>{what}</div>
              </div>
            ))}
          </div>
        )
      }
      const size = type(3.8, 20)
      return stackRows(rows.map(([date, what], i) => (
        <div key={i} style={{ flex: 1, display: 'flex', gap: size * 1.2 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>{glyph(size * 1.4, i === at ? hot : i < at || at < 0 ? ink : cool, undefined, both(hot, i < at || at < 0 ? ink : cool))}<span style={{ flex: 1, width: 2, background: i < count - 1 ? line : 'transparent' }} /></div>
          <div style={{ paddingBottom: size * 0.8 }}><div style={strong(size * 1.3)}>{date}</div><div style={{ fontSize: size, paddingTop: size * 0.3 }}>{what}</div></div>
        </div>
      )), at)
    }
    case 'steps': {
      const across = w > h * 1.7
      const size = across ? Math.max(floor, Math.min(label, w / (count * 10))) : type(4.2, 20)
      return (
        <div style={{ ...base, display: 'flex', flexDirection: across ? 'row' : 'column', gap: across ? w * 0.03 : 0 }}>
          {rows.map(([name, what], i) => (
            <div key={i} {...leadItem(i, lead > 0 ? Math.min(lead, count) - 1 : -1)} style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: across ? 'column' : 'row', gap: size, borderTop: `1px solid ${line}`, paddingTop: size * 0.7 }}>
              <div data-tone={words} style={{ ...strong(size * 2.2), color: lead > 0 && i === lead - 1 ? hot : ink, width: across ? undefined : size * 2.4, flex: 'none' }}>{i + 1}</div>
              <div><div style={strong(size * 1.3)}>{name}</div><div style={{ fontSize: size, paddingTop: size * 0.4 }}>{what}</div></div>
            </div>
          ))}
        </div>
      )
    }
    case 'agenda':
    case 'contents':
    case 'prices': {
      const size = type(id === 'agenda' ? 2.9 : 2.7, 17)
      const at = pick(count, -1)
      return stackRows(rows.map(([a, b], i) => (
        <div key={i} data-tone={words} style={{ flex: 1, maxHeight: size * 4.4, ...rule(i), display: 'flex', alignItems: 'center', gap: size, fontSize: size * 1.1, color: i === at ? hot : ink }}>
          {id === 'agenda' ? <><b style={{ fontFamily: HEAD, width: '26%' }}>{a}</b><span style={{ flex: 1 }}>{b}</span></> : <><span style={{ flex: 1, ...(id === 'contents' ? { fontFamily: HEAD, fontWeight: 700 } : {}) }}>{a}</span><b style={{ fontFamily: HEAD, fontVariantNumeric: 'tabular-nums' }}>{b}</b></>}
        </div>
      )), at)
    }
    case 'checks': {
      const size = type(2.7, 19)
      return stackRows(rows.map(([name, state], i) => {
        const mark = state.toLowerCase()
        const known = /^(done|under way|to come)$/.test(mark)
        const open = mark === 'to come' || mark === ''
        return (
          <div key={i} style={{ flex: 1, maxHeight: size * 4, display: 'flex', alignItems: 'center', gap: size, fontSize: size * 1.1 }}>
            {open ? hollow(size * 1.5, hot) : glyph(size * 1.5, hot, mark)}
            <span style={{ flex: 1 }}>{known || !state ? name : `${name}: ${state}`}</span>
            {known ? <span style={{ fontSize: size }}>{state}</span> : null}
          </div>
        )
      }))
    }
    case 'list': {
      const size = type(3, 20)
      return stackRows(rows.map(([name, what], i) => (
        <div key={i} style={{ flex: 1, maxHeight: size * 6, display: 'flex', alignItems: 'flex-start', gap: size }}>
          <span style={{ paddingTop: size * 0.15 }}>{glyph(size * 1.1, hot)}</span>
          <div>{what ? <><div style={strong(size * 1.25)}>{name}</div><div style={{ fontSize: size, paddingTop: size * 0.25 }}>{what}</div></> : <div style={{ fontSize: size * 1.1 }}>{name}</div>}</div>
        </div>
      )))
    }
    case 'table':
    case 'compare': {
      const cells = parseTable(text)
      const cols = cells[0]?.length ?? 1
      const size = Math.max(floor, Math.min(label * 1.15, h / (cells.length * 2.5), w / (cols * 9)))
      const at = id === 'compare' ? Math.min(lead || 1, Math.max(1, cols - 1)) : lead > 0 ? Math.min(lead, cells.length - 1) : -1
      return (
        <div style={{ ...base, display: 'flex', flexDirection: 'column' }}>
          {cells.map((row, r) => (
            <div key={r} style={{ flex: 1, maxHeight: size * (id === 'compare' ? 6 : 3.6), display: 'flex', borderTop: r > 1 ? `1px solid ${line}` : r === 1 ? `2px solid ${ink}` : 'none' }}>
              {row.map((cell, c) => {
                const lit = id === 'compare' ? c === at && c > 0 : r === at && r > 0
                return (
                  <div key={c} {...(id === 'compare' ? (c > 0 ? leadItem(c - 1, at - 1, 'cells') : {}) : r > 0 ? leadItem(r - 1, at - 1, 'cells') : {})} data-fill={both(hot, 'rgba(0, 0, 0, 0)')} data-tone={over} style={{ flex: c === 0 ? 1.25 : 1, minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: id === 'table' && c > 0 && /^[\d$[(-]/.test(cells[1]?.[c] ?? '') ? 'flex-end' : 'flex-start', padding: `0 ${size * 0.6}px 0 ${c === 0 && !lit ? 0 : size * 0.6}px`, background: lit ? hot : undefined, color: lit ? inkFor(hot) : ink, fontSize: size, lineHeight: 1.25, ...(r === 0 ? { fontFamily: HEAD, fontWeight: 700, fontSize: size * 1.1 } : {}), fontVariantNumeric: 'tabular-nums' }}>
                    {cell}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )
    }
    case 'status': {
      const size = type(2.6, 18)
      return stackRows(rows.map(([name, state], i) => {
        const mark = state.toLowerCase()
        const fill = mark === 'action' ? (dark ? COLOUR.lamp : COLOUR.coral) : mark === 'watch' ? (dark ? colourHex('cobalt-dark-3') : colourHex('cobalt-3')) : ''
        return (
          <div key={i} style={{ flex: 1, maxHeight: size * 4, ...rule(i), display: 'flex', alignItems: 'center', fontSize: size * 1.1 }}>
            <span style={{ flex: 1 }}>{name}</span>
            <span style={{ width: '34%', alignSelf: 'stretch', display: 'flex', alignItems: 'center', paddingLeft: size, background: fill || undefined, color: fill ? inkFor(fill) : ink, fontWeight: fill ? 600 : 400 }}>{state}</span>
          </div>
        )
      }))
    }
    case 'facts': {
      const cols = w > h * 1.5 ? count : w > h * 0.62 && count > 3 ? 2 : 1
      const lines = Math.ceil(count / cols)
      const longest = Math.max(1, ...rows.map(([, figure]) => figure.length))
      const figure = Math.min((h / lines) * 0.4, (w / cols / longest) * 1.35)
      const size = Math.max(floor, Math.min(label, figure * 0.42))
      const at = pick(count, 0)
      return (
        <div style={{ ...base, display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gridAutoRows: '1fr', columnGap: w * 0.04 }}>
          {rows.map(([name, value], i) => (
            <div key={i} {...leadItem(i, at)} data-rule={`${both(hot, line)}|4|1`} style={{ borderTop: `${i === at ? 4 : 1}px solid ${i === at ? hot : line}`, paddingTop: size * 0.7, minWidth: 0 }}>
              <div data-tone={both(blue ? ink : hot, ink)} style={{ ...strong(figure), color: i === at && !blue ? hot : ink, whiteSpace: 'nowrap' }}>{value}</div>
              <div style={{ fontSize: size, paddingTop: size * 0.5, lineHeight: 1.25 }}>{name}</div>
            </div>
          ))}
        </div>
      )
    }
    case 'people': {
      const cols = w > h * 1.2 ? Math.min(4, count) : Math.min(2, count)
      const lines = Math.ceil(count / cols)
      const size = Math.max(floor, Math.min(label, w / (cols * 9)))
      const tall = Math.max(size * 3, h / lines - size * 4.6)
      return (
        <div style={{ ...base, display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: `${size}px ${w * 0.03}px`, alignContent: 'start' }}>
          {rows.map(([name, role], i) => (
            <div key={i} {...leadItem(i, pick(count, 0))} style={{ minWidth: 0 }}>
              <div data-fill={shape} data-tone={both(inkFor(hot), inkFor(cool))} style={{ height: tall, background: i === pick(count, 0) ? hot : cool, clipPath: 'polygon(0 0, 100% 12%, 100% 100%, 0 100%)', color: inkFor(i === pick(count, 0) ? hot : cool), display: 'flex', alignItems: 'flex-end', padding: size * 0.8, ...strong(Math.min(tall * 0.4, size * 3)) }}>
                {name.replace(/[[\]]/g, '').split(/\s+/).map((word) => word[0]).join('').slice(0, 2)}
              </div>
              <div style={{ ...strong(size * 1.25), paddingTop: size * 0.7 }}>{name}</div>
              <div style={{ fontSize: size, paddingTop: size * 0.25 }}>{role}</div>
            </div>
          ))}
        </div>
      )
    }
    case 'questions': {
      const size = type(5.4, 20)
      return stackRows(rows.map(([question, answer], i) => (
        <div key={i} style={{ flex: 1, borderTop: `1px solid ${line}`, paddingTop: size * 0.7 }}>
          <div style={strong(size * 1.45)}>{question}</div>
          <div style={{ fontSize: size, paddingTop: size * 0.45 }}>{answer}</div>
        </div>
      )))
    }
    case 'minutes': {
      const size = type(3.4, 20)
      const top = Math.max(...series.map((item) => item.value), 1)
      return stackRows(series.map((item, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: size }}>
          <div data-tone={words} style={{ ...strong(size * 2.2), width: size * 3, color: i === pick(count, -1) ? hot : ink }}>{item.text}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: size, paddingBottom: size * 0.4 }}>{item.label}, minutes on foot</div>
            <div style={{ height: 4, width: `${(Math.max(0, item.value) / top) * 100}%`, background: hot }} />
          </div>
        </div>
      )), pick(count, -1))
    }
    case 'quadrant': {
      const size = Math.max(floor, Math.min(label, w / 26, h / 16))
      const points = rows.map(([name, value]) => {
        const [likely = 1, serious = 1] = (value.match(/\d/g) ?? []).map((n) => Math.min(3, Math.max(1, Number(n))))
        return { name, likely, serious }
      })
      const grid = { w: w - size * 1.8, h: h - size * 1.8 }
      return (
        <div style={{ ...base, position: 'relative', fontSize: size }}>
          {Array.from({ length: 9 }, (_, i) => {
            const likely = (i % 3) + 1
            const serious = 3 - Math.floor(i / 3)
            const heat = likely + serious
            const fill = heat >= 6 ? (dark ? COLOUR.lamp : COLOUR.coral) : heat === 5 ? hot : heat === 4 ? cool : dark ? 'rgba(255,255,255,0.12)' : colourHex('stone-2')
            const names = points.filter((point) => point.likely === likely && point.serious === serious)
            const words = heat >= 6 ? inkFor(dark ? COLOUR.lamp : COLOUR.coral) : heat === 5 ? inkFor(hot) : heat === 4 ? inkFor(cool) : ink
            return <div key={i} style={{ position: 'absolute', left: size * 1.8 + (grid.w * (i % 3)) / 3, top: (grid.h * Math.floor(i / 3)) / 3, width: grid.w / 3 - 4, height: grid.h / 3 - 4, background: fill, color: words, padding: size * 0.5, lineHeight: 1.2 }}>{names.map((point, n) => <div key={n}>{point.name}</div>)}</div>
          })}
          <div style={{ position: 'absolute', left: size * 1.8, bottom: 0 }}>More likely →</div>
          <div style={{ position: 'absolute', left: 0, top: grid.h, transformOrigin: '0 0', transform: 'rotate(-90deg)', whiteSpace: 'nowrap', lineHeight: 1.2 }}>More serious →</div>
        </div>
      )
    }
  }
  return null
}
