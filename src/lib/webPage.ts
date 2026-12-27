import type { Motion } from '../types'
import { pack, type PackedPage } from './packed'
import { readScene } from './scene'
import { HEAD } from './live'
import playerUrl from './webPlayer?worker&url'

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

async function dataUrl(url: string): Promise<string> {
  const reply = await fetch(url)
  if (!reply.ok) throw new Error('The brand font could not be read. Check your connection and try again.')
  const blob = await reply.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('The brand font could not be read.'))
    reader.readAsDataURL(blob)
  })
}

/** The brand fonts these pages use, written into the file. */
async function fontFaces(pages: PackedPage[]): Promise<string> {
  const used = pages.flatMap((page) => page.pieces.flatMap((piece) => (piece.type === 'text' ? [String(piece.font)] : piece.type === 'live' ? [HEAD] : []))).join(' ')
  const faces = [...document.styleSheets].flatMap((sheet) => {
    try {
      return [...sheet.cssRules].flatMap((rule) => (rule instanceof CSSFontFaceRule ? [{ rule, base: sheet.href ?? location.href }] : []))
    } catch {
      return []
    }
  })
  const seen = new Map<string, string>()
  const out: string[] = []
  for (const { rule, base } of faces) {
    const family = rule.style.getPropertyValue('font-family').replace(/["']/g, '')
    const src = rule.style.getPropertyValue('src').match(/url\(["']?([^"')]+)/)?.[1]
    if (!src || !used.includes(family)) continue
    const url = new URL(src, base).href
    if (!seen.has(url)) seen.set(url, await dataUrl(url))
    const extra = rule.style.getPropertyValue('font-feature-settings')
    out.push(`@font-face{font-family:'${family}';src:url(${seen.get(url)}) format('woff2');font-weight:${rule.style.getPropertyValue('font-weight') || 'normal'}${extra ? `;font-feature-settings:${extra}` : ''}}`)
  }
  return out.join('\n')
}

/** Every page in one file that plays in any browser, with real words for search and screen readers. */
export async function makeWebPage(items: { node: HTMLElement; motion: Motion | undefined }[], title: string, onProgress: (share: number) => void): Promise<Blob> {
  const pages: PackedPage[] = []
  for (const [i, item] of items.entries()) {
    const width = item.node.offsetWidth
    pages.push(pack(await readScene(item.node, width < 1100 ? 2 : 1), item.motion))
    onProgress((i + 1) / (items.length + 1))
    await new Promise((resolve) => window.setTimeout(resolve, 0))
  }
  const [player, fonts] = await Promise.all([fetch(playerUrl).then((reply) => reply.text()), fontFaces(pages)])
  const body = pages.map((page, i) => `<section data-page style="--w:${page.width};--h:${page.height};background:${page.ground}">
<canvas role="img" aria-label="${escape(pages.length > 1 ? `Page ${i + 1}` : title)}"></canvas>
<div class="words">${page.words.map((words) => `<p>${escape(words)}</p>`).join('')}</div>
${page.motion ? '<button type="button">Play again</button>' : ''}
</section>`).join('\n')
  const json = JSON.stringify(pages).replace(/</g, '\\u003c')
  return new Blob([`<!doctype html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title>
<style>
${fonts}
*{box-sizing:border-box}
body{margin:0;background:#e9ebef;font:14px 'Hanken Grotesk',Arial,sans-serif}
main{display:grid;justify-items:center;gap:clamp(12px,3vw,32px);padding:clamp(0px,3vw,32px) 0}
section{position:relative;width:min(100%,1200px,calc((100vh - 32px) * 1.35 * var(--w) / var(--h)));aspect-ratio:var(--w)/var(--h)}
@media (max-width:700px){section{width:100%}}
canvas{display:block;width:100%;height:100%}
.words{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
button{position:absolute;right:12px;bottom:12px;padding:8px 12px;border:0;background:#14181f;color:#fff;font:inherit;opacity:0;transition:opacity .15s}
section:hover button,button:focus-visible{opacity:.85}
button:focus-visible{outline:2px solid #2450e0;outline-offset:2px}
@media print{body{background:none}main{display:block;padding:0}section{width:100%;break-after:page}button{display:none}}
</style>
</head>
<body>
<main>
${body}
</main>
<script id="pages" type="application/json">${json}</script>
<script type="module">${player.replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>
`], { type: 'text/html' })
}
