import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { BrandInspector } from './components/BrandInspector'
import { ElementsInspector } from './components/ElementsInspector'
import { Icon, type IconName } from './components/Icon'
import { LayoutInspector } from './components/LayoutInspector'
import { IconButton, Menu } from './components/ui'
import { EVENING_PHOTOS, photoFromLibrary } from './data/photos'
import { placesFor, shortPlace } from './data/sizes'
import { sizeById, templateById, TEMPLATES } from './data/templates'
import { applyBrandToCopy, loadActiveBrand, saveActiveBrand } from './lib/brandProfile'
import { addSection, copySection, fillPage, moveSection, patchSection, placeSection, removeSection, setSections, topEnd, type Spot } from './lib/sections'
import { sideOf } from './lib/room'
import { listsFor } from './lib/lists'
import { isBlank } from './lib/room'
import type { Component } from './data/components'
import { addClip, addClips, alignBlocks, clipOf, leadRun, moveBlocks, orderBlocks, patchBlocks, photoSpaces, removeBlocks, resetBlocks, type Clip } from './lib/blockActions'
import { blocksOf, KIND_LABELS, panelHex } from './lib/blocks'
import { ground, SURFACE_LABELS } from './lib/brand'
import { checkPages, type Issue } from './lib/checks'
import { normaliseCopyStyles, PLAIN_COPY } from './lib/copyStyles'
import { slotsFor } from './lib/copySlots'
import { downloadBlob, readFile } from './lib/file'
import { newNote, touch } from './lib/notes'
import { replaceWords } from './lib/replace'
import { nextTemplate } from './lib/report'
import type { ComposePage } from './lib/compose'
import { addPage, applyDocumentBrand, brandNotes, deletePage, duplicatePage, emptyDocument, pageFromDoc } from './lib/document'
import { splitPartId } from './lib/elements'
import { exportPdfPages, exportPng, exportPngZip, exportWebp, type SpreadMode } from './lib/export'
import { makeShot } from './lib/animate'
import { mergeLayout } from './lib/layout'
import { EFFECT_GROUPS, EFFECT_LIST, normaliseMotion, PLAIN_MOTION } from './lib/motion'
import { motionFor } from './lib/motionFor'
import { listParts, readScene, type PartInfo } from './lib/scene'
import { cloneLots } from './lib/lots'
import { contentsFrom, controlsFor, displaySize, makeDoc, switchTemplate } from './lib/pages'
import { purgeElementParts } from './lib/parts'
import { deleteTemplate, listTemplates, saveDocument, saveTemplate } from './lib/store'
import { useStudio } from './lib/useStudio'
import type { WordMode } from './lib/wordExport'
import { isStandaloneDisplay, registerStudioWorker, type BeforeInstallPromptEvent } from './pwa'
import { ComponentsPanel, SectionList, type AddAt } from './studio/ComponentsPanel'
import { FolioPanel, type FolioChange, type FolioScope } from './studio/FolioPanel'
import { RoomHandles, RoomPanel } from './studio/RoomPanel'
import { RowsPanel } from './studio/RowsPanel'
import { AddPanel, type AddWhat } from './studio/AddPanel'
import { BlockInspector } from './studio/BlockInspector'
import { ChecksPanel } from './studio/ChecksPanel'
import { CommandPalette, ShortcutsDialog, type Command } from './studio/CommandPalette'
import { ContextMenu, type QuickItem } from './studio/ContextMenu'
import { CopyPanel } from './studio/CopyPanel'
import { ExportPanel, type ExportActions } from './studio/ExportPanel'
import { Gallery } from './studio/Gallery'
import { guideNote, Guides } from './studio/Guides'
import { MotionPanel } from './studio/MotionPanel'
import { MotionPlayer } from './studio/MotionPlayer'
import { NotePins, NotesPanel, type NoteDraft } from './studio/NotesPanel'
import { PageStrip } from './studio/PageStrip'
import { addItems, alignItems, colourItems, frameItems, sizeItems } from './studio/quickActions'
import { PartPopover, type PickedPart } from './studio/PartPopover'
import { PhotoPanel } from './studio/PhotoPanel'
import { TemplateCanvas } from './templates/TemplateCanvas'
import type { Block, BlockBox, BrandProfile, CopyStyle, LibraryPhoto, Motion, MotionEffect, MyTemplate, PartColour, PhotoState, ReviewNote, SizeSpec, StudioDoc, StudioDocument } from './types'

const ComposeDialog = lazy(() => import('./studio/ComposeDialog'))
const SaveTemplateDialog = lazy(() => import('./studio/SaveTemplateDialog'))

type Tab = 'photo' | 'elements' | 'layout' | 'copy' | 'motion' | 'export'
const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'photo', label: 'Photo', icon: 'photo' },
  { id: 'elements', label: 'Elements', icon: 'elements' },
  { id: 'layout', label: 'Layout', icon: 'layout' },
  { id: 'copy', label: 'Copy', icon: 'copy' },
  { id: 'motion', label: 'Motion', icon: 'motion' },
  { id: 'export', label: 'Export', icon: 'export' },
]
const ZOOMS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4]
const THEME = 'dreamline-studio-theme'
const BLANKS = { social: 'S00', brochure: 'B00', report: 'R00', landowner: 'L00' } as const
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
  /** A panel that takes over the settings side: page checks or review notes. */
  const [side, setSide] = useState<'checks' | 'notes' | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [clips, setClips] = useState<Clip[]>([])
  const [look, setLook] = useState<Partial<CopyStyle> | null>(null)
  const [mine, setMine] = useState<MyTemplate[]>([])
  const [menu, setMenu] = useState<{ x: number; y: number; title: string; items: QuickItem[] } | null>(null)
  const [noteDraft, setNoteDraft] = useState<NoteDraft | null>(null)
  const [openNote, setOpenNote] = useState('')
  /** On a phone or tablet, the one panel that is open over the page. */
  const [sheet, setSheet] = useState<'gallery' | 'inspector' | null>(null)
  const [galleryOpen, setGalleryOpen] = useState(true)
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME) ?? 'light')
  const [dialog, setDialog] = useState<'compose' | 'palette' | 'shortcuts' | 'template' | null>(null)
  const [slot, setSlot] = useState(0)
  const [folioScope, setFolioScope] = useState<FolioScope>('page')
  const [library, setLibrary] = useState<LibraryPhoto[]>(EVENING_PHOTOS)
  const [selectedCopy, setSelectedCopy] = useState<string[]>([])
  const [spreads, setSpreads] = useState<SpreadMode>('double')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [saves, setSaves] = useState(0)
  const [aimed, setAimed] = useState<string[]>([])
  const [film, setFilm] = useState<{ what: 'page' | 'all'; once: boolean; n: number } | null>(null)
  const stopVideo = useRef(false)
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
  const blocks = useMemo(() => blocksOf(template, doc, size), [template, doc, size.width, size.height])
  const lists = useMemo(() => listsFor(template, doc, size, blocks), [template, doc, size.width, size.height, blocks])
  const pickedBlocks = picked.flatMap((id) => blocks.find((block) => block.id === id) ?? [])
  const pageId = file.pages[file.activeIndex].pageId
  const pageNotes = (file.notes ?? []).filter((note) => note.pageId === pageId && !note.done)
  const openNotes = (file.notes ?? []).filter((note) => !note.done && file.pages.some((page) => page.pageId === note.pageId)).length

  const say = useCallback((message: string) => setStatus(message), [])
  useEffect(() => {
    if (!status || busy) return
    const timer = window.setTimeout(() => setStatus(''), 5000)
    return () => window.clearTimeout(timer)
  }, [status, busy])
  useEffect(() => {
    if (studio.recovered) say('Picked up where you left off.')
  }, [studio.recovered, say])

  const refreshMine = useCallback(() => listTemplates().then(setMine, () => undefined), [])
  useEffect(() => void refreshMine(), [refreshMine])

  // Say so when a report gains its closing page, since it was not asked for by hand.
  const lastPage = file.pages.at(-1)!.pageId
  const lastSeen = useRef(lastPage)
  useEffect(() => {
    if (lastPage !== lastSeen.current && lastPage.startsWith('closing-')) say('The report closing lockup is now the last page.')
    lastSeen.current = lastPage
  }, [lastPage, say])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME, theme)
  }, [theme])

  // Copy, parts and photo spaces are picked on one page at a time.
  const pageKey = `${file.id}-${file.activeIndex}-${doc.templateId}`
  useEffect(() => {
    setSelectedCopy([])
    setPicked([])
    setAimed([])
    setNoteDraft(null)
    setPart(null)
    setSlot(0)
    setFilm((current) => (current?.once && current.n === file.activeIndex ? current : null))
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
    setSide(null)
    setTab(next)
    setSheet('inspector')
    // The preview that plays when a layout is picked gives way to the handles on the page.
    if (next === 'layout' || next === 'elements') setFilm((current) => (current?.once ? null : current))
  }

  function chooseTemplate(id: string, sizeId?: string) {
    const own = mine.find((item) => item.replaces === id)
    const fit = sizeId && templateById(id).sizes.some((item) => item.id === sizeId) ? { sizeId } : {}
    if (id === doc.templateId && (!own || doc.mine === own.id)) return void (fit.sizeId && fit.sizeId !== doc.sizeId && patch(fit))
    setDoc((current) => ({ ...switchTemplate(current, id, own?.doc), ...fit }), { step: true })
    const moves = !own && !(doc.still && !templateById(id).motion)
    setTab(!own && templateById(id).motion ? 'motion' : templateById(id).photoSlots > 0 ? 'photo' : 'copy')
    setSide(null)
    setSheet(null)
    // An animated layout shows itself once, unless the computer is set to less motion.
    if (moves && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setFilm({ what: 'page', once: true, n: file.activeIndex })
    else setFilm(null)
  }

  /** One of the user's own layouts, with the words already on the page carried over. */
  function chooseMine(item: MyTemplate) {
    setDoc((current) => switchTemplate(current, item.doc.templateId, item.doc), { step: true })
    setSheet(null)
  }

  async function keepTemplate(item: MyTemplate) {
    try {
      await saveTemplate(item)
      setDoc((current) => ({ ...current, mine: item.id }), { quiet: true })
      await refreshMine()
      say(`Saved ${item.name}. It is under Mine.`)
    } catch {
      say('This browser would not save the layout.')
    }
  }

  async function removeTemplate(item: MyTemplate) {
    if (!window.confirm(`Delete your layout ${item.name}? Pages that use it stay as they are.`)) return
    await deleteTemplate(item.id)
    await refreshMine()
    say(`Deleted ${item.name}.`)
  }

  const newPage = (id?: string) => change((d) => addPage(d, { ...makeDoc(id ?? nextTemplate(d)), ...(doc.still ? { motion: undefined, still: true } : {}) }), { step: true })

  function pickBlocks(wanted: string[]) {
    // One of a group picks them all. A second click picks just the one.
    const groups = new Set(blocks.flatMap((block) => (block.group && wanted.includes(block.id) ? [block.group] : [])))
    const whole = blocks.flatMap((block) => (wanted.includes(block.id) || (block.group && groups.has(block.group)) ? [block.id] : []))
    const ids = groups.size > 0 && !(wanted.length === 1 && whole.every((id) => picked.includes(id))) ? whole : wanted
    setPicked(ids)
    setAimed(ids)
    if (ids.length === 0) return
    setSelectedCopy([])
    setSide(null)
    const first = blocks.find((block) => block.id === ids[0])
    if (first?.kind === 'photo') setSlot(first.slot ?? 0)
    if (tab !== 'motion' || !doc.motion) setTab(first?.kind === 'text' ? 'copy' : first?.kind === 'photo' ? 'photo' : 'elements')
  }

  const [stageHasFolio, setStageHasFolio] = useState(false)
  useEffect(() => {
    if (tab === 'layout') setStageHasFolio(Boolean(stageRef.current?.querySelector('.folio')))
  }, [tab, doc, pageKey])

  const editBlocks = (update: (current: StudioDoc) => StudioDoc, step = true) => setDoc(update, { step })

  /** Adds a part at the pointer, or in the middle of the page. */
  function addPart(what: AddWhat, at?: { x: number; y: number }, photo?: PhotoState) {
    const wide = size.width / size.height
    const [w, h] = {
      text: [60, what.block?.style ? 14 : 12], photo: [45, 45 * wide * 0.72], panel: [50, 30], motif: [40, 40 * wide * 0.8], icon: [10, 10 * wide], data: [70, Math.min(60, 60 * wide)], logo: [24, 24 * wide * 0.24], line: [60, 0.2], qr: [18, 18 * wide],
    }[what.kind] as [number, number]
    const used = new Set(doc.photos.map((item) => item.src))
    // Words never sit straight on a photo, so they arrive with a solid ground there.
    const frame = stageRef.current?.querySelector('.artboard')?.getBoundingClientRect()
    const point = at ?? { x: 50, y: 50 }
    const onPhoto = Boolean(frame) && [[0, 0], [-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].some(([dx, dy]) =>
      document.elementsFromPoint(frame!.left + ((point.x + dx * w) / 100) * frame!.width, frame!.top + ((point.y + dy * h) / 100) * frame!.height).some((el) => el.closest('.stage .photo-frame, .stage .treated-photo')))
    // A page has one background, so a new choice takes the place of the last.
    const old = what.back ? blocks.find((block) => block.kind === 'motif' && block.id.startsWith('x-') && !block.locked && block.x === 0 && block.y === 0 && block.w === 100 && block.h === 100) : undefined
    if (old) {
      setDoc(patchBlocks(doc, [old.id], { ...what.block }), { step: true })
      setPicked([old.id])
      return setTab('elements')
    }
    const next = addClip(doc, {
      block: { id: '', kind: what.kind, x: at ? at.x - w / 2 : (100 - w) / 2, y: at ? at.y - h / 2 : (100 - h) / 2, w, h, on: ground(doc.surface), style: what.kind === 'text' ? 'read-18' : undefined, fill: what.kind === 'panel' ? 'lead' : what.kind === 'text' && onPhoto ? 'dark' : undefined, icon: what.kind === 'icon' ? 'house' : undefined, ...(what.back ? { x: 0, y: 0, w: 100, h: 100, fade: 45 } : {}), ...what.block },
      text: what.kind === 'text' ? (what.text ?? 'Your words here') : what.kind === 'qr' ? `https://${doc.copy.web || brand.website || 'dreamline.com.au'}` : what.text,
      photo: what.kind === 'photo' ? (photo ?? photoFromLibrary(library.find((item) => !used.has(item.src)) ?? library[0])) : undefined,
    })
    setDoc(what.back ? orderBlocks(template, next.doc, size, [next.id], 'back') : next.doc, { step: true })
    // Behind a photo that fills the page a background cannot be seen, so say so instead of seeming to do nothing.
    if (what.back && frame) {
      let hidden = 0
      for (let i = 0; i < 25; i++) {
        const [px, py] = [frame.left + frame.width * (0.1 + 0.2 * (i % 5)), frame.top + frame.height * (0.1 + 0.2 * Math.floor(i / 5))]
        if (document.elementsFromPoint(px, py).some((el) => el.closest('.stage .photo-frame, .stage .treated-photo'))) hidden++
      }
      if (hidden > 15) say('The background is behind the photo. Hide the photo, or choose Bring to front to lay it over the top.')
    }
    setPicked([next.id])
    setSelectedCopy([])
    setSide(null)
    if (what.kind === 'photo') setSlot(next.doc.photos.length - 1)
    setTab(what.kind === 'text' ? 'copy' : what.kind === 'photo' ? 'photo' : 'elements')
    setSheet(null)
  }

  /** Puts a photo or a colour in a strip of the page that has been kept clear. */
  function fillStrip(kind: 'photo' | 'panel', box: BlockBox) {
    const used = new Set(doc.photos.map((item) => item.src))
    const next = addClip(doc, { block: { id: '', kind, ...box, fill: kind === 'panel' ? 'lead' : undefined }, photo: kind === 'photo' ? photoFromLibrary(library.find((item) => !used.has(item.src)) ?? library[0]) : undefined })
    setDoc(next.doc, { step: true })
    pickBlocks([next.id])
    if (kind === 'photo') { setSlot(next.doc.photos.length - 1); setTab('photo') } else setTab('elements')
  }

  const [addAt, setAddAt] = useState<AddAt>('next')
  const [openSection, setOpenSection] = useState('')
  const placePart = (id: string, spot: Spot) => { setDoc((d) => placeSection(template, d, id, spot, size), { step: true }); setOpenSection(id) }
  /** Adds a component where it was asked for, and moves everything else over. */
  function addComponent(item: Component) {
    const used = new Set(doc.photos.map((photo) => photo.src))
    const fresh = [...library.filter((photo) => !used.has(photo.src)), ...library].map(photoFromLibrary)
    const last = doc.layout.sections.at(-1)
    const spot: Spot = addAt === 'beside' && last ? { next: last.id, as: 'beside' } : addAt === 'next' || addAt === 'beside' ? (last && ['top', 'foot'].includes(sideOf(template, doc.layout, last)) ? { next: last.id, as: 'after' } : isBlank(template) ? topEnd(template, doc) : { side: 'foot' }) : { side: addAt }
    const next = addSection(template, doc, item, size, fresh, spot)
    setDoc(next.doc, { step: true })
    setPicked([])
    setFilm(null)
    setOpenSection(next.id)
    say(`Added ${item.name.toLowerCase()}. Drag its name beside the page to move the whole component.`)
  }

  /** Changes the running page number and company name on this page, or on a run of pages. */
  const onScope = (i: number) => i === file.activeIndex || folioScope === 'all' || (folioScope === 'after' && i > file.activeIndex) || (folioScope === 'before' && i < file.activeIndex)
  function changeFolio({ folio, show, copy }: FolioChange) {
    change((d) => ({ ...d, pages: d.pages.map((page, i) => (onScope(i) ? { ...page, copy: { ...page.copy, ...copy }, layout: { ...page.layout, folio: folio ? { ...page.layout.folio, ...folio } : page.layout.folio, showFolio: show ?? page.layout.showFolio } } : page)) }), { step: !copy })
  }
  const folioShown = doc.layout.showFolio && (Boolean(doc.layout.folio) || Boolean(stageHasFolio))

  function paste(shift = 3) {
    if (clips.length === 0) return
    const next = addClips(doc, clips, shift)
    setDoc(next.doc, { step: true })
    setPicked(next.ids)
  }
  function duplicateParts(ids = picked) {
    const next = addClips(doc, blocks.filter((block) => ids.includes(block.id)).map((block) => clipOf(doc, block)), 3)
    setDoc(next.doc, { step: true })
    setPicked(next.ids)
  }
  const groupParts = (on: boolean, ids = picked) => editBlocks((current) => patchBlocks(current, ids, { group: on ? `g${Date.now().toString(36)}` : undefined }))
  const copyParts = (ids = picked) => setClips(blocks.filter((block) => ids.includes(block.id)).map((block) => clipOf(doc, block)))
  function removeParts(ids = picked) {
    const free = ids.filter((id) => !blocks.find((block) => block.id === id)?.locked)
    if (free.length < ids.length) say('Locked parts stay. Unlock them first.')
    editBlocks((current) => removeBlocks(current, free))
    setPicked([])
  }

  function startNote(x: number, y: number, about: string) {
    setNoteDraft({ x, y, about })
    setOpenNote('')
    setSide('notes')
    setSheet('inspector')
  }
  const showNote = (note: ReviewNote) => {
    const index = file.pages.findIndex((page) => page.pageId === note.pageId)
    if (index >= 0 && index !== file.activeIndex) goTo(index)
    setOpenNote(note.id)
    setSide('notes')
    setSheet('inspector')
  }

  function replacePhoto(index: number, at?: { x: number; y: number }) {
    const input = window.document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.onchange = async () => {
      const chosen = input.files?.[0]
      if (chosen) await dropPhoto(chosen, index, at)
    }
    input.click()
  }
  async function dropPhoto(chosen: File, index: number | null, at?: { x: number; y: number }) {
    const src = await readFile(chosen)
    setLibrary((current) => [{ id: `custom-${Date.now()}`, name: chosen.name, src, skyGardens: false, custom: true }, ...current])
    const photo: PhotoState = { src, name: chosen.name, focalX: 50, focalY: 50, zoom: 100, custom: true, skyGardens: false }
    if (index === null) addPart({ kind: 'photo' }, at, photo)
    else patchPhoto(index, photo)
  }

  const sectionList = (
    <SectionList doc={doc} template={template} blank={isBlank(template)} open={openSection} onOpen={setOpenSection} actions={{
      patch: (id, partial) => setDoc((d) => patchSection(template, d, id, partial, size)),
      place: placePart,
      move: (id, by) => setDoc((d) => moveSection(template, d, id, by, size), { step: true }),
      copy: (id) => setDoc((d) => copySection(template, d, id, size).doc, { step: true }),
      remove: (id) => { setPicked([]); setDoc((d) => removeSection(template, d, id, size), { step: true }) },
      fill: () => setDoc((d) => fillPage(template, d, size), { step: true }),
    }} />
  )

  /** What a right-click offers, by what is under the pointer. */
  function openMenu(event: React.MouseEvent) {
    const target = event.target as HTMLElement
    if ((document.activeElement as HTMLElement | null)?.isContentEditable && document.activeElement?.contains(target)) return
    const board = stageRef.current?.querySelector<HTMLElement>('.artboard')
    if (!board) return
    event.preventDefault()
    const frame = board.getBoundingClientRect()
    const at = { x: ((event.clientX - frame.left) / frame.width) * 100, y: ((event.clientY - frame.top) / frame.height) * 100 }
    const spot = { x: Math.min(100, Math.max(0, at.x)), y: Math.min(100, Math.max(0, at.y)) }
    const show = (title: string, items: QuickItem[]) => setMenu({ x: event.clientX, y: event.clientY, title, items })
    const note = (about: string): QuickItem => ({ label: 'Leave a note', run: () => startNote(spot.x, spot.y, about) })
    const add: QuickItem = { label: 'Add to this page', items: addItems((what) => addPart(what, spot)) }
    const zoomPhoto = (index: number): QuickItem[] => [
      { label: 'Replace from this computer', run: () => replacePhoto(index) },
      { label: 'Choose from the library', run: () => { setSlot(index); openTab('photo') } },
      { label: 'Zoom in', run: () => patchPhoto(index, { zoom: Math.min(200, doc.photos[index].zoom + 15) }) },
      { label: 'Zoom out', off: doc.photos[index]?.zoom <= 100, run: () => patchPhoto(index, { zoom: Math.max(100, doc.photos[index].zoom - 15) }) },
      { label: 'Reset the crop', run: () => patchPhoto(index, { zoom: 100, focalX: 50, focalY: 50 }) },
    ]

    /** What the row, column or figure under the pointer offers. */
    const around = (path?: string): QuickItem[] => {
      const list = path ? lists.find((item) => item.id === path) : undefined
      return list ? [{ label: `Add a ${list.one}`, off: list.names.length >= list.max, run: () => setDoc(list.add, { step: true }) }] : []
    }
    const lit = target.closest<HTMLElement>('[data-lead-item]')
    const litAt = Number(lit?.dataset.leadItem ?? -1)
    const block = blocks.find((item) => item.id === target.closest<HTMLElement>('.block-item')?.dataset.block)
    const section = doc.layout.sections.find((item) => block?.id.startsWith(`${item.id}.`))
    if (block) {
      const ids = picked.includes(block.id) ? picked : [block.id]
      if (ids !== picked) pickBlocks(ids)
      const set = (partial: Partial<Block>) => editBlocks((current) => patchBlocks(current, ids, partial))
      const own: QuickItem[] =
        block.kind === 'text' ? [
          { label: 'Edit the words', hint: 'Double-click', run: () => board.querySelector(`[data-block="${block.id}"]`)?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })) },
          { label: 'Approved size', items: sizeItems(size, block.style, (style) => set({ style })) },
          { label: 'Colour', items: colourItems(panelHex(block.fill, doc.surface) || block.on || ground(doc.surface), block.colour, (colour) => set({ colour })) },
          { label: 'Line up words', items: alignItems(block.align, (align) => set({ align })) },
          null,
        ] : block.kind === 'photo' ? [
          ...zoomPhoto(block.slot ?? 0),
          { label: 'Frame', items: frameItems(block.shape, (shape) => set({ shape })) },
          { label: 'Look', items: ([['original', 'Full colour'], ['duotone', 'Cobalt'], ['monochrome', 'Grey']] as const).map(([id, label]) => ({ label, on: (block.treatment ?? 'original') === id, run: () => set({ treatment: id }) })) },
          null,
        ] : block.kind === 'motif' ? [{ label: 'Turn it to face the other way', run: () => set({ mirror: !block.mirror }) }, null] : []
      const setEffect = (effect?: MotionEffect) => {
        const parts = { ...doc.motion!.parts }
        for (const id of ids) parts[id] = { ...parts[id], effect }
        patch({ motion: normaliseMotion({ ...doc.motion, parts }) })
        setFilm({ what: 'page', once: true, n: file.activeIndex })
      }
      const moves: QuickItem[] = doc.motion ? [{ label: 'How it comes in', items: [
        { label: 'Same as the page', on: !doc.motion.parts[block.id]?.effect, run: () => setEffect() },
        ...EFFECT_GROUPS.map((group) => ({ label: group, items: EFFECT_LIST.filter((item) => item.group === group && (item.for as string[]).includes(block.kind)).map((item) => ({ label: item.label, on: doc.motion!.parts[block.id]?.effect === item.id, run: () => setEffect(item.id) })) })).filter((group) => group.items.length > 0),
        { label: 'More settings', run: () => { setAimed(ids); openTab('motion') } },
      ] }, null] : []
      const inData = block.kind === 'data' && lit && !lit.dataset.block
      const leading: QuickItem[] = inData ? [{ label: 'Make this one the lead', on: lit.dataset.leadOn !== undefined, run: () => set({ lead: litAt + 1 }) }]
        : block.run && lit && lit.dataset.leadGroup === `run:${block.run.g}` && lit.dataset.leadOn === undefined ? [{ label: 'Make this one the lead', run: () => setDoc((d) => leadRun(d, blocks, block.run!.g, block.run!.i), { step: true }) }]
          : block.run && lit?.dataset.leadOn !== undefined ? [{ label: 'Take it out of the lead', run: () => setDoc((d) => leadRun(d, blocks, block.run!.g, -1), { step: true }) }] : []
      const rows = [...leading, ...(block.kind === 'data' && block.key ? around(`${block.key}-rows`) : around(block.run?.g))]
      const stacked: QuickItem[] = section ? [{ label: `Component: ${section.name}`, items: [
        { label: 'Move up', run: () => setDoc((d) => moveSection(template, d, section.id, -1, size), { step: true }) },
        { label: 'Put it', items: ([['top', 'At the top'], ['left', 'Down the left'], ['right', 'Down the right'], ['foot', 'At the foot']] as const).map(([side, label]) => ({ label, on: sideOf(template, doc.layout, section) === side, run: () => placePart(section.id, { side }) })) },
        { label: 'Move down', run: () => setDoc((d) => moveSection(template, d, section.id, 1, size), { step: true }) },
        { label: 'Duplicate', run: () => setDoc((d) => copySection(template, d, section.id, size).doc, { step: true }) },
        { label: 'Remove', danger: true, run: () => { setPicked([]); setDoc((d) => removeSection(template, d, section.id, size), { step: true }) } },
      ] }] : []
      show(ids.length > 1 ? `${ids.length} parts` : KIND_LABELS[block.kind], [
        ...own,
        ...rows,
        ...stacked,
        ...(rows.length + stacked.length > 0 ? [null] : []),
        ...moves,
        { label: 'Copy', hint: 'Ctrl C', run: () => copyParts(ids) },
        { label: 'Paste', hint: 'Ctrl V', off: clips.length === 0, run: () => paste() },
        { label: 'Duplicate', hint: 'Ctrl D', run: () => duplicateParts(ids) },
        ...(ids.length > 1 ? [{ label: 'Group', hint: 'Ctrl G', run: () => groupParts(true, ids) }] : []),
        ...(block.group ? [{ label: 'Ungroup', hint: 'Ctrl Shift G', run: () => groupParts(false, blocks.flatMap((item) => (item.group === block.group ? [item.id] : []))) }] : []),
        null,
        { label: 'Arrange', items: [
          { label: 'Bring to front', run: () => editBlocks((d) => orderBlocks(template, d, size, ids, 'front')) },
          { label: 'Bring forward', run: () => editBlocks((d) => orderBlocks(template, d, size, ids, 'forward')) },
          { label: 'Send backward', run: () => editBlocks((d) => orderBlocks(template, d, size, ids, 'backward')) },
          { label: 'Send to back', run: () => editBlocks((d) => orderBlocks(template, d, size, ids, 'back')) },
        ] },
        { label: block.locked ? 'Unlock' : 'Lock', run: () => set({ locked: !block.locked }) },
        { label: 'Hide', run: () => { set({ hidden: true }); say('Hidden. Undo brings it back, or right-click the page and choose Show hidden parts.') } },
        ...(block.added ? [] : [{ label: 'Reset to the layout', run: () => editBlocks((d) => resetBlocks(d, ids)) }]),
        note(KIND_LABELS[block.kind]),
        null,
        { label: 'Remove', hint: 'Delete', danger: true, off: block.locked, run: () => removeParts(ids) },
      ])
      return
    }

    const layerId = target.closest<HTMLElement>('.element-layer')?.dataset.elementId
    const layer = doc.layout.elements.find((item) => item.id === layerId)
    if (layer) {
      const layers = doc.layout.elements
      const setLayers = (elements: typeof layers) => patchLayout({ elements })
      patchLayout({ selectedElementId: layer.id })
      setSide(null)
      setTab('elements')
      show('Element', [
        { label: 'Duplicate', run: () => setLayers([...layers, { ...structuredClone(layer), id: `el-${Date.now()}`, x: layer.x + 4, y: layer.y + 4 }]) },
        { label: 'Bring to front', run: () => setLayers([...layers.filter((item) => item !== layer), layer]) },
        { label: 'Send to back', run: () => setLayers([layer, ...layers.filter((item) => item !== layer)]) },
        { label: 'Centre on the page', run: () => setLayers(layers.map((item) => (item === layer ? { ...item, x: 50, y: 50 } : item))) },
        { label: 'Straighten', off: layer.angle === 0, run: () => setLayers(layers.map((item) => (item === layer ? { ...item, angle: 0 } : item))) },
        { label: layer.locked ? 'Unlock' : 'Lock', run: () => setLayers(layers.map((item) => (item === layer ? { ...item, locked: !item.locked } : item))) },
        { label: 'Hide', run: () => setLayers(layers.map((item) => (item === layer ? { ...item, hidden: true } : item))) },
        note('Element'),
        null,
        { label: 'Remove', danger: true, run: () => removeElement(layer.id) },
      ])
      return
    }

    if (target.closest('.folio')) {
      setSide(null)
      setTab('layout')
      const look = doc.layout.folio ?? {}
      const inName = Boolean(target.closest('[data-copy-id="folio"]'))
      return show('Page number and company name', [
        { label: 'Place, colour and pages', run: () => { openTab('layout'); window.setTimeout(() => document.querySelector('.folio-panel')?.scrollIntoView({ block: 'start' }), 60) } },
        { label: inName ? 'Hide the company name' : 'Hide the page number', run: () => changeFolio({ folio: inName ? { ...look, name: false } : { ...look, number: false, section: false }, show: true }) },
        { label: 'Hide both on this page', run: () => patchLayout({ showFolio: false }) },
      ])
    }
    const main = lists.find((item) => item.lead !== undefined || template.recipe || !template.blocks)
    const leadHere: QuickItem[] = lit && main?.setLead ? [{ label: `Make this the lead ${main.one}`, on: lit.dataset.leadOn !== undefined, run: () => setDoc((d) => main.setLead!(d, litAt), { step: true }) }] : []
    const oneMore: QuickItem[] = lit && main ? [{ label: `Add a ${main.one}`, off: main.names.length >= main.max, run: () => setDoc(main.add, { step: true }) }, { label: `Remove this ${main.one}`, off: main.names.length <= main.min || litAt < 0, run: () => setDoc((d) => main.remove(d, litAt), { step: true }) }, null] : []

    const copyId = target.closest<HTMLElement>('[data-copy-id]')?.dataset.copyId
    if (copyId) {
      const ids = selectedCopy.includes(copyId) ? selectedCopy : [copyId]
      setSelectedCopy(ids)
      setPicked([])
      setSide(null)
      setTab('copy')
      const styles = doc.layout.copyStyles
      const style = styles[copyId]
      const set = (partial: Partial<CopyStyle>) => patchLayout({ copyStyles: normaliseCopyStyles({ ...styles, ...Object.fromEntries(ids.map((id) => [id, { ...(styles[id] ?? PLAIN_COPY), ...partial }])) }) })
      const label = slotsFor(template, doc.layout).find((item) => item.key === copyId.split('~')[0])?.label ?? 'Copy'
      show(ids.length > 1 ? `${ids.length} pieces of copy` : label, [
        ...leadHere,
        ...oneMore,
        { label: 'Edit the words', hint: 'Double-click', run: () => { const el = board.querySelector<HTMLElement>(`[data-copy-id="${CSS.escape(copyId)}"]`); if (el?.isContentEditable) el.focus(); else openTab('copy') } },
        { label: 'Approved size', items: sizeItems(size, style?.type, (type) => set({ type, size: 100 })) },
        { label: 'Colour', items: colourItems(ground(doc.surface), style?.colour, (colour) => set({ colour })) },
        { label: 'Line up words', items: alignItems(style?.align, (align) => set({ align })) },
        null,
        { label: 'Copy the look', run: () => setLook({ type: style?.type, colour: style?.colour, weight: style?.weight, align: style?.align, size: style?.size ?? 100 }) },
        { label: 'Paste the look', off: !look, run: () => set(look!) },
        { label: 'Reset to the layout', off: !ids.some((id) => styles[id]), run: () => patchLayout({ copyStyles: Object.fromEntries(Object.entries(styles).filter(([id]) => !ids.includes(id))) }) },
        note(label),
        null,
        { label: 'Clear the words', danger: true, off: !doc.copy[copyId.split('~')[0]], run: () => patchCopy({ [copyId.split('~')[0]]: '' }) },
      ])
      return
    }

    const photoSlot = target.closest<HTMLElement>('[data-photo-slot]')?.dataset.photoSlot
    const gone = Object.entries(doc.layout.blocks).filter(([, edit]) => edit.hidden || edit.gone).map(([id]) => id)
    show(photoSlot != null ? 'Photo' : 'Page', [
      ...(photoSlot != null ? [...zoomPhoto(Number(photoSlot)), { label: 'Remove the photo', danger: true, run: () => patchPhoto(Number(photoSlot), { src: '', name: 'No photo' }) }, note('Photo'), null] : []),
      ...leadHere,
      ...oneMore,
      add,
      { label: 'Paste', hint: 'Ctrl V', off: clips.length === 0, run: () => paste() },
      ...(photoSlot != null ? [] : [{ label: 'Page colour', items: template.surfaces.map((surface) => ({ label: SURFACE_LABELS[surface], swatch: ground(surface), on: doc.surface === surface, run: () => patch({ surface }) })) }]),
      ...(gone.length ? [{ label: 'Show hidden parts', hint: String(gone.length), run: () => editBlocks((d) => patchBlocks(d, gone, { hidden: false, gone: false } as Partial<Block>)) }] : []),
      null,
      ...pageItems(file.activeIndex),
      ...(photoSlot != null ? [] : [note('This page')]),
    ])
  }

  function pageItems(index: number): QuickItem[] {
    const only = file.pages.length === 1
    const on = (update: (d: StudioDocument) => StudioDocument) => change((d) => update({ ...d, activeIndex: index }), { step: true })
    return [
      { label: 'Save as my layout', run: () => { goTo(index); setDialog('template') } },
      { label: 'Duplicate page', run: () => on(duplicatePage) },
      { label: 'Add a page', run: () => newPage() },
      { label: 'Export this page as PNG', run: () => { goTo(index); window.setTimeout(() => latestActions.current.page('png'), 200) } },
      { label: 'Delete page', danger: true, off: only, run: () => on(deletePage) },
    ]
  }

  function selectPart(id: string, x: number, y: number) {
    const { layerId } = splitPartId(id)
    patchLayout({ selectedPart: id, selectedElementId: layerId || doc.layout.selectedElementId })
    setPart({ id, x, y })
    setSide(null)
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

  function replaceAll(find: string, replace: string, options: { capitals: boolean; page?: number }) {
    const result = replaceWords(file, find, replace, options)
    if (result.matches > 0) change((current) => replaceWords(current, find, replace, options).file, { step: true })
    say(result.matches > 0 ? `Replaced ${result.matches} ${result.matches === 1 ? 'match' : 'matches'} on ${result.pages} ${result.pages === 1 ? 'page' : 'pages'}. Undo puts it back.` : 'No matches found on these pages.')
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

  /** Reads the finished pages and works out how each one moves. A still page is held for a moment. */
  const shotsOf = async (what: 'page' | 'all') => {
    const nodes = boards()
    const chosen = what === 'all' ? file.pages.map((_, i) => i) : [file.activeIndex]
    return Promise.all(chosen.map(async (i) => makeShot(await readScene(nodes[i], displaySize(file.pages[i]).width < 1000 ? 2 : 1), file.pages[i].motion ?? { ...PLAIN_MOTION, look: 'drift', seconds: 3 })))
  }
  // Read from the page itself, so every kind of layout can have its parts animated.
  const [moving, setMoving] = useState<PartInfo[]>([])
  const [rolls, setRolls] = useState(false)
  useEffect(() => {
    if (tab !== 'motion') return
    const timer = window.setTimeout(() => {
      const board = stageRef.current?.querySelector<HTMLElement>('.artboard')
      if (!board) return
      setMoving(listParts(board))
      setRolls(Boolean(board.querySelector('[data-lead-item]')))
    }, 60)
    return () => window.clearTimeout(timer)
  }, [tab, doc, pageKey])
  function setMotion(on: boolean, motion?: Motion) {
    patch(on ? { motion: normaliseMotion(motion ?? motionFor(template)), still: undefined } : { motion: undefined, still: true })
    if (!on) setFilm(null)
  }
  function moveAll(what: 'same' | 'own' | 'still') {
    change((d) => ({ ...d, pages: d.pages.map((page) => (what === 'still' ? { ...page, motion: undefined, still: true } : { ...page, still: undefined, motion: what === 'own' ? motionFor(templateById(page.templateId)) : { ...doc.motion!, parts: page.pageId === pageId ? doc.motion!.parts : {} } })) }), { step: true })
    if (what === 'still') setFilm(null)
    say(what === 'still' ? 'Every page is still.' : what === 'own' ? 'Every page is animated, each in its own way.' : 'Every page moves like this one.')
  }
  const play = (what: 'page' | 'all') => { setSheet(null); setFilm({ what, once: false, n: Date.now() }) }
  const saveMoving = (kind: 'mp4' | 'gif' | 'web', what: 'page' | 'all') => {
    stopVideo.current = false
    setFilm(null)
    const name = what === 'all' ? fileName : pageName
    const progress = (label: string) => (share: number) => setStatus(`${label}, ${Math.round(share * 100)}%`)
    const stopped = () => stopVideo.current
    if (kind === 'web') {
      return void runExport('Making the web page…', 'Web page saved. Open it in any browser, or put it on a website.', async () => {
        const [{ makeWebPage }, nodes] = await Promise.all([import('./lib/webPage'), boards()])
        const chosen = what === 'all' ? file.pages.map((_, i) => i) : [file.activeIndex]
        downloadBlob(await makeWebPage(chosen.map((i) => ({ node: nodes[i], motion: file.pages[i].motion })), what === 'all' ? file.name : template.name, progress('Making the web page')), `${name}.html`)
      })
    }
    if (kind === 'gif') {
      return void runExport('Making the GIF…', 'GIF saved. Place it in an email like any picture.', async () => {
        const [{ makeGif }, shots] = await Promise.all([import('./lib/gif'), shotsOf(what)])
        downloadBlob(await makeGif(shots, progress('Making the GIF'), stopped), `${name}.gif`)
      })
    }
    void runExport('Making the video…', 'Video saved.', async () => {
      const [{ makeVideo }, shots] = await Promise.all([import('./lib/video'), shotsOf(what)])
      const video = await makeVideo(shots, progress('Making the video'), stopped)
      downloadBlob(video.blob, `${name}.${video.type}`)
    })
  }

  const actions: ExportActions = {
    moving: file.pages.some((page) => page.motion) ? saveMoving : undefined,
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
  const latestActions = useRef(actions)
  latestActions.current = actions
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
      if (dialog || menu) return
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
      if (command && name === 'v' && clips.length > 0) return run(() => paste())
      if (picked.length > 0) {
        if (command && name === 'c') return run(() => copyParts())
        if (command && name === 'x') return run(() => { copyParts(); removeParts() })
        if (command && name === 'g') return run(() => groupParts(!event.shiftKey))
        if (command && name === 'd') return run(() => duplicateParts())
        if (event.key === 'Escape') return run(() => setPicked([]))
        if (event.key === 'Delete' || event.key === 'Backspace') return run(() => removeParts())
        if (event.key === ']' || event.key === '[') return run(() => editBlocks((d) => orderBlocks(template, d, size, picked, event.key === ']' ? 'forward' : 'backward')))
        const far = event.shiftKey ? 10 : 1
        const nudge = { ArrowLeft: [-far, 0], ArrowRight: [far, 0], ArrowUp: [0, -far], ArrowDown: [0, far] }[event.key]
        if (nudge && !command) {
          const free = pickedBlocks.filter((block) => !block.locked)
          return run(() => editBlocks((d) => moveBlocks(d, Object.fromEntries(free.map((b) => [b.id, { x: b.x + (nudge[0] / size.width) * 100, y: b.y + (nudge[1] / size.height) * 100, w: b.w, h: b.h }]))), false))
        }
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
      { label: 'Play this page', hint: 'Motion', run: () => { if (!doc.motion) setMotion(true); play('page') } },
      { label: doc.motion ? 'Make this page still' : 'Animate this page', hint: 'Motion', run: () => setMotion(!doc.motion) },
      ...(doc.motion ? [{ label: 'Save this page as a video', hint: 'MP4', run: () => saveMoving('mp4', 'page') }, { label: 'Save this page for email', hint: 'GIF', run: () => saveMoving('gif', 'page') }, { label: 'Save as an animated web page', hint: 'HTML', run: () => saveMoving('web', 'all') }] : []),
      { label: 'Export Word', hint: 'Editable text', run: () => actions.word('editable') },
      { label: 'Save document', hint: 'Ctrl S', run: () => void save() },
      { label: 'New document', hint: 'Undo brings this one back', run: () => openDocument(emptyDocument(makeDoc('S01'))) },
      { label: 'Add page', run: () => newPage() },
      { label: 'Add a blank page', hint: 'Build your own', run: () => newPage(BLANKS[template.category]) },
      { label: 'Save this page as my layout', run: () => setDialog('template') },
      { label: 'Review notes', hint: openNotes ? `${openNotes} open` : '', run: () => { setSide('notes'); setSheet('inspector') } },
      { label: 'Add copy to this page', run: () => addPart({ kind: 'text' }) },
      { label: 'Add a photo to this page', run: () => addPart({ kind: 'photo' }) },
      { label: 'Reset this page', hint: 'Back to the approved copy and layout', run: () => setDoc(makeDoc(doc.templateId), { step: true }) },
      { label: guides ? 'Hide guides' : 'Show guides', hint: 'G', run: () => setGuides(!guides) },
      { label: 'Page checks', run: () => { setSide('checks'); setSheet('inspector') } },
      { label: theme === 'dark' ? 'Light interface' : 'Dark interface', run: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
      { label: 'Keyboard shortcuts', hint: '?', run: () => setDialog('shortcuts') },
      ...(file.pages.length > 1 ? file.pages.map((page, i) => ({ label: `Go to page ${i + 1}`, hint: templateById(page.templateId).name, run: () => goTo(i) })) : []),
      ...mine.map((item) => ({ label: item.name, hint: 'Mine', run: () => chooseMine(item) })),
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
    ...(doc.motion ? [{ label: 'Video', hint: 'MP4', run: () => saveMoving('mp4', 'page') }, { label: 'Animated picture for email', hint: 'GIF', run: () => saveMoving('gif', 'page') }] : []),
    { heading: 'Whole document' },
    ...(file.pages.some((page) => page.motion) ? [{ label: 'Animated web page', hint: 'HTML', run: () => saveMoving('web', 'all') }, ...(file.pages.length > 1 ? [{ label: 'Video of all pages', hint: 'MP4', run: () => saveMoving('mp4', 'all') }] : [])] : []),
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
          <svg key={studio.saved} className={`save-mark is-${studio.saved}`} viewBox="0 0 14 14" aria-hidden="true"><path d={studio.saved === 'failed' ? 'M3 3l8 8M11 3l-8 8' : 'M2.5 7.5l3 3 6-7'} /></svg>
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
        <Gallery activeId={doc.templateId} mineId={doc.mine} mine={mine} brand={brand} onChoose={chooseTemplate} onMine={chooseMine} onSave={() => setDialog('template')} onRemove={(item) => void removeTemplate(item)} onImported={() => void refreshMine()} onStatus={say} />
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
          {placesFor(size) ? <span className="place-note" title={`For ${placesFor(size)}`}>{shortPlace(size)}</span> : null}
          <Menu quiet label="Add" icon="plus" className="add-menu" items={[
            { label: 'Copy', run: () => addPart({ kind: 'text' }) },
            { label: 'Photo', run: () => addPart({ kind: 'photo' }) },
            { label: 'Shape, chart, icon or panel', run: () => { setPicked([]); openTab('elements') } },
            { heading: 'Pages' },
            { label: 'Page like this one', run: () => newPage() },
            { label: 'Blank page', hint: 'Build your own', run: () => newPage(BLANKS[template.category]) },
            { heading: 'Layouts' },
            { label: 'Save this page as my layout', run: () => setDialog('template') },
          ]} />
          <div className="segmented still-switch" role="group" aria-label="This page">
            <button type="button" className={doc.motion ? '' : 'is-on'} aria-pressed={!doc.motion} onClick={() => setMotion(false)}>Still</button>
            <button type="button" className={doc.motion ? 'is-on' : ''} aria-pressed={Boolean(doc.motion)} onClick={() => { if (!doc.motion) { setMotion(true); play('page') } }}>Animated</button>
          </div>
          {doc.motion ? (
            <button type="button" className={`ghost play-button${film ? ' is-on' : ''}`} onClick={() => (film ? setFilm(null) : play('page'))}>
              <Icon name={film ? 'pause' : 'play'} />
              <span>{film ? 'Stop' : 'Play'}</span>
            </button>
          ) : null}
          <div className="workspace-tools">
            <button type="button" className={`note-toggle icon-button${side === 'notes' ? ' is-on' : ''}`} aria-label={`Review notes, ${openNotes} open`} title="Review notes" aria-pressed={side === 'notes'} onClick={() => { setSide(side === 'notes' ? null : 'notes'); setSheet('inspector') }}>
              <Icon name="note" />
              {openNotes ? <span>{openNotes}</span> : null}
            </button>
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
        <div
          className={`stage${zoom === 'fit' ? '' : ' is-zoomed'}`}
          ref={stageRef}
          onContextMenu={openMenu}
          onPointerDown={(event) => { if (event.button === 0 && !(event.target as HTMLElement).closest('.block-item, .block-chrome')) setPicked([]) }}
          onDragOver={(event) => { if (event.dataTransfer.types.includes('Files')) event.preventDefault() }}
          onDrop={(event) => {
            const chosen = [...event.dataTransfer.files].find((item) => item.type.startsWith('image/'))
            const frame = stageRef.current?.querySelector('.artboard')?.getBoundingClientRect()
            if (!chosen || !frame) return
            event.preventDefault()
            const over = (event.target as HTMLElement).closest<HTMLElement>('[data-photo-slot]')?.dataset.photoSlot
            void dropPhoto(chosen, over == null ? null : Number(over), { x: ((event.clientX - frame.left) / frame.width) * 100, y: ((event.clientY - frame.top) / frame.height) * 100 })
          }}
        >
          <div className="artboard-scale" style={{ width: size.width * scale, height: size.height * scale, ['--zoom' as string]: scale }}>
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
                  setPicked([])
                  setSide(null)
                  if (tab === 'motion' && doc.motion) setAimed(ids.map((id) => `copy-${id}`))
                  else setTab('copy')
                }}
                onCopyStyles={(copyStyles) => patchLayout({ copyStyles })}
                onSelectPart={selectPart}
                onSelectElement={(selectedElementId) => {
                  patchLayout({ selectedElementId })
                  setSide(null)
                  if (tab === 'motion' && doc.motion) setAimed(selectedElementId ? [selectedElementId] : [])
                  else setTab('elements')
                }}
                onMoveElement={(id, x, y) => patchLayout({ selectedElementId: id, elements: doc.layout.elements.map((layer) => (layer.id === id ? { ...layer, x, y } : layer)) })}
                onSelectPhoto={(index) => {
                  setSlot(index)
                  setSide(null)
                  if (tab === 'motion' && doc.motion) setAimed([`photo-${index + 1}`])
                  else setTab('photo')
                }}
                blockHandlers={{
                  picked,
                  onPick: pickBlocks,
                  onMove: (boxes) => editBlocks((current) => moveBlocks(current, boxes)),
                  onCopy: (key, value) => patchCopy({ [key]: value }),
                  onPan: (i, x, y) => patchPhoto(i, { focalX: x, focalY: y }),
                }}
                brand={brand}
              />
            </div>
            {side === 'notes' || pageNotes.length > 0 ? (
              <NotePins notes={pageNotes} draft={side === 'notes' ? noteDraft : null} openId={side === 'notes' ? openNote : ''} onOpen={showNote} onMove={(note, x, y) => change((d) => ({ ...d, notes: (d.notes ?? []).map((item) => (item.id === note.id ? touch(item, { x, y }) : item)) }))} />
            ) : null}
            {(tab === 'layout' || doc.layout.sections.length > 0) && !film && !side && picked.length === 0 && selectedCopy.length === 0 ? (
              <RoomHandles template={template} doc={doc} edges={tab === 'layout'} chosen={tab === 'elements' || tab === 'layout' ? openSection : ''}
                onArea={(area) => patchLayout({ area: area.top + area.right + area.bottom + area.left > 0 ? area : undefined })}
                onSections={(sections) => setDoc((d) => setSections(template, d, sections, size))}
                onPlace={placePart}
                onChoose={(id) => { setOpenSection(id); if (tab !== 'layout') openTab('elements') }} />
            ) : null}
            {guides ? <Guides size={size} /> : null}
            {film && (doc.motion || film.what === 'all') ? (
              <MotionPlayer key={`${film.what}${film.n}`} load={() => shotsOf(film.what)} watch={settled} scale={scale} width={size.width} height={size.height} once={film.once} onClose={() => setFilm(null)} onError={say} />
            ) : null}
          </div>
        </div>
        {part ? <PartPopover part={part} doc={doc} onLayout={patchLayout} onColour={colourPart} onClose={() => setPart(null)} /> : null}
        <PageStrip document={settled} brand={brand} issues={new Set(toFix.map((issue) => issue.page))} onChange={(update) => change(update, { step: true })} onGo={goTo} onAdd={() => newPage()} onMenu={(index, x, y) => setMenu({ x, y, title: `Page ${index + 1}`, items: pageItems(index) })} />
        {status ? <p className={`workspace-status${busy ? ' is-busy' : ''}`} role="status">{busy ? <span className="lattice" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</span> : null}{status}</p> : null}
      </main>

      <aside className="rail rail-right" aria-label="Settings">
        <div className="tabs">
          {TABS.map((item) => (
            <button key={item.id} type="button" className={tab === item.id && !side ? 'is-on' : ''} aria-pressed={tab === item.id && !side} onClick={() => openTab(item.id)}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <div className="inspector">
          {pickedBlocks.length > 0 && !side && tab !== 'export' && tab !== 'motion' ? (
            <BlockInspector
                all={blocks}
              key={picked.join()}
              blocks={pickedBlocks}
              doc={doc}
              size={size}
              actions={{
                patch: (partial) => editBlocks((current) => patchBlocks(current, picked, partial), false),
                copy: (key, value) => patchCopy({ [key]: value }),
                duplicate: () => duplicateParts(),
                remove: () => removeParts(),
                reset: () => editBlocks((current) => resetBlocks(current, picked)),
                order: (order) => editBlocks((current) => orderBlocks(template, current, size, picked, order)),
                align: (at) => editBlocks((current) => alignBlocks(current, pickedBlocks, at, size)),
                note: () => startNote(pickedBlocks[0].x + pickedBlocks[0].w / 2, pickedBlocks[0].y + pickedBlocks[0].h / 2, KIND_LABELS[pickedBlocks[0].kind]),
              }}
            />
          ) : null}
          {side === 'checks' ? (
            <ChecksPanel
              issues={issues}
              notes={notes}
              pageCount={file.pages.length}
              onClose={() => setSide(null)}
              onOpen={(issue) => {
                goTo(issue.page)
                openTab(issue.tab)
                if (issue.copyKey) window.setTimeout(() => setSelectedCopy([issue.copyKey!]), 60)
              }}
            />
          ) : side === 'notes' ? (
            <NotesPanel
              document={file}
              draft={noteDraft}
              openId={openNote}
              onDraft={setNoteDraft}
              onAdd={(text, author) => {
                const note = newNote(pageId, noteDraft!.x, noteDraft!.y, noteDraft!.about, author, text)
                change((d) => ({ ...d, notes: [...(d.notes ?? []), note] }), { step: true })
                setNoteDraft(null)
                setOpenNote(note.id)
              }}
              onChange={(update) => change(update, { step: true })}
              onOpen={showNote}
              onClose={() => { setSide(null); setNoteDraft(null) }}
              onStatus={say}
            />
          ) : tab === 'photo' ? (
            <PhotoPanel spaces={photoSpaces(template, doc)} onAdd={() => addPart({ kind: 'photo' })} photo={doc.photos[slot] ?? doc.photos[0]} slot={slot} library={library} onSlot={setSlot} onLibrary={setLibrary} onPick={pickPhoto} onRemove={removePhoto} onPhoto={(partial) => patchPhoto(slot, partial)} />
          ) : tab === 'elements' ? (
            <>
              {pickedBlocks.length === 0 ? sectionList : null}
              {pickedBlocks.length === 0 ? <AddPanel onAdd={(what) => addPart(what)} components={<ComponentsPanel some={doc.layout.sections.length > 0} at={addAt} onAt={setAddAt} onAdd={addComponent} />} /> : null}
              <ElementsInspector doc={doc} template={template} library={library} onLayout={patchLayout} />
            </>
          ) : tab === 'layout' ? (
            <>
              <RowsPanel lists={lists} onDoc={(update) => setDoc(update, { step: true })} />
              {sectionList}
              {isBlank(template) ? null : <RoomPanel area={doc.layout.area} onArea={(area) => patchLayout({ area })} onPhoto={(box) => fillStrip('photo', box)} onPanel={(box) => fillStrip('panel', box)} />}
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
              <FolioPanel doc={doc} page={file.activeIndex + 1} pages={file.pages.length} shown={folioShown} scope={folioScope} onScope={setFolioScope} onChange={changeFolio} onMatch={() => {
                changeFolio({ folio: { ...doc.layout.folio }, show: folioShown, copy: { folio: doc.copy.folio ?? '', section: doc.copy.section ?? '' } })
                say('Those pages now match this one.')
              }} />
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
              file={file}
              onReplaceAll={replaceAll}
              onFillContents={fillContents}
              onStatus={say}
            />
          ) : tab === 'motion' ? (
            <MotionPanel motion={doc.motion} rolls={rolls} parts={moving} aimed={aimed} pageCount={file.pages.length} movingCount={file.pages.filter((page) => page.motion).length} busy={busy} onAim={(ids) => { setAimed(ids); setPicked(ids.filter((id) => blocks.some((block) => block.id === id))) }} onMotion={setMotion} onAll={moveAll} onPlay={play} onSave={saveMoving} onStop={() => { stopVideo.current = true }} />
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
              onChecks={() => setSide('checks')}
            />
          )}
        </div>
        {tab !== 'export' && !side && issues.length > 0 ? (
          <button type="button" className={`check-summary is-foot${toFix.length ? '' : ' is-clear'}`} onClick={() => setSide('checks')}>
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
      {dialog === 'template' ? (
        <Suspense fallback={null}>
          <SaveTemplateDialog doc={doc} template={template} own={mine.find((item) => item.id === doc.mine)} onSave={(item) => void keepTemplate(item)} onClose={() => setDialog(null)} />
        </Suspense>
      ) : null}
      {menu ? <ContextMenu key={`${menu.x}${menu.y}`} {...menu} onClose={() => setMenu(null)} /> : null}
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
