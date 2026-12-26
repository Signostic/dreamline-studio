import { useState, type ReactNode } from 'react'
import { BUILDING_MODES } from './ArchElements'
import { ELEMENT_KINDS, SNAP_POSITIONS, elementLabel, makeLayer, patchLayerSettings } from '../lib/elements'
import {
  ACCENT_SIDES,
  COPY_PRESETS,
  FRAME_SIDES,
  PHOTO_TREATMENTS,
  defaultBars,
  defaultFacts,
  defaultSegments,
  defaultStageLabels,
  fyLabel,
  fyList,
  libraryPhotoRef,
  settingsOf,
} from '../lib/elementSettings'
import { cloneLots, formatM2, makeLots, totalSqm } from '../lib/lots'
import { colourForPart, partsForKind, PART_COLOURS, PART_STYLES, purgeElementParts, styleForPart } from '../lib/parts'
import { EVENING_PHOTOS, photoFromLibrary } from '../data/photos'
import type {
  AccentSide,
  ArchElementKind,
  ArchElementLayer,
  BarHeightMode,
  BuildingMode,
  ElementPhotoRef,
  ElementSettings,
  LayoutState,
  LibraryPhoto,
  LotColour,
  LotStyle,
  PartColour,
  PartStyle,
  PhotoTreatment,
  StudioDoc,
  TemplateDef,
} from '../types'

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

function Stepper({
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
      <span className="label">{label}</span>
      <div className="stepper">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))}>
          −
        </button>
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          aria-label={label}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))}>
          +
        </button>
      </div>
    </div>
  )
}

function MiniAccordion({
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
    <section className={`mini-accordion${open ? ' is-open' : ''}`}>
      <button type="button" className="mini-accordion-head" onClick={onToggle}>
        <span>{title}</span>
        <span aria-hidden="true">{open ? '–' : '+'}</span>
      </button>
      {open ? <div className="mini-accordion-body">{children}</div> : null}
    </section>
  )
}

function PhotoPicker({
  label,
  value,
  library,
  onChange,
}: {
  label: string
  value: ElementPhotoRef
  library: LibraryPhoto[]
  onChange: (next: ElementPhotoRef) => void
}) {
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="segmented">
        <button
          type="button"
          className={value.follow === 'background' ? 'is-on' : ''}
          onClick={() => onChange({ ...value, follow: 'background', name: 'Page background' })}
        >
          Page photo
        </button>
        <button
          type="button"
          className={value.follow === 'library' ? 'is-on' : ''}
          onClick={() =>
            onChange(
              value.src
                ? { ...value, follow: 'library' }
                : { ...libraryPhotoRef(0), follow: 'library' },
            )
          }
        >
          Choose photo
        </button>
      </div>
      {value.follow === 'library' ? (
        <div className="element-photo-grid">
          {library.map((item) => (
            <button
              key={item.id}
              type="button"
              className={value.src === item.src ? 'is-on' : ''}
              title={item.name}
              onClick={() => {
                const photo = photoFromLibrary(item)
                onChange({
                  follow: 'library',
                  src: photo.src,
                  name: photo.name,
                  focalX: photo.focalX,
                  focalY: photo.focalY,
                  zoom: photo.zoom,
                })
              }}
            >
              <img src={item.src} alt="" />
            </button>
          ))}
        </div>
      ) : (
        <p className="hint">This aperture follows the page background photo.</p>
      )}
    </div>
  )
}

export function ElementsInspector({
  doc,
  template,
  library,
  onLayout,
}: {
  doc: StudioDoc
  template: TemplateDef
  library?: LibraryPhoto[]
  onLayout: (partial: Partial<LayoutState>) => void
}) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [sectionOpen, setSectionOpen] = useState<Record<string, boolean>>({})
  const photos = library && library.length > 0 ? library : EVENING_PHOTOS

  const addElement = (kind: ArchElementKind) => {
    const next = makeLayer(
      kind,
      {
        x: 50 + doc.layout.elements.length * 4,
        y: 50 + doc.layout.elements.length * 3,
      },
      doc.layout,
    )
    onLayout({
      elements: [...doc.layout.elements, next],
      selectedElementId: next.id,
      archElement: next.kind,
      graphic: true,
      drawing: kind === 'lot-grid' ? true : doc.layout.drawing,
    })
    setExpanded((current) => ({ ...current, [next.id]: true }))
    setPickerOpen(false)
  }

  const updateLayer = (layerId: string, partial: Partial<ArchElementLayer>) => {
    onLayout({
      selectedElementId: layerId,
      elements: doc.layout.elements.map((layer) => (layer.id === layerId ? { ...layer, ...partial } : layer)),
    })
  }

  const updateSettings = (layer: ArchElementLayer, partial: Partial<ElementSettings>) => {
    onLayout({
      selectedElementId: layer.id,
      elements: patchLayerSettings(doc.layout.elements, layer.id, partial, doc.layout),
    })
  }

  return (
    <div className="panel-block">
      <h3>Elements</h3>
      <button type="button" className="solid add-element-toggle" onClick={() => setPickerOpen((open) => !open)}>
        + Add element {pickerOpen ? '▴' : '▾'}
      </button>
      {pickerOpen ? (
        <div className="element-picker" style={{ marginTop: 10 }}>
          {ELEMENT_KINDS.map((item) => (
            <button key={item.id} type="button" onClick={() => addElement(item.id)}>
              + {item.label}
            </button>
          ))}
        </div>
      ) : null}
      {doc.layout.elements.length === 0 ? (
        <p className="hint" style={{ marginTop: 12 }}>
          No elements yet. Open Add element and pick one.
        </p>
      ) : (
        <div className="element-cards">
          {doc.layout.elements.map((item, index) => {
            const open = expanded[item.id] ?? item.id === doc.layout.selectedElementId
            const settings = settingsOf(item, doc.layout)
            const parts = partsForKind(item.kind, doc.layout, item)
            const detailKey = `${item.id}-detail`
            const detailOpen = sectionOpen[detailKey] ?? true
            return (
              <section key={item.id} className={`element-card${item.id === doc.layout.selectedElementId ? ' is-on' : ''}`}>
                <button
                  type="button"
                  className="element-card-head"
                  onClick={() => {
                    setExpanded((current) => ({ ...current, [item.id]: !open }))
                    onLayout({ selectedElementId: item.id })
                  }}
                >
                  <span>
                    {open ? '▾' : '▸'} {elementLabel(item.kind)} #{index + 1}
                    {item.hidden ? ' · hidden' : ''}
                  </span>
                </button>
                {open ? (
                  <div className="element-card-body">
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
                        onClick={() => {
                          const copy = makeLayer(item.kind, { ...item, id: undefined, x: item.x + 6, y: item.y + 6 }, doc.layout)
                          onLayout({ elements: [...doc.layout.elements, copy], selectedElementId: copy.id })
                          setExpanded((current) => ({ ...current, [copy.id]: true }))
                        }}
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onLayout({
                            elements: doc.layout.elements.map((layerItem) =>
                              layerItem.id === item.id ? { ...layerItem, hidden: !layerItem.hidden } : layerItem,
                            ),
                          })
                        }
                      >
                        {item.hidden ? 'Show' : 'Hide'}
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => {
                          const elements = doc.layout.elements.filter((layerItem) => layerItem.id !== item.id)
                          const purged = purgeElementParts(doc.layout, item.id)
                          onLayout({
                            elements,
                            selectedElementId: elements[0]?.id ?? '',
                            archElement: elements[0]?.kind ?? 'none',
                            ...purged,
                          })
                        }}
                      >
                        ×
                      </button>
                    </div>
                    <div className="segmented">
                      {SNAP_POSITIONS.map((snap) => (
                        <button
                          key={snap.id}
                          type="button"
                          onClick={() => updateLayer(item.id, { x: snap.x, y: snap.y })}
                        >
                          {snap.label}
                        </button>
                      ))}
                    </div>
                    <Range
                      label={`X position ${Math.round(item.x)}%`}
                      min={0}
                      max={100}
                      value={Math.round(item.x)}
                      onChange={(n) => updateLayer(item.id, { x: n })}
                    />
                    <Range
                      label={`Y position ${Math.round(item.y)}%`}
                      min={0}
                      max={100}
                      value={Math.round(item.y)}
                      onChange={(n) => updateLayer(item.id, { y: n })}
                    />
                    <Range
                      label={`Scale ${Math.round(item.scale)}%`}
                      min={35}
                      max={200}
                      value={Math.round(item.scale)}
                      onChange={(n) => updateLayer(item.id, { scale: n })}
                    />
                    <Range
                      label={`Angle ${Math.round(item.angle)}°`}
                      min={-180}
                      max={180}
                      value={Math.round(item.angle)}
                      onChange={(n) => updateLayer(item.id, { angle: n })}
                    />

                    <MiniAccordion
                      title="Element controls"
                      open={detailOpen}
                      onToggle={() => setSectionOpen((current) => ({ ...current, [detailKey]: !detailOpen }))}
                    >
                      {item.kind === 'building' || item.kind === 'facade-matrix' ? (
                        <>
                          {item.kind === 'building' ? (
                            <div className="field">
                              <span className="label">Building mode</span>
                              <div className="segmented">
                                {BUILDING_MODES.map((mode) => (
                                  <button
                                    key={mode.id}
                                    type="button"
                                    className={settings.buildingMode === mode.id ? 'is-on' : ''}
                                    onClick={() => updateSettings(item, { buildingMode: mode.id as BuildingMode })}
                                  >
                                    {mode.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ) : null}
                          <Range
                            label={`Building floors ${item.kind === 'building' ? settings.floors : doc.layout.buildingFloors}`}
                            min={2}
                            max={item.kind === 'building' ? 40 : 12}
                            value={item.kind === 'building' ? settings.floors : doc.layout.buildingFloors}
                            onChange={(n) =>
                              item.kind === 'building'
                                ? updateSettings(item, { floors: n })
                                : onLayout({ buildingFloors: n })
                            }
                          />
                          <Range
                            label={`Building bays ${item.kind === 'building' ? settings.bays : doc.layout.buildingBays}`}
                            min={1}
                            max={item.kind === 'building' ? 40 : 6}
                            value={item.kind === 'building' ? settings.bays : doc.layout.buildingBays}
                            onChange={(n) =>
                              item.kind === 'building' ? updateSettings(item, { bays: n }) : onLayout({ buildingBays: n })
                            }
                          />
                          {item.kind === 'building' ? (
                            <>
                              <Range
                                label={`Projection angle ${settings.isoSlope}`}
                                min={-20}
                                max={80}
                                value={settings.isoSlope}
                                onChange={(n) => updateSettings(item, { isoSlope: n })}
                              />
                              <Range
                                label={`Parallelogram shift ${settings.isoShear}`}
                                min={-40}
                                max={40}
                                value={settings.isoShear}
                                onChange={(n) => updateSettings(item, { isoShear: n })}
                              />
                            </>
                          ) : null}
                        </>
                      ) : null}

                      {item.kind === 'skewed-window' ? (
                        <>
                          <PhotoPicker
                            label="Aperture photo"
                            value={settings.photo}
                            library={photos}
                            onChange={(photo) => updateSettings(item, { photo })}
                          />
                          <div className="segmented">
                            <button
                              type="button"
                              className={settings.borderOn ? 'is-on' : ''}
                              onClick={() => updateSettings(item, { borderOn: !settings.borderOn })}
                            >
                              Border {settings.borderOn ? 'on' : 'off'}
                            </button>
                          </div>
                          <Range
                            label={`Border weight ${settings.borderWeight}`}
                            min={1}
                            max={12}
                            value={settings.borderWeight}
                            onChange={(n) => updateSettings(item, { borderWeight: n })}
                          />
                          <div className="field">
                            <span className="label">Photo treatment</span>
                            <div className="segmented">
                              {PHOTO_TREATMENTS.map((treatment) => (
                                <button
                                  key={treatment.id}
                                  type="button"
                                  className={settings.photoTreatment === treatment.id ? 'is-on' : ''}
                                  onClick={() => updateSettings(item, { photoTreatment: treatment.id as PhotoTreatment })}
                                >
                                  {treatment.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <Range
                            label={`Photo rotation ${settings.photoRotate}°`}
                            min={-180}
                            max={180}
                            value={settings.photoRotate}
                            onChange={(n) => updateSettings(item, { photoRotate: n })}
                          />
                        </>
                      ) : null}

                      {item.kind === 'twin-windows' ? (
                        <>
                          <div className="segmented">
                            <button
                              type="button"
                              className={!settings.samePhoto ? 'is-on' : ''}
                              onClick={() => updateSettings(item, { samePhoto: false })}
                            >
                              Two photos
                            </button>
                            <button
                              type="button"
                              className={settings.samePhoto ? 'is-on' : ''}
                              onClick={() => updateSettings(item, { samePhoto: true })}
                            >
                              Same photo across both
                            </button>
                          </div>
                          <PhotoPicker
                            label="Aperture 1 photo"
                            value={settings.photo}
                            library={photos}
                            onChange={(photo) => updateSettings(item, { photo })}
                          />
                          {!settings.samePhoto ? (
                            <PhotoPicker
                              label="Aperture 2 photo"
                              value={settings.photoB}
                              library={photos}
                              onChange={(photoB) => updateSettings(item, { photoB })}
                            />
                          ) : (
                            <p className="hint">One photograph is masked continuously across both apertures.</p>
                          )}
                          <Range
                            label={`Photo rotation ${settings.photoRotate}°`}
                            min={-180}
                            max={180}
                            value={settings.photoRotate}
                            onChange={(n) => updateSettings(item, { photoRotate: n })}
                          />
                        </>
                      ) : null}

                      {item.kind === 'lot-grid' ? (
                        <>
                          <div className="field">
                            <span className="label">Lot style</span>
                            <div className="segmented">
                              {(['angled', 'flat'] as LotStyle[]).map((style) => (
                                <button
                                  key={style}
                                  type="button"
                                  className={doc.layout.lotStyle === style ? 'is-on' : ''}
                                  onClick={() => onLayout({ lotStyle: style, drawing: true })}
                                >
                                  {style === 'angled' ? 'Angled' : 'Flat plan'}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="segmented">
                            <button
                              type="button"
                              className={doc.layout.showLotSqm ? 'is-on' : ''}
                              onClick={() => onLayout({ showLotSqm: !doc.layout.showLotSqm })}
                            >
                              Show m²
                            </button>
                            <button
                              type="button"
                              className={doc.layout.showLotNumbers ? 'is-on' : ''}
                              onClick={() => onLayout({ showLotNumbers: !doc.layout.showLotNumbers })}
                            >
                              Show lot numbers
                            </button>
                          </div>
                          <Stepper
                            label="Parcel count"
                            min={1}
                            max={30}
                            value={doc.layout.lots.length}
                            onChange={(n) => onLayout({ lots: makeLots(n, doc.layout.lots), drawing: true })}
                          />
                          <p className="hint">
                            {doc.layout.lots.length} lots, {formatM2(totalSqm(doc.layout.lots))} total.
                          </p>
                          {doc.layout.lots.map((lot, i) => (
                            <div className="lot-edit" key={lot.id}>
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
                        </>
                      ) : null}

                      {item.kind === 'key-fact-stack' ? (
                        <>
                          <Stepper
                            label="Facts"
                            min={1}
                            max={10}
                            value={settings.facts.length}
                            onChange={(n) => updateSettings(item, { facts: defaultFacts(n, settings.facts) })}
                          />
                          {settings.facts.map((fact, i) => (
                            <div className="fact-edit" key={i}>
                              <input
                                type="text"
                                value={fact.value}
                                aria-label={`Fact ${i + 1} number`}
                                onChange={(e) => {
                                  const facts = settings.facts.map((row, index) =>
                                    index === i ? { ...row, value: e.target.value } : row,
                                  )
                                  updateSettings(item, { facts })
                                }}
                              />
                              <input
                                type="text"
                                value={fact.label}
                                aria-label={`Fact ${i + 1} name`}
                                onChange={(e) => {
                                  const facts = settings.facts.map((row, index) =>
                                    index === i ? { ...row, label: e.target.value } : row,
                                  )
                                  updateSettings(item, { facts })
                                }}
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  updateSettings(item, {
                                    facts: defaultFacts(Math.max(1, settings.facts.length - 1), settings.facts.filter((_, index) => index !== i)),
                                  })
                                }
                              >
                                ×
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            className="ghost"
                            onClick={() => updateSettings(item, { facts: defaultFacts(settings.facts.length + 1, settings.facts) })}
                          >
                            + Add fact
                          </button>
                        </>
                      ) : null}

                      {item.kind === 'stage-strip' ? (
                        <>
                          <Stepper
                            label="Stages"
                            min={2}
                            max={10}
                            value={settings.stages}
                            onChange={(n) =>
                              updateSettings(item, { stages: n, stageLabels: defaultStageLabels(n, settings.stageLabels) })
                            }
                          />
                          <div className="segmented">
                            <button
                              type="button"
                              className={settings.stageLabelMatchAccent ? 'is-on' : ''}
                              onClick={() => updateSettings(item, { stageLabelMatchAccent: !settings.stageLabelMatchAccent })}
                            >
                              Match labels to accent
                            </button>
                          </div>
                          {settings.stageLabels.map((stage, i) => (
                            <div className="fact-edit" key={i}>
                              <input
                                type="text"
                                value={stage.code}
                                aria-label={`Stage ${i + 1} code`}
                                onChange={(e) => {
                                  const stageLabels = settings.stageLabels.map((row, index) =>
                                    index === i ? { ...row, code: e.target.value } : row,
                                  )
                                  updateSettings(item, { stageLabels })
                                }}
                              />
                              <input
                                type="text"
                                value={stage.title}
                                aria-label={`Stage ${i + 1} milestone`}
                                placeholder="Milestone"
                                onChange={(e) => {
                                  const stageLabels = settings.stageLabels.map((row, index) =>
                                    index === i ? { ...row, title: e.target.value } : row,
                                  )
                                  updateSettings(item, { stageLabels })
                                }}
                              />
                            </div>
                          ))}
                        </>
                      ) : null}

                      {item.kind === 'pull-quote' ? (
                        <>
                          <div className="field">
                            <label htmlFor={`quote-${item.id}`}>Quote</label>
                            <textarea
                              id={`quote-${item.id}`}
                              value={settings.quote}
                              onChange={(e) => updateSettings(item, { quote: e.target.value })}
                            />
                          </div>
                          <div className="field">
                            <span className="label">Copy presets</span>
                            <div className="preset-list">
                              {COPY_PRESETS.map((preset) => (
                                <button key={preset} type="button" onClick={() => updateSettings(item, { quote: preset })}>
                                  {preset}
                                </button>
                              ))}
                            </div>
                          </div>
                          <Range
                            label={`Quote size ${settings.quoteSize}`}
                            min={12}
                            max={48}
                            value={settings.quoteSize}
                            onChange={(n) => updateSettings(item, { quoteSize: n })}
                          />
                          <div className="field">
                            <span className="label">Quote colour</span>
                            <div className="swatch-row">
                              {PART_COLOURS.map((swatch) => (
                                <button
                                  key={swatch.id}
                                  type="button"
                                  title={swatch.label}
                                  className={settings.quoteColour === swatch.id ? 'is-on' : ''}
                                  style={{ background: swatch.hex || '#8D949D' }}
                                  onClick={() => updateSettings(item, { quoteColour: swatch.id as PartColour })}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="field">
                            <span className="label">Accent bar side</span>
                            <div className="segmented">
                              {ACCENT_SIDES.map((side) => (
                                <button
                                  key={side.id}
                                  type="button"
                                  className={settings.barSide === side.id ? 'is-on' : ''}
                                  onClick={() => updateSettings(item, { barSide: side.id as AccentSide })}
                                >
                                  {side.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <Range
                            label={`Accent bar length ${settings.barLength}%`}
                            min={12}
                            max={100}
                            value={settings.barLength}
                            onChange={(n) => updateSettings(item, { barLength: n })}
                          />
                          <Range
                            label={`Accent bar thickness ${settings.barThickness}`}
                            min={2}
                            max={18}
                            value={settings.barThickness}
                            onChange={(n) => updateSettings(item, { barThickness: n })}
                          />
                          <Range
                            label={`Accent bar offset ${settings.barOffset}`}
                            min={0}
                            max={80}
                            value={settings.barOffset}
                            onChange={(n) => updateSettings(item, { barOffset: n })}
                          />
                        </>
                      ) : null}

                      {item.kind === 'elevation-ruler' ? (
                        <>
                          <div className="segmented">
                            <button
                              type="button"
                              className={settings.datumMatchAccent ? 'is-on' : ''}
                              onClick={() => updateSettings(item, { datumMatchAccent: !settings.datumMatchAccent })}
                            >
                              Match numbers to accent colour
                            </button>
                          </div>
                          <div className="field">
                            <span className="label">Number colour</span>
                            <div className="swatch-row">
                              {PART_COLOURS.map((swatch) => (
                                <button
                                  key={swatch.id}
                                  type="button"
                                  title={swatch.label}
                                  className={settings.datumNumberColour === swatch.id ? 'is-on' : ''}
                                  style={{ background: swatch.hex || '#8D949D' }}
                                  onClick={() => updateSettings(item, { datumNumberColour: swatch.id as PartColour })}
                                />
                              ))}
                            </div>
                          </div>
                        </>
                      ) : null}

                      {item.kind === 'massing-bars' ? (
                        <>
                          <Stepper
                            label="Bars"
                            min={1}
                            max={12}
                            value={settings.bars.length}
                            onChange={(n) => updateSettings(item, { bars: defaultBars(n, settings.bars) })}
                          />
                          <div className="field">
                            <span className="label">Height method</span>
                            <div className="segmented">
                              {(
                                [
                                  ['percent', 'Out of 100%'],
                                  ['individual', 'Individual height'],
                                ] as [BarHeightMode, string][]
                              ).map(([id, label]) => (
                                <button
                                  key={id}
                                  type="button"
                                  className={settings.barHeightMode === id ? 'is-on' : ''}
                                  onClick={() => updateSettings(item, { barHeightMode: id })}
                                >
                                  {label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <Range
                            label={`Bar width ${settings.barWidth}%`}
                            min={8}
                            max={64}
                            value={settings.barWidth}
                            onChange={(n) => updateSettings(item, { barWidth: n })}
                          />
                          <div className="segmented">
                            <button
                              type="button"
                              className={settings.barNumberMatchAccent ? 'is-on' : ''}
                              onClick={() => updateSettings(item, { barNumberMatchAccent: !settings.barNumberMatchAccent })}
                            >
                              Match numbers to accent
                            </button>
                          </div>
                          {settings.bars.map((bar, i) => (
                            <div className="fact-edit" key={i}>
                              <input
                                type="text"
                                value={bar.label}
                                aria-label={`Bar ${i + 1} label`}
                                onChange={(e) => {
                                  const bars = settings.bars.map((row, index) =>
                                    index === i ? { ...row, label: e.target.value } : row,
                                  )
                                  updateSettings(item, { bars })
                                }}
                              />
                              <input
                                type="number"
                                min={4}
                                max={settings.barHeightMode === 'percent' ? 100 : 400}
                                value={bar.height}
                                aria-label={`Bar ${i + 1} height`}
                                onChange={(e) => {
                                  const bars = settings.bars.map((row, index) =>
                                    index === i ? { ...row, height: Number(e.target.value) } : row,
                                  )
                                  updateSettings(item, { bars })
                                }}
                              />
                            </div>
                          ))}
                        </>
                      ) : null}

                      {item.kind === 'l-frame' ? (
                        <>
                          <div className="field">
                            <span className="label">Frame sides</span>
                            <div className="segmented">
                              {FRAME_SIDES.map((side) => (
                                <button
                                  key={side.id}
                                  type="button"
                                  className={settings.frameSides[side.id] ? 'is-on' : ''}
                                  onClick={() =>
                                    updateSettings(item, {
                                      frameSides: { ...settings.frameSides, [side.id]: !settings.frameSides[side.id] },
                                    })
                                  }
                                >
                                  {side.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <Range
                            label={`Width ${settings.frameWidth}%`}
                            min={20}
                            max={100}
                            value={settings.frameWidth}
                            onChange={(n) => updateSettings(item, { frameWidth: n })}
                          />
                          <Range
                            label={`Height ${settings.frameHeight}%`}
                            min={20}
                            max={100}
                            value={settings.frameHeight}
                            onChange={(n) => updateSettings(item, { frameHeight: n })}
                          />
                          <Range
                            label={`Frame thickness ${settings.frameThickness}`}
                            min={1}
                            max={18}
                            value={settings.frameThickness}
                            onChange={(n) => updateSettings(item, { frameThickness: n })}
                          />
                        </>
                      ) : null}

                      {item.kind === 'site-grid' || item.kind === 'north-datum' ? (
                        <>
                          <Stepper
                            label="Columns"
                            min={2}
                            max={12}
                            value={settings.gridCols}
                            onChange={(n) => updateSettings(item, { gridCols: n })}
                          />
                          <Stepper
                            label="Rows"
                            min={2}
                            max={12}
                            value={settings.gridRows}
                            onChange={(n) => updateSettings(item, { gridRows: n })}
                          />
                        </>
                      ) : null}

                      {item.kind === 'podium-tower' ? (
                        <>
                          <Stepper
                            label="Towers"
                            min={1}
                            max={6}
                            value={settings.towerCount}
                            onChange={(n) => updateSettings(item, { towerCount: n })}
                          />
                          <Range
                            label={`Podium width ${settings.podiumWidth}%`}
                            min={40}
                            max={100}
                            value={settings.podiumWidth}
                            onChange={(n) => updateSettings(item, { podiumWidth: n })}
                          />
                          <Range
                            label={`Tower width ${settings.towerWidth}%`}
                            min={16}
                            max={80}
                            value={settings.towerWidth}
                            onChange={(n) => updateSettings(item, { towerWidth: n })}
                          />
                        </>
                      ) : null}

                      {item.kind === 'ratio-split' ? (
                        <>
                          <Stepper
                            label="Segments"
                            min={2}
                            max={8}
                            value={settings.segments.length}
                            onChange={(n) => updateSettings(item, { segments: defaultSegments(n, settings.segments) })}
                          />
                          <div className="segmented">
                            <button
                              type="button"
                              className={settings.ratioKeepNumbers ? 'is-on' : ''}
                              onClick={() => updateSettings(item, { ratioKeepNumbers: true })}
                            >
                              Keep numbers
                            </button>
                            <button
                              type="button"
                              className={!settings.ratioKeepNumbers ? 'is-on' : ''}
                              onClick={() => updateSettings(item, { ratioKeepNumbers: false })}
                            >
                              Custom labels
                            </button>
                          </div>
                          <div className="segmented">
                            <button
                              type="button"
                              className={settings.ratioMatchAccent ? 'is-on' : ''}
                              onClick={() => updateSettings(item, { ratioMatchAccent: !settings.ratioMatchAccent })}
                            >
                              Match labels to accent
                            </button>
                          </div>
                          {settings.segments.map((segment, i) => (
                            <div className="fact-edit" key={i}>
                              <input
                                type="number"
                                min={1}
                                value={segment.value}
                                aria-label={`Segment ${i + 1} value`}
                                onChange={(e) => {
                                  const segments = settings.segments.map((row, index) =>
                                    index === i ? { ...row, value: Number(e.target.value) } : row,
                                  )
                                  updateSettings(item, { segments })
                                }}
                              />
                              <input
                                type="text"
                                value={segment.label}
                                aria-label={`Segment ${i + 1} label`}
                                onChange={(e) => {
                                  const segments = settings.segments.map((row, index) =>
                                    index === i ? { ...row, label: e.target.value } : row,
                                  )
                                  updateSettings(item, { segments })
                                }}
                              />
                            </div>
                          ))}
                        </>
                      ) : null}

                      {item.kind === 'milestone-axis' ? (
                        <>
                          <Stepper
                            label="Start FY"
                            min={10}
                            max={40}
                            value={settings.fyStart}
                            onChange={(n) => updateSettings(item, { fyStart: n, fyEnd: Math.max(settings.fyEnd, n + 1) })}
                          />
                          <Stepper
                            label="End FY"
                            min={11}
                            max={45}
                            value={settings.fyEnd}
                            onChange={(n) => updateSettings(item, { fyEnd: n, fyStart: Math.min(settings.fyStart, n - 1) })}
                          />
                          <div className="field">
                            <span className="label">Highlighted year</span>
                            <div className="segmented">
                              {fyList(settings.fyStart, settings.fyEnd).map((year) => (
                                <button
                                  key={year}
                                  type="button"
                                  className={settings.fyHighlight === year ? 'is-on' : ''}
                                  onClick={() => updateSettings(item, { fyHighlight: year })}
                                >
                                  {fyLabel(year)}
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      ) : null}

                      {item.kind === 'registration-grid' ? (
                        <>
                          <div className="field">
                            <span className="label">Accent side</span>
                            <div className="segmented">
                              {ACCENT_SIDES.map((side) => (
                                <button
                                  key={side.id}
                                  type="button"
                                  className={settings.accentSide === side.id ? 'is-on' : ''}
                                  onClick={() => updateSettings(item, { accentSide: side.id as AccentSide })}
                                >
                                  {side.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <Range
                            label={`Accent length ${settings.accentLength}%`}
                            min={8}
                            max={100}
                            value={settings.accentLength}
                            onChange={(n) => updateSettings(item, { accentLength: n })}
                          />
                          <Stepper
                            label="Columns"
                            min={2}
                            max={12}
                            value={settings.regCols}
                            onChange={(n) => updateSettings(item, { regCols: n })}
                          />
                          <Stepper
                            label="Rows"
                            min={2}
                            max={12}
                            value={settings.regRows}
                            onChange={(n) => updateSettings(item, { regRows: n })}
                          />
                        </>
                      ) : null}
                    </MiniAccordion>

                    {parts.length > 0 ? (
                      <div className="field">
                        <span className="label">Element parts</span>
                        {parts.length > 20 ? (
                          <p className="hint">Click a window on the page to style it. Outer outline stays listed here.</p>
                        ) : null}
                        {(parts.length > 20 ? parts.filter((part) => part.id === 'building-outline' || part.id === 'window-selected') : parts).map((part) => {
                          const selectedLocal = doc.layout.selectedPart.startsWith(`${item.id}::`)
                            ? doc.layout.selectedPart.slice(item.id.length + 2)
                            : ''
                          const localId = part.id === 'window-selected' ? selectedLocal || 'window-L1' : part.id
                          const partId = `${item.id}::${localId}`
                          return (
                            <div
                              className={`part-edit${doc.layout.selectedPart === partId ? ' is-on' : ''}`}
                              id={`part-row-${partId}`}
                              key={partId}
                            >
                              <button type="button" className="ghost" onClick={() => onLayout({ selectedPart: partId, selectedElementId: item.id })}>
                                {part.id === 'window-selected' ? selectedLocal || 'Selected window' : part.label}
                              </button>
                              <div className="segmented">
                                {PART_STYLES.map((style) => (
                                  <button
                                    key={style.id}
                                    type="button"
                                    className={styleForPart(doc.layout, partId) === style.id ? 'is-on' : ''}
                                    onClick={() =>
                                      onLayout({
                                        partStyles: { ...doc.layout.partStyles, [partId]: style.id as PartStyle },
                                        selectedPart: partId,
                                      })
                                    }
                                  >
                                    {style.label}
                                  </button>
                                ))}
                              </div>
                              <div className="swatch-row">
                                {PART_COLOURS.map((swatch) => (
                                  <button
                                    key={swatch.id}
                                    type="button"
                                    title={swatch.label}
                                    className={colourForPart(doc.layout, partId) === swatch.id ? 'is-on' : ''}
                                    style={{ background: swatch.hex || '#8D949D' }}
                                    onClick={() =>
                                      onLayout({
                                        partColours: { ...doc.layout.partColours, [partId]: swatch.id as PartColour },
                                        selectedPart: partId,
                                      })
                                    }
                                  />
                                ))}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    ) : null}
                    <p className="hint">{template.code} · drag this element on the page, or use the sliders.</p>
                  </div>
                ) : null}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
