import { ColourPicker, TypePicker } from './BrandPickers'
import { NumberControl } from './NumberControl'
import { COPY_SIZE_MAX, COPY_SIZE_MIN, normaliseCopyStyles, PLAIN_COPY } from '../lib/copyStyles'
import { alignCopy, measureCopy, spaceCopy, type AlignMode } from '../lib/useCopyPlacement'
import type { CopyStyle, SizeSpec } from '../types'

const ALIGN: { id: AlignMode; label: string }[] = [
  { id: 'left', label: 'Left' },
  { id: 'centre', label: 'Centre' },
  { id: 'right', label: 'Right' },
  { id: 'top', label: 'Top' },
  { id: 'middle', label: 'Middle' },
  { id: 'bottom', label: 'Bottom' },
]

export function CopyPlacement({
  styles,
  selected,
  page,
  on,
  board,
  labelFor,
  onSelect,
  onChange,
}: {
  styles: Record<string, CopyStyle>
  selected: string[]
  page: SizeSpec
  /** The page colour, so colours for words can be checked against it. */
  on: string
  board: () => HTMLElement | null
  labelFor: (id: string) => string
  onSelect: (ids: string[]) => void
  onChange: (styles: Record<string, CopyStyle>) => void
}) {
  const lead = styles[selected[0]] ?? PLAIN_COPY
  const touched = Object.keys(styles).length

  const set = (partial: Partial<CopyStyle>) => {
    const next = { ...styles }
    for (const id of selected) next[id] = { ...(next[id] ?? PLAIN_COPY), ...partial }
    onChange(normaliseCopyStyles(next))
  }
  const measured = (change: (rects: ReturnType<typeof measureCopy>) => Record<string, CopyStyle>) => {
    const node = board()
    if (node) onChange(change(measureCopy(node)))
  }
  const reset = (ids: string[]) =>
    onChange(Object.fromEntries(Object.entries(styles).filter(([id]) => !ids.includes(id))))

  return (
    <section className="copy-placement">
      <h3>Position and size</h3>
      {selected.length === 0 ? (
        <p className="hint">
          Drag any copy on the page to move it. Shift-click to select more than one, then drag them together. Hold Shift while
          dragging to keep a straight line, or Alt to stop it lining up. Double-click to edit the words.
        </p>
      ) : (
        <>
          <p className="copy-selected">
            {selected.length === 1 ? labelFor(selected[0]) : `${selected.length} selected: ${selected.map(labelFor).join(', ')}`}
          </p>
          <TypePicker own="As the layout sets it" value={lead.type} size={page} onChange={(type) => set({ type, size: 100 })} />
          <ColourPicker label="Colour" words on={on} value={lead.colour} onChange={(colour) => set({ colour })} />
          <div className="field">
            <span className="label">Line up words</span>
            <div className="segmented">
              {([[undefined, 'As set'], ['left', 'Left'], ['centre', 'Centre'], ['right', 'Right']] as const).map(([id, label]) => (
                <button key={label} type="button" className={lead.align === id ? 'is-on' : ''} aria-pressed={lead.align === id} onClick={() => set({ align: id })}>{label}</button>
              ))}
            </div>
          </div>
          <NumberControl label="Copy size" unit="%" min={COPY_SIZE_MIN} max={COPY_SIZE_MAX} value={lead.size} base={100} onChange={(size) => set({ size, type: undefined })} />
          <NumberControl label="Move across" unit="%" min={-150} max={150} step={0.5} value={lead.dx} base={0} onChange={(dx) => set({ dx })} />
          <NumberControl label="Move down" unit="%" min={-150} max={150} step={0.5} value={lead.dy} base={0} onChange={(dy) => set({ dy })} />
          <div className="field">
            <span className="label">{selected.length > 1 ? 'Line up with each other' : 'Line up with the page'}</span>
            <div className="segmented">
              {ALIGN.map((item) => (
                <button key={item.id} type="button" onClick={() => measured((rects) => alignCopy(rects, selected, item.id, styles, page))}>
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          {selected.length > 2 ? (
            <div className="field">
              <span className="label">Even spacing</span>
              <div className="segmented">
                <button type="button" onClick={() => measured((rects) => spaceCopy(rects, selected, 'x', styles, page))}>
                  Across
                </button>
                <button type="button" onClick={() => measured((rects) => spaceCopy(rects, selected, 'y', styles, page))}>
                  Down
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}
      <div className="reset-group">
        <button type="button" onClick={() => {
          const node = board()
          if (node) onSelect(measureCopy(node).map((rect) => rect.id))
        }}>
          Select all copy
        </button>
        <button type="button" disabled={selected.length === 0} onClick={() => onSelect([])}>
          Clear selection
        </button>
        <button type="button" disabled={!selected.some((id) => id in styles)} onClick={() => reset(selected)}>
          Reset selected
        </button>
        <button type="button" disabled={touched === 0} onClick={() => onChange({})}>
          Reset all copy
        </button>
      </div>
    </section>
  )
}
