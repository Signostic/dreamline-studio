import type { Motion, MotionBy, MotionDir, MotionEffect, MotionLook, MotionOrder, PartMotion } from '../types'
import { isEase } from './easing'

type Kind = 'text' | 'photo' | 'panel' | 'motif' | 'icon' | 'data' | 'logo' | 'line' | 'qr'
export type EffectGroup = 'Simple' | 'Words and letters' | 'Bold' | 'Reveal' | 'Drawings'
const ANY: Kind[] = ['text', 'photo', 'panel', 'motif', 'icon', 'data', 'logo', 'line', 'qr']
const SOLID: Kind[] = ['photo', 'panel', 'motif', 'icon', 'data', 'logo', 'line', 'qr']
const ART: Kind[] = ['motif', 'icon', 'data']

export type EffectSpec = {
  id: MotionEffect
  label: string
  about: string
  group: EffectGroup
  for: Kind[]
  /** How words, then drawings, are split up unless someone chooses. */
  by?: MotionBy
  split?: MotionBy
  dir?: MotionDir
  ease?: string
  /** Seconds for one piece, and between one piece and the next. */
  time?: number
  gap?: number
  order?: MotionOrder
}

export const EFFECT_LIST: EffectSpec[] = [
  { id: 'still', label: 'Stay still', about: 'In place from the start', group: 'Simple', for: ANY },
  { id: 'fade', label: 'Fade in', about: 'Appears gently', group: 'Simple', for: ANY, by: 'line', split: 'part', time: 1, gap: 0.16, ease: 'soft' },
  { id: 'rise', label: 'Rise into place', about: 'Lines rise from behind an edge', group: 'Simple', for: ['text'] },
  { id: 'move', label: 'Drift in', about: 'Moves a short way as it appears', group: 'Simple', for: ANY, by: 'line', split: 'part', dir: 'up', time: 0.9, gap: 0.12 },
  { id: 'slide', label: 'Slide in', about: 'Comes in from the edge of the page', group: 'Simple', for: ANY },
  { id: 'focus', label: 'Come into focus', about: 'Starts blurred, then sharpens', group: 'Simple', for: ANY, by: 'word', split: 'part', time: 1, gap: 0.08, ease: 'cubic' },
  { id: 'grow', label: 'Grow', about: 'Grows to size as it appears', group: 'Simple', for: ANY, by: 'line', split: 'part', time: 0.9, gap: 0.12 },
  { id: 'shrink', label: 'Settle back', about: 'Starts larger and settles to size', group: 'Simple', for: ANY, by: 'line', split: 'part', time: 1, gap: 0.12 },
  { id: 'words', label: 'Word by word', about: 'Words rise one at a time', group: 'Words and letters', for: ['text'] },
  { id: 'type', label: 'Typed', about: 'Typed out with a cursor', group: 'Words and letters', for: ['text'] },
  { id: 'count', label: 'Count up', about: 'Numbers climb to their value', group: 'Words and letters', for: ['text'] },
  { id: 'letters', label: 'Letters rise', about: 'Each letter rises from behind an edge', group: 'Words and letters', for: ['text'], by: 'letter', dir: 'up', time: 0.7, gap: 0.028 },
  { id: 'pop', label: 'Pop', about: 'Springs up from nothing', group: 'Bold', for: ANY, by: 'letter', split: 'piece', time: 0.7, gap: 0.03, ease: 'back' },
  { id: 'wave', label: 'Wave', about: 'Letters arrive on a rolling wave', group: 'Words and letters', for: ['text'], by: 'letter', time: 1, gap: 0.03, ease: 'sine' },
  { id: 'gather', label: 'Gather', about: 'Scattered pieces come together', group: 'Words and letters', for: ['text', ...ART], by: 'letter', split: 'piece', time: 1.2, gap: 0.012, order: 'random' },
  { id: 'random', label: 'Here and there', about: 'Pieces appear in no order', group: 'Words and letters', for: ['text', ...ART], by: 'letter', split: 'piece', time: 0.25, gap: 0.03, order: 'random', ease: 'even' },
  { id: 'close', label: 'Letters close up', about: 'Wide letter spacing draws in', group: 'Words and letters', for: ['text'], by: 'letter', time: 1.3, gap: 0, ease: 'glide' },
  { id: 'open', label: 'Letters open out', about: 'Letters spread from the middle', group: 'Words and letters', for: ['text'], by: 'letter', time: 1.1, gap: 0 },
  { id: 'decode', label: 'Decode', about: 'Letters shuffle until they are right', group: 'Words and letters', for: ['text'], by: 'letter', time: 0.8, gap: 0.035, ease: 'even' },
  { id: 'flap', label: 'Departure board', about: 'Letters flip over like a station board', group: 'Words and letters', for: ['text'], by: 'letter', time: 0.9, gap: 0.035, ease: 'even' },
  { id: 'shuffle', label: 'Shuffle', about: 'Other letters run through each place, then stop', group: 'Words and letters', for: ['text'], by: 'letter', dir: 'right', time: 0.9, gap: 0.03, ease: 'cubic' },
  { id: 'glitch', label: 'Bad signal', about: 'Slips sideways in strips, then locks', group: 'Words and letters', for: ['text', 'photo', 'logo', 'icon', 'motif'], by: 'line', split: 'part', time: 0.8, gap: 0.1, ease: 'even' },
  { id: 'depth', label: 'Stacked copies', about: 'Faint copies close up behind the words', group: 'Words and letters', for: ['text', 'icon', 'logo'], by: 'line', split: 'part', dir: 'up', time: 1.1, gap: 0.12 },
  { id: 'warp', label: 'Rubber', about: 'Letters bend and stretch, then hold their shape', group: 'Words and letters', for: ['text'], by: 'letter', time: 1.2, gap: 0.02, ease: 'cubic' },
  { id: 'roll', label: 'Rolling numbers', about: 'Figures roll into place like a meter', group: 'Words and letters', for: ['text'], by: 'letter', time: 1.5, gap: 0.09, ease: 'glide' },
  { id: 'outline', label: 'Outline, then fill', about: 'Letters are drawn as lines, then filled', group: 'Words and letters', for: ['text'], by: 'letter', time: 1.3, gap: 0.03, ease: 'inout' },
  { id: 'echo', label: 'Echo', about: 'Copies trail behind and catch up', group: 'Words and letters', for: ['text'], by: 'line', dir: 'left', time: 1.1, gap: 0.12 },
  { id: 'slices', label: 'Sliced', about: 'Two halves slide together', group: 'Words and letters', for: ['text', 'photo', 'logo'], by: 'line', split: 'part', time: 1, gap: 0.12, ease: 'expo' },
  { id: 'turns', label: 'One line at a time', about: 'Each line is lit in turn', group: 'Words and letters', for: ['text', 'data'] },
  { id: 'ticker', label: 'Running line', about: 'Runs across the page without stopping', group: 'Words and letters', for: ['text'] },
  { id: 'drop', label: 'Drop', about: 'Falls into place from above', group: 'Bold', for: ANY, by: 'letter', split: 'part', time: 0.9, gap: 0.03, ease: 'bounce' },
  { id: 'stamp', label: 'Stamp', about: 'Lands hard from close up', group: 'Bold', for: ANY, by: 'word', split: 'part', time: 0.45, gap: 0.2, ease: 'slam' },
  { id: 'spin', label: 'Spin in', about: 'Turns as it grows', group: 'Bold', for: ANY, by: 'letter', split: 'part', time: 0.9, gap: 0.03, ease: 'back' },
  { id: 'swing', label: 'Swing', about: 'Hinges down from one corner', group: 'Bold', for: ANY, by: 'line', split: 'part', time: 1.1, gap: 0.14, ease: 'spring' },
  { id: 'flip', label: 'Flip', about: 'Turns over, like a card', group: 'Bold', for: ANY, by: 'word', split: 'part', dir: 'up', time: 0.7, gap: 0.09, ease: 'back' },
  { id: 'fold', label: 'Unfold', about: 'Opens down from its top edge', group: 'Bold', for: ANY, by: 'line', split: 'part', time: 0.8, gap: 0.14 },
  { id: 'stretch', label: 'Stretch', about: 'Starts tall and thin, then relaxes', group: 'Bold', for: ANY, by: 'letter', split: 'part', time: 0.9, gap: 0.03, ease: 'spring' },
  { id: 'lean', label: 'Express', about: 'Rushes in at a lean and straightens', group: 'Bold', for: ANY, by: 'line', split: 'part', dir: 'left', time: 0.9, gap: 0.1, ease: 'back' },
  { id: 'deal', label: 'Dealt like cards', about: 'Flicked up from the foot of the page into place', group: 'Bold', for: SOLID, by: 'part', split: 'part', time: 0.9, gap: 0.1, ease: 'back' },
  { id: 'block', label: 'Colour block', about: 'A block of colour sweeps over and leaves it behind', group: 'Reveal', for: ANY, by: 'line', split: 'part', dir: 'right', time: 1.1, gap: 0.16, ease: 'inout' },
  { id: 'wipe', label: 'Open on the slope', about: 'Opens along the slope of the logo', group: 'Reveal', for: SOLID },
  { id: 'sweep', label: 'Straight wipe', about: 'Uncovered from one side', group: 'Reveal', for: ANY, by: 'line', split: 'part', dir: 'right', time: 1, gap: 0.16, ease: 'inout' },
  { id: 'part', label: 'Curtains', about: 'Opens from the middle', group: 'Reveal', for: ANY, by: 'line', split: 'part', dir: 'right', time: 1, gap: 0.14, ease: 'inout' },
  { id: 'iris', label: 'Spotlight', about: 'A circle opens to show it', group: 'Reveal', for: ANY, by: 'part', split: 'part', time: 1.2, ease: 'inout' },
  { id: 'pane', label: 'Logo window', about: 'The logo window opens to show it', group: 'Reveal', for: ANY, by: 'part', split: 'part', time: 1.3, ease: 'inout' },
  { id: 'blinds', label: 'Blinds', about: 'Slats turn to show it', group: 'Reveal', for: ANY, by: 'part', split: 'part', dir: 'down', time: 1.1, ease: 'inout' },
  { id: 'dots', label: 'Print dots', about: 'Dots grow until they join', group: 'Reveal', for: ANY, by: 'part', split: 'part', time: 1.3, ease: 'even' },
  { id: 'crease', label: 'Unfold like a map', about: 'Strips open out, one under the other', group: 'Reveal', for: ANY, by: 'line', split: 'part', time: 1.1, gap: 0.16, ease: 'cubic' },
  { id: 'peel', label: 'From the corner', about: 'Uncovered on a slant from one corner', group: 'Reveal', for: ANY, by: 'part', split: 'part', time: 1.1, ease: 'inout' },
  { id: 'tiles', label: 'Tiles', about: 'Small squares fill in at random', group: 'Reveal', for: ANY, by: 'part', split: 'part', time: 1.3, ease: 'even' },
  { id: 'strips', label: 'Strips', about: 'Strips slide in from opposite sides', group: 'Reveal', for: ANY, by: 'part', split: 'part', dir: 'up', time: 1.2, ease: 'expo' },
  { id: 'storeys', label: 'Floor by floor', about: 'Rises one floor at a time, from the ground', group: 'Reveal', for: SOLID, by: 'part', split: 'part', time: 1.4, ease: 'even' },
  { id: 'build', label: 'Build piece by piece', about: 'Each piece grows into place', group: 'Drawings', for: ['motif', 'data'] },
  { id: 'draw', label: 'Drawn', about: 'Drawn as lines, then filled', group: 'Drawings', for: ['motif', 'icon', 'line'] },
  { id: 'lights', label: 'Lights on', about: 'Pieces switch on, and the lit one comes last', group: 'Drawings', for: ['motif'] },
  { id: 'lower', label: 'Lowered by crane', about: 'Pieces are lowered from above and set down', group: 'Drawings', for: ART, split: 'piece', time: 1.1, gap: 0.05, ease: 'crane' },
  { id: 'pieces', label: 'Pieces rise', about: 'Pieces come up from below, one after another', group: 'Drawings', for: ART, split: 'piece', dir: 'up', time: 0.8, gap: 0.03 },
  { id: 'spread', label: 'From the middle', about: 'Pieces grow outward from the centre', group: 'Drawings', for: ART, split: 'piece', time: 0.7, gap: 0.03, order: 'middle' },
  { id: 'tumble', label: 'Tumble', about: 'Pieces turn as they fall into place', group: 'Drawings', for: ART, split: 'piece', time: 1, gap: 0.03, ease: 'bounce' },
]

const byId = new Map(EFFECT_LIST.map((item) => [item.id, item]))
export const effectSpec = (id: string | undefined) => byId.get(id ?? '')
export const EFFECTS: Record<MotionEffect, string> = Object.fromEntries(EFFECT_LIST.map((item) => [item.id, item.label]))
export const EFFECTS_FOR: Record<string, MotionEffect[]> = Object.fromEntries(ANY.map((kind) => [kind, EFFECT_LIST.filter((item) => item.for.includes(kind)).map((item) => item.id)]))
export const EFFECT_GROUPS: EffectGroup[] = ['Simple', 'Words and letters', 'Bold', 'Reveal', 'Drawings']

/** What a part goes on doing once it is in place. Each one ends where it began, so loops have no join. */
export const KEEPS: { id: string; label: string }[] = [
  { id: 'none', label: 'Stay still' }, { id: 'float', label: 'Float up and down' }, { id: 'sideways', label: 'Drift side to side' }, { id: 'pulse', label: 'Breathe' }, { id: 'beat', label: 'Heartbeat' },
  { id: 'sway', label: 'Sway' }, { id: 'turn', label: 'Turn right around' }, { id: 'hop', label: 'Hop' }, { id: 'nudge', label: 'Nudge, now and then' }, { id: 'blink', label: 'Glow and dim' }, { id: 'orbit', label: 'Small circles' }, { id: 'tilt', label: 'Tilt to and fro' }, { id: 'wobble', label: 'Wobble, now and then' }, { id: 'jelly', label: 'Squash, now and then' }, { id: 'flicker', label: 'Flicker, now and then' }, { id: 'sheen', label: 'Light passes over' },
  { id: 'zoom-in', label: 'Slow zoom in' }, { id: 'zoom-out', label: 'Slow zoom out' }, { id: 'pan-left', label: 'Pan left' }, { id: 'pan-right', label: 'Pan right' }, { id: 'pan-up', label: 'Pan up' },
]
export const LEAVES: { id: string; label: string }[] = [
  { id: 'none', label: 'Stay to the end' }, { id: 'fade', label: 'Fade out' }, { id: 'focus', label: 'Blur away' }, { id: 'up', label: 'Leave upward' }, { id: 'down', label: 'Drop away' }, { id: 'left', label: 'Leave to the left' }, { id: 'right', label: 'Leave to the right' },
  { id: 'shrink', label: 'Shrink away' }, { id: 'grow', label: 'Grow and fade' }, { id: 'wipe', label: 'Wipe away' }, { id: 'fold', label: 'Fold up' },
]
export const CUTS: { id: string; label: string }[] = [
  { id: 'slope', label: 'Logo slope' }, { id: 'fade', label: 'Fade' }, { id: 'left', label: 'Push left' }, { id: 'right', label: 'Push right' }, { id: 'up', label: 'Push up' }, { id: 'over', label: 'Slide over' }, { id: 'zoom', label: 'Zoom through' }, { id: 'pane', label: 'Logo window' },
  { id: 'iris', label: 'Circle' }, { id: 'blinds', label: 'Blinds' }, { id: 'storeys', label: 'Floor by floor' }, { id: 'tiles', label: 'Tiles' }, { id: 'dots', label: 'Print dots' }, { id: 'peel', label: 'From the corner' }, { id: 'none', label: 'Straight cut' },
]
export const DIRS: [MotionDir, string][] = [['up', 'Up'], ['down', 'Down'], ['left', 'Left'], ['right', 'Right']]
export const ORDERS: [MotionOrder, string][] = [['first', 'First to last'], ['last', 'Last to first'], ['middle', 'From the middle'], ['edges', 'From the ends'], ['random', 'In any order']]

type Plan = { text: string; big?: string; photo: string; motif: string; icon?: string; panel?: string; data?: string; logo?: string; ease?: string; keep?: string; photoKeep?: string; cut?: string; first?: 'words' }
export type LookSpec = { id: MotionLook; label: string; about: string; group: 'Brand favourites' | 'Calm' | 'Words lead' | 'Bold' | 'Building and drawing' | 'Never stops'; plan?: Plan }

export const LOOKS: LookSpec[] = [
  { id: 'settle', group: 'Brand favourites', label: 'Settle', about: 'Lines rise into place, shapes build and photos open' },
  { id: 'words', group: 'Brand favourites', label: 'Word by word', about: 'The words arrive one at a time, good for a strong line' },
  { id: 'typed', group: 'Brand favourites', label: 'Typed', about: 'The words are typed out, then everything else follows' },
  { id: 'slide', group: 'Brand favourites', label: 'Slide and lock', about: 'Colour panels and words slide in from the side' },
  { id: 'lights', group: 'Brand favourites', label: 'Lights on', about: 'Shapes appear here and there, and the lit one comes on last' },
  { id: 'window', group: 'Brand favourites', label: 'Through the window', about: 'The page opens through the logo window' },
  { id: 'draw', group: 'Brand favourites', label: 'Drawn', about: 'Shapes are drawn as lines first, then filled' },
  { id: 'turns', group: 'Brand favourites', label: 'One at a time', about: 'Each line is lit in turn, good for lists' },
  { id: 'soft', group: 'Calm', label: 'Soft fade', about: 'Everything fades in, in order. Good for reports', plan: { text: 'fade', photo: 'fade', motif: 'fade', data: 'fade', logo: 'fade', ease: 'soft', cut: 'fade' } },
  { id: 'focus', group: 'Calm', label: 'Into focus', about: 'Words and photos sharpen into view', plan: { text: 'focus', photo: 'focus', motif: 'fade', logo: 'fade', data: 'fade', ease: 'cubic', cut: 'fade' } },
  { id: 'lift', group: 'Calm', label: 'Lift', about: 'Each part moves up a little as it appears', plan: { text: 'move', photo: 'move', motif: 'move', icon: 'move', data: 'move', logo: 'move', ease: 'glide' } },
  { id: 'cinema', group: 'Calm', label: 'Cinema', about: 'Slow zooms on photos with quiet words', plan: { text: 'close', big: 'close', photo: 'shrink', motif: 'fade', logo: 'fade', ease: 'glide', photoKeep: 'zoom-in', cut: 'fade' } },
  { id: 'page', group: 'Calm', label: 'Turning pages', about: 'Straight wipes, like pages turning. Good for brochures', plan: { text: 'sweep', photo: 'sweep', motif: 'sweep', panel: 'sweep', data: 'sweep', logo: 'sweep', ease: 'inout', cut: 'left' } },
  { id: 'cascade', group: 'Words lead', label: 'Cascade', about: 'Letters rise one after another', plan: { text: 'move', big: 'letters', photo: 'wipe', motif: 'pieces', ease: 'settle', first: 'words' } },
  { id: 'decode', group: 'Words lead', label: 'Decode', about: 'The headline shuffles until it reads', plan: { text: 'fade', big: 'decode', photo: 'tiles', motif: 'random', first: 'words' } },
  { id: 'board', group: 'Words lead', label: 'Departure board', about: 'Letters flip over like a station board', plan: { text: 'move', big: 'flap', photo: 'blinds', motif: 'random', first: 'words' } },
  { id: 'outline', group: 'Words lead', label: 'Outline', about: 'The headline is drawn, then filled', plan: { text: 'fade', big: 'outline', photo: 'fade', motif: 'draw', icon: 'draw', first: 'words' } },
  { id: 'shuffle', group: 'Words lead', label: 'Shuffle', about: 'Letters run through each place and stop on the right one', plan: { text: 'fade', big: 'shuffle', photo: 'crease', motif: 'random', first: 'words' } },
  { id: 'signal', group: 'Words lead', label: 'Bad signal', about: 'The headline slips in strips, then locks', plan: { text: 'fade', big: 'glitch', photo: 'glitch', motif: 'glitch', first: 'words', cut: 'none' } },
  { id: 'stacked', group: 'Words lead', label: 'Stacked', about: 'Faint copies close up behind the headline', plan: { text: 'move', big: 'depth', photo: 'crease', motif: 'build' } },
  { id: 'rubber', group: 'Words lead', label: 'Rubber', about: 'The headline bends, then holds its shape', plan: { text: 'move', big: 'warp', photo: 'grow', motif: 'pop' } },
  { id: 'wave', group: 'Words lead', label: 'Wave', about: 'Letters roll in on a wave', plan: { text: 'move', big: 'wave', photo: 'sweep', motif: 'spread', first: 'words' } },
  { id: 'gather', group: 'Words lead', label: 'Gather', about: 'Scattered letters and pieces come together', plan: { text: 'fade', big: 'gather', photo: 'iris', motif: 'gather', first: 'words' } },
  { id: 'echo', group: 'Words lead', label: 'Echo', about: 'Copies of the headline trail in behind it', plan: { text: 'move', big: 'echo', photo: 'slide', motif: 'build', cut: 'left' } },
  { id: 'meter', group: 'Words lead', label: 'Meter', about: 'Figures roll into place. Good for results', plan: { text: 'move', big: 'roll', photo: 'sweep', motif: 'build' } },
  { id: 'drop', group: 'Bold', label: 'Drop', about: 'Letters fall and bounce into line', plan: { text: 'move', big: 'drop', photo: 'drop', motif: 'tumble', icon: 'drop', logo: 'drop', ease: 'bounce', cut: 'up' } },
  { id: 'pop', group: 'Bold', label: 'Pop', about: 'Everything springs up to size', plan: { text: 'grow', big: 'pop', photo: 'pop', motif: 'pop', icon: 'pop', data: 'pop', logo: 'pop', ease: 'back', cut: 'zoom' } },
  { id: 'stamp', group: 'Bold', label: 'Stamp', about: 'Words land hard, one after another', plan: { text: 'fade', big: 'stamp', photo: 'shrink', motif: 'stamp', icon: 'stamp', logo: 'stamp', first: 'words', cut: 'none' } },
  { id: 'express', group: 'Bold', label: 'Express', about: 'Rushes in at a lean and straightens', plan: { text: 'lean', photo: 'lean', motif: 'lean', panel: 'slide', logo: 'lean', ease: 'back', cut: 'left' } },
  { id: 'blocks', group: 'Bold', label: 'Colour blocks', about: 'Blocks of colour sweep across and leave the words behind', plan: { text: 'move', big: 'block', photo: 'block', motif: 'block', logo: 'fade', ease: 'inout', cut: 'over' } },
  { id: 'slices', group: 'Bold', label: 'Sliced', about: 'Halves slide together from each side', plan: { text: 'move', big: 'slices', photo: 'slices', motif: 'strips', ease: 'expo', cut: 'over' } },
  { id: 'swing', group: 'Bold', label: 'Swing', about: 'Parts hinge down and settle', plan: { text: 'swing', photo: 'swing', motif: 'swing', icon: 'swing', logo: 'fade', ease: 'spring' } },
  { id: 'cards', group: 'Bold', label: 'Flip cards', about: 'Words and pictures turn over like cards', plan: { text: 'fold', big: 'flip', photo: 'flip', motif: 'flip', icon: 'flip', data: 'flip', ease: 'back' } },
  { id: 'elastic', group: 'Bold', label: 'Elastic', about: 'Tall, thin letters snap to shape', plan: { text: 'move', big: 'stretch', photo: 'grow', motif: 'pop', icon: 'pop', ease: 'elastic' } },
  { id: 'crane', group: 'Building and drawing', label: 'Crane lift', about: 'Drawings are lowered in piece by piece', plan: { text: 'rise', photo: 'storeys', motif: 'lower', icon: 'lower', data: 'build' } },
  { id: 'floors', group: 'Building and drawing', label: 'Floor by floor', about: 'Photos and drawings rise from the ground', plan: { text: 'rise', photo: 'storeys', motif: 'storeys', panel: 'sweep', cut: 'storeys' } },
  { id: 'plans', group: 'Building and drawing', label: 'Blueprint', about: 'Drawn as lines, with typed notes', plan: { text: 'type', photo: 'sweep', motif: 'draw', icon: 'draw', data: 'build' } },
  { id: 'blinds', group: 'Building and drawing', label: 'Blinds', about: 'Slats open across photos and drawings', plan: { text: 'rise', photo: 'blinds', motif: 'blinds', panel: 'blinds', ease: 'inout', cut: 'blinds' } },
  { id: 'mosaic', group: 'Building and drawing', label: 'Mosaic', about: 'Pictures fill in tile by tile', plan: { text: 'words', photo: 'tiles', motif: 'tiles', cut: 'tiles' } },
  { id: 'print', group: 'Building and drawing', label: 'Print dots', about: 'Pictures appear as dots that grow and join', plan: { text: 'fade', photo: 'dots', motif: 'dots', cut: 'dots' } },
  { id: 'map', group: 'Building and drawing', label: 'Unfolded map', about: 'Pictures and words open out in folds', plan: { text: 'crease', photo: 'crease', motif: 'crease', panel: 'crease', ease: 'cubic' } },
  { id: 'dealt', group: 'Building and drawing', label: 'Dealt', about: 'Pictures are flicked up into place like cards', plan: { text: 'move', photo: 'deal', motif: 'deal', icon: 'deal', data: 'deal', ease: 'back', cut: 'up' } },
  { id: 'curtain', group: 'Building and drawing', label: 'Open house', about: 'Pictures open from the middle, like doors', plan: { text: 'part', photo: 'part', motif: 'part', panel: 'part', ease: 'inout' } },
  { id: 'spotlight', group: 'Building and drawing', label: 'Spotlight', about: 'A circle of light opens on each picture', plan: { text: 'fade', photo: 'iris', motif: 'iris', ease: 'inout', cut: 'iris' } },
  { id: 'panes', group: 'Building and drawing', label: 'Window by window', about: 'Every picture opens through the logo window', plan: { text: 'rise', photo: 'pane', motif: 'pane', cut: 'pane' } },
  { id: 'ticker', group: 'Never stops', label: 'Running line', about: 'The largest words run across the page without stopping' },
  { id: 'drift', group: 'Never stops', label: 'Slow drift', about: 'Everything is in place and only photos and shapes move' },
  { id: 'floating', group: 'Never stops', label: 'Floating', about: 'Shapes and icons float while the words stay readable', plan: { text: 'still', photo: 'still', motif: 'still', icon: 'still', data: 'still', logo: 'still', keep: 'float' } },
  { id: 'breathing', group: 'Never stops', label: 'Breathing', about: 'Shapes and icons grow and ease back', plan: { text: 'still', photo: 'still', motif: 'still', icon: 'still', data: 'still', logo: 'still', keep: 'pulse' } },
  { id: 'gleam', group: 'Never stops', label: 'Passing light', about: 'A band of light passes over photos and shapes', plan: { text: 'still', photo: 'still', motif: 'still', icon: 'still', data: 'still', logo: 'still', keep: 'sheen' } },
]
const looks = new Map(LOOKS.map((item) => [item.id, item]))
export const lookSpec = (id: string) => looks.get(id) ?? LOOKS[0]
export const LOOK_GROUPS = ['Brand favourites', 'Calm', 'Words lead', 'Bold', 'Building and drawing', 'Never stops'] as const
/** Looks with everything in place from the first moment. They loop without a join. */
export const isEndless = (look: string) => lookSpec(look).group === 'Never stops'

export const LENGTHS = [4, 6, 8, 10, 15]
export const FPS = 30
/** How long the last part of a loop takes to clear the page for the next one. */
export const CLEAR = 0.7
export const PLAIN_MOTION: Motion = { look: 'settle', seconds: 6, pace: 'steady', ending: 'loop', parts: {} }
/** Reports and brochures hold still once they have arrived, so they can be read. */
export const READING_MOTION: Motion = { look: 'soft', seconds: 8, pace: 'steady', ending: 'hold', parts: {} }

/** What the item in the lead does as it rolls on, and the rest as they roll off. */
export const ROLLS = [
  { id: 'colour', label: 'Colour', about: 'The lead colour moves from one to the next' },
  { id: 'grow', label: 'Colour and grow', about: 'The one in the lead also grows a little' },
  { id: 'lift', label: 'Colour and lift', about: 'The one in the lead also rises a little' },
  { id: 'dim', label: 'Dim the rest', about: 'The others step back while one leads' },
] as const

const known = <T extends string>(value: unknown, list: readonly (T | { id: T } | readonly [T, string])[]): T | undefined =>
  list.some((item) => (typeof item === 'string' ? item : 'id' in item ? item.id : item[0]) === value) ? (value as T) : undefined
const within = (value: unknown, low: number, high: number) => (Number.isFinite(value) ? Math.min(high, Math.max(low, value as number)) : undefined)

/** Fills in anything missing and drops anything this version cannot play. */
export function normaliseMotion(value: Partial<Motion> | undefined): Motion | undefined {
  if (!value || typeof value !== 'object') return undefined
  const seconds = Number(value.seconds)
  const parts = value.parts && typeof value.parts === 'object' ? value.parts : {}
  const tidy = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, v]) => v !== undefined)) as T
  return tidy<Motion>({
    look: looks.has(value.look ?? '') ? value.look! : PLAIN_MOTION.look,
    seconds: Number.isFinite(seconds) ? Math.min(30, Math.max(2, seconds)) : PLAIN_MOTION.seconds,
    pace: value.pace === 'calm' || value.pace === 'quick' ? value.pace : 'steady',
    ending: value.ending === 'hold' ? 'hold' : 'loop',
    ease: isEase(value.ease) ? value.ease : undefined,
    keep: known(value.keep, KEEPS),
    leave: known(value.leave, LEAVES),
    cut: known(value.cut, CUTS),
    roll: known(value.roll, ROLLS),
    rollEvery: within(value.rollEvery, 0.4, 6),
    rollBy: value.rollBy === 'pointer' ? 'pointer' : undefined,
    parts: Object.fromEntries(
      Object.entries(parts)
        .filter(([, part]) => part && typeof part === 'object')
        .map(([id, part]): [string, PartMotion] => [id, tidy<PartMotion>({
          effect: byId.has(part.effect ?? '') ? part.effect : undefined,
          shift: within(part.shift, -20, 20) || undefined,
          ease: isEase(part.ease) ? part.ease : undefined,
          by: known<MotionBy>(part.by, ['letter', 'word', 'line', 'piece', 'part']),
          dir: known(part.dir, DIRS),
          order: known(part.order, ORDERS),
          time: within(part.time, 20, 400),
          gap: within(part.gap, 0, 400),
          keep: known(part.keep, KEEPS),
          leave: known(part.leave, LEAVES),
        })]),
    ),
  })
}
