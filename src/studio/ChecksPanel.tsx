import { Icon } from '../components/Icon'
import type { Issue } from '../lib/checks'

export function ChecksPanel({ issues, notes, pageCount, onOpen, onClose }: { issues: Issue[]; notes: string[]; pageCount: number; onOpen: (issue: Issue) => void; onClose: () => void }) {
  return (
    <div className="panel-block">
      <div className="panel-title">
        <h3>Page checks</h3>
        <button type="button" className="text-button" onClick={onClose}>Close</button>
      </div>
      {issues.length + notes.length === 0 ? <p className="hint">Nothing to fix. Placeholders, overflow, photo quality, text size and brand rules all pass.</p> : null}
      {Array.from({ length: pageCount }, (_, page) => {
        const found = issues.filter((issue) => issue.page === page)
        if (found.length === 0) return null
        return (
          <section key={page} className="check-group">
            <h4>Page {page + 1}</h4>
            {found.map((issue, i) => (
              <button key={i} type="button" className={`check-item is-${issue.level}`} onClick={() => onOpen(issue)}>
                <Icon name="alert" />
                <span>{issue.message}</span>
              </button>
            ))}
          </section>
        )
      })}
      {notes.length ? (
        <section className="check-group">
          <h4>Whole document</h4>
          {notes.map((note) => <p key={note} className="hint">{note}</p>)}
        </section>
      ) : null}
    </div>
  )
}
