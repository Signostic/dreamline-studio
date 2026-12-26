import { useCallback, useEffect, useRef, useState } from 'react'
import { activePage, emptyDocument, replaceActive } from './document'
import { makeDoc } from './pages'
import { settlePages } from './report'
import { loadOpen, saveOpen } from './store'
import type { LayoutState, StudioDoc, StudioDocument } from '../types'

type History = { past: StudioDocument[]; present: StudioDocument; future: StudioDocument[]; at: number }

const LIMIT = 80
/** Changes closer together than this, such as a drag or a run of typing, undo as one step. */
const MERGE_MS = 500
const SELECTION: (keyof LayoutState)[] = ['selectedPart', 'selectedElementId']

/** Holds the open document with undo and redo, and saves it in this browser as you work. */
export function useStudio() {
  const [history, setHistory] = useState<History>(() => ({ past: [], present: emptyDocument(makeDoc('S01')), future: [], at: 0 }))
  const [saved, setSaved] = useState<'saved' | 'saving' | 'failed'>('saved')
  const [recovered, setRecovered] = useState(false)
  const touched = useRef(false)
  const ready = useRef(false)

  const change = useCallback((update: (current: StudioDocument) => StudioDocument, options: { quiet?: boolean; step?: boolean } = {}) => {
    touched.current = true
    setHistory((current) => {
      const present = settlePages(update(current.present))
      if (present === current.present) return current
      if (options.quiet) return { ...current, present }
      const now = Date.now()
      const merge = !options.step && now - current.at < MERGE_MS && current.past.length > 0
      return { past: merge ? current.past : [...current.past.slice(1 - LIMIT), current.present], present, future: [], at: options.step ? 0 : now }
    })
  }, [])

  const undo = useCallback(
    () => setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past.at(-1)!, future: [h.present, ...h.future], at: 0 } : h)),
    [],
  )
  const redo = useCallback(
    () => setHistory((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1), at: 0 } : h)),
    [],
  )

  const setDoc = useCallback(
    (update: StudioDoc | ((current: StudioDoc) => StudioDoc), options?: { quiet?: boolean; step?: boolean }) =>
      change((current) => replaceActive(current, typeof update === 'function' ? update(activePage(current)) : update), options),
    [change],
  )
  const patch = useCallback((partial: Partial<StudioDoc>) => setDoc((doc) => ({ ...doc, ...partial })), [setDoc])
  const patchLayout = useCallback(
    (partial: Partial<LayoutState>) =>
      setDoc((doc) => ({ ...doc, layout: { ...doc.layout, ...partial } }), {
        quiet: Object.keys(partial).every((key) => SELECTION.includes(key as keyof LayoutState)),
      }),
    [setDoc],
  )
  const goTo = useCallback((index: number) => change((current) => ({ ...current, activeIndex: Math.min(Math.max(0, index), current.pages.length - 1) }), { quiet: true }), [change])

  useEffect(() => {
    let live = true
    loadOpen()
      .then((document) => {
        if (live && document && !touched.current) {
          setHistory({ past: [], present: settlePages(document), future: [], at: 0 })
          setRecovered(true)
        }
      })
      .catch(() => undefined)
      .finally(() => {
        ready.current = true
      })
    return () => {
      live = false
    }
  }, [])

  const document = history.present
  const latest = useRef(document)
  latest.current = document
  useEffect(() => {
    if (!ready.current || !touched.current) return
    setSaved('saving')
    const save = () => saveOpen(latest.current).then(() => setSaved('saved'), () => setSaved('failed'))
    const timer = window.setTimeout(save, 700)
    const leave = () => void save()
    window.addEventListener('pagehide', leave)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pagehide', leave)
    }
  }, [document])

  return {
    document,
    doc: activePage(document),
    change,
    setDoc,
    patch,
    patchLayout,
    goTo,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    saved,
    recovered,
  }
}
