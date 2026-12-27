import { useRef } from 'react'
import { NumberControl } from '../components/NumberControl'
import { contentBox, isBlank, NO_ROOM, sectionBoxes, stackHeight } from '../lib/room'
import type { BlockBox, Room, StudioDoc, TemplateDef } from '../types'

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

/** Handles over the page: the edges of the layout's own space, and the lines between components. */
export function RoomHandles({ template, doc, edges, onArea, onHeights }: {
  template: TemplateDef
  doc: StudioDoc
  edges: boolean
  onArea: (area: Room, done: boolean) => void
  onHeights: (heights: number[], done: boolean) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const { layout } = doc
  const blank = isBlank(template)
  const area = layout.area ?? NO_ROOM
  const box = contentBox(template, layout)
  const boxes = sectionBoxes(template, layout)
  const atFoot = !blank && layout.sectionsAt !== 'top'
  const stack = stackHeight(template, layout)

  const drag = (event: React.PointerEvent, change: (x: number, y: number, done: boolean) => void) => {
    event.preventDefault()
    event.stopPropagation()
    const target = event.currentTarget as HTMLElement
    target.setPointerCapture(event.pointerId)
    const frame = root.current!.getBoundingClientRect()
    const at = (e: PointerEvent, done: boolean) => change(((e.clientX - frame.left) / frame.width) * 100, ((e.clientY - frame.top) / frame.height) * 100, done)
    const move = (e: PointerEvent) => at(e, false)
    const end = (e: PointerEvent) => {
      target.removeEventListener('pointermove', move)
      target.removeEventListener('pointerup', end)
      target.removeEventListener('pointercancel', end)
      at(e, true)
    }
    target.addEventListener('pointermove', move)
    target.addEventListener('pointerup', end)
    target.addEventListener('pointercancel', end)
  }
  const edge = (name: keyof Room) => (event: React.PointerEvent) => drag(event, (x, y, done) => onArea(held(area, name, { top: y, bottom: 100 - y, left: x, right: 100 - x }[name]), done))
  /** The heights as they show, which may be less than was asked for when the page is full. */
  const heights = boxes.map((item) => item.h)
  const line = (i: number) => (event: React.PointerEvent) => {
    const start = [...heights]
    drag(event, (_, y, done) => {
      const next = [...start]
      if (i < 0) next[0] = Math.max(6, Math.min(start[0] + boxes[0].y - y, 66 - (stack - start[0])))
      else {
        const top = boxes[i].y
        const limit = i === start.length - 1 ? (blank ? 100 : 66) - (stack - start[i]) : start[i] + start[i + 1] - 6
        next[i] = Math.max(6, Math.min(y - top, limit))
        // Between two components, one grows as the other shrinks.
        if (i < start.length - 1) next[i + 1] = start[i] + start[i + 1] - next[i]
      }
      onHeights(next, done)
    })
  }
  return (
    <div className="room-handles" ref={root}>
      {edges && !blank ? (
        <div className={`room-box${layout.area ? ' is-set' : ''}`} style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` }}>
          {EDGES.map(([name, label]) => <button key={name} type="button" className={`room-edge is-${name}`} aria-label={`Drag the ${label.toLowerCase()} edge of the layout`} title="Drag to make room" onPointerDown={edge(name)} />)}
        </div>
      ) : null}
      {boxes.length > 0 && atFoot ? <button type="button" className="part-line" style={{ top: `${boxes[0].y}%` }} aria-label="Drag to change the height of the components" onPointerDown={line(-1)} /> : null}
      {boxes.map((item, i) => (i === boxes.length - 1 && atFoot ? null : <button key={layout.sections[i].id} type="button" className="part-line" style={{ top: `${Math.min(99.6, item.y + item.h)}%` }} aria-label={`Drag to change the height of ${layout.sections[i].name}`} onPointerDown={line(i)} />))}
    </div>
  )
}
