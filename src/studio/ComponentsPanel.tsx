import { memo, useMemo, useState } from 'react'
import { BlockLayer } from '../components/BlockLayer'
import { ColourPicker } from '../components/BrandPickers'
import { NumberControl } from '../components/NumberControl'
import { Icon } from '../components/Icon'
import { Segmented } from '../components/ui'
import { COMPONENT_GROUPS, COMPONENTS, type Component } from '../data/components'
import { EVENING_PHOTOS, photoFromLibrary } from '../data/photos'
import { composeBlocks, recipeWithGround } from '../lib/blocks'
import { makeDoc } from '../lib/pages'
import { wordsFor } from '../lib/sections'
import type { Section, SizeSpec, StudioDoc } from '../types'

const WIDTH = 1000
/** A component drawn small, from the same recipe the page uses. */
const Thumb = memo(function Thumb({ item }: { item: Component }) {
  const { size, doc, blocks } = useMemo(() => {
    const size: SizeSpec = { id: 'thumb', label: '', width: WIDTH, height: Math.max(230, item.h * 14), medium: 'social' }
    const copy = wordsFor(item)
    const doc: StudioDoc = { ...makeDoc('S00'), surface: 'white', copy, photos: EVENING_PHOTOS.slice(0, 4).map(photoFromLibrary) }
    return { size, doc, blocks: composeBlocks(recipeWithGround({ id: '', name: '', recipe: item.recipe, h: item.h, fill: item.fill }), size, 'white', copy, false) }
  }, [item])
  return (
    <span className="part-thumb" style={{ aspectRatio: `${size.width} / ${size.height}` }} aria-hidden="true">
      <i style={{ width: size.width, height: size.height }}><BlockLayer blocks={blocks} doc={doc} size={size} /></i>
    </span>
  )
})

/** Ready-made strips to stack down the page. */
export function ComponentsPanel({ onAdd }: { onAdd: (item: Component) => void }) {
  const [group, setGroup] = useState<string>(COMPONENT_GROUPS[0])
  const [find, setFind] = useState('')
  const word = find.trim().toLowerCase()
  const list = COMPONENTS.filter((item) => (word ? `${item.name} ${item.about} ${item.group}`.toLowerCase().includes(word) : item.group === group))
  return (
    <div className="parts-panel">
      <p className="hint">Stack these down a page like sections on a website. Start from a blank page to use nothing else. On a page with its own content, that content moves up to make room.</p>
      <input type="search" className="tile-search" value={find} placeholder="Find a component, such as chart or sign-off" aria-label="Find a component" onChange={(event) => setFind(event.target.value)} />
      {word ? null : (
        <select className="part-group" aria-label="Kind of component" value={group} onChange={(event) => setGroup(event.target.value)}>
          {COMPONENT_GROUPS.map((name) => <option key={name}>{name}</option>)}
        </select>
      )}
      <div className="part-tiles">
        {list.map((item) => (
          <button key={item.id} type="button" title={item.about} onClick={() => onAdd(item)}>
            <Thumb item={item} />
            <b>{item.name}</b>
            <small>{item.about}</small>
          </button>
        ))}
        {list.length === 0 ? <p className="hint">Nothing matches. Try chart, photo or quote.</p> : null}
      </div>
    </div>
  )
}

export type SectionActions = { patch: (id: string, partial: Partial<Section>) => void; move: (id: string, by: number) => void; copy: (id: string) => void; remove: (id: string) => void; fill: () => void; at: (at: 'top' | 'foot') => void }

/** The components on the page, in the order they stack. */
export function SectionList({ doc, blank, actions }: { doc: StudioDoc; blank: boolean; actions: SectionActions }) {
  const [open, setOpen] = useState('')
  const { sections, sectionsAt } = doc.layout
  if (sections.length === 0) return null
  const total = sections.reduce((sum, section) => sum + section.h, 0)
  return (
    <div className="panel-block section-list">
      <h3>Components on this page</h3>
      <p className="hint">Drag the lines between them on the page to change their height.</p>
      <ol>
        {sections.map((section, i) => (
          <li key={section.id} className={open === section.id ? 'is-open' : ''}>
            <div className="section-row">
              <button type="button" className="section-name" aria-expanded={open === section.id} onClick={() => setOpen(open === section.id ? '' : section.id)}>{section.name}</button>
              <button type="button" className="mini" title="Move up" aria-label={`Move ${section.name} up`} disabled={i === 0} onClick={() => actions.move(section.id, -1)}><Icon name="chevron" size={13} style={{ transform: 'rotate(180deg)' }} /></button>
              <button type="button" className="mini" title="Move down" aria-label={`Move ${section.name} down`} disabled={i === sections.length - 1} onClick={() => actions.move(section.id, 1)}><Icon name="chevron" size={13} /></button>
              <button type="button" className="mini" title="Duplicate" aria-label={`Duplicate ${section.name}`} onClick={() => actions.copy(section.id)}><Icon name="plus" size={13} /></button>
              <button type="button" className="mini" title="Remove" aria-label={`Remove ${section.name}`} onClick={() => actions.remove(section.id)}><Icon name="close" size={13} /></button>
            </div>
            {open === section.id ? (
              <div className="section-more">
                <NumberControl label="Height" unit="% of the page" min={6} max={100} value={Math.round(section.h)} base={20} onChange={(h) => actions.patch(section.id, { h })} />
                <ColourPicker label="Colour behind it" value={section.fill} onChange={(fill) => actions.patch(section.id, { fill })} />
              </div>
            ) : null}
          </li>
        ))}
      </ol>
      {blank ? null : <Segmented label="Where they sit" value={sectionsAt} options={[['top', 'Top of the page'], ['foot', 'Foot of the page']]} onChange={(at) => actions.at(at as 'top' | 'foot')} />}
      {blank && Math.round(total) !== 100 ? <button type="button" className="ghost wide" onClick={actions.fill}>{total > 100 ? 'Fit them to the page' : 'Stretch them to fill the page'}</button> : null}
    </div>
  )
}
