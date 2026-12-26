import { useState } from 'react'
import { Motif, MOTIFS } from '../components/Motif'
import { Accordion } from '../components/ui'
import { Widget, WIDGETS } from '../components/Widgets'
import { BRAND_ICONS } from '../data/brandIcons'
import type { Block, BlockKind } from '../types'

export type AddWhat = { kind: BlockKind; block?: Partial<Block>; text?: string }

const COPY: [string, string, string][] = [
  ['Title', 'h-56', 'A clear title'],
  ['Heading', 'h-32', 'A heading'],
  ['Opening line', 'read-24', 'One line that opens the page.'],
  ['Text', 'read-18', 'Everyday reading. Say one thing plainly, then stop.'],
  ['Small print', 'label-16', 'Drawing, not a survey plan.'],
  ['Figure', 'fig-96', '112'],
]

/** Everything that can be added to the page in view. */
export function AddPanel({ onAdd }: { onAdd: (what: AddWhat) => void }) {
  const [open, setOpen] = useState('Brand shapes')
  const part = (name: string, children: React.ReactNode) => (
    <Accordion title={name} open={open === name} onToggle={() => setOpen(open === name ? '' : name)}>{children}</Accordion>
  )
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
      {part('Brand shapes', (['Window', 'Building', 'Land', 'Pattern'] as const).map((group) => (
        <div key={group} className="add-group">
          <h4>{group}</h4>
          <div className="add-tiles">
            {MOTIFS.filter((motif) => motif.group === group).map((motif) => (
              <button key={motif.id} type="button" title={motif.about} onClick={() => onAdd({ kind: 'motif', block: { motif: motif.id } })}>
                <span><Motif id={motif.id} w={76} h={60} main="#A9BDFF" rest="#C6CCD4" accent="#2450E0" /></span>
                {motif.label}
              </button>
            ))}
          </div>
        </div>
      )))}
      {part('Charts, tables and lists', (['Charts', 'Time', 'Lists and tables'] as const).map((group) => (
        <div key={group} className="add-group">
          <h4>{group}</h4>
          <div className="add-tiles">
            {WIDGETS.filter((item) => item.group === group).map((item) => (
              <button key={item.id} type="button" title={item.hint} onClick={() => onAdd({ kind: 'data', block: { data: item.id }, text: item.sample })}>
                <span className="widget-tile"><i><Widget id={item.id} text={item.sample} w={420} h={330} surface="white" on="#FFFFFF" label={20} floor={17} lead={0} /></i></span>
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )))}
      {part('Icons', (
        <div className="shape-tiles">
          {BRAND_ICONS.map((icon) => (
            <button key={icon.id} type="button" title={icon.label} aria-label={icon.label} onClick={() => onAdd({ kind: 'icon', block: { icon: icon.id } })}>
              <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d={icon.d} /></svg>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
