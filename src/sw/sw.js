const CACHE = 'dreamline-studio-__CACHE_VERSION__'
const PRECACHE = __PRECACHE__
const BASE = '__BASE__'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname === `${BASE}sw.js`) return
  if (!url.pathname.startsWith(BASE) && url.pathname !== BASE.slice(0, -1)) return

  event.respondWith(respond(request))
})

function isNavigation(request) {
  return request.mode === 'navigate' || request.destination === 'document'
}

function isHashedAsset(url) {
  return url.pathname.startsWith(`${BASE}assets/`)
}

async function respond(request) {
  const url = new URL(request.url)

  if (isNavigation(request) || url.pathname === BASE || url.pathname === `${BASE}index.html`) {
    try {
      const fresh = await fetch(request)
      if (fresh.ok) {
        const cache = await caches.open(CACHE)
        await cache.put(`${BASE}index.html`, fresh.clone())
      }
      return fresh
    } catch (error) {
      const fallback =
        (await caches.match(`${BASE}index.html`)) || (await caches.match(BASE))
      if (fallback) return fallback
      throw error
    }
  }

  if (isHashedAsset(url) || url.pathname.includes('/system/')) {
    const cached = await caches.match(request, { ignoreSearch: true })
    if (cached) return cached
  }

  try {
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(CACHE)
      await cache.put(request, response.clone())
    }
    return response
  } catch (error) {
    const cached = await caches.match(request, { ignoreSearch: true })
    if (cached) return cached
    throw error
  }
}
