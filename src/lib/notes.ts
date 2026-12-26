import type { ReviewNote, StudioDocument } from '../types'

export type Person = { name: string; email: string }

const PEOPLE = 'dreamline-studio-people'
const ME = 'dreamline-studio-me'

export function loadPeople(): Person[] {
  try {
    const list = JSON.parse(localStorage.getItem(PEOPLE) ?? '[]') as Person[]
    return Array.isArray(list) ? list.filter((item) => typeof item?.name === 'string') : []
  } catch {
    return []
  }
}
export const savePeople = (people: Person[]) => localStorage.setItem(PEOPLE, JSON.stringify(people))
export const loadMe = () => localStorage.getItem(ME) ?? ''
export const saveMe = (name: string) => localStorage.setItem(ME, name)

const stamp = () => new Date().toISOString()
const id = () => `n-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

export function newNote(pageId: string, x: number, y: number, about: string, author: string, text: string): ReviewNote {
  const at = stamp()
  return { id: id(), pageId, x, y, about, author, text, at, changed: at, replies: [] }
}

export const newReply = (author: string, text: string) => ({ id: id(), author, text, at: stamp() })
export const touch = (note: ReviewNote, partial: Partial<ReviewNote>): ReviewNote => ({ ...note, ...partial, changed: stamp() })

/** Everyone tagged in a note or its replies. Longer names win, so "@Sam Lee" is not read as "@Sam". */
export function tagged(note: ReviewNote, people: Person[]): string[] {
  const text = [note.text, ...note.replies.map((reply) => reply.text)].join('\n').toLowerCase()
  const names = people.map((person) => person.name).sort((a, b) => b.length - a.length)
  let left = text
  return names.filter((name) => {
    const tag = `@${name.toLowerCase()}`
    if (!left.includes(tag)) return false
    left = left.split(tag).join(' ')
    return true
  })
}

/** Brings in notes from a colleague's copy. The newest version of each note wins, and every reply is kept. */
export function mergeNotes(doc: StudioDocument, other: StudioDocument): { doc: StudioDocument; added: number; changed: number } {
  const pages = new Set(doc.pages.map((page) => page.pageId))
  const mine = new Map((doc.notes ?? []).map((note) => [note.id, note]))
  let added = 0
  let changed = 0
  for (const note of other.notes ?? []) {
    if (!pages.has(note.pageId)) continue
    const have = mine.get(note.id)
    if (!have) {
      mine.set(note.id, note)
      added += 1
      continue
    }
    const replies = [...have.replies, ...note.replies.filter((reply) => !have.replies.some((item) => item.id === reply.id))].sort((a, b) => a.at.localeCompare(b.at))
    const newer = note.changed > have.changed ? note : have
    if (newer !== have || replies.length !== have.replies.length) changed += 1
    mine.set(note.id, { ...newer, replies })
  }
  return { doc: { ...doc, notes: [...mine.values()] }, added, changed }
}

/** An email draft with the open notes in it. It opens in the user's own mail app, and nothing is sent from here. */
export function reviewEmail(doc: StudioDocument, person: Person | undefined, people: Person[]): string {
  const open = (doc.notes ?? []).filter((note) => !note.done && (!person || tagged(note, people).includes(person.name)))
  const lines = open.map((note) => `Page ${doc.pages.findIndex((page) => page.pageId === note.pageId) + 1}, ${note.about}: ${note.text}`)
  const body = [
    person ? `Hi ${person.name.split(' ')[0]},` : 'Hi,',
    '',
    `${doc.name} is ready for you to look over. The review file is attached.`,
    '',
    ...lines,
    '',
    'To open it: go to Dreamline Studio, then Export, then Open backup. Add your notes, choose Download my notes, and send the file back.',
  ].join('\n')
  return `mailto:${encodeURIComponent(person?.email ?? '')}?subject=${encodeURIComponent(`For your review: ${doc.name}`)}&body=${encodeURIComponent(body)}`
}

export function readNotes(value: unknown): ReviewNote[] {
  if (!Array.isArray(value)) return []
  return (value as ReviewNote[])
    .filter((note) => note && typeof note.id === 'string' && typeof note.pageId === 'string' && typeof note.text === 'string')
    .map((note) => ({ ...note, x: Number(note.x) || 0, y: Number(note.y) || 0, about: String(note.about ?? 'Page'), author: String(note.author ?? ''), at: String(note.at ?? ''), changed: String(note.changed ?? note.at ?? ''), replies: Array.isArray(note.replies) ? note.replies : [] }))
}
