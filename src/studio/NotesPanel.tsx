import { useEffect, useMemo, useRef, useState } from 'react'
import { downloadBlob } from '../lib/file'
import { loadMe, loadPeople, mergeNotes, newReply, reviewEmail, saveMe, savePeople, tagged, touch, type Person } from '../lib/notes'
import { readDocument } from '../lib/store'
import type { ReviewNote, StudioDocument } from '../types'

export type NoteDraft = { x: number; y: number; about: string }
const when = (iso: string) => (iso ? new Date(iso).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : '')

/** A text box that offers names after an @. */
function TagBox({ id, label, value, people, onChange, onSend, focus }: { id: string; label: string; value: string; people: Person[]; onChange: (text: string) => void; onSend: () => void; focus?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [at, setAt] = useState<number | null>(null)
  const typed = at === null ? null : value.slice(0, at).match(/@([^@\n]{0,30})$/)?.[1]
  const offers = typed == null ? [] : people.filter((person) => person.name.toLowerCase().startsWith(typed.toLowerCase()) && person.name.toLowerCase() !== typed.toLowerCase().trim()).slice(0, 5)
  useEffect(() => {
    if (focus) ref.current?.focus()
  }, [focus])
  const pick = (name: string) => {
    const start = value.slice(0, at ?? 0).lastIndexOf('@')
    const next = `${value.slice(0, start)}@${name} ${value.slice(at ?? 0)}`
    onChange(next)
    setAt(null)
    requestAnimationFrame(() => {
      ref.current?.focus()
      ref.current?.setSelectionRange(start + name.length + 2, start + name.length + 2)
    })
  }
  return (
    <div className="tag-box">
      <textarea
        ref={ref}
        id={id}
        aria-label={label}
        placeholder={people.length ? 'Type @ to tag someone' : label}
        rows={3}
        value={value}
        onChange={(e) => {
          onChange(e.target.value)
          setAt(e.target.selectionStart)
        }}
        onClick={(e) => setAt(e.currentTarget.selectionStart)}
        onKeyDown={(e) => {
          if (offers.length && (e.key === 'Tab' || e.key === 'Enter')) {
            e.preventDefault()
            pick(offers[0].name)
          } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) onSend()
          else if (e.key === 'Escape') setAt(null)
        }}
      />
      {offers.length ? (
        <div className="tag-offers">
          {offers.map((person) => <button key={person.name} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(person.name)}>{person.name}</button>)}
        </div>
      ) : null}
    </div>
  )
}

export function NotesPanel({ document, draft, openId, onDraft, onAdd, onChange, onOpen, onClose, onStatus }: {
  document: StudioDocument
  draft: NoteDraft | null
  openId: string
  onDraft: (draft: NoteDraft | null) => void
  onAdd: (text: string, author: string) => void
  onChange: (update: (doc: StudioDocument) => StudioDocument) => void
  onOpen: (note: ReviewNote) => void
  onClose: () => void
  onStatus: (message: string) => void
}) {
  const [people, setPeople] = useState(loadPeople)
  const [me, setMe] = useState(loadMe)
  const [text, setText] = useState('')
  const [reply, setReply] = useState('')
  const [show, setShow] = useState<'open' | 'me' | 'done'>('open')
  const [person, setPerson] = useState<Person>({ name: '', email: '' })
  const [managing, setManaging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const notes = useMemo(() => document.notes ?? [], [document.notes])
  const pageOf = (note: ReviewNote) => document.pages.findIndex((page) => page.pageId === note.pageId)
  const list = notes
    .filter((note) => pageOf(note) >= 0 && (show === 'done' ? note.done : !note.done && (show === 'open' || (me && tagged(note, [...people, { name: me, email: '' }]).some((name) => name.toLowerCase() === me.toLowerCase())))))
    .sort((a, b) => pageOf(a) - pageOf(b) || a.y - b.y)
  const count = notes.filter((note) => !note.done && pageOf(note) >= 0).length

  useEffect(() => {
    if (openId) window.document.getElementById(`note-${openId}`)?.scrollIntoView({ block: 'nearest' })
    setReply('')
  }, [openId])

  const keepPeople = (next: Person[]) => {
    setPeople(next)
    savePeople(next)
  }
  const update = (note: ReviewNote) => onChange((doc) => ({ ...doc, notes: (doc.notes ?? []).map((item) => (item.id === note.id ? note : item)) }))
  const send = () => {
    if (!text.trim()) return
    onAdd(text.trim(), me.trim() || 'Me')
    setText('')
  }
  const answer = (note: ReviewNote) => {
    if (!reply.trim()) return
    update(touch(note, { replies: [...note.replies, newReply(me.trim() || 'Me', reply.trim())] }))
    setReply('')
  }
  const download = (tag: string) => downloadBlob(new Blob([JSON.stringify(document)], { type: 'application/json' }), `${document.name.replace(/[^\w -]+/g, '') || 'document'} ${tag}.dreamline.json`)
  async function merge(file: File | undefined) {
    if (!file) return
    try {
      const other = readDocument(JSON.parse(await file.text()))
      if (!other) throw new Error()
      const result = mergeNotes(document, other)
      onChange((doc) => mergeNotes(doc, other).doc)
      onStatus(result.added + result.changed ? `${result.added} new ${result.added === 1 ? 'note' : 'notes'}, ${result.changed} updated.` : 'No new notes in that file for these pages.')
    } catch {
      onStatus('That file is not a Dreamline Studio review file.')
    }
  }
  const words = (value: string) => {
    const names = people.map((item) => item.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length)
    if (!names.length) return value
    return value.split(new RegExp(`(@(?:${names.join('|')}))`, 'gi')).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))
  }

  return (
    <div className="panel-block notes-panel">
      <div className="panel-title">
        <h3>Review notes</h3>
        <button type="button" className="text-button" onClick={onClose}>Close</button>
      </div>
      {!me ? (
        <div className="field">
          <label htmlFor="note-me">Your name, shown on your notes</label>
          <input id="note-me" type="text" defaultValue="" onBlur={(e) => { setMe(e.target.value.trim()); saveMe(e.target.value.trim()) }} />
        </div>
      ) : null}
      {draft ? (
        <form className="note-card is-open" onSubmit={(e) => { e.preventDefault(); send() }}>
          <strong>New note on {draft.about.toLowerCase()}</strong>
          <TagBox id="note-text" label="Your note" value={text} people={people} onChange={setText} onSend={send} focus />
          <div className="note-actions">
            <button type="submit" className="solid" disabled={!text.trim()}>Add note</button>
            <button type="button" className="ghost" onClick={() => onDraft(null)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className="ghost wide" onClick={() => onDraft({ x: 50, y: 50, about: 'This page' })}>Add a note to this page</button>
      )}
      <div className="field">
        <div className="segmented">
          {([['open', `Open ${count}`], ['me', 'For me'], ['done', 'Done']] as const).map(([id, label]) => (
            <button key={id} type="button" className={show === id ? 'is-on' : ''} aria-pressed={show === id} onClick={() => setShow(id)}>{label}</button>
          ))}
        </div>
      </div>
      {list.length === 0 && !draft ? <p className="hint">{show === 'me' && !me ? 'Add your name first.' : show === 'open' ? 'No open notes. Right-click any part of the page and choose Leave a note.' : 'Nothing here.'}</p> : null}
      {list.map((note) => (
        <article key={note.id} id={`note-${note.id}`} className={`note-card${openId === note.id ? ' is-open' : ''}`}>
          <button type="button" className="note-head" onClick={() => onOpen(note)}>
            <strong>Page {pageOf(note) + 1}, {note.about.toLowerCase()}</strong>
            <small>{note.author}, {when(note.at)}</small>
          </button>
          <p>{words(note.text)}</p>
          {note.replies.map((item) => <p key={item.id} className="note-reply"><small>{item.author}, {when(item.at)}</small>{words(item.text)}</p>)}
          {openId === note.id ? <TagBox id={`reply-${note.id}`} label="Reply" value={reply} people={people} onChange={setReply} onSend={() => answer(note)} /> : null}
          <div className="note-actions">
            {openId === note.id ? <button type="button" className="ghost" disabled={!reply.trim()} onClick={() => answer(note)}>Reply</button> : null}
            <button type="button" className="ghost" onClick={() => update(touch(note, { done: !note.done }))}>{note.done ? 'Open again' : 'Mark done'}</button>
            <button type="button" className="text-button is-danger" onClick={() => onChange((doc) => ({ ...doc, notes: (doc.notes ?? []).filter((item) => item.id !== note.id) }))}>Delete</button>
          </div>
        </article>
      ))}

      <h3>Send for review</h3>
      <p className="hint">Notes travel inside the document. Send the file, your colleague adds notes and sends it back, then you bring their notes in here.</p>
      <div className="reset-group">
        <button type="button" onClick={() => download('for review')}>Download review file</button>
        <button type="button" onClick={() => { window.location.href = reviewEmail(document, undefined, people) }}>Write an email</button>
        <button type="button" onClick={() => download(`notes from ${me || 'me'}`)}>Download my notes</button>
        <button type="button" onClick={() => fileRef.current?.click()}>Bring in notes</button>
      </div>
      <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => { void merge(e.target.files?.[0]); e.target.value = '' }} />

      <div className="panel-title">
        <h3>People</h3>
        <button type="button" className="text-button" onClick={() => setManaging(!managing)}>{managing ? 'Done' : 'Add or remove'}</button>
      </div>
      {people.length === 0 && !managing ? <p className="hint">Add the people you work with, then tag them in a note with @.</p> : null}
      {people.map((item) => (
        <div className="draft-row" key={item.name}>
          <button type="button" className="ghost" title={item.email ? 'Write an email with the notes for this person' : 'Add an email address to write to this person'} disabled={!item.email} onClick={() => { window.location.href = reviewEmail(document, item, people) }}>
            {item.name}, {notes.filter((note) => !note.done && tagged(note, people).includes(item.name)).length} open
          </button>
          {managing ? <button type="button" className="ghost" onClick={() => keepPeople(people.filter((other) => other.name !== item.name))}>Remove</button> : null}
        </div>
      ))}
      {managing ? (
        <form
          className="people-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!person.name.trim()) return
            keepPeople([...people.filter((item) => item.name.toLowerCase() !== person.name.trim().toLowerCase()), { name: person.name.trim(), email: person.email.trim() }])
            setPerson({ name: '', email: '' })
          }}
        >
          <div className="field"><label htmlFor="person-name">Name</label><input id="person-name" type="text" value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} /></div>
          <div className="field"><label htmlFor="person-email">Email, if you want to write to them from here</label><input id="person-email" type="email" value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} /></div>
          <button type="submit" className="ghost wide">Add person</button>
          <p className="hint">Names and emails stay in this browser. They are not saved in the document.</p>
        </form>
      ) : null}
    </div>
  )
}

/** Pins sit over the page, not in it, so they never appear in an export. */
export function NotePins({ notes, draft, openId, onOpen, onMove }: { notes: ReviewNote[]; draft: NoteDraft | null; openId: string; onOpen: (note: ReviewNote) => void; onMove: (note: ReviewNote, x: number, y: number) => void }) {
  const drag = useRef<{ id: string; moved: boolean } | null>(null)
  const [live, setLive] = useState<{ id: string; x: number; y: number } | null>(null)
  return (
    <div className="note-pins">
      {notes.map((note, i) => {
        const at = live?.id === note.id ? live : note
        return (
          <button
            key={note.id}
            type="button"
            className={openId === note.id ? 'is-on' : ''}
            style={{ left: `${at.x}%`, top: `${at.y}%` }}
            title={`${note.author}: ${note.text}`}
            aria-label={`Note ${i + 1} from ${note.author}`}
            onPointerDown={(e) => {
              e.stopPropagation()
              e.currentTarget.setPointerCapture(e.pointerId)
              drag.current = { id: note.id, moved: false }
            }}
            onPointerMove={(e) => {
              if (drag.current?.id !== note.id) return
              const box = e.currentTarget.parentElement!.getBoundingClientRect()
              const x = Math.min(100, Math.max(0, ((e.clientX - box.left) / box.width) * 100))
              const y = Math.min(100, Math.max(0, ((e.clientY - box.top) / box.height) * 100))
              if (!drag.current.moved && Math.hypot(((x - note.x) * box.width) / 100, ((y - note.y) * box.height) / 100) < 12) return
              drag.current.moved = true
              setLive({ id: note.id, x, y })
            }}
            onPointerUp={() => {
              if (drag.current?.moved && live) onMove(note, live.x, live.y)
              drag.current = null
              setLive(null)
            }}
            onClick={() => onOpen(note)}
          >
            {i + 1}
          </button>
        )
      })}
      {draft ? <span className="is-draft" style={{ left: `${draft.x}%`, top: `${draft.y}%` }} /> : null}
    </div>
  )
}
