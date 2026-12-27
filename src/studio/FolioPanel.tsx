import { ColourPicker } from '../components/BrandPickers'
import { NumberControl } from '../components/NumberControl'
import { Segmented } from '../components/ui'
import type { FolioSpot, FolioStyle, StudioDoc } from '../types'

export type FolioScope = 'page' | 'all' | 'after' | 'before'
export type FolioChange = { folio?: Partial<FolioStyle>; show?: boolean; copy?: Record<string, string> }

const SPOTS: [FolioSpot, string][] = [['top-left', 'Top left'], ['top-centre', 'Top centre'], ['top-right', 'Top right'], ['bottom-left', 'Foot left'], ['bottom-centre', 'Foot centre'], ['bottom-right', 'Foot right']]

function Spots({ label, value, onChange }: { label: string; value: FolioSpot; onChange: (at: FolioSpot) => void }) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="spot-grid">
        {SPOTS.map(([id, text]) => <button key={id} type="button" className={value === id ? 'is-on' : ''} aria-pressed={value === id} onClick={() => onChange(id)}>{text}</button>)}
      </div>
    </div>
  )
}

/** Where the page number and company name go, how they look, and which pages change. */
export function FolioPanel({ doc, page, pages, shown, scope, onScope, onChange, onMatch }: {
  doc: StudioDoc
  page: number
  pages: number
  shown: boolean
  scope: FolioScope
  onScope: (scope: FolioScope) => void
  onChange: (change: FolioChange) => void
  onMatch: () => void
}) {
  const look = doc.layout.folio ?? {}
  const set = (folio: Partial<FolioStyle>) => onChange({ folio, show: true })
  const reach = { page: `page ${page}`, all: `all ${pages} pages`, after: `pages ${page} to ${pages}`, before: `pages 1 to ${page}` }[scope]
  const toggle = (label: string, key: 'name' | 'section' | 'number') => {
    const on = shown && look[key] !== false
    return <button type="button" className={on ? 'is-on' : ''} aria-pressed={on} onClick={() => (shown ? set({ [key]: !on }) : onChange({ folio: { name: false, section: false, number: false, [key]: true }, show: true }))}>{label}</button>
  }
  return (
    <div className="panel-block folio-panel">
      <h3>Page number and company name</h3>
      {pages > 1 ? (
        <>
          <Segmented label="Changes apply to" value={scope} options={[['page', 'This page'], ['all', 'All pages'], ['after', 'This page and after'], ['before', 'This page and before']]} onChange={(v) => onScope(v as FolioScope)} />
          <p className="hint">Changes here reach {reach}.</p>
          {scope !== 'page' ? <button type="button" className="ghost wide" onClick={onMatch}>Make {reach} match this one</button> : null}
        </>
      ) : null}
      <div className="field">
        <span className="label">Show</span>
        <div className="segmented">
          {toggle('Company name', 'name')}
          {toggle('Section', 'section')}
          {toggle('Page number', 'number')}
        </div>
      </div>
      <div className="reset-group">
        <button type="button" disabled={shown && look.name !== false && look.section !== false && look.number !== false} onClick={() => set({ name: true, section: true, number: true })}>Turn it all on</button>
        <button type="button" disabled={!shown} onClick={() => onChange({ show: false })}>Turn it all off</button>
      </div>
      {shown ? (
        <>
          {look.name !== false ? <Spots label="Company name" value={look.nameAt ?? 'top-left'} onChange={(nameAt) => set({ nameAt })} /> : null}
          {look.number !== false || look.section !== false ? <Spots label="Section and page number" value={look.numberAt ?? 'top-right'} onChange={(numberAt) => set({ numberAt })} /> : null}
          {look.number !== false ? <Segmented label="Number style" value={look.format ?? '01 / 12'} options={[['01 / 12', '01 / 12'], ['01', '01'], ['1', '1'], ['Page 1', 'Page 1']]} onChange={(v) => set({ format: v as FolioStyle['format'] })} /> : null}
          <ColourPicker label="Colour of the words" value={look.colour} onChange={(colour) => set({ colour })} />
          <ColourPicker label="Colour behind the words" value={look.fill} onChange={(fill) => set({ fill })} />
          {look.fill ? null : <p className="hint">If a photo sits behind the words, a colour behind them keeps them easy to read.</p>}
          <NumberControl label="Type size" min={8} max={24} value={look.size ?? 11} base={11} onChange={(size) => set({ size })} />
          <NumberControl label="Distance from the edge" unit="%" min={40} max={260} step={10} value={look.inset ?? 100} base={100} onChange={(inset) => set({ inset })} />
          <div className="field">
            <label htmlFor="folio-name">Company name</label>
            <input id="folio-name" type="text" value={doc.copy.folio ?? ''} onChange={(event) => onChange({ copy: { folio: event.target.value } })} />
          </div>
          <div className="field">
            <label htmlFor="folio-section">Section</label>
            <input id="folio-section" type="text" value={doc.copy.section ?? ''} onChange={(event) => onChange({ copy: { section: event.target.value } })} />
          </div>
        </>
      ) : <p className="hint">Nothing shows on this page yet. Press one above, or turn it all on.</p>}
    </div>
  )
}
