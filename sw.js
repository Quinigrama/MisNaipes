// MisNaipes (menú): guarda el menú para abrirlo sin internet.
// Cada juego tiene su propio service worker en su carpeta (chinchon/sw.js…), que se ocupa de sus archivos.
// Ojo: las cachés son comunes a todo quinigrama.github.io: este solo crea y borra las suyas (PREFIJO).
const PREFIJO = 'misnaipes-menu-';
const CACHE = PREFIJO + 'v2';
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
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
