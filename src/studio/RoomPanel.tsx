import { useRef, useState } from 'react'
import { NumberControl } from '../components/NumberControl'
import { Icon } from '../components/Icon'
import { contentBox, isBlank, NO_ROOM, planOf, rowsOf, sideOf } from '../lib/room'
import { topEnd, type Spot } from '../lib/sections'
import type { BlockBox, Room, Section, StudioDoc, TemplateDef } from '../types'

/** The widest strip the layout has left clear, as a box on the page. */
export function freeBox(area: Room | undefined): BlockBox | undefined {
  if (!area) return undefined
  const strips: BlockBox[] = [
    { x: 0, y: 0, w: 100, h: area.top },
    { x: 0, y: 100 - area.bottom, w: 100, h: area.bottom },
    { x: 0, y: area.top, w: area.left, h: 100 - area.top - area.bottom },
    { x: 100 - area.right, y: area.top, w: area.right, h: 100 - area.top - area.bottom },
  ]
  const best = strips.sort((a, b) => b.w * b.h - a.w * a.h)[0]
  return best.w >= 5 && best.h >= 5 ? best : undefined
}

const EDGES = [['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']] as const
const against = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const
const held = (room: Room, edge: keyof Room, n: number): Room => ({ ...room, [edge]: Math.max(0, Math.min(Math.round(n * 2) / 2, 70, 76 - room[against[edge]])) })

/** Keeps part of the page clear, so a photo or anything else can go beside the layout. */
export function RoomPanel({ area, onArea, onPhoto, onPanel }: { area: Room | undefined; onArea: (area: Room | undefined) => void; onPhoto: (box: BlockBox) => void; onPanel: (box: BlockBox) => void }) {
  const room = area ?? NO_ROOM
  const free = freeBox(area)
  return (
    <div className="panel-block">
      <h3>Room on the page</h3>
      <p className="hint">Drag the edges of the dashed box on the page, or set them here. The layout spreads itself over the space inside.</p>
      <div className="reset-group">
        <button type="button" onClick={() => onArea(held(NO_ROOM, 'top', 35))}>Clear the top</button>
        <button type="button" onClick={() => onArea(held(NO_ROOM, 'bottom', 35))}>Clear the foot</button>
      </div>
      {EDGES.map(([edge, label]) => <NumberControl key={edge} label={`${label} edge`} unit="%" min={0} max={70} value={Math.round(room[edge])} base={0} onChange={(n) => onArea(held(room, edge, n))} />)}
      {free ? (
        <div className="reset-group">
          <button type="button" className="is-primary" onClick={() => onPhoto(free)}>Put a photo there</button>
          <button type="button" onClick={() => onPanel(free)}>Put a colour there</button>
        </div>
      ) : null}
      {area ? <button type="button" className="ghost wide" onClick={() => onArea(undefined)}>Use the whole page again</button> : null}
    </div>
  )
}

const style = (box: BlockBox) => ({ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` })
type Drop = { spot: Spot; box: BlockBox; says: string }

/** What letting go of a component here would do. */
function dropAt(template: TemplateDef, doc: StudioDoc, id: string, x: number, y: number): Drop | undefined {
  const { layout } = doc
  const plan = planOf(template, layout)
  const over = layout.sections.find((section) => { const box = plan.boxes[section.id]; return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h })
  if (over?.id === id) return undefined
  // The outer edges of the page make a column, unless the pointer is close to the top or the foot.
  if (y > 10 && y < 90 && x < 9) return { spot: { side: 'left' }, box: { x: 0, y: 0, w: 30, h: 100 }, says: 'Down the left' }
  if (y > 10 && y < 90 && x > 91) return { spot: { side: 'right' }, box: { x: 70, y: 0, w: 30, h: 100 }, says: 'Down the right' }
  if (over) {
    const box = plan.boxes[over.id]
    const [u, v] = [(x - box.x) / box.w, (y - box.y) / box.h]
    const strip = ['top', 'foot'].includes(sideOf(template, layout, over))
    if (strip && v > 0.25 && v < 0.75 && (u < 0.4 || u > 0.6)) {
      const left = u < 0.4
      return { spot: { next: over.id, as: left ? 'beside-before' : 'beside' }, box: { ...box, x: left ? box.x : box.x + box.w / 2, w: box.w / 2 }, says: `Beside ${over.name.toLowerCase()}` }
    }
    const before = v < 0.5
    return { spot: { next: over.id, as: before ? 'before' : 'after' }, box: { x: strip ? 0 : box.x, y: before ? box.y - 1 : box.y + box.h - 1, w: strip ? 100 : box.w, h: 2 }, says: `${before ? 'Above' : 'Under'} ${over.name.toLowerCase()}` }
  }
  const { free } = plan
  if (y < free.y + free.h / 2) return { spot: topEnd(template, doc), box: { x: 0, y: Math.max(0, free.y - 1), w: 100, h: 2 }, says: 'At the top' }
  const foot = layout.sections.find((section) => section.id !== id && sideOf(template, layout, section) === 'foot')
  return { spot: foot ? { next: foot.id, as: 'before' } : { side: 'foot' }, box: { x: 0, y: Math.min(98, free.y + free.h - 1), w: 100, h: 2 }, says: 'At the foot' }
}

/** Handles over the page: a grip on each component, the lines between them and the edges of the layout's own space. */
export function RoomHandles({ template, doc, edges, chosen, onArea, onSections, onPlace, onChoose }: {
  template: TemplateDef
  doc: StudioDoc
  edges: boolean
  chosen: string
  onArea: (area: Room) => void
  onSections: (sections: Section[]) => void
  onPlace: (id: string, spot: Spot) => void
  onChoose: (id: string) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const [held_, setHeld] = useState<{ id: string; drop?: Drop } | null>(null)
  const [over, setOver] = useState('')
  const { layout } = doc
  const blank = isBlank(template)
  const area = layout.area ?? NO_ROOM
  const box = contentBox(template, layout)
  const { boxes, free } = planOf(template, layout)

  const drag = (event: React.PointerEvent, change: (x: number, y: number) => void, done?: () => void) => {
    event.preventDefault()
    event.stopPropagation()
    const target = event.currentTarget as HTMLElement
    target.setPointerCapture(event.pointerId)
    const frame = root.current!.getBoundingClientRect()
    const move = (e: PointerEvent) => change(((e.clientX - frame.left) / frame.width) * 100, ((e.clientY - frame.top) / frame.height) * 100)
    const end = () => {
      target.removeEventListener('pointermove', move)
      target.removeEventListener('pointerup', end)
      target.removeEventListener('pointercancel', end)
      done?.()
    }
    target.addEventListener('pointermove', move)
    target.addEventListener('pointerup', end)
    target.addEventListener('pointercancel', end)
  }
  const inFree = (x: number, y: number) => ({ top: ((y - free.y) / free.h) * 100, bottom: (1 - (y - free.y) / free.h) * 100, left: ((x - free.x) / free.w) * 100, right: (1 - (x - free.x) / free.w) * 100 })
  const edge = (name: keyof Room) => (event: React.PointerEvent) => drag(event, (x, y) => onArea(held(area, name, inFree(x, y)[name])))

  /** Sizes as they show now, which may be less than was asked for when the page is full. */
  const shown = layout.sections.map((section) => {
    const own = boxes[section.id]
    const column = ['left', 'right'].includes(sideOf(template, layout, section))
    return { ...section, h: own.h, w: column || section.beside || section.w != null ? own.w : undefined }
  })
  const size = (changes: Record<string, Partial<Section>>) => onSections(shown.map((section) => ({ ...section, ...changes[section.id] })))
  const room = Math.max(0, free.h - (blank ? 0 : 34))
  const lines: { key: string; at: BlockBox; upright?: boolean; label: string; move: (x: number, y: number) => void }[] = []
  for (const side of ['top', 'foot'] as const) {
    const rows = rowsOf(template, layout, side)
    rows.forEach((row, i) => {
      const own = boxes[row[0].id]
      const next = rows[side === 'top' ? i + 1 : i - 1]
      const both = next ? own.h + boxes[next[0].id].h : 0
      lines.push({
        key: `${row[0].id}-h`, label: `Drag to change the height of ${row[0].name}`,
        at: { x: 0, y: side === 'top' ? Math.min(99.6, own.y + own.h) : own.y, w: 100, h: 0 },
        // Between two components, one grows as the other shrinks.
        move: (_, y) => {
          const h = Math.max(6, Math.min(side === 'top' ? y - own.y : own.y + own.h - y, next ? both - 6 : own.h + room))
          size({ ...Object.fromEntries(row.map((section) => [section.id, { h }])), ...(next ? Object.fromEntries(next.map((section) => [section.id, { h: both - h }])) : {}) })
        },
      })
      row.slice(1).forEach((section, k) => {
        const [a, b] = [boxes[row[k].id], boxes[section.id]]
        lines.push({ key: `${section.id}-w`, label: `Drag to share the width between ${row[k].name} and ${section.name}`, upright: true, at: { x: b.x, y: b.y, w: 0, h: b.h }, move: (x) => { const w = Math.max(15, Math.min(a.w + b.w - 15, x - a.x)); size({ ...Object.fromEntries(row.map((item) => [item.id, { w: boxes[item.id].w }])), [row[k].id]: { w }, [section.id]: { w: a.w + b.w - w } }) } })
      })
    })
  }
  for (const side of ['left', 'right'] as const) {
    const column = rowsOf(template, layout, side).map(([section]) => section)
    if (column.length === 0) continue
    const [first, last] = [boxes[column[0].id], boxes[column[column.length - 1].id]]
    lines.push({ key: `${side}-w`, label: `Drag to change the width of the ${side} column`, upright: true, at: { x: side === 'left' ? first.w : first.x, y: first.y, w: 0, h: last.y + last.h - first.y }, move: (x) => { const w = Math.max(15, Math.min(side === 'left' ? x : 100 - x, first.w + free.w - (blank ? 0 : 34))); size(Object.fromEntries(column.map((section) => [section.id, { w }]))) } })
    column.slice(1).forEach((section, k) => {
      const [a, b] = [boxes[column[k].id], boxes[section.id]]
      lines.push({ key: `${section.id}-h`, label: `Drag to share the height between ${column[k].name} and ${section.name}`, at: { ...b, h: 0 }, move: (_, y) => { const h = Math.max(6, Math.min(a.h + b.h - 6, y - a.y)); size({ [column[k].id]: { h }, [section.id]: { h: a.h + b.h - h } }) } })
    })
  }
  const grip = (section: Section) => (event: React.PointerEvent) => {
    const start = [event.clientX, event.clientY]
    let moved = false
    let drop: Drop | undefined
    const watch = (e: PointerEvent) => { moved ||= Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5 }
    window.addEventListener('pointermove', watch, true)
    drag(event, (x, y) => { if (moved) { drop = dropAt(template, doc, section.id, x, y); setHeld({ id: section.id, drop }) } }, () => {
      window.removeEventListener('pointermove', watch, true)
      setHeld(null)
      if (!moved) onChoose(section.id)
      else if (drop) onPlace(section.id, drop.spot)
    })
  }
  const marked = held_?.id ?? (over || chosen)
  return (
    <div className="room-handles" ref={root}>
      {edges && !blank ? (
        <div className={`room-box${layout.area ? ' is-set' : ''}`} style={style(box)}>
          {EDGES.map(([name, label]) => <button key={name} type="button" className={`room-edge is-${name}`} aria-label={`Drag the ${label.toLowerCase()} edge of the layout`} title="Drag to make room" onPointerDown={edge(name)} />)}
        </div>
      ) : null}
      {boxes[marked] ? <i className={`part-frame${held_ ? ' is-held' : ''}`} style={style(boxes[marked])} /> : null}
      {held_ ? null : lines.map((line) => <button key={line.key} type="button" className={`part-line${line.upright ? ' is-upright' : ''}`} style={line.upright ? { left: `${line.at.x}%`, top: `${line.at.y}%`, height: `${line.at.h}%` } : { left: `${line.at.x}%`, top: `${line.at.y}%`, width: `${line.at.w}%` }} aria-label={line.label} title={line.label} onPointerDown={(event) => drag(event, line.move)} />)}
      {layout.sections.map((section) => {
        const own = boxes[section.id]
        return (
          <button key={section.id} type="button" className={`part-grip${marked === section.id ? ' is-on' : ''}${own.x > 1 ? (own.x + own.w > 99 ? ' is-right' : ' is-inside') : ''}`} style={{ left: `${own.x > 1 && own.x + own.w > 99 ? 100 : own.x}%`, top: `${own.y}%` }}
            title="Drag to move the whole component" aria-label={`Move ${section.name}`} onPointerDown={grip(section)} onPointerEnter={() => setOver(section.id)} onPointerLeave={() => setOver('')}
            onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onChoose(section.id) } }}>
            <Icon name="grip" size={12} /><span>{section.name}</span>
          </button>
        )
      })}
      {held_?.drop ? <div className="part-drop" style={style(held_.drop.box)}><span>{held_.drop.says}</span></div> : null}
    </div>
  )
}
