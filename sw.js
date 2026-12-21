// Con internet pide siempre lo último y lo guarda; sin internet usa lo guardado.
// shortcut: con una red muy lenta espera a que responda; si molesta, poner un tiempo límite.
const CAJA = 'estanque', TODO = ['./', 'motor.js', 'dibujos.js', 'sonido.js', 'app.js', 'tu-normal.webp', 'tu-feliz.webp', 'tu-duda.webp', 'outfit.woff2', 'playfair.woff2', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CAJA).then(c => c.addAll(TODO.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const caja = await caches.open(CAJA);
    try {
      const r = await fetch(e.request.url, { cache: 'no-cache' });
      if (!r.ok) throw Error(r.status);
      await caja.put(e.request, r.clone());
      return r;
    } catch { return (await caja.match(e.request, { ignoreSearch: true })) || Response.error(); }
  })());
});
