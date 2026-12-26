/* Only cache the static shell. Other app installations may share this origin. */
const VERSION = 'frmcc-v7.6.1';
const PREFIX = 'frmcc-shell:' + self.registration.scope + ':';
const CACHE = PREFIX + VERSION;
const CORE = [
  'assets/view638.webp','assets/gate638.webp','js/crew641.js','js/response640.js','js/studio638.js','assets/roles634.jpg','css/roles.css','js/roles.js','js/access.js',
  'assets/command631.webp',
  './', 'index.html', 'manifest.json', 'css/styles.css', 'css/pro-ux.css',
  'js/app.js', 'js/engine.js', 'js/map-builder.js', 'js/tools.js', 'js/reports.js', 'js/notices.js', 'js/defects.js', 'js/documents.js', 'js/fleet.js', 'js/incident-command.js', 'js/training.js', 'js/review.js', 'js/floors.js', 'js/scba.js', 'js/assets.js', 'js/personnel.js', 'js/shifts.js', 'js/pro-ux.js', 'js/database.js',
  'js/translations-ar.js', 'js/translations-en.js',
  'js/map-core.js',
  'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-512.png'
];
self.addEventListener('install', (e) => {
  /* the new worker WAITS; the app shows an "update ready" prompt and sends SKIP_WAITING (no surprise reloads mid-incident) */
  e.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(CORE.map(path => new Request(new URL(path, self.registration.scope), {cache: 'reload'})))
  ));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith(PREFIX) && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data?.type === 'SKIP_WAITING') e.waitUntil(self.skipWaiting());
});

const shell = new Set(CORE.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('Authorization') || req.cache === 'no-store') return;
  const url = new URL(req.url);
  if (!url.href.startsWith(self.registration.scope)) return;
  url.search = '';
  if (!shell.has(url.href)) {
    if (req.mode === 'navigate') {
      e.respondWith(fetch(req).catch(async () =>
        (await (await caches.open(CACHE)).match('index.html')) || Response.error()
      ));
    }
    return;
  }
  e.respondWith(caches.open(CACHE).then(async cache => (await cache.match(url.href)) || fetch(req)));
});
