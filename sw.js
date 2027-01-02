// Keeps a copy of the game so it opens offline. Always prefers the newest files.
const CACHE = 'road-to-gold-v80';
const CORE = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'fonts/lilita-one.woff2', 'fonts/figtree.woff2', 'icons/icon-192.png', 'art/title-bg.webp', 'art/title-bg-tall.webp', 'lib/three.min.js', ...['data', 'brand', 'dances', 'songs', 'ranks', 'trophies', 'save', 'updates', 'loading', 'audio', 'mysongs', 'lines', 'cuts', 'caster', 'art', 'chair', 'sim', 'stage', 'match', 'course', 'explore', 'scenes', 'net', 'scores', 'week', 'road', 'friends', 'training', 'plan', 'locked', 'play', 'ui', 'home'].map(f => 'js/' + f + '.js')];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Pages, scripts and styles are always checked for a newer copy, so they never come from different versions.
  const live = /(\/|\.(html|js|css|webmanifest))$/.test(u.pathname) && !u.pathname.includes('/lib/');
  // One that breaks off halfway or comes back as an error is asked for once more, and then taken from the saved copy.
  const get = async () => { const r = await fetch(u.href, { cache: 'no-cache' }); if (r.status >= 500 || r.status === 429) throw r; await r.clone().arrayBuffer(); return r; };
  e.respondWith((live ? get().catch(get) : fetch(e.request)).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
