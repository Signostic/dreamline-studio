import { hydrateDoc } from './layout'
import type { Draft, StudioDoc } from '../types'

const KEY = 'dreamline-studio-drafts'

export function loadDrafts(): Draft[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    // Drafts from before the photos were made smaller still name the old files.
    const parsed = JSON.parse(raw.replace(/(photos\/evening\/[\w-]+)\.jpg/g, '$1.webp')) as Draft[]
    return Array.isArray(parsed)
      ? parsed.map((draft) => ({ ...draft, doc: hydrateDoc(draft.doc) }))
      : []
  } catch {
    return []
  }
}

export function saveDrafts(drafts: Draft[]): void {
  localStorage.setItem(KEY, JSON.stringify(drafts))
}

export function upsertDraft(name: string, doc: StudioDoc, existingId?: string): Draft[] {
  const drafts = loadDrafts()
  const draft: Draft = {
    id: existingId ?? `draft-${Date.now()}`,
    name,
    savedAt: new Date().toISOString(),
    doc,
  }
  const next = existingId
    ? drafts.map((d) => (d.id === existingId ? draft : d))
    : [draft, ...drafts]
  saveDrafts(next)
  return next
}

export function duplicateDraft(id: string): Draft[] {
  const drafts = loadDrafts()
  const source = drafts.find((d) => d.id === id)
  if (!source) return drafts
  const copy: Draft = {
    ...source,
    id: `draft-${Date.now()}`,
    name: `${source.name} copy`,
    savedAt: new Date().toISOString(),
    doc: structuredClone(source.doc),
  }
  const next = [copy, ...drafts]
  saveDrafts(next)
  return next
}

export function deleteDraft(id: string): Draft[] {
  const next = loadDrafts().filter((d) => d.id !== id)
  saveDrafts(next)
  return next
}
