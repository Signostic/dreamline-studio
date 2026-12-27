import { useState } from 'react'
import { Segmented } from '../components/ui'
import { EASES } from '../lib/easing'
import { CUTS, DIRS, EFFECT_GROUPS, EFFECT_LIST, effectSpec, isEndless, KEEPS, LEAVES, LENGTHS, LOOK_GROUPS, LOOKS, ROLLS, lookSpec, ORDERS } from '../lib/motion'
import type { PartInfo } from '../lib/scene'
import type { Motion, MotionBy, PartMotion } from '../types'
import { EaseCurve, MotionTile } from './MotionTile'

const SPLITS: Record<MotionBy, string> = { letter: 'Letter by letter', word: 'Word by word', line: 'Line by line', piece: 'Piece by piece', part: 'All together' }

function EasePicker({ label, value, standard, onChange }: { label: string; value: string | undefined; standard: string; onChange: (id: string | undefined) => void }) {
  const [open, setOpen] = useState(false)
  const chosen = EASES.find((ease) => ease.id === value)
  return (
    <div className="field">
      <span className="label">{label}</span>
      <button type="button" className="ease-now" aria-expanded={open} onClick={() => setOpen(!open)}>
        <EaseCurve id={value ?? 'settle'} />
        <span><strong>{chosen?.label ?? standard}</strong>{chosen?.about ?? 'Uses the easing that suits each movement'}</span>
      </button>
      {open ? (
        <div className="ease-list">
          <button type="button" className={`wide${value ? '' : ' is-on'}`} aria-pressed={!value} onClick={() => onChange(undefined)}>{standard}</button>
          {(['Smooth', 'Sharp', 'Playful', 'Mechanical'] as const).map((group) => (
            <div key={group} className="ease-group">
              <span className="label">{group}</span>
              <div>
                {EASES.filter((ease) => ease.group === group).map((ease) => (
                  <button key={ease.id} type="button" title={ease.about} className={value === ease.id ? 'is-on' : ''} aria-pressed={value === ease.id} onClick={() => onChange(ease.id)}>
                    <EaseCurve id={ease.id} />
                    {ease.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function Choice({ id, label, value, first, options, onChange }: { id: string; label: string; value: string | undefined; first?: string; options: [string, string][]; onChange: (value: string | undefined) => void }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value ?? ''} onChange={(event) => onChange(event.target.value || undefined)}>
        {first ? <option value="">{first}</option> : null}
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </div>
  )
}

function Range({ id, label, hint, value, min, max, step, onChange }: { id: string; label: string; hint: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      <p className="hint">{hint}</p>
    </div>
  )
}

export function MotionPanel({ motion, rolls, parts, aimed, pageCount, movingCount, busy, onAim, onMotion, onAll, onPlay, onSave, onStop }: {
  motion: Motion | undefined
  /** The page has figures, bars, rows or columns that can take turns in the lead. */
  rolls: boolean
  /** Everything on the page that can move by itself. */
  parts: PartInfo[]
  /** The parts being changed. Empty means the whole page. */
  aimed: string[]
  pageCount: number
  movingCount: number
  busy: boolean
  onAim: (ids: string[]) => void
  onMotion: (on: boolean, motion?: Motion) => void
  onAll: (what: 'same' | 'own' | 'still') => void
  onPlay: (what: 'page' | 'all') => void
  onSave: (kind: 'mp4' | 'gif' | 'web', what: 'page' | 'all') => void
  onStop: () => void
}) {
  const [query, setQuery] = useState('')
  const chosen = parts.filter((part) => aimed.includes(part.id))
  const patch = (partial: Partial<Motion>) => { if (motion) onMotion(true, { ...motion, ...partial }) }
  const patchParts = (partial: Partial<PartMotion>) => {
    const next = { ...motion!.parts }
    for (const part of chosen) next[part.id] = { ...next[part.id], ...partial }
    patch({ parts: next })
  }
  const wanted = query.trim().toLowerCase()
  const matches = (item: { label: string; about: string; group: string }) => `${item.label} ${item.about} ${item.group}`.toLowerCase().includes(wanted)

  const save = (
    <>
      <h3>Send it out</h3>
      <div className="reset-group">
        <button type="button" className="is-primary" disabled={busy} onClick={() => onSave('mp4', 'page')}>Video, MP4</button>
        <button type="button" disabled={busy} onClick={() => onSave('gif', 'page')}>Email picture, GIF</button>
        <button type="button" disabled={busy} onClick={() => onSave('web', 'page')}>Web page, HTML</button>
      </div>
      {pageCount > 1 ? (
        <>
          <span className="label">All {pageCount} pages</span>
          <div className="reset-group">
            <button type="button" disabled={busy} onClick={() => onSave('web', 'all')}>One web page, HTML</button>
            <button type="button" disabled={busy} onClick={() => onSave('mp4', 'all')}>One video, MP4</button>
            <button type="button" onClick={() => onPlay('all')}>Play all pages</button>
          </div>
        </>
      ) : null}
      {busy ? <button type="button" className="ghost wide" onClick={onStop}>Stop</button> : null}
      <p className="hint">MP4 is for social apps. The GIF plays inside an email. The web page is one file to put online, and each page plays as people scroll to it. PDF, Word and PNG are always the finished, still page.</p>
    </>
  )

  if (!motion) {
    return (
      <div className="panel-block">
        <h3>Motion</h3>
        <Segmented label="This page" value="still" options={[['still', 'Still'], ['moving', 'Animated']]} onChange={(v) => { if (v === 'moving') { onMotion(true); onPlay('page') } }} />
        <p className="hint">This page is still. Choose Animated to bring it to life. The words, photos and layout stay the same.</p>
        {pageCount > 1 ? <button type="button" className="ghost wide" onClick={() => onAll('own')}>Animate all {pageCount} pages</button> : null}
        {movingCount > 0 ? save : null}
      </div>
    )
  }

  const first = chosen[0]
  const own = first ? motion.parts[first.id] : undefined
  const kinds = [...new Set(chosen.map((part) => part.kind))]
  const offered = EFFECT_LIST.filter((item) => kinds.every((kind) => (item.for as string[]).includes(kind)) && matches(item))
  const spec = effectSpec(own?.effect)
  const splits = (first?.kind === 'text' ? ['letter', 'word', 'line', 'part'] : ['piece', 'part']) as MotionBy[]
  const looks = LOOKS.filter(matches)
  const search = <input type="search" className="motion-search" aria-label="Search animations" placeholder="Search, for example drop or slow" value={query} onChange={(event) => setQuery(event.target.value)} />

  return (
    <div className="panel-block">
      <h3>Motion</h3>
      <Segmented label="This page" value="moving" options={[['still', 'Still'], ['moving', 'Animated']]} onChange={(v) => { if (v === 'still') onMotion(false) }} />
      <button type="button" className="solid wide" onClick={() => onPlay('page')}>Play this page</button>
      <div className="field">
        <label htmlFor="motion-part">What to animate</label>
        <select id="motion-part" value={chosen.length > 1 ? 'many' : (first?.id ?? '')} onChange={(event) => onAim(event.target.value ? [event.target.value] : [])}>
          <option value="">The whole page</option>
          {chosen.length > 1 ? <option value="many">{chosen.length} parts</option> : null}
          {parts.map((part) => <option key={part.id} value={part.id}>{part.label}{motion.parts[part.id] ? ', changed' : ''}</option>)}
        </select>
        <p className="hint">{first ? 'These settings are for this part only.' : 'Choose a part here, or click it on the page, to give it its own animation.'}</p>
      </div>

      {first ? (
        <>
          <h3>How it comes in</h3>
          {search}
          <button type="button" className={`ghost wide${own?.effect ? '' : ' is-on'}`} onClick={() => patchParts({ effect: undefined, by: undefined, dir: undefined, order: undefined })}>Same as the page</button>
          {EFFECT_GROUPS.map((group) => {
            const items = offered.filter((item) => item.group === group)
            return items.length ? (
              <div key={group} className="field">
                <span className="label">{group}</span>
                <div className="motion-tiles">
                  {items.map((item) => (
                    <MotionTile key={item.id} label={item.label} about={item.about} kind={kinds.length === 1 ? kinds[0] : 'motif'} number={item.id === 'count' || item.id === 'roll'} motion={{ look: 'settle', parts: { a: { ...own, shift: undefined, keep: undefined, leave: undefined, effect: item.id, by: own?.effect === item.id ? own.by : undefined } } }} on={own?.effect === item.id} onPick={() => { patchParts(own?.effect === item.id ? {} : { effect: item.id, by: undefined, dir: undefined, order: undefined }); onPlay('page') }} />
                  ))}
                </div>
              </div>
            ) : null
          })}
          {offered.length === 0 ? <p className="hint">No animations match that search.</p> : null}
          <h3>Fine tuning</h3>
          <EasePicker label="Easing" value={own?.ease} standard="Suits the movement" onChange={(ease) => { patchParts({ ease }); onPlay('page') }} />
          {spec?.dir ? <Choice id="part-dir" label="Direction" value={own?.dir ?? spec.dir} options={DIRS} onChange={(dir) => patchParts({ dir: dir as PartMotion['dir'] })} /> : null}
          {spec?.time && (spec.by !== 'part' || first.kind !== 'text') && spec.gap != null ? <Choice id="part-by" label="Moves" value={own?.by} first={`Usual, ${SPLITS[(first.kind === 'text' ? spec.by : spec.split) ?? 'part'].toLowerCase()}`} options={splits.map((id) => [id, SPLITS[id]])} onChange={(by) => patchParts({ by: by as MotionBy })} /> : null}
          {spec?.gap ? <Choice id="part-order" label="Order" value={own?.order ?? spec.order ?? 'first'} options={ORDERS} onChange={(order) => patchParts({ order: order as PartMotion['order'] })} /> : null}
          <Range id="part-time" label="How long it takes" min={30} max={300} step={10} value={own?.time ?? 100} hint={(own?.time ?? 100) === 100 ? 'Usual' : (own?.time ?? 100) > 100 ? `${((own?.time ?? 100) / 100).toFixed(1)} times as long` : `${own?.time}% of the usual time`} onChange={(time) => patchParts({ time: time === 100 ? undefined : time })} />
          {spec?.gap ? <Range id="part-gap" label="Wait between each" min={0} max={300} step={10} value={own?.gap ?? 100} hint={(own?.gap ?? 100) === 0 ? 'All at once' : (own?.gap ?? 100) === 100 ? 'Usual' : `${own?.gap}% of usual`} onChange={(gap) => patchParts({ gap: gap === 100 ? undefined : gap })} /> : null}
          <Range id="part-shift" label="Start earlier or later" min={-3} max={6} step={0.1} value={own?.shift ?? 0} hint={!own?.shift ? 'Starts with the page' : `${Math.abs(own.shift).toFixed(1)} seconds ${own.shift > 0 ? 'later' : 'earlier'}`} onChange={(shift) => patchParts({ shift: shift || undefined })} />
          <Choice id="part-keep" label="Once it is in place" value={own?.keep} first="Same as the page" options={KEEPS.filter((item) => !/^(zoom|pan)/.test(item.id) || first.kind === 'photo' || first.kind === 'motif').map((item) => [item.id, item.label])} onChange={(keep) => { patchParts({ keep }); onPlay('page') }} />
          <Choice id="part-leave" label="How it leaves" value={own?.leave} first="Same as the page" options={LEAVES.map((item) => [item.id, item.label])} onChange={(leave) => patchParts({ leave })} />
          {own ? <button type="button" className="ghost wide" onClick={() => patch({ parts: Object.fromEntries(Object.entries(motion.parts).filter(([id]) => !aimed.includes(id))) })}>Reset this part to the page</button> : null}
          <button type="button" className="ghost wide" onClick={() => onAim([])}>Back to the whole page</button>
        </>
      ) : (
        <>
          <h3>How the page moves</h3>
          {search}
          <button type="button" className="ghost wide" onClick={() => { const others = LOOKS.filter((look) => look.id !== motion.look); patch({ look: others[Math.floor(Math.random() * others.length)].id }); onPlay('page') }}>Surprise me</button>
          {LOOK_GROUPS.map((group) => {
            const items = looks.filter((look) => look.group === group)
            return items.length ? (
              <div key={group} className="field">
                <span className="label">{group}</span>
                <div className="motion-tiles">
                  {items.map((look) => <MotionTile key={look.id} label={look.label} about={look.about} kind="page" motion={{ look: look.id }} on={motion.look === look.id} onPick={() => { patch({ look: look.id }); onPlay('page') }} />)}
                </div>
              </div>
            ) : null
          })}
          {looks.length === 0 ? <p className="hint">No animations match that search.</p> : null}
          <p className="hint">{lookSpec(motion.look).about}.</p>
          <h3>Rollover</h3>
          {rolls ? (
            <>
              <Choice id="motion-roll" label="As the lead moves" value={motion.roll} first="Off, the lead stays put" options={ROLLS.map((item) => [item.id, item.label])} onChange={(roll) => { patch({ roll }); onPlay('page') }} />
              {motion.roll ? (
                <>
                  <Segmented label="What moves it" value={motion.rollBy ?? 'both'} options={[['both', 'By itself and the pointer'], ['pointer', 'The pointer only']]} onChange={(v) => { patch({ rollBy: v === 'pointer' ? 'pointer' : undefined }); onPlay('page') }} />
                  {motion.rollBy === 'pointer' ? null : <Range id="motion-roll-every" label="Each one leads for about" min={0.4} max={4} step={0.1} value={motion.rollEvery ?? 1.1} hint={`${(motion.rollEvery ?? 1.1).toFixed(1)} seconds, and the page fits in every one`} onChange={(rollEvery) => patch({ rollEvery })} />}
                </>
              ) : null}
              <p className="hint">{motion.roll ? 'Move the pointer over a figure, bar or row in the preview to try it. The pointer works in a saved web page. Videos and GIFs show the lead moving by itself.' : 'Turn it on to hand the lead from one figure, bar or row to the next.'}</p>
            </>
          ) : <p className="hint">Add figures, a chart, or rows and columns to this page to hand the lead from one to the next.</p>}
          <h3>Timing and easing</h3>
          <Range id="motion-seconds" label="Length" min={2} max={30} step={1} value={motion.seconds} hint={`${motion.seconds} seconds`} onChange={(seconds) => patch({ seconds })} />
          <Segmented label="Quick lengths" value={String(motion.seconds)} options={LENGTHS.map((n) => [String(n), `${n} s`])} onChange={(v) => patch({ seconds: Number(v) })} />
          <Segmented label="Pace" value={motion.pace} options={[['calm', 'Calm'], ['steady', 'Steady'], ['quick', 'Quick']]} onChange={(v) => patch({ pace: v as Motion['pace'] })} />
          <EasePicker label="Easing" value={motion.ease} standard="Suits each movement" onChange={(ease) => { patch({ ease }); onPlay('page') }} />
          <Choice id="motion-keep" label="Shapes and photos, once in place" value={motion.keep} first="Suits the animation" options={KEEPS.map((item) => [item.id, item.label])} onChange={(keep) => { patch({ keep }); onPlay('page') }} />
          {isEndless(motion.look) ? <p className="hint">This one has no start or end, so it loops without a join.</p> : (
            <Segmented label="At the end" value={motion.ending} options={[['loop', 'Clear and start again'], ['hold', 'Stay on the page']]} onChange={(v) => patch({ ending: v as Motion['ending'] })} />
          )}
          <Choice id="motion-leave" label="How everything leaves" value={motion.leave} first="Stay to the end" options={LEAVES.filter((item) => item.id !== 'none').map((item) => [item.id, item.label])} onChange={(leave) => patch({ leave })} />
          <Choice id="motion-cut" label="Change to the next page" value={motion.cut} first="Suits the animation" options={CUTS.map((item) => [item.id, item.label])} onChange={(cut) => patch({ cut })} />
          {Object.keys(motion.parts).length > 0 ? <button type="button" className="ghost wide" onClick={() => patch({ parts: {} })}>Reset {Object.keys(motion.parts).length === 1 ? 'the part' : `the ${Object.keys(motion.parts).length} parts`} set by hand</button> : null}
          {pageCount > 1 ? (
            <div className="field">
              <span className="label">All {pageCount} pages</span>
              <div className="reset-group">
                <button type="button" onClick={() => onAll('same')}>Move them all like this</button>
                <button type="button" onClick={() => onAll('own')}>Animate each its own way</button>
                <button type="button" onClick={() => onAll('still')}>Make them all still</button>
              </div>
            </div>
          ) : null}
          {save}
        </>
      )}
    </div>
  )
}
