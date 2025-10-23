/**
 * Service Worker SUPERIA v1.1.34
 * Offline support & Cache stratégies
 * + Vendor chunks pre-caching pour performance optimale
 */

const CACHE_VERSION = 'superia-v1.1.34';
const CACHE_STATIC = `${CACHE_VERSION}-static`;
const CACHE_DYNAMIC = `${CACHE_VERSION}-dynamic`;
const CACHE_API = `${CACHE_VERSION}-api`;
const CACHE_VENDOR = `${CACHE_VERSION}-vendor`;

// Assets à cacher immédiatement
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
];

// Vendor chunks patterns (générés par Vite)
// Total ~1.3MB gzip, cache long-term pour offline + performance
const VENDOR_PATTERNS = [
  /react-vendor-.*\.js$/,
  /ui-vendor-.*\.js$/,
  /query-vendor-.*\.js$/,
  /chart-vendor-.*\.js$/,
  /pdf-vendor-.*\.js$/,
];

// Installation - Cache assets statiques avec gestion erreurs
self.addEventListener('install', (event) => {
  console.log('[SW] Install - v' + CACHE_VERSION);

  event.waitUntil(
    caches.open(CACHE_STATIC)
      .then(cache => {
        console.log('[SW] Caching static assets');
        // Cache chaque asset individuellement pour tolérer les erreurs
        return Promise.allSettled(
          STATIC_ASSETS.map(url =>
            cache.add(url).catch(error => {
              console.warn('[SW] Failed to cache:', url, error);
              return null; // Continuer malgré l'erreur
            })
          )
        );
      })
      .then(() => {
        console.log('[SW] Install complete, activating...');
        return self.skipWaiting(); // Activer immédiatement
      })
      .catch(error => {
        console.error('[SW] Install failed:', error);
        // Ne pas bloquer l'installation même en cas d'erreur
        return self.skipWaiting();
      })
  );
});

// Activation - Nettoyage anciens caches + Pre-cache vendor chunks
self.addEventListener('activate', (event) => {
  console.log('[SW] Activate - v' + CACHE_VERSION);

  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        // Nettoyer anciens caches
        return Promise.all(
          cacheNames
            .filter(name => name.startsWith('superia-') && name !== CACHE_STATIC && name !== CACHE_DYNAMIC && name !== CACHE_API && name !== CACHE_VENDOR)
            .map(name => {
              console.log('[SW] Deleting old cache:', name);
              return caches.delete(name);
            })
        );
      })
      .then(() => self.clients.claim()) // Contrôle immédiat
      .then(() => preCacheVendorChunks()) // Pre-cache vendors après activation
  );
});

/**
 * Pre-cache vendor chunks en background
 * Stratégie : Cache on-demand au premier fetch
 * Vendor chunks sont automatiquement cachés via cacheFirstStrategy
 */
async function preCacheVendorChunks() {
  // Stratégie simplifiée : Les vendor chunks seront cachés automatiquement
  // lors du premier fetch via cacheFirstStrategy(request, CACHE_VENDOR)
  // Pas besoin de manifest complexe, pattern matching suffit
  console.log('[SW] ✅ Vendor chunks will be cached on-demand (Cache First strategy)');
}

// Fetch - Stratégies de cache
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignorer chrome-extension et autres protocoles
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // API Supabase - Network First (données fraîches)
  if (url.hostname.includes('supabase.co')) {
    event.respondWith(networkFirstStrategy(request, CACHE_API));
    return;
  }

  // API Perplexity - Network Only (pas de cache)
  if (url.hostname.includes('perplexity.ai')) {
    event.respondWith(fetch(request));
    return;
  }

  // Vendor chunks - Cache First avec CACHE_VENDOR
  const urlPath = url.pathname;
  if (VENDOR_PATTERNS.some(pattern => pattern.test(urlPath))) {
    event.respondWith(cacheFirstStrategy(request, CACHE_VENDOR));
    return;
  }

  // Assets statiques - Cache First
  if (request.destination === 'style' ||
      request.destination === 'script' ||
      request.destination === 'image' ||
      request.destination === 'font') {
    event.respondWith(cacheFirstStrategy(request, CACHE_STATIC));
    return;
  }

  // Navigation - Network First avec fallback
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstWithFallback(request));
    return;
  }

  // Défaut - Network First
  event.respondWith(networkFirstStrategy(request, CACHE_DYNAMIC));
});

/**
 * Cache First - Assets statiques
 */
async function cacheFirstStrategy(request, cacheName) {
  const cached = await caches.match(request);

  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(request);

    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }

    return response;
  } catch (error) {
    console.error('[SW] Fetch failed:', error);
    throw error;
  }
}

/**
 * Network First - Données dynamiques
 */
async function networkFirstStrategy(request, cacheName) {
  try {
    const response = await fetch(request);

    if (response.ok) {
      const cache = await caches.open(cacheName);
      cache.put(request, response.clone());
    }

    return response;
  } catch (error) {
    const cached = await caches.match(request);

    if (cached) {
      console.log('[SW] Serving from cache (offline):', request.url);
      return cached;
    }

    throw error;
  }
}

/**
 * Network First avec page offline
 */
async function networkFirstWithFallback(request) {
  try {
    const response = await fetch(request);

    if (response.ok) {
      const cache = await caches.open(CACHE_DYNAMIC);
      cache.put(request, response.clone());
    }

    return response;
  } catch (error) {
    const cached = await caches.match(request);

    if (cached) {
      return cached;
    }

    // Fallback page offline
    return new Response(
      `
      <!DOCTYPE html>
      <html lang="fr">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>SUPERIA - Hors ligne</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
              color: white;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              padding: 20px;
              text-align: center;
            }
            .container {
              max-width: 400px;
            }
            h1 { font-size: 48px; margin-bottom: 20px; }
            p { font-size: 18px; opacity: 0.8; margin-bottom: 30px; }
            button {
              background: #6366f1;
              color: white;
              border: none;
              padding: 12px 24px;
              font-size: 16px;
              border-radius: 8px;
              cursor: pointer;
            }
            button:hover { background: #4f46e5; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>📡</h1>
            <h2>Vous êtes hors ligne</h2>
            <p>Vérifiez votre connexion internet et réessayez.</p>
            <button onclick="location.reload()">Réessayer</button>
          </div>
        </body>
      </html>
      `,
      {
        headers: { 'Content-Type': 'text/html' },
      }
    );
  }
}

// Messages du client
self.addEventListener('message', (event) => {
  if (event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }

  if (event.data.action === 'clearCache') {
    event.waitUntil(
      caches.keys()
        .then(names => Promise.all(names.map(name => caches.delete(name))))
        .then(() => self.clients.claim())
    );
  }
});
