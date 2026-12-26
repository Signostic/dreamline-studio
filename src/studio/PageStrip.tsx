import { memo, useState } from 'react'
import { IconButton } from '../components/ui'
import { templateById } from '../data/templates'
import { deletePage, duplicatePage, movePageTo } from '../lib/document'
import { displaySize } from '../lib/pages'
import { TemplateCanvas } from '../templates/TemplateCanvas'
import type { BrandProfile, DocumentPage, StudioDocument } from '../types'

const Thumb = memo(function Thumb({ page, index, count, brand }: { page: DocumentPage; index: number; count: number; brand: BrandProfile }) {
  const size = displaySize(page)
  const scale = Math.min(84 / size.width, 60 / size.height)
  return (
    <span className="page-thumb" style={{ width: size.width * scale, height: size.height * scale }}>
      <span style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: size.width, height: size.height, display: 'block' }}>
        <TemplateCanvas template={templateById(page.templateId)} size={size} doc={page} pageNumber={index + 1} pageCount={count} brand={brand} />
      </span>
    </span>
  )
})

export function PageStrip({ document, brand, issues, onChange, onGo, onAdd, onMenu }: {
  onAdd: () => void
  onMenu: (index: number, x: number, y: number) => void
  document: StudioDocument
  brand: BrandProfile
  issues: Set<number>
  onChange: (update: (current: StudioDocument) => StudioDocument) => void
  onGo: (index: number) => void
}) {
  const [dragged, setDragged] = useState<number | null>(null)
  const [target, setTarget] = useState<number | null>(null)
  const { pages, activeIndex } = document
  return (
    <div className="pages-strip">
      <div className="pages-actions">
        <IconButton icon="plus" label="Add page" onClick={onAdd} />
        <IconButton icon="duplicate" label="Duplicate page" onClick={() => onChange(duplicatePage)} />
        <IconButton icon="left" label="Move page left" disabled={activeIndex === 0} onClick={() => onChange((d) => movePageTo(d, d.activeIndex, d.activeIndex - 1))} />
        <IconButton icon="right" label="Move page right" disabled={activeIndex === pages.length - 1} onClick={() => onChange((d) => movePageTo(d, d.activeIndex, d.activeIndex + 1))} />
        <IconButton icon="trash" label="Delete page" disabled={pages.length === 1} onClick={() => onChange(deletePage)} />
      </div>
      <div className="pages-thumbs">
        {pages.map((page, i) => (
          <button
            key={page.pageId}
            type="button"
            draggable
            className={`${i === activeIndex ? 'is-on' : ''}${target === i && dragged !== i ? ' is-target' : ''}`}
            aria-label={`Page ${i + 1}, ${templateById(page.templateId).name}${issues.has(i) ? ', needs a fix' : ''}`}
            aria-current={i === activeIndex}
            onClick={() => onGo(i)}
            onContextMenu={(event) => {
              event.preventDefault()
              onMenu(i, event.clientX, event.clientY)
            }}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = 'move'
              event.dataTransfer.setData('text/plain', String(i))
              setDragged(i)
            }}
            onDragOver={(event) => {
              if (dragged === null) return
              event.preventDefault()
              setTarget(i)
            }}
            onDrop={(event) => {
              event.preventDefault()
              if (dragged !== null) onChange((d) => movePageTo(d, dragged, i))
            }}
            onDragEnd={() => {
              setDragged(null)
              setTarget(null)
            }}
          >
            <Thumb page={page} index={i} count={pages.length} brand={brand} />
            <span className="page-number">
              {i + 1}
              {issues.has(i) ? <i className="dot" /> : null}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
