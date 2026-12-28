// Ao publicar uma nova versão, troque o número abaixo.
const CACHE = 'luz-v1', PDF = 'luz-pdf-v1';
const BASE = ['./', 'index.html', 'app.css', 'app.js', 'manifest.webmanifest', 'icone.svg', 'icone-192.png', 'icone-180.png', 'dados/conteudo.json', 'dados/biblia-1.json', 'dados/biblia-2.json', 'dados/biblia-3.json', 'dados/biblia-4.json', 'dados/biblia-5.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('luz-') && x !== CACHE && x !== PDF).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.endsWith('.pdf')) { e.respondWith(fetch(e.request).then(r => { if (r.status === 200) { const c = r.clone(); caches.open(PDF).then(x => x.put(u.pathname, c)); } return r; }).catch(async () => (await caches.match(u.pathname)) || Response.error())); return; }
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('index.html')) || fetch(e.request)));
});
