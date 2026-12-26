import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { CATEGORIES, FORMATS, sizeById, sizeFormat, STYLE_FILTERS, templateById, TEMPLATES, TOPICS } from '../data/templates'
import { downloadBlob } from '../lib/file'
import { hydrateDoc } from '../lib/layout'
import { displaySize, makeDoc } from '../lib/pages'
import { readTemplates, saveTemplate } from '../lib/store'
import { TemplateCanvas } from '../templates/TemplateCanvas'
import type { BrandProfile, Category, FormatId, MyTemplate, StyleTag, TemplateDef, Topic } from '../types'

const STARS = 'dreamline-studio-stars'

function loadStars(): string[] {
  try {
    const stars = JSON.parse(localStorage.getItem(STARS) ?? '[]') as unknown
    return Array.isArray(stars) ? stars.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function Gallery({ activeId, mineId, mine, brand, onChoose, onMine, onSave, onRemove, onImported, onStatus }: {
  activeId: string
  mineId?: string
  mine: MyTemplate[]
  brand: BrandProfile
  onChoose: (id: string) => void
  onMine: (item: MyTemplate) => void
  onSave: () => void
  onRemove: (item: MyTemplate) => void
  onImported: () => void
  onStatus: (message: string) => void
}) {
  const [cat, setCat] = useState<Category | 'all' | 'mine'>('all')
  const [topic, setTopic] = useState<Topic | 'all'>('all')
  const fileRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [format, setFormat] = useState<FormatId | 'all'>('all')
  const [style, setStyle] = useState<StyleTag | 'all'>('all')
  const [starred, setStarred] = useState(false)
  const [stars, setStars] = useState(loadStars)
  const [filters, setFilters] = useState(false)

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const visible = TEMPLATES.filter((t) => {
    if (cat !== 'all' && t.category !== cat) return false
    if (topic !== 'all' && t.topic !== topic) return false
    if (format !== 'all' && !t.sizes.some((size) => sizeFormat(size) === format)) return false
    if (style !== 'all' && !(t.tags ?? []).includes(style)) return false
    if (starred && !stars.includes(t.id)) return false
    const about = `${t.code} ${t.name} ${t.job} ${t.useFor ?? ''} ${t.category} ${t.topic ?? ''} ${(t.tags ?? []).join(' ')}`.toLowerCase()
    return words.every((word) => about.includes(word))
  })
  const narrowed = format !== 'all' || style !== 'all' || starred
  const star = (id: string) => {
    const next = stars.includes(id) ? stars.filter((item) => item !== id) : [id, ...stars]
    setStars(next)
    localStorage.setItem(STARS, JSON.stringify(next))
  }

  async function bringIn(file: File | undefined) {
    if (!file) return
    try {
      const items = readTemplates(JSON.parse(await file.text()))
      if (items.length === 0) throw new Error()
      for (const item of items) await saveTemplate(item)
      onImported()
      onStatus(`Added ${items.length} ${items.length === 1 ? 'layout' : 'layouts'} to Mine.`)
    } catch {
      onStatus('That file holds no Dreamline Studio layouts.')
    }
  }
  const share = () => downloadBlob(new Blob([JSON.stringify({ templates: mine })], { type: 'application/json' }), 'Dreamline layouts.json')

  return (
    <>
      <div className="gallery-tools">
        <div className="search-row">
          <Icon name="search" />
          <input id="template-search" type="search" value={query} aria-label="Search layouts" placeholder="Search layouts" onChange={(e) => setQuery(e.target.value)} />
          <button type="button" className={`icon-button${filters || narrowed ? ' is-on' : ''}`} aria-label="Filters" title="Filters" aria-expanded={filters} onClick={() => setFilters(!filters)}>
            <Icon name="filter" />
          </button>
        </div>
        <div className="cat-row">
          {[...CATEGORIES, { id: 'mine' as const, label: `Mine ${mine.length}` }].map((c) => (
            <button key={c.id} type="button" className={cat === c.id ? 'is-on' : ''} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
        {cat !== 'mine' ? (
          <select className="topic-select" aria-label="What the page is for" value={topic} onChange={(e) => setTopic(e.target.value as Topic | 'all')}>
            {TOPICS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        ) : null}
        {filters ? (
          <div className="filter-row">
            <select aria-label="Format" value={format} onChange={(e) => setFormat(e.target.value as FormatId | 'all')}>
              {FORMATS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            <select aria-label="Style" value={style} onChange={(e) => setStyle(e.target.value as StyleTag | 'all')}>
              {STYLE_FILTERS.map((item) => <option key={item.id} value={item.id}>{item.id === 'all' ? 'All styles' : item.label}</option>)}
            </select>
            <label className="check-row">
              <input type="checkbox" checked={starred} onChange={(e) => setStarred(e.target.checked)} /> Starred only
            </label>
            {narrowed ? (
              <button type="button" className="text-button" onClick={() => { setFormat('all'); setStyle('all'); setStarred(false) }}>
                Clear filters
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="gallery">
        {cat === 'mine' ? (
          <div className="mine-tools">
            <button type="button" className="solid" onClick={onSave}>Save this page as a layout</button>
            <div className="reset-group">
              <button type="button" disabled={mine.length === 0} onClick={share}>Share mine</button>
              <button type="button" onClick={() => fileRef.current?.click()}>Bring in layouts</button>
            </div>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => { void bringIn(e.target.files?.[0]); e.target.value = '' }} />
            {mine.length === 0 ? <p className="hint">Change any page, or start from a blank one, then save it here to use again. Share sends your layouts to a colleague as one file.</p> : null}
          </div>
        ) : null}
        {cat === 'mine' ? mine.filter((item) => words.every((word) => item.name.toLowerCase().includes(word))).map((item) => (
          <GalleryThumb key={item.id} template={templateById(item.doc.templateId)} own={item} mineList active={item.id === mineId} starred={false} brand={brand} onChoose={() => onMine(item)} onStar={() => onRemove(item)} />
        )) : null}
        {cat === 'mine' && mine.length > 0 && !mine.some((item) => words.every((word) => item.name.toLowerCase().includes(word))) ? <p className="hint gallery-empty">None of your layouts match that search.</p> : null}
        {cat !== 'mine' && visible.length === 0 ? <p className="hint gallery-empty">No layouts match. Clear the search or the filters.</p> : null}
        {cat === 'mine' ? null : visible.map((t) => (
          <GalleryThumb key={t.id} template={t} own={mine.find((item) => item.replaces === t.id)} active={t.id === activeId && !(mineId && !mine.some((item) => item.id === mineId && item.replaces === t.id))} starred={stars.includes(t.id)} brand={brand} onChoose={() => onChoose(t.id)} onStar={() => star(t.id)} />
        ))}
      </div>
    </>
  )
}

const THUMB = { w: 118, h: 118 }

const GalleryThumb = memo(
  function GalleryThumb({ template, own, mineList, active, starred, brand, onChoose, onStar }: { template: TemplateDef; own?: MyTemplate; mineList?: boolean; active: boolean; starred: boolean; brand: BrandProfile; onChoose: () => void; onStar: () => void }) {
    const ref = useRef<HTMLDivElement>(null)
    const [show, setShow] = useState(false)
    // Built only once the thumbnail comes into view, so a long list opens quickly.
    const doc = useMemo(() => (show ? own ? hydrateDoc(own.doc) : makeDoc(template.id) : null), [show, template.id, own, brand])
    const size = doc ? displaySize(doc) : sizeById(template, own?.doc.sizeId ?? template.defaultSize)
    const scale = Math.min(THUMB.w / size.width, THUMB.h / size.height)

    useEffect(() => {
      const el = ref.current
      if (!el) return
      const io = new IntersectionObserver(([entry]) => setShow(entry.isIntersecting), { root: el.closest('.gallery'), rootMargin: '240px' })
      io.observe(el)
      return () => io.disconnect()
    }, [])
    useEffect(() => {
      if (active) ref.current?.scrollIntoView({ block: 'nearest' })
    }, [active])

    return (
      <div className="thumb-cell" ref={ref}>
        <button type="button" className={`thumb${active ? ' is-on' : ''}`} title={template.useFor ?? template.job} onClick={onChoose}>
          <span className="thumb-preview">
            <span style={{ width: size.width * scale, height: size.height * scale }}>
              {doc ? (
                <span className="thumb-scale" style={{ transform: `scale(${scale})`, width: size.width, height: size.height }}>
                  <TemplateCanvas template={template} size={size} doc={doc} brand={brand} />
                </span>
              ) : null}
            </span>
          </span>
          <strong>
            {own ? !mineList ? <><small>{template.code}</small> {template.name}, yours</> : own.name : <><small>{template.code}</small> {template.name}</>}
          </strong>
        </button>
        <button type="button" className={`thumb-star${starred ? ' is-on' : ''}`} aria-label={mineList && own ? `Delete ${own.name}` : `Star ${template.name}`} aria-pressed={mineList ? undefined : starred} onClick={onStar}>
          <Icon name={mineList ? 'trash' : 'star'} size={14} />
        </button>
      </div>
    )
  },
  (a, b) => a.template === b.template && a.own === b.own && a.active === b.active && a.starred === b.starred && a.brand === b.brand,
)
