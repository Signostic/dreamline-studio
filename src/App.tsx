import { useEffect, useRef, useState } from 'react'
import { TemplateCanvas } from './templates/TemplateCanvas'
import { CATEGORIES, FORMATS, STYLE_FILTERS, sizeById, sizeFormat, templateById, TEMPLATES } from './data/templates'
import type { ControlId, FormatId, StyleTag } from './types'
import { DATE_LINE, FINAL_LINES, PROJECTS } from './data/copy'
import {
  defaultPhotos,
  EVENING_PHOTOS,
  photosFromIds,
  isMostlyGrey,
  photoFromLibrary,
} from './data/photos'
import { BELIEF_LINES, BELIEFS, checkCopy, stripTitleStop } from './lib/brand'
import { hydrateDoc, mergeLayout } from './lib/layout'
import { copyDefaultsFor, moveItem, reindexCopy, slotsFor } from './lib/copySlots'
import { cloneLots } from './lib/lots'
import { deleteCopyPreset, loadCopyPresets, upsertCopyPreset } from './lib/presets'
import { colourForPart, defaultPartStyle, isStyleablePart, mirrorForPart, PART_COLOURS, PART_STYLES, styleForPart } from './lib/parts'
import { LayoutInspector } from './components/LayoutInspector'
import { ElementsInspector } from './components/ElementsInspector'
import { BrandInspector } from './components/BrandInspector'
import { splitPartId } from './lib/elements'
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
import { exportPdfPages, exportPng, exportWebp, isSpread, type SpreadMode } from './lib/export'
import type { WordMode } from './lib/wordExport'
import { CopyPlacement } from './components/CopyPlacement'
import {
  applyBrandToCopy,
  loadActiveBrand,
  saveActiveBrand,
} from './lib/brandProfile'
import type { BrandProfile } from './types'
import type {
  Category,
  CopyPreset,
  Draft,
  LayoutState,
  LibraryPhoto,
  PartColour,
  PartStyle,
  PhotoState,
  StudioDoc,
  StudioDocument,
  TemplateDef,
} from './types'
import { isStandaloneDisplay, registerStudioWorker, type BeforeInstallPromptEvent } from './pwa'

type Tab = 'photo' | 'elements' | 'layout' | 'copy' | 'export'
type Cat = Category | 'all'
type FormatFilter = FormatId | 'all'
type StyleFilter = StyleTag | 'all'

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
    copy: applyBrandToCopy(copyDefaultsFor(template, mergeLayout(template.defaultLayout)), loadActiveBrand()),
  }
}

function displaySize(doc: StudioDoc) {
  const template = templateById(doc.templateId)
  const size = sizeById(template, doc.sizeId)
  if ((doc.templateId === 'L01' || doc.templateId === 'L22') && doc.layout.cardView === 'both') {
    return { ...size, height: size.height * 2, heightMm: size.heightMm ? size.heightMm * 2 : undefined, label: `${size.label}, front and back` }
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
  const [styleFilter, setStyleFilter] = useState<StyleFilter>('all')
  const [slot, setSlot] = useState(0)
  const [library, setLibrary] = useState<LibraryPhoto[]>(EVENING_PHOTOS)
  const [drafts, setDrafts] = useState<Draft[]>(() => loadDrafts())
  const [draftName, setDraftName] = useState('Sky Gardens window')
  const [copyPresets, setCopyPresets] = useState<CopyPreset[]>(() => loadCopyPresets())
  const [presetName, setPresetName] = useState('My Dreamline copy')
  const [selectedCopy, setSelectedCopy] = useState<string[]>([])
  const [spreads, setSpreads] = useState<SpreadMode>('double')
  const [importing, setImporting] = useState(false)
  const [composeError, setComposeError] = useState('')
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
  const popoverRef = useRef<HTMLDivElement>(null)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(() => isStandaloneDisplay())
  const [offlineReady, setOfflineReady] = useState(false)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [updateReady, setUpdateReady] = useState(false)
  const [brand, setBrand] = useState<BrandProfile>(() => loadActiveBrand())

  useEffect(() => {
    if (!partPopover) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPartPopover(null)
    }
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null
      if (popoverRef.current?.contains(target)) return
      if ((event.target as HTMLElement | null)?.closest?.('[data-part], .element-layer')) return
      setPartPopover(null)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [partPopover])

  useEffect(() => {
    if (tab !== 'copy' || selectedCopy.length !== 1) return
    document.getElementById(selectedCopy[0].split('~')[0])?.scrollIntoView({ block: 'nearest' })
  }, [selectedCopy, tab])

  // Copy is picked on one page at a time.
  const pageKey = `${documentState.id}-${documentState.activeIndex}-${doc.templateId}`
  useEffect(() => setSelectedCopy([]), [pageKey])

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
    if (styleFilter !== 'all' && !(t.tags ?? []).includes(styleFilter)) return false
    if (!needle) return true
    return `${t.code} ${t.name} ${t.job} ${t.useFor ?? ''} ${t.category} ${(t.tags ?? []).join(' ')}`.toLowerCase().includes(needle)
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
    const { layerId } = splitPartId(partId)
    patchLayout({ selectedPart: partId, selectedElementId: layerId || doc.layout.selectedElementId })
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
    const list = Array.from(files).filter((f) => {
      const name = f.name.toLowerCase()
      return (
        f.type.startsWith('image/') ||
        name.endsWith('.webp') ||
        name.endsWith('.png') ||
        name.endsWith('.jpg') ||
        name.endsWith('.jpeg') ||
        name.endsWith('.avif')
      )
    })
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

  async function doExport(kind: 'png' | 'pdf' | 'webp') {
    const node = exportRef.current?.querySelector('.artboard') as HTMLElement | null
    if (!node) return
    const base = `${template.code}-${template.name.replace(/\s+/g, '-').toLowerCase()}`
    try {
      setStatus(kind === 'png' ? 'Exporting PNG…' : kind === 'webp' ? 'Exporting WebP…' : 'Exporting PDF…')
      if (kind === 'png') await exportPng(node, `${base}.png`)
      else if (kind === 'webp') await exportWebp(node, `${base}.webp`)
      else if ((doc.templateId === 'L01' || doc.templateId === 'L22') && doc.layout.cardView === 'both') {
        const faces = Array.from(node.querySelectorAll('.card-face')) as HTMLElement[]
        await exportPdfPages(
          faces.length === 2 ? faces.map((face) => ({ node: face, size: exportSize })) : [{ node, size }],
          `${base}.pdf`,
          spreads,
        )
      } else await exportPdfPages([{ node, size: exportSize }], `${base}.pdf`, spreads)
      setStatus(
        kind === 'png'
          ? 'PNG saved at 2× resolution.'
          : kind === 'webp'
            ? 'WebP saved at 2× resolution.'
            : 'PDF saved at the template page size.',
      )
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Export failed.')
    }
  }

  function applyBrand(next: BrandProfile) {
    setBrand(next)
    saveActiveBrand(next)
    setDocumentState((current) => ({
      ...current,
      pages: current.pages.map((page) => ({
        ...page,
        copy: applyBrandToCopy(
          {
            ...page.copy,
            folio: next.companyName,
            name: page.copy.name ? next.companyName : page.copy.name,
            web: next.website || page.copy.web,
          },
          next,
        ),
      })),
    }))
  }

  function hideOrClearPhoto(item: LibraryPhoto) {
    if (item.custom) {
      setLibrary((prev) => prev.filter((photoItem) => photoItem.id !== item.id))
    }
    setDoc((current) => ({
      ...current,
      photos: current.photos.map((photoItem, index) =>
        photoItem.src === item.src || index === slot
          ? { ...photoItem, src: '', name: 'No photo' }
          : photoItem,
      ),
    }))
  }

  /** Every page with its own size, so mixed documents keep their proportions. */
  function documentNodes() {
    const nodes = Array.from(document.querySelectorAll('.export-page .artboard')) as HTMLElement[]
    return nodes.map((node, i) => ({ node, size: displaySize(documentState.pages[i]) }))
  }

  async function exportDocumentWord(mode: WordMode) {
    try {
      setStatus('Exporting Word document…')
      const { exportWord } = await import('./lib/wordExport')
      await exportWord(documentNodes(), 'dreamline-document.docx', mode, spreads)
      setStatus(mode === 'editable' ? 'Word document saved with editable text.' : 'Word document saved as page pictures.')
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Export failed.')
    }
  }

  async function importWordReport(file: File) {
    setImporting(true)
    setComposeError('')
    try {
      const { importWord } = await import('./lib/wordImport')
      const report = await importWord(file)
      setComposeFormat('report')
      setComposePages(report.pages)
      setComposeText('')
    } catch (err) {
      setComposePages([])
      setComposeError(err instanceof Error ? err.message : 'That Word file could not be read.')
    } finally {
      setImporting(false)
    }
  }

  async function exportDocumentPdf() {
    const pages = documentNodes()
    if (pages.length === 0) return
    try {
      setStatus('Exporting multi-page PDF…')
      await exportPdfPages(pages, 'dreamline-document.pdf', spreads)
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
        if (page.clean) {
          for (const key of Object.keys(templateById(page.templateId).defaultCopy)) next.copy[key] = ''
          for (const key of ['draftNote', 'exampleNote', 'optionsNote']) next.copy[key] = ''
        }
        next.copy = { ...next.copy, ...page.copy }
        if (page.photos) next.photos = page.photos
        if (page.layout) next.layout = mergeLayout({ ...next.layout, ...page.layout })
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
          <div className="style-row">
            {STYLE_FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={styleFilter === item.id ? 'is-on' : ''}
                onClick={() => setStyleFilter(item.id)}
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
              brand={brand}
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
              {template.useFor ?? template.job}
            </p>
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
            <button type="button" className="ghost" onClick={() => void doExport('webp')}>
              Export WebP
            </button>
            <button type="button" className="ghost" onClick={() => void doExport('pdf')}>
              Export PDF
            </button>
            <button type="button" className="ghost" onClick={() => void exportDocumentPdf()}>
              Export document PDF
            </button>
            <button type="button" className="ghost" onClick={() => void exportDocumentWord('editable')}>
              Export Word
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
                selectedCopy={selectedCopy}
                onSelectCopy={(ids) => {
                  setSelectedCopy(ids)
                  if (ids.length > 0) setTab('copy')
                }}
                onCopyStyles={(copyStyles) => patchLayout({ copyStyles })}
                onSelectPart={selectPart}
                onSelectElement={(layerId) => patchLayout({ selectedElementId: layerId })}
                onMoveElement={(layerId, x, y) =>
                  patchLayout({
                    selectedElementId: layerId,
                    elements: doc.layout.elements.map((layer) =>
                      layer.id === layerId ? { ...layer, x, y } : layer,
                    ),
                  })
                }
                onSelectPhoto={(index) => {
                  setSlot(index)
                  setTab('photo')
                }}
                brand={brand}
              />
            </div>
          </div>
        </div>
        {partPopover ? (
          <div
            ref={popoverRef}
            className="colour-popover"
            style={{ left: Math.min(partPopover.x, window.innerWidth - 260), top: partPopover.y + 12 }}
          >
            <div className="popover-head">
              <p>{splitPartId(partPopover.id).localId.replace('-', ' ')}</p>
              <button type="button" className="popover-close" aria-label="Close colour picker" onClick={() => setPartPopover(null)}>
                ×
              </button>
            </div>
            {isStyleablePart(partPopover.id) ? (
              <div className="segmented" style={{ marginBottom: 8 }}>
                {PART_STYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    className={styleForPart(doc.layout, partPopover.id, defaultPartStyle(partPopover.id)) === style.id ? 'is-on' : ''}
                    onClick={() =>
                      patchLayout({
                        partStyles: { ...doc.layout.partStyles, [partPopover.id]: style.id as PartStyle },
                        selectedPart: partPopover.id,
                      })
                    }
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            ) : null}
            {styleForPart(doc.layout, partPopover.id, defaultPartStyle(partPopover.id)) === 'striped' ? (
              <div className="toggle-row">
                <button
                  type="button"
                  className={mirrorForPart(doc.layout, partPopover.id) ? 'is-on' : ''}
                  onClick={() =>
                    patchLayout({
                      partMirrors: { ...doc.layout.partMirrors, [partPopover.id]: !mirrorForPart(doc.layout, partPopover.id) },
                    })
                  }
                >
                  Mirror stripes
                </button>
              </div>
            ) : null}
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
                      <TemplateCanvas template={pageTemplate} size={pageSize} doc={page} pageNumber={i + 1} pageCount={documentState.pages.length} brand={brand} />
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
          {(['photo', 'elements', 'layout', 'copy', 'export'] as Tab[]).map((id) => (
            <button
              key={id}
              type="button"
              className={tab === id ? 'is-on' : ''}
              onClick={() => setTab(id)}
            >
              {id === 'photo'
                ? 'Photo'
                : id === 'elements'
                  ? 'Elements'
                  : id === 'layout'
                    ? 'Layout'
                    : id === 'copy'
                      ? 'Copy'
                      : 'Export'}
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
                          Photo {i + 1}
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
                    Drop photos here, including WebP, or
                    <div style={{ marginTop: 8 }}>
                      <label className="ghost" style={{ display: 'inline-block' }}>
                        Choose a file
                        <input
                          type="file"
                          accept="image/webp,image/png,image/jpeg,image/avif,.webp,.png,.jpg,.jpeg"
                          multiple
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
                      <div key={item.id} className={`photo-thumb${photo?.src === item.src ? ' is-on' : ''}`}>
                        <button type="button" className="photo-pick" onClick={() => applyPhoto(item)}>
                          <img src={item.src} alt="" />
                          <span>{item.name}</span>
                        </button>
                        <button
                          type="button"
                          className="photo-delete"
                          aria-label={`Delete ${item.name}`}
                          onClick={(event) => {
                            event.stopPropagation()
                            hideOrClearPhoto(item)
                          }}
                        >
                          ×
                        </button>
                      </div>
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

          {tab === 'elements' && (
            <ElementsInspector doc={doc} template={template} library={library} onLayout={patchLayout} />
          )}

          {tab === 'layout' && (
            <>
              <BrandInspector brand={brand} onBrand={applyBrand} />
              <LayoutInspector
                doc={doc}
                template={template}
                controls={controls}
                surfaces={surfaces}
                lotTemplate={lotTemplate}
                onPatch={patch}
                onLayout={patchLayout}
                onCopy={patchCopy}
              />
              <div className="panel-block">
                <ListControls
                  layout={doc.layout}
                  template={template}
                  onLayout={patchLayout}
                  onCopy={(copy) => patch({ copy })}
                  copy={doc.copy}
                />
              </div>
            </>
          )}

          {tab === 'copy' && (
            <div className="panel-block">
              <CopyPlacement
                styles={doc.layout.copyStyles}
                selected={selectedCopy}
                page={size}
                board={() => stageRef.current?.querySelector<HTMLElement>('.artboard') ?? null}
                labelFor={(id) => copySlots.find((s) => s.key === id.split('~')[0])?.label ?? 'Text'}
                onSelect={setSelectedCopy}
                onChange={(copyStyles) => patchLayout({ copyStyles })}
              />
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
                <button type="button" className="ghost" onClick={() => void doExport('webp')}>
                  Export WebP
                </button>
                <button type="button" className="ghost" onClick={() => void doExport('pdf')}>
                  Export PDF
                </button>
              </div>
              <div className="field">
                <span className="label">Double pages</span>
                <div className="segmented">
                  <button type="button" className={spreads === 'double' ? 'is-on' : ''} onClick={() => setSpreads('double')}>
                    Keep as double pages
                  </button>
                  <button type="button" className={spreads === 'single' ? 'is-on' : ''} onClick={() => setSpreads('single')}>
                    Split into single pages
                  </button>
                </div>
                <p className="hint">
                  {documentState.pages.some((page) => isSpread(displaySize(page)))
                    ? 'Applies to PDF and to Word page pictures.'
                    : 'This document has no double pages. Choose A4 landscape spread as the size to make one.'}
                </p>
              </div>
              <div className="field">
                <span className="label">Whole document</span>
                <div className="reset-group">
                  <button type="button" onClick={() => void exportDocumentPdf()}>
                    PDF
                  </button>
                  <button type="button" onClick={() => void exportDocumentWord('editable')}>
                    Word, editable text
                  </button>
                  <button type="button" onClick={() => void exportDocumentWord('exact')}>
                    Word, page pictures
                  </button>
                </div>
                <p className="hint">Editable text lets you change the words in Word. Page pictures keep the exact look.</p>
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
              <TemplateCanvas template={template} size={size} doc={doc} exportId="export-artboard" brand={brand} />
      </div>
      <div className="export-hidden" aria-hidden="true">
        {documentState.pages.map((page, i) => {
          const pageTemplate = templateById(page.templateId)
          const pageSize = displaySize(page)
          return (
            <div className="export-page" key={page.pageId}>
              <TemplateCanvas
                template={pageTemplate}
                size={pageSize}
                doc={page}
                pageNumber={i + 1}
                pageCount={documentState.pages.length}
                brand={brand}
              />
            </div>
          )
        })}
      </div>
      {composeOpen ? (
        <div className="compose-modal" role="dialog" aria-label="Smart Compose">
          <div className="compose-card">
            <h3>Smart Compose</h3>
            <p className="hint">Paste a brief or several pages, or import a Word document. The studio splits the text and chooses layouts that stay readable.</p>
            <div className="word-import">
              <label className="solid">
                {importing ? 'Reading Word document…' : 'Import a Word document as a report'}
                <input
                  type="file"
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  hidden
                  disabled={importing}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (file) void importWordReport(file)
                  }}
                />
              </label>
              <span className="hint">Headings become pages. Lists, tables and pictures come across. The file stays on this computer.</span>
            </div>
            {composeError ? <p className="block">{composeError}</p> : null}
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
                <p className="hint">This replaces the pages now open in the studio.</p>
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
  brand,
  onChoose,
}: {
  template: TemplateDef
  active: boolean
  doc: StudioDoc
  brand: BrandProfile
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
        setShow(entry.isIntersecting || active)
      },
      { root, rootMargin: '320px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [active])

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
            <TemplateCanvas template={template} size={previewSize} doc={doc} brand={brand} />
          </div>
        ) : null}
      </div>
      <div>
        <strong>
          {template.code} {template.name}
        </strong>
        <span>{template.useFor ?? template.job}</span>
      </div>
    </button>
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
