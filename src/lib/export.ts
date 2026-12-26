import { toPng } from 'html-to-image'
import { jsPDF } from 'jspdf'
import type { SizeSpec } from '../types'

async function waitForFonts(): Promise<void> {
  if (document.fonts?.ready) await document.fonts.ready
}

export async function capturePng(node: HTMLElement, pixelRatio = 2): Promise<string> {
  await waitForFonts()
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
  const url = URL.createObjectURL(blob)
  downloadDataUrl(url, filename)
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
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
export async function captureSheets(pages: ExportPage[], spreads: SpreadMode): Promise<Sheet[]> {
  const sheets: Sheet[] = []
  for (const page of pages) {
    const dataUrl = await capturePng(page.node, 2)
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

export async function exportPdfPages(pages: ExportPage[], filename: string, spreads: SpreadMode = 'double'): Promise<void> {
  const sheets = await captureSheets(pages, spreads)
  if (sheets.length === 0) return
  const turn = (sheet: Sheet) => (sheet.w >= sheet.h ? 'landscape' : 'portrait')
  const pdf = new jsPDF({ orientation: turn(sheets[0]), unit: 'mm', format: [sheets[0].w, sheets[0].h], compress: true })
  sheets.forEach((sheet, i) => {
    if (i > 0) pdf.addPage([sheet.w, sheet.h], turn(sheet))
    pdf.addImage(sheet.dataUrl, 'PNG', 0, 0, sheet.w, sheet.h, undefined, 'FAST')
  })
  pdf.save(filename)
}
