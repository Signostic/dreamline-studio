import { ColourPicker, TypePicker } from '../components/BrandPickers'
import { BrandIcon } from '../components/BrandIcon'
import { Motif, MOTIF_GROUPS, MOTIFS, motifById, PHOTO_SHAPES, photoClip } from '../components/Motif'
import { NumberControl } from '../components/NumberControl'
import { FitTo } from './FitTo'
import { Segmented } from '../components/ui'
import { WIDGET_GROUPS, WIDGETS, widgetById } from '../components/Widgets'
import { BRAND_ICONS } from '../data/brandIcons'
import { colourHex, contrast, isHeadingFont, typeStyle } from '../data/brandKit'
import { KIND_LABELS, panelHex } from '../lib/blocks'
import type { Order, Side } from '../lib/blockActions'
import { ground } from '../lib/brand'
import { capLead, leadRange } from '../lib/leads'
import { overPhoto, qrColours, qrTrouble } from '../lib/qrLook'
import type { Block, SizeSpec, StudioDoc } from '../types'

const PANELS: [string, string][] = [['quiet', 'Quiet'], ['soft', 'Soft cobalt'], ['plain', 'White'], ['lead', 'Lead'], ['dark', 'Dark'], ['urgent', 'Accent']]
const SIDES: [Side, string][] = [['left', 'Left'], ['centre', 'Centre'], ['right', 'Right'], ['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']]

export type BlockActions = {
  patch: (partial: Partial<Block>) => void
  copy: (key: string, value: string) => void
  duplicate: () => void
  remove: () => void
  reset: () => void
  order: (order: Order) => void
  align: (side: Side) => void
  note: () => void
}

/** The accent that stays clear enough to scan here. */
const qrAccent = (on: string) => ['coral', 'lamp', 'cobalt'].find((id) => contrast(colourHex(id), on) >= 4.5)

/** Which floor, lot or row leads. It can never go past the number there are. */
function LeadControl({ block, text, onChange }: { block: Block; text: string; onChange: (lead: number) => void }) {
  const range = leadRange(block, text)
  if (!range) return null
  if (range.toggle) return <Segmented label={range.label} value={block.lead ? 'on' : 'off'} options={[['off', 'None'], ['on', 'One']]} onChange={(v) => onChange(v === 'on' ? 1 : 0)} />
  return (
    <>
      <NumberControl label={range.label} unit={`of ${range.max}`} min={0} max={range.max} value={Math.min(block.lead ?? 0, range.max)} base={0} onChange={onChange} />
      {!block.lead ? <p className="hint">0 lets the layout choose.</p> : null}
    </>
  )
}

/** Settings for whatever is selected on the page. */
export function BlockInspector({ blocks, all, doc, size, actions }: { blocks: Block[]; /** Every part of the page. */ all: Block[]; doc: StudioDoc; size: SizeSpec; actions: BlockActions }) {
  const block = blocks[0]
  if (!block) return null
  const one = blocks.length === 1
  const same = blocks.every((item) => item.kind === block.kind)
  const behind = panelHex(block.fill, doc.surface) || block.on || ground(doc.surface)
  const { patch } = actions
  const page = block.on || ground(doc.surface)
  const trouble = block.kind === 'qr' ? qrTrouble(qrColours(block, page), overPhoto(block, all)) : undefined
  const style = typeStyle(block.style)
  const px = (n: number, of: number) => Math.round((n / 100) * of)
  return (
    <section className="panel-block block-inspector">
      <div className="panel-title">
        <h3>{one ? KIND_LABELS[block.kind] : `${blocks.length} parts selected`}</h3>
        <button type="button" className="text-button" onClick={() => patch({ locked: !block.locked })}>{block.locked ? 'Unlock' : 'Lock'}</button>
      </div>

      {same && block.kind === 'text' ? (
        <>
          {one && block.key ? (
            <div className="field">
              <label htmlFor="block-text">Words</label>
              <textarea id="block-text" value={doc.copy[block.key] ?? ''} rows={3} onChange={(e) => actions.copy(block.key!, e.target.value)} />
            </div>
          ) : null}
          <TypePicker value={block.style} size={size} onChange={(id) => patch({ style: id })} />
          <Segmented
            label="Weight"
            value={String(block.weight ?? style?.weight ?? 400)}
            options={isHeadingFont(style?.family ?? 'reading') ? [['500', 'Medium'], ['700', 'Bold']] : [['400', 'Regular'], ['600', 'Semibold'], ['700', 'Bold']]}
            onChange={(v) => patch({ weight: Number(v) })}
          />
          <Segmented label="Line up words" value={block.align ?? 'left'} options={[['left', 'Left'], ['centre', 'Centre'], ['right', 'Right']]} onChange={(v) => patch({ align: v as Block['align'] })} />
          <Segmented label="Sit in the box" value={block.valign ?? 'top'} options={[['top', 'Top'], ['centre', 'Middle'], ['bottom', 'Bottom']]} onChange={(v) => patch({ valign: v as Block['valign'] })} />
          <ColourPicker label="Colour" words on={behind} value={block.colour === 'auto-lead' ? undefined : block.colour} onChange={(colour) => patch({ colour })} />
          <ColourPicker label="Ground behind the words" auto="None" value={block.fill} onChange={(fill) => patch({ fill })} />
        </>
      ) : null}

      {same && block.kind === 'photo' ? (
        <>
          <div className="field">
            <span className="label">Frame</span>
            <div className="shape-tiles">
              {PHOTO_SHAPES.map((shape) => (
                <button key={shape.id} type="button" title={shape.label} aria-label={shape.label} aria-pressed={(block.shape ?? 'square') === shape.id} className={(block.shape ?? 'square') === shape.id ? 'is-on' : ''} onClick={() => patch({ shape: shape.id })}>
                  <i style={{ width: 44, height: 40, clipPath: photoClip(shape.id, 44, 40) }} />
                </button>
              ))}
            </div>
          </div>
          <Segmented label="Look" value={block.treatment ?? 'original'} options={[['original', 'Full colour'], ['duotone', 'Cobalt'], ['monochrome', 'Grey']]} onChange={(v) => patch({ treatment: v as Block['treatment'] })} />
          <Segmented label="Facing" value={block.mirror ? 'on' : 'off'} options={[['off', 'As taken'], ['on', 'Turned']]} onChange={(v) => patch({ mirror: v === 'on' })} />
          <p className="hint">Double-click the photo on the page to move the crop. Turn photos with care: signs and real buildings should read the right way.</p>
        </>
      ) : null}

      {same && block.kind === 'panel' ? (
        <>
          <Segmented label="Job" value={block.fill ?? ''} options={PANELS} onChange={(fill) => patch({ fill })} />
          <ColourPicker label="Exact colour" auto="By job" value={colourHex(block.fill) ? block.fill : undefined} onChange={(fill) => patch({ fill: fill ?? 'quiet' })} />
        </>
      ) : null}

      {same && block.kind === 'motif' ? (
        <>
          <div className="field">
            <span className="label">Shape</span>
            <select value={block.motif} aria-label="Shape" onChange={(e) => patch({ motif: e.target.value, count: undefined, lead: 0, extra: undefined })}>
              {MOTIF_GROUPS.map((group) => (
                <optgroup key={group} label={group}>
                  {MOTIFS.filter((motif) => motif.group === group).map((motif) => <option key={motif.id} value={motif.id}>{motif.label}</option>)}
                </optgroup>
              ))}
            </select>
            <p className="hint">{motifById(block.motif).about}.</p>
            <div className="shape-tiles">
              {MOTIFS.filter((motif) => motif.group === motifById(block.motif).group).map((motif) => (
                <button key={motif.id} type="button" title={`${motif.label}. ${motif.about}`} aria-label={motif.label} aria-pressed={block.motif === motif.id} className={block.motif === motif.id ? 'is-on' : ''} onClick={() => patch({ motif: motif.id, count: undefined, lead: 0, extra: undefined })}>
                  <Motif id={motif.id} w={44} h={40} main="#A9BDFF" rest="#C6CCD4" accent="#2450E0" />
                </button>
              ))}
            </div>
          </div>
          <div className="reset-group">
            {motifById(block.motif).mix ? <button type="button" onClick={() => patch({ seed: ((block.seed ?? 0) + 1) % 100 })}>Shuffle</button> : null}
            {motifById(block.motif).mix && block.seed ? <button type="button" onClick={() => patch({ seed: undefined })}>First version</button> : null}
            <button type="button" onClick={() => patch({ x: 0, y: 0, w: 100, h: 100 })}>Fill the page</button>
            <button type="button" onClick={() => actions.order('back')}>Send behind</button>
          </div>
          {motifById(block.motif).count ? (
            <NumberControl label={motifById(block.motif).counts ?? 'How many'} min={motifById(block.motif).count![0]} max={motifById(block.motif).count![2]} value={block.count ?? motifById(block.motif).count![1]} base={motifById(block.motif).count![1]} onChange={(count) => patch({ count, lead: capLead(block.lead, leadRange({ ...block, count })) })} />
          ) : null}
          {motifById(block.motif).extra ? <NumberControl label={motifById(block.motif).extra!} min={0} max={12} value={block.extra ?? 0} base={0} onChange={(extra) => patch({ extra })} /> : null}
          <NumberControl label="Strength" unit="%" min={5} max={100} value={block.fade ?? 100} base={100} onChange={(fade) => patch({ fade })} />
          <LeadControl block={block} text="" onChange={(lead) => patch({ lead })} />
          <Segmented label="Facing" value={block.mirror ? 'on' : 'off'} options={[['off', 'Right'], ['on', 'Left']]} onChange={(v) => patch({ mirror: v === 'on' })} />
          <ColourPicker label="Main colour" value={block.colour} onChange={(colour) => patch({ colour })} />
          <ColourPicker label="Second colour" value={block.second} onChange={(second) => patch({ second })} />
          <ColourPicker label="Lead colour" value={block.third} onChange={(third) => patch({ third })} />
        </>
      ) : null}

      {same && block.kind === 'icon' ? (
        <>
          <div className="field">
            <span className="label">Icon</span>
            <div className="add-tiles icons">
              {BRAND_ICONS.map((icon) => (
                <button key={icon.id} type="button" aria-pressed={block.icon === icon.id} className={block.icon === icon.id ? 'is-on' : ''} onClick={() => patch({ icon: icon.id })}>
                  <span><BrandIcon id={icon.id} size={28} /></span>
                  {icon.label}
                </button>
              ))}
            </div>
          </div>
          <ColourPicker label="Colour" words on={behind} value={block.colour} onChange={(colour) => patch({ colour })} />
        </>
      ) : null}

      {same && block.kind === 'data' ? (
        <>
          <div className="field">
            <label htmlFor="block-data">Show it as</label>
            <select id="block-data" value={block.data} onChange={(e) => patch({ data: e.target.value })}>
              {WIDGET_GROUPS.map((group) => (
                <optgroup key={group} label={group}>
                  {WIDGETS.filter((item) => item.group === group).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                </optgroup>
              ))}
            </select>
          </div>
          {one && block.key ? (
            <div className="field">
              <label htmlFor="block-rows">Data</label>
              <textarea id="block-rows" rows={5} value={doc.copy[block.key] ?? ''} onChange={(e) => actions.copy(block.key!, e.target.value)} />
              <p className="hint">{widgetById(block.data).hint}.</p>
              <button type="button" className="text-button" onClick={() => actions.copy(block.key!, widgetById(block.data).sample)}>Use the sample for this kind</button>
            </div>
          ) : null}
          <LeadControl block={block} text={doc.copy[block.key ?? ''] ?? ''} onChange={(lead) => patch({ lead })} />
          <ColourPicker label="Lead colour" value={block.colour} onChange={(colour) => patch({ colour })} />
          <ColourPicker label="Quiet colour" value={block.second} onChange={(second) => patch({ second })} />
        </>
      ) : null}

      {same && block.kind === 'line' ? <ColourPicker label="Colour" value={block.colour} onChange={(colour) => patch({ colour })} /> : null}

      {same && block.kind === 'qr' && one && block.key ? (
        <div className="field">
          <label htmlFor="block-link">Link</label>
          <input id="block-link" type="text" value={doc.copy[block.key] ?? ''} onChange={(e) => actions.copy(block.key!, e.target.value)} />
          <p className="hint">Scan it with a phone before you print it. Keep it at least 20 mm wide.</p>
        </div>
      ) : null}
      {same && block.kind === 'qr' ? (
        <>
          <div className="reset-group">
            <button type="button" onClick={() => patch({ third: 'none', colour: undefined, second: qrAccent(page) })}>Match the page</button>
            <button type="button" onClick={() => patch({ third: undefined, colour: undefined, second: undefined })}>Plain black and white</button>
          </div>
          <ColourPicker label="Code" value={block.colour} onChange={(colour) => patch({ colour })} />
          <ColourPicker label="Corner squares" auto="As the code" value={block.second} onChange={(second) => patch({ second })} />
          <Segmented label="Behind it" value={block.third === 'none' ? 'clear' : 'colour'} options={[['clear', 'Show the page'], ['colour', 'A colour']]} onChange={(v) => patch({ third: v === 'clear' ? 'none' : undefined })} />
          {block.third === 'none' ? null : <ColourPicker label="Ground" auto="White" value={block.third} onChange={(third) => patch({ third })} />}
          {trouble ? <p className="warn">{trouble.message}</p> : <p className="hint">These colours are clear enough to scan.</p>}
        </>
      ) : null}

      <div className="field">
        <span className="label">{one ? 'Line up with the page' : 'Line up with each other'}</span>
        <div className="segmented">{SIDES.map(([side, label]) => <button key={side} type="button" onClick={() => actions.align(side)}>{label}</button>)}</div>
      </div>
      {one && !block.locked && block.kind !== 'line' ? <FitTo block={block} size={size} onFit={patch} /> : null}
      {one ? (
        <div className="box-grid">
          {([['Across', 'x', size.width], ['Down', 'y', size.height], ['Width', 'w', size.width], ['Height', 'h', size.height]] as const).map(([label, key, of]) => (
            <label key={key} className="field">
              <span className="label">{label}, px</span>
              <input type="number" aria-label={label} value={px(block[key], of)} onChange={(e) => { if (e.target.value !== '') patch({ [key]: (Number(e.target.value) / of) * 100 }) }} />
            </label>
          ))}
        </div>
      ) : null}
      <div className="reset-group">
        <button type="button" onClick={() => actions.order('front')}>Bring to front</button>
        <button type="button" onClick={() => actions.order('back')}>Send to back</button>
        <button type="button" onClick={actions.duplicate}>Duplicate</button>
        <button type="button" onClick={() => patch({ hidden: !block.hidden })}>{block.hidden ? 'Show' : 'Hide'}</button>
        <button type="button" onClick={actions.note}>Leave a note</button>
        <button type="button" disabled={block.added} onClick={actions.reset}>Reset</button>
      </div>
      <button type="button" className="text-button is-danger" onClick={actions.remove}>Remove from the page</button>
    </section>
  )
}
