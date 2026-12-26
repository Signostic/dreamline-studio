import { Range } from '../components/ui'
import { moveItem } from '../lib/copySlots'
import type { LayoutState, TemplateDef } from '../types'

export function ListControls({
  layout,
  template,
  copy,
  onLayout,
  onCopy,
}: {
  layout: LayoutState
  template: TemplateDef
  copy: Record<string, string>
  onLayout: (partial: Partial<LayoutState>) => void
  onCopy: (copy: Record<string, string>) => void
}) {
  const family = template.recipe?.family
  const rows: { label: string; key: keyof LayoutState; min: number; max: number; fields: string[] }[] = []
  if (template.id === 'R01' || family === 'figure-grid') {
    rows.push({ label: 'Stat blocks', key: 'figureCount', min: 1, max: 8, fields: ['f#', 'f#line'] })
  }
  if (family === 'compare-rows') {
    rows.push({ label: 'Comparison rows', key: 'rowCount', min: 1, max: 8, fields: ['c#name', 'c#lead', 'c#text'] })
  }
  if (template.id === 'S04') {
    rows.push({ label: 'Belief bands', key: 'beliefCount', min: 1, max: 8, fields: ['belief#', 'beliefLine#'] })
  }
  if (template.id === 'B05' || family === 'facts-stack' || family === 'pipeline') {
    rows.push({ label: 'Project columns', key: 'projectCount', min: 1, max: 8, fields: ['p#name', 'p#facts', 'p#credit'] })
  }
  if (family === 'qa') {
    rows.push({ label: 'Questions', key: 'qaCount', min: 1, max: 6, fields: ['q#', 'a#'] })
  }
  if (rows.length === 0) return null
  return (
    <div className="field">
      <span className="label">Lists</span>
      {rows.map((row) => {
        const count = Number(layout[row.key])
        return (
          <div key={row.label} className="list-controls">
            <Range
              label={`${row.label} ${count}`}
              min={row.min}
              max={row.max}
              value={count}
              onChange={(n) => onLayout({ [row.key]: n } as Partial<LayoutState>)}
            />
            <div className="choice-row">
              <button
                type="button"
                onClick={() => {
                  if (count <= row.min) return
                  onLayout({ [row.key]: count - 1 } as Partial<LayoutState>)
                }}
              >
                Remove
              </button>
              <button
                type="button"
                onClick={() => {
                  if (count >= row.max) return
                  onLayout({ [row.key]: count + 1 } as Partial<LayoutState>)
                }}
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  if (count < 2) return
                  onCopy(moveLast(copy, row.fields, count))
                }}
              >
                Move last up
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Swaps the last entry of a list with the one before it, across every field it holds. */
function moveLast(copy: Record<string, string>, fields: string[], count: number): Record<string, string> {
  const next = { ...copy }
  for (const field of fields) {
    const keys = Array.from({ length: count }, (_, i) => field.replace('#', String(i + 1)))
    if (!keys.some((key) => key in copy)) continue
    moveItem(keys.map((key) => copy[key] ?? ''), count - 1, count - 2).forEach((value, i) => {
      next[keys[i]] = value
    })
  }
  return next
}
