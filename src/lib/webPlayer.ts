/**
 * The small program inside a saved web page. It draws each page and plays it when it scrolls into view.
 * It is bundled by itself and copied into the file, so the page needs nothing else.
 */
import { drawFilm, makeShot, type Shot } from './animate'
import { HEAD } from './live'
import { normaliseMotion } from './motion'
import { unpack, type PackedPage } from './packed'

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

async function start() {
  const pages = JSON.parse(document.getElementById('pages')!.textContent!) as PackedPage[]
  await Promise.all([...new Set(pages.flatMap((page) => page.pieces.flatMap((piece) => (piece.type === 'text' ? [String(piece.font)] : piece.type === 'live' ? [`700 20px ${HEAD}`, `600 20px ${HEAD}`] : []))))].map((font) => document.fonts.load(font).catch(() => [])))
  const sections = [...document.querySelectorAll<HTMLElement>('[data-page]')]
  await Promise.all(sections.map(async (section, i) => {
    const canvas = section.querySelector('canvas')!
    const ctx = canvas.getContext('2d')!
    const page = pages[i]
    const scene = await unpack(page)
    const still = !page.motion
    const shot: Shot = makeShot(scene, page.motion ? normaliseMotion(page.motion)! : normaliseMotion({ look: 'drift' })!)
    const button = section.querySelector('button')
    let began: number | undefined
    let done = false
    let seen = false
    let frame = 0
    let hovering = 0
    const at = () => (still ? 0 : began === undefined ? (calm ? shot.seconds * 0.6 : 0) : (performance.now() - began) / 1000)
    const draw = (t: number) => drawFilm(ctx, [shot], shot.loops ? t % shot.seconds : Math.min(t, shot.seconds), canvas.width / page.width)
    const fit = () => {
      canvas.width = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1))
      canvas.height = Math.round((canvas.width * page.height) / page.width)
      draw(done ? shot.seconds : at())
    }
    const tick = () => {
      const t = at()
      done = !shot.loops && t >= shot.seconds
      draw(t)
      if (seen && !done) frame = requestAnimationFrame(tick)
    }
    // The lead goes to whatever the pointer or finger is on, and comes back when it leaves.
    if (shot.roll) {
      let before = 0
      const answer = (now: number) => {
        const busy = shot.roll!.step(Math.min(0.1, (now - before) / 1000))
        before = now
        hovering = busy ? requestAnimationFrame(answer) : 0
        if (done || still || !seen) draw(done ? shot.seconds : at())
      }
      const start = () => { if (!hovering) { before = performance.now(); hovering = requestAnimationFrame(answer) } }
      const move = (event: PointerEvent) => { const box = canvas.getBoundingClientRect(); shot.roll!.point(((event.clientX - box.left) / box.width) * page.width, ((event.clientY - box.top) / box.height) * page.height); start() }
      canvas.addEventListener('pointermove', move)
      canvas.addEventListener('pointerdown', move)
      canvas.addEventListener('pointerleave', () => { shot.roll!.point(); start() })
    }
    const play = () => { cancelAnimationFrame(frame); began = performance.now(); done = false; tick() }
    button?.addEventListener('click', () => { seen = true; play() })
    new ResizeObserver(fit).observe(canvas)
    fit()
    if (still || calm) return
    new IntersectionObserver(([entry]) => {
      const now = entry.intersectionRatio >= 0.35 || entry.intersectionRect.height >= innerHeight * 0.5
      if (now && !seen) {
        seen = true
        // Each page plays through once as it is reached. One that loops picks up where it was.
        if (began === undefined) play()
        else if (!done) { cancelAnimationFrame(frame); tick() }
      } else if (!entry.isIntersecting) { seen = false; cancelAnimationFrame(frame) }
    }, { threshold: [0, 0.2, 0.35, 0.6] }).observe(canvas)
    // Paper gets the finished page.
    addEventListener('beforeprint', () => { cancelAnimationFrame(frame); draw(still ? 0 : shot.loops ? shot.seconds * 0.6 : shot.seconds) })
  }))
  document.documentElement.dataset.ready = 'true'
}

void start()
