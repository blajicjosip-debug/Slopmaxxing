// Minimal offline shell: network first, cache as fallback. Media is cached as it is used.
const CACHE = 'shorts-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
	if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
	e.respondWith(
		fetch(e.request)
			.then((r) => {
				if (r.ok && r.status === 200) caches.open(CACHE).then((c) => c.put(e.request, r.clone()));
				return r;
			})
			.catch(() => caches.match(e.request)),
	);
});
