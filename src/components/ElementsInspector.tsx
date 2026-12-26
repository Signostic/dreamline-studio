import { useState } from 'react'
import { BUILDING_MODES } from './ArchElements'
import { ELEMENT_KINDS, SNAP_POSITIONS, elementLabel, makeLayer } from '../lib/elements'
import { colourForPart, partsForKind, PART_COLOURS, PART_STYLES, purgeElementParts, styleForPart } from '../lib/parts'
import type { ArchElementKind, LayoutState, PartColour, PartStyle, StudioDoc, TemplateDef } from '../types'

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

export function ElementsInspector({
  doc,
  template,
  onLayout,
}: {
  doc: StudioDoc
  template: TemplateDef
  onLayout: (partial: Partial<LayoutState>) => void
}) {
  const [pickerOpen, setPickerOpen] = useState(false)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  const addElement = (kind: ArchElementKind) => {
    const next = makeLayer(kind, {
      x: 50 + doc.layout.elements.length * 4,
      y: 50 + doc.layout.elements.length * 3,
    })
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
            const parts = partsForKind(item.kind, doc.layout)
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
                          const copy = makeLayer(item.kind, { ...item, id: undefined, x: item.x + 6, y: item.y + 6 })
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
                          onClick={() =>
                            onLayout({
                              selectedElementId: item.id,
                              elements: doc.layout.elements.map((layer) =>
                                layer.id === item.id ? { ...layer, x: snap.x, y: snap.y } : layer,
                              ),
                            })
                          }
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
                      onChange={(n) =>
                        onLayout({
                          selectedElementId: item.id,
                          elements: doc.layout.elements.map((layer) => (layer.id === item.id ? { ...layer, x: n } : layer)),
                        })
                      }
                    />
                    <Range
                      label={`Y position ${Math.round(item.y)}%`}
                      min={0}
                      max={100}
                      value={Math.round(item.y)}
                      onChange={(n) =>
                        onLayout({
                          selectedElementId: item.id,
                          elements: doc.layout.elements.map((layer) => (layer.id === item.id ? { ...layer, y: n } : layer)),
                        })
                      }
                    />
                    <Range
                      label={`Scale ${Math.round(item.scale)}%`}
                      min={35}
                      max={200}
                      value={Math.round(item.scale)}
                      onChange={(n) =>
                        onLayout({
                          selectedElementId: item.id,
                          elements: doc.layout.elements.map((layer) =>
                            layer.id === item.id ? { ...layer, scale: n } : layer,
                          ),
                        })
                      }
                    />
                    <Range
                      label={`Angle ${Math.round(item.angle)}°`}
                      min={-45}
                      max={45}
                      value={Math.round(item.angle)}
                      onChange={(n) =>
                        onLayout({
                          selectedElementId: item.id,
                          elements: doc.layout.elements.map((layer) =>
                            layer.id === item.id ? { ...layer, angle: n } : layer,
                          ),
                        })
                      }
                    />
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
                                  className={doc.layout.buildingMode === mode.id ? 'is-on' : ''}
                                  onClick={() => onLayout({ buildingMode: mode.id })}
                                >
                                  {mode.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : null}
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
                        {parts.map((part) => {
                          const partId = `${item.id}::${part.id}`
                          return (
                            <div
                              className={`part-edit${doc.layout.selectedPart === partId ? ' is-on' : ''}`}
                              id={`part-row-${partId}`}
                              key={partId}
                            >
                              <button type="button" className="ghost" onClick={() => onLayout({ selectedPart: partId, selectedElementId: item.id })}>
                                {part.label}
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
