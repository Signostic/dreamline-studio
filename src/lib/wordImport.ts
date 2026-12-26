import type { ComposePage } from './compose'
import { composeCover, composeClose } from './compose'
import type { PhotoState } from '../types'

type Section = { heading: string; paragraphs: string[]; images: string[] }
export type WordReport = { title: string; pages: ComposePage[]; sections: number }

/** Lines that fit each layout at its standard type size, leaving room at the foot of the page. */
const COLUMN = { template: 'R10', perLine: 50, lines: 32 }
const WITH_PHOTO = { template: 'R03', perLine: 26, lines: 26 }

const clean = (text: string) => text.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').trim()

function blockText(el: Element): string[] {
  if (el.tagName === 'UL' || el.tagName === 'OL') {
    const items = [...el.children].map((item, i) => {
      const own = [...item.childNodes].filter((node) => !/^(UL|OL)$/.test(node.nodeName)).map((node) => node.textContent ?? '')
      const nested = [...item.children].filter((child) => /^(UL|OL)$/.test(child.tagName)).flatMap(blockText)
      return [`${el.tagName === 'OL' ? `${i + 1}.` : '•'} ${clean(own.join(''))}`, ...nested].join('\n')
    })
    return [items.join('\n')]
  }
  if (el.tagName === 'TABLE') {
    const rows = [...el.querySelectorAll('tr')].map((row) => [...row.children].map((cell) => clean(cell.textContent ?? '')).filter(Boolean).join(' · '))
    return [rows.filter(Boolean).join('\n')]
  }
  const copy = el.cloneNode(true) as Element
  copy.querySelectorAll('br').forEach((br) => br.replaceWith('\n'))
  const text = (copy.textContent ?? '').split('\n').map(clean).join('\n').trim()
  return text ? [text] : []
}

/** Documents without Word heading styles often use a short bold line instead. */
function looksLikeHeading(el: Element): boolean {
  const text = clean(el.textContent ?? '')
  const strong = [...el.children].filter((child) => child.tagName === 'STRONG').map((child) => child.textContent ?? '').join('')
  return el.tagName === 'P' && text.length > 0 && text.length <= 80 && clean(strong) === text && !/[.:;,]$/.test(text)
}

function readSections(html: string): { title: string; subtitle: string; sections: Section[] } {
  const body = new DOMParser().parseFromString(html, 'text/html').body
  const blocks = [...body.children]
  const styled = blocks.some((el) => /^H[1-6]$/.test(el.tagName))
  const isHeading = (el: Element) => (styled ? /^H[1-6]$/.test(el.tagName) : looksLikeHeading(el))
  let title = ''
  let subtitle = ''
  const sections: Section[] = []

  blocks.forEach((el, i) => {
    const images = [...el.querySelectorAll('img')].map((img) => img.src).filter((src) => src.startsWith('data:image/'))
    if (isHeading(el)) {
      const heading = clean(el.textContent ?? '')
      if (!heading) return
      const opening = sections.length === 0 && !title
      const nextIsHeading = blocks[i + 1] ? isHeading(blocks[i + 1]) || blocks[i + 1].classList.contains('subtitle') : false
      if (opening && (el.classList.contains('title') || i === 0 || nextIsHeading)) title = heading
      else sections.push({ heading, paragraphs: [], images: [] })
      return
    }
    if (el.classList.contains('subtitle') && !subtitle) {
      subtitle = clean(el.textContent ?? '')
      return
    }
    const text = blockText(el)
    if (text.length === 0 && images.length === 0) return
    if (sections.length === 0) sections.push({ heading: '', paragraphs: [], images: [] })
    const current = sections[sections.length - 1]
    current.paragraphs.push(...text)
    current.images.push(...images)
  })
  return { title, subtitle, sections }
}

function lineCount(text: string, perLine: number): number {
  return text.split('\n').reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / perLine)), 0) + 1
}

/** Breaks a paragraph that is taller than a page, at line or sentence ends where it can. */
function splitLong(text: string, perLine: number, lines: number): string[] {
  if (lineCount(text, perLine) <= lines) return [text]
  const out: string[] = []
  let current = ''
  for (const piece of text.match(/[^\n.!?]+[.!?]*\s*|\n|[.!?]+\s*/g) ?? [text]) {
    if (current && lineCount(current + piece, perLine) > lines) {
      out.push(current.trim())
      current = ''
    }
    current += piece
    while (lineCount(current, perLine) > lines) {
      const at = current.lastIndexOf(' ', perLine * (lines - 2))
      const cutAt = at > 0 ? at : perLine * (lines - 2)
      out.push(current.slice(0, cutAt).trim())
      current = current.slice(cutAt)
    }
  }
  if (current.trim()) out.push(current.trim())
  return out
}

function photoOf(src: string): PhotoState {
  return { src, name: 'From the Word document', focalX: 50, focalY: 50, zoom: 100, custom: true, skyGardens: false }
}

function sectionPages(section: Section): ComposePage[] {
  const pages: ComposePage[] = []
  const queue = [...section.paragraphs]
  const images = [...section.images]
  const headingLines = Math.max(0, Math.ceil(section.heading.length / 24) - 1) * 2
  do {
    const image = images.shift()
    const layout = image ? WITH_PHOTO : COLUMN
    const room = layout.lines - headingLines
    const taken: string[] = []
    let used = 0
    while (queue.length > 0) {
      const pieces = splitLong(queue[0], layout.perLine, room)
      if (pieces.length > 1) queue.splice(0, 1, ...pieces)
      const need = lineCount(queue[0], layout.perLine)
      if (taken.length > 0 && used + need > room) break
      taken.push(queue.shift()!)
      used += need
    }
    const heading = section.heading && pages.length > 0 ? `${section.heading}, continued` : section.heading
    const body = taken.join('\n\n')
    const figure = !image && pages.length === 0 && queue.length === 0 && body.split(/\s+/).length <= 45
      ? body.match(/(?<![\d,.])(\d[\d,]*(?:\.\d+)?)\s*(apartments|sqm|m²|lots|homes|townhouses|%)(?![a-z])/i)
      : null
    const copy: Record<string, string> = { heading, body, section: 'Report' }
    if (figure) Object.assign(copy, { figure: figure[1], figureUnit: figure[2], finding: heading })
    pages.push({
      templateId: figure ? 'R02' : layout.template,
      surface: 'paper',
      copy,
      clean: true,
      layout: figure ? { showGiantNumber: true } : image ? { maskWidth: 40 } : undefined,
      photos: image ? [photoOf(image)] : undefined,
      reason: figure
        ? 'A short section with one clear number gets a figure page. The full text sits under it.'
        : image
          ? 'This section has a picture, so the text sits beside it.'
          : 'Section text set in the reading column.',
      title: heading || 'Opening text',
    })
  } while (queue.length > 0 || images.length > 0)
  return pages
}

export async function importWord(file: File): Promise<WordReport> {
  if (!/\.docx$/i.test(file.name)) {
    throw new Error('Choose a .docx file. Open an older .doc file in Word and save it as .docx first.')
  }
  const { default: mammoth } = await import('mammoth')
  let html = ''
  try {
    const result = await mammoth.convertToHtml(
      { arrayBuffer: await file.arrayBuffer() },
      { styleMap: ["p[style-name='Title'] => h1.title:fresh", "p[style-name='Subtitle'] => p.subtitle:fresh"] },
    )
    html = result.value
  } catch {
    throw new Error('That Word file could not be read. Open it in Word, save a fresh .docx copy and try again.')
  }
  const { title, subtitle, sections } = readSections(html)
  if (sections.length === 0 && !title) throw new Error('That Word file has no text to import.')
  const name = title || file.name.replace(/\.docx$/i, '').replace(/[-_]+/g, ' ')
  const pages = [
    composeCover(name, subtitle),
    ...sections.filter((s) => s.heading || s.paragraphs.length > 0 || s.images.length > 0).flatMap(sectionPages),
    composeClose(),
  ]
  return { title: name, pages, sections: sections.length }
}
