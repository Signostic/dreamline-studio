import { hydrateDoc } from './layout'
import type { DocumentPage, StudioDoc, StudioDocument } from '../types'

export function pageFromDoc(doc: StudioDoc, pageId?: string): DocumentPage {
  return {
    ...hydrateDoc(doc),
    pageId: pageId ?? `page-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  }
}

export function emptyDocument(doc: StudioDoc): StudioDocument {
  return {
    id: `doc-${Date.now()}`,
    name: 'Dreamline document',
    pages: [pageFromDoc(doc)],
    activeIndex: 0,
  }
}

export function activePage(doc: StudioDocument): DocumentPage {
  return doc.pages[doc.activeIndex] ?? doc.pages[0]
}

export function replaceActive(doc: StudioDocument, page: StudioDoc): StudioDocument {
  const pages = doc.pages.map((item, i) =>
    i === doc.activeIndex ? { ...hydrateDoc(page), pageId: item.pageId } : item,
  )
  return { ...doc, pages }
}

export function addPage(doc: StudioDocument, page: StudioDoc): StudioDocument {
  const pages = [...doc.pages, pageFromDoc(page)]
  return { ...doc, pages, activeIndex: pages.length - 1 }
}

export function duplicatePage(doc: StudioDocument): StudioDocument {
  const current = activePage(doc)
  const copy = pageFromDoc(structuredClone(current))
  const pages = [...doc.pages]
  pages.splice(doc.activeIndex + 1, 0, copy)
  return { ...doc, pages, activeIndex: doc.activeIndex + 1 }
}

export function deletePage(doc: StudioDocument): StudioDocument {
  if (doc.pages.length <= 1) return doc
  const pages = doc.pages.filter((_, i) => i !== doc.activeIndex)
  return { ...doc, pages, activeIndex: Math.max(0, doc.activeIndex - 1) }
}

/** Moves a page to a new place and keeps it open. */
export function movePageTo(doc: StudioDocument, from: number, to: number): StudioDocument {
  if (from === to || to < 0 || to >= doc.pages.length) return doc
  const pages = [...doc.pages]
  const [item] = pages.splice(from, 1)
  pages.splice(to, 0, item)
  return { ...doc, pages, activeIndex: to }
}

export function brandNotes(doc: StudioDocument): string[] {
  const notes: string[] = []
  const first = doc.pages[0]
  const last = doc.pages[doc.pages.length - 1]
  if (first && first.layout.showLogo && doc.pages.length > 1) {
    notes.push('Cover pages keep the company name in plain type. The logo belongs on the final page.')
  }
  if (last && doc.pages.length > 1 && !last.layout.showLogo && last.templateId !== 'R25' && last.templateId !== 'B06') {
    notes.push('Place the logo once, on the final page, beside the contact details.')
  }
  for (let i = 1; i < doc.pages.length; i += 1) {
    if (doc.pages[i].templateId === doc.pages[i - 1].templateId) {
      notes.push(`Pages ${i} and ${i + 1} use the same layout. Alternate templates so the reader stays with the document.`)
    }
  }
  return notes
}

export function applyDocumentBrand(pages: DocumentPage[]): DocumentPage[] {
  if (pages.length <= 1) return pages
  return pages.map((page, i) => {
    const layout = { ...page.layout }
    if (i === 0) layout.showLogo = false
    if (i === pages.length - 1) layout.showLogo = true
    if (i > 0 && i < pages.length - 1) layout.showLogo = false
    return { ...page, layout }
  })
}
