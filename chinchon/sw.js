// MisNaipes · Chinchón ya no existe: el chinchón está en Mi Chinchorro.
// Este service worker sustituye al antiguo, borra sus copias guardadas (solo las suyas) y se da de baja.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k.startsWith('misnaipes-chinchon-')).map(k => caches.delete(k)));
    await self.registration.unregister();
    const cs = await self.clients.matchAll({ type: 'window' });
    cs.forEach(c => c.navigate(c.url));   // recarga la página, ya sin service worker (y la redirección hace el resto)
  })());
});
