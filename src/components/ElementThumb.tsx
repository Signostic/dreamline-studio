import { ArchGraphic } from './ArchElements'
import { makeLayer } from '../lib/elements'
import type { ArchElementKind, LayoutState, PhotoState } from '../types'

/** A small live drawing of an element, so the picker shows what it adds. */
export function ElementThumb({ kind, layout, photo }: { kind: ArchElementKind; layout: LayoutState; photo: PhotoState }) {
  const layer = makeLayer(kind, { id: `thumb-${kind}` })
  return (
    <span className="element-thumb" aria-hidden="true">
      <span>
        <ArchGraphic
          element={kind}
          layer={layer}
          partPrefix={layer.id}
          surface="paper"
          lots={layout.lots}
          photo={photo}
          photos={[photo]}
          stages={4}
          stageStates={['done', 'done', 'under-way', 'to-come']}
          floors={4}
          bays={3}
          style={{ width: 360, height: 331 }}
        />
      </span>
    </span>
  )
}
