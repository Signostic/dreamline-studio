import { BorderStyle, Document, HeadingLevel, HorizontalPositionRelativeFrom, ImageRun, Packer, PageOrientation, Paragraph, Table, TableCell, TableRow, TextRun, type ISectionOptions, VerticalPositionRelativeFrom, WidthType } from 'docx'
import { capturePng, captureSheets, cropImage, downloadDataUrl, loadImage, pageMm, type ExportPage, type SpreadMode } from './export'

export type WordMode = 'editable' | 'exact'

const TWIPS = 1440 / 25.4
const PX = 96 / 25.4
const MARGIN_MM = 20

function bytes(dataUrl: string): Uint8Array {
  return Uint8Array.from(atob(dataUrl.split(',')[1]), (char) => char.charCodeAt(0))
}

function sheetPage(w: number, h: number, marginMm: number): ISectionOptions['properties'] {
  const landscape = w > h
  const margin = Math.round(marginMm * TWIPS)
  return {
    page: {
      // docx swaps the sides itself when the page is landscape.
      size: {
        width: Math.round((landscape ? h : w) * TWIPS),
        height: Math.round((landscape ? w : h) * TWIPS),
        orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
      },
      margin: { top: margin, right: margin, bottom: margin, left: margin, header: 0, footer: 0 },
    },
  }
}

/** Word pages are white, so light type from a dark page is set in Basalt. */
function wordColour(css: string): string {
  const [r, g, b] = (css.match(/[\d.]+/g) ?? ['20', '23', '28']).map(Number)
  if (0.299 * r + 0.587 * g + 0.114 * b > 150) return '14171C'
  return [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')
}

function picture(dataUrl: string, width: number, height: number, name: string): Paragraph {
  return new Paragraph({
    spacing: { before: 120, after: 160 },
    children: [
      new ImageRun({
        type: 'png',
        data: bytes(dataUrl),
        transformation: { width: Math.round(width), height: Math.round(height) },
        altText: { name, title: name, description: name },
      }),
    ],
  })
}

/** Tables and lists stay as real rows, so they can be edited in Word. */
function rowsTable(text: string): Table {
  const grid = text.split('\n').filter((row) => row.trim()).map((row) => {
    if (row.includes('|')) return row.split('|').map((cell) => cell.trim())
    const at = row.indexOf(': ')
    return at < 0 ? [row.trim()] : [row.slice(0, at).trim(), row.slice(at + 2).trim()]
  })
  const columns = Math.max(...grid.map((row) => row.length))
  const none = { style: BorderStyle.NONE, size: 0, color: 'auto' }
  const rule = { style: BorderStyle.SINGLE, size: 4, color: 'C3C8D0' }
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: none, left: none, right: none, bottom: rule, insideVertical: none, insideHorizontal: rule },
    rows: grid.map((row, r) => new TableRow({
      cantSplit: true,
      children: Array.from({ length: columns }, (_, c) => new TableCell({
        margins: { top: 80, bottom: 80, right: 120 },
        children: [new Paragraph({ children: [new TextRun({ text: row[c] ?? '', bold: c === 0 || (r === 0 && text.includes('|')), size: 20, font: 'Hanken Grotesk' })] })],
      })),
    })),
  })
}

async function editableSection({ node, size }: ExportPage): Promise<ISectionOptions> {
  const { w, h } = pageMm(size)
  const board = node.getBoundingClientRect()
  const maxW = (w - MARGIN_MM * 2) * PX
  const maxH = (h - MARGIN_MM * 2) * PX * 0.5
  const shot = await loadImage(await capturePng(node, 2))
  const children: (Paragraph | Table)[] = []
  const pictured: DOMRect[] = []
  let titled = false

  for (const el of node.querySelectorAll<HTMLElement>('[data-copy-item], .photo-frame, svg.lot-grid, svg.window-building, .element-layer, .block-item:is([data-kind=motif], [data-kind=data], [data-kind=qr])')) {
    const rect = el.getBoundingClientRect()
    const words = el.matches('[data-copy-item]')
    if (!rect.width || !rect.height || el.closest('.folio')) continue
    if (el.parentElement?.closest('.element-layer, .photo-frame')) continue

    if (words) {
      const text = el.innerText.trim()
      if (!text || el.querySelector('[data-copy-item]')) continue
      const style = getComputedStyle(el)
      const points = Math.min(60, Math.max(9, (parseFloat(style.fontSize) * w * 72) / (size.width * 25.4)))
      const title = Boolean(el.closest('.t-title'))
      const heading = title && points >= 15 && /[a-z]/i.test(text)
      const lines = text.split(/\n{2,}/)
      for (const block of lines) {
        children.push(
          new Paragraph({
            heading: heading ? (titled ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_1) : undefined,
            spacing: { after: title ? 160 : 140 },
            children: block.split('\n').map(
              (line, i) =>
                new TextRun({
                  text: line,
                  break: i > 0 ? 1 : undefined,
                  bold: Number(style.fontWeight) >= 600,
                  size: Math.round(points * 2),
                  color: wordColour(style.color),
                  font: title ? 'Red Hat Display' : 'Hanken Grotesk',
                }),
            ),
          }),
        )
      }
      if (heading) titled = true
      continue
    }

    if (el.dataset.rows?.trim()) {
      children.push(rowsTable(el.dataset.rows), new Paragraph(''))
      continue
    }

    // Pictures are taken from the finished page, so crops, treatments and colours match it.
    const left = Math.max(rect.left, board.left)
    const top = Math.max(rect.top, board.top)
    const width = Math.min(rect.right, board.right) - left
    const height = Math.min(rect.bottom, board.bottom) - top
    if (width < 8 || height < 8) continue
    // A picture already taken from the page includes anything drawn inside it.
    const inside = pictured.some((p) => left >= p.left - 1 && top >= p.top - 1 && left + width <= p.right + 1 && top + height <= p.bottom + 1)
    if (inside) continue
    pictured.push(new DOMRect(left, top, width, height))
    const ratio = shot.naturalWidth / board.width
    const crop = cropImage(shot, (left - board.left) * ratio, (top - board.top) * ratio, width * ratio, height * ratio)
    const fit = Math.min(1, maxW / width, maxH / height)
    children.push(picture(crop, width * fit, height * fit, el.matches('.photo-frame') ? 'Photograph' : 'Drawing'))
  }
  return { properties: sheetPage(w, h, MARGIN_MM), children: children.length > 0 ? children : [new Paragraph('')] }
}

type FontFile = NonNullable<ConstructorParameters<typeof Document>[0]['fonts']>[number]

async function fontData(file: string): Promise<FontFile['data']> {
  const response = await fetch(`${import.meta.env.BASE_URL}system/fonts/word/${file}.ttf`)
  if (!response.ok) throw new Error('The brand fonts could not be loaded for the Word file.')
  return new Uint8Array(await response.arrayBuffer()) as unknown as FontFile['data']
}

/**
 * Both typefaces are open licensed, so they travel inside the file and look right on any computer.
 * Word ignores embedded variable fonts, so it gets fixed regular and bold weights.
 */
async function brandFonts(): Promise<FontFile[]> {
  return Promise.all(
    [
      ['Hanken Grotesk', 'HankenGrotesk'],
      ['Red Hat Display', 'RedHatDisplay'],
    ].map(async ([name, file]) => ({
      name,
      data: await fontData(`${file}-Regular`),
      bold: await fontData(`${file}-Bold`),
    })),
  )
}

export async function exportWord(pages: ExportPage[], filename: string, mode: WordMode, spreads: SpreadMode): Promise<Blob> {
  const sections: ISectionOptions[] = []
  if (mode === 'exact') {
    for (const sheet of await captureSheets(pages, spreads)) {
      sections.push({
        properties: sheetPage(sheet.w, sheet.h, 0),
        children: [
          new Paragraph({
            children: [
              new ImageRun({
                type: 'png',
                data: bytes(sheet.dataUrl),
                transformation: { width: Math.round(sheet.w * PX), height: Math.round(sheet.h * PX) },
                floating: {
                  horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 },
                  verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 },
                },
                altText: { name: 'Page', title: 'Page', description: `Page ${sections.length + 1}` },
              }),
            ],
          }),
        ],
      })
    }
  } else {
    for (const page of pages) sections.push(await editableSection(page))
  }
  const blob = await Packer.toBlob(
    new Document({
      creator: 'Dreamline Developments',
      fonts: mode === 'editable' ? await brandFonts() : undefined,
      styles: { default: { document: { run: { font: 'Hanken Grotesk', size: 24, color: '14171C' } } } },
      sections,
    }),
  )
  const url = URL.createObjectURL(blob)
  downloadDataUrl(url, filename)
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  return blob
}
