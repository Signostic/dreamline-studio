import { useRef, useState, type PointerEvent } from 'react'
import { ArchGraphic } from './ArchElements'
import { elementBase } from '../lib/apertures'
import { useCanvas } from '../lib/canvas'
import { POSITION_MAX, POSITION_MIN } from '../lib/elements'
import { acrossLines, downLines, nearest, placesOn, type Place } from '../lib/snap'
import type { PhotoState, SizeSpec, StudioDoc, Surface } from '../types'

export function ElementLayers({
  doc,
  size,
  surface,
  photo,
}: {
  doc: StudioDoc
  size: SizeSpec
  surface: Surface
  photo?: PhotoState
}) {
  const canvas = useCanvas()
  const layout = doc.layout
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean; places: Place[]; half: [number, number] } | null>(null)
  const [lines, setLines] = useState<{ x?: number; y?: number }>({})

  const onPointerDown = (event: PointerEvent<HTMLDivElement>, id: string) => {
    if (!canvas?.interactive) return
    const board = event.currentTarget.closest('.artboard') as HTMLElement | null
    if (!board) return
    const rect = board.getBoundingClientRect()
    const layer = layout.elements.find((item) => item.id === id)
    if (!layer) return
    const px = ((event.clientX - rect.left) / rect.width) * 100
    const py = ((event.clientY - rect.top) / rect.height) * 100
    const own = event.currentTarget.getBoundingClientRect()
    drag.current = { id, dx: px - layer.x, dy: py - layer.y, moved: false, places: placesOn(board, [id]), half: [(own.width / rect.width) * 50, (own.height / rect.height) * 50] }
    canvas.onSelectElement?.(id)
    if (layer.locked) {
      drag.current = null
      return
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !canvas?.interactive) return
    const board = event.currentTarget.closest('.artboard') as HTMLElement | null
    if (!board) return
    const rect = board.getBoundingClientRect()
    const px = ((event.clientX - rect.left) / rect.width) * 100
    const py = ((event.clientY - rect.top) / rect.height) * 100
    const { places, half } = drag.current
    // The middle or either edge can meet the page, a photo or a set of words, which come before the page margins.
    const meet = (at: number, by: number, lines: number[], reach: number, margins: number[] = []) => (event.altKey ? null : (nearest([at, at - by, at + by], lines, reach) ?? nearest([at, at - by, at + by], margins, reach)))
    const atX = px - drag.current.dx
    const atY = py - drag.current.dy
    const hitX = meet(atX, half[0], [0, 50, 100, ...acrossLines(places)], (8 / rect.width) * 100, [7, 93])
    const hitY = meet(atY, half[1], [0, 50, 100, ...downLines(places)], (8 / rect.height) * 100)
    setLines({ x: hitX?.line, y: hitY?.line })
    const x = Math.max(POSITION_MIN, Math.min(POSITION_MAX, atX + (hitX?.by ?? 0)))
    const y = Math.max(POSITION_MIN, Math.min(POSITION_MAX, atY + (hitY?.by ?? 0)))
    if (Math.abs(x - (layout.elements.find((item) => item.id === drag.current?.id)?.x ?? x)) > 0.4) {
      drag.current.moved = true
    }
    canvas.onMoveElement?.(drag.current.id, x, y)
  }

  const onPointerUp = () => {
    drag.current = null
    setLines({})
  }

  return (
    <>
      {layout.elements.map((layer) => {
        if (layer.hidden) return null
        const { w: width, h: height } = elementBase(size.width)
        return (
          <div
            key={layer.id}
            className="element-layer"
            data-element-id={layer.id}
            onPointerDown={(event) => onPointerDown(event, layer.id)}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            style={{
              position: 'absolute',
              left: `${layer.x}%`,
              top: `${layer.y}%`,
              width,
              height,
              transform: `translate(-50%, -50%) rotate(${layer.angle}deg) scale(${layer.scale / 100})`,
              zIndex: 6,
              cursor: canvas?.interactive && !layer.locked ? 'grab' : 'default',
            }}
          >
            <ArchGraphic
              element={layer.kind}
              surface={surface}
              lots={layout.lots}
              photo={photo}
              photos={doc.photos}
              stages={layout.stages}
              stageStates={layout.stageStates}
              quote={doc.copy.pull || doc.copy.finding || doc.copy.title}
              floors={layer.settings?.floors ?? layout.buildingFloors}
              bays={layer.settings?.bays ?? layout.buildingBays}
              mode={layer.settings?.buildingMode ?? layout.buildingMode}
              partPrefix={layer.id}
              metric={doc.copy.figure || '112'}
              metricUnit={doc.copy.figureUnit || 'apartments'}
              layer={layer}
              base={elementBase(size.width)}
              style={{ width: '100%', height: '100%' }}
            />
          </div>
        )
      })}
      {canvas?.interactive && lines.x != null ? <i className="block-line is-x is-over" style={{ left: `${lines.x}%` }} /> : null}
      {canvas?.interactive && lines.y != null ? <i className="block-line is-y is-over" style={{ top: `${lines.y}%` }} /> : null}
    </>
  )
}
