/* Ce jeu a déménagé dans Hays Game : https://ludotheque-six.vercel.app/longueur-d-ondes/
   Ce service worker remplace l'ancien : il vide les caches, se désinstalle et emmène les pages ouvertes à la nouvelle adresse. */
const NEW = 'https://ludotheque-six.vercel.app/longueur-d-ondes';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
  await self.registration.unregister();
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(NEW + new URL(c.url).pathname).catch(() => {});
})()));
