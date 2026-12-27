import { useEffect, useRef, useState } from 'react'
import { templateById } from '../data/templates'
import { deleteDraft, duplicateDraft, loadDrafts, upsertDraft } from '../lib/drafts'
import { isSpread, type SpreadMode } from '../lib/export'
import { downloadBlob } from '../lib/file'
import { hydrateDoc } from '../lib/layout'
import { displaySize } from '../lib/pages'
import { deleteDocument, listDocuments, readDocument, saveDocument, type SavedDocument } from '../lib/store'
import type { StudioDoc, StudioDocument } from '../types'

export type ExportActions = {
  page: (kind: 'png' | 'webp' | 'pdf') => void
  sizes: () => void
  images: () => void
  pdf: (press: boolean) => void
  word: (mode: 'editable' | 'exact') => void
  /** Offered once a page moves. */
  moving?: (kind: 'mp4' | 'gif' | 'web', what: 'page' | 'all') => void
}

export function ExportPanel({ document, doc, spreads, issues, saves, actions, onSpreads, onOpen, onPage, onRename, onStatus, onChecks }: {
  document: StudioDocument
  doc: StudioDoc
  spreads: SpreadMode
  issues: number
  /** Changes whenever the document is saved elsewhere, so the list stays current. */
  saves: number
  actions: ExportActions
  onSpreads: (mode: SpreadMode) => void
  onOpen: (document: StudioDocument) => void
  onPage: (doc: StudioDoc) => void
  onRename: (name: string) => void
  onStatus: (message: string) => void
  onChecks: () => void
}) {
  const [saved, setSaved] = useState<SavedDocument[]>([])
  const [drafts, setDrafts] = useState(loadDrafts)
  const [draftName, setDraftName] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const refresh = () => listDocuments().then(setSaved, () => onStatus('Saved documents could not be read in this browser.'))
  useEffect(() => void refresh(), [saves])

  const save = async (next: StudioDocument) => {
    try {
      await saveDocument(next)
      await refresh()
      onStatus(`Saved ${next.name}.`)
    } catch {
      onStatus('This browser would not save the document. Download a backup file instead.')
    }
  }

  async function openFile(file: File | undefined) {
    if (!file) return
    try {
      const next = readDocument(JSON.parse(await file.text()))
      if (!next) throw new Error()
      onOpen(next)
      onStatus(`Opened ${next.name}.`)
    } catch {
      onStatus('That file is not a Dreamline Studio backup.')
    }
  }

  return (
    <div className="panel-block">
      <h3>Export</h3>
      <button type="button" className={`check-summary${issues ? '' : ' is-clear'}`} onClick={onChecks}>
        {issues ? `${issues} ${issues === 1 ? 'thing' : 'things'} to fix before this goes out` : 'Ready to go out'}
      </button>
      <div className="field">
        <span className="label">This page, still</span>
        <div className="reset-group three">
          <button type="button" onClick={() => actions.page('png')}>PNG</button>
          <button type="button" onClick={() => actions.page('webp')}>WebP</button>
          <button type="button" onClick={() => actions.page('pdf')}>Page PDF</button>
        </div>
        {templateById(doc.templateId).sizes.length > 1 ? (
          <button type="button" className="ghost wide" onClick={actions.sizes}>PNG in every size</button>
        ) : null}
      </div>
      {actions.moving ? (
        <div className="field">
          <span className="label">Animated</span>
          <div className="reset-group">
            {doc.motion ? <button type="button" onClick={() => actions.moving?.('mp4', 'page')}>This page, MP4 video</button> : null}
            {doc.motion ? <button type="button" onClick={() => actions.moving?.('gif', 'page')}>This page, GIF for email</button> : null}
            <button type="button" onClick={() => actions.moving?.('web', 'all')}>{document.pages.length > 1 ? 'Whole document, web page' : 'Web page, HTML'}</button>
            {document.pages.length > 1 ? <button type="button" onClick={() => actions.moving?.('mp4', 'all')}>All pages as one video</button> : null}
          </div>
          <p className="hint">The web page is one file you can put online. Every page plays as people scroll to it. For email, place the GIF of a page and link it to the web page or PDF.</p>
        </div>
      ) : null}
      <div className="field">
        <span className="label">Whole document, still, {document.pages.length} {document.pages.length === 1 ? 'page' : 'pages'}</span>
        <div className="reset-group">
          <button type="button" onClick={() => actions.pdf(false)}>PDF</button>
          <button type="button" onClick={() => actions.pdf(true)}>Print PDF, bleed and marks</button>
          <button type="button" onClick={() => actions.word('editable')}>Word, editable text</button>
          <button type="button" onClick={() => actions.word('exact')}>Word, page pictures</button>
          <button type="button" onClick={actions.images}>PNG of every page</button>
        </div>
        <p className="hint">The print PDF is 300 dpi with 3 mm of bleed. Editable text lets you change the words in Word.</p>
      </div>
      {document.pages.some((page) => isSpread(displaySize(page))) ? (
        <div className="field">
          <span className="label">Double pages</span>
          <div className="segmented">
            <button type="button" className={spreads === 'double' ? 'is-on' : ''} onClick={() => onSpreads('double')}>Keep as double pages</button>
            <button type="button" className={spreads === 'single' ? 'is-on' : ''} onClick={() => onSpreads('single')}>Split into single pages</button>
          </div>
          <p className="hint">Applies to PDF and to Word page pictures.</p>
        </div>
      ) : null}

      <h3>Documents</h3>
      <div className="field">
        <label htmlFor="document-name">Name</label>
        <input id="document-name" type="text" value={document.name} onChange={(e) => onRename(e.target.value)} />
      </div>
      <div className="reset-group">
        <button type="button" className="is-primary" onClick={() => void save(document)}>Save document</button>
        <button type="button" onClick={() => void save({ ...document, id: `doc-${Date.now()}`, name: `${document.name} copy` })}>Save a copy</button>
        <button type="button" onClick={() => downloadBlob(new Blob([JSON.stringify(document)], { type: 'application/json' }), `${document.name.replace(/[^\w -]+/g, '') || 'document'}.dreamline.json`)}>
          Download backup
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}>Open backup</button>
      </div>
      <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => { void openFile(e.target.files?.[0]); e.target.value = '' }} />
      {saved.length === 0 ? <p className="hint">Saved documents stay in this browser. Download a backup to move one to another computer.</p> : null}
      {saved.map((item) => (
        <div className="saved-row" key={item.document.id}>
          <button type="button" className={`ghost${item.document.id === document.id ? ' is-on' : ''}`} onClick={() => { const next = readDocument(item.document); if (next) { onOpen(next); onStatus(`Opened ${next.name}.`) } }}>
            <span>{item.document.name}</span>
            <small>{item.document.pages.length} {item.document.pages.length === 1 ? 'page' : 'pages'}, {new Date(item.savedAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
          </button>
          <button type="button" className="ghost" onClick={() => { if (window.confirm(`Delete ${item.document.name} from this browser?`)) void deleteDocument(item.document.id).then(refresh) }}>
            Delete
          </button>
        </div>
      ))}

      <h3>Single page drafts</h3>
      <form
        className="inline-form"
        onSubmit={(event) => {
          event.preventDefault()
          try {
            setDrafts(upsertDraft(draftName.trim() || templateById(doc.templateId).name, doc))
            setDraftName('')
            onStatus('Draft saved in this browser.')
          } catch {
            onStatus('Drafts are full in this browser. Save the document or download a backup instead.')
          }
        }}
      >
        <input id="draft-name" type="text" aria-label="Draft name" placeholder="Draft name" value={draftName} onChange={(e) => setDraftName(e.target.value)} />
        <button type="submit" className="ghost">Save draft</button>
      </form>
      {drafts.map((d) => (
        <div className="draft-row" key={d.id}>
          <button type="button" className="ghost" onClick={() => { onPage(hydrateDoc(d.doc)); onStatus(`Loaded ${d.name}.`) }}>{d.name}</button>
          <button type="button" className="ghost" onClick={() => setDrafts(duplicateDraft(d.id))}>Duplicate</button>
          <button type="button" className="ghost" onClick={() => setDrafts(deleteDraft(d.id))}>Delete</button>
        </div>
      ))}
    </div>
  )
}
