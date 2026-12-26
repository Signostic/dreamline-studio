import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { normaliseCopyStyle, normaliseCopyStyles, PLAIN_COPY } from './copyStyles'
import { colourHex, isHeadingFont, stylePx, typeStyle } from '../data/brandKit'
import type { CopyStyle, SizeSpec } from '../types'

type Page = { width: number; height: number; medium?: SizeSpec['medium'] }
type Styles = Record<string, CopyStyle>
export type CopyRect = { id: string; left: number; right: number; top: number; bottom: number }
export type AlignMode = 'left' | 'centre' | 'right' | 'top' | 'middle' | 'bottom'

type Options = {
  page: Page
  styles: Styles
  interactive: boolean
  selected: string[]
  onSelect?: (ids: string[]) => void
  onChange?: (styles: Styles) => void
}

const DRAG_START = 4
const SNAP = 7
const MARGIN = 0.07

/** Every movable piece of copy on the page, in reading order. Text inside an element moves with the element. */
export function copyItems(board: HTMLElement): HTMLElement[] {
  return [...board.querySelectorAll<HTMLElement>('[data-copy-item]')].filter(
    (el) => !el.closest('.element-layer, .block-item') && !el.querySelector('[data-copy-item]') && el.textContent?.trim(),
  )
}

/** Measures the words themselves, not the box around them, so alignment matches what the eye sees. */
export function measureCopy(board: HTMLElement): CopyRect[] {
  const page = board.getBoundingClientRect()
  const scale = page.width / board.offsetWidth || 1
  return copyItems(board).flatMap((el) => {
    const range = document.createRange()
    range.selectNodeContents(el)
    const box = range.getBoundingClientRect()
    if (!box.width || !box.height) return []
    return [
      {
        id: el.dataset.copyId ?? '',
        left: (box.left - page.left) / scale,
        right: (box.right - page.left) / scale,
        top: (box.top - page.top) / scale,
        bottom: (box.bottom - page.top) / scale,
      },
    ]
  })
}

function union(rects: CopyRect[]): CopyRect {
  return {
    id: '',
    left: Math.min(...rects.map((r) => r.left)),
    right: Math.max(...rects.map((r) => r.right)),
    top: Math.min(...rects.map((r) => r.top)),
    bottom: Math.max(...rects.map((r) => r.bottom)),
  }
}

export function shiftCopy(styles: Styles, ids: string[], dx: number, dy: number, page: Page): Styles {
  const next = { ...styles }
  for (const id of ids) {
    const from = next[id] ?? PLAIN_COPY
    next[id] = normaliseCopyStyle({
      ...from,
      dx: from.dx + (dx / page.width) * 100,
      dy: from.dy + (dy / page.height) * 100,
    })
  }
  return normaliseCopyStyles(next)
}

/** One piece lines up with the page margins. Several line up with each other. */
export function alignCopy(rects: CopyRect[], ids: string[], mode: AlignMode, styles: Styles, page: Page): Styles {
  const chosen = rects.filter((r) => ids.includes(r.id))
  if (chosen.length === 0) return styles
  const inset = page.width * MARGIN
  const frame =
    chosen.length > 1
      ? union(chosen)
      : { id: '', left: inset, right: page.width - inset, top: inset, bottom: page.height - inset }
  return chosen.reduce((next, r) => {
    let dx = 0
    let dy = 0
    if (mode === 'left') dx = frame.left - r.left
    if (mode === 'right') dx = frame.right - r.right
    if (mode === 'centre') dx = (frame.left + frame.right - r.left - r.right) / 2
    if (mode === 'top') dy = frame.top - r.top
    if (mode === 'bottom') dy = frame.bottom - r.bottom
    if (mode === 'middle') dy = (frame.top + frame.bottom - r.top - r.bottom) / 2
    return shiftCopy(next, [r.id], dx, dy, page)
  }, styles)
}

/** Evens out the space between three or more pieces, keeping the outer two where they are. */
export function spaceCopy(rects: CopyRect[], ids: string[], axis: 'x' | 'y', styles: Styles, page: Page): Styles {
  const start = axis === 'x' ? 'left' : 'top'
  const end = axis === 'x' ? 'right' : 'bottom'
  const chosen = rects.filter((r) => ids.includes(r.id)).sort((a, b) => a[start] - b[start])
  if (chosen.length < 3) return styles
  const total = chosen[chosen.length - 1][end] - chosen[0][start]
  const filled = chosen.reduce((sum, r) => sum + r[end] - r[start], 0)
  const gap = (total - filled) / (chosen.length - 1)
  let at = chosen[0][start]
  return chosen.reduce((next, r) => {
    const shift = at - r[start]
    at += r[end] - r[start] + gap
    return shiftCopy(next, [r.id], axis === 'x' ? shift : 0, axis === 'y' ? shift : 0, page)
  }, styles)
}

function place(el: HTMLElement, style: CopyStyle | undefined, page: Page) {
  if (!style) {
    if (!el.dataset.placed) return
    for (const key of ['position', 'left', 'top', 'zIndex', 'fontSize', 'display', 'color', 'fontFamily', 'fontWeight', 'lineHeight', 'textAlign'] as const) el.style[key] = ''
    delete el.dataset.placed
    return
  }
  el.dataset.placed = '1'
  el.style.position = 'relative'
  el.style.zIndex = '7'
  el.style.left = `${(style.dx / 100) * page.width}px`
  el.style.top = `${(style.dy / 100) * page.height}px`
  const type = typeStyle(style.type)
  el.style.fontSize = type ? `${stylePx(type, page as SizeSpec)}px` : style.size === 100 ? '' : `${style.size}%`
  el.style.fontFamily = type ? (isHeadingFont(type.family) ? "'Red Hat Display', Arial, sans-serif" : "'Hanken Grotesk', Arial, sans-serif") : ''
  el.style.fontWeight = String(style.weight ?? type?.weight ?? '')
  el.style.lineHeight = type ? String(type.line) : ''
  el.style.color = colourHex(style.colour)
  el.style.textAlign = style.align === 'centre' ? 'center' : (style.align ?? '')
  // Its own block, so line spacing follows the new size.
  el.style.display = style.size === 100 && !type && !style.align ? '' : el.parentElement?.childNodes.length === 1 ? 'block' : 'inline-block'
}

/** Lets moved copy leave a cropped panel. Anything that crops a photo is left alone. */
function openPanels(board: HTMLElement, items: HTMLElement[]) {
  for (const el of board.querySelectorAll<HTMLElement>('[data-overflow-was]')) {
    el.style.overflow = el.dataset.overflowWas ?? ''
    delete el.dataset.overflowWas
  }
  for (const el of board.querySelectorAll<HTMLElement>('[data-lifted]')) {
    el.style.position = ''
    el.style.zIndex = ''
    delete el.dataset.lifted
  }
  for (const item of items) {
    const slot = item.closest<HTMLElement>('[data-slot]')
    if (slot && board.contains(slot) && getComputedStyle(slot).position === 'static') {
      slot.style.position = 'relative'
      slot.style.zIndex = '7'
      slot.dataset.lifted = '1'
    }
    for (let el = item.parentElement; el && el !== board; el = el.parentElement) {
      if (getComputedStyle(el).overflow === 'visible') continue
      if (el.classList.contains('photo-frame') || el.classList.contains('card-face') || el.querySelector('.photo-frame')) continue
      el.dataset.overflowWas = el.style.overflow
      el.style.overflow = 'visible'
    }
  }
}

export function useCopyPlacement(ref: RefObject<HTMLDivElement | null>, options: Options): void {
  const latest = useRef(options)

  useLayoutEffect(() => {
    latest.current = options
    const board = ref.current
    if (!board) return
    const seen = new Map<string, number>()
    const placed: HTMLElement[] = []
    for (const el of copyItems(board)) {
      const key = el.dataset.copyItem || 'text'
      const count = (seen.get(key) ?? 0) + 1
      seen.set(key, count)
      const id = count === 1 ? key : `${key}~${count}`
      el.dataset.copyId = id
      const style = options.styles[id]
      place(el, style, options.page)
      if (style) placed.push(el)
      if (options.interactive && options.selected.includes(id)) el.dataset.picked = '1'
      else delete el.dataset.picked
    }
    openPanels(board, placed)
  })

  useEffect(() => {
    const board = ref.current
    if (!board || !options.interactive) return

    let drag: {
      id: string
      ids: string[]
      x: number
      y: number
      moving: boolean
      box?: CopyRect
      others: CopyRect[]
      shift: { dx: number; dy: number }
    } | null = null
    const guides: HTMLElement[] = []
    const clearGuides = () => guides.splice(0).forEach((el) => el.remove())
    const find = (target: EventTarget | null) => {
      const el = (target as HTMLElement | null)?.closest?.<HTMLElement>('[data-copy-id]') ?? null
      return el && !el.closest('.element-layer, .block-item') ? el : null
    }
    const scaleOf = () => board.getBoundingClientRect().width / board.offsetWidth || 1

    const guide = (axis: 'x' | 'y', at: number, scale: number) => {
      const el = document.createElement('div')
      el.className = 'copy-guide'
      const thin = `${1.5 / scale}px`
      Object.assign(
        el.style,
        axis === 'x'
          ? { left: `${at}px`, top: '0', width: thin, height: '100%' }
          : { top: `${at}px`, left: '0', height: thin, width: '100%' },
      )
      board.append(el)
      guides.push(el)
    }

    const nearest = (edges: number[], lines: number[], reach: number) => {
      let best: { shift: number; line: number } | null = null
      for (const edge of edges) {
        for (const line of lines) {
          const shift = line - edge
          if (Math.abs(shift) <= reach && (!best || Math.abs(shift) < Math.abs(best.shift))) best = { shift, line }
        }
      }
      return best
    }

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      const el = find(event.target)
      if (!el) {
        if (latest.current.selected.length > 0) latest.current.onSelect?.([])
        return
      }
      if (document.activeElement === el) return
      ;(document.activeElement as HTMLElement | null)?.blur?.()
      const id = el.dataset.copyId ?? ''
      const { selected } = latest.current
      const ids = selected.includes(id) ? selected : event.shiftKey ? [...selected, id] : [id]
      drag = { id, ids, x: event.clientX, y: event.clientY, moving: false, others: [], shift: { dx: 0, dy: 0 } }
    }

    // Stops the first click putting a text cursor in the copy. Double-click does that.
    const onMouseDown = (event: MouseEvent) => {
      const el = find(event.target)
      if (el && document.activeElement !== el) event.preventDefault()
    }

    const onMove = (event: PointerEvent) => {
      if (!drag) return
      const scale = scaleOf()
      let dx = event.clientX - drag.x
      let dy = event.clientY - drag.y
      if (!drag.moving) {
        if (Math.hypot(dx, dy) < DRAG_START) return
        const rects = measureCopy(board)
        const moving = drag.ids
        drag.moving = true
        drag.box = union(rects.filter((r) => moving.includes(r.id)))
        drag.others = rects.filter((r) => !moving.includes(r.id))
        board.setPointerCapture(event.pointerId)
        if (moving !== latest.current.selected) latest.current.onSelect?.(moving)
      }
      dx /= scale
      dy /= scale
      const lock = event.shiftKey ? (Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y') : null
      if (lock === 'x') dy = 0
      if (lock === 'y') dx = 0
      clearGuides()
      const { page, styles } = latest.current
      const box = drag.box
      if (box && !event.altKey) {
        const reach = SNAP / scale
        const inset = page.width * MARGIN
        if (lock !== 'y') {
          const lines = [inset, page.width / 2, page.width - inset, ...drag.others.flatMap((r) => [r.left, (r.left + r.right) / 2, r.right])]
          const hit = nearest([box.left + dx, (box.left + box.right) / 2 + dx, box.right + dx], lines, reach)
          if (hit) {
            dx += hit.shift
            guide('x', hit.line, scale)
          }
        }
        if (lock !== 'x') {
          const lines = [inset, page.height / 2, page.height - inset, ...drag.others.flatMap((r) => [r.top, (r.top + r.bottom) / 2, r.bottom])]
          const hit = nearest([box.top + dy, (box.top + box.bottom) / 2 + dy, box.bottom + dy], lines, reach)
          if (hit) {
            dy += hit.shift
            guide('y', hit.line, scale)
          }
        }
      }
      drag.shift = { dx, dy }
      const next = shiftCopy(styles, drag.ids, dx, dy, page)
      for (const el of copyItems(board)) {
        const id = el.dataset.copyId ?? ''
        if (drag.ids.includes(id)) place(el, next[id] ?? PLAIN_COPY, page)
      }
    }

    const onUp = (event: PointerEvent) => {
      const done = drag
      drag = null
      clearGuides()
      if (!done) return
      const { page, styles, selected, onChange, onSelect } = latest.current
      if (done.moving) {
        onChange?.(shiftCopy(styles, done.ids, done.shift.dx, done.shift.dy, page))
      } else if (event.shiftKey) {
        onSelect?.(selected.includes(done.id) ? selected.filter((id) => id !== done.id) : [...selected, done.id])
      } else {
        onSelect?.([done.id])
      }
    }

    const onCancel = () => {
      if (drag?.moving) onChangeNothing()
      drag = null
      clearGuides()
    }
    const onChangeNothing = () => {
      const { page, styles } = latest.current
      for (const el of copyItems(board)) place(el, styles[el.dataset.copyId ?? ''], page)
    }

    const onDouble = (event: MouseEvent) => {
      const el = find(event.target)
      if (!el?.isContentEditable) return
      el.focus()
      const caret = document.caretRangeFromPoint?.(event.clientX, event.clientY)
      const selection = window.getSelection()
      if (caret && selection) {
        selection.removeAllRanges()
        selection.addRange(caret)
      }
    }

    const onKey = (event: KeyboardEvent) => {
      const { selected, styles, page, onChange, onSelect } = latest.current
      if (selected.length === 0) return
      const active = document.activeElement as HTMLElement | null
      if (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) return
      if (event.key === 'Escape') {
        onSelect?.([])
        return
      }
      const step = event.shiftKey ? 10 : 1
      const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key]
      if (!move) return
      event.preventDefault()
      onChange?.(shiftCopy(styles, selected, move[0], move[1], page))
    }

    board.addEventListener('pointerdown', onDown)
    board.addEventListener('mousedown', onMouseDown)
    board.addEventListener('pointermove', onMove)
    board.addEventListener('pointerup', onUp)
    board.addEventListener('pointercancel', onCancel)
    board.addEventListener('dblclick', onDouble)
    window.addEventListener('keydown', onKey)
    return () => {
      clearGuides()
      board.removeEventListener('pointerdown', onDown)
      board.removeEventListener('mousedown', onMouseDown)
      board.removeEventListener('pointermove', onMove)
      board.removeEventListener('pointerup', onUp)
      board.removeEventListener('pointercancel', onCancel)
      board.removeEventListener('dblclick', onDouble)
      window.removeEventListener('keydown', onKey)
    }
  }, [ref, options.interactive])
}
