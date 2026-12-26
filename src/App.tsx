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
import { hydrateDoc, mergeLayout, recommendedAccent } from './lib/layout'
import { copyDefaultsFor, moveItem, reindexCopy, slotsFor } from './lib/copySlots'
import { cloneLots, formatM2, LOT_PRESETS, makeLots, totalSqm } from './lib/lots'
import { deleteCopyPreset, loadCopyPresets, upsertCopyPreset } from './lib/presets'
import { ARCH_ELEMENTS, BUILDING_MODES } from './components/ArchElements'
import { colourForPart, listArchParts, PART_COLOURS } from './lib/parts'
import { SLOT_LABELS, SLOT_LAYOUT_KEY, slotsPresent } from './lib/slots'
import { composeDocument, SAMPLE_PASTES, type ComposeFormat, type ComposePage } from './lib/compose'
import {
  activePage,
  addPage,
  applyDocumentBrand,
  brandNotes,
  deletePage,
  duplicatePage,
  emptyDocument,
  movePage,
  pageFromDoc,
  replaceActive,
} from './lib/document'
import { deleteDraft, duplicateDraft, loadDrafts, upsertDraft } from './lib/drafts'
import { exportPdf, exportPdfPages, exportPng } from './lib/export'
import type {
  AccentChoice,
  Category,
  CopyPreset,
  Draft,
  LayoutState,
  LibraryPhoto,
  GiantColour,
  LotColour,
  PartColour,
  PhotoState,
  StudioDoc,
  StudioDocument,
  Surface,
  TemplateDef,
} from './types'
import { isStandaloneDisplay, registerStudioWorker, type BeforeInstallPromptEvent } from './pwa'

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
    accentChoice: 'off',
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
    copy: copyDefaultsFor(template, mergeLayout(template.defaultLayout)),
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
  const [documentState, setDocumentState] = useState<StudioDocument>(() => emptyDocument(makeDoc('S01')))
  const doc = activePage(documentState)
  const setDoc = (updater: StudioDoc | ((current: StudioDoc) => StudioDoc)) => {
    setDocumentState((current) => {
      const page = activePage(current)
      const next = typeof updater === 'function' ? updater(page) : updater
      return replaceActive(current, next)
    })
  }
  const [tab, setTab] = useState<Tab>('photo')
  const [cat, setCat] = useState<Cat>('all')
  const [query, setQuery] = useState('')
  const [format, setFormat] = useState<FormatFilter>('all')
  const [slot, setSlot] = useState(0)
  const [library, setLibrary] = useState<LibraryPhoto[]>(EVENING_PHOTOS)
  const [drafts, setDrafts] = useState<Draft[]>(() => loadDrafts())
  const [draftName, setDraftName] = useState('Sky Gardens window')
  const [copyPresets, setCopyPresets] = useState<CopyPreset[]>(() => loadCopyPresets())
  const [presetName, setPresetName] = useState('My Dreamline copy')
  const [focusKey, setFocusKey] = useState('')
  const [status, setStatus] = useState('')
  const [greyWarn, setGreyWarn] = useState('')
  const [over, setOver] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const exportRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(0.4)
  const [composeOpen, setComposeOpen] = useState(false)
  const [composeFormat, setComposeFormat] = useState<ComposeFormat>('report')
  const [composeText, setComposeText] = useState('')
  const [composePages, setComposePages] = useState<ComposePage[]>([])
  const [partPopover, setPartPopover] = useState<{ id: string; x: number; y: number } | null>(null)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() => isStandaloneDisplay())
  const [offlineReady, setOfflineReady] = useState(false)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [updateReady, setUpdateReady] = useState(false)

  useEffect(() => {
    if (!focusKey || tab !== 'copy') return
    const field = document.getElementById(focusKey)
    field?.focus()
    field?.scrollIntoView({ block: 'nearest' })
  }, [focusKey, tab])

  const template = templateById(doc.templateId)
  const size = displaySize(doc)
  const exportSize = sizeById(template, doc.sizeId)
  const photo = doc.photos[slot] ?? doc.photos[0]
  const copySlots = slotsFor(template, doc.layout)
  const titleKeys = copySlots.filter((s) => s.kind === 'title').map((s) => s.key)
  const flags = checkCopy(doc.copy, titleKeys)
  const lotTemplate =
    template.recipe?.family === 'lot-bars' ||
    template.recipe?.family === 'lot-divider' ||
    template.id === 'S03' ||
    template.id === 'B05' ||
    template.id === 'L01' ||
    template.id === 'R13' ||
    doc.layout.archElement === 'lot-grid' ||
    doc.layout.drawing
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
    const onUpdate = () => setUpdateReady(true)
    window.addEventListener('dreamline-sw-update', onUpdate)
    registerStudioWorker()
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
      window.removeEventListener('dreamline-sw-update', onUpdate)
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
    const nextDoc = makeDoc(id)
    setDoc(nextDoc)
    setSlot(0)
    setGreyWarn('')
    setStatus('')
    setPartPopover(null)
    const next = templateById(id)
    setTab(next.photoSlots > 0 ? 'photo' : 'layout')
  }

  function selectPart(partId: string, x: number, y: number) {
    patchLayout({ selectedPart: partId })
    setPartPopover({ id: partId, x, y })
    setTab('layout')
    requestAnimationFrame(() => {
      document.getElementById(`part-row-${partId}`)?.scrollIntoView({ block: 'nearest' })
    })
  }

  function setPartColour(partId: string, colour: PartColour) {
    const partColours = { ...doc.layout.partColours, [partId]: colour }
    const lots = cloneLots(doc.layout.lots)
    const lotMatch = partId.match(/^lot-(\d+)$/)
    if (lotMatch && lots[Number(lotMatch[1])]) {
      lots[Number(lotMatch[1])] = { ...lots[Number(lotMatch[1])], colour }
    }
    patchLayout({ partColours, lots, selectedPart: partId })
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

  async function exportDocumentPdf() {
    const nodes = Array.from(document.querySelectorAll('.export-page .artboard')) as HTMLElement[]
    if (nodes.length === 0) return
    try {
      setStatus('Exporting multi-page PDF…')
      await exportPdfPages(nodes, exportSize, 'dreamline-document.pdf')
      setStatus('Multi-page PDF saved.')
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Export failed.')
    }
  }

  function applyCompose(pages: ComposePage[]) {
    const built = applyDocumentBrand(
      pages.map((page) => {
        const next = makeDoc(page.templateId)
        next.surface = page.surface
        next.copy = { ...next.copy, ...page.copy }
        if (page.lots) next.layout = { ...next.layout, lots: cloneLots(page.lots), drawing: true }
        return pageFromDoc(next)
      }),
    )
    setDocumentState({
      id: `doc-${Date.now()}`,
      name: 'Smart Compose document',
      pages: built,
      activeIndex: 0,
    })
    setComposeOpen(false)
    setStatus(`Smart Compose built ${built.length} pages.`)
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
        {updateReady ? (
          <div className="update-bar" role="status">
            <span>New version ready — Refresh</span>
            <button type="button" className="solid" onClick={() => window.location.reload()}>
              Refresh
            </button>
          </div>
        ) : null}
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
            <button type="button" className="solid" onClick={() => setComposeOpen(true)}>
              Smart Compose
            </button>
            <button type="button" className="ghost" onClick={() => void doExport('png')}>
              Export PNG
            </button>
            <button type="button" className="ghost" onClick={() => void doExport('pdf')}>
              Export PDF
            </button>
            <button type="button" className="ghost" onClick={() => void exportDocumentPdf()}>
              Export document PDF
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
                pageNumber={documentState.activeIndex + 1}
                pageCount={documentState.pages.length}
                onPan={(i, x, y) => patchPhoto(i, { focalX: x, focalY: y })}
                onCopy={patchCopy}
                onSelectCopy={(key) => {
                  setFocusKey(key)
                  setTab('copy')
                }}
                onSelectPart={selectPart}
              />
            </div>
          </div>
        </div>
        {partPopover ? (
          <div
            className="colour-popover"
            style={{ left: Math.min(partPopover.x, window.innerWidth - 220), top: partPopover.y + 12 }}
          >
            <p>{partPopover.id.replace('-', ' ')}</p>
            <div className="swatch-row">
              {PART_COLOURS.map((swatch) => (
                <button
                  key={swatch.id}
                  type="button"
                  title={swatch.label}
                  className={colourForPart(doc.layout, partPopover.id) === swatch.id ? 'is-on' : ''}
                  style={{ background: swatch.hex || '#8D949D' }}
                  onClick={() => {
                    setPartColour(partPopover.id, swatch.id)
                    setPartPopover(null)
                  }}
                >
                  {swatch.id === 'default' ? 'A' : ''}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="pages-strip">
          <div className="pages-actions">
            <button type="button" onClick={() => setDocumentState((d) => addPage(d, makeDoc(doc.templateId)))}>
              Add page
            </button>
            <button type="button" onClick={() => setDocumentState((d) => duplicatePage(d))}>
              Duplicate
            </button>
            <button type="button" onClick={() => setDocumentState((d) => movePage(d, -1))}>
              Left
            </button>
            <button type="button" onClick={() => setDocumentState((d) => movePage(d, 1))}>
              Right
            </button>
            <button type="button" onClick={() => setDocumentState((d) => deletePage(d))}>
              Delete
            </button>
          </div>
          <div className="pages-thumbs">
            {documentState.pages.map((page, i) => {
              const pageTemplate = templateById(page.templateId)
              const pageSize = sizeById(pageTemplate, page.sizeId)
              const scale = Math.min(72 / pageSize.width, 52 / pageSize.height)
              return (
                <button
                  key={page.pageId}
                  type="button"
                  className={i === documentState.activeIndex ? 'is-on' : ''}
                  onClick={() => setDocumentState((d) => ({ ...d, activeIndex: i }))}
                >
                  <div className="page-thumb">
                    <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: pageSize.width, height: pageSize.height }}>
                      <TemplateCanvas template={pageTemplate} size={pageSize} doc={page} pageNumber={i + 1} pageCount={documentState.pages.length} />
                    </div>
                  </div>
                  <span>
                    {i + 1} {pageTemplate.code}
                  </span>
                </button>
              )
            })}
          </div>
          {brandNotes(documentState).map((note) => (
            <p key={note} className="hint pages-note">
              {note}
            </p>
          ))}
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
                      onClick={() => {
                        const surface = s as Surface
                        const next: Partial<StudioDoc> = { surface }
                        if (doc.accentChoice === 'coral' || doc.accentChoice === 'lamp') {
                          next.accentChoice = recommendedAccent(surface)
                          next.accent = true
                        }
                        patch(next)
                      }}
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
                    {(
                      [
                        ['off', 'Off'],
                        ['coral', 'Deep coral'],
                        ['lamp', 'Lamp'],
                        ['cobalt', 'Cobalt'],
                      ] as [AccentChoice, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        className={doc.accentChoice === id ? 'is-on' : ''}
                        onClick={() => patch({ accentChoice: id, accent: id !== 'off' })}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="hint">
                    Deep coral on light Paper. Lamp on dark Basalt or Cobalt. Avoid mixing both accents
                    on the same page. Click a part of the architectural element to colour it.
                  </p>
                </div>
              ) : null}

              <div className="field">
                <span className="label">Giant number colour</span>
                <div className="choice-row">
                  {(
                    [
                      ['auto', 'Auto'],
                      ['white', 'White'],
                      ['basalt', 'Basalt'],
                      ['cobalt', 'Cobalt'],
                      ['lamp', 'Lamp'],
                      ['coral', 'Deep coral'],
                    ] as [GiantColour, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={doc.layout.giantColour === id ? 'is-on' : ''}
                      onClick={() => patchLayout({ giantColour: id })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <Choice
                label="Type scale"
                value={doc.layout.typeScale}
                options={[
                  ['compact', 'Compact'],
                  ['standard', 'Standard'],
                  ['large', 'Large'],
                  ['hero', 'Hero'],
                ]}
                onChange={(v) => patchLayout({ typeScale: v as LayoutState['typeScale'] })}
              />
              <Choice
                label="Text alignment"
                value={doc.layout.textAlign}
                options={[
                  ['left', 'Left'],
                  ['centre', 'Centre'],
                  ['right', 'Right'],
                ]}
                onChange={(v) => patchLayout({ textAlign: v as LayoutState['textAlign'], align: v as LayoutState['align'] })}
              />
              <div className="field">
                <span className="label">Visible slots</span>
                <div className="choice-row">
                  {slotsPresent(template).map((slot) => {
                    const key = SLOT_LAYOUT_KEY[slot]
                    return (
                      <button
                        key={slot}
                        type="button"
                        className={doc.layout[key] ? 'is-on' : ''}
                        onClick={() => patchLayout({ [key]: !doc.layout[key] } as Partial<LayoutState>)}
                      >
                        {SLOT_LABELS[slot]}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="field">
                <span className="label">Architectural elements</span>
                <div className="choice-row">
                  {ARCH_ELEMENTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={doc.layout.archElement === item.id ? 'is-on' : ''}
                      onClick={() =>
                        patchLayout({
                          archElement: item.id,
                          graphic: item.id !== 'none',
                          drawing: item.id === 'lot-grid' ? true : doc.layout.drawing,
                          graphicCorner:
                            item.id === 'none'
                              ? doc.layout.graphicCorner
                              : template.photoSlots > 0
                                ? 'upper-right'
                                : doc.layout.graphicCorner === 'off'
                                  ? 'lower-right'
                                  : doc.layout.graphicCorner,
                        })
                      }
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              {doc.layout.archElement === 'building' || template.id === 'S06' || template.recipe?.family === 'lockup' ? (
                <>
                  <Choice
                    label="Building mode"
                    value={doc.layout.buildingMode}
                    options={BUILDING_MODES.map((mode) => [mode.id, mode.label])}
                    onChange={(v) => patchLayout({ buildingMode: v as LayoutState['buildingMode'], archElement: 'building', graphic: true })}
                  />
                  <Range
                    label={`Building floors ${doc.layout.buildingFloors}`}
                    min={2}
                    max={6}
                    value={doc.layout.buildingFloors}
                    onChange={(n) => patchLayout({ buildingFloors: n })}
                  />
                  <Range
                    label={`Building bays ${doc.layout.buildingBays}`}
                    min={1}
                    max={2}
                    value={doc.layout.buildingBays}
                    onChange={(n) => patchLayout({ buildingBays: n })}
                  />
                </>
              ) : null}

              {listArchParts(doc.layout).length > 0 ? (
                <div className="field">
                  <span className="label">Element parts</span>
                  <p className="hint">Click a part on the artboard, or choose its colour here.</p>
                  {listArchParts(doc.layout).map((part) => (
                    <div
                      className={`part-edit${doc.layout.selectedPart === part.id ? ' is-on' : ''}`}
                      id={`part-row-${part.id}`}
                      key={part.id}
                    >
                      <button type="button" className="ghost" onClick={() => patchLayout({ selectedPart: part.id })}>
                        {part.label}
                      </button>
                      <div className="swatch-row">
                        {PART_COLOURS.map((swatch) => (
                          <button
                            key={swatch.id}
                            type="button"
                            title={swatch.label}
                            className={colourForPart(doc.layout, part.id) === swatch.id ? 'is-on' : ''}
                            style={{ background: swatch.hex || '#8D949D' }}
                            onClick={() => setPartColour(part.id, swatch.id)}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              <Choice
                label="Graphic corner"
                value={doc.layout.graphicCorner}
                options={[
                  ['upper-left', 'Top left'],
                  ['upper-right', 'Top right'],
                  ['lower-left', 'Bottom left'],
                  ['lower-right', 'Bottom right'],
                  ['off', 'Off'],
                ]}
                onChange={(v) =>
                  patchLayout({
                    graphicCorner: v as LayoutState['graphicCorner'],
                    graphic: v !== 'off',
                  })
                }
              />

              {lotTemplate ? (
                <div className="field">
                  <span className="label">Smart land lots</span>
                  <div className="choice-row" style={{ marginBottom: 8 }}>
                    <button
                      type="button"
                      className={doc.layout.showLotSqm ? 'is-on' : ''}
                      onClick={() => patchLayout({ showLotSqm: !doc.layout.showLotSqm })}
                    >
                      Show m² on lots {doc.layout.showLotSqm ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      className={doc.layout.showLotNumbers ? 'is-on' : ''}
                      onClick={() => patchLayout({ showLotNumbers: !doc.layout.showLotNumbers })}
                    >
                      Show lot numbers {doc.layout.showLotNumbers ? 'On' : 'Off'}
                    </button>
                  </div>
                  <Choice
                    label="Lot style"
                    value={doc.layout.lotStyle}
                    options={[
                      ['angled', 'Angled'],
                      ['flat', 'Flat plan'],
                    ]}
                    onChange={(v) => patchLayout({ lotStyle: v as LayoutState['lotStyle'], drawing: true })}
                  />
                  <div className="stepper">
                    <button
                      type="button"
                      onClick={() => {
                        const lots = makeLots(doc.layout.lots.length - 1, doc.layout.lots)
                        patchLayout({ lots, drawing: true })
                        if (template.id === 'S03') {
                          patchCopy('figure', String(lots.length))
                          patchCopy('finding', `1 block into ${lots.length} lots`)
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
                        patchLayout({ lots, drawing: true })
                        if (template.id === 'S03') {
                          patchCopy('figure', String(lots.length))
                          patchCopy('finding', `1 block into ${lots.length} lots`)
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const lots = makeLots(doc.layout.lots.length + 1, doc.layout.lots)
                        patchLayout({ lots, drawing: true })
                        if (template.id === 'S03') {
                          patchCopy('figure', String(lots.length))
                          patchCopy('finding', `1 block into ${lots.length} lots`)
                        }
                      }}
                    >
                      +
                    </button>
                  </div>
                  <div className="choice-row" style={{ margin: '8px 0' }}>
                    {LOT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          const lots = cloneLots(preset.lots)
                          patchLayout({ lots, drawing: true })
                          if (template.id === 'S03') {
                            patchCopy('figure', String(lots.length))
                            patchCopy('finding', `1 block into ${lots.length} lots`)
                          }
                        }}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <p className="hint">
                    {doc.layout.lots.length} lots, {formatM2(totalSqm(doc.layout.lots))} total. Parcel
                    size still follows each lot’s m² when the figures are hidden.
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
                          patchLayout({ lots })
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
                          patchLayout({ lots })
                        }}
                      />
                      <select
                        value={lot.colour === 'accent' ? 'coral' : lot.colour === 'mist' ? 'paper' : lot.colour}
                        aria-label={`Lot ${i + 1} colour`}
                        onChange={(e) => {
                          const lots = cloneLots(doc.layout.lots)
                          lots[i] = { ...lots[i], colour: e.target.value as LotColour }
                          patchLayout({ lots })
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
                </div>
              ) : null}

              <ListControls
                layout={doc.layout}
                template={template}
                onLayout={patchLayout}
                onCopy={(copy) => patch({ copy })}
                copy={doc.copy}
              />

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
                <Choice
                  label="Window building"
                  value={doc.layout.graphic && doc.layout.graphicCorner !== 'off' ? 'on' : 'off'}
                  options={[
                    ['off', 'Off'],
                    ['on', 'On'],
                  ]}
                  onChange={(v) =>
                    patchLayout({
                      graphic: v === 'on',
                      graphicCorner:
                        v === 'on'
                          ? doc.layout.graphicCorner === 'off'
                            ? 'lower-right'
                            : doc.layout.graphicCorner
                          : 'off',
                    })
                  }
                />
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
                  <Range
                    label={`Figures ${doc.layout.figureCount}`}
                    min={1}
                    max={8}
                    value={doc.layout.figureCount}
                    onChange={(n) => patchLayout({ figureCount: n })}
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
                  <Range
                    label={`Columns ${doc.layout.columns}`}
                    min={1}
                    max={4}
                    value={doc.layout.columns}
                    onChange={(n) => patchLayout({ columns: n })}
                  />
              ) : null}

              {controls.includes('stages') ? (
                <>
                  <Range
                    label={`Stages ${doc.layout.stages}`}
                    min={2}
                    max={7}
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
              {copySlots.map((s) => {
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
              <h3>Custom copy presets</h3>
              <div className="field">
                <label htmlFor="preset-name">Preset name</label>
                <input
                  id="preset-name"
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="solid"
                onClick={() => {
                  setCopyPresets(upsertCopyPreset(presetName, doc.copy))
                  setStatus('Custom copy preset saved in this browser.')
                }}
              >
                Save custom copy preset
              </button>
              <div className="preset-list" style={{ marginTop: 10 }}>
                {copyPresets.length === 0 ? <p className="hint">No custom presets yet.</p> : null}
                {copyPresets.map((preset) => (
                  <div className="draft-row" key={preset.id}>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => {
                        patch({ copy: { ...doc.copy, ...preset.copy } })
                        setStatus(`Applied ${preset.name}.`)
                      }}
                    >
                      {preset.name}
                    </button>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => setCopyPresets(deleteCopyPreset(preset.id))}
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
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
                      setDoc(hydrateDoc(d.doc))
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
      <div className="export-hidden" aria-hidden="true">
        {documentState.pages.map((page, i) => {
          const pageTemplate = templateById(page.templateId)
          const pageSize = sizeById(pageTemplate, page.sizeId)
          return (
            <div className="export-page" key={page.pageId}>
              <TemplateCanvas
                template={pageTemplate}
                size={pageSize}
                doc={page}
                pageNumber={i + 1}
                pageCount={documentState.pages.length}
              />
            </div>
          )
        })}
      </div>
      {composeOpen ? (
        <div className="compose-modal" role="dialog" aria-label="Smart Compose">
          <div className="compose-card">
            <h3>Smart Compose</h3>
            <p className="hint">Paste a brief or several pages. The studio splits the text and chooses layouts that stay readable.</p>
            <div className="choice-row">
              {(
                [
                  ['report', 'Annual Report'],
                  ['brochure', 'Brochure'],
                  ['social', 'Social Carousel'],
                  ['single', 'Single Piece'],
                ] as [ComposeFormat, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={composeFormat === id ? 'is-on' : ''}
                  onClick={() => setComposeFormat(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="choice-row" style={{ marginTop: 10 }}>
              {SAMPLE_PASTES.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  className="ghost"
                  onClick={() => {
                    setComposeFormat(sample.format)
                    setComposeText(sample.text)
                    setComposePages(composeDocument(sample.text, sample.format))
                  }}
                >
                  {sample.label}
                </button>
              ))}
            </div>
            <textarea
              value={composeText}
              onChange={(e) => setComposeText(e.target.value)}
              placeholder="Paste headings, figures, lot lines, quotes or several pages of copy"
            />
            <div className="choice-row">
              <button
                type="button"
                className="solid"
                onClick={() => setComposePages(composeDocument(composeText, composeFormat))}
              >
                Preview layouts
              </button>
              <button type="button" className="ghost" onClick={() => setComposeOpen(false)}>
                Close
              </button>
            </div>
            {composePages.length > 0 ? (
              <div className="compose-preview">
                {composePages.map((page, i) => (
                  <div className="compose-page" key={`${page.templateId}-${i}`}>
                    <strong>
                      {i + 1}. {page.templateId} · {page.title}
                    </strong>
                    <span>{page.reason}</span>
                    <select
                      value={page.templateId}
                      onChange={(e) => {
                        const next = [...composePages]
                        next[i] = { ...next[i], templateId: e.target.value }
                        setComposePages(next)
                      }}
                    >
                      {TEMPLATES.filter((t) =>
                        composeFormat === 'social'
                          ? t.category === 'social' || t.category === 'report'
                          : composeFormat === 'brochure'
                            ? t.category === 'brochure' || t.category === 'report'
                            : true,
                      ).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.code} {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
                <button type="button" className="solid" onClick={() => applyCompose(composePages)}>
                  Generate into Studio
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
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

function ListControls({
  layout,
  template,
  copy,
  onLayout,
  onCopy,
}: {
  layout: LayoutState
  template: TemplateDef
  copy: Record<string, string>
  onLayout: (partial: Partial<LayoutState>) => void
  onCopy: (copy: Record<string, string>) => void
}) {
  const family = template.recipe?.family
  const rows: { label: string; key: keyof LayoutState; min: number; max: number; prefixes: string[] }[] = []
  if (template.id === 'R01' || family === 'figure-grid') {
    rows.push({ label: 'Stat blocks', key: 'figureCount', min: 1, max: 8, prefixes: ['f', 'f'] })
  }
  if (family === 'compare-rows') {
    rows.push({ label: 'Comparison rows', key: 'rowCount', min: 1, max: 8, prefixes: ['c'] })
  }
  if (template.id === 'S04' || family === 'belief-stack') {
    rows.push({ label: 'Belief bands', key: 'beliefCount', min: 1, max: 8, prefixes: ['belief', 'beliefLine'] })
  }
  if (template.id === 'B05' || family === 'facts-stack' || family === 'pipeline') {
    rows.push({ label: 'Project columns', key: 'projectCount', min: 1, max: 8, prefixes: ['p'] })
  }
  if (family === 'qa') {
    rows.push({ label: 'Questions', key: 'qaCount', min: 1, max: 6, prefixes: ['q', 'a'] })
  }
  if (rows.length === 0) return null
  return (
    <div className="field">
      <span className="label">Lists</span>
      {rows.map((row) => {
        const count = Number(layout[row.key])
        return (
          <div key={row.label} className="list-controls">
            <Range
              label={`${row.label} ${count}`}
              min={row.min}
              max={row.max}
              value={count}
              onChange={(n) => onLayout({ [row.key]: n } as Partial<LayoutState>)}
            />
            <div className="choice-row">
              <button
                type="button"
                onClick={() => {
                  if (count <= row.min) return
                  onLayout({ [row.key]: count - 1 } as Partial<LayoutState>)
                }}
              >
                Remove
              </button>
              <button
                type="button"
                onClick={() => {
                  if (count >= row.max) return
                  onLayout({ [row.key]: count + 1 } as Partial<LayoutState>)
                }}
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  if (count < 2) return
                  const prefixes =
                    row.key === 'figureCount'
                      ? ['f']
                      : row.key === 'beliefCount'
                        ? ['belief', 'beliefLine']
                        : row.key === 'projectCount'
                          ? ['p']
                          : row.key === 'qaCount'
                            ? ['q', 'a']
                            : ['c']
                  if (row.key === 'figureCount') {
                    const figures = Array.from({ length: count }, (_, i) => copy[`f${i + 1}`] ?? '')
                    const lines = Array.from({ length: count }, (_, i) => copy[`f${i + 1}line`] ?? '')
                    const nextFigures = moveItem(figures, count - 1, Math.max(0, count - 2))
                    const nextLines = moveItem(lines, count - 1, Math.max(0, count - 2))
                    const next = { ...copy }
                    nextFigures.forEach((value, i) => {
                      next[`f${i + 1}`] = value
                    })
                    nextLines.forEach((value, i) => {
                      next[`f${i + 1}line`] = value
                    })
                    onCopy(next)
                    return
                  }
                  if (row.key === 'projectCount') {
                    let next = { ...copy }
                    next = reindexCopy(next, ['p'], count - 1, count - 2, count)
                    const names = Array.from({ length: count }, (_, i) => copy[`p${i + 1}name`] ?? '')
                    const facts = Array.from({ length: count }, (_, i) => copy[`p${i + 1}facts`] ?? '')
                    const credits = Array.from({ length: count }, (_, i) => copy[`p${i + 1}credit`] ?? '')
                    moveItem(names, count - 1, count - 2).forEach((value, i) => {
                      next[`p${i + 1}name`] = value
                    })
                    moveItem(facts, count - 1, count - 2).forEach((value, i) => {
                      next[`p${i + 1}facts`] = value
                    })
                    moveItem(credits, count - 1, count - 2).forEach((value, i) => {
                      next[`p${i + 1}credit`] = value
                    })
                    onCopy(next)
                    return
                  }
                  onCopy(reindexCopy(copy, prefixes, count - 1, Math.max(0, count - 2), count))
                }}
              >
                Move last up
              </button>
            </div>
          </div>
        )
      })}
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
