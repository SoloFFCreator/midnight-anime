const CACHE_NAME = 'midnight-anime-shell-v2'
const APP_SHELL = ['/', '/app', '/manifest.webmanifest', '/midnight-anime-logo.svg']

function hasExpectedAssetType(url, response) {
  const type = response.headers.get('content-type') || ''
  if (url.pathname.endsWith('.css')) return /^text\/css(?:;|$)/i.test(type)
  if (/\.(?:m?js)$/i.test(url.pathname)) return /(?:java|ecma)script/i.test(type)
  return true
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const requestUrl = new URL(event.request.url)
  if (requestUrl.origin !== self.location.origin) return

  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('/index.html').then((response) => response || caches.match('/'))))
    return
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME)
    const cached = await cache.match(event.request)
    if (cached && hasExpectedAssetType(requestUrl, cached)) return cached
    if (cached) await cache.delete(event.request)

    const response = await fetch(event.request)
    if (response.ok && response.type === 'basic' && hasExpectedAssetType(requestUrl, response)) {
      await cache.put(event.request, response.clone())
    }
    return response
  })())
})
