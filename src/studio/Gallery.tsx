import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { CATEGORIES, FORMATS, sizeFormat, STYLE_FILTERS, TEMPLATES } from '../data/templates'
import { displaySize, makeDoc } from '../lib/pages'
import { TemplateCanvas } from '../templates/TemplateCanvas'
import type { BrandProfile, Category, FormatId, StyleTag, TemplateDef } from '../types'

const STARS = 'dreamline-studio-stars'

function loadStars(): string[] {
  try {
    const stars = JSON.parse(localStorage.getItem(STARS) ?? '[]') as unknown
    return Array.isArray(stars) ? stars.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function Gallery({ activeId, brand, onChoose }: { activeId: string; brand: BrandProfile; onChoose: (id: string) => void }) {
  const [cat, setCat] = useState<Category | 'all'>('all')
  const [query, setQuery] = useState('')
  const [format, setFormat] = useState<FormatId | 'all'>('all')
  const [style, setStyle] = useState<StyleTag | 'all'>('all')
  const [starred, setStarred] = useState(false)
  const [stars, setStars] = useState(loadStars)
  const [filters, setFilters] = useState(false)

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const visible = TEMPLATES.filter((t) => {
    if (cat !== 'all' && t.category !== cat) return false
    if (format !== 'all' && !t.sizes.some((size) => sizeFormat(size) === format)) return false
    if (style !== 'all' && !(t.tags ?? []).includes(style)) return false
    if (starred && !stars.includes(t.id)) return false
    const about = `${t.code} ${t.name} ${t.job} ${t.useFor ?? ''} ${t.category} ${(t.tags ?? []).join(' ')}`.toLowerCase()
    return words.every((word) => about.includes(word))
  })
  const narrowed = format !== 'all' || style !== 'all' || starred
  const star = (id: string) => {
    const next = stars.includes(id) ? stars.filter((item) => item !== id) : [id, ...stars]
    setStars(next)
    localStorage.setItem(STARS, JSON.stringify(next))
  }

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
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" className={cat === c.id ? 'is-on' : ''} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
              {c.label}
            </button>
          ))}
        </div>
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
        {visible.length === 0 ? <p className="hint gallery-empty">No layouts match. Clear the search or the filters.</p> : null}
        {visible.map((t) => (
          <GalleryThumb key={t.id} template={t} active={t.id === activeId} starred={stars.includes(t.id)} brand={brand} onChoose={() => onChoose(t.id)} onStar={() => star(t.id)} />
        ))}
      </div>
    </>
  )
}

const THUMB = { w: 118, h: 118 }

const GalleryThumb = memo(
  function GalleryThumb({ template, active, starred, brand, onChoose, onStar }: { template: TemplateDef; active: boolean; starred: boolean; brand: BrandProfile; onChoose: () => void; onStar: () => void }) {
    const ref = useRef<HTMLDivElement>(null)
    const [show, setShow] = useState(false)
    const doc = useMemo(() => makeDoc(template.id), [template.id, brand])
    const size = displaySize(doc)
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
              {show ? (
                <span className="thumb-scale" style={{ transform: `scale(${scale})`, width: size.width, height: size.height }}>
                  <TemplateCanvas template={template} size={size} doc={doc} brand={brand} />
                </span>
              ) : null}
            </span>
          </span>
          <strong>
            <small>{template.code}</small> {template.name}
          </strong>
        </button>
        <button type="button" className={`thumb-star${starred ? ' is-on' : ''}`} aria-label={`Star ${template.name}`} aria-pressed={starred} onClick={onStar}>
          <Icon name="star" size={14} />
        </button>
      </div>
    )
  },
  (a, b) => a.template === b.template && a.active === b.active && a.starred === b.starred && a.brand === b.brand,
)
