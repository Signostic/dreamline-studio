import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

function walk(dir: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) files.push(...walk(full))
    else files.push(full)
  }
  return files
}

function normalizeBase(base: string): string {
  if (!base.endsWith('/')) return `${base}/`
  return base
}

function rewritePublicCssUrls(): Plugin {
  let base = '/'
  return {
    name: 'rewrite-public-css-urls',
    configResolved(config) {
      base = normalizeBase(config.base)
    },
    transform(code, id) {
      if (!id.endsWith('.css') || base === '/') return null
      const rewritten = code
        .replaceAll("url('/", `url('${base}`)
        .replaceAll('url("/', `url("${base}`)
        .replaceAll('url(/', `url(${base}`)
      return rewritten === code ? null : rewritten
    },
  }
}

function dreamlinePwa(): Plugin {
  let base = '/'
  return {
    name: 'dreamline-pwa',
    apply: 'build',
    configResolved(config) {
      base = normalizeBase(config.base)
    },
    closeBundle() {
      const dist = resolve('dist')
      const urls = walk(dist)
        .map((file) => `${base}${relative(dist, file).replaceAll('\\', '/')}`)
        .filter((url) => url !== `${base}sw.js` && !url.endsWith('.map'))
        .sort()
      const indexUrl = `${base}index.html`
      const precache = [base, indexUrl, ...urls.filter((url) => url !== indexUrl)]
      // From the contents, so a changed photo or font under the same name also reaches installed copies.
      const hash = createHash('sha256').update(precache.join('\n'))
      for (const file of walk(dist).sort()) if (!file.endsWith('sw.js')) hash.update(readFileSync(file))
      const version = hash.digest('hex').slice(0, 12)
      const source = readFileSync(resolve('src/sw/sw.js'), 'utf8')
        .replace('__CACHE_VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(precache, null, 2))
        .replaceAll('__BASE__', base)
      writeFileSync(join(dist, 'sw.js'), source)
    },
  }
}

export default defineConfig(({ command, isPreview }) => ({
  // Production is published at https://signostic.github.io/dreamline-studio/
  // Local `vite` keeps `/` so `npm run dev` still works at the origin root.
  // `vite preview` uses the same GitHub Pages base as the production build.
  base: command === 'build' || isPreview ? '/dreamline-studio/' : '/',
  plugins: [react(), rewritePublicCssUrls(), dreamlinePwa()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
}))
