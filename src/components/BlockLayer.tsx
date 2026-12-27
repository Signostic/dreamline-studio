import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { colourHex, isHeadingFont, stylePx, typeStyle } from '../data/brandKit'
import { blockInk, blockText, KIND_LABELS, panelHex } from '../lib/blocks'
import { COLOUR, ground } from '../lib/brand'
import { qrColours } from '../lib/qrLook'
import { QrArt } from './QrArt'
import { toneOn } from '../lib/tone'
import { slotForKey } from '../lib/slots'
import { acrossLines, cornerAt, downLines, nearest, placesOn, type Place } from '../lib/snap'
import type { Block, BlockBox, PhotoState, SizeSpec, StudioDoc, Surface } from '../types'
import { BrandIcon } from './BrandIcon'
import { Logo } from './Marks'
import { Motif, photoClip } from './Motif'
import { isLive } from '../lib/live'
import { PhotoFrame } from './PhotoFrame'
import { TreatedPhoto } from './TreatedPhoto'
import { both, leadItem, leadsIn } from '../lib/leads'
import { Widget, widgetById } from './Widgets'

export type BlockHandlers = {
  picked: string[]
  onPick: (ids: string[]) => void
  onMove: (boxes: Record<string, BlockBox>) => void
  onCopy?: (key: string, value: string) => void
  onPan?: (slot: number, x: number, y: number) => void
}

const EMPTY_PHOTO: PhotoState = { src: '', name: 'No photo', focalX: 50, focalY: 50, zoom: 100, custom: false, skyGardens: false }

/** Shape colours for the ground they sit on: one leads, one rests, one part is lit. */
export function motifColours(on: string): { main: string; rest: string; accent: string } {
  if (on === COLOUR.cobalt || on === colourHex('cobalt-8')) return { main: colourHex('cobalt-6'), rest: colourHex('cobalt-dark-8'), accent: COLOUR.white }
  if (on === colourHex('cobalt-9')) return { main: colourHex('cobalt-7'), rest: colourHex('cobalt-6'), accent: COLOUR.white }
  if (on === COLOUR.basalt || on === colourHex('stone-dark-2') || on === colourHex('stone-dark-3') || on === colourHex('cobalt-dark-2') || on === colourHex('cobalt-10')) {
    return { main: COLOUR.cobalt, rest: colourHex('cobalt-dark-4'), accent: COLOUR.lamp }
  }
  if (on === COLOUR.lamp || on === colourHex('lamp-8')) return { main: colourHex('lamp-10'), rest: colourHex('lamp-6'), accent: COLOUR.basalt }
  if (on === COLOUR.coral || on === colourHex('alert-8') || on === colourHex('alert-9')) return { main: colourHex('alert-6'), rest: colourHex('alert-8'), accent: COLOUR.white }
  return { main: colourHex('cobalt-3'), rest: colourHex('stone-4'), accent: COLOUR.cobalt }
}

function surfaceOf(on: string): Surface {
  if (on === COLOUR.cobalt || on === colourHex('cobalt-8') || on === colourHex('cobalt-9')) return 'cobalt'
  if (on === COLOUR.basalt || on === colourHex('stone-dark-2') || on === colourHex('stone-dark-3') || on === colourHex('cobalt-dark-2')) return 'basalt'
  if (on === COLOUR.coral || on === colourHex('alert-8') || on === colourHex('alert-9')) return 'coral'
  return 'paper'
}

/** The colours a drawing starts with here, with its lit part in the page accent. */
function tonesOf(block: Block, on: string) {
  const tones = motifColours(on)
  return { ...tones, accent: colourHex(toneOn(block.tone, on), tones.accent) }
}

export function BlockArt({ block, doc, size, w, h, editing, cropping, onPan }: {
  block: Block
  doc: StudioDoc
  size: SizeSpec
  w: number
  h: number
  editing?: boolean
  cropping?: boolean
  onPan?: (slot: number, x: number, y: number) => void
}) {
  const surface = doc.surface
  const on = block.on || ground(surface)
  const ink = blockInk(block, surface)
  if (block.kind === 'text') {
    const style = typeStyle(block.style) ?? typeStyle('read-18')!
    const heading = isHeadingFont(style.family)
    const text = blockText(block, doc.copy)
    const align = block.align === 'centre' ? 'center' : block.align ?? 'left'
    const css: CSSProperties = {
      display: 'block',
      width: '100%',
      fontFamily: heading ? "'Red Hat Display', Arial, sans-serif" : "'Hanken Grotesk', Arial, sans-serif",
      fontWeight: block.weight ?? style.weight,
      fontSize: stylePx(style, size),
      lineHeight: style.line,
      textAlign: align,
      color: ink,
      whiteSpace: 'pre-wrap',
      overflowWrap: 'break-word',
      fontVariantNumeric: style.family === 'figure' ? 'tabular-nums' : undefined,
      padding: block.fill ? size.width * 0.02 : undefined,
    }
    return (
      <div style={{ width: w, minHeight: h, display: 'flex', background: panelHex(block.fill, surface) || undefined, alignItems: block.valign === 'bottom' ? 'flex-end' : block.valign === 'centre' ? 'center' : 'flex-start' }}>
        <span className={heading ? 't-title' : 't-body'} style={{ display: 'block', width: '100%' }}>
          <span data-copy-item={block.key} data-copy-id={block.key} contentEditable={editing || undefined} suppressContentEditableWarning spellCheck={false} style={css}>
            {text || (editing ? '' : ' ')}
          </span>
        </span>
      </div>
    )
  }
  if (block.kind === 'photo') {
    const photo = doc.photos[block.slot ?? 0] ?? EMPTY_PHOTO
    const clipPath = photoClip(block.shape, w, h)
    const flip: CSSProperties = block.mirror ? { transform: 'scaleX(-1)' } : {}
    const frame: CSSProperties = { width: w, height: h, background: photo.src ? undefined : colourHex('stone-4'), ...flip }
    if (block.treatment && block.treatment !== 'original') return <TreatedPhoto photo={photo} treatment={block.treatment} surface={surface} clipPath={clipPath} style={frame} />
    return <PhotoFrame photo={photo} slot={block.slot ?? 0} clipPath={clipPath} interactive={cropping} onPan={cropping && onPan ? (x, y) => onPan(block.slot ?? 0, x, y) : undefined} style={frame} />
  }
  if (block.kind === 'panel') return <div style={{ width: w, height: h, background: panelHex(block.fill, surface) || colourHex('stone-3') }} />
  if (block.kind === 'line') return <div style={{ width: w, height: Math.max(1, h), background: colourHex(block.colour) || (ink === COLOUR.white ? 'rgba(255,255,255,0.5)' : COLOUR.steel) }} />
  if (block.kind === 'logo') return <div style={{ width: w, height: h, display: 'flex', alignItems: 'center' }}><Logo surface={surfaceOf(on)} height={h} /></div>
  if (block.kind === 'icon') {
    return <BrandIcon id={block.icon} w={w} h={h} colour={ink} />
  }
  if (block.kind === 'motif') {
    const tones = tonesOf(block, on)
    return (
      <Motif id={block.motif ?? 'window'} w={w} h={h} main={colourHex(block.colour, tones.main)} rest={colourHex(block.second, tones.rest)} accent={colourHex(block.third, tones.accent)} lead={block.lead} count={block.count} mirror={block.mirror} on={on} seed={block.seed} extra={block.extra} fade={block.fade} />
    )
  }
  if (block.kind === 'qr') {
    return <QrArt text={blockText(block, doc.copy).trim() || 'https://'} w={w} h={h} colours={qrColours(block, on)} />
  }
  return (
    <Widget
      id={block.data ?? 'bars'}
      text={blockText(block, doc.copy)}
      w={w}
      h={h}
      surface={surface}
      on={on}
      lead={block.lead ?? 0}
      label={stylePx(typeStyle(size.medium === 'print' ? 'label-17' : 'label-16')!, size) * (size.medium === 'print' ? 1 : 0.95)}
      floor={size.medium === 'print' ? 14 : stylePx(typeStyle('label-16')!, size) * 0.72}
      accent={colourHex(block.colour, colourHex(toneOn(block.tone, on)) || (isLive(block.data) && on === COLOUR.cobalt ? COLOUR.lamp : ''))}
      main={colourHex(block.second)}
    />
  )
}

const HANDLES: [number, number, string][] = [
  [0, 0, 'nwse'], [0.5, 0, 'ns'], [1, 0, 'nesw'], [1, 0.5, 'ew'], [1, 1, 'nwse'], [0.5, 1, 'ns'], [0, 1, 'nesw'], [0, 0.5, 'ew'],
]
const START = 4
const SNAP = 8

type Drag = { x: number; y: number; ids: string[]; id: string; from: Record<string, BlockBox>; handle?: [number, number]; moving: boolean; shift: boolean; places: Place[] }

export function BlockLayer({ blocks, doc, size, interactive, handlers }: {
  blocks: Block[]
  doc: StudioDoc
  size: SizeSpec
  interactive?: boolean
  handlers?: BlockHandlers
}) {
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const [live, setLive] = useState<Record<string, BlockBox> | null>(null)
  const [lines, setLines] = useState<{ x?: number; y?: number; at?: Place }>({})
  const [active, setActive] = useState<{ id: string; mode: 'edit' | 'crop' } | null>(null)
  const on = Boolean(interactive && handlers)
  const picked = on ? handlers!.picked : []
  const pickedKey = picked.join()

  useEffect(() => {
    if (active && !pickedKey.split(',').includes(active.id)) setActive(null)
  }, [active, pickedKey])
  useEffect(() => {
    if (active?.mode !== 'edit') return
    const el = root.current?.querySelector<HTMLElement>(`[data-block="${active.id}"] [data-copy-item]`)
    if (!el) return
    el.focus()
    const range = document.createRange()
    range.selectNodeContents(el)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  }, [active])

  const zoom = () => {
    const board = root.current?.closest<HTMLElement>('.artboard')
    return board ? board.getBoundingClientRect().width / board.offsetWidth || 1 : 1
  }
  const boxOf = (block: Block): BlockBox => live?.[block.id] ?? { x: block.x, y: block.y, w: block.w, h: block.h }

  function begin(event: ReactPointerEvent, block: Block, handle?: [number, number]) {
    if (!on || event.button !== 0) return
    if (active?.id === block.id && !handle) return
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    if (active) setActive(null)
    const ids = handle ? [block.id] : picked.includes(block.id) ? picked : event.shiftKey ? [...picked, block.id] : [block.id]
    const from = Object.fromEntries(blocks.filter((item) => ids.includes(item.id) && !item.locked).map((item) => [item.id, { x: item.x, y: item.y, w: item.w, h: item.h }]))
    drag.current = { x: event.clientX, y: event.clientY, ids, id: block.id, from, handle, moving: false, shift: event.shiftKey, places: [] }
    if (handle) event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function move(event: ReactPointerEvent) {
    const now = drag.current
    if (!now) return
    let dx = event.clientX - now.x
    let dy = event.clientY - now.y
    if (!now.moving) {
      if (Math.hypot(dx, dy) < START || Object.keys(now.from).length === 0) return
      now.moving = true
      now.places = placesOn(root.current?.closest<HTMLElement>('.artboard'), Object.keys(now.from))
      if (now.ids !== picked) handlers!.onPick(now.ids)
    }
    const z = zoom()
    dx = (dx / z / size.width) * 100
    dy = (dy / z / size.height) * 100
    if (event.shiftKey && !now.handle) {
      if (Math.abs(dx) >= Math.abs(dy)) dy = 0
      else dx = 0
    }
    const reachX = (SNAP / z / size.width) * 100
    const reachY = (SNAP / z / size.height) * 100
    const others = blocks.filter((item) => !(item.id in now.from) && !item.hidden)
    const marginY = (7 * size.width) / size.height
    const xs = [0, 50, 100, ...others.flatMap((b) => [b.x, b.x + b.w / 2, b.x + b.w]), ...acrossLines(now.places)]
    const ys = [0, 50, 100, ...others.flatMap((b) => [b.y, b.y + b.h / 2, b.y + b.h]), ...downLines(now.places)]
    const snap = (edges: number[], at: number[], reach: number) => (event.altKey ? null : (nearest(edges, at, reach) ?? nearest(edges, at === xs ? [7, 93] : [marginY, 100 - marginY], reach)))
    const boxes = Object.values(now.from)
    const l = Math.min(...boxes.map((b) => b.x))
    const r = Math.max(...boxes.map((b) => b.x + b.w))
    const t = Math.min(...boxes.map((b) => b.y))
    const b = Math.max(...boxes.map((box) => box.y + box.h))
    if (now.handle) {
      const [hx, hy] = now.handle
      const from = now.from[now.id]
      const block = blocks.find((item) => item.id === now.id)!
      const keep = block.kind === 'icon' || block.kind === 'qr' || block.kind === 'logo' || (event.shiftKey && hx !== 0.5 && hy !== 0.5)
      const box = { ...from }
      let lineX: number | undefined
      let lineY: number | undefined
      if (hx !== 0.5) {
        const hit = keep ? null : snap([from.x + from.w * hx + dx], xs, reachX)
        if (hit) [dx, lineX] = [dx + hit.by, hit.line]
        box.w = Math.max(1, from.w + (hx ? dx : -dx))
        if (!hx) box.x = from.x + from.w - box.w
      }
      if (hy !== 0.5) {
        const hit = keep ? null : snap([from.y + from.h * hy + dy], ys, reachY)
        if (hit) [dy, lineY] = [dy + hit.by, hit.line]
        box.h = Math.max(0.2, from.h + (hy ? dy : -dy))
        if (!hy) box.y = from.y + from.h - box.h
      }
      if (keep) {
        const ratio = hx === 0.5 ? box.h / from.h : hy === 0.5 ? box.w / from.w : Math.max(box.w / from.w, box.h / from.h)
        box.w = from.w * ratio
        box.h = from.h * ratio
        if (!hx) box.x = from.x + from.w - box.w
        if (!hy) box.y = from.y + from.h - box.h
      }
      setLines({ x: lineX, y: lineY, at: cornerAt(now.places, lineX, lineY) })
      setLive({ [now.id]: box })
      return
    }
    const hitX = snap([l + dx, (l + r) / 2 + dx, r + dx], xs, reachX)
    const hitY = snap([t + dy, (t + b) / 2 + dy, b + dy], ys, reachY)
    if (hitX) dx += hitX.by
    if (hitY) dy += hitY.by
    setLines({ x: hitX?.line, y: hitY?.line, at: cornerAt(now.places, hitX?.line, hitY?.line) })
    setLive(Object.fromEntries(Object.entries(now.from).map(([id, box]) => [id, { ...box, x: box.x + dx, y: box.y + dy }])))
  }

  function end() {
    const now = drag.current
    drag.current = null
    setLines({})
    if (!now) return
    if (now.moving) {
      if (live) handlers!.onMove(live)
      setLive(null)
    } else if (!now.handle) {
      if (now.shift) handlers!.onPick(picked.includes(now.id) ? picked.filter((id) => id !== now.id) : [...picked, now.id])
      else handlers!.onPick([now.id])
    }
  }

  const leads = useMemo(() => leadsIn(blocks), [blocks])
  const only = picked.length === 1 ? blocks.find((block) => block.id === picked[0]) : undefined
  return (
    <div className="block-layer" ref={root}>
      {blocks.map((block) => {
        if (block.hidden) return null
        const box = boxOf(block)
        const w = (box.w / 100) * size.width
        const h = (box.h / 100) * size.height
        const editing = active?.id === block.id && active.mode === 'edit'
        const cropping = active?.id === block.id && active.mode === 'crop'
        const slot = block.kind === 'logo' ? 'logo' : slotForKey(block.key)
        return (
          <div
            key={block.id}
            className={`block-item${on ? ' is-live' : ''}${picked.includes(block.id) ? ' is-picked' : ''}`}
            data-block={block.id}
            {...(block.run && leads.has(block.run.g) ? leadItem(block.run.i, leads.get(block.run.g)!.lead, `run:${block.run.g}`) : {})}
            data-tone={block.run && leads.get(block.run.g)?.ids.includes(block.id) ? both(blockInk({ ...block, colour: 'auto-lead' }, doc.surface), blockInk({ ...block, colour: undefined }, doc.surface)) : undefined}
            data-kind={block.kind}
            data-make={block.motif ?? block.data}
            data-lit={block.kind === 'motif' ? colourHex(block.third, tonesOf(block, block.on || ground(doc.surface)).accent) : undefined}
            data-rows={block.kind === 'data' && widgetById(block.data).group !== 'Charts' ? blockText(block, doc.copy) : undefined}
            data-slot={slot ?? undefined}
            role={on ? 'group' : undefined}
            aria-label={on ? KIND_LABELS[block.kind] : undefined}
            style={{ position: 'absolute', left: (box.x / 100) * size.width, top: (box.y / 100) * size.height, width: w, height: h }}
            onPointerDown={on ? (event) => begin(event, block) : undefined}
            onPointerMove={on ? move : undefined}
            onPointerUp={on ? end : undefined}
            onPointerCancel={on ? () => { drag.current = null; setLive(null); setLines({}) } : undefined}
            onDoubleClick={on && !block.locked ? () => {
              if (block.kind === 'text') setActive({ id: block.id, mode: 'edit' })
              if (block.kind === 'photo' && (!block.treatment || block.treatment === 'original')) setActive({ id: block.id, mode: 'crop' })
            } : undefined}
            onBlur={editing ? (event) => {
              const text = (event.target as HTMLElement).innerText.replace(/\u00a0/g, ' ').replace(/\n$/, '')
              if (block.key && text !== doc.copy[block.key]) handlers!.onCopy?.(block.key, text)
              setActive(null)
            } : undefined}
            onKeyDown={editing ? (event) => {
              event.stopPropagation()
              if (event.key === 'Escape') (event.target as HTMLElement).blur()
            } : undefined}
          >
            <BlockArt block={block} doc={doc} size={size} w={w} h={h} editing={editing} cropping={cropping} onPan={handlers?.onPan} />
            {cropping ? <span className="crop-note">Drag to move the crop</span> : null}
          </div>
        )
      })}
      {on ? (
        <div className="block-chrome">
          {picked.map((id) => {
            const block = blocks.find((item) => item.id === id)
            if (!block || block.hidden) return null
            const box = boxOf(block)
            return (
              <div key={id} className={`block-frame${block.locked ? ' is-locked' : ''}`} style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` }}>
                {only && !block.locked && active?.id !== id ? HANDLES.map(([hx, hy, cursor]) => (
                  <i
                    key={`${hx}${hy}`}
                    className="block-handle"
                    data-handle={`${hx},${hy}`}
                    style={{ left: `${hx * 100}%`, top: `${hy * 100}%`, cursor: `${cursor}-resize` }}
                    onPointerDown={(event) => begin(event, block, [hx, hy])}
                    onPointerMove={move}
                    onPointerUp={end}
                  />
                )) : null}
              </div>
            )
          })}
          {lines.at ? <i className="block-meets" style={{ left: `${lines.at.l}%`, top: `${lines.at.t}%`, width: `${lines.at.r - lines.at.l}%`, height: `${lines.at.b - lines.at.t}%` }} /> : null}
          {lines.x != null ? <i className="block-line is-x" style={{ left: `${lines.x}%` }} /> : null}
          {lines.y != null ? <i className="block-line is-y" style={{ top: `${lines.y}%` }} /> : null}
        </div>
      ) : null}
    </div>
  )
}
