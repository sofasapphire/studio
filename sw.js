// Работа без интернета: сначала свежая версия из сети, если её нет за 3 секунды, берём сохранённую.
const NAME = 'studio-shell-37';
const list = (dir, names, ext = 'js') => names.split(' ').map((n) => `${dir}/${n}.${ext}`);
const FILES = ['./', 'manifest.webmanifest', 'js/app.js', ...list('icons', 'icon-180 icon-192 icon-512', 'png'), ...list('css', 'base blocks nav sections screens wide look', 'css'),
  ...list('fonts', 'cormorant-cyrillic cormorant-latin jost-cyrillic jost-latin', 'woff2'),
  ...list('js/core', 'crypto github nav chat people router store suggest theme ui'),
  ...list('js/rules', 'about agenda board certs content dates digest dups expenses finance index loyalty merge money orgs promos records reminders reviews scripts search settings stages tasks'),
  ...'board calc calendar certs clients content dups finance lock orgs price promos reviews scripts settings shoots today'.split(' ').flatMap((s) => list(`js/sections/${s}`, 'index view')), 'js/sections/today/camera.js', 'js/sections/clients/card.js', ...['expenses', 'search', 'write'].map((s) => `js/sections/${s}/index.js`)];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('studio-shell') && x !== NAME).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const net = fetch(e.request).then(async (r) => { if (r.ok) (await caches.open(NAME)).put(e.request, r.clone()); return r; });
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(Promise.race([net, new Promise((ok, no) => setTimeout(no, 3000))]).catch(async () => (await saved()) || net));
});
