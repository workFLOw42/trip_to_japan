/* Reise nach Japan – Service Worker (Offline-Cache)
   Zwei Caches:
   - CACHE (Code, klein): Version zaehlt tools/commit.ps1 bei jeder Aenderung am Spiel hoch. Bei einer
     neuen Version wird der Code frisch geholt – am HTTP-Cache des Browsers vorbei (GitHub Pages
     schickt max-age=600, sonst kaeme bis zu 10 min lang die alte Datei in den neuen Cache).
   - MODELLE (gross, > 100 MB *_glb.js): eigene Version, zaehlt nur hoch, wenn sich ein Modell
     aendert. So muss nicht bei jedem Update alles neu geladen werden. */
const CACHE   = 'reise-nach-japan-v142';
const MODELLE = 'reise-nach-japan-modelle-v20';

/* Kern-Dateien: sofort bei der Installation cachen. */
const CORE = [
  './',
  './index.html',
  './manifest.json',
  './samu_kopf.js',
  './story.js',
  './kulisse.js',
  './objekte.js',
  './haeuser.js',
  './spuren.js',
  './etappe1.js',
  './geist.js',
  './etappe2.js',
  './etappe3.js',
  './etappe4.js',
  './etappe4b.js',
  './etappe5.js',
  './etappe5b.js',
  './tiere.js',
  './begleiter.js',
  './aliens.js',
  './etappe6.js',
  './etappe6b.js',
  './etappe6c.js',
  './finale.js',
  './abspann.js',
  './strandfreunde.js',
  './statistik.js',
  './engine/engine.js',
  './engine/three.min.js',
  './engine/GLTFLoader.js',
  './engine/sounds.js',
  './engine/ambient.js',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png'
];
const istModell = (url) => /_(glb|snd)\.js$/.test(new URL(url).pathname);   // Modelle + grosse Sounds

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // cache:'reload' = am HTTP-Cache vorbei, wirklich die neue Datei vom Server
      .then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // nur die eigenen Caches: die anderen Spiele (Flugspiel, Das Geheimland) liegen unter derselben Adresse
      // (workflow42.github.io) und teilen sich den Speicher – deren Caches bleiben unangetastet
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('reise-nach-japan-') && k !== CACHE && k !== MODELLE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Cache-first mit Nachfuellen (Modelle in ihren eigenen Cache). */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const ziel = istModell(req.url) ? MODELLE : CACHE;
  event.respondWith(
    caches.open(ziel).then((c) => c.match(req, { ignoreSearch: true })).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(ziel).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => cached);
    })
  );
});
