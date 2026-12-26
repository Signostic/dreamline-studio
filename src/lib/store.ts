import { pageFromDoc } from './document'
import { hydrateDoc } from './layout'
import { readNotes } from './notes'
import type { MyTemplate, StudioDocument } from '../types'

/** Whole documents hold photos, which outgrow localStorage, so they live in IndexedDB. */
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('dreamline-studio', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('documents')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction('documents', mode)
      const request = action(transaction.objectStore('documents'))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
      transaction.onerror = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

export type SavedDocument = { savedAt: string; document: StudioDocument }

const OPEN = 'open'

export const saveOpen = (document: StudioDocument) => run('readwrite', (store) => store.put({ savedAt: new Date().toISOString(), document }, OPEN))
export const saveDocument = (document: StudioDocument) =>
  run('readwrite', (store) => store.put({ savedAt: new Date().toISOString(), document }, `doc:${document.id}`))
export const deleteDocument = (id: string) => run('readwrite', (store) => store.delete(`doc:${id}`))

export async function loadOpen(): Promise<StudioDocument | null> {
  return readDocument((await run<SavedDocument | undefined>('readonly', (store) => store.get(OPEN)))?.document)
}

export async function listDocuments(): Promise<SavedDocument[]> {
  const all = await run<SavedDocument[]>('readonly', (store) => store.getAll(IDBKeyRange.bound('doc:', 'doc:\uffff')))
  return all.sort((a, b) => b.savedAt.localeCompare(a.savedAt))
}

/** Checks a stored or imported document and fills in anything an older version left out. */
export function readDocument(value: unknown): StudioDocument | null {
  const source = value as StudioDocument | undefined
  if (!source || !Array.isArray(source.pages) || source.pages.length === 0) return null
  if (source.pages.some((page) => typeof page?.templateId !== 'string' || typeof page.copy !== 'object')) return null
  return {
    id: String(source.id || `doc-${Date.now()}`),
    name: String(source.name || 'Dreamline document'),
    pages: source.pages.map((page) => pageFromDoc(page, page.pageId)),
    activeIndex: Math.min(Math.max(0, Number(source.activeIndex) || 0), source.pages.length - 1),
    notes: readNotes(source.notes),
  }
}

export const saveTemplate = (template: MyTemplate) => run('readwrite', (store) => store.put(template, `tpl:${template.id}`))
export const deleteTemplate = (id: string) => run('readwrite', (store) => store.delete(`tpl:${id}`))

export async function listTemplates(): Promise<MyTemplate[]> {
  const all = await run<MyTemplate[]>('readonly', (store) => store.getAll(IDBKeyRange.bound('tpl:', 'tpl:\uffff')))
  return all.sort((a, b) => b.savedAt.localeCompare(a.savedAt))
}

/** Reads layouts from a shared file, giving each a new id so none replaces one already here. */
export function readTemplates(value: unknown): MyTemplate[] {
  const list = (value as { templates?: MyTemplate[] })?.templates
  if (!Array.isArray(list)) return []
  return list
    .filter((item) => item && typeof item.name === 'string' && typeof item.doc?.templateId === 'string' && typeof item.doc.copy === 'object')
    .map((item, i) => {
      const id = `my-${Date.now()}-${i}`
      return { id, name: item.name, category: item.category, savedAt: new Date().toISOString(), doc: { ...hydrateDoc(item.doc), mine: id } }
    })
}
