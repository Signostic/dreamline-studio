import {
  createContext,
  useContext,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { resolveCopyKey } from './copySlots'
import { scaleFactor } from './layout'
import { slotForKey } from './slots'
import type { BrandProfile, LayoutState, PartColour, StudioDoc, Surface } from '../types'
import { DEFAULT_BRAND } from './brandProfile'

export type CanvasEdit = {
  interactive: boolean
  copy: Record<string, string>
  layout: LayoutState
  surface: Surface
  page: { width: number; height: number }
  onCopy?: (key: string, value: string) => void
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
  if (!canvas || !value) return <>{value}</>
  const live = canvas.interactive
  const editable = live && Boolean(key && canvas.onCopy)

  // Dragging, selecting and double-click editing are handled for the whole page in useCopyPlacement.
  return (
    <span
      className={`copy-item${live ? ' is-live' : ''}`}
      data-copy-item={key ?? ''}
      contentEditable={editable || undefined}
      suppressContentEditableWarning
      spellCheck={false}
      onPointerDown={live ? (event) => event.stopPropagation() : undefined}
      onClick={live ? (event) => event.stopPropagation() : undefined}
      onBlur={
        editable
          ? (event) => {
              const next = event.currentTarget.innerText.replace(/\u00a0/g, ' ')
              if (next !== value) canvas.onCopy?.(key!, multiline ? next : next.replace(/\n+/g, ' '))
            }
          : undefined
      }
      onKeyDown={
        editable
          ? (event) => {
              if ((!multiline && event.key === 'Enter') || event.key === 'Escape') {
                event.preventDefault()
                event.currentTarget.blur()
              }
            }
          : undefined
      }
    >
      {value}
    </span>
  )
}

/** Copy the template assembles from several pieces. It can be moved and resized, but is edited in the Copy tab. */
export function CopyBlock({ children }: { children: ReactNode }) {
  const canvas = useCanvas()
  if (!canvas) return <>{children}</>
  const live = canvas.interactive
  return (
    <span
      className={`copy-item${live ? ' is-live' : ''}`}
      data-copy-item=""
      onPointerDown={live ? (event) => event.stopPropagation() : undefined}
      onClick={live ? (event) => event.stopPropagation() : undefined}
    >
      {children}
    </span>
  )
}

export function canvasValue(
  doc: StudioDoc,
  page: { width: number; height: number },
  interactive: boolean | undefined,
  handlers: Omit<CanvasEdit, 'interactive' | 'copy' | 'layout' | 'surface' | 'page' | 'brand'> & { brand?: BrandProfile },
): CanvasEdit {
  return {
    interactive: Boolean(interactive),
    copy: doc.copy,
    layout: doc.layout,
    surface: doc.surface,
    page: { width: page.width, height: page.height },
    ...handlers,
    brand: handlers.brand ?? DEFAULT_BRAND,
  }
}

export function slotAttr(copyKey?: string, fallback?: string): { 'data-slot'?: string } {
  const slot = slotForKey(copyKey) ?? fallback
  return slot ? { 'data-slot': slot } : {}
}
