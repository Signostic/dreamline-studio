import { useState } from 'react'
import { Dialog } from '../components/ui'
import { CATEGORIES } from '../data/templates'
import type { Category, MyTemplate, StudioDoc, TemplateDef } from '../types'

/** Keeps the page in view as a layout that can be used again. */
export default function SaveTemplateDialog({ doc, template, own, onSave, onClose }: { doc: StudioDoc; template: TemplateDef; own?: MyTemplate; onSave: (item: MyTemplate) => void; onClose: () => void }) {
  const [name, setName] = useState(own?.name ?? `${template.name}, my version`)
  const [category, setCategory] = useState<Category>(own?.category ?? template.category)
  const [replaces, setReplaces] = useState(Boolean(own?.replaces))
  const [words, setWords] = useState(true)
  const blank = template.topic === 'blank'
  const save = (id: string) => {
    const { pageId: _page, ...page } = doc as StudioDoc & { pageId?: string }
    const copy = words ? page.copy : { ...page.copy, ...template.defaultCopy }
    onSave({ id, name: name.trim() || template.name, category, savedAt: new Date().toISOString(), replaces: replaces && !blank ? template.id : undefined, doc: structuredClone({ ...page, copy, mine: id }) })
    onClose()
  }
  return (
    <Dialog label="Save as a layout" className="shortcuts" onClose={onClose}>
      <h3>Save this page as a layout</h3>
      <form onSubmit={(e) => { e.preventDefault(); save(own?.id ?? `my-${Date.now()}`) }}>
        <div className="field"><label htmlFor="mine-name">Name</label><input id="mine-name" type="text" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="field">
          <label htmlFor="mine-category">Kind</label>
          <select id="mine-category" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORIES.filter((item) => item.id !== 'all').map((item) => <option key={item.id} value={item.id}>{item.label.replace(/ \d+$/, '')}</option>)}
          </select>
        </div>
        <label className="check-row"><input type="checkbox" checked={words} onChange={(e) => setWords(e.target.checked)} /> Keep the words on this page</label>
        {!blank ? <label className="check-row"><input type="checkbox" checked={replaces} onChange={(e) => setReplaces(e.target.checked)} /> Use this every time I pick {template.code} {template.name}</label> : null}
        <div className="note-actions">
          <button type="submit" className="solid">{own ? `Save changes to ${own.name}` : 'Save layout'}</button>
          {own ? <button type="button" className="ghost" onClick={() => save(`my-${Date.now()}`)}>Save as a new one</button> : null}
          <button type="button" className="ghost" onClick={onClose}>Cancel</button>
        </div>
        <p className="hint">Your layouts are kept in this browser. Share them with others from the Mine list.</p>
      </form>
    </Dialog>
  )
}
