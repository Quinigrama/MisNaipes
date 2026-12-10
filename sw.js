// MisNaipes (menú): guarda el menú para abrirlo sin internet.
// Cada juego tiene su propio service worker en su carpeta (julepe/sw.js…), que se ocupa de sus archivos.
// Ojo: las cachés son comunes a todo quinigrama.github.io: este solo crea y borra las suyas (PREFIJO).
const PREFIJO = 'misnaipes-menu-';
const CACHE = PREFIJO + 'v9';
const ARCHIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'comun/estilo.css'];
const RAIZ = new URL('./', self.location).pathname;   // /MisNaipes/
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Primero la red; si no hay conexión, lo guardado. Solo los archivos del menú: lo de los juegos lo llevan sus service workers.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  const mio = u.pathname === RAIZ || ARCHIVOS.some(a => a !== './' && u.pathname === RAIZ + a);
  if (!mio) return;
  // cache: 'no-cache' = preguntar siempre a GitHub si hay versión nueva (si no la hay, contesta «sin cambios» en un momento)
  // Si GitHub falla (error 5xx, como la página del unicornio), se usa lo guardado en el móvil en vez de mostrar el error (09/12/2026)
  // Imágenes de cartas, sonidos y dibujos: casi nunca cambian. Se sirven al momento desde el móvil
  // (antes se preguntaba a GitHub por cada carta y, con mala cobertura, alguna tardaba en salir) (10/12/2026).
  // Si cambian, se renuevan al subir la versión de la caché (las cachés viejas se borran al activar).
  if (/\.(webp|png|jpg|jpeg|svg|mp3|ogg)$/i.test(new URL(e.request.url).pathname)) {
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(g => g || fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
      return r;
    })));
    return;
  }
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(async r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r; }
    if (r.status >= 500) { const g = await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await caches.match('index.html')); if (g) return g; }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
