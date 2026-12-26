import { useEffect, useRef, useState } from 'react'
import { TemplateCanvas } from './templates/TemplateCanvas'
import { CATEGORIES, FORMATS, sizeById, sizeFormat, templateById, TEMPLATES } from './data/templates'
import type { ControlId, FormatId } from './types'
import { DATE_LINE, FINAL_LINES, PROJECTS } from './data/copy'
import {
  defaultPhotos,
  EVENING_PHOTOS,
  photosFromIds,
  isMostlyGrey,
  photoFromLibrary,
} from './data/photos'
import { BELIEF_LINES, BELIEFS, checkCopy, stripTitleStop } from './lib/brand'
import { mergeLayout } from './lib/layout'
import { deleteDraft, duplicateDraft, loadDrafts, upsertDraft } from './lib/drafts'
import { exportPdf, exportPdfPages, exportPng } from './lib/export'
import type {
  Category,
  Draft,
  LayoutState,
  LibraryPhoto,
  PhotoState,
  StudioDoc,
  Surface,
  TemplateDef,
} from './types'
import { isStandaloneDisplay, type BeforeInstallPromptEvent } from './pwa'

type Tab = 'photo' | 'layout' | 'copy' | 'export'
type Cat = Category | 'all'
type FormatFilter = FormatId | 'all'

const LEGACY_CONTROLS: Record<string, ControlId[]> = {
  S01: ['mask'],
  S02: ['photoSideAll', 'split'],
  S03: ['figurePos', 'drawing'],
  S04: ['belief'],
  S05: ['photoSide', 'split', 'join'],
  S06: ['graphic', 'textPos'],
  B01: ['mask'],
  B02: ['lframe'],
  B03: ['mask', 'pair'],
  B04: ['photoSide', 'join'],
  B05: ['photoOn'],
  B06: ['graphic', 'logoPos'],
  R01: ['figures', 'photoOn'],
  R02: ['figurePos', 'panel'],
  R03: ['photoSide', 'mask'],
  R04: ['columns'],
  R05: ['stages'],
  L01: ['drawing', 'cardView'],
  L02: ['photoOn', 'photoTopSide'],
  L03: ['photoSideAll', 'split', 'join'],
}

function controlsFor(id: string, controls?: ControlId[]): ControlId[] {
  return controls ?? LEGACY_CONTROLS[id] ?? []
}

function makeDoc(templateId: string): StudioDoc {
  const template = templateById(templateId)
  return {
    templateId,
    sizeId: template.defaultSize,
    surface: template.defaultSurface,
    accent: false,
    photos: template.defaultPhotoIds
      ? photosFromIds(template.defaultPhotoIds, Math.max(template.photoSlots, 1))
      : defaultPhotos(Math.max(template.photoSlots, 1)),
    layout: (() => {
      const layout = mergeLayout(template.defaultLayout)
      const controls = controlsFor(template.id, template.controls)
      if (!controls.includes('join') && template.defaultLayout.join == null) {
        layout.join = 'straight'
      }
      return layout
    })(),
    copy: { ...template.defaultCopy },
  }
}

function displaySize(doc: StudioDoc) {
  const template = templateById(doc.templateId)
  const size = sizeById(template, doc.sizeId)
  if ((doc.templateId === 'L01' || doc.templateId === 'L22') && doc.layout.cardView === 'both') {
    return { ...size, height: size.height * 2, label: `${size.label}, front and back` }
  }
  return size
}

export default function App() {
  const [doc, setDoc] = useState<StudioDoc>(() => makeDoc('S01'))
  const [tab, setTab] = useState<Tab>('photo')
  const [cat, setCat] = useState<Cat>('all')
  const [query, setQuery] = useState('')
  const [format, setFormat] = useState<FormatFilter>('all')
  const [slot, setSlot] = useState(0)
  const [library, setLibrary] = useState<LibraryPhoto[]>(EVENING_PHOTOS)
  const [drafts, setDrafts] = useState<Draft[]>(() => loadDrafts())
  const [draftName, setDraftName] = useState('Sky Gardens window')
  const [status, setStatus] = useState('')
  const [greyWarn, setGreyWarn] = useState('')
  const [over, setOver] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const exportRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(0.4)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() => isStandaloneDisplay())
  const [offlineReady, setOfflineReady] = useState(false)
  const [online, setOnline] = useState(() => navigator.onLine)

  const template = templateById(doc.templateId)
  const size = displaySize(doc)
  const exportSize = sizeById(template, doc.sizeId)
  const photo = doc.photos[slot] ?? doc.photos[0]
  const titleKeys = template.slots.filter((s) => s.kind === 'title').map((s) => s.key)
  const flags = checkCopy(doc.copy, titleKeys)

  const needle = query.trim().toLowerCase()
  const visible = TEMPLATES.filter((t) => {
    if (cat !== 'all' && t.category !== cat) return false
    if (format !== 'all' && !t.sizes.some((size) => sizeFormat(size) === format)) return false
    if (!needle) return true
    return `${t.code} ${t.name} ${t.job} ${t.category}`.toLowerCase().includes(needle)
  })
  const controls = controlsFor(template.id, template.controls)
  const canInstall = Boolean(installEvent) && !installed
  const offlineLabel = !online
    ? offlineReady
      ? 'Offline, studio cached'
      : 'Offline'
    : offlineReady
      ? 'Offline ready'
      : import.meta.env.PROD
        ? 'Caching for offline'
        : ''

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const measure = () => {
      const pad = 56
      const sx = (el.clientWidth - pad) / size.width
      const sy = (el.clientHeight - pad) / size.height
      setFit(Math.max(0.08, Math.min(sx, sy)))
    }
    measure()
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(measure)
    })
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
    }
  }, [size.width, size.height, status])

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setInstallEvent(null)
    }
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)

    let cancelled = false
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.ready.then(async () => {
        const cacheNames = await caches.keys()
        const studioCache = cacheNames.find((name) => name.startsWith('dreamline-studio-'))
        if (!studioCache || cancelled) return
        const cache = await caches.open(studioCache)
        const cached = await cache.match(`${import.meta.env.BASE_URL}index.html`)
        if (!cancelled && cached) setOfflineReady(true)
      })
    }

    return () => {
      cancelled = true
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  function patch(partial: Partial<StudioDoc>) {
    setDoc((d) => ({ ...d, ...partial }))
  }

  function patchLayout(partial: Partial<LayoutState>) {
    setDoc((d) => ({ ...d, layout: { ...d.layout, ...partial } }))
  }

  function patchCopy(key: string, value: string) {
    setDoc((d) => ({ ...d, copy: { ...d.copy, [key]: value } }))
  }

  function patchPhoto(index: number, partial: Partial<PhotoState>) {
    setDoc((d) => ({
      ...d,
      photos: d.photos.map((p, i) => (i === index ? { ...p, ...partial } : p)),
    }))
  }

  function chooseTemplate(id: string) {
    setDoc(makeDoc(id))
    setSlot(0)
    setGreyWarn('')
    setStatus('')
    const next = templateById(id)
    setTab(next.photoSlots > 0 ? 'photo' : 'layout')
  }

  function applyPhoto(item: LibraryPhoto) {
    const next = photoFromLibrary(item)
    patchPhoto(slot, next)
    if (item.skyGardens && template.id === 'S01') {
      patchCopy('caption', 'Sky Gardens, 1 to 5 Cremin Street, Upper Mount Gravatt')
    }
  }

  async function ingestFiles(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'))
    for (const file of list) {
      const src = await readFile(file)
      const item: LibraryPhoto = {
        id: `custom-${Date.now()}-${file.name}`,
        name: file.name,
        src,
        skyGardens: false,
        custom: true,
      }
      setLibrary((prev) => [item, ...prev])
      applyPhoto(item)
      if (await isMostlyGrey(src)) {
        setGreyWarn('This upload looks greyscale. Dreamline photos stay full colour, dusk, lights on.')
      } else {
        setGreyWarn('')
      }
    }
  }

  function applyPreset(text: string, asTitle: boolean) {
    const slotDef =
      template.slots.find((s) => s.kind === (asTitle ? 'title' : 'body')) ?? template.slots[0]
    if (!slotDef) return
    const value = asTitle ? stripTitleStop(text) : text
    patchCopy(slotDef.key, value)
    setTab('copy')
  }

  async function doExport(kind: 'png' | 'pdf') {
    const node = exportRef.current?.querySelector('.artboard') as HTMLElement | null
    if (!node) return
    const base = `${template.code}-${template.name.replace(/\s+/g, '-').toLowerCase()}`
    try {
      setStatus(kind === 'png' ? 'Exporting PNG…' : 'Exporting PDF…')
      if (kind === 'png') await exportPng(node, `${base}.png`)
      else if ((doc.templateId === 'L01' || doc.templateId === 'L22') && doc.layout.cardView === 'both') {
        const faces = Array.from(node.querySelectorAll('.card-face')) as HTMLElement[]
        if (faces.length === 2) await exportPdfPages(faces, exportSize, `${base}.pdf`)
        else await exportPdf(node, exportSize, `${base}.pdf`)
      } else await exportPdf(node, exportSize, `${base}.pdf`)
      setStatus(kind === 'png' ? 'PNG saved at 2× resolution.' : 'PDF saved at the template page size.')
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Export failed.')
    }
  }

  const surfaces = template.surfaces

  return (
    <div className="studio">
      <aside className="rail rail-left">
        <div className="brand-bar">
          <h1>Dreamline Studio</h1>
          <p>Brand-locked marketing for Dreamline Developments</p>
        </div>
        <div className="gallery-tools">
          <label className="search-label" htmlFor="template-search">
            Search
          </label>
          <input
            id="template-search"
            type="search"
            value={query}
            placeholder="Name, code or use"
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="cat-row">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={cat === c.id ? 'is-on' : ''}
                onClick={() => setCat(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="format-row">
            {FORMATS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={format === item.id ? 'is-on' : ''}
                onClick={() => setFormat(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="gallery-count">{visible.length} layouts</p>
        </div>
        <div className="gallery">
          {visible.map((t) => (
            <GalleryThumb
              key={t.id}
              template={t}
              active={t.id === doc.templateId}
              doc={t.id === doc.templateId ? doc : makeDoc(t.id)}
              onChoose={() => chooseTemplate(t.id)}
            />
          ))}
        </div>
      </aside>

      <main className="workspace">
        <div className="workspace-bar">
          <div>
            <h2>
              {template.code} {template.name}
            </h2>
            <p>
              {exportSize.label} · {Math.round(fit * 100)}% zoom to fit
            </p>
          </div>
          <div className="choice-row studio-actions">
            {offlineLabel ? (
              <p className="offline-status" role="status">
                {offlineLabel}
              </p>
            ) : null}
            {canInstall ? (
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  const promptEvent = installEvent
                  if (!promptEvent) return
                  void promptEvent.prompt().then(() => promptEvent.userChoice).then((choice) => {
                    setInstallEvent(null)
                    if (choice.outcome === 'accepted') setInstalled(true)
                  })
                }}
              >
                Install app
              </button>
            ) : null}
            <button type="button" className="solid" onClick={() => void doExport('png')}>
              Export PNG
            </button>
            <button type="button" className="ghost" onClick={() => void doExport('pdf')}>
              Export PDF
            </button>
          </div>
        </div>
        {status ? <p className="workspace-status">{status}</p> : null}
        <div className="stage" ref={stageRef}>
          <div
            className="artboard-scale"
            style={{ width: size.width * fit, height: size.height * fit }}
          >
            <div style={{ transform: `scale(${fit})`, transformOrigin: 'top left' }}>
              <TemplateCanvas
                template={template}
                size={size}
                doc={doc}
                interactive
                onPan={(i, x, y) => patchPhoto(i, { focalX: x, focalY: y })}
              />
            </div>
          </div>
        </div>
      </main>

      <aside className="rail rail-right">
        <div className="tabs">
          {(['photo', 'layout', 'copy', 'export'] as Tab[]).map((id) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'is-on' : ''}
              onClick={() => setTab(id)}
            >
              {id === 'photo' ? 'Photo' : id === 'layout' ? 'Layout' : id === 'copy' ? 'Copy' : 'Export'}
            </button>
          ))}
        </div>
        <div className="inspector">
          {tab === 'photo' && (
            <div className="panel-block">
              <h3>Photo</h3>
              {template.photoSlots === 0 ? (
                <p className="hint">This template uses type, drawing or colour. No photo slot.</p>
              ) : (
                <>
                  {template.photoSlots > 1 ? (
                    <div className="choice-row" style={{ marginBottom: 12 }}>
                      {Array.from({ length: template.photoSlots }, (_, i) => (
                        <button
                          key={i}
                          type="button"
                          className={slot === i ? 'is-on' : ''}
                          onClick={() => setSlot(i)}
                        >
                          Slot {i + 1}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <div
                    className={`drop${over ? ' is-over' : ''}`}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setOver(true)
                    }}
                    onDragLeave={() => setOver(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setOver(false)
                      void ingestFiles(e.dataTransfer.files)
                    }}
                  >
                    Drop a photo here, or
                    <div style={{ marginTop: 8 }}>
                      <label className="ghost" style={{ display: 'inline-block' }}>
                        Choose a file
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            if (e.target.files) void ingestFiles(e.target.files)
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  {greyWarn ? <p className="warn">{greyWarn}</p> : null}
                  <div className="photo-grid">
                    {library.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={photo?.src === item.src ? 'is-on' : ''}
                        onClick={() => applyPhoto(item)}
                      >
                        <img src={item.src} alt="" />
                        <span>{item.name}</span>
                      </button>
                    ))}
                  </div>
                  <div className="field" style={{ marginTop: 14 }}>
                    <label>Focal point X {Math.round(photo.focalX)}%</label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={photo.focalX}
                      onChange={(e) => patchPhoto(slot, { focalX: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field">
                    <label>Focal point Y {Math.round(photo.focalY)}%</label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={photo.focalY}
                      onChange={(e) => patchPhoto(slot, { focalY: Number(e.target.value) })}
                    />
                  </div>
                  <div className="field">
                    <label>Zoom {Math.round(photo.zoom)}%</label>
                    <input
                      type="range"
                      min={100}
                      max={200}
                      value={photo.zoom}
                      onChange={(e) => patchPhoto(slot, { zoom: Number(e.target.value) })}
                    />
                  </div>
                  <p className="hint">Drag the photo on the artboard to pan the crop.</p>
                </>
              )}
            </div>
          )}

          {tab === 'layout' && (
            <div className="panel-block">
              <h3>Layout</h3>
              <div className="field">
                <span className="label">Size</span>
                <div className="choice-row">
                  {template.sizes.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={doc.sizeId === s.id ? 'is-on' : ''}
                      onClick={() => patch({ sizeId: s.id })}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="label">Surface</span>
                <div className="choice-row">
                  {surfaces.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={doc.surface === s ? 'is-on' : ''}
                      onClick={() => patch({ surface: s as Surface })}
                    >
                      {s === 'paper' ? 'Paper' : s === 'basalt' ? 'Basalt' : s === 'cobalt' ? 'Cobalt' : s === 'mist' ? 'Mist' : 'White'}
                    </button>
                  ))}
                </div>
              </div>
              {template.accentAllowed ? (
                <div className="field">
                  <span className="label">Accent, 1 to 4%</span>
                  <div className="choice-row">
                    <button
                      type="button"
                      className={!doc.accent ? 'is-on' : ''}
                      onClick={() => patch({ accent: false })}
                    >
                      Off
                    </button>
                    <button
                      type="button"
                      className={doc.accent ? 'is-on' : ''}
                      onClick={() => patch({ accent: true })}
                    >
                      {doc.surface === 'paper' || doc.surface === 'mist' || doc.surface === 'white'
                        ? 'Deep coral'
                        : 'Lamp'}
                    </button>
                  </div>
                </div>
              ) : null}

              {controls.includes('photoSide') || controls.includes('photoSideAll') ? (
                <Choice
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
                  onChange={(v) => patchLayout({ photoSide: v as LayoutState['photoSide'] })}
                />
              ) : null}

              {controls.includes('mask') ? (
                <>
                  <Choice
                    label="Mask anchor"
                    value={doc.layout.maskAnchor}
                    options={[
                      ['upper-left', 'Upper left'],
                      ['upper-right', 'Upper right'],
                      ['lower-left', 'Lower left'],
                      ['lower-right', 'Lower right'],
                      ['centre', 'Centre'],
                      ['left', 'Left'],
                      ['right', 'Right'],
                    ]}
                    onChange={(v) => patchLayout({ maskAnchor: v as LayoutState['maskAnchor'] })}
                  />
                  <Choice
                    label="Mask mirror"
                    value={doc.layout.maskMirror ? 'on' : 'off'}
                    options={[
                      ['off', 'Drawn'],
                      ['on', 'Mirrored'],
                    ]}
                    onChange={(v) => patchLayout({ maskMirror: v === 'on' })}
                  />
                  <Range
                    label={`Mask width ${doc.layout.maskWidth}%`}
                    min={template.id === 'R03' ? 35 : 32}
                    max={template.id === 'R03' ? 48 : 78}
                    value={doc.layout.maskWidth}
                    onChange={(n) => patchLayout({ maskWidth: n })}
                  />
                </>
              ) : null}

              {controls.includes('split') ? (
                <Range
                  label={`Split ${doc.layout.splitRatio}/${100 - doc.layout.splitRatio}`}
                  min={template.id === 'S02' ? 55 : 28}
                  max={78}
                  value={doc.layout.splitRatio}
                  onChange={(n) => patchLayout({ splitRatio: n })}
                />
              ) : null}

              {controls.includes('join') ? (
                <Choice
                  label="Join"
                  value={template.id === 'B04' || template.id === 'B11' ? doc.layout.photoEdge : doc.layout.join}
                  options={[
                    ['straight', 'Straight'],
                    ['window', 'Window mask'],
                  ]}
                  onChange={(v) =>
                    template.id === 'B04' || template.id === 'B11'
                      ? patchLayout({ photoEdge: v as LayoutState['join'] })
                      : patchLayout({ join: v as LayoutState['join'] })
                  }
                />
              ) : null}

              {controls.includes('figurePos') ? (
                <Choice
                  label="Figure position"
                  value={doc.layout.figurePos}
                  options={[
                    ['left', 'Left'],
                    ['centre', 'Centre'],
                    ['right', 'Right'],
                  ]}
                  onChange={(v) => patchLayout({ figurePos: v as LayoutState['figurePos'] })}
                />
              ) : null}

              {controls.includes('drawing') ? (
                <Choice
                  label="Lot drawing"
                  value={doc.layout.drawing ? 'on' : 'off'}
                  options={[
                    ['off', 'Off'],
                    ['on', 'On'],
                  ]}
                  onChange={(v) => patchLayout({ drawing: v === 'on' })}
                />
              ) : null}

              {controls.includes('belief') ? (
                <>
                  <Choice
                    label="Beliefs"
                    value={doc.layout.beliefMode}
                    options={[
                      ['single', 'One belief'],
                      ['five', 'All five'],
                    ]}
                    onChange={(v) => patchLayout({ beliefMode: v as LayoutState['beliefMode'] })}
                  />
                  <Choice
                    label="Alignment"
                    value={doc.layout.align}
                    options={[
                      ['left', 'Left'],
                      ['centre', 'Centre'],
                    ]}
                    onChange={(v) => patchLayout({ align: v as LayoutState['align'] })}
                  />
                </>
              ) : null}

              {controls.includes('graphic') ? (
                <>
                  <Choice
                    label="Window building"
                    value={doc.layout.graphic ? 'on' : 'off'}
                    options={[
                      ['off', 'Off'],
                      ['on', 'On'],
                    ]}
                    onChange={(v) => patchLayout({ graphic: v === 'on' })}
                  />
                  <Choice
                    label="Graphic corner"
                    value={doc.layout.graphicCorner}
                    options={[
                      ['upper-left', 'Upper left'],
                      ['upper-right', 'Upper right'],
                      ['lower-left', 'Lower left'],
                      ['lower-right', 'Lower right'],
                    ]}
                    onChange={(v) =>
                      patchLayout({ graphicCorner: v as LayoutState['graphicCorner'] })
                    }
                  />
                </>
              ) : null}

              {controls.includes('textPos') ? (
                <Choice
                  label="Text position"
                  value={doc.layout.textPos}
                  options={[
                    ['top', 'Top'],
                    ['centre', 'Centre'],
                    ['bottom', 'Bottom'],
                  ]}
                  onChange={(v) => patchLayout({ textPos: v as LayoutState['textPos'] })}
                />
              ) : null}

              {controls.includes('lframe') ? (
                <>
                  <Choice
                    label="L-frame"
                    value={doc.layout.lSide}
                    options={[
                      ['left', 'Left'],
                      ['right', 'Right'],
                      ['top', 'Top'],
                    ]}
                    onChange={(v) => patchLayout({ lSide: v as LayoutState['lSide'] })}
                  />
                  <Range
                    label={`Side band ${doc.layout.sideBand}%`}
                    min={28}
                    max={38}
                    value={doc.layout.sideBand}
                    onChange={(n) => patchLayout({ sideBand: n })}
                  />
                  <Range
                    label={`Bottom band ${doc.layout.bottomBand}%`}
                    min={14}
                    max={20}
                    value={doc.layout.bottomBand}
                    onChange={(n) => patchLayout({ bottomBand: n })}
                  />
                </>
              ) : null}

              {controls.includes('pair') ? (
                <>
                  <Choice
                    label="Pair position"
                    value={doc.layout.pairPos}
                    options={[
                      ['centred', 'Centre'],
                      ['raised-left', 'Raised left'],
                      ['raised-right', 'Raised right'],
                    ]}
                    onChange={(v) => patchLayout({ pairPos: v as LayoutState['pairPos'] })}
                  />
                  <Range
                    label={`Gap ${doc.layout.gap}%`}
                    min={3}
                    max={12}
                    value={doc.layout.gap}
                    onChange={(n) => patchLayout({ gap: n })}
                  />
                </>
              ) : null}

              {controls.includes('logoPos') ? (
                <Choice
                  label="Logo position"
                  value={doc.layout.logoPos}
                  options={[
                    ['lower-left', 'Lower left'],
                    ['lower-right', 'Lower right'],
                  ]}
                  onChange={(v) => patchLayout({ logoPos: v as LayoutState['logoPos'] })}
                />
              ) : null}

              {controls.includes('figures') ? (
                <>
                  <Choice
                    label="Figures"
                    value={String(doc.layout.figureCount)}
                    options={[
                      ['3', 'Three'],
                      ['4', 'Four'],
                    ]}
                    onChange={(v) => patchLayout({ figureCount: Number(v) as 3 | 4 })}
                  />
                  <Choice
                    label="Figure row"
                    value={doc.layout.figureRow}
                    options={[
                      ['above', 'Above body'],
                      ['below', 'Below body'],
                    ]}
                    onChange={(v) => patchLayout({ figureRow: v as LayoutState['figureRow'] })}
                  />
                  <Choice
                    label="Photo"
                    value={doc.layout.photoOn ? 'on' : 'off'}
                    options={[
                      ['off', 'Off'],
                      ['on', 'On'],
                    ]}
                    onChange={(v) => patchLayout({ photoOn: v === 'on' })}
                  />
                </>
              ) : null}

              {controls.includes('panel') ? (
                <Choice
                  label="Panel"
                  value={doc.layout.panel}
                  options={[
                    ['none', 'None'],
                    ['mist', 'Mist'],
                    ['cobalt', 'Cobalt'],
                  ]}
                  onChange={(v) => patchLayout({ panel: v as LayoutState['panel'] })}
                />
              ) : null}

              {controls.includes('columns') ? (
                <Choice
                  label="Columns"
                  value={String(doc.layout.columns)}
                  options={[
                    ['2', 'Two'],
                    ['3', 'Three'],
                  ]}
                  onChange={(v) => patchLayout({ columns: Number(v) as 2 | 3 })}
                />
              ) : null}

              {controls.includes('stages') ? (
                <>
                  <Range
                    label={`Stages ${doc.layout.stages}`}
                    min={3}
                    max={6}
                    value={doc.layout.stages}
                    onChange={(n) => patchLayout({ stages: n })}
                  />
                  <Choice
                    label="Strip"
                    value={doc.layout.strip}
                    options={[
                      ['horizontal', 'Horizontal'],
                      ['vertical', 'Vertical'],
                    ]}
                    onChange={(v) => patchLayout({ strip: v as LayoutState['strip'] })}
                  />
                  {Array.from({ length: doc.layout.stages }, (_, i) => (
                    <Choice
                      key={i}
                      label={`Stage ${i + 1} state`}
                      value={doc.layout.stageStates[i] ?? 'to-come'}
                      options={[
                        ['done', 'Done'],
                        ['under-way', 'Under way'],
                        ['to-come', 'To come'],
                      ]}
                      onChange={(v) => {
                        const next = [...doc.layout.stageStates]
                        next[i] = v as LayoutState['stageStates'][number]
                        patchLayout({ stageStates: next })
                      }}
                    />
                  ))}
                </>
              ) : null}

              {controls.includes('cardView') ? (
                <Choice
                  label="Card view"
                  value={doc.layout.cardView}
                  options={[
                    ['both', 'Front and back'],
                    ['front', 'Front'],
                    ['back', 'Back'],
                  ]}
                  onChange={(v) => patchLayout({ cardView: v as LayoutState['cardView'] })}
                />
              ) : null}

              {controls.includes('photoOn') ? (
                <Choice
                  label="Photo"
                  value={doc.layout.photoOn ? 'on' : 'off'}
                  options={[
                    ['off', 'Off'],
                    ['on', 'On'],
                  ]}
                  onChange={(v) => patchLayout({ photoOn: v === 'on' })}
                />
              ) : null}

              {controls.includes('photoTopSide') ? (
                <Choice
                  label="Photo position"
                  value={doc.layout.photoSide === 'side' ? 'side' : 'top'}
                  options={[
                    ['top', 'Top'],
                    ['side', 'Side'],
                  ]}
                  onChange={(v) => patchLayout({ photoSide: v === 'side' ? 'side' : 'top' })}
                />
              ) : null}
            </div>
          )}

          {tab === 'copy' && (
            <div className="panel-block">
              <h3>Copy</h3>
              {flags.map((f) => (
                <p key={f.message} className={f.level === 'block' ? 'block' : 'warn'}>
                  {f.message}
                </p>
              ))}
              {template.slots.map((s) => {
                const value = doc.copy[s.key] ?? ''
                const overLimit = value.length > s.max
                return (
                  <div className="field" key={s.key}>
                    <label htmlFor={s.key}>{s.label}</label>
                    {s.multiline ? (
                      <textarea
                        id={s.key}
                        value={value}
                        onChange={(e) => patchCopy(s.key, e.target.value)}
                      />
                    ) : (
                      <input
                        id={s.key}
                        type="text"
                        value={value}
                        onChange={(e) => patchCopy(s.key, e.target.value)}
                      />
                    )}
                    <span className={`count${overLimit ? ' is-over' : ''}`}>
                      {value.length} / {s.max}
                    </span>
                  </div>
                )
              })}
              <h3>Standard copy presets</h3>
              <div className="preset-list">
                {FINAL_LINES.map((line) => (
                  <button
                    key={line.id}
                    type="button"
                    className="ghost"
                    onClick={() => applyPreset(line.text, true)}
                  >
                    {line.label}: {line.text}
                  </button>
                ))}
                {BELIEFS.map((belief) => (
                  <button
                    key={belief}
                    type="button"
                    className="ghost"
                    onClick={() => {
                      const beliefSlot = template.slots.find((s) => s.key === 'belief' || s.kind === 'title')
                      if (beliefSlot) patchCopy(beliefSlot.key, belief)
                      const lineSlot = template.slots.find((s) => s.key === 'line' || s.key === 'supporting')
                      if (lineSlot) patchCopy(lineSlot.key, BELIEF_LINES[belief].line)
                    }}
                  >
                    {belief}
                    {BELIEF_LINES[belief].draft ? ' Draft line.' : ''}
                  </button>
                ))}
                <button type="button" className="ghost" onClick={() => applyPreset(DATE_LINE, false)}>
                  {DATE_LINE}
                </button>
                {PROJECTS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    className="ghost"
                    onClick={() => {
                      const nameSlot = template.slots.find((s) => s.key === 'project' || s.kind === 'title')
                      if (nameSlot) patchCopy(nameSlot.key, stripTitleStop(p.name))
                      const finding = template.slots.find((s) => s.key === 'finding' || s.key === 'caption')
                      if (finding) patchCopy(finding.key, p.short)
                      const credit = template.slots.find((s) => s.key === 'credit')
                      if (credit) patchCopy(credit.key, p.line)
                    }}
                  >
                    {p.name}: {p.short}
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'export' && (
            <div className="panel-block">
              <h3>Export and drafts</h3>
              <p className="hint">
                PNG exports at 2× the artboard. PDF uses the template page size. Fonts, masks and focal
                crops are captured from the live canvas.
              </p>
              <div className="choice-row" style={{ marginBottom: 16 }}>
                <button type="button" className="solid" onClick={() => void doExport('png')}>
                  Export PNG
                </button>
                <button type="button" className="ghost" onClick={() => void doExport('pdf')}>
                  Export PDF
                </button>
              </div>
              {status ? <p className="hint">{status}</p> : null}
              <div className="field">
                <label htmlFor="draft-name">Draft name</label>
                <input
                  id="draft-name"
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="solid"
                onClick={() => {
                  setDrafts(upsertDraft(draftName || template.name, doc))
                  setStatus('Draft saved in this browser.')
                }}
              >
                Save draft
              </button>
              <h3 style={{ marginTop: 18 }}>Saved drafts</h3>
              {drafts.length === 0 ? <p className="hint">No drafts yet.</p> : null}
              {drafts.map((d) => (
                <div className="draft-row" key={d.id}>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => {
                      setDoc(d.doc)
                      setDraftName(d.name)
                      setStatus(`Loaded ${d.name}.`)
                    }}
                  >
                    {d.name}
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => setDrafts(duplicateDraft(d.id))}
                  >
                    Duplicate
                  </button>
                  <button type="button" className="ghost" onClick={() => setDrafts(deleteDraft(d.id))}>
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>

      <div className="export-hidden" ref={exportRef} aria-hidden="true">
        <TemplateCanvas template={template} size={size} doc={doc} exportId="export-artboard" />
      </div>
    </div>
  )
}

function GalleryThumb({
  template,
  active,
  doc,
  onChoose,
}: {
  template: TemplateDef
  active: boolean
  doc: StudioDoc
  onChoose: () => void
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [show, setShow] = useState(active)
  const previewSize = displaySize(doc)
  const scale = Math.min(92 / previewSize.width, 72 / previewSize.height)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const root = el.closest('.gallery')
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShow(true)
      },
      { root, rootMargin: '240px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <button
      ref={ref}
      type="button"
      className={`thumb${active ? ' is-on' : ''}`}
      onClick={onChoose}
    >
      <div className="thumb-preview">
        {show ? (
          <div
            className="thumb-scale"
            style={{ transform: `scale(${scale})`, width: previewSize.width, height: previewSize.height }}
          >
            <TemplateCanvas template={template} size={previewSize} doc={doc} />
          </div>
        ) : null}
      </div>
      <div>
        <strong>
          {template.code} {template.name}
        </strong>
        <span>{template.job}</span>
      </div>
    </button>
  )
}

function Choice({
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
      <div className="choice-row">
        {options.map(([id, text]) => (
          <button
            key={id}
            type="button"
            className={value === id ? 'is-on' : ''}
            onClick={() => onChange(id)}
          >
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
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}
