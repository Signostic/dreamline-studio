import { useEffect, useState, type ReactNode } from 'react'
import { CopyPlacement } from '../components/CopyPlacement'
import { Accordion } from '../components/ui'
import { DATE_LINE, FINAL_LINES, PROJECTS } from '../data/copy'
import { BELIEF_LINES, BELIEFS, ground, stripTitleStop } from '../lib/brand'
import { copyFlags } from '../lib/checks'
import { addedSlots, slotsFor } from '../lib/copySlots'
import { deleteCopyPreset, loadCopyPresets, upsertCopyPreset } from '../lib/presets'
import { replaceWords } from '../lib/replace'
import type { CopyStyle, SizeSpec, StudioDoc, StudioDocument, TemplateDef, TextSlot } from '../types'

export function CopyPanel({ doc, file, template, size, selected, board, onSelect, onStyles, onCopy, onReplaceAll, onFillContents, onStatus }: {
  doc: StudioDoc
  file: StudioDocument
  template: TemplateDef
  size: SizeSpec
  selected: string[]
  board: () => HTMLElement | null
  onSelect: (ids: string[]) => void
  onStyles: (styles: Record<string, CopyStyle>) => void
  onCopy: (copy: Record<string, string>) => void
  onReplaceAll: (find: string, replace: string, options: { capitals: boolean; page?: number }) => void
  onFillContents: () => void
  onStatus: (message: string) => void
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [copyPresets, setCopyPresets] = useState(loadCopyPresets)
  const [presetName, setPresetName] = useState('My Dreamline copy')
  const [find, setFind] = useState('')
  const [replace, setReplace] = useState('')
  const [capitals, setCapitals] = useState(false)
  const [onlyThis, setOnlyThis] = useState(false)
  const many = file.pages.length
  const options = { capitals, page: onlyThis && many > 1 ? file.activeIndex : undefined }
  const found = open.find && find.trim() ? replaceWords(file, find, '', options) : null
  const slots = slotsFor(template, doc.layout)
  const added = addedSlots(doc.layout)
  const main = [...template.slots, ...added]
  const more = slots.slice(template.slots.length, slots.length - added.length)
  const flags = copyFlags(template, doc.copy, slots)
  const picked = selected.length === 1 ? selected[0].split('~')[0] : ''
  const pickedInMore = more.some((s) => s.key === picked)

  useEffect(() => {
    if (!picked) return
    if (pickedInMore) setOpen((current) => ({ ...current, more: true }))
    const frame = requestAnimationFrame(() => document.getElementById(picked)?.scrollIntoView({ block: 'nearest' }))
    return () => cancelAnimationFrame(frame)
  }, [picked, pickedInMore])

  const applyPreset = (text: string, asTitle: boolean) => {
    const target = template.slots.find((s) => s.kind === (asTitle ? 'title' : 'body')) ?? template.slots[0]
    if (target) onCopy({ [target.key]: asTitle ? stripTitleStop(text) : text })
  }

  const field = (s: TextSlot) => {
    const value = doc.copy[s.key] ?? ''
    const shared = { id: s.key, value, onChange: (e: { target: { value: string } }) => onCopy({ [s.key]: e.target.value }) }
    return (
      <div className={`field${picked === s.key ? ' is-picked' : ''}`} key={s.key}>
        <div className="field-head">
          <label htmlFor={s.key}>{s.label}</label>
          <span className={`count${value.length > s.max ? ' is-over' : ''}`}>
            {value.length} / {s.max}
          </span>
        </div>
        {s.multiline ? <textarea rows={Math.min(8, Math.max(2, Math.ceil(value.length / 38), value.split('\n').length))} {...shared} /> : <input type="text" {...shared} />}
      </div>
    )
  }
  const section = (id: string, title: string, children: ReactNode) => (
    <Accordion title={title} open={Boolean(open[id])} onToggle={() => setOpen((current) => ({ ...current, [id]: !current[id] }))}>
      {children}
    </Accordion>
  )

  return (
    <div className="panel-block">
      <CopyPlacement
        styles={doc.layout.copyStyles}
        selected={selected}
        page={size}
        on={ground(doc.surface)}
        board={board}
        labelFor={(id) => slots.find((s) => s.key === id.split('~')[0])?.label ?? 'Text'}
        onSelect={onSelect}
        onChange={onStyles}
      />
      <h3>Copy</h3>
      {flags.map((f) => (
        <p key={f.message} className={f.level === 'block' ? 'block' : 'warn'}>
          {f.message}
        </p>
      ))}
      {main.map(field)}
      {template.recipe?.family === 'contents' ? (
        <button type="button" className="ghost wide" onClick={onFillContents}>
          Fill contents from this document
        </button>
      ) : null}
      {section('more', 'Notes, labels and running heads', more.map(field))}
      {section('find', 'Find and replace', (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onReplaceAll(find, replace, options)
          }}
        >
          <div className="field">
            <label htmlFor="find-text">Find</label>
            <input id="find-text" type="text" value={find} onChange={(e) => setFind(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="replace-text">Replace with</label>
            <input id="replace-text" type="text" value={replace} onChange={(e) => setReplace(e.target.value)} />
          </div>
          {many > 1 ? (
            <div className="field">
              <label htmlFor="find-where">Look on</label>
              <select id="find-where" value={onlyThis ? 'one' : 'all'} onChange={(e) => setOnlyThis(e.target.value === 'one')}>
                <option value="all">All {many} pages of this document</option>
                <option value="one">Only page {file.activeIndex + 1}</option>
              </select>
            </div>
          ) : null}
          <label className="check-row"><input type="checkbox" checked={capitals} onChange={(e) => setCapitals(e.target.checked)} /> Match capitals</label>
          <p className="hint" role="status">
            {found ? (found.matches ? `${found.matches} ${found.matches === 1 ? 'match' : 'matches'} on ${found.pages} ${found.pages === 1 ? 'page' : 'pages'}.` : 'No matches on these pages.') : 'Only the pages open now change. Other documents and your saved layouts stay as they are.'}
          </p>
          <button type="submit" className="ghost wide" disabled={!found?.matches}>
            Replace {found?.matches ? found.matches : 'all'}
          </button>
        </form>
      ))}
      {section('custom', 'My copy presets', (
        <>
              <div className="field">
          <label htmlFor="preset-name">Preset name</label>
          <input
            id="preset-name"
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="solid"
          onClick={() => {
            setCopyPresets(upsertCopyPreset(presetName, doc.copy))
            onStatus('Custom copy preset saved in this browser.')
          }}
        >
          Save custom copy preset
        </button>
        <div className="preset-list" style={{ marginTop: 10 }}>
          {copyPresets.length === 0 ? <p className="hint">No custom presets yet.</p> : null}
          {copyPresets.map((preset) => (
            <div className="draft-row" key={preset.id}>
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  onCopy(preset.copy)
                  onStatus(`Applied ${preset.name}.`)
                }}
              >
                {preset.name}
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => setCopyPresets(deleteCopyPreset(preset.id))}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
        </>
      ))}
      {section('standard', 'Approved lines', (
        <>
              <div className="preset-list">
                {FINAL_LINES.map((line) => (
                  <button
                    key={line.id}
                    type="button"
                    className="ghost"
                    onClick={() => applyPreset(line.text, true)}
                  >
                    {line.label}: {line.text}
                  </button>
                ))}
                {BELIEFS.map((belief) => (
                  <button
                    key={belief}
                    type="button"
                    className="ghost"
                    onClick={() => {
                      const beliefSlot = template.slots.find((s) => s.key === 'belief' || s.kind === 'title')
                      if (beliefSlot) onCopy({ [beliefSlot.key]: belief })
                      const lineSlot = template.slots.find((s) => s.key === 'line' || s.key === 'supporting')
                      if (lineSlot) onCopy({ [lineSlot.key]: BELIEF_LINES[belief].line })
                    }}
                  >
                    {belief}
                    {BELIEF_LINES[belief].draft ? ' Draft line.' : ''}
                  </button>
                ))}
                <button type="button" className="ghost" onClick={() => applyPreset(DATE_LINE, false)}>
                  {DATE_LINE}
                </button>
                {PROJECTS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    className="ghost"
                    onClick={() => {
                      const nameSlot = template.slots.find((s) => s.key === 'project' || s.kind === 'title')
                      if (nameSlot) onCopy({ [nameSlot.key]: stripTitleStop(p.name) })
                      const finding = template.slots.find((s) => s.key === 'finding' || s.key === 'caption')
                      if (finding) onCopy({ [finding.key]: p.short })
                      const credit = template.slots.find((s) => s.key === 'credit')
                      if (credit) onCopy({ [credit.key]: p.line })
                    }}
                  >
                    {p.name}: {p.short}
                  </button>
                ))}
              </div>
        </>
      ))}
    </div>
  )
}
