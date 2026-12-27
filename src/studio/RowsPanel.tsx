import { Icon } from '../components/Icon'
import type { PageList } from '../lib/lists'
import type { StudioDoc } from '../types'

/** One list on the page, with every entry in order and buttons to add, move, remove and lead. */
export function RowList({ list, onDoc }: { list: PageList; onDoc: (update: (doc: StudioDoc) => StudioDoc) => void }) {
  const count = list.names.length
  return (
    <section className="row-list" data-list={list.id}>
      <header>
        <span className="label">{list.title}</span>
        <b>{count}</b>
      </header>
      <ol>
        {list.names.map((name, i) => {
          const say = `${list.one} ${i + 1}`
          return (
            <li key={i} className={list.lead === i ? 'is-lead' : ''}>
              <span title={name}>{name || `${list.one[0].toUpperCase()}${list.one.slice(1)} ${i + 1}`}</span>
              {list.setLead ? (
                <button type="button" aria-pressed={list.lead === i} className={list.lead === i ? 'is-on' : ''} title={list.lead === i ? 'In the lead' : `Make ${say} the lead`} aria-label={`Make ${say} the lead`} onClick={() => onDoc((doc) => list.setLead!(doc, i))}>Lead</button>
              ) : null}
              <button type="button" className="mini" title="Move up" aria-label={`Move ${say} up`} disabled={i === 0} onClick={() => onDoc((doc) => list.move(doc, i, i - 1))}><Icon name="chevron" size={13} style={{ transform: 'rotate(180deg)' }} /></button>
              <button type="button" className="mini" title="Move down" aria-label={`Move ${say} down`} disabled={i === count - 1} onClick={() => onDoc((doc) => list.move(doc, i, i + 1))}><Icon name="chevron" size={13} /></button>
              <button type="button" className="mini" title="Remove" aria-label={`Remove ${say}`} disabled={count <= list.min} onClick={() => onDoc((doc) => list.remove(doc, i))}><Icon name="close" size={13} /></button>
            </li>
          )
        })}
      </ol>
      <button type="button" className="ghost wide" disabled={count >= list.max} onClick={() => onDoc(list.add)}>{count >= list.max ? `${list.max} is the most that fits` : `Add a ${list.one}`}</button>
    </section>
  )
}

export function RowsPanel({ lists, onDoc }: { lists: PageList[]; onDoc: (update: (doc: StudioDoc) => StudioDoc) => void }) {
  if (lists.length === 0) return null
  return (
    <div className="panel-block">
      <h3>Rows and columns</h3>
      <p className="hint">Add as many as you need. The page shares the space between them and sizes the type to fit.</p>
      {lists.map((list) => <RowList key={list.id} list={list} onDoc={onDoc} />)}
    </div>
  )
}
