import { useState } from 'react'

export function ResetButton({ label, onClick, show = true }: { label: string; onClick: () => void; show?: boolean }) {
  return (
    <button type="button" className="reset-one" title={`Reset ${label}`} aria-label={`Reset ${label}`} disabled={!show} onClick={onClick}>
      ↺
    </button>
  )
}

/** A slider, a box to type an exact number, and a reset. */
export function NumberControl({
  label,
  unit = '',
  min,
  max,
  step = 1,
  value,
  base,
  onChange,
}: {
  label: string
  unit?: string
  min: number
  max: number
  step?: number
  value: number
  base: number
  onChange: (n: number) => void
}) {
  // Holds what is being typed, so "1" on the way to "150" is not corrected mid-keystroke.
  const [typed, setTyped] = useState<string | null>(null)
  const shown = Math.round(value * 100) / 100
  const send = (n: number) => onChange(Math.min(max, Math.max(min, n)))
  return (
    <div className="field number-control" data-control={label}>
      <span className="label">{label}</span>
      <div className="number-row">
        <input type="range" min={min} max={max} step={step} value={value} aria-label={`${label} slider`} onChange={(e) => send(Number(e.target.value))} />
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={typed ?? shown}
          aria-label={label}
          onClick={(e) => {
            // Typing straight after a click replaces the number.
            if (typed === null) e.currentTarget.select()
          }}
          onChange={(e) => {
            setTyped(e.target.value)
            const n = Number(e.target.value)
            if (e.target.value !== '' && n >= min && n <= max) onChange(n)
          }}
          onBlur={() => {
            if (typed !== null && typed !== '' && Number.isFinite(Number(typed))) send(Number(typed))
            setTyped(null)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
        <span className="unit">{unit}</span>
        <ResetButton label={label} show={Math.abs(value - base) > 0.005} onClick={() => onChange(base)} />
      </div>
    </div>
  )
}
