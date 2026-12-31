/* Bewaart de website op de telefoon, zodat Wie van ons? ook zonder internet opent (offline spelen op één telefoon). */
const CACHE = 'wvo-v16';
const CORE = ['./', 'index.html', 'questions.js?v=11', 'game.js?v=16', 'krabbel/avatar.js?v=2',
  'krabbel/fonts/erica-one.ttf', 'krabbel/fonts/outfit-regular.ttf', 'krabbel/fonts/outfit-bold.ttf', 'krabbel/fonts/hand.ttf'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('wvo-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* Eigen bestanden: eerst internet (zodat updates gewoon binnenkomen), na 4 seconden of zonder internet de bewaarde versie. */
function fromNetwork(req) {
  const net = fetch(req).then(res => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  });
  const slow = new Promise(resolve => setTimeout(resolve, 4000));
  const cached = () => caches.match(req, { ignoreSearch: req.mode === 'navigate' })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match(new URL('./', self.registration.scope).href) : undefined));
  return Promise.race([net.catch(() => null), slow]).then(res => res || cached().then(hit => hit || net));
}

/* Lettertypes en de verbindingsbibliotheek: eenmaal binnen, dan uit de opslag. */
function fromCache(req) {
  return caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) e.respondWith(fromNetwork(req));
  else if (/(^|\.)fonts\.(googleapis|gstatic)\.com$|(^|\.)cdn\.jsdelivr\.net$|(^|\.)unpkg\.com$/.test(url.hostname)) e.respondWith(fromCache(req));
});
