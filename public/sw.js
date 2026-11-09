const CACHE_VERSION = 'firefly-pwa-v2'
const STATIC_CACHE = `${CACHE_VERSION}-static`
const APP_SHELL_URL = '/'

// Workbox supplies only public build assets; their revisions also version this cache.
const BUILD_ASSETS = self.__WB_MANIFEST || []
const CORE_ASSETS = [...new Set([
  ...BUILD_ASSETS.map((entry) => `/${entry.url}`),
  APP_SHELL_URL,
  '/manifest.webmanifest',
  '/icons/unicorn-192.png',
  '/icons/unicorn-512.png',
  '/icons/unicorn-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/favicon.svg',
  '/brand/unicorn-sign.svg',
])]

const STATIC_PATH_PREFIXES = [
  '/assets/',
  '/icons/',
]

const STATIC_EXACT_PATHS = new Set([
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/brand/unicorn-sign.svg',
])

const SENSITIVE_SAME_ORIGIN_PREFIXES = [
  '/api/',
]

const SENSITIVE_REMOTE_HOST_SUFFIXES = [
  '118.89.86.27',
  'api.myoncode.com',
  'supabase.ghibli1024.com',
  '.supabase.co',
  '.functions.supabase.co',
]

function isSensitiveRequestUrl(rawUrl) {
  const url = new URL(rawUrl)

  if (SENSITIVE_REMOTE_HOST_SUFFIXES.some((suffix) => url.hostname.endsWith(suffix))) {
    return true
  }

  if (url.origin !== self.location.origin) {
    return false
  }

  return SENSITIVE_SAME_ORIGIN_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))
}

function isCacheableStaticRequest(request) {
  if (request.method !== 'GET') {
    return false
  }

  const url = new URL(request.url)

  if (url.origin !== self.location.origin || url.search) {
    return false
  }

  return STATIC_EXACT_PATHS.has(url.pathname) || STATIC_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))
}

async function deleteOldCaches() {
  const cacheNames = await caches.keys()
  await Promise.all(cacheNames.filter((name) => name.startsWith('firefly-pwa-') && name !== STATIC_CACHE).map((name) => caches.delete(name)))
}

async function cacheCoreAssets() {
  const cache = await caches.open(STATIC_CACHE)
  await cache.addAll(CORE_ASSETS.map((path) => new Request(new URL(path, self.location.origin), { cache: 'reload' })))
}

function canCacheResponse(request, response) {
  if (!response || !response.ok || response.type !== 'basic') return false
  const path = new URL(request.url).pathname
  const type = (response.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase()
  // SPA fallbacks can return 200 HTML for an asset removed by a newer deployment.
  // Never replace the controlling build's cached scripts/styles with that page.
  if (/\.m?js$/.test(path)) return ['text/javascript', 'application/javascript', 'application/x-javascript'].includes(type)
  if (/\.css$/.test(path)) return type === 'text/css'
  return type !== 'text/html' || path === '/' || path === '/index.html'
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(STATIC_CACHE)
  const cached = await cache.match(request)
  const network = fetch(request)
    .then((response) => {
      if (canCacheResponse(request, response)) {
        cache.put(request, response.clone())
      }

      return response
    })
    .catch(() => cached)

  return cached ?? network
}

async function appShellNavigation(request) {
  // Keep the HTML and lazy chunks on the controlling worker's build until its successor activates.
  // The public shell has no auth code, share capability or patient ID in its response URL.
  try {
    const cache = await caches.open(STATIC_CACHE)
    const cachedShell = await cache.match(APP_SHELL_URL)
    if (cachedShell) return cachedShell
  } catch {
    // An unavailable cache must not block an otherwise successful online navigation.
  }

  try {
    return await fetch(request)
  } catch {
    return new Response('MyOncode is offline. Reconnect and try again.', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      status: 503,
    })
  }
}

self.addEventListener('install', (event) => {
  // Let an existing worker finish serving open tabs before removing its build assets.
  event.waitUntil(cacheCoreAssets())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(deleteOldCaches().then(() => self.clients.claim()))
})

self.addEventListener('fetch', (event) => {
  const { request } = event

  if (request.method !== 'GET' || isSensitiveRequestUrl(request.url)) {
    return
  }

  // Source/license downloads are documents, not SPA navigations. Never replace them with the cached shell.
  const url = new URL(request.url)
  if (url.origin === self.location.origin && (url.pathname.startsWith('/source/') || url.pathname.startsWith('/licenses/'))) {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(appShellNavigation(request))
    return
  }

  if (isCacheableStaticRequest(request)) {
    event.respondWith(staleWhileRevalidate(request))
  }
})
