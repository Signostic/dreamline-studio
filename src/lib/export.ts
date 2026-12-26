import { zip, downloadBlob } from './file'
import type { SizeSpec } from '../types'

async function waitForFonts(): Promise<void> {
  if (document.fonts?.ready) await document.fonts.ready
}

export async function capturePng(node: HTMLElement, pixelRatio = 2): Promise<string> {
  await waitForFonts()
  const { toPng } = await import('html-to-image')
  return toPng(node, {
    pixelRatio,
    cacheBust: false,
    backgroundColor: undefined,
    style: {
      transform: 'none',
    },
  })
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  a.click()
}

export async function exportPng(node: HTMLElement, filename: string): Promise<void> {
  const dataUrl = await capturePng(node, 2)
  downloadDataUrl(dataUrl, filename)
}

export async function captureWebp(node: HTMLElement, pixelRatio = 2, quality = 0.92): Promise<Blob> {
  const dataUrl = await capturePng(node, pixelRatio)
  const image = new Image()
  image.src = dataUrl
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not prepare the WebP canvas.')
  ctx.drawImage(image, 0, 0)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality))
  if (!blob) throw new Error('This browser could not write a WebP file.')
  return blob
}

export async function exportWebp(node: HTMLElement, filename: string): Promise<Blob> {
  const blob = await captureWebp(node, 2, 0.92)
  downloadBlob(blob, filename)
  return blob
}

export type SpreadMode = 'double' | 'single'
export type ExportPage = { node: HTMLElement; size: SizeSpec }
export type Sheet = { dataUrl: string; w: number; h: number }

export function pageMm(size: SizeSpec): { w: number; h: number } {
  if (size.widthMm && size.heightMm) return { w: size.widthMm, h: size.heightMm }
  return { w: (size.width / 96) * 25.4, h: (size.height / 96) * 25.4 }
}

export function isSpread(size: SizeSpec): boolean {
  return size.id === 'a4-spread'
}

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

export function cropImage(image: HTMLImageElement, x: number, y: number, w: number, h: number): string {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w))
  canvas.height = Math.max(1, Math.round(h))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not prepare the page image.')
  ctx.drawImage(image, x, y, w, h, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/png')
}

/** Captures each page at its own size. A double page stays whole, or becomes its left and right pages. */
export async function captureSheets(pages: ExportPage[], spreads: SpreadMode, pixelRatio = 2): Promise<Sheet[]> {
  const sheets: Sheet[] = []
  for (const page of pages) {
    const dataUrl = await capturePng(page.node, pixelRatio)
    const { w, h } = pageMm(page.size)
    if (spreads === 'single' && isSpread(page.size)) {
      const image = await loadImage(dataUrl)
      const half = image.naturalWidth / 2
      sheets.push({ dataUrl: cropImage(image, 0, 0, half, image.naturalHeight), w: w / 2, h })
      sheets.push({ dataUrl: cropImage(image, half, 0, half, image.naturalHeight), w: w / 2, h })
    } else {
      sheets.push({ dataUrl, w, h })
    }
  }
  return sheets
}

/** 300 dots an inch, from pages drawn at 96. */
const PRINT_RATIO = 300 / 96
const BLEED = 3
const MARGIN = 10

export type PdfOptions = {
  /** Adds 3 mm of bleed and crop marks, at 300 dpi, for a printer. */
  press?: boolean
}

export async function exportPdfPages(pages: ExportPage[], filename: string, spreads: SpreadMode = 'double', options: PdfOptions = {}): Promise<void> {
  const [{ jsPDF }, sheets] = await Promise.all([import('jspdf'), captureSheets(pages, spreads, options.press ? PRINT_RATIO : 2)])
  if (sheets.length === 0) return
  const edge = options.press ? MARGIN : 0
  const format = (sheet: Sheet): [number, number] => [sheet.w + edge * 2, sheet.h + edge * 2]
  const turn = (sheet: Sheet) => (sheet.w >= sheet.h ? 'landscape' : 'portrait')
  const pdf = new jsPDF({ orientation: turn(sheets[0]), unit: 'mm', format: format(sheets[0]), compress: true })
  for (const [i, sheet] of sheets.entries()) {
    if (i > 0) pdf.addPage(format(sheet), turn(sheet))
    if (!options.press) {
      pdf.addImage(sheet.dataUrl, 'PNG', 0, 0, sheet.w, sheet.h, undefined, 'FAST')
      continue
    }
    pdf.addImage(await withBleed(sheet), 'PNG', MARGIN - BLEED, MARGIN - BLEED, sheet.w + BLEED * 2, sheet.h + BLEED * 2, undefined, 'FAST')
    pdf.setLineWidth(0.1)
    for (const x of [MARGIN, MARGIN + sheet.w]) {
      pdf.line(x, 0, x, MARGIN - BLEED - 1)
      pdf.line(x, sheet.h + MARGIN + BLEED + 1, x, sheet.h + MARGIN * 2)
    }
    for (const y of [MARGIN, MARGIN + sheet.h]) {
      pdf.line(0, y, MARGIN - BLEED - 1, y)
      pdf.line(sheet.w + MARGIN + BLEED + 1, y, sheet.w + MARGIN * 2, y)
    }
  }
  pdf.save(filename)
}

/** Mirrors the outer 3 mm of the page outwards, so a slightly loose cut never shows white. */
async function withBleed(sheet: Sheet): Promise<string> {
  const image = await loadImage(sheet.dataUrl)
  const { naturalWidth: w, naturalHeight: h } = image
  const b = Math.round((BLEED / sheet.w) * w)
  const canvas = document.createElement('canvas')
  canvas.width = w + b * 2
  canvas.height = h + b * 2
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not prepare the print page.')
  for (const flipX of [-1, 1, 3]) {
    for (const flipY of [-1, 1, 3]) {
      ctx.save()
      ctx.translate(flipX === 1 ? b : flipX === -1 ? b : b + w * 2, flipY === 1 ? b : flipY === -1 ? b : b + h * 2)
      ctx.scale(flipX === 1 ? 1 : -1, flipY === 1 ? 1 : -1)
      ctx.drawImage(image, 0, 0)
      ctx.restore()
    }
  }
  return canvas.toDataURL('image/png')
}

/** Saves every page as a PNG inside one ZIP. */
export async function exportPngZip(pages: { node: HTMLElement; name: string }[], filename: string): Promise<void> {
  const files = []
  for (const page of pages) {
    const data = await (await fetch(await capturePng(page.node, 2))).arrayBuffer()
    files.push({ name: `${page.name}.png`, data: new Uint8Array(data) })
  }
  downloadBlob(zip(files), filename)
}
