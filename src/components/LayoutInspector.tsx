import { useState, type ReactNode } from 'react'
import { BUILDING_MODES } from './ArchElements'
import { ELEMENT_KINDS, SNAP_POSITIONS, elementLabel, makeLayer, selectedLayer } from '../lib/elements'
import { cloneLots, formatM2, makeLots, totalSqm } from '../lib/lots'
import { colourForPart, isStyleablePart, listArchParts, PART_COLOURS, PART_STYLES, styleForPart } from '../lib/parts'
import { SLOT_LABELS, SLOT_LAYOUT_KEY, slotsPresent } from '../lib/slots'
import type {
  AccentChoice,
  ArchElementKind,
  ControlId,
  GiantColour,
  LayoutState,
  LotColour,
  LotStyle,
  PartColour,
  PartStyle,
  StudioDoc,
  Surface,
  TemplateDef,
} from '../types'

function Accordion({
  title,
  open,
  onToggle,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <section className={`accordion${open ? ' is-open' : ''}`}>
      <button type="button" className="accordion-head" onClick={onToggle}>
        <span>{title}</span>
        <span aria-hidden="true">{open ? '–' : '+'}</span>
      </button>
      {open ? <div className="accordion-body">{children}</div> : null}
    </section>
  )
}

function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: [string, string][]
  onChange: (v: string) => void
}) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="segmented">
        {options.map(([id, text]) => (
          <button key={id} type="button" className={value === id ? 'is-on' : ''} onClick={() => onChange(id)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

function Range({
  label,
  min,
  max,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  value: number
  onChange: (n: number) => void
}) {
  return (
    <div className="field">
      <label>{label}</label>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}

export function LayoutInspector({
  doc,
  template,
  controls,
  surfaces,
  lotTemplate,
  onPatch,
  onLayout,
  onCopy,
}: {
  doc: StudioDoc
  template: TemplateDef
  controls: ControlId[]
  surfaces: Surface[]
  lotTemplate: boolean
  onPatch: (partial: Partial<StudioDoc>) => void
  onLayout: (partial: Partial<LayoutState>) => void
  onCopy: (key: string, value: string) => void
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({
    canvas: true,
    type: true,
    giant: false,
    elements: true,
    lots: false,
    photo: false,
  })
  const toggle = (key: string) => setOpen((current) => ({ ...current, [key]: !current[key] }))
  const layer = selectedLayer(doc.layout)
  const parts = listArchParts(doc.layout, template)
  const showLots = lotTemplate || doc.layout.elements.some((item) => item.kind === 'lot-grid')
  const showPhoto =
    template.photoSlots > 0 ||
    controls.includes('mask') ||
    controls.includes('photoSide') ||
    controls.includes('photoSideAll') ||
    controls.includes('split')
  const showBuilding =
    layer?.kind === 'building' ||
    layer?.kind === 'facade-matrix' ||
    doc.layout.graphic ||
    template.id === 'S06' ||
    template.recipe?.family === 'lockup'

  const patchLayer = (partial: Partial<NonNullable<typeof layer>>) => {
    if (!layer) return
    onLayout({
      elements: doc.layout.elements.map((item) => (item.id === layer.id ? { ...item, ...partial } : item)),
      selectedElementId: layer.id,
    })
  }

  return (
    <div className="panel-block inspector-accordions">
      <h3>Layout</h3>

      <Accordion title="Canvas & Surface" open={open.canvas} onToggle={() => toggle('canvas')}>
        <Segmented
          label="Size"
          value={doc.sizeId}
          options={template.sizes.map((size) => [size.id, size.label])}
          onChange={(v) => onPatch({ sizeId: v })}
        />
        <Segmented
          label="Surface"
          value={doc.surface}
          options={surfaces.map((surface) => [
            surface,
            surface === 'paper' ? 'Paper' : surface === 'basalt' ? 'Basalt' : surface === 'cobalt' ? 'Cobalt' : surface === 'mist' ? 'Mist' : 'White',
          ])}
          onChange={(v) => onPatch({ surface: v as Surface })}
        />
        {template.accentAllowed ? (
          <Segmented
            label="Accent"
            value={doc.accentChoice}
            options={[
              ['off', 'Off'],
              ['coral', 'Deep coral'],
              ['lamp', 'Lamp'],
              ['cobalt', 'Cobalt'],
            ]}
            onChange={(v) => onPatch({ accentChoice: v as AccentChoice, accent: v !== 'off' })}
          />
        ) : null}
      </Accordion>

      <Accordion title="Typography & Visible Slots" open={open.type} onToggle={() => toggle('type')}>
        <Segmented
          label="Type scale"
          value={doc.layout.typeScale}
          options={[
            ['compact', 'Compact'],
            ['standard', 'Standard'],
            ['large', 'Large'],
            ['hero', 'Hero'],
          ]}
          onChange={(v) => onLayout({ typeScale: v as LayoutState['typeScale'] })}
        />
        <Segmented
          label="Text alignment"
          value={doc.layout.textAlign}
          options={[
            ['left', 'Left'],
            ['centre', 'Centre'],
            ['right', 'Right'],
          ]}
          onChange={(v) => onLayout({ textAlign: v as LayoutState['textAlign'], align: v as LayoutState['align'] })}
        />
        <div className="field">
          <span className="label">Visible slots</span>
          <div className="segmented">
            {slotsPresent(template).map((slot) => {
              const key = SLOT_LAYOUT_KEY[slot]
              if (slot === 'hero') return null
              return (
                <button
                  key={slot}
                  type="button"
                  className={doc.layout[key] ? 'is-on' : ''}
                  onClick={() => onLayout({ [key]: !doc.layout[key] } as Partial<LayoutState>)}
                >
                  {SLOT_LABELS[slot]}
                </button>
              )
            })}
          </div>
        </div>
      </Accordion>

      <Accordion title="Giant Number" open={open.giant || doc.layout.showGiantNumber} onToggle={() => toggle('giant')}>
        <Segmented
          label="Show giant number"
          value={doc.layout.showGiantNumber ? 'on' : 'off'}
          options={[
            ['off', 'Off'],
            ['on', 'On'],
          ]}
          onChange={(v) =>
            onLayout({
              showGiantNumber: v === 'on',
              showHeroNumber: v === 'on',
            })
          }
        />
        {doc.layout.showGiantNumber ? (
          <>
            <div className="field">
              <label htmlFor="giant-number">Number</label>
              <input
                id="giant-number"
                type="text"
                value={doc.copy.figure ?? ''}
                onChange={(e) => onCopy('figure', e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="giant-unit">Unit / label</label>
              <input
                id="giant-unit"
                type="text"
                value={doc.copy.figureUnit ?? ''}
                onChange={(e) => onCopy('figureUnit', e.target.value)}
              />
            </div>
            <Segmented
              label="Giant number colour"
              value={doc.layout.giantColour}
              options={[
                ['auto', 'Auto'],
                ['white', 'White'],
                ['basalt', 'Basalt'],
                ['cobalt', 'Cobalt'],
                ['lamp', 'Lamp'],
                ['coral', 'Deep coral'],
              ]}
              onChange={(v) => onLayout({ giantColour: v as GiantColour })}
            />
          </>
        ) : (
          <p className="hint">Turn this on to place a giant figure on any template.</p>
        )}
      </Accordion>

      <Accordion title={`Elements (${doc.layout.elements.length})`} open={open.elements} onToggle={() => toggle('elements')}>
        <div className="field">
          <span className="label">Add element</span>
          <div className="element-picker">
            {ELEMENT_KINDS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  const next = makeLayer(item.id as ArchElementKind, {
                    x: 50 + doc.layout.elements.length * 4,
                    y: 50 + doc.layout.elements.length * 3,
                  })
                  onLayout({
                    elements: [...doc.layout.elements, next],
                    selectedElementId: next.id,
                    archElement: next.kind,
                    graphic: true,
                    drawing: item.id === 'lot-grid' ? true : doc.layout.drawing,
                  })
                }}
              >
                + {item.label}
              </button>
            ))}
          </div>
        </div>
        {doc.layout.elements.length === 0 ? (
          <p className="hint">No elements yet — click + Add element</p>
        ) : (
          <div className="layer-list">
            {doc.layout.elements.map((item, index) => (
              <div key={item.id} className={`layer-row${item.id === doc.layout.selectedElementId ? ' is-on' : ''}`}>
                <button type="button" className="ghost" onClick={() => onLayout({ selectedElementId: item.id })}>
                  {elementLabel(item.kind)}
                  {item.hidden ? ' · hidden' : ''}
                </button>
                <div className="layer-actions">
                  <button
                    type="button"
                    title="Move up"
                    onClick={() => {
                      if (index === 0) return
                      const elements = [...doc.layout.elements]
                      ;[elements[index - 1], elements[index]] = [elements[index], elements[index - 1]]
                      onLayout({ elements })
                    }}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    title="Move down"
                    onClick={() => {
                      if (index === doc.layout.elements.length - 1) return
                      const elements = [...doc.layout.elements]
                      ;[elements[index + 1], elements[index]] = [elements[index], elements[index + 1]]
                      onLayout({ elements })
                    }}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    title="Duplicate"
                    onClick={() => {
                      const copy = makeLayer(item.kind, { ...item, id: undefined, x: item.x + 6, y: item.y + 6 })
                      onLayout({ elements: [...doc.layout.elements, copy], selectedElementId: copy.id })
                    }}
                  >
                    Duplicate
                  </button>
                  <button type="button" title="Hide or show" onClick={() => onLayout({
                    elements: doc.layout.elements.map((layerItem) =>
                      layerItem.id === item.id ? { ...layerItem, hidden: !layerItem.hidden } : layerItem,
                    ),
                  })}>
                    {item.hidden ? 'Show' : 'Hide'}
                  </button>
                  <button
                    type="button"
                    title="Delete"
                    onClick={() => {
                      const elements = doc.layout.elements.filter((layerItem) => layerItem.id !== item.id)
                      onLayout({
                        elements,
                        selectedElementId: elements[0]?.id ?? '',
                        archElement: elements[0]?.kind ?? 'none',
                      })
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {layer ? (
          <>
            <p className="hint">Selected: {elementLabel(layer.kind)}. Drag it on the page, or use the sliders.</p>
            <div className="segmented">
              {SNAP_POSITIONS.map((snap) => (
                <button key={snap.id} type="button" onClick={() => patchLayer({ x: snap.x, y: snap.y })}>
                  {snap.label}
                </button>
              ))}
            </div>
            <Range label={`X position ${Math.round(layer.x)}%`} min={0} max={100} value={Math.round(layer.x)} onChange={(n) => patchLayer({ x: n })} />
            <Range label={`Y position ${Math.round(layer.y)}%`} min={0} max={100} value={Math.round(layer.y)} onChange={(n) => patchLayer({ y: n })} />
            <Range label={`Scale ${Math.round(layer.scale)}%`} min={35} max={200} value={Math.round(layer.scale)} onChange={(n) => patchLayer({ scale: n })} />
            <Range label={`Angle ${Math.round(layer.angle)}°`} min={-45} max={45} value={Math.round(layer.angle)} onChange={(n) => patchLayer({ angle: n })} />
          </>
        ) : null}
        {showBuilding ? (
          <>
            <Segmented
              label="Building mode"
              value={doc.layout.buildingMode}
              options={BUILDING_MODES.map((mode) => [mode.id, mode.label])}
              onChange={(v) => onLayout({ buildingMode: v as LayoutState['buildingMode'] })}
            />
            <Range
              label={`Building floors ${doc.layout.buildingFloors}`}
              min={2}
              max={12}
              value={doc.layout.buildingFloors}
              onChange={(n) => onLayout({ buildingFloors: n })}
            />
            <Range
              label={`Building bays ${doc.layout.buildingBays}`}
              min={1}
              max={6}
              value={doc.layout.buildingBays}
              onChange={(n) => onLayout({ buildingBays: n })}
            />
          </>
        ) : null}
        {parts.length > 0 ? (
          <div className="field">
            <span className="label">Element parts</span>
            <p className="hint">Click a part on the page, or set its colour here.</p>
            {parts.map((part) => (
              <div className={`part-edit${doc.layout.selectedPart === part.id ? ' is-on' : ''}`} id={`part-row-${part.id}`} key={part.id}>
                <button type="button" className="ghost" onClick={() => onLayout({ selectedPart: part.id })}>
                  {part.label}
                </button>
                {isStyleablePart(part.id) ? (
                  <div className="segmented">
                    {PART_STYLES.map((style) => (
                      <button
                        key={style.id}
                        type="button"
                        className={styleForPart(doc.layout, part.id) === style.id ? 'is-on' : ''}
                        onClick={() =>
                          onLayout({
                            partStyles: { ...doc.layout.partStyles, [part.id]: style.id as PartStyle },
                            selectedPart: part.id,
                          })
                        }
                      >
                        {style.label}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="swatch-row">
                  {PART_COLOURS.map((swatch) => (
                    <button
                      key={swatch.id}
                      type="button"
                      title={swatch.label}
                      className={colourForPart(doc.layout, part.id) === swatch.id ? 'is-on' : ''}
                      style={{ background: swatch.hex || '#8D949D' }}
                      onClick={() =>
                        onLayout({
                          partColours: { ...doc.layout.partColours, [part.id]: swatch.id as PartColour },
                          selectedPart: part.id,
                        })
                      }
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </Accordion>

      {showLots ? (
        <Accordion title="Smart Land Lots" open={open.lots || showLots} onToggle={() => toggle('lots')}>
          <Segmented
            label="Lot style"
            value={doc.layout.lotStyle}
            options={[
              ['angled', 'Angled'],
              ['flat', 'Flat plan'],
            ]}
            onChange={(v) => onLayout({ lotStyle: v as LotStyle, drawing: true })}
          />
          <div className="segmented">
            <button
              type="button"
              className={doc.layout.showLotSqm ? 'is-on' : ''}
              onClick={() => onLayout({ showLotSqm: !doc.layout.showLotSqm })}
            >
              Show m² on lots
            </button>
            <button
              type="button"
              className={doc.layout.showLotNumbers ? 'is-on' : ''}
              onClick={() => onLayout({ showLotNumbers: !doc.layout.showLotNumbers })}
            >
              Show lot numbers
            </button>
          </div>
          <div className="stepper">
            <button
              type="button"
              onClick={() => {
                const lots = makeLots(doc.layout.lots.length - 1, doc.layout.lots)
                onLayout({ lots, drawing: true })
                if (template.id === 'S03') {
                  onCopy('figure', String(lots.length))
                  onCopy('finding', `1 block into ${lots.length} lots`)
                }
              }}
            >
              −
            </button>
            <input
              type="number"
              min={1}
              max={30}
              value={doc.layout.lots.length}
              aria-label="Lot count"
              onChange={(e) => {
                const lots = makeLots(Number(e.target.value), doc.layout.lots)
                onLayout({ lots, drawing: true })
                if (template.id === 'S03') {
                  onCopy('figure', String(lots.length))
                  onCopy('finding', `1 block into ${lots.length} lots`)
                }
              }}
            />
            <button
              type="button"
              onClick={() => {
                const lots = makeLots(doc.layout.lots.length + 1, doc.layout.lots)
                onLayout({ lots, drawing: true })
                if (template.id === 'S03') {
                  onCopy('figure', String(lots.length))
                  onCopy('finding', `1 block into ${lots.length} lots`)
                }
              }}
            >
              +
            </button>
          </div>
          <p className="hint">
            {doc.layout.lots.length} lots, {formatM2(totalSqm(doc.layout.lots))} total.
          </p>
          {doc.layout.lots.map((lot, i) => (
            <div className={`lot-edit${doc.layout.selectedPart === `lot-${i}` ? ' is-on' : ''}`} id={`part-row-lot-${i}`} key={lot.id}>
              <input
                type="text"
                value={lot.label}
                aria-label={`Lot ${i + 1} number`}
                onChange={(e) => {
                  const lots = cloneLots(doc.layout.lots)
                  lots[i] = { ...lots[i], label: e.target.value }
                  onLayout({ lots })
                }}
              />
              <input
                type="number"
                min={0}
                value={lot.sqm}
                aria-label={`Lot ${i + 1} m²`}
                onChange={(e) => {
                  const lots = cloneLots(doc.layout.lots)
                  lots[i] = { ...lots[i], sqm: Number(e.target.value) }
                  onLayout({ lots })
                }}
              />
              <select
                value={lot.colour === 'accent' ? 'coral' : lot.colour === 'mist' ? 'paper' : lot.colour}
                aria-label={`Lot ${i + 1} colour`}
                onChange={(e) => {
                  const lots = cloneLots(doc.layout.lots)
                  lots[i] = { ...lots[i], colour: e.target.value as LotColour }
                  onLayout({ lots })
                }}
              >
                <option value="default">Default</option>
                <option value="cobalt">Cobalt</option>
                <option value="coral">Deep coral</option>
                <option value="lamp">Lamp</option>
                <option value="basalt">Basalt</option>
                <option value="paper">Paper</option>
              </select>
            </div>
          ))}
        </Accordion>
      ) : null}

      {showPhoto ? (
        <Accordion title="Photo & Mask" open={open.photo} onToggle={() => toggle('photo')}>
          {controls.includes('photoSide') || controls.includes('photoSideAll') ? (
            <Segmented
              label="Photo position"
              value={doc.layout.photoSide}
              options={
                controls.includes('photoSideAll')
                  ? [
                      ['top', 'Top'],
                      ['bottom', 'Bottom'],
                      ['left', 'Left'],
                      ['right', 'Right'],
                    ]
                  : [
                      ['left', 'Left'],
                      ['right', 'Right'],
                    ]
              }
              onChange={(v) => onLayout({ photoSide: v as LayoutState['photoSide'] })}
            />
          ) : null}
          {controls.includes('mask') ? (
            <>
              <Segmented
                label="Mask anchor"
                value={doc.layout.maskAnchor}
                options={[
                  ['upper-left', 'Upper left'],
                  ['upper-right', 'Upper right'],
                  ['lower-left', 'Lower left'],
                  ['lower-right', 'Lower right'],
                  ['centre', 'Centre'],
                ]}
                onChange={(v) => onLayout({ maskAnchor: v as LayoutState['maskAnchor'] })}
              />
              <Range
                label={`Mask width ${doc.layout.maskWidth}%`}
                min={32}
                max={78}
                value={doc.layout.maskWidth}
                onChange={(n) => onLayout({ maskWidth: n })}
              />
            </>
          ) : (
            <p className="hint">Photo crop and focal point stay in the Photo tab.</p>
          )}
          {controls.includes('split') ? (
            <Range
              label={`Split ${doc.layout.splitRatio}/${100 - doc.layout.splitRatio}`}
              min={28}
              max={78}
              value={doc.layout.splitRatio}
              onChange={(n) => onLayout({ splitRatio: n })}
            />
          ) : null}
        </Accordion>
      ) : null}
    </div>
  )
}
