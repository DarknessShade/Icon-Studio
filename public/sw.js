const version = 'studio-2026-12-19-pages-a'
const baseUrl = new URL('./', self.location).href
const basePath = new URL(baseUrl).pathname
const asset = (name) => new URL(name, baseUrl).href

self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version)
      await cache.addAll([
        baseUrl,
        asset('icons/index.bin'),
        asset('icons/sets.json'),
        asset('search.js'),
        asset('manifest.webmanifest'),
        asset('logo.svg'),
        asset('woff2.wasm'),
        asset('icon192.png'),
        asset('icon512.png'),
      ])
      // Icon body shards are cached only after the user visits them; never
      // precache the complete 326k-icon catalog on a mobile device.
      await self.skipWaiting()
    })(),
  ),
)

self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('studio-') && key !== version)
          await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return
  if (event.request.mode === 'navigate' && url.pathname.startsWith(basePath)) {
    event.respondWith(
      fetch(event.request)
        .then((response) => (response.ok ? response : caches.match(baseUrl)))
        .catch(() => caches.match(baseUrl)),
    )
    return
  }
  event.respondWith(
    caches.match(event.request).then(async (cached) => {
      if (cached) return cached
      const response = await fetch(event.request)
      if (response.ok && url.pathname.startsWith(`${basePath}icons/`)) {
        const cache = await caches.open(version)
        await cache.put(event.request, response.clone())
      }
      return response
    }),
  )
})
