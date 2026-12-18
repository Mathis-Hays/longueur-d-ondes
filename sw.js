/* Service worker de Longueur d'Ondes : jeu jouable hors ligne après une première visite.
   - Fichiers du site : réseau d'abord (toujours à jour en ligne), cache en secours.
   - Polices Google : cache, puis mise à jour en arrière-plan.
   Changer CACHE_VERSION purge les anciens caches (nom distinct de celui de Time's Up). */

const CACHE_VERSION = 'ondes-v9';
const CORE = [
    './', 'index.html', 'manifest.webmanifest',
    'css/style.css', 'socle/hub.js', 'socle/marque.js', 'socle/reglages.js',
    'js/data.js', 'js/game.js', 'js/mascots.js', 'js/feedback.js', 'js/fx.js', 'js/ui.js',
    'assets/logo.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/apple-touch-icon.png'
];
const CDN_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_VERSION)
            .then(cache => Promise.allSettled(CORE.map(url => cache.add(url))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k.startsWith('ondes-') && k !== CACHE_VERSION).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);
    if (url.origin === self.location.origin) event.respondWith(networkFirst(req));
    else if (CDN_HOSTS.includes(url.hostname)) event.respondWith(staleWhileRevalidate(req));
});

async function networkFirst(req) {
    const cache = await caches.open(CACHE_VERSION);
    try {
        const res = await fetch(req);
        if (res && res.ok) cache.put(req, res.clone());
        return res;
    } catch (err) {
        const hit = (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await cache.match('index.html') : null);
        if (hit) return hit;
        throw err;
    }
}

async function staleWhileRevalidate(req) {
    const cache = await caches.open(CACHE_VERSION);
    const hit = await cache.match(req);
    const network = fetch(req)
        .then(res => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; })
        .catch(() => hit);
    return hit || network;
}
