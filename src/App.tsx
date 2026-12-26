import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { BrandInspector } from './components/BrandInspector'
import { ElementsInspector } from './components/ElementsInspector'
import { Icon, type IconName } from './components/Icon'
import { LayoutInspector } from './components/LayoutInspector'
import { IconButton, Menu } from './components/ui'
import { EVENING_PHOTOS, photoFromLibrary } from './data/photos'
import { sizeById, templateById, TEMPLATES } from './data/templates'
import { applyBrandToCopy, loadActiveBrand, saveActiveBrand } from './lib/brandProfile'
import { checkPages, type Issue } from './lib/checks'
import type { ComposePage } from './lib/compose'
import { addPage, applyDocumentBrand, brandNotes, duplicatePage, emptyDocument, pageFromDoc } from './lib/document'
import { splitPartId } from './lib/elements'
import { exportPdfPages, exportPng, exportPngZip, exportWebp, type SpreadMode } from './lib/export'
import { mergeLayout } from './lib/layout'
import { cloneLots } from './lib/lots'
import { contentsFrom, controlsFor, displaySize, makeDoc, switchTemplate } from './lib/pages'
import { purgeElementParts } from './lib/parts'
import { saveDocument } from './lib/store'
import { useStudio } from './lib/useStudio'
import type { WordMode } from './lib/wordExport'
import { isStandaloneDisplay, registerStudioWorker, type BeforeInstallPromptEvent } from './pwa'
import { ChecksPanel } from './studio/ChecksPanel'
import { CommandPalette, ShortcutsDialog, type Command } from './studio/CommandPalette'
import { CopyPanel } from './studio/CopyPanel'
import { ExportPanel, type ExportActions } from './studio/ExportPanel'
import { Gallery } from './studio/Gallery'
import { guideNote, Guides } from './studio/Guides'
import { ListControls } from './studio/ListControls'
import { PageStrip } from './studio/PageStrip'
import { PartPopover, type PickedPart } from './studio/PartPopover'
import { PhotoPanel } from './studio/PhotoPanel'
import { TemplateCanvas } from './templates/TemplateCanvas'
import type { BrandProfile, LibraryPhoto, PartColour, PhotoState, SizeSpec, StudioDocument } from './types'

const ComposeDialog = lazy(() => import('./studio/ComposeDialog'))

type Tab = 'photo' | 'elements' | 'layout' | 'copy' | 'export'
const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'photo', label: 'Photo', icon: 'photo' },
  { id: 'elements', label: 'Elements', icon: 'elements' },
  { id: 'layout', label: 'Layout', icon: 'layout' },
  { id: 'copy', label: 'Copy', icon: 'copy' },
  { id: 'export', label: 'Export', icon: 'export' },
]
const ZOOMS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4]
const THEME = 'dreamline-studio-theme'
const LOT_IDS = ['S03', 'B05', 'L01', 'R13']

const slug = (text: string) => text.trim().replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'dreamline-document'
const typing = () => {
  const active = document.activeElement as HTMLElement | null
  return Boolean(active && (active.isContentEditable || /^(TEXTAREA|SELECT)$/.test(active.tagName) || (active.tagName === 'INPUT' && !/^(range|checkbox)$/.test((active as HTMLInputElement).type))))
}

export default function App() {
  const studio = useStudio()
  const { document: file, doc, change, setDoc, patch, patchLayout, goTo, undo, redo } = studio
  const [tab, setTab] = useState<Tab>('photo')
  const [checksOpen, setChecksOpen] = useState(false)
  /** On a phone or tablet, the one panel that is open over the page. */
  const [sheet, setSheet] = useState<'gallery' | 'inspector' | null>(null)
  const [galleryOpen, setGalleryOpen] = useState(true)
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME) ?? 'light')
  const [dialog, setDialog] = useState<'compose' | 'palette' | 'shortcuts' | null>(null)
  const [slot, setSlot] = useState(0)
  const [library, setLibrary] = useState<LibraryPhoto[]>(EVENING_PHOTOS)
  const [selectedCopy, setSelectedCopy] = useState<string[]>([])
  const [spreads, setSpreads] = useState<SpreadMode>('double')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [saves, setSaves] = useState(0)
  const [guides, setGuides] = useState(false)
  const [zoom, setZoom] = useState<number | 'fit'>('fit')
  const [fit, setFit] = useState(0.4)
  const [part, setPart] = useState<PickedPart | null>(null)
  const [issues, setIssues] = useState<Issue[]>([])
  const [sizeJobs, setSizeJobs] = useState<SizeSpec[]>([])
  const [brand, setBrand] = useState<BrandProfile>(loadActiveBrand)
  const stageRef = useRef<HTMLDivElement>(null)
  const pagesRef = useRef<HTMLDivElement>(null)
  const sizesRef = useRef<HTMLDivElement>(null)
  const install = useInstall()

  const template = templateById(doc.templateId)
  const size = displaySize(doc)
  const exportSize = sizeById(template, doc.sizeId)
  const scale = zoom === 'fit' ? fit : zoom
  // The page being edited stays quick while the strip and the export copies catch up.
  const settled = useDeferredValue(file)
  const notes = brandNotes(settled)
  const toFix = issues.filter((issue) => issue.level === 'fix')

  const say = useCallback((message: string) => setStatus(message), [])
  useEffect(() => {
    if (!status || busy) return
    const timer = window.setTimeout(() => setStatus(''), 5000)
    return () => window.clearTimeout(timer)
  }, [status, busy])
  useEffect(() => {
    if (studio.recovered) say('Picked up where you left off.')
  }, [studio.recovered, say])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME, theme)
  }, [theme])

  // Copy, parts and photo spaces are picked on one page at a time.
  const pageKey = `${file.id}-${file.activeIndex}-${doc.templateId}`
  useEffect(() => {
    setSelectedCopy([])
    setPart(null)
    setSlot(0)
  }, [pageKey])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const measure = () => {
      const room = stage.clientWidth < 700 ? 24 : 64
      setFit(Math.max(0.05, Math.min((stage.clientWidth - room) / size.width, (stage.clientHeight - room) / size.height)))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [size.width, size.height])

  const stepZoom = useCallback(
    (direction: 1 | -1) => setZoom((current) => {
      const from = current === 'fit' ? fit : current
      const next = direction > 0 ? ZOOMS.find((level) => level > from + 0.01) : [...ZOOMS].reverse().find((level) => level < from - 0.01)
      return next ?? from
    }),
    [fit],
  )
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      setZoom((current) => Math.min(4, Math.max(0.05, (current === 'fit' ? fit : current) * Math.exp(-event.deltaY / 400))))
    }
    stage.addEventListener('wheel', wheel, { passive: false })
    return () => stage.removeEventListener('wheel', wheel)
  }, [fit])

  // Check the finished pages once editing pauses.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIssues(checkPages(settled.pages, [...(pagesRef.current?.querySelectorAll<HTMLElement>('.artboard') ?? [])]))
    }, 900)
    return () => window.clearTimeout(timer)
  }, [settled, brand])

  const patchCopy = useCallback((copy: Record<string, string>) => setDoc((current) => ({ ...current, copy: { ...current.copy, ...copy } })), [setDoc])
  const patchPhoto = (index: number, partial: Partial<PhotoState>) =>
    setDoc((current) => ({ ...current, photos: current.photos.map((photo, i) => (i === index ? { ...photo, ...partial } : photo)) }))

  function openTab(next: Tab) {
    setChecksOpen(false)
    setTab(next)
    setSheet('inspector')
  }

  function chooseTemplate(id: string) {
    if (id === doc.templateId) return
    setDoc((current) => switchTemplate(current, id), { step: true })
    setTab(templateById(id).photoSlots > 0 ? 'photo' : 'copy')
    setChecksOpen(false)
    setSheet(null)
  }

  function selectPart(id: string, x: number, y: number) {
    const { layerId } = splitPartId(id)
    patchLayout({ selectedPart: id, selectedElementId: layerId || doc.layout.selectedElementId })
    setPart({ id, x, y })
    setChecksOpen(false)
    setTab(layerId ? 'elements' : 'layout')
    requestAnimationFrame(() => document.getElementById(`part-row-${id}`)?.scrollIntoView({ block: 'nearest' }))
  }

  function colourPart(id: string, colour: PartColour) {
    const lot = id.match(/^lot-(\d+)$/)
    patchLayout({
      partColours: { ...doc.layout.partColours, [id]: colour },
      lots: lot ? doc.layout.lots.map((item, i) => (i === Number(lot[1]) ? { ...item, colour } : item)) : doc.layout.lots,
      selectedPart: id,
    })
  }

  function pickPhoto(item: LibraryPhoto) {
    patchPhoto(slot, photoFromLibrary(item))
    if (item.skyGardens && template.id === 'S01') patchCopy({ caption: 'Sky Gardens, 1 to 5 Cremin Street, Upper Mount Gravatt' })
  }

  function removePhoto(item: LibraryPhoto) {
    if (item.custom) setLibrary((current) => current.filter((photo) => photo.id !== item.id))
    setDoc((current) => ({
      ...current,
      photos: current.photos.map((photo, i) => (photo.src === item.src || i === slot ? { ...photo, src: '', name: 'No photo' } : photo)),
    }))
  }

  function removeElement(id: string) {
    const elements = doc.layout.elements.filter((layer) => layer.id !== id)
    patchLayout({ elements, selectedElementId: '', archElement: elements[0]?.kind ?? 'none', ...purgeElementParts(doc.layout, id) })
  }

  function applyBrand(next: BrandProfile) {
    setBrand(next)
    saveActiveBrand(next)
    change((current) => ({
      ...current,
      pages: current.pages.map((page) => ({
        ...page,
        copy: applyBrandToCopy(
          { ...page.copy, folio: next.companyName, name: page.copy.name ? next.companyName : page.copy.name, web: next.website || page.copy.web },
          next,
        ),
      })),
    }))
  }

  function replaceAll(find: string, replace: string) {
    let count = 0
    const pages = file.pages.map((page) => ({
      ...page,
      copy: Object.fromEntries(
        Object.entries(page.copy).map(([key, text]) => {
          const parts = text.split(find)
          count += parts.length - 1
          return [key, parts.join(replace)]
        }),
      ),
    }))
    if (count > 0) change((current) => ({ ...current, pages }), { step: true })
    say(count > 0 ? `Replaced ${count} ${count === 1 ? 'match' : 'matches'}.` : 'No matches found.')
  }

  function openDocument(next: StudioDocument) {
    change(() => next, { step: true })
    setZoom('fit')
  }

  const save = useCallback(async () => {
    try {
      await saveDocument(file)
      setSaves((n) => n + 1)
      say(`Saved ${file.name}.`)
    } catch {
      say('This browser would not save the document. Download a backup file instead.')
    }
  }, [file, say])

  function applyCompose(pages: ComposePage[]) {
    const built = applyDocumentBrand(
      pages.map((page) => {
        const next = makeDoc(page.templateId)
        next.surface = page.surface
        if (page.clean) {
          for (const key of [...Object.keys(templateById(page.templateId).defaultCopy), 'draftNote', 'exampleNote', 'optionsNote']) next.copy[key] = ''
        }
        next.copy = { ...next.copy, ...page.copy }
        if (page.photos) next.photos = page.photos
        if (page.layout) next.layout = mergeLayout({ ...next.layout, ...page.layout })
        if (page.lots) next.layout = { ...next.layout, lots: cloneLots(page.lots), drawing: true }
        return pageFromDoc(next)
      }),
    )
    openDocument({ id: `doc-${Date.now()}`, name: 'Smart Compose document', pages: built, activeIndex: 0 })
    setDialog(null)
    say(`Smart Compose made ${built.length} pages.`)
  }

  async function runExport(doing: string, done: string, work: () => Promise<unknown>) {
    if (busy) return
    setBusy(true)
    setStatus(doing)
    // Let the export copies catch up with the last edit before they are captured.
    await new Promise((resolve) => window.setTimeout(resolve, 120))
    try {
      await work()
      setStatus(done)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Export failed.')
    } finally {
      setBusy(false)
    }
  }

  /** Every page with its own size, so mixed documents keep their proportions. */
  const boards = () => [...(pagesRef.current?.querySelectorAll<HTMLElement>('.export-page > .artboard') ?? [])]
  const allPages = () => boards().map((node, i) => ({ node, size: displaySize(file.pages[i]) }))
  const fileName = slug(file.name)
  const pageName = `${template.code}-${slug(template.name)}`

  const actions: ExportActions = {
    page: (kind) =>
      void runExport(`Exporting ${kind.toUpperCase()}…`, kind === 'pdf' ? 'PDF saved at the page size.' : 'Image saved at double size.', async () => {
        const node = boards()[file.activeIndex]
        if (!node) throw new Error('This page is not ready to export yet.')
        if (kind === 'png') return exportPng(node, `${pageName}.png`)
        if (kind === 'webp') return exportWebp(node, `${pageName}.webp`)
        const faces = [...node.querySelectorAll<HTMLElement>('.card-face')]
        return exportPdfPages(faces.length === 2 ? faces.map((face) => ({ node: face, size: exportSize })) : [{ node, size }], `${pageName}.pdf`, spreads)
      }),
    images: () =>
      void runExport('Exporting every page…', `${file.pages.length} images saved in one ZIP.`, () =>
        exportPngZip(boards().map((node, i) => ({ node, name: `${String(i + 1).padStart(2, '0')}-${slug(templateById(file.pages[i].templateId).name)}` })), `${fileName}.zip`)),
    sizes: () => setSizeJobs(template.sizes),
    pdf: (press) =>
      void runExport('Exporting PDF…', press ? 'Print PDF saved with bleed and crop marks.' : 'PDF saved.', () =>
        exportPdfPages(allPages(), `${fileName}${press ? '-print' : ''}.pdf`, press ? 'single' : spreads, { press })),
    word: (mode: WordMode) =>
      void runExport('Exporting Word document…', mode === 'editable' ? 'Word document saved with editable text.' : 'Word document saved as page pictures.', async () => {
        const { exportWord } = await import('./lib/wordExport')
        await exportWord(allPages(), `${fileName}.docx`, mode, spreads)
      }),
  }
  useEffect(() => {
    if (sizeJobs.length === 0) return
    void runExport('Exporting every size…', `${sizeJobs.length} sizes saved in one ZIP.`, async () => {
      const nodes = [...(sizesRef.current?.querySelectorAll<HTMLElement>('.export-size > .artboard') ?? [])]
      await exportPngZip(nodes.map((node, i) => ({ node, name: `${pageName}-${sizeJobs[i].id}` })), `${pageName}-sizes.zip`)
    }).then(() => setSizeJobs([]))
    // Runs once for each request, after the extra sizes have been drawn.
  }, [sizeJobs])

  const fillContents = () => {
    const items = contentsFrom(file.pages)
    if (items) patchCopy({ items })
    say(items ? 'Contents filled from this document.' : 'Add more pages with headings first.')
  }

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const command = event.ctrlKey || event.metaKey
      const name = event.key.toLowerCase()
      if (command && name === 'k') {
        event.preventDefault()
        setDialog('palette')
        return
      }
      if (dialog) return
      if (command && name === 's') {
        event.preventDefault()
        void save()
        return
      }
      if (typing()) return
      const run = (action: () => void) => {
        event.preventDefault()
        action()
      }
      if (command) {
        if (name === 'z') run(event.shiftKey ? redo : undo)
        else if (name === 'y') run(redo)
        else if (name === 'd') run(() => change(duplicatePage, { step: true }))
        else if (name === '0') run(() => setZoom('fit'))
        else if (name === '=' || name === '+') run(() => stepZoom(1))
        else if (name === '-') run(() => stepZoom(-1))
        return
      }
      if (event.key === 'PageDown') run(() => goTo(file.activeIndex + 1))
      else if (event.key === 'PageUp') run(() => goTo(file.activeIndex - 1))
      else if (event.key === '?') run(() => setDialog('shortcuts'))
      else if (name === 'g' && !event.altKey) run(() => setGuides((on) => !on))
      if (tab !== 'elements' || selectedCopy.length > 0) return
      const layer = doc.layout.elements.find((item) => item.id === doc.layout.selectedElementId)
      if (!layer || layer.locked) return
      const step = event.shiftKey ? 5 : 0.5
      const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key]
      if (move && (document.activeElement as HTMLElement | null)?.tagName !== 'INPUT') {
        run(() => patchLayout({ elements: doc.layout.elements.map((item) => (item.id === layer.id ? { ...item, x: item.x + move[0], y: item.y + move[1] } : item)) }))
      } else if (event.key === 'Delete' || event.key === 'Backspace') run(() => removeElement(layer.id))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const commands = useMemo<Command[]>(
    () => dialog !== 'palette' ? [] : [
      { label: 'Smart Compose', hint: 'Turn a brief into pages', run: () => setDialog('compose') },
      { label: 'Export PDF', hint: 'Whole document', run: () => actions.pdf(false) },
      { label: 'Export print PDF', hint: 'Bleed and crop marks', run: () => actions.pdf(true) },
      { label: 'Export PNG', hint: 'This page', run: () => actions.page('png') },
      { label: 'Export PNG in every size', hint: 'This page', run: actions.sizes },
      { label: 'Export Word', hint: 'Editable text', run: () => actions.word('editable') },
      { label: 'Save document', hint: 'Ctrl S', run: () => void save() },
      { label: 'New document', hint: 'Undo brings this one back', run: () => openDocument(emptyDocument(makeDoc('S01'))) },
      { label: 'Add page', run: () => change((d) => addPage(d, makeDoc(doc.templateId)), { step: true }) },
      { label: 'Reset this page', hint: 'Back to the approved copy and layout', run: () => setDoc(makeDoc(doc.templateId), { step: true }) },
      { label: guides ? 'Hide guides' : 'Show guides', hint: 'G', run: () => setGuides(!guides) },
      { label: 'Page checks', run: () => { setChecksOpen(true); setSheet('inspector') } },
      { label: theme === 'dark' ? 'Light interface' : 'Dark interface', run: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
      { label: 'Keyboard shortcuts', hint: '?', run: () => setDialog('shortcuts') },
      ...(file.pages.length > 1 ? file.pages.map((page, i) => ({ label: `Go to page ${i + 1}`, hint: templateById(page.templateId).name, run: () => goTo(i) })) : []),
      ...TEMPLATES.map((item) => ({ label: `${item.code} ${item.name}`, hint: item.job, run: () => chooseTemplate(item.id) })),
    ],
    // Built only when the list opens.
    [dialog],
  )

  const exportItems = [
    { heading: 'This page' },
    { label: 'PNG', hint: 'Double size', run: () => actions.page('png') },
    { label: 'WebP', hint: 'Smaller file', run: () => actions.page('webp') },
    { label: 'PNG in every size', hint: `${template.sizes.length}`, run: actions.sizes },
    { heading: 'Whole document' },
    { label: 'PDF', run: () => actions.pdf(false) },
    { label: 'Print PDF', hint: 'Bleed and marks', run: () => actions.pdf(true) },
    { label: 'Word', hint: 'Editable text', run: () => actions.word('editable') },
    { label: 'PNG of every page', hint: 'ZIP', run: actions.images },
  ]

  return (
    <div className={`studio${galleryOpen ? '' : ' is-wide'}${sheet ? ` has-${sheet}` : ''}`}>
      <header className="topbar">
        <IconButton icon="panel" label={galleryOpen ? 'Hide layouts' : 'Show layouts'} className="desktop-only" on={galleryOpen} onClick={() => setGalleryOpen(!galleryOpen)} />
        <h1>Dreamline Studio</h1>
        <input className="document-title" aria-label="Document name" value={file.name} onChange={(e) => change((current) => ({ ...current, name: e.target.value }))} />
        <span className="save-state desktop-only" title="Your work is kept in this browser">
          {studio.saved === 'failed' ? 'Not saved, download a backup' : studio.saved === 'saving' ? 'Saving' : install.online ? 'Saved' : 'Saved, offline'}
        </span>
        <div className="topbar-actions">
          <IconButton icon="undo" label="Undo" disabled={!studio.canUndo} onClick={undo} />
          <IconButton icon="redo" label="Redo" disabled={!studio.canRedo} onClick={redo} />
          <IconButton icon="search" label="Find a command or layout, Ctrl K" onClick={() => setDialog('palette')} />
          <IconButton icon="keyboard" label="Keyboard shortcuts" className="desktop-only" onClick={() => setDialog('shortcuts')} />
          <IconButton icon="theme" label={theme === 'dark' ? 'Light interface' : 'Dark interface'} className="desktop-only" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
          {install.prompt ? <button type="button" className="ghost desktop-only" onClick={install.prompt}>Install app</button> : null}
          <button type="button" className="ghost compose-button" onClick={() => setDialog('compose')}>
            <Icon name="compose" />
            <span>Smart Compose</span>
          </button>
          <Menu label="Export" icon="export" items={exportItems} />
        </div>
      </header>

      <aside className="rail rail-left" aria-label="Layouts">
        <Gallery activeId={doc.templateId} brand={brand} onChoose={chooseTemplate} />
      </aside>

      <main className="workspace">
        {install.updateReady ? (
          <div className="update-bar" role="status">
            <span>A new version is ready</span>
            <button type="button" className="solid" onClick={() => window.location.reload()}>Refresh</button>
          </div>
        ) : null}
        <div className="workspace-bar">
          <h2>{template.name}</h2>
          <select aria-label="Page size" value={doc.sizeId} onChange={(e) => patch({ sizeId: e.target.value })}>
            {template.sizes.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
          <div className="workspace-tools">
            {guides ? <span className="guide-note desktop-only">{guideNote(size)}</span> : null}
            <IconButton icon="guides" label="Guides" on={guides} onClick={() => setGuides(!guides)} />
            <div className="zoom">
              <IconButton icon="minus" label="Zoom out" onClick={() => stepZoom(-1)} />
              <button type="button" className="zoom-value" title="Fit to the window" onClick={() => setZoom(zoom === 'fit' ? 1 : 'fit')}>
                {Math.round(scale * 100)}%
              </button>
              <IconButton icon="plus" label="Zoom in" onClick={() => stepZoom(1)} />
            </div>
          </div>
        </div>
        <div className={`stage${zoom === 'fit' ? '' : ' is-zoomed'}`} ref={stageRef}>
          <div className="artboard-scale" style={{ width: size.width * scale, height: size.height * scale }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
              <TemplateCanvas
                template={template}
                size={size}
                doc={doc}
                interactive
                pageNumber={file.activeIndex + 1}
                pageCount={file.pages.length}
                onPan={(i, x, y) => patchPhoto(i, { focalX: x, focalY: y })}
                onCopy={(key, value) => patchCopy({ [key]: value })}
                selectedCopy={selectedCopy}
                onSelectCopy={(ids) => {
                  setSelectedCopy(ids)
                  if (ids.length === 0) return
                  setChecksOpen(false)
                  setTab('copy')
                }}
                onCopyStyles={(copyStyles) => patchLayout({ copyStyles })}
                onSelectPart={selectPart}
                onSelectElement={(selectedElementId) => {
                  patchLayout({ selectedElementId })
                  setChecksOpen(false)
                  setTab('elements')
                }}
                onMoveElement={(id, x, y) => patchLayout({ selectedElementId: id, elements: doc.layout.elements.map((layer) => (layer.id === id ? { ...layer, x, y } : layer)) })}
                onSelectPhoto={(index) => {
                  setSlot(index)
                  setChecksOpen(false)
                  setTab('photo')
                }}
                brand={brand}
              />
            </div>
            {guides ? <Guides size={size} /> : null}
          </div>
        </div>
        {part ? <PartPopover part={part} doc={doc} onLayout={patchLayout} onColour={colourPart} onClose={() => setPart(null)} /> : null}
        <PageStrip document={settled} brand={brand} issues={new Set(toFix.map((issue) => issue.page))} onChange={(update) => change(update, { step: true })} onGo={goTo} />
        {status ? <p className="workspace-status" role="status">{status}</p> : null}
      </main>

      <aside className="rail rail-right" aria-label="Settings">
        <div className="tabs">
          {TABS.map((item) => (
            <button key={item.id} type="button" className={tab === item.id && !checksOpen ? 'is-on' : ''} aria-pressed={tab === item.id && !checksOpen} onClick={() => openTab(item.id)}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <div className="inspector">
          {checksOpen ? (
            <ChecksPanel
              issues={issues}
              notes={notes}
              pageCount={file.pages.length}
              onClose={() => setChecksOpen(false)}
              onOpen={(issue) => {
                goTo(issue.page)
                openTab(issue.tab)
                if (issue.copyKey) window.setTimeout(() => setSelectedCopy([issue.copyKey!]), 60)
              }}
            />
          ) : tab === 'photo' ? (
            <PhotoPanel template={template} photo={doc.photos[slot] ?? doc.photos[0]} slot={slot} library={library} onSlot={setSlot} onLibrary={setLibrary} onPick={pickPhoto} onRemove={removePhoto} onPhoto={(partial) => patchPhoto(slot, partial)} />
          ) : tab === 'elements' ? (
            <ElementsInspector doc={doc} template={template} library={library} onLayout={patchLayout} />
          ) : tab === 'layout' ? (
            <>
              <LayoutInspector
                doc={doc}
                template={template}
                controls={controlsFor(template)}
                surfaces={template.surfaces}
                lotTemplate={LOT_IDS.includes(template.id) || Boolean(template.recipe?.family.startsWith('lot-')) || doc.layout.archElement === 'lot-grid' || doc.layout.drawing}
                onPatch={patch}
                onLayout={patchLayout}
                onCopy={(key, value) => patchCopy({ [key]: value })}
              />
              <div className="panel-block">
                <ListControls layout={doc.layout} template={template} onLayout={patchLayout} onCopy={(copy) => patch({ copy })} copy={doc.copy} />
              </div>
              <BrandInspector brand={brand} onBrand={applyBrand} />
            </>
          ) : tab === 'copy' ? (
            <CopyPanel
              key={doc.templateId}
              doc={doc}
              template={template}
              size={size}
              selected={selectedCopy}
              board={() => stageRef.current?.querySelector<HTMLElement>('.artboard') ?? null}
              onSelect={setSelectedCopy}
              onStyles={(copyStyles) => patchLayout({ copyStyles })}
              onCopy={patchCopy}
              onReplaceAll={replaceAll}
              onFillContents={fillContents}
              onStatus={say}
            />
          ) : (
            <ExportPanel
              document={file}
              doc={doc}
              spreads={spreads}
              issues={toFix.length}
              saves={saves}
              actions={actions}
              onSpreads={setSpreads}
              onOpen={openDocument}
              onPage={(next) => setDoc(next, { step: true })}
              onRename={(name) => change((current) => ({ ...current, name }))}
              onStatus={say}
              onChecks={() => setChecksOpen(true)}
            />
          )}
        </div>
        {tab !== 'export' && !checksOpen && issues.length > 0 ? (
          <button type="button" className={`check-summary is-foot${toFix.length ? '' : ' is-clear'}`} onClick={() => setChecksOpen(true)}>
            {toFix.length ? `${toFix.length} to fix` : 'Nothing to fix'}
            {issues.length > toFix.length ? `, ${issues.length - toFix.length} worth a look` : ''}
          </button>
        ) : null}
      </aside>

      <nav className="tabbar" aria-label="Panels">
        <button type="button" className={sheet === 'gallery' ? 'is-on' : ''} onClick={() => setSheet(sheet === 'gallery' ? null : 'gallery')}>
          <Icon name="layouts" size={18} />
          <span>Layouts</span>
        </button>
        {TABS.map((item) => {
          const on = sheet === 'inspector' && tab === item.id
          return (
            <button key={item.id} type="button" className={on ? 'is-on' : ''} onClick={() => (on ? setSheet(null) : openTab(item.id))}>
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="export-hidden" ref={pagesRef} aria-hidden="true" inert>
        {settled.pages.map((page, i) => (
          <div className="export-page" key={page.pageId}>
            <TemplateCanvas template={templateById(page.templateId)} size={displaySize(page)} doc={page} pageNumber={i + 1} pageCount={settled.pages.length} brand={brand} />
          </div>
        ))}
      </div>
      {sizeJobs.length > 0 ? (
        <div className="export-hidden" ref={sizesRef} aria-hidden="true" inert>
          {sizeJobs.map((item) => (
            <div className="export-size" key={item.id}>
              <TemplateCanvas template={template} size={item} doc={{ ...doc, sizeId: item.id }} pageNumber={file.activeIndex + 1} pageCount={file.pages.length} brand={brand} />
            </div>
          ))}
        </div>
      ) : null}

      {dialog === 'compose' ? (
        <Suspense fallback={null}>
          <ComposeDialog onClose={() => setDialog(null)} onApply={applyCompose} />
        </Suspense>
      ) : null}
      {dialog === 'palette' ? <CommandPalette commands={commands} onClose={() => setDialog(null)} /> : null}
      {dialog === 'shortcuts' ? <ShortcutsDialog onClose={() => setDialog(null)} /> : null}
    </div>
  )
}

/** Installing as an app, working offline and picking up new versions. */
function useInstall() {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(isStandaloneDisplay)
  const [online, setOnline] = useState(() => navigator.onLine)
  const [updateReady, setUpdateReady] = useState(false)
  useEffect(() => {
    registerStudioWorker()
    const listeners: [string, (event: Event) => void][] = [
      ['beforeinstallprompt', (e) => { e.preventDefault(); setEvent(e as BeforeInstallPromptEvent) }],
      ['appinstalled', () => { setInstalled(true); setEvent(null) }],
      ['online', () => setOnline(true)],
      ['offline', () => setOnline(false)],
      ['dreamline-sw-update', () => setUpdateReady(true)],
    ]
    for (const [name, listener] of listeners) window.addEventListener(name, listener)
    return () => {
      for (const [name, listener] of listeners) window.removeEventListener(name, listener)
    }
  }, [])
  const prompt = event && !installed
    ? () => void event.prompt().then(() => event.userChoice).then((choice) => {
        setEvent(null)
        if (choice.outcome === 'accepted') setInstalled(true)
      })
    : null
  return { online, updateReady, prompt }
}
