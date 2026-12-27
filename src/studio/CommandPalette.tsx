import { useState } from 'react'
import { Dialog } from '../components/ui'

export type Command = { label: string; hint?: string; run: () => void }

export function CommandPalette({ commands, onClose }: { commands: Command[]; onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const found = commands.filter((item) => words.every((word) => `${item.label} ${item.hint ?? ''}`.toLowerCase().includes(word))).slice(0, 40)
  const run = (item: Command | undefined) => {
    if (!item) return
    onClose()
    item.run()
  }
  return (
    <Dialog label="Find a command or layout" className="palette" onClose={onClose}>
      <input
        autoFocus
        type="text"
        value={query}
        aria-label="Find a command or layout"
        placeholder="Find a command or layout"
        onChange={(e) => {
          setQuery(e.target.value)
          setAt(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') run(found[at])
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
          e.preventDefault()
          const next = Math.min(Math.max(0, at + (e.key === 'ArrowDown' ? 1 : -1)), found.length - 1)
          setAt(next)
          document.getElementById(`command-${next}`)?.scrollIntoView({ block: 'nearest' })
        }}
      />
      <div className="palette-list" role="listbox">
        {found.map((item, i) => (
          <button key={item.label} id={`command-${i}`} type="button" role="option" aria-selected={i === at} className={i === at ? 'is-on' : ''} onPointerMove={() => setAt(i)} onClick={() => run(item)}>
            <span>{item.label}</span>
            {item.hint ? <small>{item.hint}</small> : null}
          </button>
        ))}
        {found.length === 0 ? <p className="hint">Nothing matches.</p> : null}
      </div>
    </Dialog>
  )
}

const KEYS: [string, string][] = [
  ['Quick actions for anything on the page', 'Right-click'],
  ['Copy, paste or duplicate a part', 'Ctrl C, Ctrl V, Ctrl D'],
  ['Group or ungroup parts', 'Ctrl G, Ctrl Shift G'],
  ['Bring a part forward or send it back', '] or ['],
  ['Find a command or layout', 'Ctrl K'],
  ['Undo, redo', 'Ctrl Z, Ctrl Y'],
  ['Save the document', 'Ctrl S'],
  ['Duplicate the page', 'Ctrl D'],
  ['Previous, next page', 'Page Up, Page Down'],
  ['Zoom in, out, fit', 'Ctrl +, Ctrl −, Ctrl 0'],
  ['Zoom with the mouse', 'Ctrl and scroll'],
  ['Show guides', 'G'],
  ['Move the selected copy or element', 'Arrow keys, with Shift for more'],
  ['Remove the selected element', 'Delete'],
  ['Clear the selection', 'Esc'],
]

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog label="Keyboard shortcuts" className="shortcuts" onClose={onClose}>
      <h3>Keyboard shortcuts</h3>
      <dl>
        {KEYS.map(([what, keys]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>{keys}</dd>
          </div>
        ))}
      </dl>
      <button type="button" className="ghost" onClick={onClose}>Close</button>
    </Dialog>
  )
}
