/* Reise nach Japan – Service Worker (Offline-Cache), gebaut wie im Flugspiel.
   CACHE zaehlt tools/commit.ps1 bei jeder Aenderung am Spiel hoch: eine neue sw.js ist fuer den Browser das Signal "Update".
   Jede Datei des Spiels liegt in DATEI_CACHE unter ihrem git-Blob-Hash (DATEIEN, beim Commit aus dem Index geschrieben:
   tools/ladeliste.ps1). Eine neue Version laedt nur, was sich geaendert hat; alles andere kommt aus dem Cache. Beim Herunterladen
   meldet der Worker der Seite die Bytes (Ladebalken), und gespeichert wird nur, was den erwarteten Hash hat (liefert das CDN kurz
   nach dem Push noch die alte Datei, wird sie nicht gemerkt).
   Das Flugspiel und die anderen Spiele liegen unter derselben Adresse (workflow42.github.io) und teilen sich den Speicher:
   aufgeraeumt werden nur Caches mit dem eigenen Praefix. */
const CACHE = 'reise-nach-japan-v145';
const DATEI_CACHE = 'reise-nach-japan-dateien';
const PRAEFIX = 'reise-nach-japan-';

// <DATEIEN>
const DATEIEN = {
  "abspann.js": ["32fdd57c9680ac76da8ec4349a51a46bb14a4795", 0],
  "alien_glb.js": ["d698e3262574e830e56d7552425e8f8798043828", 5299851],
  "aliens.js": ["0e6842d68c8c91b2a0165b945db738f9a7140439", 13616],
  "begleiter.js": ["cd5e4ae724aa62d13a7daab98d452281155ff7d2", 42821],
  "bellen_snd.js": ["d0851c6a673dc2cafffdad0da853e05302b2eb2f", 44145],
  "campfire_glb.js": ["12b8c6365287953a420b45f39347e7e83e03036c", 1233638],
  "engine/airbus_glb.js": ["86c24c7c2c0139356e3c2ff6f2e37d356b0f061e", 604446],
  "engine/alphajet_glb.js": ["78e75d64c22e2ec6923241314d6dd33e56cbeb53", 1379439],
  "engine/ambient.js": ["033a24683df29a72df188f99f5356565ce7d83bc", 2123124],
  "engine/asteroid_glb.js": ["736cb3627bfe49103f47895c3653ef203e613e6e", 2051416],
  "engine/boat_glb.js": ["ae8bbbf05c17df2baf0f4997339ac0eb778c7f86", 31953424],
  "engine/canadair_glb.js": ["6ab5b6e142e05c5a5a1da7cb74cff8635cad5469", 6908560],
  "engine/chute2_glb.js": ["71143ba6f5417aedcef20afdf743e763e860ba71", 454653],
  "engine/container_glb.js": ["21e55fab3103f922e5e29794c1370c361ec6041c", 1415870],
  "engine/crater_glb.js": ["18ae76bcca877197248ce0327e1c03ec615c5ea5", 1845742],
  "engine/cruise_glb.js": ["ebcf70c58a28001b36bda49e8580a5aa166bf27c", 514015],
  "engine/destroyer_glb.js": ["fadd13aeeefd328d21380b930fa84f005962ba5c", 2139729],
  "engine/dinghy_glb.js": ["ac9b261c8a3150565829c86bb29d33d2c5d8fcdd", 930851],
  "engine/earth_glb.js": ["d6e299d758a3e7954923289ec56dc6e65f30e733", 301301],
  "engine/empty_glb.js": ["6885d09f4a1b58baf58779cd7bcde95fcd7931dd", 2388314],
  "engine/engine.js": ["66ac3a8958a2460110ebdb7e6ef48a3213d32453", 991470],
  "engine/enterprise_glb.js": ["0b5f8c7420a8146f60cf2df2163bef71ef23921c", 2049178],
  "engine/falcon_glb.js": ["5b6b6de922592d6b314245178d28c9e2c81dbecf", 816121],
  "engine/firetruck_glb.js": ["433a60f069fd291416a65dbe2ad6aa08089bd734", 230465],
  "engine/forelle_glb.js": ["9d69ffb31b92729f0513e66925e8450e7de04883", 702959],
  "engine/GLTFLoader.js": ["cfa518ede1b0893f1da14347d78fcd19355f3686", 96550],
  "engine/iss_glb.js": ["f227694a9928ca9f9bc74434dff15f1cf3c81a4b", 3123667],
  "engine/liberty_glb.js": ["3a49e77393a14a1b247a577c1c2f18dfead45a38", 2309716],
  "engine/mars_glb.js": ["aa75639163ac9e3346ddd49202cc3bf3ae63fce3", 275604],
  "engine/marsground_glb.js": ["88c1389cea69a2adfee3cb16371fb1363e532e60", 3309178],
  "engine/milkyway_glb.js": ["0888983d8192d6032c7a1b74003ea100cf55d5a7", 455351],
  "engine/moon_glb.js": ["2e0b42385adde9da98517ba244f809343c4213e0", 289068],
  "engine/moonbase_glb.js": ["53301e3a3bebfad23c569cfd894a90c797626621", 3706456],
  "engine/mustang_glb.js": ["f457b6221336dc0ad664dd6c7996a1a3796c0a06", 4099475],
  "engine/orca_glb.js": ["a644d90d4f55b5329374afd22cade8a461508cfd", 660388],
  "engine/pad_glb.js": ["d68009cdac206f09fbd95f8896d660fb9ef936ad", 322406],
  "engine/razor_glb.js": ["81fbe10d17a29198c9ba0f7c00641b5a15185190", 1268817],
  "engine/robbe_glb.js": ["0a8ca8f0437ae4833747188415c79bc429cc1d5b", 1076241],
  "engine/rochen_glb.js": ["6365590e25506efa69453d5cd5eb980012740d70", 507357],
  "engine/rocket_glb.js": ["263aaeebc0ceec8446ddfed7d0f171023d61575a", 1553225],
  "engine/seeloewe_glb.js": ["1f6d007de3d542cf4467b879ed2c8ac97ebdc572", 1616276],
  "engine/serenity_glb.js": ["6550faa5ca9f2197e28b5df1fc8d658dd3610d78", 3047892],
  "engine/shuttle_glb.js": ["c05425630d7a8179bd1c22feae3a39ae66bd8498", 829319],
  "engine/sounds.js": ["9a01e0f7bdded51d9199453f059f834d5ce6defb", 654525],
  "engine/stars_glb.js": ["31ece4083c868b492e6e6776fb71ce3445f03da5", 127141],
  "engine/submarine_glb.js": ["0b96c516936c911897a6cb7c5b3ed776ad0d45c4", 5244944],
  "engine/sun_glb.js": ["03e11ec92616f9afaaf5224d9b3929a2b29d7659", 988207],
  "engine/three.min.js": ["b14f47c0908bab15e890b468d53bb07db0be3a18", 603445],
  "engine/transall_glb.js": ["efe7587ca7f08a078faf50e31166504e3c443c53", 3948064],
  "engine/xwing_alt_glb.js": ["0064d1f4adba8980cb1f61cc1c33d114ec89bdaa", 2407553],
  "engine/xwing_glb.js": ["6c71dcebcf42f23b5cf0ee74f59e65c972513175", 10296805],
  "etappe1.js": ["d10f439c397b79782c17c620cd552168a38856e7", 11885],
  "etappe2.js": ["facedeb31a86187a7a02366311a7b6add53e3521", 41076],
  "etappe3.js": ["21ecf796679de2b686ebceed8d0404bff7446cb3", 71765],
  "etappe4.js": ["92dc169a5e17d0adc603469114d9d9636101ac9d", 61529],
  "etappe4b.js": ["0b947cc3bcd46384b8975de354fcdd797bf35b6d", 38441],
  "etappe5.js": ["1043b73c088c97100669d0a411eaf657be28dd50", 42730],
  "etappe5b.js": ["6c57ba755b69ea6b35ecaf4d3cd9ba96701b679d", 32088],
  "etappe6.js": ["e889405264ed8a60be1bbe2f6f4ee2842278b32c", 54843],
  "etappe6b.js": ["82b6d0586af1d68a14a6429a359b3bdbdd6de0f2", 47059],
  "etappe6c.js": ["e8b67b60b2942c3bec7fe69b2008d85691953557", 31123],
  "finale.js": ["89cf945a13cb6e0fdb2f9a4a0eb2cb2ae54ed781", 144858],
  "finale_snd.js": ["92b75c3711ecd6018fc26c919bcdcaa0dc09a6a9", 711871],
  "flucht_glb.js": ["57cb82f8506c98bb8ec7415b6802eb3f400ed882", 2614622],
  "fluss_snd.js": ["f87d21add87274fb6e94304c8b32b34c75139b32", 6604967],
  "fuchsi_glb.js": ["62436e5bd6d018d3c8ac2f95b3c27a1fd8f39e6d", 3772950],
  "fuji_glb.js": ["d63e24e09fd2cb4ad75101d16671c88c7a496aee", 89478],
  "geist.js": ["404a9b36b60c5e67668a827216e3a79771e31d4b", 7914],
  "geist_glb.js": ["a27de6605effef806acb6bc859746f7027d7a399", 1360760],
  "geist_snd.js": ["e410a0b74027d081ee0c7c0c96b67388e6191a22", 134967],
  "godzilla_glb.js": ["567722d3db6bc29431b59f0b5d758430ef1a86f6", 3940639],
  "haeuser.js": ["cb7d613b3adc9b187837a5b21dab767f72b8be8b", 26607],
  "hafen_glb.js": ["2808361102da313c90962c9776f4cbe6c11c3707", 4527477],
  "hund_glb.js": ["fa876c0d3de16e8623914dd9ffe13e9230904a48", 5821369],
  "index.html": ["1f7edb3e716d6ee9ec2e31a9606639a64e1624af", 24281],
  "joshi_glb.js": ["d4ce5e2de79dd3a3a3e06d41ce1be2c9ac20c8d8", 4538365],
  "kamel_glb.js": ["c06c94f83baee2d8a40af043317f9da4a90ac4cc", 2302739],
  "krokodil_glb.js": ["9e56d1a380f3dfb105447f69f6ad25baeea03ba8", 10737872],
  "kulisse.js": ["f6aae8a13f8506c67f1b2d4b00536233806c696b", 4198],
  "ladeliste.js": ["453f99201d1147f4473cc0eac8e2f473e8279778", 2757],
  "meeresschildkroete_glb.js": ["f0399c583e17e85eabedb9898a0fc1ce94235a6f", 2001563],
  "moewe_glb.js": ["e9f76389388606ab18282b492f89f9e165cb0d34", 2770115],
  "musik_snd.js": ["21793c608fda2b3bc3c7582ae8b54fabac9f6dea", 16890556],
  "objekte.js": ["bd90f97ea0b9ff2851021cf2e110ac4680a11c3f", 32392],
  "panda_glb.js": ["db07e631b218bf9edb556b4d2ce5cb15d1a6364b", 528365],
  "samu_glb.js": ["248008574a8faaabb2e222b8a1b287f99766bb7b", 9444292],
  "samu_kopf.js": ["9b6eb01c439add538b032eb7edec784a57562fbe", 52227],
  "samurai_glb.js": ["b057772f394151c9693bc3789f6df108eb93c98e", 4661083],
  "schritte_snd.js": ["27e396325e973bb662c761781bbce59fe13b0bed", 140809],
  "shiba_glb.js": ["1c9a98fa4395c9a0d8880de77fcf2653eea40dca", 1670637],
  "skate.js": ["924f9f3bbd4301ee2a63a756b59a51d230c31867", 15205],
  "skate_glb.js": ["dab734c094c7cf8b1a1d532f1506d9841fe5a20e", 133628],
  "snowboard_glb.js": ["e18778ebe600a8e63d9ffcc566c669846cfd6bf4", 2841995],
  "spuren.js": ["0e098a16326d1bff118bed189b33de48ed4846b0", 14866],
  "statistik.js": ["0233a55d64cbbbf21d662488dcf34e86ec988425", 8381],
  "story.js": ["280c2bbd4c245eb17dd09f48cba3d819c5a52bd0", 239757],
  "strandfreunde.js": ["e62f5b3550aca7d69bff7030106fbab6d5280e90", 44867],
  "surfboard_glb.js": ["41bf32ae91ebe9523133c9125e631174ba966a3f", 951295],
  "tanz_snd.js": ["abfd2c920b702a3dad8ad02f21aa7cff0f7740c9", 1650846],
  "tiere.js": ["9a33c62690192e808af3ae7f597b0f6b8a2bae1e", 37843],
  "wolf_glb.js": ["aafe6db1f871334577aabb388d713046e66de647", 1822373],
  "wueste_snd.js": ["7bb8f46224033c742bef84ffc1c503bccb571510", 3332790],
  "zug_glb.js": ["debad7b5bc1213a0b6a2e02b6d77c94784589423", 3512390],
  "zug_snd.js": ["fb3f065a7123300f0ae4855fbe3a6fe3cb3e0faf", 705945],
};
// </DATEIEN>

/* Kleinkram ausserhalb der Liste (Manifest, Symbole): je Version neu */
const REST = ['./manifest.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
const BASIS = new URL('./', self.location).href;

const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
async function blobHash(daten){                      // wie git hash-object: sha1("blob <n>\0" + Inhalt)
  const kopf = new TextEncoder().encode('blob ' + daten.byteLength + '\0'), alles = new Uint8Array(kopf.length + daten.byteLength);
  alles.set(kopf, 0); alles.set(new Uint8Array(daten), kopf.length);
  return hex(await crypto.subtle.digest('SHA-1', alles));
}
// Kopfzeilen fuer die eigene Antwort: ohne Kompression/Laenge (der Inhalt ist schon entpackt)
function kopf(h){ const k = new Headers(h); k.delete('content-encoding'); k.delete('content-length'); return k; }
const adresse = (name) => new URL('./' + name, self.location).href;
const schluessel = (name) => adresse(name) + '?h=' + DATEIEN[name][0];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(REST)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const dc = await caches.open(DATEI_CACHE);
    // Alte eigene Caches (Versions- und Modell-Cache, dort lag alles unter der Adresse): was unveraendert ist, einmal uebernehmen
    // (Hash geprueft), dann loeschen. Fremde Caches (andere Spiele) bleiben unangetastet.
    for(const k of await caches.keys()){
      if(k === DATEI_CACHE || k === CACHE || !k.startsWith(PRAEFIX)) continue;
      const alt = await caches.open(k);
      for(const n of Object.keys(DATEIEN)){
        try {
          const key = schluessel(n); if(await dc.match(key)) continue;
          let r = await alt.match(adresse(n), { ignoreSearch: true });
          if(!r && n === 'index.html') r = await alt.match(BASIS, { ignoreSearch: true });
          if(!r) continue;
          const buf = await r.arrayBuffer();
          if(buf.byteLength === DATEIEN[n][1] && await blobHash(buf) === DATEIEN[n][0]) await dc.put(key, new Response(buf, { headers: kopf(r.headers) }));
        } catch(e){}
      }
      await caches.delete(k);
    }
    const gueltig = new Set(Object.keys(DATEIEN).map(schluessel));     // nicht mehr gebrauchte Staende weg
    for(const r of await dc.keys()) if(!gueltig.has(r.url)) await dc.delete(r);
    await self.clients.claim();
  })());
});

function melde(cid, name, geladen, gesamt){
  if(!cid) return;
  self.clients.get(cid).then((c) => { if(c) c.postMessage({ fs: 'laden', name, geladen, gesamt }); }).catch(() => {});
}

async function datei(name, cid){
  const [hash, groesse] = DATEIEN[name], key = schluessel(name), dc = await caches.open(DATEI_CACHE);
  const da = await dc.match(key);
  if(da){ melde(cid, name, groesse, groesse); return da; }
  let res;
  try { res = await fetch(adresse(name), { cache: 'no-cache' }); }
  catch(e){ const alt = await dc.match(adresse(name), { ignoreSearch: true }); if(alt) return alt; throw e; }   // offline: irgendein Stand
  if(!res.ok || !res.body) return res;
  // Durchreichen und dabei zaehlen; die Stuecke sammeln und erst mit passendem Hash speichern
  const leser = res.body.getReader(), teile = []; let n = 0, gemeldet = 0;
  const strom = new ReadableStream({
    async pull(ctl){
      const { done, value } = await leser.read();
      if(done){
        ctl.close(); melde(cid, name, groesse, groesse);
        try {
          const buf = new Uint8Array(n); let o = 0; for(const t of teile){ buf.set(t, o); o += t.length; }
          if(await blobHash(buf.buffer) === hash) await dc.put(key, new Response(buf, { headers: kopf(res.headers) }));
        } catch(e){}
        return;
      }
      teile.push(value); n += value.length; ctl.enqueue(value);
      if(n - gemeldet > 262144){ gemeldet = n; melde(cid, name, n, groesse); }
    },
    cancel(){ leser.cancel(); }
  });
  return new Response(strom, { status: res.status, statusText: res.statusText, headers: kopf(res.headers) });
}

// Nachfuellen (die Seite schickt {fs:'fuellen'} nach dem Laden): beim allerersten Besuch steuert der Service Worker die Seite noch nicht,
// die Dateien kamen also am Cache vorbei. Was fehlt, holt er hier nach – mit force-cache zuerst aus dem Browser-Cache, in dem die
// gerade geladenen Dateien noch liegen, sonst aus dem Netz. Eine Datei nach der anderen, nur mit passendem Hash.
let fuelltGerade = null;
function fuellen(){
  if(fuelltGerade) return fuelltGerade;
  fuelltGerade = (async () => {
    const dc = await caches.open(DATEI_CACHE);
    for(const name of Object.keys(DATEIEN)){
      const [hash, groesse] = DATEIEN[name], key = schluessel(name);
      try {
        if(await dc.match(key)) continue;
        const r = await fetch(adresse(name), { cache: 'force-cache' }); if(!r.ok) continue;
        const buf = await r.arrayBuffer();
        if(buf.byteLength === groesse && await blobHash(buf) === hash) await dc.put(key, new Response(buf, { headers: kopf(r.headers) }));
      } catch(e){}
    }
  })().finally(() => { fuelltGerade = null; });
  return fuelltGerade;
}
self.addEventListener('message', (event) => { if(event.data && event.data.fs === 'fuellen') event.waitUntil(fuellen()); });

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin || !url.href.startsWith(BASIS)) return;
  const name = decodeURIComponent(url.pathname.slice(new URL(BASIS).pathname.length)) || 'index.html';
  if(DATEIEN[name] && !url.search){ event.respondWith(datei(name, event.clientId || event.resultingClientId)); return; }
  event.respondWith(
    caches.open(CACHE).then((c) => c.match(req)).then((cached) => cached || fetch(req).then((res) => {
      if(res && res.ok && res.type === 'basic'){ const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })).catch(() => caches.open(CACHE).then((c) => c.match(req)))
  );
});
