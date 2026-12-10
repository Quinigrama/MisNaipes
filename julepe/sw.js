// Julepe (MisNaipes): guarda sus archivos para jugar sin internet.
// Las cachés son comunes a todo quinigrama.github.io: este solo crea y borra las suyas (PREFIJO).
const PREFIJO = 'misnaipes-julepe-';
const CACHE = PREFIJO + 'v18';
const BASE = ['./', 'index.html', 'reglas.js', 'bots.js', 'base.js', 'ajustes.js', 'estad.js', 'nube.js', 'online.js', 'mesa.js', 'reloj.js', 'manifest.webmanifest', '../icon-192.png', '../icon-512.png',
  '../comun/estilo.css', '../comun/avatares.js', '../comun/sonido.js', '../sonidos/carta1.mp3', '../sonidos/carta2.mp3', '../sonidos/carta3.mp3', '../sonidos/carta4.mp3', '../sonidos/carta5.mp3', '../sonidos/carta6.mp3', '../sonidos/carta7.mp3', '../sonidos/carta8.mp3', '../sonidos/carta9.mp3', '../sonidos/carta10.mp3', '../sonidos/descarte1.mp3', '../sonidos/descarte2.mp3', '../sonidos/descarte3.mp3', '../sonidos/descarte4.mp3', '../sonidos/mezcla1.mp3', '../sonidos/mezcla2.mp3', '../sonidos/mezcla3.mp3', '../sonidos/mezcla4.mp3', '../sonidos/mezcla5.mp3', '../sonidos/mano1.mp3', '../sonidos/mano2.mp3', '../sonidos/mano3.mp3', '../sonidos/cuadrar1.mp3', '../sonidos/abanico1.mp3', '../sonidos/abanico2.mp3', '../sonidos/golpe1.mp3', '../sonidos/golpe2.mp3', '../sonidos/moneda1.mp3', '../sonidos/moneda2.mp3', '../sonidos/moneda3.mp3', '../sonidos/punado1.mp3', '../sonidos/punado2.mp3', '../comun/radio.js'];
const NAIPES = [];
for (const r of [1, 2, 3, 4, 5, 6, 7, 10, 11, 12]) for (const l of 'oceb') { const rr = String(r).padStart(2, '0'); NAIPES.push(`../naipes-grabado/${rr}${l}.webp`, `../naipes-castellana/${rr}${l}.svg`); }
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
