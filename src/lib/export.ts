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

function pageMm(size: SizeSpec): { w: number; h: number } {
  if (size.widthMm && size.heightMm) return { w: size.widthMm, h: size.heightMm }
  return { w: (size.width / 96) * 25.4, h: (size.height / 96) * 25.4 }
}

export async function exportPdf(
  node: HTMLElement,
  size: SizeSpec,
  filename: string,
): Promise<void> {
  const dataUrl = await capturePng(node, 2)
  const { w, h } = pageMm(size)
  const pdf = new jsPDF({
    orientation: w >= h ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [w, h],
    compress: true,
  })
  pdf.addImage(dataUrl, 'PNG', 0, 0, w, h, undefined, 'FAST')
  pdf.save(filename)
}

export async function exportPdfPages(
  nodes: HTMLElement[],
  size: SizeSpec,
  filename: string,
): Promise<void> {
  const { w, h } = pageMm(size)
  const pdf = new jsPDF({
    orientation: w >= h ? 'landscape' : 'portrait',
    unit: 'mm',
    format: [w, h],
    compress: true,
  })
  for (let i = 0; i < nodes.length; i += 1) {
    const dataUrl = await capturePng(nodes[i], 2)
    if (i > 0) pdf.addPage([w, h], w >= h ? 'landscape' : 'portrait')
    pdf.addImage(dataUrl, 'PNG', 0, 0, w, h, undefined, 'FAST')
  }
  pdf.save(filename)
}
