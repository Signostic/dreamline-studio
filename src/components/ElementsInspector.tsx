import { useState } from 'react'
import { Accordion } from './ui'
import { Icon } from './Icon'
import { BUILDING_MODES } from './ArchElements'
import { ElementThumb } from './ElementThumb'
import { NumberControl, ResetButton } from './NumberControl'
import {
  ELEMENT_GROUPS,
  POSITION_MAX,
  POSITION_MIN,
  SCALE_MAX,
  SCALE_MIN,
  SNAP_POSITIONS,
  elementLabel,
  makeLayer,
  patchLayerSettings,
} from '../lib/elements'
import {
  ACCENT_SIDES,
  COPY_PRESETS,
  FRAME_SIDES,
  MAX_BASEMENTS,
  MAX_TOWERS,
  NORTH_POSITIONS,
  PHOTO_TREATMENTS,
  TWIN_PRESETS,
  cloneSettings,
  defaultBars,
  defaultFacts,
  defaultSegments,
  defaultSettings,
  defaultStageLabels,
  fyLabel,
  fyList,
  libraryPhotoRef,
  settingsOf,
} from '../lib/elementSettings'
import { DEFAULT_LAYOUT } from '../lib/layout'
import { cloneLots, formatM2, makeLots, totalSqm, WEEDON_LOTS } from '../lib/lots'
import {
  colourForPart,
  defaultPartStyle,
  mirrorForPart,
  partsForKind,
  PART_COLOURS,
  PART_STYLES,
  purgeElementParts,
  styleForPart,
} from '../lib/parts'
import { EVENING_PHOTOS, photoFromLibrary } from '../data/photos'
import type {
  ArchElementKind,
  ArchElementLayer,
  Cantilever,
  ElementPhotoRef,
  ElementSettings,
  FactDirection,
  LayoutState,
  LibraryPhoto,
  LotColour,
  LotStyle,
  PartColour,
  PhotoFollow,
  RatioLabelMode,
  StudioDoc,
  TemplateDef,
} from '../types'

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

const PHOTO_SOURCES: { id: PhotoFollow; label: string; hint: string }[] = [
  { id: 'background', label: 'Page photo', hint: 'The page photo, fitted inside this shape.' },
  { id: 'library', label: 'Choose photo', hint: '' },
  {
    id: 'backdrop',
    label: 'Background photo',
    hint: 'Treats the part of the page photo that sits under this shape. Move the shape and the treated part moves with it.',
  },
]

function PhotoPicker({
  label,
  value,
  library,
  pageHasPhoto,
  onChange,
}: {
  label: string
  value: ElementPhotoRef
  library: LibraryPhoto[]
  pageHasPhoto: boolean
  onChange: (next: ElementPhotoRef) => void
}) {
  const source = PHOTO_SOURCES.find((item) => item.id === value.follow) ?? PHOTO_SOURCES[0]
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="segmented">
        {PHOTO_SOURCES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={value.follow === item.id ? 'is-on' : ''}
            onClick={() =>
              onChange(item.id === 'library' && !value.src ? libraryPhotoRef(0) : { ...value, follow: item.id })
            }
          >
            {item.label}
          </button>
        ))}
      </div>
      {source.hint ? <p className="hint">{source.hint}</p> : null}
      {value.follow === 'backdrop' && !pageHasPhoto ? (
        <p className="warn">This layout has no page photo to treat. Pick a layout with a photo, or choose a photo here.</p>
      ) : null}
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
      ) : null}
    </div>
  )
}

const NO_LABELS: ArchElementKind[] = [
  'building', 'lot-grid', 'skewed-window', 'twin-windows', 'pull-quote', 'site-grid', 'l-frame', 'podium-tower', 'facade-matrix', 'registration-grid',
]

type NumberKey = {
  [K in keyof ElementSettings]: ElementSettings[K] extends number ? K : never
}[keyof ElementSettings]

/** Treating a photo in place shows nothing until a treatment is on, so start with monochrome. */
function treatWhenInPlace(settings: ElementSettings, photo: ElementPhotoRef): Partial<ElementSettings> {
  return photo.follow === 'backdrop' && settings.photoTreatment === 'original' ? { photoTreatment: 'monochrome' } : {}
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

  const pageHasPhoto = template.photoSlots > 0 && Boolean(doc.photos[0]?.src)

  /** Puts the shared lot and facade settings back too, because those live on the page. */
  const sharedDefaults = (kind: ArchElementKind): Partial<LayoutState> => {
    if (kind === 'lot-grid') {
      return {
        lots: cloneLots(template.defaultLayout.lots ?? WEEDON_LOTS),
        lotStyle: template.defaultLayout.lotStyle ?? DEFAULT_LAYOUT.lotStyle,
        showLotSqm: true,
        showLotNumbers: true,
      }
    }
    if (kind === 'facade-matrix') {
      return {
        buildingFloors: template.defaultLayout.buildingFloors ?? DEFAULT_LAYOUT.buildingFloors,
        buildingBays: template.defaultLayout.buildingBays ?? DEFAULT_LAYOUT.buildingBays,
      }
    }
    return {}
  }

  const replaceLayer = (layer: ArchElementLayer, extra: Partial<LayoutState> = {}) =>
    onLayout({ selectedElementId: layer.id, elements: doc.layout.elements.map((item) => (item.id === layer.id ? layer : item)), ...extra })

  const resetControls = (layer: ArchElementLayer) =>
    replaceLayer({ ...layer, settings: defaultSettings(layer.kind) }, sharedDefaults(layer.kind))

  const resetParts = (layer: ArchElementLayer) => onLayout(purgeElementParts(doc.layout, layer.id))

  const resetToGuidelines = (layer: ArchElementLayer) =>
    replaceLayer(
      { ...layer, scale: 100, angle: 0, settings: defaultSettings(layer.kind) },
      { ...sharedDefaults(layer.kind), ...purgeElementParts(doc.layout, layer.id) },
    )

  const resetToStart = (layer: ArchElementLayer) => {
    const start = layer.initial
    if (!start) return
    const clear = purgeElementParts(doc.layout, layer.id)
    replaceLayer(
      { ...layer, x: start.x, y: start.y, scale: start.scale, angle: start.angle, settings: cloneSettings(start.settings) },
      {
        ...sharedDefaults(layer.kind),
        ...clear,
        partColours: { ...clear.partColours, ...start.partColours },
        partStyles: { ...clear.partStyles, ...start.partStyles },
        partMirrors: { ...clear.partMirrors, ...start.partMirrors },
      },
    )
  }

  /** Controls for one element. Each knows its design-guideline value and can go back to it. */
  const controlsFor = (item: ArchElementLayer, settings: ElementSettings) => {
    const base = defaultSettings(item.kind)
    const changed = (keys: (keyof ElementSettings)[]) =>
      keys.some((key) => JSON.stringify(settings[key]) !== JSON.stringify(base[key]))
    const back = (label: string, ...keys: (keyof ElementSettings)[]) => (
      <ResetButton
        label={label}
        show={changed(keys)}
        onClick={() => updateSettings(item, Object.fromEntries(keys.map((key) => [key, structuredClone(base[key])])))}
      />
    )
    const num = (key: NumberKey, label: string, min: number, max: number, unit = '') => (
      <NumberControl label={label} unit={unit} min={min} max={max} value={settings[key]} base={base[key]} onChange={(n) => updateSettings(item, { [key]: n })} />
    )
    const choice = <K extends keyof ElementSettings>(key: K, label: string, options: { id: ElementSettings[K]; label: string }[]) => (
      <div className="field" data-control={label}>
        <span className="label with-reset">
          {label} {back(label, key)}
        </span>
        <div className="segmented">
          {options.map((option) => (
            <button
              key={String(option.id)}
              type="button"
              className={settings[key] === option.id ? 'is-on' : ''}
              onClick={() => updateSettings(item, { [key]: option.id })}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    )
    const toggle = (key: keyof ElementSettings, label: string) => (
      <div className="toggle-row">
        <button
          type="button"
          className={settings[key] ? 'is-on' : ''}
          aria-pressed={Boolean(settings[key])}
          onClick={() => updateSettings(item, { [key]: !settings[key] })}
        >
          {label}
        </button>
        {back(label, key)}
      </div>
    )
    const swatches = (key: 'quoteColour' | 'datumNumberColour' | 'barNumberColour' | 'axisLabelColour' | 'treatmentColour', label: string) => (
      <div className="field" data-control={label}>
        <span className="label with-reset">
          {label} {back(label, key)}
        </span>
        <div className="swatch-row">
          {PART_COLOURS.map((swatch) => (
            <button
              key={swatch.id}
              type="button"
              title={swatch.label}
              className={settings[key] === swatch.id ? 'is-on' : ''}
              style={{ background: swatch.hex || '#8D949D' }}
              onClick={() => updateSettings(item, { [key]: swatch.id as PartColour })}
            />
          ))}
        </div>
      </div>
    )
    /** Length and place of an accent line on its edge. The three buttons are the usual spots. */
    const alongEdge = (upright: boolean, length: number, position: number, set: (next: { length?: number; position?: number }) => void, baseLength: number, name: string) => (
      <>
        <NumberControl label={`${name} length`} unit="%" min={5} max={100} value={length} base={baseLength} onChange={(n) => set({ length: n })} />
        <NumberControl label={`${name} start`} unit="%" min={0} max={100} value={position} base={0} onChange={(n) => set({ position: n })} />
        <div className="segmented">
          {[0, 50, 100].map((spot, i) => (
            <button key={spot} type="button" className={position === spot ? 'is-on' : ''} onClick={() => set({ position: spot })}>
              {(upright ? ['From top', 'Centred', 'From bottom'] : ['From left', 'Centred', 'From right'])[i]}
            </button>
          ))}
        </div>
        {length === 100 ? <p className="hint">The line fills its edge. Shorten it to move it along.</p> : null}
      </>
    )
    return { num, choice, toggle, swatches, alongEdge, back }
  }

  return (
    <div className="panel-block">
      <h3>Elements</h3>
      <button type="button" className="solid add-element-toggle" onClick={() => setPickerOpen((open) => !open)}>
        + Add element
      </button>
      {pickerOpen ? (
        <div className="element-picker" style={{ marginTop: 10 }}>
          {ELEMENT_GROUPS.map((group) => (
            <div key={group.label} className="element-group">
              <h4>{group.label}</h4>
              <div className="element-tiles">
                {group.kinds.map((kind) => (
                  <button key={kind} type="button" onClick={() => addElement(kind)}>
                    <ElementThumb kind={kind} layout={doc.layout} photo={doc.photos[0]?.src ? doc.photos[0] : photoFromLibrary(EVENING_PHOTOS[0])} />
                    <span>{elementLabel(kind)}</span>
                  </button>
                ))}
              </div>
            </div>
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
            const { num, choice, toggle, swatches, alongEdge, back } = controlsFor(item, settings)
            const start = item.initial
            return (
              <section key={item.id} className={`element-card${open ? ' is-open' : ''}${item.id === doc.layout.selectedElementId ? ' is-on' : ''}`}>
                <button
                  type="button"
                  className="element-card-head"
                  onClick={() => {
                    setExpanded((current) => ({ ...current, [item.id]: !open }))
                    onLayout({ selectedElementId: item.id })
                  }}
                >
                  <span>
                    {elementLabel(item.kind)} #{index + 1}
                    {item.hidden ? ' · hidden' : ''}
                  </span>
                  <Icon name="chevron" size={14} />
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
                          const copy = makeLayer(item.kind, { ...item, id: undefined, initial: undefined, x: item.x + 6, y: item.y + 6 }, doc.layout)
                          const carry = <T,>(map: Record<string, T>) => ({
                            ...map,
                            ...Object.fromEntries(
                              Object.entries(map)
                                .filter(([key]) => key.startsWith(`${item.id}::`))
                                .map(([key, entry]) => [key.replace(item.id, copy.id), entry]),
                            ),
                          })
                          onLayout({
                            elements: [...doc.layout.elements, copy],
                            selectedElementId: copy.id,
                            partColours: carry(doc.layout.partColours),
                            partStyles: carry(doc.layout.partStyles),
                            partMirrors: carry(doc.layout.partMirrors),
                          })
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
                        aria-pressed={Boolean(item.locked)}
                        title="Stops the element moving when you click the page"
                        onClick={() => updateLayer(item.id, { locked: !item.locked })}
                      >
                        {item.locked ? 'Unlock' : 'Lock'}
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
                    <NumberControl label="X position" unit="%" min={POSITION_MIN} max={POSITION_MAX} value={item.x} base={start?.x ?? 50} onChange={(n) => updateLayer(item.id, { x: n })} />
                    <NumberControl label="Y position" unit="%" min={POSITION_MIN} max={POSITION_MAX} value={item.y} base={start?.y ?? 50} onChange={(n) => updateLayer(item.id, { y: n })} />
                    <NumberControl label="Scale" unit="%" min={SCALE_MIN} max={SCALE_MAX} value={item.scale} base={start?.scale ?? 100} onChange={(n) => updateLayer(item.id, { scale: n })} />
                    <NumberControl label="Angle" unit="°" min={-180} max={180} value={item.angle} base={start?.angle ?? 0} onChange={(n) => updateLayer(item.id, { angle: n })} />
                    <div className="reset-group">
                      <button type="button" onClick={() => resetToStart(item)}>
                        Back to starting preset
                      </button>
                      <button type="button" onClick={() => resetToGuidelines(item)}>
                        Reset to design guidelines
                      </button>
                      <button type="button" onClick={() => resetControls(item)}>
                        Reset controls
                      </button>
                      <button type="button" onClick={() => resetParts(item)}>
                        Reset parts
                      </button>
                    </div>

                    <Accordion small
                      title="Element controls"
                      open={detailOpen}
                      onToggle={() => setSectionOpen((current) => ({ ...current, [detailKey]: !detailOpen }))}
                    >
                      {item.kind === 'building' ? (
                        <>
                          {choice('buildingMode', 'Building mode', BUILDING_MODES)}
                          {num('floors', 'Building floors', 2, 40)}
                          {num('bays', 'Building bays', 1, 40)}
                          {num('isoSlope', 'Projection angle', -20, 80)}
                          {num('isoShear', 'Parallelogram shift', -40, 40)}
                        </>
                      ) : null}

                      {item.kind === 'facade-matrix' ? (
                        <>
                          <NumberControl label="Building floors" min={2} max={12} value={doc.layout.buildingFloors} base={sharedDefaults(item.kind).buildingFloors ?? 4} onChange={(n) => onLayout({ buildingFloors: n })} />
                          <NumberControl label="Building bays" min={1} max={6} value={doc.layout.buildingBays} base={sharedDefaults(item.kind).buildingBays ?? 2} onChange={(n) => onLayout({ buildingBays: n })} />
                        </>
                      ) : null}

                      {item.kind === 'skewed-window' ? (
                        <>
                          <PhotoPicker
                            label="Aperture photo"
                            value={settings.photo}
                            library={photos}
                            pageHasPhoto={pageHasPhoto}
                            onChange={(photo) => updateSettings(item, { photo, ...treatWhenInPlace(settings, photo) })}
                          />
                          {choice('photoTreatment', 'Photo treatment', PHOTO_TREATMENTS)}
                          {num('photoOpacity', 'Opacity', 0, 100, '%')}
                          {settings.photo.follow === 'backdrop' ? null : num('photoRotate', 'Photo rotation', -180, 180, '°')}
                          {toggle('borderOn', 'Border')}
                          {settings.borderOn ? num('borderWeight', 'Border weight', 1, 12) : null}
                          {settings.photoTreatment !== 'original' && settings.photoTreatment !== 'monochrome' ? swatches('treatmentColour', 'Treatment colour') : null}
                        </>
                      ) : null}

                      {item.kind === 'twin-windows' ? (
                        <>
                          <div className="field">
                            <span className="label with-reset">
                              Arrangement {back('Arrangement', 'twinLayout', 'twinSizeA', 'twinSizeB', 'twinMirrorA', 'twinMirrorB')}
                            </span>
                            <div className="segmented">
                              {TWIN_PRESETS.map((preset) => (
                                <button
                                  key={preset.id}
                                  type="button"
                                  className={Object.entries(preset.settings).every(([key, value]) => settings[key as keyof ElementSettings] === value) ? 'is-on' : ''}
                                  onClick={() => updateSettings(item, preset.settings)}
                                >
                                  {preset.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          {num('twinSizeA', 'Aperture 1 size', 20, 100, '%')}
                          {num('twinSizeB', 'Aperture 2 size', 20, 100, '%')}
                          {num('twinGap', 'Gap between apertures', 0, 40, '%')}
                          {toggle('twinMirrorA', 'Mirror aperture 1')}
                          {toggle('twinMirrorB', 'Mirror aperture 2')}
                          {choice('samePhoto', 'Photos', [
                            { id: false, label: 'Two photos' },
                            { id: true, label: 'Same photo across both' },
                          ])}
                          <PhotoPicker
                            label={settings.samePhoto ? 'Photo for both apertures' : 'Aperture 1 photo'}
                            value={settings.photo}
                            library={photos}
                            pageHasPhoto={pageHasPhoto}
                            onChange={(photo) => updateSettings(item, { photo, ...treatWhenInPlace(settings, photo) })}
                          />
                          {!settings.samePhoto ? (
                            <PhotoPicker
                              label="Aperture 2 photo"
                              value={settings.photoB}
                              library={photos}
                              pageHasPhoto={pageHasPhoto}
                              onChange={(photoB) => updateSettings(item, { photoB, ...treatWhenInPlace(settings, photoB) })}
                            />
                          ) : null}
                          {choice('photoTreatment', 'Photo treatment', PHOTO_TREATMENTS)}
                          {num('photoOpacity', 'Opacity', 0, 100, '%')}
                          {settings.photo.follow === 'backdrop' && (settings.samePhoto || settings.photoB.follow === 'backdrop') ? null : num('photoRotate', 'Photo rotation', -180, 180, '°')}
                          {toggle('borderOn', 'Border')}
                          {settings.borderOn ? num('borderWeight', 'Border weight', 1, 12) : null}
                          {settings.photoTreatment !== 'original' && settings.photoTreatment !== 'monochrome' ? swatches('treatmentColour', 'Treatment colour') : null}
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
                          {choice('factDirection', 'Facts run', [
                            { id: 'stack' as FactDirection, label: 'Vertical' },
                            { id: 'row' as FactDirection, label: 'Horizontal' },
                          ])}
                          {num('factGap', 'Distance between facts', 0, 160)}
                          {settings.factGap === 0 ? <p className="hint">0 spreads the facts evenly across the element.</p> : null}
                          {choice('factRuleSide', 'Accent rule side', ACCENT_SIDES)}
                          {alongEdge(
                            settings.factRuleSide === 'left' || settings.factRuleSide === 'right',
                            settings.factRuleLength,
                            settings.factRulePosition,
                            ({ length, position }) =>
                              updateSettings(item, { factRuleLength: length ?? settings.factRuleLength, factRulePosition: position ?? settings.factRulePosition }),
                            100,
                            'Accent rule',
                          )}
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
                          {toggle('stageLabelMatchAccent', 'Match labels to accent')}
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

                      {item.kind === 'bar-chart' || item.kind === 'trend-line' ? (
                        <>
                          <div className="field">
                            <label htmlFor={`data-${item.id}`}>Rows, one a line as Label: value</label>
                            <textarea id={`data-${item.id}`} rows={5} value={settings.data} onChange={(e) => updateSettings(item, { data: e.target.value })} />
                          </div>
                          <div className="field">
                            <label htmlFor={`unit-${item.id}`}>What is measured</label>
                            <input id={`unit-${item.id}`} type="text" value={settings.dataUnit} onChange={(e) => updateSettings(item, { dataUnit: e.target.value })} />
                          </div>
                          {num('dataLead', 'Leading mark, 0 for automatic', 0, 20)}
                        </>
                      ) : null}

                      {item.kind === 'scale-bar' ? num('scaleLength', 'Length shown', 1, 1000, ' m') : null}

                      {item.kind === 'callout' ? (
                        <>
                          <div className="field">
                            <label htmlFor={`callout-${item.id}`}>Label</label>
                            <textarea id={`callout-${item.id}`} value={settings.quote} onChange={(e) => updateSettings(item, { quote: e.target.value })} />
                          </div>
                          {num('quoteSize', 'Label size', 8, 120)}
                          {choice('barSide', 'Line runs to the', ACCENT_SIDES)}
                          {num('barLength', 'Line length', 5, 100, '%')}
                          {num('barThickness', 'Line weight', 2, 18)}
                          {swatches('quoteColour', 'Label colour')}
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
                          {num('quoteSize', 'Quote size', 8, 120)}
                          {swatches('quoteColour', 'Quote colour')}
                          {choice('barSide', 'Accent bar side', ACCENT_SIDES)}
                          {alongEdge(
                            settings.barSide === 'left' || settings.barSide === 'right',
                            settings.barLength,
                            settings.barPosition,
                            ({ length, position }) =>
                              updateSettings(item, { barLength: length ?? settings.barLength, barPosition: position ?? settings.barPosition }),
                            100,
                            'Accent bar',
                          )}
                          {num('barThickness', 'Accent bar thickness', 2, 18)}
                          {num('barGap', 'Distance from quote', 0, 80)}
                        </>
                      ) : null}

                      {item.kind === 'elevation-ruler' ? (
                        <>
                          {toggle('datumMatchAccent', 'Match each number and line to its datum colour')}
                          {settings.datumMatchAccent ? (
                            <p className="hint">Set each datum colour under Element parts. Its number and line follow.</p>
                          ) : (
                            swatches('datumNumberColour', 'Number colour')
                          )}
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
                          {choice('barHeightMode', 'Height method', [
                            { id: 'percent', label: 'Out of 100%' },
                            { id: 'individual', label: 'Individual height' },
                          ])}
                          {num('barWidth', 'Bar width', 4, 64, '%')}
                          {toggle('barNumberMatchAccent', 'Match labels to accent')}
                          {settings.barNumberMatchAccent ? null : swatches('barNumberColour', 'Label colour')}
                          <p className="hint">Long labels wrap under their bar. Press Enter for a new line.</p>
                          {settings.bars.map((bar, i) => (
                            <div className="label-edit" key={i}>
                              <textarea
                                rows={2}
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
                          {num('frameWidth', 'Width', 20, 100, '%')}
                          {num('frameHeight', 'Height', 20, 100, '%')}
                          {num('frameThickness', 'Frame thickness', 1, 18)}
                          {FRAME_SIDES.filter((side) => settings.frameSides[side.id]).map((side) => (
                            <div key={side.id}>
                              {alongEdge(
                                side.id === 'left' || side.id === 'right',
                                settings.frameSpans[side.id].length,
                                settings.frameSpans[side.id].start,
                                ({ length, position }) =>
                                  updateSettings(item, {
                                    frameSpans: {
                                      ...settings.frameSpans,
                                      [side.id]: {
                                        length: length ?? settings.frameSpans[side.id].length,
                                        start: position ?? settings.frameSpans[side.id].start,
                                      },
                                    },
                                  }),
                                100,
                                `${side.label} line`,
                              )}
                            </div>
                          ))}
                        </>
                      ) : null}

                      {item.kind === 'site-grid' || item.kind === 'north-datum' ? (
                        <>
                          {item.kind === 'north-datum' ? choice('northPosition', 'Place N', NORTH_POSITIONS) : null}
                          {num('gridCols', 'Vertical lines', 2, 12)}
                          {num('gridRows', 'Horizontal lines', 2, 12)}
                          <p className="hint">Colour and style the vertical and horizontal lines separately under Element parts.</p>
                        </>
                      ) : null}

                      {item.kind === 'podium-tower' ? (
                        <>
                          {choice('towerLayout', 'Towers', [
                            { id: 'stacked', label: 'Stacked blocks' },
                            { id: 'side', label: 'Side by side' },
                          ])}
                          {num('towerCount', 'Tower count', 1, MAX_TOWERS)}
                          {num('towerGap', 'Distance between towers', 0, 24)}
                          {num('podiumWidth', 'Podium width', 40, 100, '%')}
                          {num('towerWidth', 'Tower width', 16, 80, '%')}
                          {num('basementCount', 'Basements', 0, MAX_BASEMENTS)}
                          <div className="field">
                            <span className="label with-reset">Each tower {back('Each tower', 'towers')}</span>
                            {settings.towers.map((tower, i) => {
                              const change = (partial: Partial<typeof tower>) =>
                                updateSettings(item, { towers: settings.towers.map((row, index) => (index === i ? { ...row, ...partial } : row)) })
                              return (
                                <div className="tower-edit" key={i}>
                                  <span>{i + 1}</span>
                                  <select aria-label={`Tower ${i + 1} cantilever`} value={tower.cantilever} onChange={(e) => change({ cantilever: e.target.value as Cantilever })}>
                                    <option value="none">No cantilever</option>
                                    <option value="left">Cantilever left</option>
                                    <option value="right">Cantilever right</option>
                                  </select>
                                  <input type="number" min={5} max={60} disabled={tower.cantilever === 'none'} title="Overhang %" aria-label={`Tower ${i + 1} overhang %`} value={tower.overhang} onChange={(e) => change({ overhang: Number(e.target.value) })} />
                                  {settings.towerLayout === 'side' ? (
                                    <input type="number" min={10} max={100} title="Height %" aria-label={`Tower ${i + 1} height %`} value={tower.height} onChange={(e) => change({ height: Number(e.target.value) })} />
                                  ) : null}
                                </div>
                              )
                            })}
                            <p className="hint">{settings.towerLayout === 'side' ? 'Numbers are overhang %, then height %.' : 'The number is overhang %.'}</p>
                          </div>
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
                          {choice('ratioLabelMode', 'Labels show', [
                            { id: 'numbers' as RatioLabelMode, label: 'Numbers' },
                            { id: 'labels' as RatioLabelMode, label: 'Your words' },
                            { id: 'both' as RatioLabelMode, label: 'Both' },
                          ])}
                          {toggle('ratioMatchAccent', 'Match labels to accent')}
                          <p className="hint">Long labels wrap under their segment. Press Enter for a new line.</p>
                          {settings.segments.map((segment, i) => (
                            <div className="label-edit" key={i}>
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
                              <textarea
                                rows={2}
                                value={segment.label}
                                aria-label={`Segment ${i + 1} label`}
                                onChange={(e) => {
                                  const segments = settings.segments.map((row, index) =>
                                    index === i ? { ...row, label: e.target.value } : row,
                                  )
                                  updateSettings(item, {
                                    segments,
                                    ratioLabelMode: settings.ratioLabelMode === 'numbers' ? 'labels' : settings.ratioLabelMode,
                                  })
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
                          {choice('fyHighlight', 'Highlighted year', [
                            { id: 0, label: 'None' },
                            ...fyList(settings.fyStart, settings.fyEnd).map((year) => ({ id: year, label: fyLabel(year) })),
                          ])}
                          <p className="hint">The highlighted year takes the colour you give its marker under Element parts.</p>
                          {choice('axisDirection', 'Axis runs', [
                            { id: 'horizontal', label: 'Horizontal' },
                            { id: 'vertical', label: 'Vertical' },
                          ])}
                          {num('axisSpacing', 'Distance between years', 20, 250, '%')}
                          {swatches('axisLabelColour', 'Year colour')}
                          {toggle('axisLabelMatch', 'Years follow their marker colours')}
                          {toggle('axisLineOn', 'Connecting line')}
                          {settings.axisLineOn ? num('axisLineWeight', 'Line thickness', 1, 12) : null}
                        </>
                      ) : null}

                      {item.kind === 'registration-grid' ? (
                        <>
                          {choice('accentSide', 'Accent side', ACCENT_SIDES)}
                          {alongEdge(
                            settings.accentSide === 'left' || settings.accentSide === 'right',
                            settings.accentLength,
                            settings.accentPosition,
                            ({ length, position }) =>
                              updateSettings(item, { accentLength: length ?? settings.accentLength, accentPosition: position ?? settings.accentPosition }),
                            32,
                            'Accent line',
                          )}
                          {num('regCols', 'Vertical lines', 2, 12)}
                          {num('regRows', 'Horizontal lines', 2, 12)}
                        </>
                      ) : null}

                      {NO_LABELS.includes(item.kind) ? null : num('labelSize', 'Text size', 50, 400, '%')}
                    </Accordion>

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
                              <ResetButton
                                label={part.label}
                                show={[doc.layout.partColours, doc.layout.partStyles, doc.layout.partMirrors].some((map) => partId in map)}
                                onClick={() => {
                                  const without = <T,>(map: Record<string, T>) =>
                                    Object.fromEntries(Object.entries(map).filter(([key]) => key !== partId)) as Record<string, T>
                                  onLayout({
                                    partColours: without(doc.layout.partColours),
                                    partStyles: without(doc.layout.partStyles),
                                    partMirrors: without(doc.layout.partMirrors),
                                  })
                                }}
                              />
                              <div className="segmented">
                                {PART_STYLES.map((style) => (
                                  <button
                                    key={style.id}
                                    type="button"
                                    className={styleForPart(doc.layout, partId, defaultPartStyle(localId)) === style.id ? 'is-on' : ''}
                                    onClick={() =>
                                      onLayout({
                                        partStyles: { ...doc.layout.partStyles, [partId]: style.id },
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
                                        partColours: { ...doc.layout.partColours, [partId]: swatch.id },
                                        selectedPart: partId,
                                      })
                                    }
                                  />
                                ))}
                              </div>
                              {styleForPart(doc.layout, partId, defaultPartStyle(localId)) === 'striped' ? (
                                <div className="toggle-row">
                                  <button
                                    type="button"
                                    className={mirrorForPart(doc.layout, partId) ? 'is-on' : ''}
                                    aria-pressed={mirrorForPart(doc.layout, partId)}
                                    onClick={() =>
                                      onLayout({
                                        partMirrors: { ...doc.layout.partMirrors, [partId]: !mirrorForPart(doc.layout, partId) },
                                        selectedPart: partId,
                                      })
                                    }
                                  >
                                    Mirror stripes
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          )
                        })}
                      </div>
                    ) : null}
                    <p className="hint">{template.code} · drag this element on the page, move the sliders or type a number.</p>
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
