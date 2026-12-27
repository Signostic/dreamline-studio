import { Segmented } from '../components/ui'
import { KIND_LABELS } from '../lib/blocks'
import { EFFECTS, EFFECTS_FOR, LENGTHS, LOOKS, PLAIN_MOTION } from '../lib/motion'
import type { Block, Motion, MotionEffect } from '../types'

export function MotionPanel({ motion, picked, social, pageCount, busy, onMotion, onPlay, onSave, onStop }: {
  motion: Motion | undefined
  picked: Block[]
  social: boolean
  pageCount: number
  busy: boolean
  onMotion: (motion: Motion | undefined) => void
  onPlay: (what: 'page' | 'all') => void
  onSave: (what: 'page' | 'all') => void
  onStop: () => void
}) {
  if (!social) {
    return (
      <div className="panel-block">
        <h3>Motion</h3>
        <p className="hint">Motion is for social posts and stories. Pick a social layout, or look under Moving in the list of layouts.</p>
      </div>
    )
  }
  const patch = (partial: Partial<Motion>) => onMotion({ ...(motion ?? PLAIN_MOTION), ...partial })
  const first = picked[0]
  const own = first ? motion?.parts[first.id] : undefined
  const patchParts = (partial: { effect?: MotionEffect; shift?: number }) => {
    const parts = { ...motion!.parts }
    for (const block of picked) parts[block.id] = { ...parts[block.id], ...partial }
    patch({ parts })
  }
  const choices = first ? (EFFECTS_FOR[first.kind] ?? []).filter((id) => picked.every((block) => EFFECTS_FOR[block.kind]?.includes(id))) : []
  return (
    <div className="panel-block">
      <h3>Motion</h3>
      <Segmented label="This page" value={motion ? 'moving' : 'still'} options={[['still', 'Still'], ['moving', 'Moving']]} onChange={(v) => onMotion(v === 'moving' ? (motion ?? PLAIN_MOTION) : undefined)} />
      {!motion ? <p className="hint">Turn on Moving to bring this page to life, then save it as a video for a post, story or reel.</p> : (
        <>
          <button type="button" className="solid wide" onClick={() => onPlay('page')}>Play this page</button>
          {first ? <h3>{picked.length === 1 ? KIND_LABELS[first.kind] : `${picked.length} parts`}</h3> : null}
          {first ? (
            <>
              <div className="field">
                <label htmlFor="part-effect">How it comes in</label>
                <select id="part-effect" value={own?.effect ?? ''} onChange={(e) => patchParts({ effect: (e.target.value || undefined) as MotionEffect | undefined })}>
                  <option value="">Same as the page</option>
                  {choices.map((id) => <option key={id} value={id}>{EFFECTS[id]}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="part-shift">Start earlier or later</label>
                <input id="part-shift" type="range" min={-3} max={6} step={0.1} value={own?.shift ?? 0} onChange={(e) => patchParts({ shift: Number(e.target.value) })} />
                <p className="hint">{!own?.shift ? 'Starts with the page' : `${Math.abs(own.shift).toFixed(1)} seconds ${own.shift > 0 ? 'later' : 'earlier'}`}</p>
              </div>
              {own ? <button type="button" className="ghost wide" onClick={() => patch({ parts: Object.fromEntries(Object.entries(motion.parts).filter(([id]) => !picked.some((block) => block.id === id))) })}>Reset to the page</button> : null}
            </>
          ) : <p className="hint">Click any part of the page to change how and when it comes in.</p>}
          {first ? <h3>The whole page</h3> : null}
          <div className="field">
            <span className="label">How it moves</span>
            <div className="look-list">
              {LOOKS.map((look) => (
                <button key={look.id} type="button" className={motion.look === look.id ? 'is-on' : ''} aria-pressed={motion.look === look.id} onClick={() => { patch({ look: look.id }); onPlay('page') }}>
                  <strong>{look.label}</strong>
                  <span>{look.about}</span>
                </button>
              ))}
            </div>
          </div>
          <Segmented label="Length in seconds" value={String(motion.seconds)} options={LENGTHS.map((n) => [String(n), String(n)])} onChange={(v) => patch({ seconds: Number(v) })} />
          <Segmented label="Pace" value={motion.pace} options={[['calm', 'Calm'], ['steady', 'Steady'], ['quick', 'Quick']]} onChange={(v) => patch({ pace: v as Motion['pace'] })} />
          {motion.look === 'drift' || motion.look === 'ticker' ? <p className="hint">This one has no start or end, so it loops without a join.</p> : (
            <Segmented label="At the end" value={motion.ending} options={[['loop', 'Clear and start again'], ['hold', 'Stay on the page']]} onChange={(v) => patch({ ending: v as Motion['ending'] })} />
          )}

          <h3>Save as video</h3>
          <div className="reset-group">
            <button type="button" className="is-primary" disabled={busy} onClick={() => onSave('page')}>This page, MP4</button>
            {pageCount > 1 ? <button type="button" disabled={busy} onClick={() => onSave('all')}>All {pageCount} pages as one</button> : null}
            {pageCount > 1 ? <button type="button" onClick={() => onPlay('all')}>Play all pages</button> : null}
            {busy ? <button type="button" onClick={onStop}>Stop</button> : null}
          </div>
          <p className="hint">Videos have no sound. Add music in the app you post from, where it is licensed for you. A PNG of the page makes a good cover picture.</p>
        </>
      )}
    </div>
  )
}
