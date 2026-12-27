import { colourHex, contrast, READABLE } from '../data/brandKit'
import { sizeById, templateById } from '../data/templates'
import { blockInk, blocksOf, panelHex } from './blocks'
import { checkCopy, ground } from './brand'
import { overPhoto, qrColours, qrTrouble } from './qrLook'
import { slotsFor } from './copySlots'
import type { DocumentPage, TemplateDef, TextSlot } from '../types'

export type Issue = { page: number; level: 'fix' | 'look'; message: string; copyKey?: string; tab: 'copy' | 'photo' | 'layout' }

const quote = (text: string) => `“${text.replace(/\s+/g, ' ').trim().slice(0, 36)}”`

/** Brand reminders for this page. The approved copy a layout starts with needs none. Anything written since does. */
export function copyFlags(template: TemplateDef, copy: Record<string, string>, slots: TextSlot[]) {
  const titles = slots.filter((slot) => slot.kind === 'title').map((slot) => slot.key)
  const approved = new Set(slots.filter((slot) => copy[slot.key] === template.defaultCopy[slot.key]).length === slots.length ? checkCopy(template.defaultCopy, titles).map((flag) => flag.message) : [])
  return checkCopy(copy, titles).filter((flag) => !approved.has(flag.message))
}

/** Looks over every page as it will export. `boards` are the full-size artboards, in page order. */
export function checkPages(pages: DocumentPage[], boards: HTMLElement[]): Issue[] {
  return pages.flatMap((page, index) => {
    const template = templateById(page.templateId)
    const board = boards[index]
    const issues: Issue[] = []
    const add = (issue: Omit<Issue, 'page'>) => issues.push({ page: index, ...issue })
    const slots = slotsFor(template, page.layout)

    for (const flag of copyFlags(template, page.copy, slots)) {
      add({ level: flag.level === 'block' ? 'fix' : 'look', message: flag.message, tab: 'copy' })
    }
    if (!board) return issues

    const frame = board.getBoundingClientRect()
    const seen = new Set<string>()
    const print = board.offsetWidth < 1080 || template.sizes.some((size) => size.id === page.sizeId && size.medium === 'print')
    const smallest = print ? 9 : 18
    const items = [...board.querySelectorAll<HTMLElement>('[data-copy-item]')].filter((item) => item.textContent?.trim() && item.offsetParent)
    for (const item of items) {
      const key = item.dataset.copyItem || item.querySelector<HTMLElement>('[data-copy-id]')?.dataset.copyId || ''
      const text = item.textContent!.trim()
      const once = (kind: string, issue: Omit<Issue, 'page' | 'copyKey' | 'tab'>) => {
        if (seen.has(`${kind}${text}`)) return
        seen.add(`${kind}${text}`)
        add({ ...issue, copyKey: key.split('~')[0], tab: 'copy' })
      }
      if (/\[[^\]]+\]/.test(text)) once('holder', { level: 'fix', message: `${quote(text)} still holds a placeholder.` })
      const box = item.getBoundingClientRect()
      if (box.right > frame.right + 2 || box.bottom > frame.bottom + 2 || box.left < frame.left - 2 || box.top < frame.top - 2) {
        once('over', { level: 'fix', message: `${quote(text)} runs past the edge of the page.` })
      }
      if (Number.parseFloat(getComputedStyle(item).fontSize) < smallest) once('small', { level: 'look', message: `${quote(text)} is small to read ${print ? 'in print' : 'on a phone'}.` })
    }

    const photos = [...board.querySelectorAll<HTMLImageElement>('.photo-frame img')]
    const parts = blocksOf(template, page, sizeById(template, page.sizeId))
    for (const block of parts) {
      if (block.kind === 'qr' && !block.hidden) {
        const trouble = qrTrouble(qrColours(block, block.on || ground(page.surface)), overPhoto(block, parts))
        if (trouble) add({ ...trouble, copyKey: block.key, tab: 'copy' })
      }
      if (block.kind !== 'text' || block.hidden || !block.key || !page.copy[block.key]?.trim()) continue
      const behind = panelHex(block.fill, page.surface) || block.on || ground(page.surface)
      const ratio = contrast(blockInk(block, page.surface), behind)
      if (ratio < READABLE) add({ level: 'fix', message: `${quote(page.copy[block.key])} is hard to read on its ground. Contrast is ${ratio.toFixed(1)} to 1.`, copyKey: block.key, tab: 'copy' })
    }
    for (const [id, style] of Object.entries(page.layout.copyStyles)) {
      const hex = colourHex(style.colour)
      const text = page.copy[id.split('~')[0]]
      if (hex && text?.trim() && contrast(hex, ground(page.surface)) < READABLE) add({ level: 'look', message: `${quote(text)} may be hard to read on this page colour.`, copyKey: id, tab: 'copy' })
    }
    const own = template.blocks ? [] : page.photos.slice(0, template.photoSlots)
    const added = [...board.querySelectorAll<HTMLElement>('.block-item[data-kind=photo] .photo-frame')]
    if ((template.photoSlots > 0 && page.layout.photoOn !== false && own.some((photo) => !photo.src)) || added.some((frame) => !frame.querySelector('img'))) {
      add({ level: 'fix', message: 'A photo space is empty.', tab: 'photo' })
    }
    if (photos.some((photo) => photo.naturalWidth > 0 && photo.naturalWidth < photo.getBoundingClientRect().width * 0.9)) {
      add({ level: 'look', message: 'A photo is smaller than the space it fills, so it may look soft.', tab: 'photo' })
    }
    return issues
  })
}
