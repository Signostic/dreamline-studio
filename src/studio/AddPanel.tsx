import { useState } from 'react'
import { BrandIcon } from '../components/BrandIcon'
import { Alive } from '../components/Alive'
import { Motif, MOTIF_GROUPS, MOTIFS, type MotifGroup } from '../components/Motif'
import { Accordion } from '../components/ui'
import { Widget, WIDGET_GROUPS, WIDGETS } from '../components/Widgets'
import { BRAND_ICONS } from '../data/brandIcons'
import type { Block, BlockKind } from '../types'

export type AddWhat = { kind: BlockKind; block?: Partial<Block>; text?: string; /** Fill the page, behind everything. */ back?: boolean }

const COPY: [string, string, string][] = [
  ['Title', 'h-56', 'A clear title'],
  ['Heading', 'h-32', 'A heading'],
  ['Opening line', 'read-24', 'One line that opens the page.'],
  ['Text', 'read-18', 'Everyday reading. Say one thing plainly, then stop.'],
  ['Small print', 'label-16', 'Drawing, not a survey plan.'],
  ['Figure', 'fig-96', '112'],
]

/** The picture on a button. The ones that move play under the pointer. */
const tile = (moves: boolean, art: React.ReactNode, className?: string) => <span className={className}>{moves ? <Alive>{art}</Alive> : art}</span>

/** Everything that can be added to the page in view. */
export function AddPanel({ onAdd, components }: { onAdd: (what: AddWhat) => void; components: React.ReactNode }) {
  const [open, setOpen] = useState('Components')
  const [find, setFind] = useState('')
  const part = (name: string, children: React.ReactNode) => (
    <Accordion title={name} open={open === name} onToggle={() => setOpen(open === name ? '' : name)}>{children}</Accordion>
  )
  const word = find.trim().toLowerCase()
  const shapes = (group: MotifGroup, back: boolean) => {
    const list = MOTIFS.filter((motif) => motif.group === group && (back ? motif.tile || /ackgrounds$/.test(group) : !word || `${motif.label} ${motif.about} ${group}`.toLowerCase().includes(word)))
    if (!list.length) return null
    return (
      <div key={group} className="add-group">
        <h4>{group}</h4>
        <div className="add-tiles">
          {list.map((motif) => (
            <button key={motif.id} type="button" title={motif.about} onClick={() => onAdd({ kind: 'motif', block: { motif: motif.id }, back })}>
              {tile(group === 'Moving backgrounds', <Motif id={motif.id} w={76} h={60} main="#A9BDFF" rest="#C6CCD4" accent={group === 'Moving backgrounds' ? '#C93312' : '#2450E0'} />)}
              {motif.label}
            </button>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className="panel-block add-panel">
      <h3>Add to this page</h3>
      <div className="reset-group three">
        <button type="button" onClick={() => onAdd({ kind: 'text' })}>Copy</button>
        <button type="button" onClick={() => onAdd({ kind: 'photo' })}>Photo</button>
        <button type="button" onClick={() => onAdd({ kind: 'panel' })}>Panel</button>
        <button type="button" onClick={() => onAdd({ kind: 'line' })}>Line</button>
        <button type="button" onClick={() => onAdd({ kind: 'logo' })}>Logo</button>
        <button type="button" onClick={() => onAdd({ kind: 'qr' })}>QR code</button>
      </div>
      {part('Components', components)}
      {part('Copy styles', (
        <div className="copy-tiles">
          {COPY.map(([label, style, text]) => (
            <button key={label} type="button" onClick={() => onAdd({ kind: 'text', block: { style }, text })}>
              <span className={/^(h|fig)/.test(style) ? 't-title' : 't-body'}>{label}</span>
              <small>{style.startsWith('h') || style.startsWith('fig') ? 'Red Hat Display' : 'Hanken Grotesk'}</small>
            </button>
          ))}
        </div>
      ))}
      {part('Drawings and brand shapes', (
        <>
          <input type="search" className="tile-search" value={find} placeholder="Find a drawing, such as crane or timber" aria-label="Find a drawing" onChange={(e) => setFind(e.target.value)} />
          {MOTIF_GROUPS.filter((group) => !/ackgrounds$/.test(group)).map((group) => shapes(group, false))}
        </>
      ))}
      {part('Backgrounds and patterns', (
        <>
          <p className="hint">These fill the page behind everything else. Pick one, then change its colours, its strength and how close the pattern sits. The moving ones play here under the pointer, and on the page once it is animated.</p>
          {shapes('Moving backgrounds', true)}
          {shapes('Backgrounds', true)}
          {shapes('Land', true)}
        </>
      ))}
      {part('Charts, tables and lists', WIDGET_GROUPS.map((group) => (
        <div key={group} className="add-group">
          <h4>{group}</h4>
          <div className="add-tiles">
            {WIDGETS.filter((item) => item.group === group).map((item) => (
              <button key={item.id} type="button" title={item.hint} onClick={() => onAdd({ kind: 'data', block: { data: item.id }, text: item.sample })}>
                {tile(group === 'Moving words and dials', <i><Widget id={item.id} text={item.sample} w={420} h={330} surface="white" on="#FFFFFF" label={20} floor={17} lead={0} /></i>, 'widget-tile')}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )))}
      {part('Icons', (
        <div className="add-tiles icons">
          {BRAND_ICONS.map((icon) => (
            <button key={icon.id} type="button" onClick={() => onAdd({ kind: 'icon', block: { icon: icon.id } })}>
              <span><BrandIcon id={icon.id} size={28} /></span>
              {icon.label}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
