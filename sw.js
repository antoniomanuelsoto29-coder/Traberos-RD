const CACHE = 'traberos-rd-v5';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

// Recursos externos necesarios para que la app funcione sin conexión
const CDN_ASSETS = [
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/lucide@0.460.0',
  'https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800;900&family=JetBrains+Mono:wght@500;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap'
];
const CDN_HOSTS = ['cdn.tailwindcss.com', 'unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

async function precargar(cache) {
  await cache.addAll(ASSETS);
  // Los CDN pueden responder "opaque" (sin cabeceras CORS): se guardan igual
  await Promise.all(CDN_ASSETS.map(async url => {
    try {
      const res = await fetch(url, { mode: 'no-cors' });
      await cache.put(url, res);
    } catch (_) { /* sin conexión en la instalación: se cachea en la siguiente visita */ }
  }));
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(precargar).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Navegación: red primero, caché si no hay conexión
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) {
            const copia = res.clone();
            event.waitUntil(caches.open(CACHE).then(c => c.put('./index.html', copia)));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  const url = new URL(req.url);
  const esPropio = url.origin === self.location.origin;
  const esCDN = CDN_HOSTS.includes(url.hostname);
  if (!esPropio && !esCDN) return;

  // Estáticos: caché primero, luego red (guarda 200 y respuestas opacas de CDN)
  event.respondWith(
    caches.match(req).then(cached => cached || fetch(req)
      .then(res => {
        if (res.ok || res.type === 'opaque') {
          const copia = res.clone();
          event.waitUntil(caches.open(CACHE).then(c => c.put(req, copia)));
        }
        return res;
      })
      .catch(() => new Response('', { status: 503, statusText: 'Offline' }))
    )
  );
});
