// Liste et version produites par preparer.py
const VERSION = "portique-2df53145290399";
const FICHIERS = [
  "./",
  "app.js?v=a42f4279678d",
  "data.js?v=f3c6868465bf",
  "manifest.webmanifest",
  "installation.png",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "img/aube.webp",
  "img/champs.webp",
  "img/cime.webp",
  "img/crepuscule.webp",
  "img/dunes.webp",
  "img/foret.webp",
  "img/gloire.webp",
  "img/merpale.webp",
  "img/monts.webp",
  "img/nuit.webp",
  "img/orage.webp",
  "img/phare.webp",
  "img/portique.webp",
  "img/temple.webp",
  "fonts/eb-garamond-latin-500-italic.woff2",
  "fonts/eb-garamond-latin-500-normal.woff2"
];

// Logique du cache
const urls = new Set(FICHIERS.map(f => new URL(f, self.registration.scope).href));
const accueil = self.registration.scope;

// Seuls les fichiers de l'application peuvent être conservés. Une redirection
// de connexion fait échouer la préparation sans remplacer la version installée.
async function installer() {
  const cache = await caches.open(VERSION);
  const requetes = Array.from(urls, url => new Request(url, {
    credentials: 'same-origin', cache: 'reload', redirect: 'error'
  }));
  await cache.addAll(requetes);
  const page = await cache.match(accueil, {ignoreVary: true});
  const html = page && await page.text();
  if (!html || !html.includes('id="vue-auj"') ||
      !FICHIERS.filter(f => f.includes('.js?')).every(f => html.includes('src="' + f + '"'))) {
    await caches.delete(VERSION);
    throw new Error('Accueil de Portique indisponible');
  }
  await self.skipWaiting();
}
self.addEventListener('install', e => e.waitUntil(installer()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const cles = await caches.keys();
  await Promise.all(cles.filter(c => c.startsWith('portique-') && c !== VERSION).map(c => caches.delete(c)));
  await self.clients.claim();
})()));

self.addEventListener('message', e => {
  if (!e.ports[0] || (e.data !== 'verifier' && e.data?.action !== 'verifier')) return;
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    const stock = new Set((await cache.keys()).map(r => r.url));
    const scripts = e.data.scripts || [];
    e.ports[0].postMessage([...urls, ...scripts].every(u => stock.has(u)));
  })());
});

// Au démarrage, revalider l'accueil. Les autres demandes de la page
// (vérification de mise à jour) consultent uniquement le réseau.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  u.hash = '';
  u.searchParams.delete('installer');
  if (!urls.has(u.href) || (u.href === accueil && req.mode !== 'navigate')) return;
  e.respondWith((async () => {
    if (u.href === accueil && req.mode === 'navigate') {
      try {
        const page = await fetch(req, { cache: 'no-cache' });
        if (page.status < 500) return page;
      } catch { /* coupure réseau */ }
    }
    const cache = await caches.open(VERSION);
    return await cache.match(u.href, {ignoreVary: true}) || fetch(req);
  })());
});
