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
import { rowsOf, sideOf, SIDE_WIDTH } from '../lib/room'
import { stepFor, wordsFor, type Spot } from '../lib/sections'
import type { Section, SectionSide, SizeSpec, StudioDoc, TemplateDef } from '../types'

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
export type AddAt = 'next' | 'top' | 'left' | 'right' | 'beside'
export function ComponentsPanel({ some, at, onAt, onAdd }: { some: boolean; at: AddAt; onAt: (at: AddAt) => void; onAdd: (item: Component) => void }) {
  const [group, setGroup] = useState<string>(COMPONENT_GROUPS[0])
  const [find, setFind] = useState('')
  const word = find.trim().toLowerCase()
  const found = COMPONENTS.filter((item) => (word ? `${item.name} ${item.about} ${item.group}`.toLowerCase().includes(word) : item.group === group))
  // A match on the name comes before one in the description.
  const list = word ? [...found].sort((a, b) => Number(b.name.toLowerCase().includes(word)) - Number(a.name.toLowerCase().includes(word))) : found
  return (
    <div className="parts-panel">
      <p className="hint">Stack these down a page like sections on a website. Everything else on the page moves over to make room. Start from a blank page to use nothing else.</p>
      <Segmented label="Add it" value={!some && at === 'beside' ? 'next' : at} options={[['top', 'At the top'], ['next', some ? 'Under the last' : 'At the foot'], ['left', 'Down the left'], ['right', 'Down the right'], ...(some ? [['beside', 'Beside the last'] as [string, string]] : [])]} onChange={(v) => onAt(v as AddAt)} />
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

export type SectionActions = { patch: (id: string, partial: Partial<Section>) => void; place: (id: string, spot: Spot) => void; move: (id: string, by: number) => void; copy: (id: string) => void; remove: (id: string) => void; fill: () => void }

/** The components on the page, in the order they read. */
export function SectionList({ doc, template, blank, open, onOpen, actions }: { doc: StudioDoc; template: TemplateDef; blank: boolean; open: string; onOpen: (id: string) => void; actions: SectionActions }) {
  const { layout } = doc
  if (layout.sections.length === 0) return null
  const sides = ['top', 'left', 'right', 'foot'] as const
  const rows = sides.flatMap((side) => rowsOf(template, layout, side))
  const sections = rows.flat()
  const total = [...rowsOf(template, layout, 'top'), ...rowsOf(template, layout, 'foot')].reduce((sum, [section]) => sum + section.h, 0)
  const only = sections.every((section) => ['top', 'foot'].includes(sideOf(template, layout, section)))
  return (
    <div className="panel-block section-list">
      <h3>Components on this page</h3>
      <p className="hint">Drag a name beside the page to move the whole component. Drag the lines to change its size. Your own copy and elements move with the space around them.</p>
      <ol>
        {sections.map((section) => {
          const side = sideOf(template, layout, section)
          const row = rows.find((items) => items.includes(section))!
          const column = side === 'left' || side === 'right'
          const [before] = sections.slice(0, sections.indexOf(section)).filter((item) => sideOf(template, layout, item) === side).slice(-1)
          return (
            <li key={section.id} className={open === section.id ? 'is-open' : ''}>
              <div className="section-row">
                <button type="button" className="section-name" aria-expanded={open === section.id} onClick={() => onOpen(open === section.id ? '' : section.id)}>{section.name}</button>
                <button type="button" className="mini" title="Move up" aria-label={`Move ${section.name} up`} disabled={!stepFor(template, doc, section.id, -1)} onClick={() => actions.move(section.id, -1)}><Icon name="chevron" size={13} style={{ transform: 'rotate(180deg)' }} /></button>
                <button type="button" className="mini" title="Move down" aria-label={`Move ${section.name} down`} disabled={!stepFor(template, doc, section.id, 1)} onClick={() => actions.move(section.id, 1)}><Icon name="chevron" size={13} /></button>
                <button type="button" className="mini" title="Duplicate" aria-label={`Duplicate ${section.name}`} onClick={() => actions.copy(section.id)}><Icon name="plus" size={13} /></button>
                <button type="button" className="mini" title="Remove" aria-label={`Remove ${section.name}`} onClick={() => actions.remove(section.id)}><Icon name="close" size={13} /></button>
              </div>
              {open === section.id ? (
                <div className="section-more">
                  <Segmented label="Where it sits" value={side} options={[['top', 'Top'], ['left', 'Left'], ['right', 'Right'], ['foot', 'Foot']]} onChange={(at) => actions.place(section.id, { side: at as SectionSide })} />
                  {!column && before && !section.beside ? <button type="button" className="ghost wide" onClick={() => actions.place(section.id, { next: before.id, as: 'beside' })}>Put it beside {before.name.toLowerCase()}</button> : null}
                  {section.beside ? <button type="button" className="ghost wide" onClick={() => actions.place(section.id, { next: row[0].id, as: 'after' })}>Give it a row of its own</button> : null}
                  {column ? <NumberControl label="Width" unit="%" min={15} max={66} value={Math.round(section.w ?? SIDE_WIDTH)} base={SIDE_WIDTH} onChange={(w) => row.concat(rowsOf(template, layout, side).flat()).forEach((item) => actions.patch(item.id, { w }))} />
                    : <NumberControl label="Height" unit="%" min={6} max={100} value={Math.round(row[0].h)} base={20} onChange={(h) => actions.patch(row[0].id, { h })} />}
                  <ColourPicker label="Colour behind it" value={section.fill} onChange={(fill) => actions.patch(section.id, { fill })} />
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>
      {blank && only && Math.round(total) !== 100 ? <button type="button" className="ghost wide" onClick={actions.fill}>{total > 100 ? 'Fit them to the page' : 'Stretch them to fill the page'}</button> : null}
    </div>
  )
}
