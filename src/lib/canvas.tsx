import {
  createContext,
  useContext,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { resolveCopyKey } from './copySlots'
import { scaleFactor } from './layout'
import { slotForKey } from './slots'
import type { BrandProfile, LayoutState, PartColour, StudioDoc } from '../types'
import { DEFAULT_BRAND } from './brandProfile'

export type CanvasEdit = {
  interactive: boolean
  copy: Record<string, string>
  layout: LayoutState
  onCopy?: (key: string, value: string) => void
  onSelectCopy?: (key: string) => void
  onSelectPart?: (partId: string, x: number, y: number) => void
  onSelectElement?: (layerId: string) => void
  onMoveElement?: (layerId: string, x: number, y: number) => void
  onPartColour?: (partId: string, colour: PartColour) => void
  brand: BrandProfile
  onSelectPhoto?: (slot: number) => void
}

const CanvasContext = createContext<CanvasEdit | null>(null)

export function CanvasProvider({
  value,
  children,
}: {
  value: CanvasEdit
  children: ReactNode
}) {
  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>
}

export function useCanvas(): CanvasEdit | null {
  return useContext(CanvasContext)
}

export function useTypeScale(): number {
  const canvas = useCanvas()
  return scaleFactor(canvas?.layout.typeScale ?? 'standard')
}

export function useTextAlign(): CSSProperties['textAlign'] {
  const canvas = useCanvas()
  const align = canvas?.layout.textAlign ?? canvas?.layout.align ?? 'left'
  return align === 'centre' ? 'center' : align
}

export function EditableText({
  value,
  copyKey,
  multiline,
}: {
  value: string
  copyKey?: string
  multiline?: boolean
}) {
  const canvas = useCanvas()
  const key = copyKey ?? (canvas ? resolveCopyKey(canvas.copy, value) : null)
  if (!canvas?.interactive || !key || !canvas.onCopy) return <>{value}</>

  return (
    <span
      className="editable-text"
      data-copy-key={key}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation()
        canvas.onSelectCopy?.(key)
      }}
      onBlur={(event) => {
        const next = event.currentTarget.innerText.replace(/\u00a0/g, ' ')
        canvas.onCopy?.(key, multiline ? next : next.replace(/\n+/g, ' '))
      }}
      onKeyDown={(event) => {
        if (!multiline && event.key === 'Enter') {
          event.preventDefault()
          event.currentTarget.blur()
        }
      }}
    >
      {value}
    </span>
  )
}

export function canvasValue(
  doc: StudioDoc,
  interactive: boolean | undefined,
  handlers: Omit<CanvasEdit, 'interactive' | 'copy' | 'layout' | 'brand'> & { brand?: BrandProfile },
): CanvasEdit {
  return {
    interactive: Boolean(interactive),
    copy: doc.copy,
    layout: doc.layout,
    ...handlers,
    brand: handlers.brand ?? DEFAULT_BRAND,
  }
}

export function slotAttr(copyKey?: string, fallback?: string): { 'data-slot'?: string } {
  const slot = slotForKey(copyKey) ?? fallback
  return slot ? { 'data-slot': slot } : {}
}
