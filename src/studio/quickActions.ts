import { colourHex, contrast, MAIN_COLOURS, READABLE, styleSizeLabel, TINT_ROWS, TYPE_GROUPS, TYPE_STYLES } from '../data/brandKit'
import { MOTIF_GROUPS, MOTIFS, PHOTO_SHAPES } from '../components/Motif'
import { WIDGETS } from '../components/Widgets'
import type { SizeSpec } from '../types'
import type { AddWhat } from './AddPanel'
import type { QuickItem } from './ContextMenu'

export const sizeItems = (size: SizeSpec, value: string | undefined, choose: (id: string) => void): QuickItem[] =>
  TYPE_GROUPS.map((group) => ({
    label: group.label.split(',')[0],
    items: TYPE_STYLES.filter((item) => item.family === group.id).map((item) => ({ label: item.name, hint: styleSizeLabel(item, size), on: value === item.id, run: () => choose(item.id) })),
  }))

export const colourItems = (on: string, value: string | undefined, choose: (id: string | undefined) => void): QuickItem[] => [
  { label: 'Automatic', on: !value, run: () => choose(undefined) },
  ...['basalt', 'white', 'cobalt', 'cobalt-light', 'coral', 'lamp', 'stone-9', 'cobalt-9', 'cobalt-10', 'cobalt-dark-9', 'stone-dark-9']
    .filter((id) => contrast(colourHex(id), on) >= READABLE)
    .map((id): QuickItem => ({ label: MAIN_COLOURS.find((item) => item.id === id)?.label.split(',')[0] ?? { 'stone-9': 'Stone 9', 'cobalt-9': 'Cobalt 9', 'cobalt-10': 'Cobalt 10', 'cobalt-dark-9': 'Dark cobalt 9', 'stone-dark-9': 'Dark stone 9' }[id]!, swatch: colourHex(id), on: value === id, run: () => choose(id) })),
  ...TINT_ROWS.map((row): QuickItem => ({ label: `${row.label} tints`, items: row.swatches.map((item) => ({ label: item.label, swatch: item.hex, on: value === item.id, run: () => choose(item.id) })) })),
]

export const alignItems = (value: string | undefined, choose: (id: 'left' | 'centre' | 'right') => void): QuickItem[] =>
  (['left', 'centre', 'right'] as const).map((id) => ({ label: id === 'centre' ? 'Centre' : id === 'left' ? 'Left' : 'Right', on: (value ?? 'left') === id, run: () => choose(id) }))

export const frameItems = (value: string | undefined, choose: (id: string) => void): QuickItem[] =>
  PHOTO_SHAPES.map((shape) => ({ label: shape.label, on: (value ?? 'square') === shape.id, run: () => choose(shape.id) }))

/** Everything that can be added, in short lists. */
export const addItems = (add: (what: AddWhat) => void): QuickItem[] => [
  { label: 'Copy', run: () => add({ kind: 'text' }) },
  { label: 'Photo', run: () => add({ kind: 'photo' }) },
  { label: 'Drawing or shape', items: MOTIF_GROUPS.filter((group) => !/ackgrounds$/.test(group)).map((group) => ({ label: group, items: MOTIFS.filter((motif) => motif.group === group).map((motif) => ({ label: motif.label, run: () => add({ kind: 'motif', block: { motif: motif.id } }) })) })) },
  { label: 'Background', items: MOTIFS.filter((motif) => /ackgrounds$/.test(motif.group)).map((motif) => ({ label: motif.label, run: () => add({ kind: 'motif', back: true, block: { motif: motif.id } }) })) },
  { label: 'Chart, table or list', items: WIDGETS.map((item) => ({ label: item.label, run: () => add({ kind: 'data', block: { data: item.id }, text: item.sample }) })) },
  { label: 'Colour panel', run: () => add({ kind: 'panel' }) },
  { label: 'Line', run: () => add({ kind: 'line' }) },
  { label: 'QR code', run: () => add({ kind: 'qr' }) },
]
