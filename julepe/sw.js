// Julepe (MisNaipes): guarda sus archivos para jugar sin internet.
// Las cachés son comunes a todo quinigrama.github.io: este solo crea y borra las suyas (PREFIJO).
const PREFIJO = 'misnaipes-julepe-';
const CACHE = PREFIJO + 'v1';
const BASE = ['./', 'index.html', 'mesa.js', 'reglas.js', 'bots.js', 'manifest.webmanifest', '../icon-192.png', '../icon-512.png'];
const NAIPES = [];
for (const r of [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]) for (const l of 'oceb') NAIPES.push(`../naipes/${String(r).padStart(2, '0')}${l}.jpg`);
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.concat(NAIPES)))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
const MIOS = new Set(BASE.concat(NAIPES).map(a => new URL(a, self.location).pathname));
// Primero la red (preguntando siempre si hay versión nueva); sin conexión, lo guardado.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !MIOS.has(u.pathname)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
