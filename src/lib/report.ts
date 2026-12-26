import { templateById } from '../data/templates'
import { pageFromDoc } from './document'
import { makeDoc } from './pages'
import type { StudioDocument } from '../types'

export const CLOSING = 'R25'

/** Two or more report pages that make up most of the document. */
export function isReport(doc: StudioDocument): boolean {
  const pages = doc.pages.filter((page) => page.templateId !== CLOSING)
  const report = pages.filter((page) => templateById(page.templateId).category === 'report').length
  return report >= 2 && report > pages.length / 2
}

/** An annual report always ends on the closing lockup. New, moved and deleted pages all come back to this. */
export function settlePages(doc: StudioDocument): StudioDocument {
  const last = doc.pages.at(-1)
  const closers = doc.pages.filter((page) => page.templateId === CLOSING)
  if (closers.length === 0 && !isReport(doc)) return doc
  if (closers.length === 1 && last?.templateId === CLOSING) return doc
  const active = doc.pages[doc.activeIndex]?.pageId
  const rest = doc.pages.filter((page) => page.templateId !== CLOSING)
  const ends = closers.length > 0 ? closers : [pageFromDoc(makeDoc(CLOSING), `closing-${Date.now()}`)]
  const pages = [...rest, ...ends]
  if (pages.length === doc.pages.length && pages.every((page, i) => page === doc.pages[i])) return doc
  return { ...doc, pages, activeIndex: Math.max(0, pages.findIndex((page) => page.pageId === active)) }
}

/** The layout a new page starts from: the one in view, or the page before it on the closing page. */
export function nextTemplate(doc: StudioDocument): string {
  const at = doc.pages[doc.activeIndex]
  if (at.templateId !== CLOSING) return at.templateId
  return doc.pages.filter((page) => page.templateId !== CLOSING).at(-1)?.templateId ?? 'R00'
}
