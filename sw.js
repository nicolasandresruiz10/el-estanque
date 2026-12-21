// Con internet pide siempre lo último y lo guarda; sin internet usa lo guardado.
// shortcut: con una red muy lenta espera a que responda; si molesta, poner un tiempo límite.
const CAJA = 'estanque', TODO = ['./', 'motor.js', 'dibujos.js', 'sonido.js', 'app.js', 'outfit.woff2', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png', 'fondo-bosque.webp', 'fondo-cine.webp', 'fondo-club.webp', 'fondo-teatro.webp', 'maqueta-bosque.webp', 'maqueta-cine.webp', 'maqueta-club.webp', 'maqueta-teatro.webp', 'tu-duda.webp', 'tu-feliz.webp', 'tu-normal.webp', 'voz-bosque.webp', 'voz-cine.webp', 'voz-club.webp', 'voz-teatro.webp'];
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
