import { useState } from 'react'
import { Dialog } from '../components/ui'
import { TEMPLATES } from '../data/templates'
import { composeDocument, SAMPLE_PASTES, type ComposeFormat, type ComposePage } from '../lib/compose'

export default function ComposeDialog({ onClose, onApply }: { onClose: () => void; onApply: (pages: ComposePage[]) => void }) {
  const [format, setFormat] = useState<ComposeFormat>('report')
  const [text, setText] = useState('')
  const [pages, setPages] = useState<ComposePage[]>([])
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState('')

  async function importWordReport(file: File) {
    setImporting(true)
    setError('')
    try {
      const { importWord } = await import('../lib/wordImport')
      const report = await importWord(file)
      setFormat('report')
      setPages(report.pages)
      setText('')
    } catch (err) {
      setPages([])
      setError(err instanceof Error ? err.message : 'That Word file could not be read.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <Dialog label="Smart Compose" onClose={onClose}>
<h3>Smart Compose</h3>
    <p className="hint">Paste a brief or several pages, or import a Word document. The studio splits the text and chooses layouts that stay readable.</p>
    <div className="word-import">
      <label className="solid">
        {importing ? 'Reading Word document…' : 'Import a Word document as a report'}
        <input
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          hidden
          disabled={importing}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) void importWordReport(file)
          }}
        />
      </label>
      <span className="hint">Headings become pages. Lists, tables and pictures come across. The file stays on this computer.</span>
    </div>
    {error ? <p className="block">{error}</p> : null}
    <div className="choice-row">
      {(
        [
          ['report', 'Annual Report'],
          ['brochure', 'Brochure'],
          ['social', 'Social Carousel'],
          ['single', 'Single Piece'],
        ] as [ComposeFormat, string][]
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          className={format === id ? 'is-on' : ''}
          onClick={() => setFormat(id)}
        >
          {label}
        </button>
      ))}
    </div>
    <div className="choice-row" style={{ marginTop: 10 }}>
      {SAMPLE_PASTES.map((sample) => (
        <button
          key={sample.id}
          type="button"
          className="ghost"
          onClick={() => {
            setFormat(sample.format)
            setText(sample.text)
            setPages(composeDocument(sample.text, sample.format))
          }}
        >
          {sample.label}
        </button>
      ))}
    </div>
    <textarea
      value={text}
      onChange={(e) => setText(e.target.value)}
      placeholder="Paste headings, figures, lot lines, quotes or several pages of copy"
    />
    <div className="choice-row">
      <button
        type="button"
        className="solid"
        onClick={() => setPages(composeDocument(text, format))}
      >
        Preview layouts
      </button>
      <button type="button" className="ghost" onClick={onClose}>
        Close
      </button>
    </div>
    {pages.length > 0 ? (
      <div className="compose-preview">
        {pages.map((page, i) => (
          <div className="compose-page" key={`${page.templateId}-${i}`}>
            <strong>
              {i + 1}. {page.templateId} · {page.title}
            </strong>
            <span>{page.reason}</span>
            <select
              value={page.templateId}
              onChange={(e) => {
                const next = [...pages]
                next[i] = { ...next[i], templateId: e.target.value }
                setPages(next)
              }}
            >
              {TEMPLATES.filter((t) =>
                format === 'social'
                  ? t.category === 'social' || t.category === 'report'
                  : format === 'brochure'
                    ? t.category === 'brochure' || t.category === 'report'
                    : true,
              ).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.code} {t.name}
                </option>
              ))}
            </select>
          </div>
        ))}
        <p className="hint">This replaces the pages now open in the studio.</p>
        <button type="button" className="solid" onClick={() => onApply(pages)}>
          Generate into Studio
        </button>
      </div>
    ) : null}
    </Dialog>
  )
}
