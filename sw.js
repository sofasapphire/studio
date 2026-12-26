// Работа без интернета: сначала свежая версия из сети, если её нет за 3 секунды, берём сохранённую.
const NAME = 'studio-shell';
const FILES = ['./', 'manifest.webmanifest', 'css/app.css', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['cormorant', 'jost'].flatMap((f) => ['cyrillic', 'latin'].map((s) => `fonts/${f}-${s}.woff2`)),
  ...['app', 'store', 'crypto', 'github', 'logic', 'ui', 'dups', 'views/lock', 'views/today', 'views/calendar', 'views/shoots', 'views/clients', 'views/scripts', 'views/settings', 'views/calc', 'views/stats', 'views/dups'].map((f) => `js/${f}.js`)];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const net = fetch(e.request).then(async (r) => { if (r.ok) (await caches.open(NAME)).put(e.request, r.clone()); return r; });
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(Promise.race([net, new Promise((ok, no) => setTimeout(no, 3000))]).catch(async () => (await saved()) || net));
});
