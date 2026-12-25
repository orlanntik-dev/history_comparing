// Память телефона для сайта: страница открывается и без связи, картинки второй раз не скачиваются.
// Страница: сначала сеть, но не дольше трёх секунд, потом сохранённая копия. Картинки: сначала сохранённая копия, их имена меняются вместе с содержимым.
const PAGES = 'enc-page-1', IMAGES = 'enc-img-1';
self.addEventListener('install', e => e.waitUntil(caches.open(PAGES).then(c => c.add('./')).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function page(e) {
  const c = await caches.open(PAGES), old = await c.match('./');
  const net = fetch(e.request).then(r => { if (r.ok) e.waitUntil(c.put('./', r.clone())); return r; });
  if (!old) return net;
  net.catch(() => {});
  return Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(r => setTimeout(r, 3000, old))]);
}
async function image(e) {
  const c = await caches.open(IMAGES), old = await c.match(e.request);
  if (old) return old;
  const r = await fetch(e.request);
  if (r.ok) e.waitUntil(c.put(e.request, r.clone()));
  return r;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), home = new URL('./', self.registration.scope).pathname;
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname === home || u.pathname === home + 'index.html') e.respondWith(page(e));
  else if (u.pathname.startsWith(home + 'img/')) e.respondWith(image(e));
});
