import { useState, type ReactNode } from 'react'
import { contrast, colourHex, MAIN_COLOURS, READABLE, styleSizeLabel, TINT_ROWS, TYPE_GROUPS, TYPE_STYLES } from '../data/brandKit'
import type { SizeSpec } from '../types'

/** Every size in the brand guide, grouped by the job it does. */
export function TypePicker({ value, size, onChange, own }: { value?: string; size: SizeSpec; onChange: (id: string | undefined) => void; own?: string }) {
  const style = TYPE_STYLES.find((item) => item.id === value)
  return (
    <div className="field">
      <label htmlFor="type-style">Approved size</label>
      <select id="type-style" value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
        {own ? <option value="">{own}</option> : null}
        {TYPE_GROUPS.map((group) => (
          <optgroup key={group.id} label={group.label}>
            {TYPE_STYLES.filter((item) => item.family === group.id).map((item) => (
              <option key={item.id} value={item.id}>{item.name}, {styleSizeLabel(item, size)}</option>
            ))}
          </optgroup>
        ))}
      </select>
      {style ? <p className="hint">{style.use}.</p> : null}
    </div>
  )
}

/** Once someone opens the tints, every other picker opens with them too. */
let showAll = false

/** The guide's colours and tints. For words, only those that read clearly on this ground come first. */
export function ColourPicker({ label, value, onChange, on, words, auto = 'Automatic', aside }: {
  label: string
  /** Sits beside the label, such as a reset. */
  aside?: ReactNode
  value?: string
  onChange: (id: string | undefined) => void
  on?: string
  words?: boolean
  auto?: string
}) {
  const [all, setAll] = useState(showAll)
  const toggle = () => { showAll = !all; setAll(!all) }
  const clear = (hex: string) => !words || !on || contrast(hex, on) >= READABLE
  const main = MAIN_COLOURS.filter((item) => clear(item.hex) && (item.id !== 'cobalt-light' || !on || clear(item.hex)))
  const hex = colourHex(value)
  const swatch = (item: { id: string; label: string; hex: string }) => (
    <button
      key={item.id}
      type="button"
      title={words && on ? `${item.label}. Contrast ${contrast(item.hex, on).toFixed(1)} to 1` : item.label}
      aria-label={item.label}
      aria-pressed={value === item.id}
      className={`${value === item.id ? 'is-on' : ''}${clear(item.hex) ? '' : ' is-weak'}`}
      style={{ background: item.hex }}
      onClick={() => onChange(item.id)}
    />
  )
  return (
    <div className="field colour-field">
      <div className="field-head">
        <span className="label with-reset">{label} {aside}</span>
        <button type="button" className="text-button" aria-expanded={all} onClick={toggle}>{all ? 'Fewer' : 'All tints'}</button>
      </div>
      <div className="swatch-row">
        <button type="button" className={`swatch-auto${value ? '' : ' is-on'}`} aria-pressed={!value} onClick={() => onChange(undefined)}>{auto}</button>
        {main.map(swatch)}
      </div>
      {all ? (
        <div className="tint-table">
          {TINT_ROWS.map((row) => (
            <div key={row.id}>
              <span>{row.label}</span>
              <div>{row.swatches.map(swatch)}</div>
            </div>
          ))}
          {words && on ? <p className="hint">Crossed colours are too faint for words on this ground. The guide asks for 4.5 to 1.</p> : null}
        </div>
      ) : null}
      {hex && words && on && contrast(hex, on) < READABLE ? <p className="warn">Hard to read here. Contrast is {contrast(hex, on).toFixed(1)} to 1, and the guide asks for 4.5.</p> : null}
    </div>
  )
}

/** The same colours as a short list, for rows with little room. */
export function ColourSelect({ label, value, onChange, auto = 'Automatic' }: { label: string; value?: string; onChange: (id: string | undefined) => void; auto?: string }) {
  return (
    <span className="colour-select">
      <i style={{ background: colourHex(value) || 'transparent' }} />
      <select value={value ?? ''} aria-label={label} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">{auto}</option>
        <optgroup label="Main colours">{MAIN_COLOURS.map((item) => <option key={item.id} value={item.id}>{item.label.split(',')[0]}</option>)}</optgroup>
        {TINT_ROWS.map((row) => <optgroup key={row.id} label={row.label}>{row.swatches.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>)}
      </select>
    </span>
  )
}
