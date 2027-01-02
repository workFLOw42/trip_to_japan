// Trip to Japan – Spiellogik. Haengt sich per Wrapper in die unveraenderte Flugspiel-Engine
// (engine/engine.js) ein. Ladeordnung: samu_glb.js -> story.js -> engine/engine.js.
// Die Engine ruft am Ende ihres Boot-Blocks zwei Hooks auf (eingefuegt von tools/build_engine.ps1):
//   STORY_HOOK  – bevor Inseln und Startplatz berechnet werden: hier werden Funktionen ersetzt.
//   STORY_START – vor dem ersten Bild: hier wird die Startszene aufgebaut.
// Wichtig: story.js laeuft VOR der Engine. Engine-Funktionen und let/const-Globals (state, eva,
// locale, ...) gibt es erst ab STORY_HOOK – auf Top-Level hier also nichts davon anfassen.
(function(){
'use strict';

const story = window.STORY = {
  etappe: 1,
  tage: 0,          // vergangene Tage (6 Wochen = 42 Tage Budget)
};

// ---- Neue Version erkennen (Service Worker) --------------------------------------------------
// Der Browser fragt sw.js am HTTP-Cache vorbei ab (updateViaCache 'none'), beim Start und dann jede
// Minute. Liegt eine neue Version bereit, laedt die Seite am Startbildschirm sofort neu; mitten im
// Spiel nur ein Hinweis – ein laufendes Spiel wird nicht abgebrochen.
let neueVersion = false;
// Update im Hintergrund (Live-Wunsch 26.10.2026: "das Flugspiel zieht sich die Aenderungen beim Start selber"): solange die
// neue Version laedt, steht im Startmenue ein Hinweis und Starten wartet (story.updateLaedt) – ist sie da, laedt die Seite neu
// (controllerchange). Haengt es, geht es nach 30 s trotzdem los.
let ladeT = 0;
function updateBeobachten(w){
  if(!w || !navigator.serviceWorker.controller) return;           // erste Installation: kein Update
  story.updateLaedt = true; clearTimeout(ladeT); ladeT = setTimeout(updateFertig, 30000);
  if(!story.gestartet) zeigeLadeHinweis();
  w.addEventListener('statechange', () => { if(w.state === 'redundant') updateFertig(); });   // fehlgeschlagen: weiter mit der alten
}
function updateFertig(){ story.updateLaedt = false; const el = document.getElementById('updatelaedt'); if(el) el.remove(); }
function zeigeLadeHinweis(){
  if(document.getElementById('updatelaedt')) return;
  const el = document.createElement('div'); el.id = 'updatelaedt';
  el.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);padding:8px 18px;border-radius:10px;'
    + 'background:rgba(0,0,0,.6);color:#fff;font:600 16px system-ui,sans-serif;z-index:60;pointer-events:none;';
  el.textContent = 'Neue Version wird geladen …';
  document.body.appendChild(el);
}
function versionNeuLaden(){
  if(story.gestartet){ zeigeUpdateHinweis(); return; }
  location.reload();
}
function zeigeUpdateHinweis(){
  if(document.getElementById('updatehinweis')) return;
  const el = document.createElement('div'); el.id = 'updatehinweis';
  el.style.cssText = 'position:absolute;right:16px;bottom:40px;padding:6px 12px;border-radius:8px;'
    + 'background:rgba(0,0,0,.55);color:#cfe;font:13px system-ui,sans-serif;z-index:40;pointer-events:none;';
  el.textContent = 'Neue Version bereit – wird beim nächsten Start geladen';
  document.body.appendChild(el);
}
if('serviceWorker' in navigator){
  window.addEventListener('load', () => {
    // Erste Installation: der SW uebernimmt die Seite per clients.claim() – das ist kein Update.
    // Jede weitere Uebernahme schon.
    let warSchonGesteuert = !!navigator.serviceWorker.controller;
    // dauerhafter Speicher: sonst darf der Browser bei knappem Platz alle Caches der Adresse loeschen (dann laedt alles neu)
    if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    navigator.serviceWorker.ready.then((reg) => { if(reg.active) reg.active.postMessage({ fs: 'fuellen' }); });   // fehlende Dateien nachfuellen (sw.js)
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      updateBeobachten(reg.installing || reg.waiting);             // die Registrierung prueft beim Laden selbst – laeuft es schon?
      reg.addEventListener('updatefound', () => updateBeobachten(reg.installing));
      setInterval(() => reg.update().catch(() => {}), 60000);
      // App aus dem Hintergrund geholt (Tablet/Handy: kein echter Neustart, kein load): gleich pruefen, nicht erst nach einer Minute
      document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch((e) => console.warn('Service Worker:', e));
    // ein neuer SW hat die Seite uebernommen -> neue Version ist aktiv
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if(!warSchonGesteuert){ warSchonGesteuert = true; return; }   // erste Installation: nicht neu laden
      if(neueVersion) return;
      neueVersion = true;
      versionNeuLaden();
    });
  });
}

// ---- Highscores (bleiben im Browser, am Datei-Cache vorbei) ----------------------------------
// VORBEREITUNG – im Spiel noch nirgends angezeigt oder erwaehnt. Erst wenn das Spiel fertig ist,
// kommt eine Anzeige dazu, und zwar nur fuer das, was der Spieler schon kennt: wer zum ersten Mal
// spielt, soll nicht wissen, dass es eine Startsequenz gibt (und von der mit Kurzschluss erst, wenn
// er so weit war). Dafuer merkt story.gesehen(name), was schon einmal vorkam.
// localStorage gehoert zur Seite, nicht zum Service-Worker-Cache: es ueberlebt jedes Update und
// funktioniert offline (gilt pro Geraet/Browser). Gespeichert wird jeweils die beste Zeit.
const HS_KEY = 'reise-nach-japan-highscores';
function highscores(){
  try { return JSON.parse(localStorage.getItem(HS_KEY)) || {}; } catch(e){ return {}; }
}
// neueZeit(name, sekunden) -> true, wenn neuer Rekord
story.neueZeit = (n, s) => neueZeit(n, s);
function neueZeit(name, s){
  const hs = highscores();
  const alt = hs[name];
  if(alt !== undefined && alt <= s) return false;
  hs[name] = Math.round(s * 100) / 100;
  try { localStorage.setItem(HS_KEY, JSON.stringify(hs)); } catch(e){ return false; }
  return true;
}
story.highscores = highscores;
const GESEHEN_KEY = 'reise-nach-japan-gesehen';
function gesehen(name){
  try {
    const g = JSON.parse(localStorage.getItem(GESEHEN_KEY)) || {};
    if(!g[name]){ g[name] = Date.now(); localStorage.setItem(GESEHEN_KEY, JSON.stringify(g)); }
  } catch(e){}
}
story.gesehen = gesehen;
story.wasGesehen = () => { try { return JSON.parse(localStorage.getItem(GESEHEN_KEY)) || {}; } catch(e){ return {}; } };

// ---- Welt fuer Etappe 1 ----------------------------------------------------------------------
// Nur die Startinsel. Keine Flugzeugtraeger. Der X-Wing parkt am Strand neben dem U-Boot
// (statt im Todesstern-Hangar zu starten, so gewuenscht).
function hookWelt(){
  wantHangarStart = false;

  const islandOrig = _islandInfoCalc;
  _islandInfoCalc = function(cx, cz){
    if(cx !== 0 || cz !== 0) return null;
    return islandOrig(cx, cz);
  };
  carrierInfo = function(){ return null; };
  // Auf der Startinsel stehen in Etappe 1 nur X-Wing und U-Boot zur Wahl: kein Vorfeld mit
  // Flugzeugen, kein Feuerwehrboot. Das Jetpack gibt es im ganzen Spiel nicht (Y ins Leere tut nichts).
  _parkLocalCalc = function(){ return null; };
  // Kein Steg (Hafen-Modell) an den Inseln: Modell nicht laden, Kollision aus (harborHeight < 0).
  // harborLocal bleibt – daran haengen nur noch Freiflaechen-Pruefungen fuer andere Bauten.
  preloadHarbor = function(){};
  harborHeight = -10;
  // Im All bleiben ISS, Todesstern und Sternenzerstoerer als Objekte, gelandet wird dort aber nicht:
  // alle Anflugstellen pruefen den Rueckgabewert und fliegen bei false einfach weiter.
  enterHangar = function(){ return false; };
  preloadHangar = function(){};          // ohne Hangar-Innenraum faellt auch der Reset dorthin weg
  // Keine zufaelligen Brandherde (Absturz-Feuer auf dem Wasser bleiben)
  hookFeuer();
  harborSubNear = function(){ return imRing() ? { cx: 0, cz: 0 } : null; };
  harborBoatLocal = function(){ return null; };     // Loeschboot am Strand: weder Modell noch Einstieg
  evaStartJet = function(){};
  // Ohne Traeger braucht es auch das Traeger-Modell nicht. Sein Lade-Callback ruft ausserdem
  // placeAtStart auf, das Samu (EVA) wieder einsammeln wuerde.
  preloadFord = function(){};
  _islandCache.clear(); _subBerthCache.clear(); _xwpCache.clear(); _parkCache.clear();
  hookWracks();

  // Startplatz des X-Wings = Strand. Gilt auch fuer jeden Reset (R, Absturz) und fuer den
  // nachtraeglichen placeAtStart, den die Engine nach dem Laden des Traeger-Modells macht.
  const findStartOrig = findStart;
  findStart = function(name){
    if(name === 'XWing' && story.etappe === 1){
      const p = story.xwingPlatz || (story.xwingPlatz = xwingStrandPlatz());
      return { x: p.x, y: ISLAND_Y, z: p.z, yaw: p.yaw };
    }
    return findStartOrig(name);
  };
}

// ---- Wracks fuer den U-Boot-Weg --------------------------------------------------------------
// Genau fuenf echte Wracks, keine kleinen: 2x Segler, 3x Liberty. Im Ring 700-1500 m um die
// Startinsel (dort ist es ueberall > 80 m tief), gleiche Typen nicht nebeneinander. Die Bucht vor
// dem U-Boot-Liegeplatz bleibt frei, damit man nicht beim Ablegen schon darauf stoesst.
// Winkel relativ zum Liegeplatz, Abstand von der Inselmitte.
const WRACKS = [
  { key: 'liberty', a:  1.2, r: 1150 },
  { key: 'sail',    a:  2.4, r:  900 },
  { key: 'liberty', a:  3.4, r: 1400 },
  { key: 'sail',    a:  4.3, r: 1100 },
  { key: 'liberty', a:  5.3, r:  800 },
];
story.wracks = [];
function hookWracks(){
  const info0 = () => islandInfo(0, 0);
  const proZelle = new Map();
  let fertig = false;
  function berechnen(){
    if(fertig) return;
    fertig = true;
    const info = info0(), bl = harborSubLocal(0, 0);
    const a0 = bl ? Math.atan2(bl.z, bl.x) : 0;
    // Festland (etappe1.js): Kueste bei x = -60, Meer nur im Westen -> Wracks im Faecher um -x (Winkel -70..+70 Grad)
    const fest = story.e1 && story.etappe === 1, FW = [-1.2, -0.6, 0, 0.6, 1.2];
    WRACKS.forEach((w, i) => {
      const a = fest ? Math.PI + FW[i] : a0 + w.a;
      const wx = info.wx + Math.cos(a) * w.r, wz = info.wz + Math.sin(a) * w.r;
      const y = seabedY(wx, wz);
      const rot = cellRnd(i, 7, 4) * Math.PI * 2;
      const def = SHIP_TYPES.find(d => d.key === w.key);
      const len = def ? def.len : 100;
      const wi = { wx, wz, y, key: w.key, gross: true, len, rot,
                   roll: (0.5 + cellRnd(i, 7, 5) * 0.5) * (i % 2 ? -1 : 1),
                   pitch: wreckPitch(wx, wz, rot, len, w.key), nr: i };
      const k = Math.round(wx / CELL) + ',' + Math.round(wz / CELL);
      if(!proZelle.has(k)) proZelle.set(k, []);
      proZelle.get(k).push(wi);
      story.wracks.push(wi);
    });
  }
  _wreckInfosCalc = function(cx, cz){
    if(story.etappe !== 1) return [];
    berechnen();
    return proZelle.get(cx + ',' + cz) || [];
  };
  _wreckCache.clear();
}

// ---- Keine Brandherde ----------------------------------------------------------------------
// Die zufaelligen Braende (spawnFire, fuer Canadair / Feuerwehrboot) entfallen. Feuer auf dem
// Wasser gibt es weiterhin, wenn ein Flugzeug abstuerzt – das laeuft ueber aiCrash, nicht hier.
function hookFeuer(){
  spawnFire = function(){ return false; };
  // Auch die KI-Canadairs legen keine Brandherde mehr (sie suchten sich eine Insel – ohne andere
  // Inseln die Startinsel). Ohne Ziel fliegen sie Wegpunkte ab.
  aiFindFireIsland = function(){ return null; };
}

// Parkplatz des X-Wings: auf dem Land knapp vor dem Sand, XWING_NEBEN m entlang des Ufers neben
// dem U-Boot-Einstieg (Ring). Nah genug, dass man beide zusammen sieht, aber nicht in einer
// Sichtachse hintereinander (beide stehen am Ufer). Gesucht wird, bis kein Gebaeude im Weg steht.
const XWING_NEBEN = 70;      // m
function xwingStrandPlatz(){
  if(story.e1xwingPlatz) return story.e1xwingPlatz();      // Festland (etappe1.js): fester Parkplatz am Strand
  const info = islandInfo(0, 0);
  const rg = ubootRingPlatz();
  const a0 = rg ? Math.atan2(rg.z - info.wz, rg.x - info.wx) : -Math.PI/2;
  const rr = rg ? Math.hypot(rg.x - info.wx, rg.z - info.wz) : info.radius * 0.9;
  const da = XWING_NEBEN / rr;                                // Winkel fuer ~70 m Bogen
  for(let s = 0; s <= 24; s++){
    for(const v of (s === 0 ? [0] : [1, -1])){
      const a = a0 + da + v * s * 0.02;
      for(const f of [1.0, 0.95, 0.9, 0.85]){
        const x = info.wx + Math.cos(a) * rr * f;
        const z = info.wz + Math.sin(a) * rr * f;
        if(!isOnLand(x, z)) continue;
        if(hitsBuilding(x, ISLAND_Y + 2, z, false)) continue;
        // Nase zum Wasser (radial nach aussen): Gesicht -Z  ->  yaw = atan2(-dx, -dz)
        return { x, z, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)) };
      }
    }
  }
  return { x: info.wx, z: info.wz + 110, yaw: 0 };   // Notfall: Landebahn
}

// ---- U-Boot-Einstieg am Strand ---------------------------------------------------------------
// Das U-Boot liegt draussen im Wasser. Statt hinzuschwimmen (oder mit dem Schlauchboot zu fahren)
// steigt man an einem leuchtenden Ring am Strand direkt davor ein: im Ring Y = im U-Boot.
const RING_R = 6;            // m Radius des Einstiegsrings
function ubootRingPlatz(){
  const r5 = story.ringPlatzE5 && story.ringPlatzE5();   // Etappe 5: Ring am lila Punkt (etappe5.js), nicht cachen
  if(r5) return { x: r5.x, z: r5.z, nx: 0, nz: 1 };
  if(story.ring) return story.ring;
  if(story.e1ringPlatz && story.etappe === 1) return (story.ring = story.e1ringPlatz());   // Festland (etappe1.js)
  const info = islandInfo(0, 0), bl = harborSubLocal(0, 0);
  if(!info || !bl) return null;
  const sx = info.wx + bl.x, sz = info.wz + bl.z;
  let dx = info.wx - sx, dz = info.wz - sz; const n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
  // vom U-Boot Richtung Inselmitte: der erste Punkt auf festem Land (Gras), dann noch ein Stueck
  // weiter. Auf dem Sand hebt die Welle den Boden bis 1,6 m an (evaFootY) und ueberspuelte den Ring.
  for(let s = 0; s < n; s += 2){
    const x = sx + dx * s, z = sz + dz * s;
    if(isOnLand(x, z)){
      const x2 = x + dx * (RING_R + 3), z2 = z + dz * (RING_R + 3);
      return (story.ring = { x: x2, z: z2, nx: -dx, nz: -dz });   // n = Richtung zum U-Boot
    }
  }
  return null;
}
story.ubootRingPlatz = () => ubootRingPlatz();
function imRing(){
  const r = ubootRingPlatz();
  if(!eva || !r) return false;
  return Math.hypot(eva.group.position.x - r.x, eva.group.position.z - r.z) < RING_R;
}
// Objekt aus seiner Szene nehmen und Geometrie, Material und Texturen freigeben (R14). Nur fuer
// Story-eigene Objekte – Engine-Modelle teilen Materialien, die duerfen nicht weg.
function entsorgen(obj){
  if(!obj) return;
  if(obj.parent) obj.parent.remove(obj);
  obj.traverse(o => {
    if(o.geometry) o.geometry.dispose();
    // seit 25.12.2026 (Messung C:\tmp\sfg\leck): ALLE Texturen eines Materials (normalMap, emissiveMap ... – vorher nur map,
    // nach E2 blieben 70-90 MB Grafikspeicher liegen) und die Knochen-Texturen der animierten Figuren (Skelette)
    if(o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
    const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    for(const m of mats){ for(const k of Object.keys(m)){ const v = m[k]; if(v && v.isTexture) v.dispose(); } m.dispose(); }
  });
}
story.entsorgen = entsorgen;

// ---- Welten ----------------------------------------------------------------------------------
// Jede Etappe baut ihre Kulisse in EINE eigene Gruppe (story.welt(n)), nie direkt in die Szene. Die
// Story-Objekte stehen in Weltkoordinaten, und Mond und Mars nutzen denselben Raum – ohne Container
// musste jedes Objekt selbst ans Ausblenden denken, und wer es vergass, schwebte auf dem Mond
// (Schule, Wuestenfelsen). Jetzt gilt EINE Regel, zentral in weltenSichtbar():
//   sichtbar ist nur die Welt der aktuellen Etappe, und nur auf der Erde.
// Beim Etappenwechsel wird die alte Welt komplett entsorgt (weltEntsorgen).
// Global (ohne Welt) bleibt nur, was ueber alle Etappen gilt: Samu, Warp-Sterne, Ziel-Stein auf
// Mond/Mars (der gehoert zu deren Locale, siehe marsUpdate).
const welten = new Map();
function welt(n){
  if(!welten.has(n)){
    const g = new THREE.Group(); g.name = 'welt' + n;
    scene.add(g); welten.set(n, g);                           // global-ok: Welt-Wurzel
  }
  return welten.get(n);
}
function weltenSichtbar(){
  for(const [n, g] of welten) g.visible = n === story.etappe && locale === 'earth';
}
// Ganze Welt freigeben. Engine-Objekte darin (Kisten, Kulissenmodelle mit geteilten Materialien)
// haben userData.fremd: die werden nur abgehaengt, nicht freigegeben.
function weltEntsorgen(n){
  const g = welten.get(n);
  if(!g) return;
  for(const o of [...g.children]) o.userData.fremd ? g.remove(o) : entsorgen(o);
  scene.remove(g); welten.delete(n);
}
story.welt = welt;
story.weltEntsorgen = weltEntsorgen;
let ringMesh = null;
function updateRing(zeigen){
  const r = ubootRingPlatz();
  if(!r) return;
  if(!ringMesh){
    ringMesh = new THREE.Mesh(new THREE.RingGeometry(RING_R - 0.7, RING_R, 48),
      new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8,
        side: THREE.DoubleSide, depthWrite: false }));
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.renderOrder = 996;
    welt(1).add(ringMesh);
  }
  ringMesh.visible = zeigen;
  if(!zeigen) return;
  ringMesh.position.set(r.x, ISLAND_Y + 0.06, r.z);
  const t = performance.now() / 1000;
  ringMesh.material.opacity = 0.55 + 0.35 * Math.sin(t * 3);
}
// Derselbe Einstieg fuer spaetere Etappen: ein pulsierender gelber Ring am Ufer, im Ring Y = an
// Bord (Etappe 3: Feuerwehrboot). Gebaut in der Welt der aktuellen Etappe.
//   const r = story.einstiegsRing(x, y, z);  r.zeigen(an);  r.drin()  -> Samu steht im Ring
story.einstiegsRing = function(x, y, z){
  const m = new THREE.Mesh(new THREE.RingGeometry(RING_R - 0.7, RING_R, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.8,
      side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 996;
  m.position.set(x, y + 0.06, z);
  welt(story.etappe).add(m);
  const r = {
    x, y, z, mesh: m, etappe: story.etappe,
    zeigen(an){ m.visible = an; if(an) m.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / 1000 * 3); },
    drin(){ return !!eva && Math.hypot(eva.group.position.x - x, eva.group.position.z - z) < RING_R; },
  };
  for(let i = einstiegsRinge.length - 1; i >= 0; i--) if(!einstiegsRinge[i].mesh.parent) einstiegsRinge.splice(i, 1);   // entsorgte Welten
  einstiegsRinge.push(r);
  return r;
};
// Alle Ringe (yZeichenZeigen: steht Samu in einem, schwebt das Y ueber der Ringmitte statt ueber Samu)
const einstiegsRinge = [];
// Wo kann Samu gerade einsteigen (Y)? Fuer Barki (begleiter.js, Live-Wunsch 19.10.2026): laeuft Samu auf eines zu, setzt
// er sich schon mal dort hin und wartet. Die gelben Ringe dieser Etappe, der U-Boot-Ring in Etappe 1 und der abgestellte
// Flieger (eva.planeAt, sofern zu sehen).
story.einstiege = function(){
  const l = [];
  for(const r of einstiegsRinge) if(r.etappe === story.etappe && r.mesh.parent && r.mesh.visible !== false) l.push({ x: r.x, z: r.z, r: RING_R });
  const u = typeof ubootRingPlatz === 'function' ? ubootRingPlatz() : null;
  if(u && story.etappe === 1) l.push({ x: u.x, z: u.z, r: RING_R });
  if(eva && eva.planeAt && planeGroup.visible) l.push({ x: eva.planeAt.x, z: eva.planeAt.z, r: EVA_BOARD_R });
  if(mars.steinObj && mars.stein && mars.stein !== 'geholt') l.push({ x: mars.stein.x, z: mars.stein.z, r: STEIN_R });   // Stein auf Mond/Mars
  return l;
};
function ringUnterSamu(){
  if(!eva) return null;
  const p = eva.group.position;
  for(const r of einstiegsRinge) if(r.etappe === story.etappe && r.mesh.parent && Math.hypot(p.x - r.x, p.z - r.z) < RING_R) return { x: r.x, y: r.y, z: r.z };
  const u = typeof ubootRingPlatz === 'function' ? ubootRingPlatz() : null;      // Etappe 1: U-Boot-Ring am Strand
  if(u && story.etappe === 1 && Math.hypot(p.x - u.x, p.z - u.z) < RING_R) return { x: u.x, y: ISLAND_Y, z: u.z };
  return null;
}

// ---- Samu statt Astronaut -------------------------------------------------------------------
// Samu ist ein Skinned Mesh mit Mixamo-Animationen. clone(true) taugt dafuer nicht (das Skelett
// wuerde geteilt), und es gibt ohnehin nur einen Samu: makeAstronaut gibt also immer dasselbe
// Objekt zurueck, eingehaengt in eine neue Group (die Engine entfernt nur die Group).
const SAMU_H = 1.55;            // Koerpergroesse in Metern (Schueler)
const samu = story.samu = { obj: null, mixer: null, acts: {}, cur: null, last: null };
let evaJumpOrig = () => {};

function preloadSamu(){
  if(!window.SAMU_GLB || !THREE.GLTFLoader) return;
  const b64 = window.SAMU_GLB.split(',')[1];
  const bin = atob(b64); const bytes = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  new THREE.GLTFLoader().parse(bytes.buffer, '', (gltf) => {
    const obj = gltf.scene;
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3(); box.getSize(size);
    obj.scale.multiplyScalar(SAMU_H / Math.max(0.001, size.y));
    obj.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(obj);
    obj.position.y -= box2.min.y;              // Fuesse auf y = 0
    obj.rotation.y = Math.PI;                  // Modell schaut +Z, Engine erwartet -Z
    obj.traverse(o => { if(o.isMesh){ o.castShadow = true; o.frustumCulled = false; } });
    const wrap = new THREE.Group(); wrap.add(obj);
    samu.obj = wrap;
    samu.mixer = new THREE.AnimationMixer(obj);
    // Root-Motion x/z der Tricks (merge_clips.py legt sie als Kurve in extras.weg ab): damit wird Samu bei
    // Aerial Evade / Butterfly Twirl so weit bewegt, wie die Animation es tut (vorher rutschte er auf der Stelle)
    samu.weg = (gltf.parser && gltf.parser.json.extras && gltf.parser.json.extras.weg) || {};
    for(const clip of gltf.animations){
      // Hueftspur: nur x/z festhalten (die Engine bewegt die Figur), die Hoehe bleibt – sonst schwebten die Fuesse
      // und Sprung/Salto blieben flach. Die Clips selbst sind seit 14.10.2026 mit 60 fps gebacken (vorher 24).
      for(const t of clip.tracks){
        if(!/Hips\.position$/.test(t.name)) continue;
        const v = t.values, x0 = v[0], z0 = v[2];
        for(let i = 0; i < v.length; i += 3){ v[i] = x0; v[i + 2] = z0; }
      }
      samu.acts[clip.name] = samu.mixer.clipAction(clip);
    }
    if(samu.acts[STAND_CLIP]) STAND = STAND_CLIP;
    samuAnim(STAND);
    // Steht schon der Platzhalter in der Welt, gegen Samu tauschen
    if(eva && eva.group){ eva.group.clear(); eva.group.add(samu.obj); }
  }, (err) => { console.warn('Samu-GLB Ladefehler:', err); });
}

story.samuAnim = (n, b) => samuAnim(n, b);       // skate.js
function samuAnim(name, blend){
  if(samu.cur === name || !samu.acts[name]) return;
  const a = samu.acts[name];
  if(!Object.values(TRICK_CLIP).includes(name)){ a.setLoop(THREE.LoopRepeat); a.clampWhenFinished = false; }
  // Nur der neue und der ausblendende Clip laufen. Vorher setzte trickStart samu.cur = null: der alte Clip
  // wurde nicht ausgeblendet, lief mit vollem Gewicht weiter und mischte sich in den Trick – das war das Abgehackte.
  const alt = samu.cur && samu.acts[samu.cur];
  for(const n in samu.acts){ const b = samu.acts[n]; if(b !== a && b !== alt) b.stop(); }
  a.reset(); a.setEffectiveWeight(1); a.play();
  if(alt && alt !== a) alt.crossFadeTo(a, blend || 0.25, false);
  samu.cur = name;
}

function hookSamu(){
  preloadSamu();
  const makeOrig = makeAstronaut;
  makeAstronaut = function(){
    if(!samu.obj) return makeOrig();
    if(samu.obj.parent) samu.obj.parent.remove(samu.obj);
    const g = new THREE.Group(); g.add(samu.obj);
    samu.last = null;
    return g;
  };
}

// ---- Samu zu Fuss: Tempo nach Stick-Ausschlag, Tasten fuer Tricks ---------------------------
// Stick bis 50 % = gehen, darueber = rennen. Abseits der Fahrzeuge:
//   A / Leertaste = springen · B = knien (begleiter.js) · X = Hip Hop Dance · Y = Butterfly Twirl
//   L3 (linken Stick druecken) / M halten = Moonwalk – gelaufen wird dabei mit dem linken Stick
// Am Fahrzeug bleibt Y Einsteigen. Tanz/Twirl spielen einmal ab; Stick bewegen bricht sie ab.
const GEH_MAX = 0.3;          // Anteil von EVA_SPEED bei 50 % Stick (≈ 1,8 m/s)
story.gehMax = GEH_MAX;                              // skate.js
// Live-Wunsch 14.10.2026: X = Hip Hop Dancing (statt Silly Dancing). Evade und Twirl sind Spruenge und laufen immer
// ganz durch; der 18 s lange Tanz bleibt mit dem Stick jederzeit abbrechbar.
const TRICK_CLIP = { tanz: 'dance_hiphop', twirl: 'butterfly_twirl', evade: 'aerial_evade' };
const TRICK_DURCH = { twirl: true, evade: true };
const tricks = story.tricks = { aktiv: null, t: 0, moon: false, ausschlag: 0, prev: {} };

function amFahrzeug(){ return !!eva && (evaCanBoard() || !!harborSubNear() || marsSteinNah() || !!(story.transallNah && story.transallNah()) || !!(story.bootNah && story.bootNah()) || !!(story.kranNah && story.kranNah()) || !!(story.bootNah4 && story.bootNah4())); }

// Rohzustand der vier Tasten (Controller + Tastatur)
function trickTasten(){
  const k = { a: !!keys['Space'], b: !!keys['KeyB'], x: !!keys['KeyX'], y: !!keys['KeyY'], moon: !!keys['KeyM'] };
  if(gamepadIndex !== null){
    const gp = navigator.getGamepads()[gamepadIndex];
    if(gp){
      const d = i => !!(gp.buttons[i] && gp.buttons[i].pressed);
      k.a = k.a || d(0); k.b = k.b || d(1); k.x = k.x || d(2); k.y = k.y || d(3); k.moon = k.moon || d(10);
    }
  }
  return k;
}

function trickStart(name){
  const a = samu.acts[TRICK_CLIP[name]];
  if(!a) return;
  tricks.aktiv = name; tricks.t = 0; tricks.w = null; tricks.flug = null;
  a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true;
  if(samu.cur === TRICK_CLIP[name]) samu.cur = 'neu';     // derselbe Trick nochmal: von vorn (ohne alten Clip zu verlieren)
  samuAnim(TRICK_CLIP[name], 0.2);
}
// Weg des Tricks bis Zeit t, aus der Hueftkurve des Clips: { vor, seit } in Metern relativ zu Samu
// (Modell: +z = vorn, +x = links von ihm aus gesehen). Aerial Evade geht vor allem zur Seite, der Twirl nach vorn.
function trickWeg(clip, t){
  const k = samu.weg && samu.weg[clip]; if(!k) return { vor: 0, seit: 0 };
  let i = 0; while(i < k.t.length - 1 && k.t[i + 1] <= t) i++;
  const j = Math.min(k.t.length - 1, i + 1), f = k.t[j] > k.t[i] ? Math.min(1, (t - k.t[i]) / (k.t[j] - k.t[i])) : 0;
  const s = samu.obj && samu.obj.children[0] ? samu.obj.children[0].scale.x : 1;
  return { vor: (k.z[i] + (k.z[j] - k.z[i]) * f) * s, seit: (k.x[i] + (k.x[j] - k.x[i]) * f) * s };
}
// Waehrend eines Tricks Samu um den Kurvenzuwachs verschieben (vor + zur Seite), auf festem Grund und ohne Wand
function trickSchieben(){
  if(!tricks.aktiv || !eva || !eva.group) return;
  const clip = TRICK_CLIP[tricks.aktiv], a = samu.acts[clip]; if(!a) return;
  const w = trickWeg(clip, a.time), alt = tricks.w || { vor: 0, seit: 0 }; tricks.w = w;
  const dv = w.vor - alt.vor, ds = w.seit - alt.seit; if(!dv && !ds) return;
  const y = eva.yaw, g = eva.group.position;
  const fx = -Math.sin(y), fz = -Math.cos(y);             // vorn (Engine: Nase -Z)
  const lx = -Math.cos(y), lz = Math.sin(y);              // links
  const nx = g.x + fx * dv + lx * ds, nz = g.z + fz * dv + lz * ds;
  if(evaSolid(nx, nz) && !hitsBuilding(nx, evaFootY(nx, nz) + 1, nz, false)){ g.x = nx; g.z = nz; if(eva.onGround) g.y = evaFootY(nx, nz); }   // in der Luft (Twirl-Sprung) nicht auf den Boden
}
// Der Twirl als echter Sprung (Live-Wunsch 02.11.2026): wo Samu im Clip abhebt (TWIRL.ab, an den Fuessen gemessen), springt die Engine
// wirklich – auf der Erde gut 50 cm hoeher als der Clip allein (TWIRL.erde), auf Mond, Mars und allem mit wenig Schwerkraft mit voller
// Sprungkraft (wie Joshis Mondsprung im Geheimland, dort mehrere Meter). Der Luftteil des Clips (ab..bis) wird ueber die ganze Flugzeit
// gestreckt (Zeitlupe), in der Luft geht es zusaetzlich nach vorn (weiter). Landet er, laeuft der Rest des Clips normal.
const TWIRL = { ab: 1.38, bis: 1.75, erde: 0.5, vor: 1.0 };
function twirlSprung(a, dt){
  const F = tricks.flug || (tricks.flug = { phase: 'anlauf' });
  if(F.phase === 'anlauf' && a.time >= TWIRL.ab){
    if(!eva.onGround){ F.phase = 'aus'; return; }
    const g = (typeof GRAV_AT !== 'undefined' && GRAV_AT[locale]) || 9.81;                         // global-ok: Engine
    const v = g > 6 ? Math.sqrt(2 * g * TWIRL.erde) : (typeof EVA_JUMP_V !== 'undefined' ? EVA_JUMP_V : 4.6);   // global-ok: Engine
    eva.vy = v; eva.onGround = false; F.phase = 'luft'; F.flug = 2 * v / g;
    a.timeScale = Math.max(0.03, Math.min(1, (TWIRL.bis - TWIRL.ab) / F.flug));
    return;
  }
  if(F.phase !== 'luft') return;
  if(eva.onGround){ F.phase = 'ab'; a.timeScale = 1; return; }                                       // gelandet: der Rest normal
  if(a.time >= TWIRL.bis - 0.02) a.timeScale = 0.001;                                             // noch in der Luft: die Pose halten
  const g = eva.group.position, y = eva.yaw, nx = g.x - Math.sin(y) * TWIRL.vor * dt, nz = g.z - Math.cos(y) * TWIRL.vor * dt;
  if((evaSolid(nx, nz) || (locale === 'earth' && ueberWasser(nx, nz))) && !hitsBuilding(nx, g.y + 1, nz, false)){ g.x = nx; g.z = nz; }   // global-ok: Engine
}

// Vor updateEva: Eingabe umformen (Tempo-Kurve, Stillstand bei Tricks/Moonwalk)
function samuEingabe(inp){
  if(!eva || eva.rover || eva.boat || !steuerbar()) return inp;
  const roh = -(inp.pitch || 0);
  const a = Math.abs(roh);
  tricks.ausschlag = a;
  if(a > 0.15 && tricks.aktiv && !TRICK_DURCH[tricks.aktiv]) tricks.aktiv = null;   // Stick bricht den Tanz ab (Spruenge nicht)
  if(tricks.aktiv) return Object.assign({}, inp, { pitch: 0, yaw: 0 });   // bewegt wird er von trickSchieben
  let f;
  if(a <= 0.5) f = a / 0.5 * GEH_MAX;                         // gehen
  else f = GEH_MAX + (a - 0.5) / 0.5 * (1 - GEH_MAX);         // rennen
  if(tricks.moon) f = Math.min(f, GEH_MAX) * 0.6;             // Moonwalk: langsam
  if(a <= 0.05 && (tricks.steht || 0) > MOON_NACH && !tricks.moon && eva.onGround && moonwalkDarf())
    return Object.assign({}, inp, { pitch: MOON_V / EVA_SPEED, yaw: 0 });   // von selbst: langsam rueckwaerts
  return Object.assign({}, inp, { pitch: -Math.sign(roh) * f });
}

// Tastatur-Druecke als Ereignis merken: ein kurzer Tipp kann zwischen zwei Bildern liegen und
// waere im Tastenzustand pro Bild nie zu sehen.
const tippTaste = { Space: 'a', KeyB: 'b', KeyX: 'x', KeyY: 'y' };
const getippt = {};
addEventListener('keydown', e => { if(!e.repeat && tippTaste[e.code]) getippt[tippTaste[e.code]] = true; });

// Tasten auswerten (Flanken), einmal pro Bild
// Kamera zurueck hinter Samu? Ja, wenn er laeuft, springt oder moonwalkt, im Intro, in einem Fahrzeug, beim Schwimmen – und nach X,
// bis sie wieder hinten ist. Steht er, bleibt sie, wie man sie mit dem rechten Stick eingestellt hat (Live-Wunsch 02.11.2026).
const kamera = { standard: false };
story.kameraStandard = () => { kamera.standard = true; };
story.kameraZurueck = function(){
  if(kamera.standard){ if(Math.abs(evaOrbit) < 0.003 && Math.abs(evaPitch) < 0.003) kamera.standard = false; else return true; }
  if(!eva || eva.boat || eva.rover || eva.jet || sw.aktiv || !steuerbar()) return true;
  return tricks.ausschlag > 0.05 || tricks.moon || !eva.onGround;
};
function samuTasten(){
  // Skateboard (skate.js): A/X/Y/Moonwalk gelten auf dem Brett nicht – und im Bild nach dem Absteigen nicht
  if(story.skateTasten && story.skateTasten()){ tricks.prev = trickTasten(); for(const n in getippt) delete getippt[n]; return; }
  // Tricks ueberall, wo Samu zu Fuss ist – auch auf Mond und Mars (dort springt er dank geringer
  // Schwerkraft viel hoeher). Gesperrt nur hinter dem Platzhalter-Schild und waehrend des Globus.
  if(!eva || eva.rover || eva.boat || sw.aktiv || !steuerbar() || story.phase === 'platzhalter' || story.phase === 'reise'){
    for(const n in getippt) delete getippt[n];
    return;
  }
  const k = trickTasten(), pr = tricks.prev;
  const neu = n => (k[n] && !pr[n]) || getippt[n];
  // Live-Befund 26.10.2026: mit Y in die Transall – man sah noch kurz den Twirl. Die Engine steigt schon beim Tastendruck ein,
  // hier kommt derselbe Druck erst im naechsten Bild an, und dann stand Samu nicht mehr "am Fahrzeug". Darum zaehlt auch das
  // vorige Bild: stand er dort am Fahrzeug, gehoert Y (und X) dem Einsteigen, nicht einem Trick.
  const frei = !amFahrzeug() && !tricks.fzgVorher;
  if(neu('a') && eva.onGround){ tricks.aktiv = null; evaJumpOrig(); }
  // Moonwalk und B beenden den (Endlos-)Tanz. B kniet danach mit dem naechsten Druck (begleiter.js laesst waehrend eines
  // Tricks nicht knien) – sonst waere B beim Tanz mit den Aliens wirkungslos geblieben.
  if((neu('moon') || neu('b')) && tricks.aktiv === 'tanz'){ tricks.aktiv = null; samuAnim(STAND, TRICK_AUSBLENDEN); }
  tricks.moon = frei && k.moon && !tricks.aktiv;
  // B = knien (begleiter.js, Live-Wunsch 18.10.2026: der Hund kommt) – Aerial Evade liegt nicht mehr auf B
  if(neu('x')) story.kameraStandard();               // X stellt auch die Kamera wieder hinter Samu (wie im Geheimland)
  if(frei && neu('x')) trickStart('tanz');
  // Live-Befund 05.11.2026: Y im Surfring nahm das Brett UND twirlte - am Brett (und mit dem Brett in der Hand) gehoert Y dem Brett,
  // wie oben beim Fahrzeug auch im Bild danach
  const surfY = !!(story.surfNah6 && story.surfNah6()) || !!(story.surfTraegt && story.surfTraegt());
  if(frei && !surfY && !tricks.surfVorher && neu('y')) trickStart('twirl');
  tricks.prev = k; tricks.fzgVorher = amFahrzeug(); tricks.surfVorher = surfY;
  for(const n in getippt) delete getippt[n];
}

// Animation nach Zustand
// Schritte (Wunsch 03.11.2026, wie im Flugspiel): leise Grasschritte, solange die Figur geht oder rennt – nicht im Wasser (Schwimmen,
// Watzone), nicht in der Luft, nicht bei Aktionen und Tricks, nicht im Fahrzeug. Zwei Schritte je Durchlauf der Lauf-Animation (Takt
// der Fuesse), jeder ein zufaelliger der 7 Schnipsel (schritte_snd.js), leicht verstimmt und verschieden laut. Auf dem Mond still
// (kein Schall im Vakuum). Lautstaerke wie im Flugspiel abgestimmt (dort neben den Moewen 0,21 gerade gut hoerbar).
const SCHRITT_VOL = { walk: 0.165, run: 0.255 };   // Live-Wunsch 03.11.2026: 50 % lauter als 0,11 / 0,17
let schrittBufs = null, schrittLaedt = false, schrittPhase = -1, schrittLetzter = -1;
function schrittTon(){
  if(!soundOn || !audioCtx || audioCtx.state !== 'running' || !window.SCHRITTE_SND) return;   // global-ok: Engine
  if(!schrittBufs){
    if(!schrittLaedt){ schrittLaedt = true; Promise.all(window.SCHRITTE_SND.map(decodeSound)).then(b => { schrittBufs = b; }).catch(e => console.warn('Schritte:', e)); }
    return;
  }
  const vol = SCHRITT_VOL[samu.cur], a = vol && samu.acts[samu.cur], p = eva && eva.group && eva.group.position;
  const an = a && p && !eva.boat && !eva.rover && !eva.jet && !sw.aktiv && eva.onGround && !tricks.aktiv && !tricks.moon
    && locale !== 'moon' && watGrund(p.x, p.z) === null && !isOpenWater(p.x, p.z);
  if(!an){ schrittPhase = -1; return; }
  const ph = (a.time / a.getClip().duration * 2) % 1;
  if(schrittPhase >= 0 && ph < schrittPhase){
    let i = Math.floor(Math.random() * schrittBufs.length); if(i === schrittLetzter) i = (i + 1) % schrittBufs.length; schrittLetzter = i;
    const src = audioCtx.createBufferSource(), g = audioCtx.createGain();
    src.buffer = schrittBufs[i]; src.playbackRate.value = 0.92 + Math.random() * 0.16;
    g.gain.value = vol * (0.85 + Math.random() * 0.3);
    src.connect(g).connect(audioCtx.destination); src.start();
    story.schritte = (story.schritte || 0) + 1;                     // Zaehler zum Nachsehen in der Konsole
  }
  schrittPhase = ph;
}
function updateSamu(dt){
  if(!samu.mixer) return;
  if(story.skateSamu && story.skateSamu(dt)) return;   // auf dem Skateboard: eigene Haltung (skate.js)
  samu.mixer.update(dt);
  if(!eva || !eva.group || samu.obj.parent !== eva.group) return;
  tricks.dt = dt;
  // im Wasser gelandet (Sprung oder Twirl ueber die Kante): der Trick ist vorbei, er schwimmt
  if(tricks.aktiv && sw.aktiv && !(sw.eintauchen && sw.eintauchen.luft)){ const ta = samu.acts[TRICK_CLIP[tricks.aktiv]]; if(ta) ta.timeScale = 1; tricks.aktiv = null; tricks.flug = null; }
  if(tricks.aktiv){
    const a = samu.acts[TRICK_CLIP[tricks.aktiv]];
    tricks.t += dt;
    trickSchieben();
    if(a && tricks.aktiv === 'twirl') twirlSprung(a, dt);
    // Live-Wunsch 19.10.2026: tanzt die Alien-Gruppe mit (aliens.js), hoert Samu nicht nach dem einen Durchgang auf, sondern
    // tanzt immer weiter – bis der Stick ihn bewegt oder eine andere Taste kommt (A springt, B kniet, Y Twirl, Moonwalk;
    // alle setzen tricks.aktiv selbst um). Der Clip faengt dann einfach von vorn an, die Hueftkurve mit ihm (tricks.w).
    if(a && tricks.aktiv === 'tanz' && ((story.aliens && story.aliens.gruppe) || (story.strandFreunde && story.strandFreunde.jam)) && tricks.t >= a.getClip().duration - TRICK_AUSBLENDEN){
      a.reset(); a.play(); tricks.t = 0; tricks.w = null; return;
    }
    // kurz vor Schluss schon zurueckblenden; beim Twirl nach der Clipzeit (gestreckt) und nie in der Luft
    const tt = tricks.aktiv === 'twirl' ? a.time : tricks.t;
    if(a && (tt < a.getClip().duration - TRICK_AUSBLENDEN || (tricks.aktiv === 'twirl' && !eva.onGround))) return;
    tricks.aktiv = null;
    samuAnim(tricks.ausschlag > 0.5 ? 'run' : tricks.ausschlag > 0.05 ? 'walk' : STAND, TRICK_AUSBLENDEN);
  }
  const a = tricks.ausschlag;
  if(sw.aktiv){ samuAnim('swim'); tricks.steht = 0; return; }
  if(a > 0.05 || !eva.onGround || tricks.moon || !steuerbar() || story.phase === 'platzhalter' || story.phase === 'reise') tricks.steht = 0;
  else tricks.steht = (tricks.steht || 0) + dt;
  if(!eva.onGround){ if(samu.cur !== 'jump'){ samuAnim('jump'); sprungStrecken(); } }
  else if(tricks.moon || (tricks.steht > MOON_NACH && moonwalkDarf())) samuAnim('moonwalk');
  else if(a > 0.5) samuAnim('run');
  else if(a > 0.05) samuAnim('walk');
  else samuAnim(STAND);
}
// Sprung (Live-Befund 26.10.2026: "auf dem Mond oder dem Mars zucken seine Beine ewig oft"): der Clip lief in Schleife, solange Samu
// in der Luft war – auf dem Mond gut 5 s, also viele Male. Jetzt einmal, auf die Flugzeit gestreckt (Schwerkraft des Orts), und
// am Ende gehalten; auf der Erde ist die Flugzeit knapp 1 s
function sprungStrecken(){
  const a = samu.acts.jump; if(!a) return;
  const g = (typeof GRAV_AT !== 'undefined' && GRAV_AT[locale]) || 9.81, flug = eva.vy > 0.5 ? 2 * eva.vy / g : 0.8;   // global-ok: Engine
  a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true;
  // nur strecken, nie beschleunigen (Live-Befund 02.11.2026: auf der Erde – Flugzeit knapp 1 s, der Clip mit Absprung und Landung ist
  // laenger – lief er fast doppelt so schnell); dort wie vor dem 26.10. im normalen Tempo
  a.timeScale = Math.max(0.15, Math.min(1, a.getClip().duration / flug));
}
// Live-Wunsch 14.10.2026: steht Samu lange, faengt er von selbst mit dem Moonwalk an und gleitet dabei langsam
// rueckwaerts (samuEingabe); jede Eingabe beendet ihn. Tricks blenden TRICK_AUSBLENDEN s vor Clipende zurueck.
const MOON_NACH = 25, MOON_V = 0.45, TRICK_AUSBLENDEN = 0.3;
// Live-Befund 18.10.2026 ("nach dem Abspann Weiterspielen: Samu unsichtbar, nur der Schatten im Surfkreis"): waehrend des
// Abspanns (1-2 min) glitt Samu im Moonwalk von selbst rueckwaerts ins Meer und war danach unter Wasser. Von selbst nur
// noch, wenn niemand zuschaut (kein Abspann, keine Frage, keine Pause, kein Globus) und nie vom Land ins Wasser.
function moonwalkDarf(){
  if(story.abspannLaeuft || story.abspannFrage || (story.globusAktiv && story.globusAktiv()) || story.phase === 'reise') return false;
  const h = document.getElementById('hint'); if(h && h.classList.contains('show')) return false;
  const p = eva.group.position, rx = Math.sin(eva.yaw) * 1.5, rz = Math.cos(eva.yaw) * 1.5;   // 1,5 m hinter ihm (er gleitet rueckwaerts = +Blick)
  if(locale === 'earth' && (!isOnLand(p.x + rx, p.z + rz) || (typeof seaYAt === 'function' && evaFootY(p.x + rx, p.z + rz) < seaYAt(p.x + rx, p.z + rz) - 0.1))) return false;
  return evaSolid(p.x + rx, p.z + rz);
}
// Stillstehen zu Fuss: Mixamo 'Standing W/ Briefcase Idle' (Clip 'stand', Live-Wunsch 14.10.2026). Das alte 'idle'
// (Mixamo 'Standing Idle', breitbeinig) bleibt die Haltung auf Surfbrett und Snowboard (finale.js haltung()).
const STAND_CLIP = 'stand';
let STAND = 'idle';                                   // bis das GLB geladen ist; preloadSamu setzt 'stand', wenn vorhanden

// ---- Stimme + Untertitel ---------------------------------------------------------------------
// Browser erlauben Sprachausgabe erst nach einer Nutzergeste – deshalb der Startbildschirm.
// Ohne Stimme (oder wenn sie haengt) laeuft der Untertitel nach Wortanzahl weiter.
let subEl = null;
function untertitel(text){
  if(!subEl){
    subEl = document.createElement('div');
    subEl.style.cssText = 'position:absolute;left:50%;bottom:9%;transform:translateX(-50%);'
      + 'max-width:min(900px,90vw);padding:12px 18px;border-radius:10px;background:rgba(0,0,0,.6);'
      + 'color:#fff;font:20px/1.4 system-ui,sans-serif;text-align:center;pointer-events:none;'
      + 'transition:opacity .4s;z-index:20;';
    document.body.appendChild(subEl);
  }
  subEl.textContent = text || '';
  subEl.style.opacity = text ? '1' : '0';
}
// Spricht die Saetze nacheinander und zeigt jeweils den aktuellen als Untertitel.
// fertig() wird genau einmal gerufen.
// Ton an: die Stimme spricht, OHNE Untertitel. Ton aus: Untertitel, ohne Stimme (D-Pad runter / N).
// Umschalten faengt nicht von vorne an: die Ansage laeuft weiter und setzt an dem Wort fort, an dem
// sie gerade ist – gemeldet von der Stimme (onboundary), sonst nach dem Sprechtempo geschaetzt.
const reden = new Set();
// Stimme: immer nur EINE Ansage spricht. Live-Test (Air Race): "jetzt einen loop…", "jetzt noch die schr…" brachen mitten im
// Satz ab – zwei Ansagen kamen im selben Bild (z. B. "Looping geschafft!" + die Ansage fuers naechste Tor), und das
// synth.cancel() der einen loeschte die Warteschlange des Browsers samt dem Satz der anderen. Jetzt wartet eine neue
// Ansage, bis die laufende fertig ist; abbrechen/pausieren schneidet nur noch die eigene Stimme ab.
// warteMax (s, optional): so lange darf eine Ansage hoechstens warten, sonst verfaellt sie (fuer Rennansagen).
// beiSatz(i) (optional): wird gerufen, bevor Satz i beginnt (z. B. ein Symbol genau zu seinem Satz zeigen).
let sprecher = null;
const wartend = [];
function sprecherFrei(r){ if(sprecher === r) sprecher = null; const n = wartend.shift(); if(n) n(); }
const ZEICHEN_PRO_S = 14;
// Stimme nach Rolle (story.stimmen: m = maennlich, sonst weiblich). Gewaehlt wird nach Namen, weil die
// Browser kein Geschlecht melden. Edge bringt zusaetzlich natuerliche Online-Stimmen mit.
const STIMME_M = /Conrad|Killian|Florian|Stefan|Ralf|Kasper|Bernd|Christoph|male|männlich/i;
const STIMME_W = /Katja|Amala|Seraphina|Louisa|Hedda|Elke|Klarissa|Tanja|Google Deutsch|female|weiblich/i;
// ---- Stimmen (Standard seit 29.10.2026, wie im Geheimland): JEDE Sprechrolle hat ihre eigene Zeile, auch wenn sie noch gleich
// klingt – so laesst sich jede spaeter einzeln aendern. m: maennliche Stimme, p: Tonhoehe, r: Tempo. Ohne Rolle spricht die
// Erzaehlerin. Werte vorerst wie bisher (weiblich 1,0; maennlich 1,0, ohne Maennerstimme 0,75 tiefer). Neue Figur = neue Zeile.
const STIMMEN = story.stimmen = {
  erzaehlerin:        { m: false, p: 1.0, r: 1.0 },
  bordcomputer:       { m: false, p: 1.0, r: 1.0 },   // Startsequenz (X-Wing, Jet)
  bodenstation:       { m: false, p: 1.0, r: 1.0 },   // Mars- und Mond-Trips: "Du hast den Beweis!"
  ubootCrew:          { m: false, p: 1.0, r: 1.0 },   // Etappe 1, Wrack-Fotos
  transallPilot:      { m: true,  p: 1.0, r: 1.0 },   // Etappe 2, Kiste abwerfen
  feuerwehrKapitaen:  { m: true,  p: 1.0, r: 1.0 },   // Etappe 3, Feuerwehrboot
  polizei:            { m: true,  p: 1.0, r: 1.0 },   // Etappe 4, Verfolgungsjagd und Festnahme
  schnellbootBeifahrer: { m: true, p: 1.0, r: 1.0 },  // Etappe 4, Kommentare beim Schnellboot
  kranfuehrer:        { m: true,  p: 1.0, r: 1.0 },   // Etappe 4, Container
  ubootFunk:          { m: true,  p: 1.0, r: 1.0 },   // Etappe 5, Felsenschlucht
  airRaceAnsager:     { m: true,  p: 1.0, r: 1.0 },   // Etappe 5, Mustang Air Race
  jetFunk:            { m: true,  p: 1.0, r: 1.0 },   // Etappe 6, Jet durch die Hoehle im Fuji
  lokfuehrer:         { m: true,  p: 1.0, r: 1.0 },   // Etappe 6, Shinkansen
  c400Pilot:          { m: true,  p: 1.0, r: 1.0 },   // Finale, C-400
  strandStufe5:       { m: true,  p: 1.0, r: 1.0 },   // Finale Stufe 5 am Strand (vorher die Pilotenstimme)
  pilot:              { m: true,  p: 1.0, r: 1.0 },   // alt: die fruehere Sammelrolle – nicht mehr verwenden
};
const stimmeVon = (rolle) => STIMMEN[rolle] || STIMMEN.erzaehlerin;
// nurLokal: nur Stimmen des Rechners (Windows), keine Online-Stimme. Wird gesetzt, wenn eine Online-Stimme nicht anfing (siehe
// die Wache in sprich) – Live-Befund 19.10.2026: beim Nutzer laedt Chrome die Google-Stimmen uebers Netz, und nach schnellem
// Neuladen blieb die Sprachausgabe "oft blockiert". Ab dann fuer den Rest des Spiels lokal (sonst wartete jeder Satz erst).
let nurLokal = false;
function stimmeFuer(rolle, lokal){
  const alle = window.speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang));
  const de = (lokal || nurLokal) && alle.some(v => v.localService) ? alle.filter(v => v.localService) : alle;
  const bevorzugt = (re) => de.filter(v => re.test(v.name)).sort((a, b) => (a.localService ? 1 : 0) - (b.localService ? 1 : 0))[0];
  return (stimmeVon(rolle).m ? bevorzugt(STIMME_M) : bevorzugt(STIMME_W)) || de[0] || null;
}      // Sprechtempo bei rate 1.0 (fuer Schaetzung und Untertitel-Takt)
function satzDauer(s){ return 1200 + s.length / ZEICHEN_PRO_S * 1000; }   // ms, Untertitel-Takt
function sprich(saetze, fertig, rolle, warteMax, beiSatz){
  let i = -1, done = false, timer = null, utt = null, wartetSeit = 0;
  let laut = false, pos0 = 0, t0 = 0, bPos = null;     // aktueller Satz: ab Zeichen pos0 seit t0
  let pausePos = -1;                                   // >= 0: angehalten an diesem Zeichen
  const synth = window.speechSynthesis;
  const tonAn = () => !!(synth && story.ton && soundOn && synth.getVoices().length);

  // Wo im aktuellen Satz ist die Ansage gerade (Zeichen)?
  function aktPos(){
    const s = saetze[i]; if(!s) return 0;
    const ms = performance.now() - t0;
    if(laut) return Math.min(s.length, bPos !== null ? bPos : pos0 + ms / 1000 * ZEICHEN_PRO_S);
    return Math.min(s.length, pos0 + ms * s.length / satzDauer(s));
  }
  // Den aktuellen Satz ab Zeichen p fortsetzen – je nach Ton als Stimme oder als Untertitel
  function weiterAb(p){
    clearTimeout(timer); utt = null; bPos = null;
    const s = saetze[i];
    while(p > 0 && s[p - 1] !== ' ') p--;               // auf den Wortanfang zurueck
    pos0 = p; t0 = performance.now(); laut = tonAn();
    const rest = s.slice(p);
    if(!rest.trim()){ naechster(); return; }
    if(laut){
      untertitel('');
      // Spricht gerade eine andere Ansage? Dann hinten anstellen und spaeter von hier aus fortsetzen.
      if(sprecher && sprecher !== r){
        if(!wartetSeit) wartetSeit = performance.now();
        wartend.push(() => { if(done) return sprecherFrei(r);
          if(warteMax && performance.now() - wartetSeit > warteMax * 1000){ done = true; reden.delete(r); return sprecherFrei(r); }   // veraltet
          weiterAb(p); });
        return;
      }
      sprecher = r; wartetSeit = 0;
      // Live-Befund 19.10.2026: die maennliche Stimme (Pilot, z. B. Etappe 4b 'Samu muss mit auf die Wache') sagte "Semu". Nur ihr
      // wird "Sahmu" vorgelesen (wie "Joschi" im Geheimland); Untertitel und Positionen (pos0, bPos) bleiben beim Originaltext.
      const text = stimmeVon(rolle).m ? rest.replace(/Samu/g, 'Sahmu') : rest;   // jede Maennerstimme
      const satzId = {};                                    // dieser Satz (ueber alle Versuche hinweg)
      // Ein Satzobjekt je Versuch: der Versuch, den die Wache verwirft, darf mit seinem onerror (Folge des cancel) nichts mehr
      // ausloesen – vorher sprang die Ansage dadurch einen Satz weiter, waehrend derselbe Satz neu gesprochen wurde.
      const neuU = (lokal) => {
        const u = new SpeechSynthesisUtterance(text), stimme = stimmeFuer(rolle, lokal);
        const S = stimmeVon(rolle);
        u.lang = 'de-DE'; if(stimme) u.voice = stimme; u.rate = S.r; u.satz = satzId;
        // ohne maennliche Stimme klingen die Maennerrollen wenigstens tiefer
        u.pitch = S.p * (S.m && !(stimme && STIMME_M.test(stimme.name)) ? 0.75 : 1.0);
        u.onboundary = e => { if(utt === u) bPos = p + (e.charIndex || 0); };
        u.onend = u.onerror = () => { if(utt === u) naechster(); };
        u.onstart = () => { if(utt === u) u.lief = true; };
        return u;
      };
      // Freigeraeumt wird NUR, wenn ein Satz nachweislich nicht anfaengt (Live-Befund 19.10.2026: das cancel() vor JEDEM Satz,
      // eingebaut gegen den fremden Stau eines anderen Tabs, war zu grob – seitdem "Probleme, die es vorher nie gab"). Die
      // Wache: kein onstart nach START_WARTE s -> verwerfen, freiraeumen, neu sprechen (beim zweiten Mal mit einer lokalen
      // Stimme, falls es eine Online-Stimme war); klappt auch das nicht, laeuft der Satz als Untertitel weiter.
      const START_WARTE = 1500, START_VERSUCHE = 2;
      const versuch = (n, lokal) => {
        const u = utt = neuU(lokal);
        synth.resume(); synth.speak(u);
        setTimeout(() => {
          if(utt !== u || u.lief || done) return;
          utt = null;                                       // zuerst: das onerror des verworfenen Versuchs geht ins Leere
          synth.cancel(); synth.resume();
          if(n < START_VERSUCHE){
            const online = u.voice && !u.voice.localService;
            if(online) nurLokal = true;                     // haengt die Online-Stimme, fuer den Rest des Spiels lokal
            versuch(n + 1, online); return;
          }
          if(sprecher === r) sprecher = null; laut = false;
          untertitel(s); clearTimeout(timer); timer = setTimeout(naechster, satzDauer(s) * (s.length - p) / s.length);
          sprecherFrei(r);
        }, START_WARTE);
      };
      versuch(1, false);
      // falls onend nie kommt (gilt fuer den Satz, egal welcher Versuch gerade spricht)
      timer = setTimeout(() => { if(utt && utt.satz === satzId) naechster(); }, (rest.length / ZEICHEN_PRO_S * 1000 + 1500) * 2.5);
    } else {
      untertitel(s);
      timer = setTimeout(naechster, satzDauer(s) * (s.length - p) / s.length);
    }
  }
  function naechster(){
    clearTimeout(timer); utt = null;
    if(done) return;
    if(++i >= saetze.length){ done = true; reden.delete(r); untertitel(''); sprecherFrei(r); if(beiSatz) beiSatz(i); if(fertig) fertig(); return; }
    if(beiSatz) beiSatz(i);
    weiterAb(0);
  }
  const r = {
    abbrechen(){ done = true; reden.delete(r); clearTimeout(timer); utt = null; if(synth && sprecher === r) synth.cancel(); untertitel(''); if(sprecher === r) sprecherFrei(r); },
    // Test: zum Ende springen, der fertig-Rueckruf laeuft (anders als bei abbrechen)
    ueberspringen(){ if(done) return; clearTimeout(timer); utt = null; if(synth && sprecher === r) synth.cancel(); i = saetze.length - 1; naechster(); },
    tonGeaendert(){
      if(done || i < 0 || pausePos >= 0) return;         // angehalten: fortsetzen nimmt den neuen Ton
      if(laut === tonAn() && (laut ? !!utt : true)) return;   // nichts zu tun (z. B. voiceschanged bei laufender Stimme)
      const p = Math.floor(aktPos());
      utt = null;
      if(synth && sprecher === r) synth.cancel();
      if(sprecher === r) sprecher = null;
      weiterAb(p);
    },
    // Anhalten (Anleitung oder Aufgabe offen) und am selben Wort fortsetzen – wie beim Tonwechsel.
    // speechSynthesis.pause() nicht: das haelt nicht in jedem Browser verlaesslich an.
    pause(an){
      if(done || i < 0 || an === (pausePos >= 0)) return;
      if(an){ pausePos = Math.floor(aktPos()); clearTimeout(timer); utt = null; if(synth && sprecher === r){ synth.cancel(); sprecherFrei(r); } untertitel(''); }
      else { const p = pausePos; pausePos = -1; weiterAb(p); }
    },
  };
  reden.add(r);
  naechster();
  return r;
}
// ---- TEST (undokumentiert): X 3 s halten springt ans Ende jeder laufenden Erklaerung ---------
// Nur solange eine Ansage laeuft – ein kurzer Druck bleibt Tanz/Boost wie gehabt. Steht bewusst in
// keiner Anleitung.
let skipT = 0;
function skipTick(dt){
  if(!reden.size){ skipT = 0; return; }
  const gp = gamepadIndex !== null ? navigator.getGamepads()[gamepadIndex] : null;
  const x = !!keys['KeyX'] || !!(eva && gp && gp.buttons[2] && gp.buttons[2].pressed);   // Controller-X nur zu Fuss (im Fahrzeug: Bremse)
  skipT = x ? skipT + dt : 0;
  if(skipT >= 3){ skipT = 0; for(const rd of [...reden]) rd.ueberspringen(); }
}
story.skipTick = skipTick;
// Die Browser laden ihre Stimmen spaet (Chrome: getVoices() ist anfangs leer). Eine Ansage, die
// davor beginnt, liefe sonst komplett als Untertitel, obwohl der Ton an ist – erst Ton aus/an holte
// die Stimme. Kommen die Stimmen nach, schaltet jede laufende Ansage an der aktuellen Stelle um.
if(window.speechSynthesis){
  window.speechSynthesis.addEventListener('voiceschanged', () => { for(const rd of [...reden]) rd.tonGeaendert(); });
}
// Controller nachfuehren (Live-Befund 19.10.2026: D-Pad runter schaltete nichts, auch keine Untertitel – das Menue lief).
// Die Engine kennt ihren Controller nur aus gamepadconnected (gamepadIndex). Kommt das nicht oder fuer einen anderen
// Eintrag (Chrome listet manche Controller doppelt), liest sie nie ein D-Pad, waehrend das Startmenue alle Controller
// selbst abfragt. Darum: wer gerade gedrueckt wird, ist der Controller der Engine.
function hookPad(){
  setInterval(() => {
    const alle = navigator.getGamepads ? navigator.getGamepads() : [];
    const aktiv = (gp) => !!gp && gp.connected !== false && (gp.buttons.some(b => b && b.pressed) || gp.axes.some(a => Math.abs(a) > 0.5));
    // Live-Befund 25.12.2026: Chrome listet den 8BitDo doppelt, einmal im Standard-Layout und einmal roh. Sprang die
    // Nachfuehrung auf den rohen Eintrag, lagen die Achsen anders (rechter Stick hoch/runter = Achse 5, Achse 3 = Trigger):
    // Umsehen hoch/runter ging nur noch mit den Schultertasten. Gibt es einen Standard-Eintrag, kommen nur noch die in Frage.
    const hatStd = alle.some(gp => gp && gp.connected !== false && gp.mapping === 'standard');
    const passt = (gp) => !hatStd || gp.mapping === 'standard';
    const jetzt = gamepadIndex !== null ? alle[gamepadIndex] : null;
    if(jetzt && passt(jetzt) && aktiv(jetzt)) return;
    for(const gp of alle) if(gp && passt(gp) && gp.index !== gamepadIndex && (aktiv(gp) || !jetzt || !passt(jetzt))){
      gamepadIndex = gp.index;
      const el = document.getElementById('pad'); if(el) el.textContent = 'Controller: ' + gp.id;
      if(aktiv(gp)) break;
    }
  }, 250);
}
// Ton aus/an fuer ALLES (siehe master): kurz blenden statt hart schalten, sonst knackt es
function stummStellen(){
  if(!master.stumm || !audioCtx) return;
  const g = master.stumm.gain, t = audioCtx.currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(soundOn ? 1 : 0, t + 0.15);
}
story.stummStellen = stummStellen;
function hookTon(){
  // Das grosse Ton-Symbol nicht ueber Filmszene/Globus zeigen (z. B. beim automatischen Einschalten
  // am Startbildschirm)
  const showToggleOrig = showToggle;
  showToggle = function(sym){
    if(document.body.classList.contains('filmszene') || gl.aktiv || !story.gestartet || story.phase === 'reise') return;
    return showToggleOrig.call(this, sym);
  };
  const orig = toggleSound;
  toggleSound = function(){
    const r = orig.apply(this, arguments);
    stummStellen();
    for(const rd of [...reden]) rd.tonGeaendert();
    return r;
  };
}

// ---- Startbildschirm -------------------------------------------------------------------------
// Startbildschirm: "Neues Spiel", "Ab zum Strand", "Statistiken", versteckt "Testzugang" (direkt Etappe 2..6, Finale 1-3).
function startbildschirm(weiter){
  // Live-Wunsch 14.10.2026: senkrecht "Neues Spiel", "Ab zum Strand" (nach einem Pro-Run, bleibt), "Statistiken" (alle Spiele,
  // nur was es schon gibt). Die Testzugaenge liegen unter "Testzugang" – sichtbar erst, wenn man im Menue 3 s X haelt.
  // Hoch/runter (Stick, D-Pad, Pfeile) waehlen, A / Enter startet, B / Esc zurueck. In der Test-Leiste: links/rechts.
  // Live-Wunsch 16.10.2026 (wie "Das Geheimland"): schon beim Laden steht das Ladebild (index.html #ladebild, von
  // tools/build_engine.ps1 eingesetzt) – kein blaues Engine-Bild mit HUD. Das Menue kommt erst, wenn das Spiel wirklich
  // bereit ist; dann wird der Hintergrund halb durchsichtig und man sieht die Eingangsszene vor der Schule – ohne Samu
  // (er kommt erst mit "Neues Spiel" aus der Tuer, introVorbereiten / weiter). Der erste Druck zaehlt.
  let el = document.getElementById('ladebild');
  if(!el){ el = document.createElement('div'); el.id = 'ladebild'; document.body.appendChild(el); }
  el.style.cssText = 'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;'
    + 'justify-content:center;background:radial-gradient(ellipse at center,#1d3a66,#050a18);color:#fff;font-family:system-ui,sans-serif;'
    + 'z-index:50;text-align:center;user-select:none;transition:background .8s;';
  let bereit = false;
  const TEST = [{ n: 2, t: 'E2' }, { n: 3, t: 'E3' }, { n: 4, t: 'E4' }, { n: 5, t: 'E5' }, { n: 6, t: 'E6' }, { n: 6, t: 'E6 Höhle', hoehle: true },
    { n: 6, t: 'E6 Zug', zug: true }, { n: 6, t: 'E6 Vulkan', vulkan: true }, { n: 6, t: 'Finale 1', finale: 1 }, { n: 6, t: 'Finale 2', finale: 2 }, { n: 6, t: 'Finale 3', finale: 3 }];
  const statDa = () => !!(story.statistikBloecke && story.statistikBloecke('gesamt').length);
  let testFrei = false, seite = 'haupt', wahl = 0, knoepfe = [];
  // "Ab zum Strand" (freies Spiel nach dem Pro-Run, 6 Tage): am 14.10.2026 vorerst herausgenommen, seit 26.10.2026 wieder da
  // (Live-Befund: nach dem 6-Tage-Sieg fehlte er im Hauptmenue)
  const HAUPT = () => [{ n: 1, t: 'Neues Spiel', echt: true }, ...(story.proGeschafft && story.proGeschafft() ? [{ n: 6, t: 'Ab zum Strand', strand: true, echt: true }] : []),
    ...(statDa() ? [{ t: 'Statistiken', stat: true }] : [])];   // ohne Testzugang (Live-Wunsch 26.10.2026: vor dem Verschenken raus)
  let OPT = HAUPT();
  const knopf = (o, i, breit) => '<button data-i="' + i + '" style="min-width:' + breit + 'px;height:44px;border-radius:10px;'
    + 'border:2px solid rgba(255,255,255,.45);background:rgba(255,255,255,.1);color:#fff;font:600 18px system-ui;'
    + 'cursor:pointer;transition:all .12s">' + o.t + '</button>';
  // Live-Befund 19.10.2026: "die Schrift rutscht beim Laden nach unten, als gaebe es zwei Startbildschirme". Das Ladebild in
  // index.html hatte unter dem Titel einen Platz von 120 px Mindesthoehe, das Ladebild hier keinen, das Menue einen anderen –
  // der Inhalt ist senkrecht zentriert, also sprang der Titel zweimal (index.html -> "wird geladen" -> Menue). Jetzt steht
  // der Titel in allen drei Faellen gleich, darunter ein Platz fester Hoehe (UNTER_H), in dem erst "wird geladen …" und dann
  // das Menue steht (oben ausgerichtet). index.html hat denselben Aufbau.
  const titel = '<div style="font-size:52px;font-weight:700;letter-spacing:1px">Reise nach Japan</div>'   // Untertitel: Live-Wunsch 02.11.2026
    + '<div style="font-size:clamp(16px,2.6vw,22px);margin-top:10px;opacity:.85">Ein Sommer ohne Eltern</div>';
  const UNTER_H = 210;
  const unter = (inhalt) => '<div style="height:' + UNTER_H + 'px;margin-top:34px;display:flex;flex-direction:column;align-items:center">' + inhalt + '</div>';
  function zeichnen(){
    if(!bereit){ el.innerHTML = titel + unter('<div style="font-size:16px;opacity:.75">wird geladen …</div>'); knoepfe = []; return; }
    if(seite === 'haupt'){ OPT = HAUPT();
      el.innerHTML = titel + unter('<div style="display:flex;flex-direction:column;gap:12px;align-items:center">'
        + OPT.map((o, i) => knopf(o, i, 230)).join('') + '</div>'
        + '<div style="font-size:14px;margin-top:18px;opacity:.7">Linker Stick / ↑ ↓ wählen · A / Enter starten</div>');
    } else if(seite === 'test'){ OPT = TEST;
      el.innerHTML = titel + '<div style="font-size:20px;margin-top:22px;opacity:.85">Testzugang</div>'
        + '<div style="display:flex;gap:10px;justify-content:center;margin-top:16px;flex-wrap:wrap;max-width:94vw">' + OPT.map((o, i) => knopf(o, i, 54)).join('') + '</div>'
        + '<div style="font-size:14px;margin-top:16px;opacity:.7">← → wählen · A / Enter starten · B / Esc zurück'
        + '<br><span style="font-size:12px;opacity:.8">E2–E6: direkt zur Etappe · E6 Höhle: direkt in den Autopiloten · E6 Zug: direkt in den Shinkansen · E6 Vulkan: Szene am Höhlenausgang, dann landen · Finale 1: gleich über der Piste (Pilot kreist, B = Sprung) · Finale 2: Rundflug an der C-400 · Finale 3: freier Fall hinter der Piste, dann Riesenwellen · Testzugänge zählen nicht in die Statistik</span></div>';
    } else if(seite === 'loeschen' || seite === 'sicher'){  // Live-Wunsch 14.10.: in den Statistiken 3 s X -> loeschen / zuruecksetzen
      const sicher = seite === 'sicher';
      OPT = sicher ? [{ t: 'Ja, ' + (loeschArt === 'alles' ? 'zurücksetzen' : 'löschen'), ja: true }, { t: 'Nein', nein: true }]
                   : [{ t: 'Alle Statistiken löschen', art: 'stat' }, { t: 'Gesamtes Spiel zurücksetzen', art: 'alles' }, { t: 'Abbrechen', nein: true }];
      const frage = !sicher ? 'Was möchtest du tun?'
        : loeschArt === 'alles' ? 'Wirklich alles zurücksetzen? Statistiken, Bestzeiten und „Ab zum Strand“ sind dann weg – wie beim ersten Spiel.'
        : 'Wirklich alle Statistiken und Bestzeiten löschen? „Ab zum Strand“ bleibt.';
      el.innerHTML = titel + '<div style="font-size:22px;font-weight:700;margin-top:20px">' + frage + '</div>'
        + '<div style="display:flex;flex-direction:column;gap:12px;align-items:center;margin-top:24px">' + OPT.map((o, i) => knopf(o, i, 300)).join('') + '</div>'
        + '<div style="font-size:14px;margin-top:18px;opacity:.7">↑ ↓ wählen · A / Enter · B / Esc zurück</div>';
    } else {                                               // Statistiken
      OPT = [];
      // rekord: undefined = keine Rekord-Spalte, '' = leer (Wert bleibt buendig), Text = in der Spalte rechts (wie im Abspann)
      const zeile = (k, v, gross, rekord) => rekord === undefined
        ? '<div style="display:flex;justify-content:space-between;gap:28px"><span style="opacity:.8">' + k + '</span><b>' + v + '</b></div>'
        : '<div style="display:grid;grid-template-columns:1fr auto 130px;gap:0 18px;align-items:baseline"><span style="opacity:.8">' + k + '</span><b style="text-align:right;font-variant-numeric:tabular-nums">' + v + '</b><span style="color:#ffd23f;font-weight:700;font-size:.9em">' + (rekord || '') + '</span></div>';
      el.innerHTML = titel + '<div style="font-size:24px;font-weight:700;margin-top:18px">Statistiken</div>'
        + '<div id="statliste" style="min-width:min(460px,90vw);max-height:62vh;overflow:auto;text-align:left;margin-top:6px;padding:0 10px">'
        + (story.statistikHtml ? story.statistikHtml('gesamt', zeile) : '') + '</div>'
        + '<div style="font-size:14px;margin-top:14px;opacity:.7">↑ ↓ blättern · B / Esc zurück · X 3 s halten: löschen / zurücksetzen</div>';
    }
    knoepfe = [...el.querySelectorAll('button')];
    knoepfe.forEach((b, i) => {
      b.addEventListener('pointerenter', () => { wahl = i; zeige(); });
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); wahl = i; zeige(); waehlen(); });
    });
    wahl = Math.min(wahl, Math.max(0, OPT.length - 1)); zeige();
  }
  function zeige(){
    knoepfe.forEach((b, i) => {
      const an = i === wahl;
      b.style.background = an ? '#ffd23f' : 'rgba(255,255,255,.1)';
      b.style.color = an ? '#1a1a1a' : '#fff';
      b.style.borderColor = an ? '#ffd23f' : 'rgba(255,255,255,.45)';
      b.style.transform = an ? 'scale(1.08)' : 'none';
    });
  }
  // Bereit? Samu geladen, die Flugzeug-Modelle der Engine fertig, ein paar Bilder gezeichnet (Shader fertig, kein
  // Ruckeln beim ersten Schritt) – spaetestens nach START_MAX s trotzdem
  zeichnen();
  const START_BILDER = 30, START_MAX = 25, t0 = performance.now(); let bilder = 0;
  (function warte(){
    bilder++;
    const modelle = typeof GLB_CONFIG === 'undefined' || Object.keys(GLB_CONFIG).every(n => !GLB_CONFIG[n].data() || glbTemplates[n]);
    if((samu.obj && modelle && bilder >= START_BILDER) || performance.now() - t0 > START_MAX * 1000){
      bereit = true; el.style.background = 'rgba(0,0,0,.5)'; zeichnen(); return;
    }
    requestAnimationFrame(warte);
  })();
  let los = false;
  let loeschArt = null;
  function zurueck(){ if(seite === 'sicher' || seite === 'loeschen'){ seite = 'stat'; wahl = 0; zeichnen(); return; } if(seite !== 'haupt'){ seite = 'haupt'; wahl = 0; zeichnen(); } }
  // Loeschen: 'stat' = Statistik + Bestzeiten (Ab zum Strand bleibt), 'alles' = alle Spielstaende (wie beim ersten Spiel)
  function loeschen(art){
    const keys = art === 'alles' ? ['statistik', 'highscores', 'pro', 'gesehen'] : ['statistik', 'highscores'];
    for(const k of keys) try { localStorage.removeItem('reise-nach-japan-' + k); } catch(e){}
    if(art === 'alles'){ location.reload(); return; }
    seite = 'haupt'; wahl = 0; zeichnen();
  }
  function waehlen(){
    if(!bereit) return;
    // Ton freischalten: die Knoepfe fangen Klick und Taste ab (stopPropagation), die Engine bekam sie nie – mit der Maus auf
    // "Neues Spiel" blieb es still (Live-Befund 20.10.2026). Jede Auswahl im Menue ist eine Nutzer-Geste, das reicht dem Browser.
    if(typeof armAudio === 'function'){ armAudio(); if(typeof audioArmed !== 'undefined') audioArmed = true; }
    const o = OPT[wahl]; if(!o) return;
    if(o.stat){ seite = 'stat'; wahl = 0; zeichnen(); return; }
    if(o.test){ seite = 'test'; wahl = 0; zeichnen(); return; }
    if(o.art){ loeschArt = o.art; seite = 'sicher'; wahl = 1; zeichnen(); return; }   // Rueckfrage, "Nein" vorausgewaehlt
    if(o.nein){ zurueck(); return; }
    if(o.ja){ loeschen(loeschArt); return; }
    start(o);
  }
  function start(o){
    if(story.updateLaedt){ zeigeLadeHinweis(); return; }           // erst die neue Version (Hinweis unten)
    if(los) return; los = true;
    el.remove();
    window.removeEventListener('keydown', taste, true); window.removeEventListener('keyup', tasteHoch, true);
    story.ton = true;
    story.gestartet = true;
    story.echtesSpiel = !!o.echt;                  // statistik.js: nur echte Spiele zaehlen
    // Live-Befund 18.10.2026 (Samu unsichtbar, nur der Schatten): introVorbereiten versteckt Samu bis zum Start, wieder
    // eingeblendet wurde er nur ueber 'Neues Spiel' (weiter). 'Ab zum Strand', Finale und alle Test-Einstiege liessen ihn
    // versteckt – samuWache blendete ihn dann jedes Bild aus. Jetzt bei jedem Start sichtbar.
    intro.versteckt = false; if(eva) eva.group.visible = true;
    if(!soundOn) toggleSound();      // die Geste erlaubt jetzt Audio: Ton an (D-Pad runter / N schaltet um)
    // Sprachausgabe freiraeumen: ein anderer Tab kann sie angehalten haben (siehe sprich, weiterAb)
    if(window.speechSynthesis){ window.speechSynthesis.cancel(); window.speechSynthesis.resume(); }
    const n = o.n;
    if(o.hoehle){ story.hoehleDirekt = true; springeZu(n); return; }
    if(o.strand){ story.freiesSpiel = true; finaleDirekt(1); return; }   // nach dem Pro-Run: am Strand, alles frei
    if(o.finale){ finaleDirekt(o.finale); return; }   // Test: Finale (finale.js) – nur Globus Tokio -> Fukuoka
    if(o.zug){ story.zugDirekt = true; springeZu(n); return; }         // Test: direkt in den Shinkansen (etappe6c.js)
    if(o.vulkan){ story.vulkanDirekt = true; springeZu(n, 5); return; } // Test: Szene am Hoehlenausgang, bisher 5 Tage
    if(n > 1){ springeZu(n); return; }
    weiter();
  }
  function schritt(d){ if(!OPT.length) return; wahl = (wahl + d + OPT.length) % OPT.length; zeige(); }
  function blaettern(d){ const l = el.querySelector('#statliste'); if(l) l.scrollTop += d * 60; }
  // X 3 s halten: in den Statistiken loeschen / zuruecksetzen (der Testzugang ist seit 26.10.2026 raus)
  let xSeit = 0;
  function xPruefen(gedrueckt){
    if(!gedrueckt){ xSeit = 0; return; }
    if(!xSeit) xSeit = performance.now();
    if(performance.now() - xSeit > 3000){
      if(seite === 'stat'){ xSeit = Infinity; seite = 'loeschen'; wahl = 2; zeichnen(); return; }   // erst nach dem Loslassen wieder
    }
  }
  let xTaste = false;
  function taste(e){
    if(los || !bereit) return;
    const quer = seite === 'test';
    if(e.code === 'KeyX'){ e.preventDefault(); e.stopPropagation(); xTaste = true; return; }
    if(e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyB'){ e.preventDefault(); e.stopPropagation(); zurueck(); return; }
    const vor = quer ? (e.code === 'ArrowRight' || e.code === 'KeyD') : (e.code === 'ArrowDown' || e.code === 'KeyS');
    const rueck = quer ? (e.code === 'ArrowLeft' || e.code === 'KeyA') : (e.code === 'ArrowUp' || e.code === 'KeyW');
    if(vor || rueck){ e.preventDefault(); e.stopPropagation(); if(seite === 'stat') blaettern(vor ? 1 : -1); else schritt(vor ? 1 : -1); return; }
    if(e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter'){ e.preventDefault(); e.stopPropagation(); waehlen(); }
  }
  function tasteHoch(e){ if(e.code === 'KeyX') xTaste = false; }
  window.addEventListener('keydown', taste, true); window.addEventListener('keyup', tasteHoch, true);
  // Gamepad: Stick/D-Pad waehlen, A startet, B zurueck, X 3 s halten = Testzugang (Flanken, damit nichts durchrutscht).
  // Erster Druck zaehlt (Live-Befund wie im Geheimland: Chrome meldet einen Controller oft erst mit dem ersten
  // Tastendruck – dann ist A beim ersten Sehen schon unten): unbekannt = "war oben"; vor dem Menue gedrueckt zaehlt nicht.
  let prevA = null, prevB = null, prevV = null, prevR = null;
  addEventListener('gamepadconnected', (e) => { const gp = e.gamepad; if(!los && bereit && seite === 'haupt' && gp && gp.buttons[0] && gp.buttons[0].pressed){ prevA = true; waehlen(); } });
  (function pad(){
    if(los) return;
    if(!bereit){ for(const gp of (navigator.getGamepads ? navigator.getGamepads() : [])) if(gp){ prevA = !!(gp.buttons[0] && gp.buttons[0].pressed); break; } requestAnimationFrame(pad); return; }
    let xPad = false;
    for(const gp of (navigator.getGamepads ? navigator.getGamepads() : [])){
      if(!gp) continue;
      const quer = seite === 'test', ax = quer ? (gp.axes[0] || 0) : (gp.axes[1] || 0);
      const vorK = quer ? 15 : 13, rueckK = quer ? 14 : 12;
      const a = !!(gp.buttons[0] && gp.buttons[0].pressed), bb = !!(gp.buttons[1] && gp.buttons[1].pressed);
      xPad = !!(gp.buttons[2] && gp.buttons[2].pressed);
      const v = ax > 0.5 || !!(gp.buttons[vorK] && gp.buttons[vorK].pressed);
      const r = ax < -0.5 || !!(gp.buttons[rueckK] && gp.buttons[rueckK].pressed);
      if(seite === 'stat'){ if(v) blaettern(0.15); if(r) blaettern(-0.15); }
      else { if(v && prevV === false) schritt(1); if(r && prevR === false) schritt(-1); }
      if(bb && prevB === false) zurueck();
      if(a && prevA !== true){ waehlen(); if(los) return; }
      prevA = a; prevB = bb; prevV = v; prevR = r;
      break;
    }
    xPruefen(xTaste || xPad);
    requestAnimationFrame(pad);
  })();
}

// ---- TEST: direkt zu Etappe n springen ------------------------------------------------------
// Etappe 1 laeuft normal. Fuer Etappe n > 1 tut das Spiel so, als waeren die Etappen davor mit dem
// sicheren Weg (4 Tage) geschafft: Reise und Tage vorbelegt, dann die Globus-Reise nach Etappe n.
// tageBisher (optional): so viele Tage sind nach der Globus-Reise vergangen (Test "E6 Vulkan": 5 = jede Etappe 1 Tag)
function springeZu(n, tageBisher){
  intro.phase = 'aus';
  hudSichtbar(true);
  if(intro.rede) intro.rede.abbrechen();
  story.e1aufraeumen && story.e1aufraeumen();
  story.reise = [];
  for(let i = 0; i < n - 1; i++) story.reise.push(i);     // 0 .. n-2 schon besucht
  story.e1weg = story.e1weg || 'uboot';
  story.e2weg = story.e2weg || 'transall';
  const letzte = tageBisher ? 1 : 4;
  story.tage = tageBisher ? tageBisher - letzte : (n - 2) * 4;   // die Etappen vor der letzten Reise
  story.etappe = n - 1;
  story.phase = 'reise';
  const text = tageVergangen(letzte) + ' (Test-Sprung) · noch ' + (42 - story.tage) + ' von 42 Tagen';
  story.globusReise(n - 1, text, () => {
    story.etappe = n;
    story.spaeter(0, () => { if(typeof blendenSofort === 'function') blendenSofort(); });   // Licht am neuen Ort gleich richtig (Engine)
    if(n === 2 && story.etappe2Start){ hinweis(''); story.etappe2Start(); return; }
    if(n === 3 && story.etappe3Start){ hinweis(''); story.etappe3Start(); return; }
    if(n === 4 && story.etappe4Start){ hinweis(''); story.etappe4Start(); return; }
    if(n === 5 && story.etappe5Start){ hinweis(''); story.etappe5Start(); return; }
    if(n === 6 && story.etappe6Start){ hinweis(''); story.etappe6Start(); return; }
    platzhalter('Etappe ' + n + ' (folgt) – Tag ' + story.tage + ' von 42');
  });
}
story.springeZu = springeZu;
// Test "Finale 1/2": wie springeZu(6), aber ohne Globus nach Japan und ohne Tokio-Szene – im Schwarzen Etappe 6 aufbauen,
// dann gleich die Ankunft (Globus Tokio -> Fukuoka, danach der Strand mit der C-400)
function finaleDirekt(nr){
  intro.phase = 'aus'; hudSichtbar(true);
  if(intro.rede) intro.rede.abbrechen();
  story.e1aufraeumen && story.e1aufraeumen();
  story.reise = [0, 1, 2, 3, 4, 5];
  story.e1weg = story.e1weg || 'uboot'; story.e2weg = story.e2weg || 'transall';
  story.tage = nr === 2 ? 11 : 5;                       // + 1 Tag Ankunft = 6 bzw. 12 (Finale 1 und 3: Stufe 1)
  story.etappe = 6; story.finaleDirekt = nr;
  schwarz('', 0.1, () => { if(story.etappe6Start) story.etappe6Start(); });
}
story.finaleDirektStart = finaleDirekt;
story.sprich = sprich;
// Alle laufenden und wartenden Ansagen beenden (etappe6b.js: vor der Erklaerung in der Hoehle – sonst wartete sie hinter
// "Startsequenz abgeschlossen" und kam erst, als man schon selbst flog, Live-Befund 22.10.2026)
story.stilleAlle = () => { for(const r of [...reden]) r.abbrechen(); };
story.hinweis = hinweis;
// Alle Etappen-Enden laufen ueber story.etappeEnde (Live-Befund 14.10.: X-Wing, U-Boot, Mond/Mars und Absturz riefen die
// Funktion direkt auf – Reiselog und Statistik haengen an story.etappeEnde, die Etappen fehlten im Abspann)
story.etappeEnde = (t, w) => etappeEnde(t, w);

// ---- Schule ----------------------------------------------------------------------------------
// Einfaches Schulgebaeude (kein Modell vorhanden). Steht mit der Tuer zum Strand.
function baueSchule(x, z, yaw){
  const g = new THREE.Group();
  const wand  = new THREE.MeshLambertMaterial({ color: 0xe8d9b5 });
  const dach  = new THREE.MeshLambertMaterial({ color: 0x8a3b2a });
  const glas  = new THREE.MeshLambertMaterial({ color: 0x3d5a73 });
  const tuerM = new THREE.MeshLambertMaterial({ color: 0x5b3a22 });
  const B = 32, H = 9, T = 14;
  const haus = new THREE.Mesh(new THREE.BoxGeometry(B, H, T), wand);
  haus.position.y = H/2; g.add(haus);
  const d = new THREE.Mesh(new THREE.BoxGeometry(B + 1.5, 0.8, T + 1.5), dach);
  d.position.y = H + 0.4; g.add(d);
  // Fenster in zwei Reihen auf der Vorderseite (-Z ist vorne, wie bei der Engine)
  for(let r = 0; r < 2; r++){
    for(let k = -3; k <= 3; k++){
      if(r === 0 && k === 0) continue;               // dort ist die Tuer
      const f = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), glas);
      f.position.set(k * 4.2, 2.6 + r * 3.6, -T/2 - 0.02); f.rotation.y = Math.PI; g.add(f);
    }
  }
  const tuer = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.0), tuerM);
  tuer.position.set(0, 1.5, -T/2 - 0.03); tuer.rotation.y = Math.PI; g.add(tuer);
  // Schild ueber der Tuer
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#1d3b6a'; cx.fillRect(0, 0, 512, 128);
  cx.fillStyle = '#fff'; cx.font = 'bold 72px system-ui,sans-serif';
  cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('AEG', 256, 66);   // Live-Wunsch 09.10.2026
  const schild = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
  schild.position.set(0, 4.0, -T/2 - 0.04); schild.rotation.y = Math.PI; g.add(schild);
  g.traverse(o => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(x, evaFootY(x, z) - 0.05, z);
  g.rotation.y = yaw;
  welt(1).add(g);
  return g;
}

// ---- Intro -----------------------------------------------------------------------------------
// Text vom User ueberarbeitet (09.10.2026, SPRECHTEXTE.md). "…" gibt in der Sprachausgabe eine kurze Pause.
const INTRO_TEXT = [
  'Endlich… Ferien!',
  'Samu hat ein riesiges Ziel: Er ist eingeladen, den Sommer bei einem Freund in Japan zu verbringen!',
  'Das Problem? Er hat kein Geld für ein Flugticket… und seine Eltern helfen ihm nicht.',
  'Also nimmt Samu die Sache selbst in die Hand. Er macht sich auf eigene Faust auf den Weg!',
  'Sechs ganze Wochen hat er Zeit. Vor ihm liegen knifflige Rätsel, wilde Fahrzeuge… und das vielleicht größte Abenteuer seines Lebens!',
];
const INTRO_GEH = 0.3;     // Stick-Ausschlag beim Gehen im Intro (EVA_SPEED * 0.3 ≈ 1,8 m/s)
const INTRO_WEG = 7;       // m: so weit geht er von der Schultuer weg, dann bleibt er stehen
const INTRO_FAHRT = 9;     // s: Kamera faehrt von vorne auf Samu zu
const INTRO_DREH  = 7;     // s: Kamera kreist 180° hinter ihn

// Startpunkt vor der Schultuer. Nach dem Intro sollen X-Wing und U-Boot BEIDE im Bild sein, links
// und rechts vor Samu, keines direkt voraus. Das U-Boot liegt draussen am Liegeplatz (~375 m von
// der Inselmitte), der X-Wing auf dem Land (~235 m) – eine feste Formel passt deshalb nicht.
// Gesucht wird im Raster ein freier Platz, von dem beide 60-260 m entfernt sind, zusammen unter
// 70 Grad liegen (Bildbreite ~87 Grad) und moeglichst gleich weit weg sind. Hinter Samu muss Platz
// fuer die Schule sein, und der Weg von der Tuer (INTRO_WEG) muss frei sein.
function introPlatz(){
  if(story.e1introPlatz) return story.e1introPlatz();      // Festland (etappe1.js): Samu vor der Schultuer, Blick aufs Meer
  const info = islandInfo(0, 0);
  const bl = harborSubLocal(0, 0);
  const xp = story.xwingPlatz;
  const rg = ubootRingPlatz();
  const sx = rg ? rg.x : xp.x + 70, sz = rg ? rg.z : xp.z;   // U-Boot-Seite = Einstiegsring
  const frei = (x, z) => isOnLand(x, z) && !hitsBuilding(x, ISLAND_Y + 1, z, false);
  let best = null, bestWert = Infinity;
  for(let x = info.wx - 250; x <= info.wx + 250; x += 10){
    for(let z = info.wz - 250; z <= info.wz + 250; z += 10){
      if(!frei(x, z)) continue;
      const d1 = Math.hypot(xp.x - x, xp.z - z), d2 = Math.hypot(sx - x, sz - z);
      if(d1 < 45 || d2 < 45 || d1 > 160 || d2 > 160) continue;
      const a1 = Math.atan2(xp.x - x, xp.z - z), a2 = Math.atan2(sx - x, sz - z);
      let dw = Math.abs(a1 - a2); if(dw > Math.PI) dw = 2 * Math.PI - dw;
      if(dw > 70 * Math.PI / 180) continue;
      // Blick auf die Mitte; Schule 8,5 m dahinter (+ Gebaeudebreite) und Weg nach vorn frei?
      const mx = (xp.x + sx) / 2 - x, mz = (xp.z + sz) / 2 - z, ml = Math.hypot(mx, mz) || 1;
      const fx = mx / ml, fz = mz / ml;
      let ok = true;
      for(const [b, q] of [[8.5, 0], [8.5, 15], [8.5, -15], [14, 0]]){
        if(!frei(x - fx * b - fz * q, z - fz * b + fx * q)) { ok = false; break; }
      }
      for(let s = 0; s <= INTRO_WEG + 4 && ok; s += 2) ok = frei(x + fx * s, z + fz * s);
      if(!ok) continue;
      const wert = Math.abs(d1 - d2) + Math.abs(dw * 180 / Math.PI - 55);   // gleich weit, ~55 Grad
      if(wert < bestWert){ bestWert = wert; best = { x, z, fx, fz }; }
    }
  }
  if(!best){   // Notfall: zwischen beiden, Richtung Inselmitte versetzt
    const x = (xp.x + sx) / 2 * 0.4, z = (xp.z + sz) / 2 * 0.4;
    const mx = (xp.x + sx) / 2 - x, mz = (xp.z + sz) / 2 - z, ml = Math.hypot(mx, mz) || 1;
    best = { x, z, fx: mx / ml, fz: mz / ml };
  }
  // Startpunkt = Schultuer; er geht INTRO_WEG nach vorn und steht dann am gefundenen Platz
  const x0 = best.x - best.fx * INTRO_WEG, z0 = best.z - best.fz * INTRO_WEG;
  return { x: x0, z: z0, yaw: Math.atan2(-best.fx, -best.fz),        // Gesicht -Z
           schuleX: x0 - best.fx * 8.5, schuleZ: z0 - best.fz * 8.5 };
}

const intro = story.intro = { phase: 'aus', t: 0, rede: null, fertigRede: false };

function hudSichtbar(an){
  document.body.classList.toggle('filmszene', !an);
}
story.hudSichtbar = hudSichtbar;      // finale.js: Snowboard/Surfen ohne HUD
// Zu Fuss (Samu laeuft, kein Fahrzeug, kein Schlauchboot/Rover) kein HUD: links die Anzeige, Radar und Gyroskop
// aus (Live-Wunsch 14.10.2026) – in allen Etappen. In Fahrzeugen bleibt alles wie bisher. #big bleibt sichtbar.
function hudZuFuss(){
  if(!document.getElementById('zufuss-css')){
    const st = document.createElement('style'); st.id = 'zufuss-css';
    // Live-Wunsch 18.10.2026: im Fahrzeug links nur noch Hoehe, Speed, Schub – die Zeile 'Modell:' oben und die Statuszeile
    // unten (Symbol, ggf. Pfeil) entfallen. Sie bleiben im DOM (die Engine schreibt weiter hinein), sind nur unsichtbar.
    // Im All (Live-Wunsch 19.10.2026) kein Gyroskop: dort gibt es kein Oben und Unten. visibility statt display, damit der
    // Schubbalken (schubWieJFG) sich dann unter das Radar setzt.
    st.textContent = 'body.zufuss #hud, body.zufuss #radar, body.zufuss #gyro, body.zufuss #pad, body.imall #gyro { visibility: hidden; }'
      + ' #hud > div:first-child, #hud #status { display: none; }';
    document.head.appendChild(st);
  }
  const an = !!(eva && !eva.boat && !eva.rover);
  if(document.body.classList.contains('zufuss') !== an) document.body.classList.toggle('zufuss', an);
  const all = locale === 'space';
  if(document.body.classList.contains('imall') !== all) document.body.classList.toggle('imall', all);
}
function introVorbereiten(){
  if(!document.getElementById('filmszene-css')){
    const st = document.createElement('style'); st.id = 'filmszene-css';
    st.textContent = 'body.filmszene #hud, body.filmszene #radar, body.filmszene #gyro, '
      + 'body.filmszene #pad, body.filmszene #big { visibility: hidden; }';
    document.head.appendChild(st);
  }
  hudSichtbar(false);
  const ip = introPlatz();
  if(story.e1festlandBauen) story.e1festlandBauen();
  story.schule = baueSchule(ip.schuleX, ip.schuleZ, ip.schuleYaw !== undefined ? ip.schuleYaw : ip.yaw);
  const g = eva.group;
  g.position.set(ip.x, evaFootY(ip.x, ip.z), ip.z);
  eva.yaw = ip.yaw; g.rotation.y = ip.yaw;
  intro.start = { x: ip.x, z: ip.z };
  samu.last = null;
  intro.phase = 'warten'; intro.t = 0;
  // Eingangsszene ohne Samu (Live-Wunsch 16.10.): er kommt erst aus der Schultuer, wenn das Spiel wirklich laeuft
  intro.versteckt = true;
  startbildschirm(() => {
    intro.versteckt = false; if(eva) eva.group.visible = true;
    intro.phase = 'laeuft'; intro.t = 0;
    intro.rede = sprich(INTRO_TEXT, () => { intro.fertigRede = true; });
  });
}

// Phasen: warten (Startbildschirm) -> laeuft (Kamerafahrt, Samu geht allein) -> frei (Schwenk
// fertig, Ansage laeuft noch: Samu ist steuerbar, nur Einsteigen/Reset warten) -> aus.
function introDt(dt){
  if(intro.phase !== 'laeuft' && intro.phase !== 'frei') return;
  intro.t += dt;
  if(intro.phase === 'laeuft' && intro.t > INTRO_FAHRT + INTRO_DREH){
    intro.phase = 'frei';
    hudSichtbar(true);
    evaOrbit = 0; evaPitch = 0;
  }
  if(intro.phase === 'frei' && intro.fertigRede) introEnde();
}

function introEnde(){
  const warFrei = intro.phase === 'frei';
  intro.phase = 'aus';
  hudSichtbar(true);
  if(!warFrei){ evaOrbit = 0; evaPitch = 0; }
  if(story.onIntroEnde) story.onIntroEnde();
}
// steuerbar = nach dem Schwenk (frei) oder nach dem Intro (aus)
function steuerbar(){ return intro.phase === 'aus' || intro.phase === 'frei'; }
story.steuerbar = steuerbar;

function hookIntro(){
  // Im Intro geht Samu von allein; die Spielereingaben werden ignoriert.
  const updateEvaOrig = updateEva;
  updateEva = function(dt, inp){
    if(intro.phase === 'warten'){ tricks.ausschlag = 0; return updateEvaOrig(dt, {}); }
    if(intro.phase === 'laeuft'){
      const s = intro.start, p = eva.group.position;
      const geht = Math.hypot(p.x - s.x, p.z - s.z) < INTRO_WEG;
      tricks.ausschlag = geht ? 0.3 : 0;                      // Animation: gehen bzw. stehen
      return updateEvaOrig(dt, { pitch: geht ? -INTRO_GEH : 0 });
    }
    if(sw.aktiv){ schwimmUpdate(dt, inp); return; }
    const e = samuEingabe(inp), vx = eva.group.position.x, vz = eva.group.position.z;
    const r = updateEvaOrig(dt, e);
    insWasserVoraus(inp); luftInsWasser(e, dt, vx, vz);
    return r;
  };
  // Einsteigen (Y) und Reset (R) erst nach der Ansage. Y abseits der Fahrzeuge = Twirl (samuTasten).
  const introAktiv = () => intro.phase !== 'aus';     // Einsteigen erst, wenn die Ansage fertig ist
  const boardYOrig = evaBoardY;
  evaBoardY = function(){ if(introAktiv() || !amFahrzeug()) return; return boardYOrig.apply(this, arguments); };
  const resetO = resetPlane;
  resetPlane = function(){ if(introAktiv()) return; return resetO.apply(this, arguments); };
  // B ist zu Fuss Moonwalk statt Huepfen; gesprungen wird mit A (samuTasten -> evaJumpOrig)
  evaJumpOrig = evaJump;
  evaActionB = function(){};
  // Modellwechsel (M / D-Pad rechts) gibt es im Spiel nicht – Fahrzeuge waehlt die Geschichte
  cycleModel = function(){};
  // Die Kamera bleibt stehen (Live-Wunsch 02.11.2026, wie im Geheimland): mit dem rechten Stick gedreht oder gehoben, bleibt sie so,
  // solange Samu steht – erst wenn er laeuft, springt oder moonwalkt, gleitet sie wie bisher zurueck; X stellt sie zurueck
  // (story.kameraStandard). Die Engine zieht ohne Eingabe jedes Bild um k zurueck – darum vorher um genau so viel vergroessert.
  const camHalten = updateCamera;
  updateCamera = function(){
    const aktiv = Math.abs(lookX) > 0.01 || Math.abs(lookY) > 0.01;
    if(eva && !aktiv && (typeof sideView === 'undefined' || sideView === 0) && !story.kameraZurueck()){
      const k = Math.min(1, EVA_LOOK_RETURN * dtCam);
      if(k < 0.9){ const o = evaOrbit, p = evaPitch; evaOrbit = o / (1 - k); evaPitch = p / (1 - k);
        try { return camHalten.apply(this, arguments); } finally { evaOrbit = o; evaPitch = p; } }
    }
    return camHalten.apply(this, arguments);
  };
  // Kamera: erst vorne (Gesicht), langsam heran, dann 180° nach hinten herum.
  const camOrig = updateCamera;
  updateCamera = function(){
    if(eva && sw.aktiv && steuerbar()){
      const pe = eva.group.position, yaw = eva.yaw + evaOrbit;
      // beim Eintauchen bleibt die Kamera ueber Wasser: sie rechnet mit der Schwimmhoehe statt der Tauchtiefe (Live-Wunsch 02.11.2026)
      const p = sw.eintauchen ? { x: pe.x, y: Math.max(pe.y, seaYAt(pe.x, pe.z) - SCHWIMM_TIEF), z: pe.z } : pe;
      const tief = seaYAt(p.x, p.z) - p.y;                     // wie weit unter der Oberflaeche
      const k = Math.min(1, Math.max(0, (tief - 0.5) / 2));    // 0 = an der Oberflaeche, 1 = getaucht
      const dist = 6 - 2 * k, hoch = 2.2 - 1.8 * k;
      const soll = new THREE.Vector3(p.x + Math.sin(yaw) * dist, p.y + hoch, p.z + Math.cos(yaw) * dist);
      if(sideView !== 0){
        // von links / rechts: quer zur Blickrichtung, auf Hoehe von Samu
        const qx = Math.cos(eva.yaw), qz = -Math.sin(eva.yaw);
        soll.set(p.x + qx * 6 * sideView, p.y + 0.6 + 0.6 * (1 - k), p.z + qz * 6 * sideView);
      }
      camera.position.lerp(soll, Math.min(1, 6 * dtCam));
      camera.up.set(0, 1, 0);
      camera.lookAt(p.x, p.y + 0.4, p.z);
      return;
    }
    if(!eva || (intro.phase !== 'warten' && intro.phase !== 'laeuft')) return camOrig();   // ab 'frei': normale Kamera
    const p = eva.group.position, yaw = eva.yaw;
    let a, dist, hoch;
    const t = intro.phase === 'warten' ? 0 : intro.t;
    if(t < INTRO_FAHRT){
      const k = t / INTRO_FAHRT, e = k * k * (3 - 2 * k);
      a = 0; dist = 16 - 9 * e; hoch = 2.2 - 0.6 * e;
    } else {
      const k = Math.min(1, (t - INTRO_FAHRT) / INTRO_DREH), e = k * k * (3 - 2 * k);
      a = Math.PI * e; dist = 7; hoch = 1.6 + 1.0 * e;
    }
    // a = 0: vor ihm (Blickrichtung -Z gedreht um yaw), a = PI: hinter ihm
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const ox = fx * Math.cos(a) - fz * Math.sin(a);
    const oz = fz * Math.cos(a) + fx * Math.sin(a);
    camera.up.set(0, 1, 0);
    camera.position.set(p.x + ox * dist, p.y + hoch, p.z + oz * dist);
    camera.lookAt(p.x, p.y + SAMU_H * 0.65, p.z);
  };
}

// ---- Schwimmen -------------------------------------------------------------------------------
// Laeuft Samu ins Meer, schwimmt er (statt im Schlauchboot zu sitzen): linker Stick bewegt und
// dreht ihn, rechter Stick vor taucht ab, zurueck taucht auf (Tastatur: E / Q). An Land steht er wieder auf.
// Live-Wunsch 19.10.2026: wie im Geheimland (vorher RT ab / LT auf). Beim Schwimmen kippt der rechte Stick deshalb die
// Kamera nicht mehr (hookSchwimmen, readInput); herum schauen (links/rechts) geht weiter.
const SCHWIMM_V   = 1.8;     // m/s
const TAUCH_V     = 1.4;     // m/s auf und ab
// Live-Befund 20.10.2026: "beim Schwimmen ist Samu oft genau unter der Wasserlinie, ueber Wasser unsichtbar". Gemessen liegt sein
// Koerper in der Schwimm-Haltung 0,2 bis 0,9 m ueber dem Ursprung (Mitte 0,6) – mit 0,9 m Tiefe reichte selbst der hoechste Punkt
// nur bis an die Oberflaeche. 0,65: Koerpermitte knapp unter Wasser, Ruecken und Kopf (obere 20 %) 0,1 bis 0,25 m darueber.
const SCHWIMM_TIEF = 0.70;   // m: so tief liegt der Ursprung an der Oberflaeche im Wasser (Live-Wunsch 23.10.2026: 5 cm tiefer)
const SCHWIMM_GRUND = 0.6;  // m: so dicht taucht er an den Grund (Koerper in der Schwimmhaltung ab 0,2 m ueber dem Ursprung; vorher 1,0)
const SCHWIMM_STEH = 0.8;   // m: so flach (Grund unter der Oberflaeche) steht er wieder (wie WAT_TIEF / WAT3)
const SCHWIMM_STEG = 0.4;   // m: liegt der Boden hoeher ueber dem Wasser, ist es ein Steg ueber ihm (Planken 0,75 m)
const sw = story.schwimm = { aktiv: false };

// Geht er weiter, und der naechste Schritt ist tiefes Wasser: gleich schwimmen (Live-Befund 23.10.2026: "Samu laeuft noch ewig
// auf der Stelle, bevor es zum Schwimmen umschaltet" – die Engine schaltet erst um, wenn er ganz feststeckt; schraeg zum Ufer
// rutschte er gemessen 9 s an der Kante der Watzone entlang). Nicht von oben (Steg, Kai): dort faellt er wie bisher hinunter.
// Im Sprung ueber die Kaikante (oder einen Steg) hinaus ins Wasser (Live-Wunsch 02.11.2026: mit allen Spruengen ins Wasser springen): die
// Engine haelt Samu in der Luft an der Kante fest (offenes Wasser ist fuer sie kein Boden) – kommt er nicht voran, obwohl er laeuft, und
// liegt vor ihm offenes Wasser unter ihm, geht es hier weiter; er faellt hinein und schwimmt (evaEnterDinghy an der Wasserlinie)
function luftInsWasser(inp, dt, vx, vz){
  if(!eva || eva.onGround || sw.aktiv || eva.boat || eva.rover || locale !== 'earth' || tricks.aktiv) return;   // global-ok: Engine
  const f = Math.abs(inp.pitch || 0); if(f < 0.1) return;
  const g = eva.group.position, soll = EVA_SPEED * Math.min(1, f) * dt;                                    // global-ok: Engine
  if(Math.hypot(g.x - vx, g.z - vz) > soll * 0.5) return;                                                 // er kommt voran: nichts tun
  const px = g.x - Math.sin(eva.yaw) * soll, pz = g.z - Math.cos(eva.yaw) * soll;
  if(!evaSolid(px, pz) && isOpenWater(px, pz) && g.y > seaYAt(px, pz) + 0.3 && !hitsBuilding(px, g.y + 1, pz, false)){ g.x = px; g.z = pz; }
}
const ueberWasser = (x, z) => !evaSolid(x, z) && isOpenWater(x, z) && eva.group.position.y > seaYAt(x, z) + 0.3;   // Twirl-Sprung ins Wasser
function insWasserVoraus(inp){
  if(!eva || sw.aktiv || eva.boat || eva.rover || !eva.onGround || locale !== 'earth' || -(inp.pitch || 0) < 0.1) return;
  const g = eva.group.position, px = g.x - Math.sin(eva.yaw) * 0.6, pz = g.z - Math.cos(eva.yaw) * 0.6;
  if(evaSolid(px, pz) || !isOpenWater(px, pz)) return;
  // von oben (Kai, Steg): ueber die Kante setzen und fallen lassen – die Engine faengt ihn an der Wasserlinie auf (schwimmt);
  // vorher lief er dort gegen eine unsichtbare Wand, bis er genau senkrecht zur Kante stand (Live-Befund 23.10.2026)
  if(g.y > seaYAt(px, pz) + 0.4){ g.x = px; g.z = pz; eva.onGround = false; if(eva.vy > 0) eva.vy = 0; return; }
  evaEnterDinghy(px, pz);
}
// Eintauchen (Live-Wunsch 02.11.2026: "ein Untertauchen und gleich wieder Auftauchen zum Schwimmen, als wuerde ein Orca springen"; vorher
// setzte das Schwimmen ihn hart auf die Schwimmhoehe): wer schneller als ab m/s ins Wasser faellt, taucht mit dem Schwung unter (mit = Anteil
// der Fallgeschwindigkeit), das Wasser bremst (bremse), der Auftrieb (auftrieb) traegt ihn weich zurueck nach oben (hoechstens hoch m/s);
// dabei gleitet er nach vorn weiter (vor m/s, wird langsamer) und neigt sich: abwaerts der Kopf nach unten, aufwaerts nach oben. Die
// Kamera bleibt dabei ueber Wasser (er kommt ja gleich wieder hoch).
// Kommt er von oben (Steg, Kai: das Schwimmen beginnt schon, wenn er noch ueber dem Wasser ist), faellt er erst sichtbar bis zur Oberflaeche
// (luft) – dort spritzt es und die Ringe laufen (platsch); vorher wurde er in einem Bild auf die Schwimmhoehe versetzt (holprig).
const EINTAUCH = { ab: 2.5, max: 7, mit: 1.0, auftrieb: 2.0, bremse: 1.0, hoch: 1.8, vor: 2.0, neigung: 0.9 };
function platsch(x, z, fall){
  if(story.spritzer) story.spritzer(x, seaYAt(x, z), z, 34, Math.min(1.8, 0.7 + fall * 0.12));
  if(story.wasserRing){ story.wasserRing(x, z, 1.0); setTimeout(() => story.wasserRing(x, z, 0.75), 280); }
}
function schwimmStart(x, z){
  const fall = -(eva.vy || 0), hoehe = eva.group.position.y - seaYAt(x, z), vorTempo = (tricks.aktiv === 'twirl' ? TWIRL.vor : (tricks.ausschlag || 0) * EVA_SPEED);   // vor dem Zuruecksetzen: wie schnell kam er herein
  sw.aktiv = true;
  const g = eva.group;
  g.position.set(x, seaYAt(x, z) - SCHWIMM_TIEF, z);
  // von oben hineingesprungen (Steg, Kaimauer): erst eintauchen wie ein Orca, dann weich wieder hoch (sw.eintauchen, schwimmUpdate) –
  // mit Spritzern und Ringen auf dem Wasser (wie der Orca, story.spritzer / story.wasserRing)
  if(fall > EINTAUCH.ab || hoehe > 0.15){ const luft = hoehe > 0; g.position.y = seaYAt(x, z) + (luft ? hoehe : -0.1);
    sw.eintauchen = { vy: -Math.min(Math.max(0, fall), EINTAUCH.max) * (luft ? 1 : EINTAUCH.mit), vor: Math.max(EINTAUCH.vor, vorTempo), luft };
    sw.eintauchen.y = g.position.y; if(!luft) platsch(x, z, fall); }   // ab hier rechnet das Eintauchen (nicht ab der Schwimmhoehe)
  else sw.eintauchen = null;
  eva.vy = 0; eva.onGround = true;
  evaJumpFrom = null;
}

function tauchEingabe(){
  let d = 0;
  if(keys['KeyE']) d -= 1;
  if(keys['KeyQ']) d += 1;
  if(gamepadIndex !== null){
    const gp = navigator.getGamepads()[gamepadIndex];
    if(gp){
      // rechter Stick wie das U-Boot: nach vorn (negativ) = abtauchen, zurueck = auftauchen
      const ry = gp.axes[3] || 0;
      if(Math.abs(ry) > 0.2) d += (ry - Math.sign(ry) * 0.2) / 0.8;
    }
  }
  return Math.max(-1, Math.min(1, d));
}

function schwimmUpdate(dt, inp){
  const g = eva.group;
  eva.yaw -= (inp.yaw || 0) * EVA_TURN * dt;
  g.rotation.y = eva.yaw;
  const v = -(inp.pitch || 0) * SCHWIMM_V;
  let nx = g.position.x - Math.sin(eva.yaw) * v * dt, nz = g.position.z - Math.cos(eva.yaw) * v * dt;
  const E = sw.eintauchen; if(E){ E.vor = Math.max(0, E.vor - E.vor * 1.2 * dt); nx -= Math.sin(eva.yaw) * E.vor * dt; nz -= Math.cos(eva.yaw) * E.vor * dt; }   // gleitet nach vorn weiter
  tricks.ausschlag = Math.abs(inp.pitch || 0);
  // Ans Ufer: wieder zu Fuss – eine Etappe kann den Ausstieg festlegen (story.schwimmAusstieg(x, z) -> { x, z } = dort hinaus,
  // false = Mauer: nicht weiter; undefined = wie immer). Hafen (Etappe 4): nur an der Leiter (Live-Wunsch 22.10.2026)
  // Grenzen (objekte.js): nicht durch Boote und Tiere hindurch
  if(story.schwimmSperre && story.schwimmSperre(g.position, nx, nz)){ nx = g.position.x; nz = g.position.z; }
  let mx = nx, mz = nz;
  // Flaches Wasser mit festem Grund (Fluss in Etappe 3, Watzone am Strand): dort steht er wieder (Live-Befund 23.10.2026: im
  // Fluss kam er dort nicht heraus, schwamm ueber dem ansteigenden Grund und am Ufer unter dem Steg sogar ueber den
  // Planken). Ein Steg ueber ihm (Grund hoeher als SCHWIMM_STEG ueber dem Wasser) ist kein Ausstieg – darunter schwimmt er durch.
  const seichtHier = () => { if(!evaSolid(nx, nz)) return false; const w = seaYAt(nx, nz, dt), f = evaFootY(nx, nz);
    return f > w - SCHWIMM_STEH && f < w + SCHWIMM_STEG; };
  // Watzone und seichtes Wasser nur, wenn er zum Ufer hin schwimmt (der Grund wird flacher): gleich nach dem Hineingehen
  // pendelte er sonst an schraegen Ufern zwischen Schwimmen und Waten und lief auf der Stelle (Live-Befund 23.10.2026, ~10 s)
  const zumUfer = seabedY(nx, nz) >= seabedY(g.position.x, g.position.z) - 0.005;
  if(evaSolid(nx, nz) && !isOpenWater(nx, nz) || isOnBeach(nx, nz) || isOnLand(nx, nz) || zumUfer && ((!story.watEigeneWelt() && story.watGrund(nx, nz) !== null) || seichtHier())){
    const a = story.schwimmAusstieg ? story.schwimmAusstieg(nx, nz) : undefined;
    if(a === false){ mx = g.position.x; mz = g.position.z; }      // an der Mauer: bleibt im Wasser
    else {
      const ax = a ? a.x : nx, az = a ? a.z : nz;
      sw.aktiv = false; sw.eintauchen = null; if(samu.obj) samu.obj.rotation.x = 0;
      g.position.set(ax, evaFootY(ax, az), az);
      eva.vy = 0; eva.onGround = true;
      return;
    }
  }
  nx = mx; nz = mz;
  g.position.x = nx; g.position.z = nz;
  const oben = seaYAt(nx, nz, dt) - SCHWIMM_TIEF;
  const unten = seabedY(nx, nz) + SCHWIMM_GRUND;
  let y = g.position.y + tauchEingabe() * TAUCH_V * dt;
  // ohne Tauch-Eingabe treibt er langsam nach oben – an der Oberflaeche (bis 0,4 m darunter) liegt er aber FEST auf der Sollhoehe:
  // die Duenung hebt und senkt das Wasser schneller als 0,4 m/s, er hing sonst staendig unter der Linie (Live-Befund 20.10.2026)
  if(tauchEingabe() === 0 && y < oben) y = (oben - y < 0.4) ? oben : Math.min(oben, y + 0.4 * dt);
  // die Oberflaeche geht vor: im flachen Wasser liegt "1 m ueber Grund" hoeher als sie – er schwamm dann in der Luft
  g.position.y = Math.min(oben, Math.max(unten, y));
  if(E){                                                         // eintauchen: abwaerts gebremst, dann weich hinauf an die Oberflaeche
    let ye = E.y === undefined ? g.position.y : E.y;
    if(E.luft){ E.vy -= 9.81 * dt; ye += E.vy * dt;                // noch in der Luft: faellt bis zur Oberflaeche
      const wy = oben + SCHWIMM_TIEF; if(ye <= wy - 0.1){ E.luft = false; platsch(nx, nz, -E.vy); E.vy *= EINTAUCH.mit; } }
    else { E.vy = Math.min(EINTAUCH.hoch, E.vy + (EINTAUCH.auftrieb - EINTAUCH.bremse * E.vy) * dt); ye += E.vy * dt; }
    if(ye <= unten){ ye = unten; if(E.vy < 0) E.vy = 0; }
    E.y = ye; const fig = samu.obj;
    if(!E.luft && E.vy > 0 && ye >= oben){ g.position.y = oben; sw.eintauchen = null;             // wieder oben: kleine Spritzer, ein Ring
      if(story.spritzer) story.spritzer(nx, oben + SCHWIMM_TIEF, nz, 12, 0.6); if(story.wasserRing) story.wasserRing(nx, nz, 0.6); }
    else { g.position.y = ye; if(fig) fig.rotation.x = Math.max(-EINTAUCH.neigung, Math.min(EINTAUCH.neigung, -Math.atan2(E.vy, Math.max(1, E.vor + 0.5)))); }
  }
  else if(samu.obj && Math.abs(samu.obj.rotation.x) > 0.001) samu.obj.rotation.x *= Math.max(0, 1 - 5 * dt);   // nach dem Auftauchen die Neigung weich zurueck
  eva.onGround = true;
  state.pos.copy(eva.planeAt);
  evaKmh = Math.abs(v) * 3.6;
}

// Waten (Live-Wunsch 09.10.2026, global): an Ufern mit Sandrand (Engine-Inseln, Festland mit isOnBeach) ist das Wasser auf
// den ersten WAT_W m flach. Dort steht Samu auf dem Grund; erst wo es tiefer als WAT_TIEF ist, schwimmt er (der Koerper
// ist dann etwa zur Haelfte im Wasser, Samu 1,55 m).
// 6 m breit wie im Geheimland (22.10.2026: das Kuestenprofil kommt fuer beide Spiele aus der Engine, kuesteTiefe; mit 14 m
// stand Samu weit draussen noch ueber 3 m tiefem Grund); 0,8 m tief statt 0,6, weil Samu groesser ist als Joshi
const WAT_W = 6, WAT_TIEF = 0.8;
// Abstand zur naechsten Sandkante, nur nahe am Ufer gesucht (0 = an der Kante, > WAT_W = tiefes Wasser)
function watAbstand(x, z){
  if(isOnLand(x, z) || isOnBeach(x, z)) return 0;
  for(let r = 2; r <= WAT_W; r += 2){
    for(let k = 0; k < 8; k++){ const a = k * Math.PI / 4; if(isOnBeach(x + Math.cos(a) * r, z + Math.sin(a) * r) || isOnLand(x + Math.cos(a) * r, z + Math.sin(a) * r)) return r; }
  }
  return Infinity;
}
// Grund in der Watzone: von der Wasserlinie (Sandkante) linear auf WAT_TIEF unter Wasser, danach der Engine-Grund
function watGrund(x, z){ const d = watAbstand(x, z); if(d === 0 || d === Infinity) return null; return seaYAt(x, z) - WAT_TIEF * (d / WAT_W) * 0.98; }
story.watGrund = watGrund;
function hookSchwimmen(){
  evaEnterDinghy = function(x, z){ if(eva && !eva.boat && !sw.aktiv) schwimmStart(x, z); };
  // Beim Schwimmen gehoert der rechte Stick (senkrecht) dem Tauchen – die Kamera soll dabei nicht kippen
  const leseOrig = readInput;
  readInput = function(){ const r = leseOrig.apply(this, arguments); if(sw.aktiv) lookY = 0; return r; };
  // Etappen mit eigener Wasserwelt (Fluss, Hafen, Wueste) haben eigene Regeln: dort nicht eingreifen
  const eigeneWelt = () => story.etappe >= 2 && story.etappe <= 4;
  const solidOrig = evaSolid, fussOrig = evaFootY, bedOrig = seabedY;
  evaSolid = function(x, z){ if(solidOrig.apply(this, arguments)) return true; return locale === 'earth' && !eigeneWelt() && watGrund(x, z) !== null; };
  evaFootY = function(x, z){ if(locale === 'earth' && !eigeneWelt()){ const g = watGrund(x, z); if(g !== null) return g; } return fussOrig.apply(this, arguments); };
  // Meeresboden: in der Watzone flach (sonst haengt der Engine-Grund dort bei -1,2 m ueber dem Watgrund und Samu
  // sieht unter Wasser einen Sockel)
  // Fische, Schiffe und Orcas fragen den Grund in jedem Bild ab. Auf offenem Meer kostete jede Abfrage 49 Land-/Strandpruefungen
  // (watAbstand sucht bis WAT_W m nach einer Sandkante) – in Etappe 6 rund 10 % der Bildzeit (Messung 26.12.2026). Das Gelaende
  // steht still: der Abstand wird je 1-m-Feld gemerkt (nur hier, fuer die Tiere; Samus Fuesse rechnen weiter genau).
  // Neu gerechnet wird, sobald sich die Welt aendert (Etappe, Vulkanszene ohne Festland) oder der Speicher zu voll wird.
  const watMerk = new Map(); let watStand = '';
  const watAbstandGemerkt = (x, z) => {
    const s = story.etappe + '|' + !!story.e6nurMeer; if(s !== watStand || watMerk.size > 200000){ watMerk.clear(); watStand = s; }
    const k = Math.round(x) + ',' + Math.round(z); let d = watMerk.get(k);
    if(d === undefined){ d = watAbstand(Math.round(x), Math.round(z)); watMerk.set(k, d); }
    return d;
  };
  seabedY = function(x, z, islands){ const r = bedOrig.apply(this, arguments);
    if(islands || locale !== 'earth' || eigeneWelt()) return r;      // Raster des Meeresbodens: unveraendert (Leistung)
    const d = watAbstandGemerkt(x, z); if(d === 0 || d === Infinity) return r;
    return Math.min(r, seaYAt(x, z) - WAT_TIEF * (d / WAT_W) * 0.98); };   // wie watGrund
}
story.watEigeneWelt = () => story.etappe >= 2 && story.etappe <= 4;

// ---- Bis in den Grund (Live-Wunsch 23.10.2026) -----------------------------------------------------------------------
// Bauten im Wasser (Kai, Kaimauern, Molen ...) reichen immer GRUND_EIN m in den Boden – gemessen an der Bodenfunktion der
// Etappe (boden(x, z) -> y), wie die Pfaehle am Steg und die Felsen im Fluss (etappe3.js). Wird der Grund tiefer gelegt,
// wachsen sie von selbst mit. Die Bodenfunktion wird mitgegeben (beim Aufbau ist locale nicht immer schon 'earth').
const GRUND_EIN = 0.5;
function grundUnter(boden, x0, z0, x1, z1){
  const n = Math.max(4, Math.min(40, Math.ceil(Math.max(x1 - x0, z1 - z0) / 20)));   // etwa alle 20 m messen
  let m = Infinity;
  for(let i = 0; i <= n; i++) for(let k = 0; k <= n; k++) m = Math.min(m, boden(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * k / n));
  return m - GRUND_EIN;
}
story.bisInGrund = {
  // Unterkante an einer Stelle (z. B. fuer die Punkte einer senkrechten Mauer)
  unten: (boden, x, z) => boden(x, z) - GRUND_EIN,
  // Klotz b (laengs x) mal t (laengs z), Oberkante oben, Mitte x/z: unten bis unter den tiefsten Grund seiner Grundflaeche
  klotz(boden, b, t, oben, x, z, mat){
    const u = Math.min(oben - 0.1, grundUnter(boden, x - b / 2, z - t / 2, x + b / 2, z + t / 2));
    const m = new THREE.Mesh(new THREE.BoxGeometry(b, oben - u, t), mat); m.position.set(x, (oben + u) / 2, z); return m;
  },
};

// ---- Warp: Bewegungsstreifen statt Ring ------------------------------------------------------
// Ab Warp 1 rasen Lichtstreifen von vorn an der Kamera vorbei. Mit dem Warpfaktor (1 -> 10) wachsen
// LINEAR: Zahl der Streifen, ihre Laenge, Geschwindigkeit und Helligkeit – und sie ruecken naeher an
// die Flugachse. Die normalen Kometenstreifen der Engine (unter Warp 1) bleiben.
const WS_N      = 420;       // Streifen insgesamt (bei Warp 10 alle sichtbar)
const WS_TIEFE  = 1400;      // m: so weit vor der Kamera tauchen sie auf
const WS_R_MAX  = 520;       // m Abstand zur Flugachse bei Warp 1 ...
const WS_R_MIN  = 70;        // ... und bei Warp 10
const WS_V_MIN  = 400;       // m/s scheinbare Geschwindigkeit bei Warp 1 ...
const WS_V_MAX  = 5200;      // ... und bei Warp 10
const WS_L_MIN  = 30;        // m Streifenlaenge bei Warp 1 ...
const WS_L_MAX  = 420;       // ... und bei Warp 10
const ws = { mesh: null, mat: null, z: null, a: null, r: null };
const _wsM = new THREE.Matrix4(), _wsQ = new THREE.Quaternion(), _wsP = new THREE.Vector3(),
      _wsS = new THREE.Vector3(), _wsF = new THREE.Vector3(), _wsU = new THREE.Vector3(),
      _wsR = new THREE.Vector3(), _wsX = new THREE.Vector3(1, 0, 0);

function wsEnsure(){
  if(ws.mesh) return;
  ws.mat = new THREE.MeshBasicMaterial({ map: makeCometTexture(), transparent: true, opacity: 0,
    depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  ws.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), ws.mat, WS_N);
  ws.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ws.mesh.frustumCulled = false;
  ws.mesh.renderOrder = 996;
  ws.z = new Float32Array(WS_N); ws.a = new Float32Array(WS_N); ws.r = new Float32Array(WS_N);
  for(let i = 0; i < WS_N; i++){ ws.z[i] = Math.random() * WS_TIEFE; wsNeu(i); }
  scene.add(ws.mesh);                         // global-ok: Warp-Sterne gelten in jeder Etappe
}
function wsNeu(i){
  ws.a[i] = Math.random() * Math.PI * 2;
  ws.r[i] = 0.25 + Math.random() * 0.75;        // Anteil am Radius (nicht genau auf der Achse)
}
function updateWarpStreifen(dt){
  if(warpRing) warpRing.visible = false;         // der Ring entfaellt
  const warp = locale === 'space' ? state.vel.length() / SPACE_C : 0;
  const k = Math.max(0, Math.min(1, (warp - 1) / (WARP_MAX - 1)));   // 0 bei Warp 1, 1 bei Warp 10
  if(warp < 1){ if(ws.mesh) ws.mesh.visible = false; return; }
  wsEnsure();
  ws.mesh.visible = true;
  const n = Math.round(WS_N * (0.12 + 0.88 * k));
  const R = WS_R_MAX + (WS_R_MIN - WS_R_MAX) * k;
  const v = WS_V_MIN + (WS_V_MAX - WS_V_MIN) * k;
  const L = WS_L_MIN + (WS_L_MAX - WS_L_MIN) * k;
  ws.mat.opacity = 0.35 + 0.6 * k;
  // Achsen: vorn = von der Kamera zum Flieger, dazu zwei Querachsen. Nicht die Nasenrichtung: die Kamera steht ueber
  // dem Flieger, die Streifen liefen dann parallel zur Nase auf einen Punkt UEBER ihm zu, und er sass sichtbar unter dem
  // Fluchtpunkt – seit die Kamera bei Warp nah dran ist (Live-Befund 20.10.2026: "nicht mehr exakt in der Mitte").
  _wsF.copy(state.pos).sub(camera.position);
  if(_wsF.lengthSq() < 1) _wsF.set(0, 0, -1).applyQuaternion(state.quat); else _wsF.normalize();
  _wsU.set(0, 1, 0).applyQuaternion(state.quat);
  _wsR.crossVectors(_wsF, _wsU).normalize();
  _wsU.crossVectors(_wsR, _wsF).normalize();       // Oben senkrecht zur neuen Achse
  _wsQ.setFromUnitVectors(_wsX, _wsF);           // Streifen (Ebene in X) entlang der Flugrichtung
  _wsS.set(L, 1.1 + 1.4 * k, 1);
  const c = camera.position;
  for(let i = 0; i < WS_N; i++){
    if(i >= n){ _wsM.makeScale(0, 0, 0); ws.mesh.setMatrixAt(i, _wsM); continue; }
    ws.z[i] -= v * dt;
    if(ws.z[i] < -L){ ws.z[i] += WS_TIEFE + L; wsNeu(i); }
    const rr = R * ws.r[i], a = ws.a[i];
    _wsP.copy(c).addScaledVector(_wsF, ws.z[i])
      .addScaledVector(_wsR, Math.cos(a) * rr).addScaledVector(_wsU, Math.sin(a) * rr);
    _wsM.compose(_wsP, _wsQ, _wsS);
    ws.mesh.setMatrixAt(i, _wsM);
  }
  ws.mesh.instanceMatrix.needsUpdate = true;
}
// Live-Befund 02.11.2026 ("die Mitte des Warplichts ist etwa eine X-Wing-Hoehe ueber dem X-Wing"): die Streifen wurden mit der Kamera des
// LETZTEN Bildes ausgerichtet (die Engine setzt sie erst danach) – bei Warp fliegt der X-Wing Hunderte Meter je Bild, die Achse von der alten
// Kamera zielte fast in Flugrichtung, also auf den Horizont ueber ihm. Jetzt erst, wenn die Kamera fuer dieses Bild steht.
function hookWarp(){
  const updateWarpOrig = updateWarp;
  updateWarp = function(dt){
    const r = updateWarpOrig.apply(this, arguments);
    ws.dt = (ws.dt || 0) + (dt || 0);
    return r;
  };
  const camOrig = updateCamera;                                                                           // global-ok: Engine
  updateCamera = function(){ const r = camOrig.apply(this, arguments); if(ws.dt !== undefined){ updateWarpStreifen(ws.dt); ws.dt = 0; } return r; };   // global-ok: Engine
}

// ---- Schatten -------------------------------------------------------------------------------
// Die Engine legt den Schatten an Land fest auf ISLAND_Y. Auf unebenem Boden (Duenen in Etappe 2)
// liegt er dann unter der Figur und wirkt von schraeg oben versetzt. Hier: auf die echte Bodenhoehe
// unter Samu setzen (Flugzeugschatten bleiben, wie sie sind). Groesse und Deckkraft: spuren.js (wie Joshi im Geheimland).
function hookSchatten(){
  const ovalOrig = updateOvalShadow;
  updateOvalShadow = function(){
    const r = ovalOrig.apply(this, arguments);
    if(!ovalShadow.visible) return r;
    if(story.samuVersteckt || intro.versteckt){ ovalShadow.visible = false; return r; }   // nie ein Schatten ohne Samu
    if(eva && !eva.boat){
      const px = eva.group.position.x, pz = eva.group.position.z;
      // Boden unter Samu (auf Wasser/Strand bleibt die Engine-Hoehe)
      if(locale === 'earth' && isOnLand(px, pz)) ovalShadow.position.y = evaFootY(px, pz) + SHADOW_LIFT;   // knapp drueber, wie die Engine (hoeher wirkt er versetzt, tiefer verschwindet er unter Wiesen)
      // Auf einem Steg ueber dem Wasser (etappe3.js): auf die Planken, wie im Geheimland
      const steg = story.stegBoden && story.stegBoden(ovalShadow.position.x, ovalShadow.position.z);
      if(steg !== null && steg !== undefined) ovalShadow.position.y = steg + 0.03;
    }
    return r;
  };
}

// ---- Master-Lautstaerke ---------------------------------------------------------------------
// Alle Engine-Sounds gehen an audioCtx.destination. Gleich nach dem Erzeugen des AudioContext wird
// ein eigener Gain dazwischengeschaltet und destination auf ihn umgebogen – so landet alles (Motor,
// Meer, Wind, Crash, Ping ...) im Master, ohne die Engine anzufassen. Der Master blendet mit der
// Schwarzblende zum Globus aus und mit der neuen Etappe wieder ein.
// Live-Befund 19.10.2026 ("Ton aus im Intro: Etappe 1 und 2 still, in Etappe 3 war das Ambiente zu hoeren – stumm soll global
// stumm heissen"): die Engine schaltet bei Ton aus jedes Geraeusch einzeln ab (soundOn), und jede Etappe, die selbst
// Ton macht, muss das ebenso pruefen – etappe3.js hielt das Flussrauschen fest auf 0,04 und vergass es. Darum sitzt hinter
// dem Master eine zweite Stufe, stumm, die NUR soundOn folgt: aus = alles still, egal wer den Ton macht. Die Globus-Blende
// (masterBlende) bleibt davor und kann sie nicht wieder aufdrehen. Die Stimme laeuft nicht hier (speechSynthesis) –
// sie wird bei Ton aus zum Untertitel (sprich, tonAn).
const master = { gain: null, ziel: 1, stumm: null };
function hookMaster(){
  const initOrig = initAudio;
  initAudio = function(){
    const neu = !audioCtx;
    const r = initOrig.apply(this, arguments);
    if(neu && audioCtx && !master.gain){
      const echt = audioCtx.destination;
      master.gain = audioCtx.createGain();
      master.stumm = audioCtx.createGain(); master.stumm.gain.value = soundOn ? 1 : 0;
      master.gain.connect(master.stumm).connect(echt);
      Object.defineProperty(audioCtx, 'destination', { get: () => master.gain, configurable: true });
    }
    return r;
  };
}
// aus = 0..1 (0 = stumm); dauer in s
function masterBlende(ziel, dauer){
  master.ziel = ziel;
  if(!master.gain || !audioCtx) return;
  const g = master.gain.gain, t = audioCtx.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(ziel, t + (dauer || 0.8));
}
story.masterBlende = masterBlende;

// ---- Globus-Reise ---------------------------------------------------------------------------
// Zwischen zwei Etappen: Schwarzblende -> Globus, der Faden waechst vom letzten zum neuen Ort ->
// Schwarzblende. Der Weg bleibt gespeichert (story.reise): je mehr Etappen, desto laenger der Faden.
const ORTE = [
  { name: 'Start: München',              lat: 48.14, lon: 11.58 },
  { name: 'Etappe 2: Die Wüste',         lat: 23.5, lon:  46.0 },
  { name: 'Etappe 3: Der Indische Ozean',lat:  8.0, lon:  73.0 },
  { name: 'Etappe 4: Südostasien',       lat:  3.0, lon: 101.0 },
  { name: 'Etappe 5: Chinesisches Meer', lat: 22.3, lon: 114.2 },
  { name: 'Etappe 6: Japan – Tokio',     lat: 35.68, lon: 139.69 },  // Fuji, Hoehle, Shinkansen (Live-Wunsch 09.10.2026)
  { name: 'Ziel: Fukuoka',               lat: 33.59, lon: 130.40 },  // Ziel: dort wohnt Samus Freund (Strand, lila Punkt)
];
story.reise = [0];                 // besuchte Orte (Index in ORTE), Start ist immer dabei
const GLOBUS_R = 1;
const GLOBUS_FAHRT = 4.5;          // s Kamerafahrt + Faden waechst
const GLOBUS_HALT = 2.5;           // s danach stehen bleiben
const gl = { szene: null, kam: null, erde: null, faden: null, punkte: null, aktiv: false, t: 0,
             von: 0, nach: 0, fertig: null, textEl: null };

function latLon(lat, lon, r){
  const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
}
// Grosskreis zwischen zwei Orten, leicht ueber der Oberflaeche (Bogen hebt sich in der Mitte)
function bogen(a, b, n){
  const va = latLon(a.lat, a.lon, 1), vb = latLon(b.lat, b.lon, 1);
  const out = [];
  const w = va.angleTo(vb);
  for(let i = 0; i <= n; i++){
    const t = i / n;
    const v = new THREE.Vector3().copy(va).multiplyScalar(Math.sin((1 - t) * w) / Math.sin(w))
      .addScaledVector(vb, Math.sin(t * w) / Math.sin(w));
    // Live-Befund 18.10.2026: der Faden lag an den Enden nur 1 % ueber der Kugel – die Kugel (64 x 48 Flaechen, zwischen
    // den Ecken flach) schnitt ihn stellenweise an, er tauchte ein und wieder auf. Jetzt 2 % an den Enden und ein Bogen, der
    // mit der Strecke waechst (kurze Wege bleiben flach, lange heben sich wie bisher)
    v.normalize().multiplyScalar(GLOBUS_R * (1.02 + Math.min(0.09, 0.03 + w * 0.06) * Math.sin(Math.PI * t)));
    out.push(v);
  }
  return out;
}

function globusBauen(){
  if(gl.szene) return;
  gl.szene = new THREE.Scene();
  gl.szene.background = new THREE.Color(0x02040a);
  gl.kam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.01, 100);
  gl.szene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const sonne = new THREE.DirectionalLight(0xffffff, 0.9); sonne.position.set(3, 2, 4);
  gl.szene.add(sonne);
  // Sterne
  const sg = new THREE.BufferGeometry(), sp = new Float32Array(1500 * 3);
  for(let i = 0; i < 1500; i++){
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(30 + Math.random() * 20);
    sp[i*3] = v.x; sp[i*3+1] = v.y; sp[i*3+2] = v.z;
  }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  gl.szene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.08 })));
  // Erde: eigene Kugel (bekannte UV-Abbildung), Textur aus dem Erd-GLB der Engine
  gl.erde = new THREE.Mesh(new THREE.SphereGeometry(GLOBUS_R, 64, 48),
    new THREE.MeshLambertMaterial({ color: 0x3a6ea5 }));
  gl.szene.add(gl.erde);
  if(window.EARTH_GLB && THREE.GLTFLoader){
    const b64 = window.EARTH_GLB.split(',')[1], bin = atob(b64), bytes = new Uint8Array(bin.length);
    for(let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    new THREE.GLTFLoader().parse(bytes.buffer, '', (g) => {
      g.scene.traverse(o => { if(o.isMesh && o.material && o.material.map && !gl.erde.material.map){
        const tex = o.material.map;
        // Die Karte im GLB liegt auf dem Kopf (Sueden oben): hier wieder richtig herum
        tex.flipY = !tex.flipY; tex.needsUpdate = true;
        gl.erde.material.map = tex; gl.erde.material.color.set(0xffffff); gl.erde.material.needsUpdate = true;
      } });
    }, (e) => console.warn('Globus-Textur:', e));
  }
  gl.punkte = new THREE.Group(); gl.erde.add(gl.punkte);
  gl.faden = new THREE.Group(); gl.erde.add(gl.faden);
  // Samus Gesicht an der Spitze des Fadens (Live-Wunsch 18.10.2026, wie Joshi im Geheimland): rundes Abzeichen
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
  g.fillStyle = '#e02020'; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill();          // roter Rand wie der Faden
  const tex = new THREE.CanvasTexture(c);
  if(window.SAMU_KOPF_PNG){ const im = new Image();
    im.onload = () => { g.save(); g.beginPath(); g.arc(64, 64, 53, 0, 7); g.clip(); g.fillStyle = '#fbfaf7'; g.fill(); g.drawImage(im, 11, 11, 106, 106); g.restore(); tex.needsUpdate = true; };
    im.src = window.SAMU_KOPF_PNG; }
  gl.gesicht = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  gl.gesicht.scale.setScalar(0.15); gl.gesicht.renderOrder = 6; gl.gesicht.visible = false; gl.erde.add(gl.gesicht);
}

function punkt(ort, farbe, gross){
  const m = new THREE.Mesh(new THREE.SphereGeometry(gross ? 0.028 : 0.02, 16, 12),
    new THREE.MeshBasicMaterial({ color: farbe }));
  m.position.copy(latLon(ort.lat, ort.lon, GLOBUS_R * 1.012));
  gl.punkte.add(m);
}
function fadenStueck(a, b, anteil){
  const pts = bogen(a, b, 48);
  const n = Math.max(2, Math.round(pts.length * anteil));
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, n)), Math.max(4, n * 2), 0.009, 8, false);
  // polygonOffset: der Faden gewinnt den Tiefentest knapp gegen die Erdkugel, auch wo sie zwischen ihren Ecken hoeher liegt
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xe02020, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  gl.faden.add(m);
  gl.spitze = pts[n - 1];                                            // Samus Gesicht sitzt dort (globusZeichnen)
  // Live-Befund 19.10.2026 (Etappe 1 -> 2, "der Faden legt sich etwa in der Mitte ueber das Gesicht"): das Gesicht sass fest
  // auf 9 % ueber der Kugel, der Bogen steigt bei langen Wegen in der Mitte aber bis 11 % – kurz hinter dem Scheitel lag das
  // eben gezeichnete Stueck naeher an der Kamera als das Gesicht (nachgemessen: 1,8 bis 2,9 s, C:/tmp/sfg/globus_gesicht.js).
  // Darum: die hoechste Stelle des Fadens auf dem Stueck, das das Gesicht ueberdeckt (rund 0,15 hinter der Spitze), merken.
  let hoch = 0; for(let i = n - 1; i >= 0 && pts[i].distanceTo(pts[n - 1]) < 0.15; i--) hoch = Math.max(hoch, pts[i].length());
  gl.spitzeHoch = hoch;
  return m;
}
// Zustand zeichnen: alle bisherigen Fadenstuecke + Punkte, das letzte Stueck bis "anteil"
function globusZeichnen(anteil){
  // jedes Bild neu gebaut: die alten Stuecke freigeben, nicht nur aus der Gruppe nehmen (R15)
  for(const o of [...gl.punkte.children, ...gl.faden.children]) entsorgen(o);
  const r = story.reise;
  gl.spitze = null;
  for(let i = 1; i < r.length; i++){
    const letztes = i === r.length - 1;
    // beim Morph endet der letzte Faden kurz vor Japan, sonst schaut er unter der Welle hervor
    // beim Morph endet der Faden nach Fukuoka kurz davor, sonst schaut er unter der Welle hervor
    fadenStueck(ORTE[r[i - 1]], ORTE[r[i]], (letztes ? anteil : 1) * (gl.morph && r[i] === ORTE.length - 1 ? 0.92 : 1));
  }
  punkt(ORTE[0], 0x3b82ff, true);                                   // Start blau
  for(let i = 1; i < r.length; i++){
    if(i === r.length - 1 && anteil < 1) continue;                  // neuer Punkt erst bei Ankunft
    if(r[i] !== ORTE.length - 1) punkt(ORTE[r[i]], 0xffd23f, false); // Etappen gelb
  }
  if(!gl.morph) punkt(ORTE[ORTE.length - 1], 0xb04cff, true);       // Ziel Japan lila
  else morphZeichnen();
  // Samus Gesicht wandert an der Spitze des Fadens mit (das letzte Stueck ist das zuletzt gezeichnete), am Ziel bleibt es
  if(gl.gesicht){ gl.gesicht.visible = !!gl.spitze;
    // mindestens 9 % ueber der Kugel, sonst knapp ueber dem hoechsten Fadenstueck darunter (siehe fadenStueck) – ueber der Welle 16 %
    if(gl.spitze) gl.gesicht.position.copy(gl.spitze).normalize().multiplyScalar(Math.max(GLOBUS_R * (gl.morph && anteil >= 1 ? 1.16 : 1.09), (gl.spitzeHoch || 0) + 0.03)); }
}
// Ende Etappe 6 (Live-Wunsch 09.10.2026): auf dem Globus wird der lila Punkt Japan zum 🌊 (der Strand am Fuji).
// Punkt schrumpft, die Welle (Sprite mit Emoji, bleibt bestehen) waechst – zwischen 0,8 und 2,4 s.
function morphZeichnen(){
  const u = Math.max(0, Math.min(1, (gl.t - GLOBUS_FAHRT + 0.3) / 1.4)), m = u * u * (3 - 2 * u);
  const J = ORTE[ORTE.length - 1];
  if(m < 1){
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.028 * (1 - m) + 0.0001, 16, 12), new THREE.MeshBasicMaterial({ color: 0xb04cff }));
    p.position.copy(latLon(J.lat, J.lon, GLOBUS_R * 1.012)); gl.punkte.add(p);
  }
  if(!gl.welle){
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const cx = cv.getContext('2d'); cx.font = '104px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('🌊', 64, 70);
    gl.welle = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true }));
    gl.welle.renderOrder = 5; gl.erde.add(gl.welle);
  }
  gl.welle.position.copy(latLon(J.lat, J.lon, GLOBUS_R * 1.04));
  gl.welle.scale.setScalar(0.0001 + 0.14 * m);
  gl.welle.visible = m > 0;
}

// Kamera: schaut auf einen Punkt zwischen "von" und "nach", sanft dazwischen
function globusKamera(k){
  const a = ORTE[gl.von], b = ORTE[gl.nach];
  const e = k * k * (3 - 2 * k);
  const lat = a.lat + (b.lat - a.lat) * e, lon = a.lon + (b.lon - a.lon) * e;
  const v = latLon(lat, lon, 1).normalize();
  gl.kam.position.copy(v).multiplyScalar(4.2 - 0.6 * Math.sin(Math.PI * e));
  gl.kam.up.set(0, 1, 0);
  gl.kam.lookAt(0, 0, 0);
}

function globusText(text){
  if(!gl.textEl){
    gl.textEl = document.createElement('div');
    gl.textEl.style.cssText = 'position:absolute;left:0;right:0;bottom:12%;text-align:center;color:#fff;'
      + 'font:600 30px system-ui,sans-serif;text-shadow:0 2px 8px #000;pointer-events:none;z-index:26;'
      + 'transition:opacity .6s;';
    document.body.appendChild(gl.textEl);
  }
  gl.textEl.innerHTML = text || '';
  gl.textEl.style.opacity = text ? '1' : '0';
}

// Oeffentlich: reise(nachIndex, tageText, fertig) – Schwarzblende, Globus, Schwarzblende, fertig()
// Live-Bild: das Abwurf-HUD der Transall (Etappe 2) stand in Etappe 3 noch da, vorher das Schnellboot-HUD in Etappe 5.
// Etappen-HUDs (data-etappe-hud) werden nur von ihrer eigenen Etappe nachgefuehrt – endet die Etappe, waehrend eines
// zu sehen ist, bliebe es stehen. Darum hier beim Etappenwechsel alle auf einmal ausblenden.
function etappenHudsAus(){ for(const el of document.querySelectorAll('[data-etappe-hud]')) el.style.display = 'none'; }
story.etappenHudsAus = etappenHudsAus;
function globusReise(nach, tageText, fertig){
  etappenHudsAus();
  globusBauen();
  masterBlende(0, 0.9);                       // alle Geraeusche mit der Schwarzblende aus
  // ein stehendes Platzhalter-Schild (spaetere Etappen) wieder freigeben
  if(schwarzEl){ schwarzEl.innerHTML = ''; schwarzEl.style.transition = 'opacity .8s'; }
  if(story.phase === 'platzhalter') story.phase = 'reise';
  schwarz('', 0.1, () => {
    hudSichtbar(false);                       // kein HUD ueber dem Globus
    // Alles, was zur alten Szene gehoert, aufraeumen – sonst laeuft es nach dem Globus weiter
    // (z. B. die Sirene des Loeschboots nach einem Absturz: resetPlane, das sie sonst stoppt,
    // wird beim Etappen-Ende uebersprungen).
    if(typeof clearRescue === 'function') clearRescue();          // Feuerwehr + Sirene
    if(typeof clearParachute === 'function') clearParachute();
    if(typeof clearBoatSpray === 'function') clearBoatSpray();
    if(typeof clearFire === 'function') clearFire();
    state.crashed = false; state.crashTimer = 0;
    // Der Globus laeuft allein: Ansagen und Story-Timer der alten Etappe enden hier
    for(const rd of [...reden]) rd.abbrechen();
    timerListe.length = 0;
    gl.von = story.reise[story.reise.length - 1];
    gl.nach = nach;
    story.reise.push(nach);
    gl.aktiv = true; gl.t = 0; gl.fertig = fertig;
    globusZeichnen(0); globusKamera(0);
    globusText(ORTE[nach].name + '<div style="font-size:20px;font-weight:400;margin-top:6px;opacity:.85">'
      + (tageText || '') + '</div>');
    gl.textEl.style.opacity = '0';
  });
}
function globusUpdate(dt){
  gl.t += dt;
  const k = Math.min(1, gl.t / GLOBUS_FAHRT);
  globusZeichnen(k);
  globusKamera(k);
  if(gl.t > 0.6) gl.textEl.style.opacity = '1';
  gl.erde.rotation.y = 0;
  if(gl.t > GLOBUS_FAHRT + GLOBUS_HALT && !gl.ende){
    gl.ende = true;
    schwarz('', 0.6, () => {
      gl.aktiv = false; gl.ende = false; gl.morph = false; if(gl.welle) gl.welle.visible = false;
      globusText('');
      hudSichtbar(true);
      // Live-Befund 19.10.2026 (X-Wing von Etappe 3 nach 4, Ton an): am Anfang der neuen Etappe war kurz noch der Schub zu
      // hoeren. Vorher ging der Ton HIER wieder auf und erst danach baute f() die Etappe (Samu steigt aus) – in dem Bild
      // dazwischen stand der Motor-Regler noch auf dem alten Schub (die Engine zieht ihn erst im naechsten Bild auf 0, und
      // der Hafen braucht fuer seinen Aufbau mehrere Bilder). Jetzt: Motor sofort still, die Etappe aufbauen und den Ton
      // erst ZWEI Bilder spaeter aufblenden – dann hat die Engine alle Regler (Motor, Ambiente) auf die neue Lage gestellt.
      if(typeof engineGain !== 'undefined' && engineGain) engineGain.gain.value = 0;
      const f = gl.fertig; gl.fertig = null;
      if(f) f();
      requestAnimationFrame(() => requestAnimationFrame(() => { if(!gl.aktiv) masterBlende(1, 1.5); }));   // neue Etappe: Ton wieder ein
    });
  }
}
story.globusReise = globusReise;
// Ende Etappe 6: gleicher Ablauf wie globusReise, aber ohne neuen Faden (Samu bleibt in Japan) – Kamera auf Japan,
// der lila Punkt wird zum 🌊. Text = Ort + Tage.
function globusAnkunft(ortText, tageText, fertig){
  etappenHudsAus();
  globusBauen();
  masterBlende(0, 0.9);
  if(schwarzEl){ schwarzEl.innerHTML = ''; schwarzEl.style.transition = 'opacity .8s'; }
  schwarz('', 0.1, () => {
    hudSichtbar(false);
    if(typeof clearRescue === 'function') clearRescue();
    if(typeof clearParachute === 'function') clearParachute();
    if(typeof clearBoatSpray === 'function') clearBoatSpray();
    if(typeof clearFire === 'function') clearFire();
    state.crashed = false; state.crashTimer = 0;
    // die Erfolgs-Ansage (gelandet / Zug angekommen) darf auf dem Globus zu Ende laufen (Live-Wunsch: Globus gleich nach
    // dem Stillstand) – nur die Timer der Etappe enden hier
    timerListe.length = 0;
    // letzte Reise: Tokio -> Fukuoka (roter Faden waechst wie zwischen den Etappen), dann wird der lila Punkt zur 🌊
    gl.von = story.reise[story.reise.length - 1]; gl.nach = ORTE.length - 1;
    if(gl.von !== gl.nach) story.reise.push(gl.nach);
    gl.aktiv = true; gl.t = 0; gl.fertig = fertig; gl.morph = true;
    globusZeichnen(0); globusKamera(0);
    globusText(ortText + '<div style="font-size:20px;font-weight:400;margin-top:6px;opacity:.85">' + (tageText || '') + '</div>');
    gl.textEl.style.opacity = '0';
  });
}
story.globusAnkunft = globusAnkunft;
story.globusAktiv = () => gl.aktiv;
story._gl = gl;                                       // fuer Tests (Faden und Gesicht nachmessen)

// ---- Story-Timer (R7) ------------------------------------------------------------------------
// Laufen ueber die Spielzeit statt setTimeout: sie stehen, solange die Anleitung offen ist (Pause)
// und waehrend des Globus. Beim Start einer Globus-Reise werden alle verworfen – sie gehoeren zur
// alten Etappe. Schwarzblende und Untertitel-Takt bleiben bei setTimeout (echte Zeit).
const timerListe = [];
function spaeter(sek, fn){ timerListe.push({ t: sek, fn }); }
story.spaeter = spaeter;

// ---- Etappen-Musik: zu Beginn leise, wie die Wuestenmusik in Etappe 2 -------------------------------
// Eine Musik pro Etappe (3: fluss_snd.js, 4/5: musik_snd.js). Spielt einmal ab Ankunft, bis sie zu Ende ist oder
// man einsteigt. Gleicher Pegel wie in Etappe 2 (Spitze normiert, Gain MUSIK_VOL). Jede Etappe ruft
// story.etappenMusik(n, url, dt) in ihrem updateEn – auch wenn sie nicht aktiv ist, damit die Musik dort stoppt.
// pegel() (optional): Ziel-Lautstaerke statt MUSIK_VOL, null = noch nicht starten (Etappe 1: erst nach dem Startbildschirm).
const MUSIK_VOL = 0.12;
const musiken = {};
function etappenMusik(n, url, dt, pegel){
  if(!audioCtx || audioCtx.state !== 'running' || !url) return;
  const m = musiken[n] || (musiken[n] = { quelle: null, gain: null, aus: false, laedt: false });
  const stop = () => { if(m.quelle){ try { m.quelle.stop(); } catch(e){} } m.quelle = m.gain = null; };
  if(story.etappe !== n){ stop(); m.laedt = false; m.aus = false; return; }
  const imGlobus = !!(story.globusAktiv && story.globusAktiv()) || story.phase === 'reise';
  const soll = pegel ? pegel() : MUSIK_VOL;
  if(soll === null && !m.gain) return;
  if(!m.laedt && !imGlobus){
    m.laedt = true;
    decodeSound(url).then((buf) => {
      if(story.etappe !== n || m.aus) return;
      normalizePeak(buf, 0.9);
      const s = audioCtx.createBufferSource(); s.buffer = buf;
      const g = audioCtx.createGain(); g.gain.value = 0;
      s.connect(g).connect(audioCtx.destination); s.start();
      s.onended = () => { m.aus = true; };
      m.quelle = s; m.gain = g; m.start = audioCtx.currentTime;
    }).catch((e) => console.warn('Musik Etappe ' + n + ':', e));
  }
  if(!m.gain) return;
  if(!eva) m.aus = true;                              // eingestiegen: Musik aus
  const ziel = locale === 'earth' && soundOn && !imGlobus && !m.aus ? (soll || 0) : 0;
  m.gain.gain.value += (ziel - m.gain.gain.value) * Math.min(1, (m.aus ? 0.6 : 1.5) * dt);
  if(m.aus && m.gain.gain.value < 0.001) stop();
}
story.etappenMusik = etappenMusik;
// Musik der Etappe n noch einmal von vorn (Live-Befund 18.10.2026: am Fukuoka-Beach blieb es still – die Musik von
// Etappe 6 war beim Einsteigen in den Alpha Jet / Shinkansen schon "aus" und startete nach der Ankunft nicht wieder)
story.musikNeu = function(n){
  const m = musiken[n]; if(!m) return;
  if(m.quelle){ try { m.quelle.onended = null; m.quelle.stop(); } catch(e){} }
  m.quelle = m.gain = null; m.laedt = false; m.aus = false;
};
story.musikZeit = (n) => { const m = musiken[n]; return m && m.quelle ? audioCtx.currentTime - m.start : 0; };   // s seit Beginn des Stuecks
story.musikZustand = (n) => { const m = musiken[n]; return m ? { laeuft: !!m.quelle, aus: m.aus, laedt: m.laedt, pegel: m.gain ? +m.gain.gain.value.toFixed(3) : null } : null; };   // fuer Tests
// Etappe 1: 'Summer Vacation' (musik_snd.js). Live-Wunsch: unter der Intro-Ansage so leise, dass man die Stimme gut
// versteht (MUSIK_INTRO), danach wie in den anderen Etappen (MUSIK_VOL). Startet erst nach dem Startbildschirm.
const MUSIK_INTRO = 0.035;
function musik1Pegel(){
  if(intro.phase === 'warten') return null;
  return intro.phase === 'laeuft' || intro.phase === 'frei' ? MUSIK_INTRO : MUSIK_VOL;
}
function timerTick(dt){
  if(!timerListe.length) return;
  const faellig = [];
  for(let i = timerListe.length - 1; i >= 0; i--){
    if((timerListe[i].t -= dt) <= 0){ faellig.unshift(timerListe[i].fn); timerListe.splice(i, 1); }
  }
  for(const f of faellig) f();
}

// ---- Hauptschleife ---------------------------------------------------------------------------
// ---- KI-Flieger am Himmel (Etappe 2-4) --------------------------------------------------------
// Live-Wunsch: auch in Wueste, Fluss und Hafen Verkehr am Himmel. Die Engine-Flotte sucht dort Inseln
// und Traeger zum Landen und stuerzte ab (siehe etappe2.js) -> hier nur Reiseflug hoch oben zwischen
// Zufallspunkten um den Spieler, ohne Mission, ohne Landung.
const HIMMEL = ['Airbus', 'Airbus', 'Transall', 'Mustang', 'AlphaJet', 'Canadair'];
const himmel = [];
function himmelUpdate(dt){
  if(!himmel.length){
    if(!HIMMEL.every(m => glbTemplates[m])) return;
    for(const m of HIMMEL){
      const p = spawnAroundPlayer(0.3, 1.0), e = spawnPlane(m, p.x, p.z);
      if(e){ e.hoch = 160 + Math.random() * 260; e.group.position.y = e.hoch; himmel.push(e); }
    }
  }
  for(const e of himmel){
    const px = e.group.position.x, pz = e.group.position.z;
    if(!e.ziel || Math.hypot(e.ziel.x - px, e.ziel.z - pz) < 120) e.ziel = spawnAroundPlayer(0.4, 1.1);
    flyToward(e, e.ziel.x, e.ziel.z, e.hoch, dt);
    trafficTrail(e);
    // zu weit weg -> nahebei neu einsetzen (wie recycleIfFar der Engine)
    if(Math.hypot(px - state.pos.x, pz - state.pos.z) > VIEW_CELLS * CELL * 1.5){
      const p = spawnAroundPlayer(0.9, 1.2); e.group.position.set(p.x, e.hoch, p.z); e.ziel = null;
      if(e.trail) e.trail.pts.length = 0;
    }
  }
}
function himmelWeg(){ for(const e of himmel) removePlane(e); himmel.length = 0; }
story.himmel = himmelUpdate;
story.himmelWeg = himmelWeg;
// ---- Verfolgerkamera fuer Kunstflug: seit 23.10.2026 in der Engine (kunstflugKamera, fuer alle kunstflugfaehigen Flieger) ----
// Abschalten weiter mit story.kunstflugAus (z. B. Vulkanhoehle, etappe6b.js).
// Modellwechsel absichern: buildModel raeumt nur den modelHolder auf. Haengt etwas anderes direkt im Flieger (frueher
// das Rennboot aus Etappe 4b) oder fehlt der Halter, wird das hier korrigiert – sonst sah man das alte Modell weiter.
function hookModellHalter(){
  const bmOrig = buildModel;
  buildModel = function(){
    for(const c of [...planeGroup.children]) if(c !== modelHolder && !c.userData.bleibt) planeGroup.remove(c);
    if(modelHolder.parent !== planeGroup) planeGroup.add(modelHolder);
    return bmOrig.apply(this, arguments);
  };
}
function hookLoop(){
  const loopOrig = loop;
  let tPrev = performance.now();
  loop = function(){
    const now = performance.now();
    const dt = Math.min(0.1, (now - tPrev) / 1000); tPrev = now;
    // Anleitung (Pause) und Aufgabe (keine Pause) halten beide eine laufende Ansage an
    for(const rd of reden) rd.pause(hilfeOffen() || aufgabeAuf);
    if(hilfeOffen()) return loopOrig.apply(this, arguments);   // Pause (Anleitung offen), auch die Story-Timer
    if(gl.aktiv){
      globusUpdate(dt);
      gl.kam.aspect = innerWidth / innerHeight; gl.kam.updateProjectionMatrix();
      renderer.render(gl.szene, gl.kam);
      requestAnimationFrame(loop);
      return;
    }
    timerTick(dt);                            // nach Pause und Globus: dort stehen die Timer
    skipTick(dt);
    updateSamu(dt);
    schrittTon();
    samuWache(dt);
    hudZuFuss();
    weltenSichtbar();                         // nur die Welt der aktuellen Etappe, nur auf der Erde
    samuTasten();
    updateAufgabe();
    if(eva && story.phase === 'mars') marsUpdate(dt);
    if(story.updateE1) story.updateE1(dt);
    if(story.updateE2) story.updateE2(dt);
    if(story.updateE3) story.updateE3(dt);
    if(story.updateE4) story.updateE4(dt);
    if(story.updateE5) story.updateE5(dt);
    if(story.updateE6) story.updateE6(dt);
    etappenMusik(1, window.MUSIK_SND && window.MUSIK_SND.e1, dt, musik1Pegel);
    if(story.tiereUpdate) story.tiereUpdate(dt);   // tiere.js: Moewen (1, 4, 5), Hunde (1), Pandas (5)
    if(story.etappe >= 2 && locale === 'earth') himmelUpdate(dt); else if(himmel.length) himmelWeg();
    // Tag- oder Nachthimmel der Engine (setSky, Live-Wunsch 19.10.2026): die Wueste (Etappe 2) liegt in der Nacht wie das
    // Geheimland – Sterne, Milchstrasse, Mond, keine Wolken. Umgeschaltet nur beim Wechsel, gilt so auch nach Spruengen.
    const sollHimmel = story.etappe === 2 ? 'night' : 'day';
    if(skyMode !== sollHimmel) setSky(sollHimmel);                // global-ok: Engine
    introDt(dt);
    updateMarken();
    return loopOrig.apply(this, arguments);
  };
}

// ---- Radar -----------------------------------------------------------------------------------
// Zu Fuss: die beiden Wege von Etappe 1 (X-Wing weiss, U-Boot gelb). In Fahrzeugen: story.ziel.
const COL_XWING = '#ffffff', COL_SUB = '#ffd23f', COL_ZIEL = '#ff5a3c';
function hookRadar(){
  const footOrig = footTargets;
  footTargets = function(){
    if(story.etappe !== 1 || locale !== 'earth') return footOrig();
    const out = [{ x: eva.planeAt.x, z: eva.planeAt.z, col: COL_XWING, art: 'flieger', kurs: radarKurs(state.quat) }];   // Flieger-Symbol (Engine)
    const rg = ubootRingPlatz();
    if(rg) out.push({ x: rg.x, z: rg.z, col: COL_SUB });
    return out;
  };
  const activeOrig = activeTarget;
  activeTarget = function(){
    // Live-Feedback: in Etappe 6 kein roter Punkt (galt nur bis Etappe 4) -> in allen Etappen, sobald ein Ziel gesetzt ist
    if(story.ziel && !eva && locale === 'earth')
      return story.ziel ? { x: story.ziel.x, z: story.ziel.z, col: COL_ZIEL } : null;
    return activeOrig();
  };
}

// Radar und Sonar: Symbole, Spitze = Standort und Abstaende macht seit 23.10.2026 die Engine (radarSymbol). Hier nur noch:
// das Periskop zeigt nur nach einem Sonar-Ping (B) ein Bild – voll fuer PERI_HALT s, dann blendet es aus, bis es nach
// PERI_ZEIT s weg ist (Engine-Hook periscopeSicht). Jeder Ping baut es neu auf und startet die Zeit von vorn. So gewoehnt
// man sich an, den Ping zu benutzen.
function hookRadarAnzeige(){
  const PERI_ZEIT = 10, PERI_HALT = 2;
  let periPingT = -1;                                      // s seit dem letzten Ping (-1 = keiner)
  const pingOrig = sonarPing;
  sonarPing = function(){
    const neu = sonarCool <= 0;                            // nur ein echter Ping, nicht in der Sperre
    const r = pingOrig.apply(this, arguments);
    if(neu){ periPingT = 0; periT = 0; }                   // periT = 0: Umgebung jetzt neu abtasten
    return r;
  };
  periscopeSicht = function(){
    return periPingT < 0 ? 0 : Math.max(0, Math.min(1, 1 - (periPingT - PERI_HALT) / (PERI_ZEIT - PERI_HALT)));
  };
  const periOrig = updatePeriscope;
  updatePeriscope = function(dt){
    const r = periOrig.apply(this, arguments);
    if(!r){ periPingT = -1; return r; }
    if(periPingT >= 0) periPingT += dt || 0;
    // ohne Bild: kleiner Hinweis auf den Ping – nur in Etappe 1 (spaeter ist die Scheibe ohne Ping einfach dunkel, Live-Wunsch)
    if(periscopeSicht() <= 0 && story.etappe === 1){
      const g = radarCtx, cx = radarCv.width / 2, cy = radarCv.height / 2;
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.font = '11px system-ui,sans-serif'; g.textAlign = 'center';
      g.fillText('B: Ping', cx, cy + 34);
    }
    return r;
  };
}

// ---- Hinweis oben (kurze Aufgabe) ------------------------------------------------------------
let hinweisEl = null;
function hinweis(text){
  if(!hinweisEl){
    hinweisEl = document.createElement('div');
    hinweisEl.style.cssText = 'position:absolute;left:50%;top:14px;transform:translateX(-50%);'
      + 'padding:8px 16px;border-radius:8px;background:rgba(0,0,0,.5);color:#fff;'
      + 'font:17px system-ui,sans-serif;pointer-events:none;z-index:20;transition:opacity .4s;';
    document.body.appendChild(hinweisEl);
  }
  hinweisEl.textContent = text || '';
  hinweisEl.style.opacity = text ? '1' : '0';
}

// ---- Schwarzblende mit Text ------------------------------------------------------------------
// schwarz(text, dauerSek, mitte) : blendet ab, ruft mitte() im Schwarzen, blendet wieder auf.
let schwarzEl = null;
function schwarz(text, dauer, mitte){
  if(!schwarzEl){
    schwarzEl = document.createElement('div');
    schwarzEl.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;display:flex;'
      + 'align-items:center;justify-content:center;color:#fff;font:600 34px system-ui,sans-serif;'
      + 'text-align:center;transition:opacity .8s;pointer-events:none;z-index:25;';
    document.body.appendChild(schwarzEl);
  }
  schwarzEl.textContent = '';
  schwarzEl.style.opacity = '1';
  setTimeout(() => {
    schwarzEl.textContent = text || '';
    if(mitte) mitte();
    setTimeout(() => { if(story.phase !== 'platzhalter') schwarzEl.style.opacity = '0'; }, (dauer || 2) * 1000);
  }, 900);
}

story.schwarz = schwarz;                             // etappe5b.js: Blende beim Einsteigen ins U-Boot

// ---- Tage ------------------------------------------------------------------------------------
function tageVergangen(n){
  story.tage += n;
  return n === 1 ? 'Ein Tag vergangen' : (n + ' Tage vergangen');
}

// ---- Startsequenz (im Konzept: Preflight-Check; die Stimme kann das Wort nicht sprechen) -----
// Reihenfolge laut Konzept: Bremse halten -> links -> rechts -> hoch -> runter -> Bremse los -> Ausrichten (seit 04.11.2026, Live-Wunsch:
// Bremse = X halten, Ausrichten = A druecken wie in allen Spielen; beim Kurzschluss umgekehrt: Bremse = A, Ausrichten = X; kein Gas mehr).
// Gewertet wird die Eingabe (in Etappe 1 ohne Kurzschluss). Beliebig oft neu beginnen; 10 s Zeit.
const PF_ZEIT = 10;
const PF_SCHRITTE = ['Bremse halten', 'Links', 'Rechts', 'Hoch', 'Runter', 'Bremse los', 'Ausrichten'];
const pf = story.preflight = { aktiv: false, t: 0, schritt: 0, gruen: false, el: null };

// Unter dem Hinweisfeld (Live-Wunsch 03.11.2026: Flugrichtungs-Hinweis und Startsequenz lagen beide oben in der Mitte uebereinander):
// steht ein Hinweis, rueckt das Startsequenz-Feld darunter, sonst bleibt es oben
function pfOben(){
  const h = hinweisEl && hinweisEl.textContent && hinweisEl.style.opacity !== '0' ? hinweisEl : null;
  return (h ? h.offsetTop + h.offsetHeight + 8 : 16) + 'px';
}
function pfHud(){
  if(pf.el){ const o = pfOben(); if(pf.el.style.top !== o) pf.el.style.top = o; }
  if(!pf.el){
    pf.el = document.createElement('div');
    // oben in der Mitte (Live-Wunsch 02.11.2026: links liegt jetzt der Hoehenbalken, vorher verdeckte das Feld seine Beschriftung)
    pf.el.style.cssText = 'position:absolute;left:50%;top:16px;transform:translateX(-50%);'
      + 'padding:12px 16px;border-radius:10px;background:rgba(0,0,0,.6);color:#fff;'
      + 'font:16px/1.6 system-ui,sans-serif;min-width:210px;z-index:20;';
    document.body.appendChild(pf.el);
  }
  const lamp = pf.gruen ? '#2ecc40' : (pf.schritt > 0 ? '#ffb000' : '#e03c31');
  let h = '<div style="display:flex;align-items:center;gap:10px;font-weight:700;margin-bottom:6px">'
    + '<span style="width:16px;height:16px;border-radius:50%;background:' + lamp
    + ';box-shadow:0 0 10px ' + lamp + '"></span>STARTSEQUENZ'
    + (pf.kurzschluss ? '<span title="" style="margin-left:8px;padding:0 6px;border-radius:4px;background:#e03c31;'
        + 'box-shadow:0 0 10px #e03c31;font-size:15px">⇄</span>' : '')
    + '<span style="margin-left:auto;font-family:monospace;font-size:20px">'
    + (pf.ohneZeit ? '' : Math.max(0, pf.zeit - pf.t).toFixed(1)) + '</span></div>';
  // Keine Anleitung: wer die Startsequenz nicht kennt, soll scheitern (Etappe 1). Nur Leuchte + Zeit.
  pf.el.innerHTML = h;
  pf.el.style.display = pf.aktiv || pf.gruen ? '' : 'none';
}

// opts: { kurzschluss, ohneZeit, still, danach(ok) } – ohne opts wie im X-Wing (Etappe 2 = Kurzschluss)
function pfStart(opts){
  opts = opts || {};
  pf.kurzschluss = opts.kurzschluss !== undefined ? opts.kurzschluss : story.etappe === 2;   // nur Etappe 2: X-Wing-Falle
  pf.ohneZeit = !!opts.ohneZeit;
  pf.zeit = opts.zeit || PF_ZEIT;                      // eigene Zeit (Air Race: 20 s)
  pf.danach = opts.danach || null;
  pf.aktiv = true; pf.t = 0; pf.schritt = 0; pf.gruen = false;
  gesehen(pf.kurzschluss ? 'startsequenzKurzschluss' : 'startsequenz');
  hinweis('');
  if(!opts.still) sprich(['Bitte Startsequenz durchführen!'], null, 'bordcomputer');
  pfHud();
}
story.pfStart = pfStart;

// Eingaben roh lesen (unabhaengig davon, was die Engine daraus macht)
function pfEingabe(inp){
  // gas = "Ausrichten" (Name bleibt fuer die Gas-Sperre): Controller A, Tastatur A; Bremse: Controller X, Tastatur C
  let bremse = !!keys['KeyC'], gas = !!keys['KeyA'];
  if(gamepadIndex !== null){
    const gp = navigator.getGamepads()[gamepadIndex];
    if(gp){
      if(gp.buttons[2] && gp.buttons[2].pressed) bremse = true;
      if(gp.buttons[0] && gp.buttons[0].pressed) gas = true;
    }
  }
  const lr = (inp.yaw || 0) + (inp.roll || 0);   // links/rechts: Stick, Pfeile oder LT/RT, Q/E
  const e = { bremse, gas, links: lr < -0.6, rechts: lr > 0.6, hoch: inp.pitch > 0.6, runter: inp.pitch < -0.6 };
  if(!pf.kurzschluss) return e;
  // Kurzschluss: alle Eingaben vertauscht – Bremse <-> Gas, links <-> rechts, hoch <-> runter
  return { bremse: e.gas, gas: e.bremse, links: e.rechts, rechts: e.links, hoch: e.runter, runter: e.hoch };
}

function pfSchritt(e){
  const s = pf.schritt;
  // Bremse muss bis "Bremse los" gehalten werden, sonst von vorne
  if(s >= 1 && s <= 5 && !e.bremse){ pf.schritt = 0; return; }
  if(s === 0){ if(e.bremse) pf.schritt = 1; }
  else if(s === 1){ if(e.links) pf.schritt = 2; }
  else if(s === 2){ if(e.rechts) pf.schritt = 3; }
  else if(s === 3){ if(e.hoch) pf.schritt = 4; }
  else if(s === 4){ if(e.runter) pf.schritt = 5; }
}

function pfUpdate(dt, inp){
  pf.t += dt;
  const e = pfEingabe(inp);
  // "Bremse los" (5 -> 6) und "Ausrichten" (6 -> gruen) hier, weil pfSchritt Loslassen als Abbruch wertet
  if(pf.schritt === 5 && !e.bremse) pf.schritt = 6;
  else if(pf.schritt === 6){
    if(e.bremse) pf.schritt = 1;
    else if(e.gas){ pf.gruen = true; pf.schritt = 7; }
  } else pfSchritt(e);
  pfHud();
  if(pf.gruen){ pfFertig(true); return; }
  if(!pf.ohneZeit && pf.t >= pf.zeit) pfFertig(false);
}

// Live-Wunsch: das Gas der Startsequenz ("Gas geben" = letzter Schritt) darf den Flieger nicht steuern, sonst fliegt
// er beim Gruenwerden einfach los. Nach der Sequenz bleibt der Schub bei 0, bis das Gas einmal losgelassen wurde.
let pfGasSperre = false;
story.pfGasLos = () => { pfGasSperre = false; };          // etappe6b.js: Weiterflug nach der Zwischenszene mit 50 %
// Zwei Stufen: 'gehalten' (Sequenz-Gas noch gedrueckt) und 'los' (losgelassen). Auch nach dem Loslassen bleibt der
// Schub 0 – X/Shift sind der Boost der Engine, und der setzt beim LOSLASSEN 50 % (Live-Test: mit X fuhr er sofort
// los). Frei ist erst, wer das Gas neu drueckt oder den Schub anders verstellt (Stick, W/S).
let pfGasStufe = 'gehalten';
function pfGasSperreUpdate(inp){
  if(!pfGasSperre) return;
  const e = pfEingabe(inp || {});
  if(pfGasStufe === 'gehalten'){ if(!e.gas) pfGasStufe = 'los'; }
  else if(e.gas){ pfGasSperre = false; return; }       // neu gedrueckt: ab jetzt steuert das Gas
  const stick = gamepadIndex !== null ? (navigator.getGamepads()[gamepadIndex] || { axes: [] }).axes[3] || 0 : 0;
  if(keys['KeyW'] || keys['KeyS'] || Math.abs(stick) > 0.3){ if(pfGasStufe === 'los'){ pfGasSperre = false; return; } }
  state.throttle = 0; boosting = false;
}
function pfFertig(ok){
  pf.aktiv = false;
  pfGasSperre = false; pfGasStufe = 'gehalten';   // seit 04.11.2026 gibt der letzte Schritt (Ausrichten) keinen Schub: keine Sperre
  story.preflightZeit = ok ? pf.t : null;
  if(pf.danach){                                   // eigener Ablauf (z. B. Transall-Flugschule)
    const f = pf.danach; pf.danach = null;
    if(ok) story.neueZeit(pf.kurzschluss ? 'startsequenzKurzschluss' : 'startsequenz', pf.t);   // ueber story: statistik.js haengt sich ein
    spaeter(2.5, () => { pf.gruen = false; pfHud(); });
    f(ok);
    return;
  }
  if(ok){
    story.neueZeit(pf.kurzschluss ? 'startsequenzKurzschluss' : 'startsequenz', pf.t);   // still speichern (statistik.js)
    sprich(['Startsequenz abgeschlossen. Guten Flug!'], null, 'bordcomputer');
    spaeter(2.5, () => { pf.gruen = false; pfHud(); });
    story.phase = 'freiflug';
    story.ziel = story.zielFuer ? story.zielFuer(story.etappe) : { x: 0, z: -9000 };   // Radarpunkt
    story.verdreht = pf.kurzschluss;     // Kurzschluss gilt weiter, bis man am Ziel ist
    hinweis('Folge dem roten Punkt im Radar – Start: rechter Stick nach vorn');
    spaeter(8, () => hinweis(''));
  } else {
    pfHud();
    autostart();
  }
}

// ---- Autostart (Startsequenz verpasst) -> Weltall --------------------------------------------
// Die Kamera bleibt am Strand stehen, der X-Wing steigt allein senkrecht und dann steil weg.
const auto = story.autostart = { aktiv: false, t: 0, camPos: null };
function autostart(){
  story.phase = 'autostart';
  auto.aktiv = true; auto.t = 0; auto.blende = false;     // blende hing nach dem Mars-Trip auf true -> Autostart endlos
  // erst senkrecht steigen und dabei das Fahrwerk einfahren (Engine: xwStartAnim / xwBereit), dann davon
  auto.weg = 0; auto.boden = state.pos.y;
  if(typeof xwStartAnim === 'function') xwStartAnim();
  auto.camPos = camera.position.clone();
  // ein Stueck zurueck und hoeher, damit man den Start sieht
  const back = new THREE.Vector3(0, 0, 1).applyQuaternion(state.quat);
  auto.camPos.set(state.pos.x + back.x * 45, state.pos.y + 9, state.pos.z + back.z * 45);
}
function autoUpdate(dt){
  auto.t += dt;
  const q = state.quat;
  if(typeof xwAnimSchritt === 'function') xwAnimSchritt(dt);
  // Senkrecht abheben, bis das Fahrwerk drin ist und er auf der Schwebehoehe steht (xwBereit) – vorher wie die Engine
  // beim Startknopf: bis 10 m/s, oben ausrollend. Ohne Fahrwerk-Modell wie frueher nach 3,5 s.
  const agl = state.pos.y - auto.boden;
  const bereit = typeof xwBereit === 'function' ? xwBereit(agl) : auto.t >= 3.5;
  if(!auto.weg && !bereit){
    state.onGround = false;
    const ziel = typeof XW_HOVER_ALT === 'number' ? XW_HOVER_ALT : 20;
    const vy = Math.max(1.5, Math.min(10, auto.t * 6, (ziel - agl) * 0.5));
    state.vel.set(0, vy, 0);
    state.pos.addScaledVector(state.vel, dt);
  } else {
    // Nase hoch und davon (auto.weg: Zeit seit dem Losfliegen – die Blende kommt 5,5 s danach, wie vorher)
    auto.weg += dt;
    const k = Math.min(1, auto.weg / 2.5);
    const yaw = new THREE.Euler().setFromQuaternion(q, 'YXZ').y;
    q.setFromEuler(new THREE.Euler(k * 1.2, yaw, 0, 'YXZ'));
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const v = 20 + auto.weg * 60;
    state.vel.copy(fwd).multiplyScalar(v);
    state.pos.addScaledVector(state.vel, dt);
  }
  state.throttle = 1;
  planeGroup.position.copy(state.pos); planeGroup.quaternion.copy(q);
  if(auto.weg > 5.5 && !auto.blende){
    auto.blende = true;
    schwarz('', 2.5, () => {
      auto.aktiv = false;
      if(story.onWeltall) story.onWeltall();
      else platzhalter('Weiter im Weltall: Mars-Trip (folgt im nächsten Schritt)');
    });
  }
}

// Absturz im Flugzweig von Etappe 1 (Freiflug oder Mars-Trip, egal wo): 7 Tage
function absturzEnde(){
  if(story.ende) return;
  story.ende = true;
  if(mars.phase) mars.phase = 'fertig';
  hinweis('');
  state.vel.set(0, 0, 0);
  story.etappeEnde(7, story.phase === 'mars' ? 'Absturz auf dem ' + TRIP[mars.ort || 'mars'].ziel + '-Trip'
    : (story.phase === 'flugschule' ? 'Absturz mit der Transall' : 'nach Absturz'));
}

story.e1aufraeumen = function(){
  // Zustaende, die sonst in die naechste Etappe mitlaufen (siehe autostart: blende blieb haengen)
  auto.blende = false; auto.t = 0; story.ende = false;
  mars.stein = null; mars.ort = null; mars.hinweisWeg = false; mars.rede = null;
  pf.gruen = false; pf.schritt = 0; pf.t = 0;
  // Etappe-1-Kulissen ENTFERNEN, nicht nur ausblenden – sonst sammeln sie sich ueber sechs Etappen an
  story.weltEntsorgen(1);                    // ueber story.: objekte.js nimmt dabei auch die Grenzen der Welt mit
  marken.length = 0; ringMesh = null; story.schule = null;
  entsorgen(mars.steinObj); mars.steinObj = null;
  if(ub.padEl) ub.padEl.style.display = 'none';
  if(ub.fotoEl) ub.fotoEl.style.display = 'none';
  if(pf.el) pf.el.style.display = 'none';
  ub.aktiv = false; mars.phase = null; pf.aktiv = false; auto.aktiv = false;
  story.ziel = null;
};

// Etappe 1 geschafft: Globus-Reise nach Etappe 2, dann (vorerst) Platzhalter
function etappeEnde(tage, wie){
  if(story.etappe === 1) story.e1weg = story.phase === 'mars' || mars.phase === 'fertig' ? 'mars'
    : (ub.fotos && Object.keys(ub.fotos).length >= 2 ? 'uboot' : 'xwing');
  // Etappe 2: 'mond' (X-Wing-Falle verpasst), 'transall' oder 'xwing' – fuer den zweiten Mond-Trip
  if(story.etappe === 2) story.e2weg = story.phase === 'mars' || mars.phase === 'fertig' ? 'mond'
    : (story.phase === 'flugschule' ? 'transall' : 'xwing');
  story.phase = 'reise';
  story.verdreht = false;                  // Kurzschluss endet mit der Etappe
  const text = tageVergangen(tage) + ' (' + wie + ') · noch ' + (42 - story.tage) + ' von 42 Tagen';
  story.globusReise(story.etappe, text, () => {
    story.etappe++;
    story.spaeter(0, () => { if(typeof blendenSofort === 'function') blendenSofort(); });   // Licht am neuen Ort gleich richtig (Engine)
    if(story.etappe === 2 && story.etappe2Start){ hinweis(''); story.etappe2Start(); return; }
    if(story.etappe === 3 && story.etappe3Start){ hinweis(''); story.etappe3Start(); return; }
    if(story.etappe === 4 && story.etappe4Start){ hinweis(''); story.etappe4Start(); return; }
    if(story.etappe === 5 && story.etappe5Start){ hinweis(''); story.etappe5Start(); return; }
    if(story.etappe === 6 && story.etappe6Start){ hinweis(''); story.etappe6Start(); return; }
    platzhalter('Etappe ' + story.etappe + ' (folgt) – Tag ' + story.tage + ' von 42');
  });
}

// Vorlaeufiges Schild fuer noch nicht gebaute Teile
function platzhalter(text){
  story.phase = 'platzhalter';
  masterBlende(0, 0.8);
  schwarzEl.style.transition = 'none';
  schwarzEl.style.opacity = '1';
  schwarzEl.innerHTML = '<div>' + text + '<div style="font-size:18px;opacity:.7;margin-top:12px">(Taste R: neu starten)</div></div>';
  window.addEventListener('keydown', e => { if(e.code === 'KeyR') location.reload(); });
}

// ---- Mars-Trip (Startsequenz verpasst) -------------------------------------------------------
// Nach dem Autostart: im All, Blick zum Mars. Hinfliegen, landen, aussteigen, den leuchtenden Stein
// holen (Y), wieder einsteigen (ohne Startsequenz) und zurueck zur Erde -> 7 Tage.
// Etappe 2 (X-Wing-Falle verpasst): Autopilot zum Mond. Text je nach Etappe 1:
// - war schon auf dem Mars: kurz ("Du schon wieder ...")
// - U-Boot oder Startsequenz geschafft: wie der Mars-Text, nur fuer den Mond (mit Flugerklaerung)
const MOND_KURZ = [
  'Du schon wieder! Wohl immer noch ein wenig nervös, was?',
  'Diesmal war es aber nicht dein Fehler. Der Flieger hatte einen Kurzschluss, deshalb war die Startsequenz anders als gewohnt.',
  'Wir haben das wieder automatisch geregelt. Alles andere kennst du ja schon!',
  'Der einzige Unterschied ist: Diesmal fliegst du zum Mond… und holst von dort einen Stein. Bis in einer Woche dann!',
];
function mondLang(){
  return [
    // Etappe 3, zum ersten Mal im All: wie Etappe 2 Fall B, nur ohne Kurzschluss (den gibt es dort nicht)
    story.etappe >= 3 ? 'Hallo Samu! Du bist wohl etwas nervös gewesen…'
      : 'Hallo Samu! Da hatte der Flieger wohl einen Kurzschluss, deshalb war die Startsequenz anders als gewohnt.',
    'Aber keine Sorge! Wir haben die Startsequenz und den Start automatisch durchgeführt.',
    'Zur Erinnerung: Du hast dich freiwillig gemeldet, zum Mond zu fliegen… und als Beweis einen Stein mitzubringen!',
  ].concat(MARS_TEXT.slice(3, 10).map(zumMond));             // Flugerklaerung + Schluss wie beim Mars, "Mars" -> "Mond"
}
// Etappe 3 (kein Kurzschluss) – vier Faelle, je nachdem, wo Samu schon war:
//   Mars und Mond  -> MOND_PROFI      Mond, nicht Mars -> MOND_ZWEITER (Konzept: "zweiter Mond-Trip")
//   Mars, nicht Mond -> MOND_NACH_MARS   zum ersten Mal -> mondLang() mit voller Flugerklaerung
const MOND_PROFI = [
  'Na, wen haben wir denn da? Erst der Mars, dann der Mond, und jetzt schon wieder. Du bist ja ein richtiger Weltraum-Profi.',
  'Das trifft sich gut. Wir haben es nämlich auch verbockt und den Stein vom Mond verloren.',
  'Hol mal bitte noch einen. Du weißt ja, wie es geht. Bis nächste Woche dann!',
];
const MOND_ZWEITER = [
  'Du schon wieder.',
  'Das trifft sich ja gut. Wir haben es nämlich auch verbockt und den Stein vom Mond verloren.',
  'Hol mal bitte noch einen. Du weißt ja, wie es geht. Bis nächste Woche dann!',
];
const MOND_NACH_MARS = [
  'Du schon wieder. Wohl immer noch ein wenig nervös, was?',
  'Wir haben die Startsequenz und den Start wieder automatisch erledigt. Wie man fliegt, weißt du ja noch vom Mars.',
  'Diesmal geht es zum Mond. Hol von dort einen Stein, genau wie auf dem Mars. Bis in einer Woche dann!',
];
function mondText(){
  if(story.etappe >= 3){
    const warMars = story.e1weg === 'mars', warMond = story.e2weg === 'mond';
    if(warMars && warMond) return MOND_PROFI;
    if(warMond) return MOND_ZWEITER;
    if(warMars) return MOND_NACH_MARS;
    return mondLang();
  }
  return story.e1weg === 'mars' ? MOND_KURZ : mondLang();     // Etappe 2
}
const TRIP = {
  mars: { text: () => MARS_TEXT, ziel: 'Mars', stein: 'Stein', farbe: 0xff7a2a, glanz: 0xff4400 },
  moon: { text: mondText, ziel: 'Mond', stein: 'Stein', farbe: 0xd8d8e6, glanz: 0x8888aa },
};
function tripOrt(){ return story.etappe >= 2 ? 'moon' : 'mars'; }
// Text vom User ueberarbeitet (09.10.2026, SPRECHTEXTE.md). Index 3-9 nutzt auch der Mond-Trip (mondLang) – dort wird
// "Mars" zu "Mond" (zumMond).
const MARS_TEXT = [
  'Hallo Samu! Du bist wohl etwas nervös gewesen…',
  'Aber keine Sorge! Wir haben die Startsequenz und den Start einfach automatisch durchgeführt.',
  'Zur Erinnerung: Du hast dich freiwillig gemeldet, als erster Mensch zum Mars zu fliegen… und als Beweis einen Stein mitzubringen!',
  'Falls du vergessen hast, wie man fliegt, hier noch einmal die Steuerung:',
  'Mit dem linken Stick lenkst du… und hebst oder senkst die Nase. Mit der linken und rechten Schultertaste rollst du das Schiff.',
  'Mit dem rechten Stick stellst du den Schub ein. Bei vollem Schub springt der Warp-Antrieb an! So kommst du blitzschnell zum Mars.',
  'Der rote Punkt im Radar zeigt dir den Weg. Kurz vor dem Mars bremst der Antrieb von selbst ab.',
  'Zum Landen gehst du runter auf zehn Prozent Schub. Dann sinkt der X-Wing langsam… und setzt senkrecht auf.',
  'Mit der Y-Taste steigst du aus… und später wieder ein. Zum Starten gibst du zwanzig Prozent Schub, dann steigst du senkrecht auf.',
  'Du schaffst das schon! Wir hören uns in einer Woche wieder… Viel Spaß auf dem Mars!',
];
const zumMond = (t) => t.replace(/zum Mars/g, 'zum Mond').replace(/dem Mars/g, 'dem Mond');
// Live-Wunsch 19.10.2026: der Stein bekommt dieselbe Markierung wie die Einstiege auf der Erde (Saeule, Pfeil, Schild "Stein",
// gleiche Hoehen) und einen Ring am Boden; steht Samu im Ring, kommt das Y. Saeule und Schild in Weiss (Standard wie "1 Tag"),
// Pfeilspitze und Ring im Leuchtrot der alten Steinsaeule. Der Stein liegt still auf dem Boden (vorher drehte er sich).
const STEIN_R = RING_R;      // m: im Ring -> Y (vorher 4 m um den Stein)
const STEIN_ROT = 0xff5522;  // Leuchtrot (Pfeilspitze, Ring)
const mars = story.mars = { phase: null, stein: null, steinObj: null, steinSaeule: null, rede: null };

// Nase auf ein Ziel, die Fluegel waagerecht (Live-Befund 19.10.2026: "kommt der X-Wing im All an, trudelt er immer leicht nach
// rechts"). setFromUnitVectors dreht auf dem kuerzesten Weg und liess ihn dabei um bis zu 82 Grad auf die Seite gerollt – die
// Kurvenlogik (Querlage = Kurve) machte daraus eine Dauerdrehung, gemessen 4 Grad/s. Jetzt nur Kurs und Nicken, Rollen 0.
function nasePlan(ziel){
  const d = ziel.clone().sub(state.pos); if(d.lengthSq() < 1) return;
  d.normalize();
  const yaw = Math.atan2(-d.x, -d.z), pitch = Math.asin(Math.max(-1, Math.min(1, d.y)));
  state.quat.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
  if(state.angVel) state.angVel.set(0, 0, 0);
}
// Beim Abflug von Mond/Mars (Live-Wunsch 19.10.2026): nach dem Uebergang ins All immer die Erde vor sich. Die Engine
// (leaveGround) behielt die Blickrichtung vom Abflug – meist ins Leere.
function hookAbflugErde(){
  const orig = leaveGround;
  leaveGround = function(){
    const r = orig.apply(this, arguments);
    if(typeof earthHome !== 'undefined' && earthHome){ nasePlan(earthHome); planeGroup.quaternion.copy(state.quat); snapCamera(); }
    return r;
  };
}
function marsStart(){
  story.phase = 'mars';
  mars.phase = 'hin';
  // ins All: hoch ueber die Insel, Weltall betreten, dann die Nase auf den Mars richten
  state.pos.set(state.pos.x, SPACE_Y + 2000, state.pos.z);
  state.onGround = false; state.crashed = false;
  enterSpace();
  mars.ort = tripOrt();
  const m = bodyOf(mars.ort);
  if(m) nasePlan(m.center);
  state.vel.set(0, 0, 0); state.throttle = 0.3;
  planeGroup.position.copy(state.pos); planeGroup.quaternion.copy(state.quat);
  snapCamera();
  story.verdreht = false;                 // der Autopilot hat uebernommen: Steuerung normal
  mars.rede = sprich(TRIP[mars.ort].text(), () => {
    hinweis('Flieg zum ' + TRIP[mars.ort].ziel + ' und hol ' + (mars.ort === 'moon' ? 'Mondgestein' : 'einen Stein'));
    spaeter(9, () => { if(mars.phase === 'hin') hinweis(''); });
  });
}

// Stein neben dem Landeplatz: leuchtend orange, mit Lichtsaeule
// Wo liegt der Stein? Mars: 22/10 m neben dem Landeplatz. Mond: auf der hellen Plattform der
// Mondbasis (Ringe 100-260 m ums Zentrum, eigene Hoehe ueber basePlatformNear) – dort ist der Boden
// sicher bekannt; neben dem Landeplatz lag er auf dem noch nicht vermessenen Kraterfeld in der Luft.
const STEIN_PLATTFORM_R = 130;
function steinPlatz(){
  if((mars.ort || 'mars') === 'moon' && typeof _lastBase !== 'undefined' && _lastBase){
    const b = _lastBase;
    let dx = state.pos.x - b.x, dz = state.pos.z - b.z; const n = Math.hypot(dx, dz) || 1;
    return { x: b.x + dx / n * STEIN_PLATTFORM_R, z: b.z + dz / n * STEIN_PLATTFORM_R, plattform: true };
  }
  return { x: state.pos.x + 22, z: state.pos.z + 10, plattform: false };
}
function steinHoehe(x, z){
  const pl = typeof basePlatformNear === 'function' ? basePlatformNear(x, z) : null;
  // Zu Fuss gilt der SICHTBARE Boden (evaFootY, da stehen Samus Fuesse): auf dem Mars weicht surfaceY bis mehrere Meter davon
  // ab (der Stein schwebte), auf dem Mond liegt der gezeichnete Boden an der Basis bis 1 m ueber basePlatformNear (Stein und
  // Ring steckten darin) – Live-Befund 19.10.2026. Auf der Plattform nie darunter.
  if(eva) return pl !== null ? Math.max(pl, evaFootY(x, z)) : evaFootY(x, z);
  return pl !== null ? pl : surfaceY(x, z);
}
function marsStein(){
  if(mars.steinObj || mars.stein === 'geholt') return;
  if((mars.ort || 'mars') === 'moon' && (typeof _lastBase === 'undefined' || !_lastBase)) return;   // Basis noch nicht gestellt
  const sp = steinPlatz();
  const x = sp.x, z = sp.z;
  const y = steinHoehe(x, z);
  const g = new THREE.Group();
  const stein = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0),   // ein Brocken zum Mitnehmen
    new THREE.MeshLambertMaterial({ color: TRIP[mars.ort || 'mars'].farbe, emissive: TRIP[mars.ort || 'mars'].glanz, emissiveIntensity: 0.9 }));
  // liegt auf dem Boden: etwas flacher und halb eingesunken (Dodekaeder r 0,3, mit 0,7 senkrecht gestaucht)
  stein.scale.set(1, 0.7, 1); stein.position.y = 0.14; stein.rotation.set(0.4, 0.7, 0.2);
  g.add(stein);
  // Ring am Boden (wie die gelben Einstiegsringe auf der Erde, im Leuchtrot). Er liegt AUF dem Boden: jeder Punkt bekommt die
  // Bodenhoehe an seiner Stelle (steinRingAnlegen). Live-Befund 19.10.2026: flach stak er am Hang halb im Boden, und mit
  // abgeschalteter Tiefenpruefung (oder polygonOffset, das bei flachem Blick nahe der Kamera zu stark wird) lag er ueber
  // Samu und Barki. Normale Tiefenpruefung wie die Erd-Ringe, er liegt ja jetzt auf dem Boden.
  const rg = new THREE.RingGeometry(RING_R - 0.7, RING_R, 64, 1); rg.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: STEIN_ROT, transparent: true, opacity: 0.8,
    side: THREE.DoubleSide, depthWrite: false }));
  ring.renderOrder = 996;
  g.add(ring);
  g.position.set(x, y, z);
  scene.add(g);                               // global-ok: steht auf Mond/Mars, nicht in einer Erd-Welt
  // Markierung wie auf der Erde (Saeule + Pfeil + Schild "Stein"), direkt in der Szene
  const mk = baueMarke(0xffffff, STEIN_ROT, true);
  mk.schild = baueSchild(TRIP[mars.ort || 'mars'].stein, '#ffffff', true);
  mars.steinObj = g; mars.steinRing = ring; mars.steinMarke = mk; mars.stein = { x, z };
  steinRingAnlegen();
}
// Den Ring auf den Boden legen: jeder Punkt auf die SICHTBARE Bodenhoehe, relativ zur Gruppe (die auf der Hoehe der Steinmitte
// steht). Sichtbar = evaFootY, wo auch Samus Fuesse stehen: auf dem Mond liegt der gezeichnete Boden an der Basis bis 1 m
// ueber basePlatformNear (gemessen 19.10.2026, C:/tmp/sfg/stein_mond4.js) – mit steinHoehe steckte der Ring dort im Boden.
// Laeuft beim Bau und danach alle STEIN_RING_T s (der Boden kann nachladen; marsUpdate setzt die Gruppe jedes Bild neu).
const STEIN_RING_T = 0.5, STEIN_RING_LUFT = 0.08;
function steinRingAnlegen(){
  const ring = mars.steinRing, o = mars.steinObj; if(!ring || !o) return;
  const pos = ring.geometry.attributes.position, y0 = o.position.y;
  for(let i = 0; i < pos.count; i++){
    const wx = o.position.x + pos.getX(i), wz = o.position.z + pos.getZ(i);
    // NUR der sichtbare Boden (evaFootY): surfaceY weicht auf dem Mars bis 2 m davon ab, mit steinHoehe (max) stand der Ring
    // am Hang dann in der Luft und lag vor Samu (gemessen 19.10.2026, C:/tmp/sfg/stein_marke4.js)
    pos.setY(i, (eva ? evaFootY(wx, wz) : steinHoehe(wx, wz)) - y0 + STEIN_RING_LUFT);
  }
  pos.needsUpdate = true; ring.geometry.computeBoundingSphere();
  mars.steinRingT = STEIN_RING_T;
}
// Markierung des Steins wieder weg (aufgehoben, Mond/Mars verlassen)
function steinMarkeWeg(){
  const mk = mars.steinMarke; if(!mk) return;
  for(const o of [mk.saeule, mk.pfeil, mk.schild]) if(o) entsorgen(o);
  mars.steinMarke = null;
}

function marsUpdate(dt){
  if(!mars.phase) return;
  if(mars.steinObj){
    const o = mars.steinObj, y = steinHoehe(o.position.x, o.position.z);
    const yAlt = o.position.y; o.position.y = y;
    if(Math.abs(y - yAlt) > 0.01 || (mars.steinRingT -= dt) <= 0) steinRingAnlegen();
    if(mars.steinRing) mars.steinRing.material.opacity = 0.55 + 0.35 * Math.sin(performance.now() / 1000 * 3);   // pulsiert wie auf der Erde
    // Markierung nur zu Fuss (wie auf der Erde) – im Flieger sieht man den Stein am Radar; fzg = 0 wie bei einem Ring
    if(mars.steinMarke) story.setzeMarke(mars.steinMarke, o.position.x, y, o.position.z, 0, !!eva);
  }
  if(locale === (mars.ort || 'mars')){
    if(mars.phase === 'hin'){ mars.phase = 'gelandet'; hinweis('Lande mit 10 % Schub, steig mit Y aus und hol den ' + TRIP[mars.ort || 'mars'].stein); }
    if(state.onGround || eva) marsStein();
    if(eva && mars.phase === 'gelandet' && !mars.hinweisWeg){ mars.hinweisWeg = true; hinweis('Hol den leuchtenden Stein'); spaeter(6, () => { if(mars.phase === 'gelandet') hinweis(''); }); }
  } else if(mars.steinObj && locale !== (mars.ort || 'mars')){
    entsorgen(mars.steinObj); mars.steinObj = null; mars.steinRing = null; steinMarkeWeg();
  }
}

// Y zu Fuss am Stein
function marsSteinNah(){
  if(!eva || !mars.stein || mars.stein === 'geholt' || locale !== (mars.ort || 'mars')) return false;
  const p = eva.group.position;
  return Math.hypot(p.x - mars.stein.x, p.z - mars.stein.z) < STEIN_R;
}
function marsSteinHolen(){
  mars.stein = 'geholt';
  if(mars.steinObj){ entsorgen(mars.steinObj); mars.steinObj = null; mars.steinRing = null; }
  steinMarkeWeg();
  mars.phase = 'zurueck';
  blitz();
  const st = TRIP[mars.ort || 'mars'].stein;
  sprich(['Klasse! Du hast den Beweis! Und jetzt… schnell zurück zur Erde!'], null, 'bodenstation');
  hinweis('🪨 ' + st + ' an Bord – zurück zur Erde (blauer Punkt)');
  spaeter(9, () => { if(mars.phase === 'zurueck') hinweis(''); });
}

// Erde erreicht: mit Stein -> 7 Tage; ohne Stein -> zurueck ins All
function marsErde(){
  if(mars.phase === 'zurueck'){
    mars.phase = 'fertig';
    story.etappeEnde(7, 'mit dem ' + TRIP[mars.ort || 'mars'].ziel + '-Trip');
    return true;
  }
  return false;
}

function hookMars(){
  story.onWeltall = marsStart;
  // Rover gibt es in Etappe 1 nicht (der Stein liegt nah genug)
  const roverObjOrig = roverObjFor;
  roverObjFor = function(){ return story.etappe <= 4 ? null : roverObjOrig.apply(this, arguments); };
  // Y am Stein
  const boardYOrig = evaBoardY;
  evaBoardY = function(){
    if(marsSteinNah()){ marsSteinHolen(); return; }
    return boardYOrig.apply(this, arguments);
  };
  // Zur Erde: mit Stein -> Ende; ohne Stein darf man nicht zurueck (wird ins All zurueckgeschoben)
  const enterEarthOrig = enterEarth;
  enterEarth = function(){
    if(story.etappe <= 3 && mars.phase && mars.phase !== 'fertig'){
      if(marsErde()) return enterEarthOrig.apply(this, arguments);
      // noch kein Stein: ein Stueck von der Erde weg zurueck ins All
      const n = state.pos.clone().sub(earthHome).normalize();
      state.pos.copy(earthHome).addScaledVector(n, EARTH_R + EARTH_Y + 3000);
      state.vel.multiplyScalar(-0.3);
      hinweis('Ohne Stein vom Mars geht es nicht zurück!');
      spaeter(4, () => hinweis(''));
      return;
    }
    return enterEarthOrig.apply(this, arguments);
  };
}

// ---- Kurzschluss im Flug (X-Wing-Falle gemeistert) --------------------------------------------
// Nach geschaffter Startsequenz mit Kurzschluss bleibt die Steuerung vertauscht, bis man am Ziel ist:
// links <-> rechts, hoch <-> runter, rollen gespiegelt; Bremse und Ausrichten getauscht (seit 04.11.2026: A halten = Bremse, X = ausrichten;
// Tastatur: A = Bremse, C = ausrichten).
function hookVerdreht(){
  const readInputOrig = readInput;
  let gasWar = false;
  let bremseWar = false;
  let verdrehtX = false;
  readInput = function(){
    const th = state.throttle;
    const inp = readInputOrig.apply(this, arguments);
    if(!story.verdreht || eva || pf.aktiv){ gasWar = bremseWar = false; return inp; }
    const gp = gamepadIndex !== null ? navigator.getGamepads()[gamepadIndex] : null;
    // die Engine-Bremse (X / C) gilt hier nicht: Schub wie vor readInput
    const engineBremse = !!(keys['KeyC'] || (gp && gp.buttons[2] && gp.buttons[2].pressed));
    if(engineBremse || bremseWar) state.throttle = th;
    // Bremse jetzt auf A (Controller) bzw. Taste A: halten -0,2, losgelassen weiter mit der jetzigen Fahrt
    const bremse = !!(keys['KeyA'] || (gp && gp.buttons[0] && gp.buttons[0].pressed));
    if(bremse) state.throttle = -0.2; else if(gasWar) state.throttle = schubHalten();
    gasWar = bremse;
    // Ausrichten jetzt auf X (Controller) bzw. Taste C (Flanke)
    if(engineBremse && !bremseWar && geradeMoeglich()){ verdrehtX = true; geradeStart(); verdrehtX = false; }
    bremseWar = engineBremse;
    return { pitch: -inp.pitch, roll: -inp.roll, yaw: -inp.yaw };
  };
  // im Kurzschluss richtet A nicht aus (das macht dort X)
  const geradeStartV = geradeStart;
  geradeStart = function(){ if(story.verdreht && !eva && !verdrehtX) return; return geradeStartV.apply(this, arguments); };
  const boostOrig = boostDruck;
  boostDruck = function(){
    if(story.verdreht && !eva){ state.throttle = -0.2; return; }      // "Gas" bremst
    return boostOrig.apply(this, arguments);
  };
}

// ---- Freiflug zum Radarpunkt ----------------------------------------------------------------
const ZIEL_R = 800;   // m waagerecht, Hoehe egal: ~16 px im Radar (49 m/px) – reicht ueber das ganze Dreieck,
                      // man fliegt also durch den Zielbereich, statt den Punkt auf die Spitze zu zirkeln
function freiflugUpdate(){
  if(locale !== 'earth' || !story.ziel) return;
  if(state.crashed) return;                 // Absturz: nach der Loeschsequenz ueber resetPlane
  const d = Math.hypot(state.pos.x - story.ziel.x, state.pos.z - story.ziel.z);
  if(d < ZIEL_R && !story.ende){
    story.ende = true;
    story.etappeEnde(1, 'mit dem X-Wing');
  }
}

// ---- U-Boot-Weg ------------------------------------------------------------------------------
// Stimme + Ziffernfeld (Code 14 02 – kommt in Etappe 6 wieder!), dann frei tauchen. Zwei
// UNTERSCHIEDLICHE Wracks fotografieren (Controller Y / Tastatur F) -> 4 Tage. Scheitern kann man hier nicht.
const UBOOT_TEXT = [
  // Text vom User ueberarbeitet (09.10.2026): der Code wird jetzt gesprochen (vorher nur im Ziffernfeld)
  'Hallo Samu! Danke für deine Hilfe.',
  'Du siehst noch recht jung aus… und als würdest du zum ersten Mal ein U-Boot steuern! Keine Sorge, wir helfen dir.',
  'Den Universal-Code für U-Boote haben wir bereits für dich eingegeben: eins… vier… null… zwei!',
  'Hier ist die kurze Erklärung für die Steuerung:',
  'Gib zuerst Fahrt! Ohne Fahrt kann das U-Boot nämlich nicht tauchen.',
  'Mit dem linken Stick tauchst du ab und hebst die Nase. Gelenkt wird nach links und rechts.',
  'Mit der Taste B schickst du einen Sonar-Ping durch das Wasser. Je näher ein Wrack ist, desto lauter kommt das Signal zurück! Auf deiner Bildschirmanzeige siehst du die Wracks kurz als rote Punkte.',
  'Wir wollen künstliche Riffe bauen, um der Umwelt zu helfen. Dafür brauchen wir Fotos von zwei unterschiedlichen Schiffswracks!',
];
// Fototaste: Y am Controller, F auf der Tastatur – genannt wird, was gerade angeschlossen ist
function fotoTaste(){ return gamepadIndex !== null ? 'Y' : 'F'; }
const FOTO_R = 130;             // m waagerecht vom Wrack
const FOTO_TIEFE = -10;         // m: getaucht
const ub = story.uboot = { aktiv: false, fotos: {}, rede: null, padEl: null, fotoEl: null, nah: null };

function ziffernfeld(code){
  if(!ub.padEl){
    ub.padEl = document.createElement('div'); ub.padEl.dataset.etappeHud = '1';
    ub.padEl.style.cssText = 'position:absolute;right:16px;bottom:16px;padding:10px;border-radius:10px;'
      + 'background:#1c1f24;border:2px solid #444;box-shadow:0 4px 14px rgba(0,0,0,.5);z-index:20;'
      + 'font-family:monospace;';
    document.body.appendChild(ub.padEl);
  }
  const tasten = ['1','2','3','4','5','6','7','8','9','*','0','#'];
  ub.padEl.innerHTML = '<div style="background:#0b0d0f;color:#ff2a2a;font-size:28px;letter-spacing:4px;'
    + 'padding:4px 10px;margin-bottom:8px;text-align:right;text-shadow:0 0 8px #f00;border-radius:4px">'
    + code + '</div><div style="display:grid;grid-template-columns:repeat(3,34px);gap:5px">'
    + tasten.map(t => '<div style="background:#3a3f46;color:#ddd;text-align:center;line-height:30px;'
      + 'border-radius:4px;font-size:15px">' + t + '</div>').join('') + '</div>';
  ub.padEl.style.display = '';
}

function ubootStart(){
  ub.aktiv = true; story.phase = 'uboot';
  hinweis('');
  ziffernfeld('14 02');
  ub.rede = sprich(UBOOT_TEXT.concat(['Wenn du nah genug an einem Wrack bist, machst du mit ' + fotoTaste() + ' ein Foto.', 'Viel Erfolg… und gute Fahrt!']), () => {
    if(ub.padEl) ub.padEl.style.display = 'none';        // Code-Anzeige nach der Ansage weg
    hinweis('Finde zwei unterschiedliche Wracks und fotografiere sie (' + fotoTaste() + ')');
    spaeter(9, () => { if(ub.aktiv) hinweis(''); });
  });
}

function fotoAnzeige(){
  if(!ub.fotoEl){
    ub.fotoEl = document.createElement('div'); ub.fotoEl.dataset.etappeHud = '1';
    ub.fotoEl.style.cssText = 'position:absolute;left:50%;top:60px;transform:translateX(-50%);'
      + 'padding:6px 14px;border-radius:8px;background:rgba(0,0,0,.5);color:#fff;'
      + 'font:16px system-ui,sans-serif;pointer-events:none;z-index:20;';
    document.body.appendChild(ub.fotoEl);
  }
  const n = Object.keys(ub.fotos).length;
  ub.fotoEl.textContent = '📷 Fotos ' + n + '/2' + (ub.nah ? '  ·  ' + fotoTaste() + ': Foto machen' : '');
}

// naechstes Wrack in Fotoreichweite (oder null): getaucht, nah genug und VOR dem U-Boot
// (hoechstens 60 Grad seitlich) – fotografiert wird, was man sieht.
const FOTO_KEGEL = Math.cos(60 * Math.PI / 180);
function wrackNah(){
  if(state.pos.y > FOTO_TIEFE) return null;
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(state.quat);
  const fl = Math.hypot(fwd.x, fwd.z) || 1;
  let best = null, bd = FOTO_R;
  for(const w of story.wracks){
    const dx = w.wx - state.pos.x, dz = w.wz - state.pos.z;
    const d = Math.hypot(dx, dz);
    if(d >= bd) continue;
    if(d > 20 && (dx * fwd.x + dz * fwd.z) / (d * fl) < FOTO_KEGEL) continue;
    bd = d; best = w;
  }
  return best;
}

let blitzEl = null;
function blitz(){
  if(!blitzEl){
    blitzEl = document.createElement('div');
    blitzEl.style.cssText = 'position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;'
      + 'z-index:24;transition:opacity .5s;';
    document.body.appendChild(blitzEl);
  }
  blitzEl.style.transition = 'none'; blitzEl.style.opacity = '0.85';
  requestAnimationFrame(() => { blitzEl.style.transition = 'opacity .6s'; blitzEl.style.opacity = '0'; });
}

const NAME = { liberty: 'Frachter', sail: 'Segelschiff' };
function fotoMachen(){
  const w = ub.nah;
  if(!w || !ub.aktiv) return;
  blitz();
  if(ub.fotos[w.key]){
    sprich(['Diesen Schiffstyp haben wir schon! Such bitte ein anderes Wrack.'], null, 'ubootCrew');
    return;
  }
  ub.fotos[w.key] = true;
  const n = Object.keys(ub.fotos).length;
  if(n < 2){
    sprich(['Klasse, ein ' + NAME[w.key] + '! Jetzt fehlt nur noch ein zweites, anderes Schiff.'], null, 'ubootCrew');
  } else {
    sprich(['Toll gemacht! Mit deinen beiden Fotos können wir die Riffe bauen. Vielen Dank, Samu!'], null, 'ubootCrew');
    ub.aktiv = false; story.phase = 'uboot-fertig';
    ub.nah = null; fotoAnzeige();
    spaeter(3.5, () => {
      ub.fotoEl.style.display = 'none'; ub.padEl.style.display = 'none';
      story.etappeEnde(4, 'mit dem U-Boot');
    });
  }
}

function ubootUpdate(){
  if(!ub.aktiv) return;
  ub.nah = wrackNah();
  fotoAnzeige();
  // Y am Controller bzw. F: Foto. Y ruft zwar auch buttonY der Engine, das ist im U-Boot aber
  // gesperrt (story.phase, siehe hookEinsteigen) – aussteigen geht hier ohnehin nicht.
  const gp = gamepadIndex !== null ? navigator.getGamepads()[gamepadIndex] : null;
  const y = !!(gp && gp.buttons[3] && gp.buttons[3].pressed);
  if(y && !ub.yPrev) fotoMachen();
  ub.yPrev = y;
}
addEventListener('keydown', e => { if(e.code === 'KeyF' && !e.repeat) fotoMachen(); });
// X hat im U-Boot keine Aufgabe, die Engine verstellt damit aber den Schub: Tastatur-X setzt ihn
// auf 0, Controller-X (Boost) auf 100 % und beim Loslassen auf 50 %. Tastatur-X wird hier vor der
// Engine abgefangen (Capture), Controller-X in hookEinsteigen (readInput).
addEventListener('keydown', e => { if(ub.aktiv && e.code === 'KeyX') e.stopImmediatePropagation(); }, true);

// ---- Einsteigen ------------------------------------------------------------------------------
function hookEinsteigen(){
  const subOrig = evaBoardHarborSub;
  evaBoardHarborSub = function(){
    const r = subOrig.apply(this, arguments);
    if(story.etappe === 1 && !story.phase && isSub()) ubootStart();
    return r;
  };
  const boardOrig = evaBoard;
  evaBoard = function(){
    const r = boardOrig.apply(this, arguments);
    if(story.etappe <= 3 && !story.phase && isXWing()) pfStart();
    return r;
  };
  // Waehrend Startsequenz und Autostart: Flieger steht bzw. fliegt allein (keine Physik/Eingabe)
  const physOrig = stepPhysics;
  stepPhysics = function(dt, inp){
    if(pf.aktiv){
      pfUpdate(dt, inp);
      state.vel.set(0, 0, 0); state.throttle = 0;
      return;
    }
    if(auto.aktiv){ autoUpdate(dt); return; }
    if(story.phase === 'platzhalter' || story.phase === 'reise'){ state.vel.set(0, 0, 0); return; }   // Spiel steht hinter Schild/Globus
    pfGasSperreUpdate(inp);                              // vor der Physik: Schub 0, solange das Sequenz-Gas noch gehalten wird
    const r = physOrig.apply(this, arguments);
    pfGasSperreUpdate(inp);
    if(story.phase === 'freiflug') freiflugUpdate();
    if(story.phase === 'mars') marsUpdate(dt);
    if(ub.aktiv){ ubootUpdate(); boosting = false; }      // kein Boost im U-Boot
    return r;
  };
  // Controller-X im U-Boot: Schub bleibt, wie er vor readInput war (sonst Halten = 100 %,
  // Loslassen = 50 %). Solange X gedrueckt ist, wirkt auch der R-Stick nicht – dafuer bleibt die
  // Fahrt genau so, wie sie eingestellt war.
  const inputOrig = readInput;
  readInput = function(){
    const gp = gamepadIndex !== null ? navigator.getGamepads()[gamepadIndex] : null;
    const x = !!(gp && gp.buttons[2] && gp.buttons[2].pressed);
    const xWar = ub.xRoh; ub.xRoh = x;
    const th = state.throttle;
    const r = inputOrig.apply(this, arguments);
    if(false && ub.aktiv && (x || xWar)){ state.throttle = th; boosting = false; }   // seit 04.11.2026 aus: X ist die Bremse, kein Boost mehr
    return r;
  };
  // Aussteigen (Y) waehrend Startsequenz/Autostart/danach nicht erlaubt
  const buttonYOrig = buttonY;
  buttonY = function(){
    if(!eva && !state.onGround && !pf.aktiv) return buttonYOrig.apply(this, arguments);   // in der Luft: aussteigen (Engine; geraderichten liegt auf A)
    if(!eva && (pf.aktiv || (story.phase && !(story.phase === 'mars' && GROUNDS[locale])))) return;
    return buttonYOrig.apply(this, arguments);
  };
  // Kameraabstand (V) gesperrt: die Story-Kameras (Intro, Schwimmen, Autostart, Unterwasser) rechnen
  // mit der Standardansicht, und die Anleitung kennt die Taste nicht. viewMode bleibt so immer 0.
  cycleView = function(){};
  // Reset (R / Start) gibt es nicht: man koennte damit einem Absturz (7 Tage) ausweichen. Die Engine
  // ruft resetPlane aber auch selbst auf, wenn nach einem Absturz die Loeschsequenz durch ist – nur
  // das bleibt (bzw. R kuerzt sie ab). In Flugaufgaben wird daraus das Etappen-Ende mit 7 Tagen.
  const resetOrig = resetPlane;
  resetPlane = function(){
    if(!state.crashed) return;
    if(pf.aktiv || auto.aktiv || story.phase === 'platzhalter' || story.phase === 'reise') return;
    if(story.etappe <= 3 && (story.phase === 'mars' || story.phase === 'freiflug' || story.phase === 'flugschule') && state.crashed){
      absturzEnde();
      return;
    }
    return resetOrig.apply(this, arguments);
  };
  // Kamera beim Autostart: bleibt am Boden und schaut dem X-Wing nach
  const camOrig = updateCamera;
  updateCamera = function(){
    if(auto.aktiv){
      camera.up.set(0, 1, 0);
      camera.position.copy(auto.camPos);
      camera.lookAt(state.pos);
      return;
    }
    return camOrig();
  };
}

// ---- Markierung ueber den Fahrzeugen ---------------------------------------------------------
// Leuchtsaeule (wie die Engine sie auf Mond/Mars zeigt) + wippender Pfeil, in der Radarfarbe.
// Nur zu Fuss sichtbar.
const marken = [];
// Schild ueber dem Fahrzeug: was der Weg kostet ("1 Tag" / "4 Tage", wie im Konzept)
function baueSchild(text, col, inSzene){
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160;
  const g = cv.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.beginPath(); g.roundRect ? g.roundRect(8, 8, 496, 144, 36) : g.rect(8, 8, 496, 144); g.fill();
  // Live-Befund 14.10.2026: "Außer Betrieb" passte nicht aufs Schild – die Schrift schrumpft, bis der Text (mit Rand) hineinpasst
  let px = 92; g.font = 'bold ' + px + 'px system-ui,sans-serif';
  while(px > 30 && g.measureText(text).width > 496 - 2 * 34){ px -= 2; g.font = 'bold ' + px + 'px system-ui,sans-serif'; }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = Math.max(6, px * 0.11); g.strokeStyle = '#000'; g.strokeText(text, 256, 84);
  g.fillStyle = col; g.fillText(text, 256, 84);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv),
    depthTest: false, transparent: true }));
  sp.scale.set(12, 3.75, 1);
  sp.renderOrder = 999;
  (inSzene ? scene : welt(story.etappe)).add(sp);   // inSzene: Mond/Mars, dort sind die Erd-Welten ausgeblendet
  return sp;
}
const SAEULE_H = 30;
function baueMarke(col, spitze, inSzene){
  // Schaft des Pfeils: unten so breit wie der Pfeilkopf und dort angesetzt -> Pfeil und Saeule sind eins.
  // Laenge (bis PFEIL_OBEN ueber dem Boden) setzt stelleMarke ueber scale.y.
  const saeule = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, SAEULE_H, 10, 1, true).translate(0, SAEULE_H / 2, 0),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const pfeil = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.2, 12),
    new THREE.MeshBasicMaterial({ color: spitze === undefined ? col : spitze }));
  pfeil.rotation.x = Math.PI;                    // Spitze nach unten
  saeule.renderOrder = 995; (inSzene ? scene : welt(story.etappe)).add(saeule, pfeil);   // global-ok bei inSzene (Mond/Mars)
  const m = { saeule, pfeil, schild: null, x: 0, y: 0, z: 0, hoehe: 10 };
  if(story.etappe === 1 && !inSzene) marken.push(m);   // Etappe-1-Marken steuert updateMarken
  return m;
}
// Fuer spaetere Etappen: eine Marke (Saeule + Pfeil + Schild) bauen und jedes Bild setzen
story.baueMarke = function(farbe, text){
  const m = baueMarke(farbe);
  m.schild = baueSchild(text, '#' + new THREE.Color(farbe).getHexString());
  return m;
};
// Live-Wunsch (harmonisch): jeder Pfeil beginnt mit der Spitze PFEIL_LUFT m ueber dem Fahrzeug und endet oben bei PFEIL_OBEN m
// ueber dem Boden – die Pfeile sind also verschieden lang, hoeren aber alle gleich auf. Alle Schilder sind gleich gross
// (feste Weltgroesse, waechst nicht mehr mit dem Abstand) und sitzen im Schaft, Unterkante SCHILD_UNTEN m ueber dem Boden.
// fzg = Oberkante des Fahrzeugs ueber dem Boden y (gemessen, C:\tmp\sfg\md\chk_pfeile.js), 0 bei einem Einstiegsring.
const PFEIL_LUFT = 3, PFEIL_OBEN = 30, SCHILD_UNTEN = 13, SCHILD_B = 14, SCHILD_H = SCHILD_B * 3.75 / 12;
function stelleMarke(m, x, y, z, fzg){
  const t = performance.now() / 1000;
  m.pfeil.position.set(x, y + fzg + PFEIL_LUFT + 1.6 + Math.sin(t * 2.5) * 0.8, z);   // Kegel 3,2 m: Mitte 1,6 ueber der Spitze
  // Schaft vom Pfeilkopf bis PFEIL_OBEN ueber dem Boden (die Spitze wippt, das obere Ende steht still)
  const kopf = m.pfeil.position.y + 1.6;
  m.saeule.position.set(x, kopf, z); m.saeule.scale.set(1, Math.max(0.01, (y + PFEIL_OBEN - kopf) / SAEULE_H), 1);
  m.pfeil.rotation.y = t * 1.5;
  if(m.schild){
    m.schild.scale.set(SCHILD_B, SCHILD_H, 1);
    m.schild.position.set(x, y + SCHILD_UNTEN + SCHILD_H / 2, z);   // Schild sitzt im Pfeilschaft, Unterkante fest ueber dem Boden
  }
}
// Samu taucht: keine Pfeile/Schilder (sie haben depthTest aus und waeren durchs Wasser zu sehen)
// nur auf der Erde: auf Mond und Mars gibt es kein Meer (dort liegt der Boden oft tiefer als der Meeresspiegel der Erde, und
// die Stein-Markierung war deshalb immer aus – Live-Befund 19.10.2026)
function taucht(){ return !!eva && locale === 'earth' && eva.group.position.y < (typeof seaYAt === 'function' ? seaYAt(eva.group.position.x, eva.group.position.z) : 0) - 0.4; }
story.setzeMarke = function(m, x, y, z, fzg, zeigen){
  if(taucht()) zeigen = false;
  m.saeule.visible = m.pfeil.visible = zeigen;
  if(m.schild) m.schild.visible = zeigen;
  if(zeigen) stelleMarke(m, x, y, z, fzg);
};
function setzeMarken(){
  if(!marken.length){
    baueMarke(0xffffff).schild = baueSchild('1 Tag', '#ffffff');
    baueMarke(0xffd23f).schild = baueSchild('4 Tage', '#ffd23f');
  }
  const xp = story.xwingPlatz;
  const info = islandInfo(0, 0), bl = harborSubLocal(0, 0);
  marken[0].x = xp.x; marken[0].z = xp.z; marken[0].y = ISLAND_Y; marken[0].hoehe = 3.3;   // X-Wing
  const rg = ubootRingPlatz();
  if(rg){ marken[1].x = rg.x; marken[1].z = rg.z; marken[1].y = ISLAND_Y; marken[1].hoehe = 0; }   // Einstiegsring
  else if(info && bl){ marken[1].x = info.wx + bl.x; marken[1].z = info.wz + bl.z; marken[1].y = 0; marken[1].hoehe = 4; }          // U-Boot (Turm)
}
function updateMarken(){
  if(!marken.length) return;
  const zeigen = !!eva && story.etappe === 1 && locale === 'earth' && !story.phase
    && steuerbar() && !taucht();
  updateRing(zeigen);
  const t = performance.now() / 1000;
  for(const m of marken){
    m.saeule.visible = m.pfeil.visible = zeigen;
    if(m.schild) m.schild.visible = zeigen;
    if(zeigen) stelleMarke(m, m.x, m.y, m.z, m.hoehe);
  }
}

// ---- HUD: zu Fuss "Samu" statt Fahrzeugname, kein Astronauten-Symbol ------------------------
// ---- Schubbalken und Y im Flug: kommen aus der Engine (Flugspiel) ----------------------------------------
// Beides wurde hier gebaut und dann ins Flugspiel uebernommen (07.10.2026). Hier nur noch die Story-Sperren:
// kein Balken im Kran, im Platzhalter und auf der Globusreise; kein Geraderichten waehrend Startsequenz/Autostart.
// ---- Jet-Landung auf der Bahn mit 20-30 % (Live-Wunsch 09.10.2026, fuers Flugspiel vorgemerkt: FLUGSPIEL_UEBERNAHME #17) ---
// Die Engine wertet jedes Aufsetzen ueber 55 m/s als Crash. Beim Alpha Jet (vMax 361) sind 20 % = 72 m/s, 30 % = 108 m/s –
// die Anleitung ("30 % Schub, langsam runter") liess sich mit ihm also nie befolgen, nur mit ~10 %. Neu, nur fuer Jets
// (aero, Flugzeug mit Rad, kein VTOL) auf einer Landebahn/einem Traegerdeck: Aufsetzen bis ~30 % Schub-Tempo ist ok, solange Sinkrate
// und Lage stimmen (die Engine-Pruefung dafuer bleibt). Bremsen macht der Spieler selbst (Umkehrschub, Live-Wunsch).
// Live-Wunsch: 'es reicht, wenn man auch mit maximal 30 % Schub noch landen kann' -> Grenze = 30 % vMax + 10 %
const JET_LANDE_ANTEIL = 0.33;
function jetLandung(){ const m = MODEL_NAMES[currentModel]; return m === 'AlphaJet' || m === 'Airbus'; }
// ---- Flugzeuge: rollen um die Rumpfachse, beim Lenken leicht neigen (Live-Wunsch 18.10.2026) ---------------------------
// Seit 23.10.2026 in der Engine (stepPhysicsNeigung, rumpfHoehe) – fuer beide Spiele gleich.
story.rumpfHoehe = () => rumpfHoehe();        // fuer Tests (Engine)
function hookJetLandung(){
  const physOrig = stepPhysics;
  stepPhysics = function(dt, inp){
    const jet = locale === 'earth' && jetLandung() && !eva && !state.crashed;
    let echt = 0;
    if(jet && !state.onGround){
      // kurz vor dem Aufsetzen auf der Bahn: die Fahrt fuer die Engine-Pruefung auf 54 m/s "maskieren" und danach zurueck
      const gy = surfaceY(state.pos.x, state.pos.z), v = state.vel.length();
      const bahn = isOnRunway(state.pos.x, state.pos.z) || isOnCarrier(state.pos.x, state.pos.z);
      if(bahn && v > 54 && v <= spec.vMax * JET_LANDE_ANTEIL && state.pos.y + state.vel.y * dt <= gy + 0.05){ echt = v; state.vel.multiplyScalar(54 / v); }
    }
    const r = physOrig.apply(this, arguments);
    if(echt && state.onGround && !state.crashed){ state.vel.multiplyScalar(echt / 54); state.vel.y = Math.max(0, state.vel.y); }
    else if(echt && !state.onGround) state.vel.multiplyScalar(echt / 54);
    return r;
  };
}
// Schubbalken in der Groesse von "Das Geheimland" (JFG segeln.js, Live-Wunsch 16.10.): so breit wie das Radar, 293 px hoch,
// SCHUB_ABST px unter Gyroskop bzw. Radar – bleibt aber rechts (die Engine baut ihn 24 x 240 px).
const SCHUB_H = 293, SCHUB_ABST = 20;
function schubWieJFG(){
  if(!schubEl || schubEl.style.display === 'none') return;
  const gy = document.getElementById('gyro'), ra = document.getElementById('radar');
  const ueber = gy && gy.style.display !== 'none' && getComputedStyle(gy).visibility !== 'hidden' ? gy : ra;
  if(!ueber) return;
  // immer unter dem Radar-Platz (Live-Wunsch 02.11.2026): auch wenn das Fahrzeug kein Radar hat (Feuerwehrboot, Rennboot), sitzt er dort
  const r = (ra || ueber).getBoundingClientRect(), top = (12 + 130 + SCHUB_ABST) + 'px', w = Math.round(r.width - 6) + 'px';
  if(schubEl.style.top !== top) schubEl.style.top = top;
  if(schubEl.style.width !== w){ schubEl.style.width = w; schubEl.style.height = SCHUB_H + 'px'; schubEl.style.right = '12px';
    schubEl.style.borderRadius = '9px'; schubEl.style.gap = '3px'; }
}
// Wie im Geheimland (JFG segeln.js, Live-Wunsch 18.10.2026): SCHUB_SICHT s nach der letzten Schub-EINGABE blendet der
// Balken ueber SCHUB_AUS s aus. Jede Betaetigung der Schubtasten holt ihn sofort zurueck – auch wenn sich nichts mehr
// aendert (Vollschub und weiter hoch gedrueckt). Schubtasten: W/S, rechter Stick hoch/runter (thrHold), Leertaste
// (voll), C/A (Umkehrschub), X/Shift (Boost). Wird er eingeblendet (vorher aus), ist er ebenfalls ganz da.
const SCHUB_SICHT = 5, SCHUB_AUS = 1.5;
let schubZeit = 0, schubOp = '', schubUhr = 0, schubWarAus = true;
function schubBetaetigt(){ schubZeit = 0; }
story.schubBetaetigt = schubBetaetigt;
function schubAusblenden(){
  if(!schubEl) return;
  const jetzt = performance.now() / 1000, dt = schubUhr ? Math.min(0.1, jetzt - schubUhr) : 0; schubUhr = jetzt;
  if(schubEl.style.display === 'none'){ schubWarAus = true; return; }
  if(schubWarAus){ schubWarAus = false; schubZeit = 0; } else schubZeit += dt;
  const op = Math.max(0, Math.min(1, 1 - (schubZeit - SCHUB_SICHT) / SCHUB_AUS)).toFixed(2);
  if(op !== schubOp){ schubOp = op; schubEl.style.opacity = op; }
}
// ---- Geschwindigkeit im Schubbalken, Hoehenbalken gegenueber (Live-Wunsch 02.11.2026) -------------------------------------
// Oben links steht in Fahrzeugen nichts mehr (Hoehe, Speed, Schub in %): die Fahrt steht im Schubbalken, und zwar im obersten
// leuchtenden Segment (bei 0 km/h gar nicht); beim Bremsen mit A im untersten – auch 0 km/h und rueckwaerts (negativ). Im Weltall
// Warp. Die Hoehe zeigt ein zweiter Balken auf der anderen Bildschirmseite, gespiegelt (gleiche Hoehe, Groesse, Einteilung,
// Farben, Luecken): 100 % = die hoechste Hoehe des Fahrzeugs bzw. Orts (maxAlt, sonst bis zum Weltall; Mond/Mars: wo man ihn
// verlaesst), in 10-%-Segmenten, auf 5 % gerundet (ab 95 % leuchtet der volle Balken); die Hoehe in Metern im obersten
// leuchtenden Segment. Nicht in Booten, im U-Boot und im Weltall.
const BALKEN_SCHRIFT = 'font:800 14px system-ui,sans-serif;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 4px rgba(0,0,0,.8);'
  + 'display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:visible;';
function segText(seg, i, txt){
  seg.forEach((s, j) => { if(!s.dataset.schrift){ s.dataset.schrift = '1'; s.style.cssText += BALKEN_SCHRIFT; } const w = j === i ? txt : ''; if(s.textContent !== w) s.textContent = w; });
}
story.segText = segText;                                  // etappe6c.js: Fahrt des Shinkansen im Schubbalken
function fahrtText(){
  if(locale === 'space') return 'Warp ' + warpAnzeige(state.vel.length());                              // global-ok: Engine
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(state.quat);                                     // global-ok: Engine
  return Math.round(state.vel.dot(f) * 3.6);                                                             // vorwaerts +, rueckwaerts -
}
function schubTexte(){
  if(!schubEl || schubEl.style.display === 'none') return;                                               // global-ok: Engine
  const g = state.throttle, bremse = g < -0.01, an = Math.round(Math.max(0, Math.min(1, g)) * 10), v = fahrtText();   // global-ok: Engine
  let i = -1, txt = '';
  if(bremse){ i = 0; txt = typeof v === 'number' ? v + ' km/h' : v; }
  else if(an >= 1 && v !== 0){ i = an - 1; txt = typeof v === 'number' ? v + ' km/h' : v; }
  segText(schubSeg, i, txt);                                                                             // global-ok: Engine
}
let hoeheEl = null, hoeheSeg = [], hoeheAlt = '', hoeheStufe = null;
function hoeheMax(){
  // X-Wing (Live-Wunsch 02.11.2026): bis zur Grenze zum Weltall – auf der Erde SPACE_Y, auf Mond und Mars wo man sie verlaesst (unten)
  if(locale === 'earth') return isXWing() ? SPACE_Y : ((spec && spec.maxAlt) || SPACE_Y);                                        // global-ok: Engine
  return (GROUNDS[locale] && GROUNDS[locale].leave) || 1000;                                             // global-ok: Engine
}
function hoeheJetzt(){
  const x = state.pos.x, z = state.pos.z, eb = typeof schattenBoden === 'function' ? schattenBoden(x, z) : null;   // global-ok: Engine
  const ref = eb !== null ? eb : (GROUNDS[locale] || locale === 'death') ? surfaceY(x, z) : 0.3;          // global-ok: Engine (wie der Hoehenmesser)
  return Math.max(0, Math.round(state.pos.y - ref));
}
// Im U-Boot (Live-Wunsch 02.11.2026) statt der Hoehe die Tiefe: 0 m an der Oberflaeche = 0 %, TIEFE_MAX m = 100 % (tiefer bleibt er voll;
// das U-Boot taucht bis 22 m ueber den Grund, wie tief das ist, haengt vom Ort ab), auf 5 % gerundet, beschriftet negativ (-35 m)
const TIEFE_MAX = 100;
// Fallschirmsprung im Finale (Live-Wunsch 03.11.2026, wie im Flugspiel): der Hoehenbalken zeigt die Hoehe, 100 % = die Absprunghoehe.
// Der Schubbalken ist dann aus (kein Fahrzeug) – der Hoehenbalken steht trotzdem an seinem Platz, so als waere er da.
let sprungH0 = null;
const finaleSprung = () => !!(story.finale && (story.finale.schritt === 'fall' || story.finale.schritt === 'schirm'));
function sprungHoehe(){
  if(sprungH0 === null) sprungH0 = Math.max(1, hoeheJetzt());
  const h = hoeheEl.style, lage = 'sprung';
  if(hoeheEl.dataset.lage !== lage){ hoeheEl.dataset.lage = lage;
    h.left = '12px'; h.top = (12 + 130 + SCHUB_ABST) + 'px'; h.width = (130 - 6) + 'px'; h.height = SCHUB_H + 'px'; h.gap = '3px'; h.borderRadius = '9px'; }
  if(h.opacity !== '1') h.opacity = '1';
  const m = hoeheJetzt(), an = Math.max(1, Math.min(SCHUB_N, Math.round(m / sprungH0 * SCHUB_N))), k = 'sprung|' + an + '|' + m;   // global-ok: Engine
  h.display = 'flex';
  if(k === hoeheAlt) return; hoeheAlt = k;
  schubSegmente(hoeheSeg, an / SCHUB_N, 3);                                                               // global-ok: Engine
  segText(hoeheSeg, an - 1, m + ' m');
}
function hoehenBalken(){
  const uboot = !eva && isSub();                                                                          // global-ok: Engine
  const zeigen = schubEl && schubEl.style.display !== 'none' && locale !== 'space' && (!isWaterCraft() || uboot);   // global-ok: Engine
  if(!hoeheEl){
    hoeheEl = document.createElement('div');
    hoeheEl.style.cssText = 'position:absolute;left:12px;top:292px;width:24px;height:240px;padding:3px;border-radius:7px;'
      + 'background:rgba(0,0,0,.45);display:none;flex-direction:column-reverse;gap:2px;pointer-events:none;z-index:15;';
    for(let i = 0; i < SCHUB_N; i++){ const s = document.createElement('div'); s.style.cssText = 'flex:1;border-radius:3px;opacity:.15;'; hoeheEl.appendChild(s); hoeheSeg.push(s); }   // global-ok: Engine
    document.body.appendChild(hoeheEl);
  }
  if(finaleSprung()){ sprungHoehe(); return; }
  sprungH0 = null;
  if(!zeigen){ hoeheStufe = null; if(hoeheAlt !== 'aus'){ hoeheEl.style.display = 'none'; hoeheAlt = 'aus'; } return; }
  // gespiegelt zum Schubbalken: gleiche Hoehe, Breite, Rundung, Abstaende und Deckkraft (blendet mit ihm aus)
  const r = schubEl.getBoundingClientRect(), cs = schubEl.style;                                          // global-ok: Engine
  const lage = Math.round(innerWidth - r.right) + '|' + Math.round(r.top) + '|' + cs.width + '|' + cs.height + '|' + cs.gap + '|' + cs.borderRadius;
  if(hoeheEl.dataset.lage !== lage){ hoeheEl.dataset.lage = lage; const h = hoeheEl.style;
    h.left = Math.round(innerWidth - r.right) + 'px'; h.top = Math.round(r.top) + 'px'; h.width = cs.width; h.height = cs.height; h.gap = cs.gap; h.borderRadius = cs.borderRadius; }
  if(hoeheEl.style.opacity !== cs.opacity) hoeheEl.style.opacity = cs.opacity;
  // Live-Befund 05.11.2026 (Anzeigen blendeten nicht aus): am Boden 0 m und nicht "in der Luft" - gemessen wird gegen die Inselhoehe
  // 0,3 m, das Festland, die Wueste und der Fuji liegen hoeher; dort stand man mit "1 m" im untersten Segment, und das haelt sie an
  const m = uboot ? Math.max(0, Math.round(seaSurfaceY(0, 0, 0) - state.pos.y)) : state.onGround ? 0 : hoeheJetzt();   // global-ok: Engine
  // in der Luft (bzw. getaucht) leuchtet immer mindestens das unterste Segment – bis man gelandet ist (Live-Wunsch 03.11.2026, wie im Flugspiel)
  const luft = uboot ? m > 0 : !state.onGround;                                                           // global-ok: Engine
  const an = Math.max(luft ? 1 : 0, Math.min(SCHUB_N, Math.round(m / (uboot ? TIEFE_MAX : hoeheMax()) * SCHUB_N)));   // global-ok: Engine (5-%-Schritte)
  // Neue Stufe des Hoehenbalkens = wie eine Schubeingabe (Live-Wunsch 03.11.2026): wer gleitet, dem blenden die Anzeigen aus; wer steigt
  // oder sinkt, sieht sie bei jeder neuen Stufe wieder (schnell steigen/sinken: dauernd). Im untersten Segment in der Luft bleiben
  // sie immer an (dort misst man vor der Landung genau). Schub und Hoehe blenden weiter gemeinsam.
  if((hoeheStufe !== null && an !== hoeheStufe) || (an === 1 && luft)) schubBetaetigt();
  hoeheStufe = an;
  const gap = parseFloat(cs.gap) || 2, k = an + '|' + m + '|' + gap;
  hoeheEl.style.display = 'flex';
  if(k === hoeheAlt) return; hoeheAlt = k;
  schubSegmente(hoeheSeg, an / SCHUB_N, gap);                                                             // global-ok: Engine (Farben, Luecken wie der Schub)
  segText(hoeheSeg, an >= 1 ? an - 1 : -1, an >= 1 ? (uboot ? '-' : '') + m + ' m' : '');
}
// ist der Schubbalken aus (auch ueber andere Huellen, z. B. finale.js), ist es der Hoehenbalken auch
(function hoeheWache(){ try { if(hoeheEl && hoeheEl.style.display !== 'none' && !finaleSprung() && (!schubEl || schubEl.style.display === 'none')){ hoeheEl.style.display = 'none'; hoeheAlt = 'aus'; } } catch(e){} requestAnimationFrame(hoeheWache); })();   // global-ok: Engine
// oben links: in Fahrzeugen nichts mehr (zu Fuss war es schon aus); das Gyroskop links oben, ueber dem Hoehenbalken (spiegelbildlich zu Radar\n// und Schub, Live-Wunsch 02.11.2026) – im Weltall ist es aus (body.imall), der Hoehenbalken auch: dort ist links alles frei
(function(){ const st = document.createElement('style'); st.textContent = '#hud { display: none !important; } #gyro { left: 12px !important; right: auto !important; top: 12px !important; } body.ohneRadar #radar { visibility: hidden !important; }'; document.head.appendChild(st); })();
// Gyroskop auch im U-Boot (Live-Wunsch 02.11.2026: es neigt sich in der Kurve, steigt und sinkt) – die Engine zeichnet es fuer Boote und U-Boot
// gar nicht (isWaterCraft); im U-Boot darum mit 'kein Wasserfahrzeug' zeichnen lassen. Boote bleiben ohne.
function hookGyroUboot(){
  const gyroOrig = updateGyro;                                                                          // global-ok: Engine
  updateGyro = function(){ if(!(!eva && isSub())) return gyroOrig.apply(this, arguments);                // global-ok: Engine
    const iw = isWaterCraft; isWaterCraft = () => false; try { return gyroOrig.apply(this, arguments); } finally { isWaterCraft = iw; } };   // global-ok: Engine
}
function hookSchubGerade(){
  const holdOrig = thrHold;
  thrHold = function(dir){ if(dir) schubBetaetigt(); return holdOrig.apply(this, arguments); };
  const leseOrig = readInput;
  readInput = function(){
    const r = leseOrig.apply(this, arguments);
    if(keys['Space'] || keys['KeyC'] || keys['KeyX'] || keys['ShiftLeft'] || keys['ShiftRight'] || aPrev || boosting) schubBetaetigt();
    return r;
  };
  const schubOrig = schubBalken;
  // Aendert sich der Schub ohne Schubtaste (z. B. Bremse los -> Schub auf die jetzige Fahrt), ist der ausgeblendete Balken
  // sofort wieder da (wie im Flugspiel, Live-Wunsch 04.11.2026)
  let schubWert = null;
  schubBalken = function(){
    const w = state.throttle; if(schubWert !== null && Math.abs(w - schubWert) > 0.001) schubBetaetigt(); schubWert = w;   // global-ok: Engine
    if((story.kran4 && story.kran4.aktiv) || story.phase === 'platzhalter' || story.phase === 'reise'){
      if(schubEl && schubAlt !== 'aus'){ schubEl.style.display = 'none'; schubAlt = 'aus'; }
      hoehenBalken();
      return;
    }
    const r = schubOrig.apply(this, arguments);
    schubWieJFG();
    schubAusblenden();
    schubTexte(); hoehenBalken();                       // Fahrt im Schubbalken, Hoehe gegenueber
    document.body.classList.toggle('ohneRadar', !eva && isBoat());   // Feuerwehrboot und Rennboot: kein Radar (nur der Schub)  // global-ok: Engine
    return r;
  };
  const geradeOrig = geradeMoeglich;
  geradeMoeglich = function(){
    return geradeOrig.apply(this, arguments) && !spec.sub && !(story.kran4 && story.kran4.aktiv)
      && !pf.aktiv && !auto.aktiv && story.phase !== 'platzhalter' && story.phase !== 'reise';
  };
}
// ---- Y-Zeichen (wie "Das Geheimland"): gelber Controller-Knopf mit weissem Rand, schwebt ueber Samu und wippt -----
// Live-Wunsch 16.10.2026: statt "Y: einsteigen" im HUD. Ohne Tiefentest, damit es nie im Fahrzeug verschwindet.
let yTex = null, ySprite = null, yT = 0;
function yZeichenZeigen(an){
  if(!an && !ySprite) return;
  if(!ySprite){
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(64, 68, 56, 0, 7); g.fill();
    g.fillStyle = '#f5c518'; g.beginPath(); g.arc(64, 62, 54, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffffff'; g.stroke();
    g.fillStyle = '#1a1a1a'; g.font = 'bold 76px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Y', 64, 66);
    yTex = new THREE.CanvasTexture(c);
    ySprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: yTex, depthTest: false, transparent: true }));
    ySprite.scale.setScalar(0.6); ySprite.renderOrder = 999; scene.add(ySprite);   // global-ok: folgt Samu in jede Welt
  }
  ySprite.visible = !!(an && eva && locale !== 'space');            // auch auf Mond und Mars (Stein, Flieger)
  if(!ySprite.visible) return;
  yT += 1 / 60;
  // Einstieg ueber einen Kreis am Boden (Live-Wunsch 16.10.): dann ueber der Kreismitte, sonst ueber Samu
  // am Stein auf Mond/Mars: ueber dem Stein (wie ueber der Ringmitte)
  const st = marsSteinNah() && mars.steinObj ? mars.steinObj.position : null;
  const r = st ? null : ringUnterSamu(), p = st || r || eva.group.position, hoch = st ? 2.2 : r ? 2.2 : SAMU_H + 0.35;   // Stein: wie ueber einem Ring
  ySprite.position.set(p.x, p.y + hoch + Math.sin(yT * 3) * 0.07, p.z);
}
story.yZeichenZeigen = yZeichenZeigen;
story.trickStart = (n) => trickStart(n);          // aliens.js: Samu tanzt in der Gruppe mit
story.marsSteinPlatz = () => (mars.stein && mars.stein !== 'geholt' && locale === (mars.ort || 'mars')) ? mars.stein : null;   // aliens.js
function hookHud(){
  // Das grosse Bestaetigungssymbol in der Bildmitte zeigt beim Aussteigen einen Astronauten –
  // Samu ist keiner. Andere Symbole (z. B. U-Boot beim Einsteigen) bleiben.
  const showBigOrig = showBig;
  // Live-Wunsch 18.10.2026: die grossen Symbole in der Bildmitte entfallen ganz – beim Ein-/Aussteigen (showBig) und beim
  // Anflug auf einen Planeten / Warp-Stopp (showSpaceHint). Texte und Zahlen (z. B. Asteroidenzaehler) bleiben: unterdrueckt
  // wird nur, was keinen Buchstaben und keine Ziffer enthaelt (reine Emoji).
  const nurSymbol = (t) => !!t && !/[\p{L}\p{N}]/u.test(t);
  const spaceOrig = showSpaceHint;
  showSpaceHint = function(t){ if(nurSymbol(t)) return; return spaceOrig.apply(this, arguments); };
  // Leuchtsaeule der Engine ueber Mondbasis/Rover: entfaellt (Live-Wunsch 18.10.2026)
  const beaconOrig = showBeacon;
  showBeacon = function(){ const r = beaconOrig.apply(this, arguments); if(beaconObj) beaconObj.visible = false; return r; };
  // 22.10.2026: das grosse Mittelsymbol (#big) ganz heraus – auch mit Text (die Engine zeigt dort nur Symbole)
  showBig = function(){ return showBigOrig.call(this, ''); };
  { const big = document.getElementById('big'); if(big) big.style.display = 'none'; }
  const mdlEl = document.getElementById('mdl');
  const statEl = document.getElementById('status');
  const hudOrig = updateHUD;
  updateHUD = function(){
    const r = hudOrig.apply(this, arguments);
    if(eva){
      if(mdlEl && mdlEl.textContent !== 'Samu') mdlEl.textContent = 'Samu';
      if(sw.aktiv){
        const gp = eva.group.position;
        const t = Math.max(0, Math.round(seaYAt(gp.x, gp.z) - gp.y - SCHWIMM_TIEF));
        const lbl = document.getElementById('altlbl'), alt = document.getElementById('alt');
        if(lbl && lbl.textContent !== 'Tiefe') lbl.textContent = 'Tiefe';
        if(alt && alt.textContent !== String(t)) alt.textContent = String(t);
      }
      if(statEl){
        const ein = evaCanBoard() || harborSubNear() || (story.transallNah && story.transallNah()) || (story.bootNah && story.bootNah()) || (story.kranNah && story.kranNah()) || (story.bootNah4 && story.bootNah4())
          || (story.ringNah6 && story.ringNah6()) || (story.c400Nah && story.c400Nah());
        // Einsteigen: kein Text im HUD mehr, sondern das gelbe Y ueber Samu (wie im Geheimland, yZeichenZeigen)
        const s = marsSteinNah() ? 'Y: ' + TRIP[mars.ort || 'mars'].stein + ' aufheben' : '';
        if(statEl.textContent !== s) statEl.textContent = s;
        // Am Fukuoka-Beach (Phase 'ankunft', Live-Befund 18.10.2026): auch am Surfbrett und an der C-400 – die Phase war
        // dort nie leer, das Y blieb also aus
        const amStrand = story.phase === 'ankunft' && ((story.surfNah6 && story.surfNah6()) || (story.c400Nah && story.c400Nah()));
        // Mond und Mars (Phase 'mars'): am Stein (Y hebt ihn auf, die Statuszeile ist seit 18.10. ausgeblendet) und am Flieger
        const imAll = story.phase === 'mars' && locale !== 'earth' && (marsSteinNah() || evaCanBoard());
        yZeichenZeigen((!!ein && !story.phase || amStrand || imAll) && steuerbar());
      }
    } else {
      yZeichenZeigen(false);                                       // im Fahrzeug kein Y
      if(mdlEl && mdlEl.textContent !== MODEL_NAMES[currentModel]) mdlEl.textContent = MODEL_NAMES[currentModel];
    }
    return r;
  };
}

// ---- Samu-Absicherung + Diagnose (?debug) ---------------------------------------------------
// Gemeldet: Samu kurz sichtbar, dann unsichtbar (Schatten bleibt). Lokal nicht nachstellbar.
// Deshalb: jedes Bild pruefen, dass Samu in eva.group haengt und sichtbar ist; mit ?debug in der
// URL steht unten links eine Zeile mit dem Zustand.
const DEBUG = /[?&]debug\b/.test(location.search);
let dbgEl = null, dbgT = 0;
function samuWache(dt){
  if(!samu.obj || !eva || !eva.group || eva.rover || eva.boat) return;
  // Bewusst versteckt (Etappe 4: Samu sitzt im Kran) – nicht wieder einblenden
  if(story.samuVersteckt || intro.versteckt){ eva.group.visible = false; if(typeof ovalShadow !== 'undefined' && ovalShadow) ovalShadow.visible = false; return; }
  if(samu.obj.parent !== eva.group){
    eva.group.clear(); eva.group.add(samu.obj); samu.last = null;
    story.samuRepariert = (story.samuRepariert || 0) + 1;
  }
  eva.group.visible = true;
  samu.obj.traverse(o => { o.visible = true; if(o.isMesh) o.frustumCulled = false; });
  if(!DEBUG) return;
  dbgT -= dt; if(dbgT > 0) return; dbgT = 0.5;
  if(!dbgEl){
    dbgEl = document.createElement('div');
    dbgEl.style.cssText = 'position:absolute;left:8px;bottom:28px;color:#ff0;font:12px monospace;'
      + 'background:rgba(0,0,0,.5);padding:4px 6px;z-index:40;pointer-events:none;white-space:pre;';
    document.body.appendChild(dbgEl);
  }
  const p = eva.group.position, w = new THREE.Vector3(), s = new THREE.Vector3();
  let mesh = null; samu.obj.traverse(o => { if(o.isMesh) mesh = o; });
  if(mesh){ mesh.getWorldPosition(w); mesh.getWorldScale(s); }
  const gl = renderer.getContext(), di = gl.getExtension('WEBGL_debug_renderer_info');
  dbgEl.textContent = 'Samu ' + samu.cur + ' eva=' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ',' + p.z.toFixed(1)
    + ' mesh=' + w.x.toFixed(1) + ',' + w.y.toFixed(1) + ',' + w.z.toFixed(1) + ' skal=' + s.x.toFixed(2)
    + ' repariert=' + (story.samuRepariert || 0) + '\n'
    + (di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : '') + ' | ' + navigator.userAgent.slice(0, 90);
}

// ---- Anleitung (D-Pad hoch / H) und Aufgabe (D-Pad rechts / T) --------------------------------
// Die Anleitung nutzt das #hint-Overlay der Engine: solange es offen ist, steht das Spiel still.
// Die Aufgabe ist ein eigenes Fenster im selben Stil und laeuft NICHT als Pause – sonst gewaenne
// man damit Bedenkzeit (z. B. waehrend der 10 s Startsequenz).
const ANLEITUNG = [
  ['🎮 Controller', [
    ['L-Stick', 'laufen · bis zur Hälfte gehen, weiter rennen'],
    ['R-Stick', 'umsehen'],
    ['A', 'springen'],
    ['B', 'knien – der Hund kommt (noch mal B: aufstehen)'],
    ['L3 (halten) + L-Stick', 'Moonwalk'],
    ['X', 'Hip Hop Dance (Stick bricht ab)'],
    ['Y', 'Butterfly Twirl · am Fahrzeug: einsteigen'],
    ['im Wasser', 'L-Stick schwimmen · R-Stick vor tauchen · zurück auftauchen'],
    ['D-Pad ↑', 'diese Anleitung (Pause)'],
    ['D-Pad ←', 'Skateboard holen / absteigen'],
    ['D-Pad →', 'aktuelle Aufgabe (Pause)'],
    ['D-Pad ↓', 'Ton an (Stimme) / aus (Untertitel)'],
  ]],
  ['⌨️ Tastatur', [
    ['↑ ↓ ← →', 'laufen und drehen'],
    ['J L I K', 'umsehen'],
    ['Leertaste', 'springen'],
    ['B', 'knien – der Hund kommt (noch mal B: aufstehen)'],
    ['M (halten) + Pfeile', 'Moonwalk'],
    ['X / Y', 'Hip Hop Dance / Butterfly Twirl'],
    ['Y am Fahrzeug', 'einsteigen (U-Boot: im gelben Ring am Strand)'],
    ['im Wasser', 'Pfeile schwimmen · E tauchen · Q auftauchen'],
    ['G', 'Skateboard holen / absteigen'],
    ['H / T', 'Anleitung / Aufgabe (Pause)'],
    ['N', 'Ton an (Stimme) / aus (Untertitel)'],
  ]],
  ['🛹 Skateboard', [
    ['RT · W', 'Gas'],
    ['LT · S', 'bremsen, im Stand rückwärts'],
    ['L-Stick / Pfeile', 'lenken'],
    ['A · Leertaste', 'Sprung (Ollie)'],
    ['R-Stick · Q E I K', 'in der Luft: drehen und Flips'],
    ['Y · D-Pad ←', 'absteigen (im Wasser ist das Brett weg)'],
  ]],
  ['✈️ Im X-Wing', [
    ['L-Stick / Pfeile', 'lenken, Nase hoch/runter'],
    ['LT / RT · Q / E', 'rollen'],
    ['R-Stick ↕ · W / S', 'Schub'],
    ['X · Shift', 'Boost / Senkrechtstart'],
    ['A · C', 'Bremse'],
  ]],
];
function aufgabeText(){
  if(pf.aktiv) return ['Startsequenz', [
    ['Zeit', pf.ohneZeit ? 'ohne Zeit' : (pf.zeit || PF_ZEIT) + ' Sekunden'],
  ]];
  if(story.phase === 'mars') return [TRIP[mars.ort || 'mars'].ziel + '-Trip', [
    ['Ziel', mars.phase === 'zurueck' ? 'zurück zur Erde (blauer Punkt im Radar)' : TRIP[mars.ort || 'mars'].ziel + ' im Radar, ' + TRIP[mars.ort || 'mars'].stein + ' holen'],
    ['Warp', '100 % Schub halten'],
    ['Landen', '10 % Schub, senkrecht aufsetzen'],
    ['Stein', 'aussteigen (Y), hinlaufen, Y'],
    ['Starten', '20 % Schub: senkrecht hoch'],
  ]];
  if(ub.aktiv) return ['U-Boot', [
    ['Ziel', 'zwei unterschiedliche Wracks fotografieren'],
    ['Foto', fotoTaste() + ' (getaucht, Wrack vor dir)'],
    ['Sonar', 'B'],
  ]];
  const a3 = (story.aufgabeE3 && story.aufgabeE3()) || (story.aufgabeE4 && story.aufgabeE4()) || (story.aufgabeE5 && story.aufgabeE5()) || (story.aufgabeE6 && story.aufgabeE6());
  if(a3) return a3;
  if(story.phase === 'freiflug') return ['Ziel', [
    ['Radar', 'fliege zum roten Punkt'],
    ['Zeit', 'Fliegen kostet keine Zeit – erst über dem Ziel geht es weiter'],
  ]];
  if(story.etappe === 4) return ['Etappe 4: Der Hafen', [
    ['Schnellboot (weiß)', '1 Tag'],
    ['Container-Kran (gelb)', '4 Tage, Geduld im Wind'],
    ['Einsteigen', 'in den gelben Ring, Y'],
    ['Zeit', (42 - story.tage) + ' von 42 Tagen übrig'],
  ]];
  if(story.etappe === 3) return ['Etappe 3: Der Fluss', [
    ['X-Wing (weiß)', '1 Tag'],
    ['Feuerwehrboot (gelb)', '4 Tage, Boots-Wissen für später'],
    ['Einsteigen', 'in den gelben Ring am Ufer bzw. zum X-Wing, Y'],
    ['Zeit', (42 - story.tage) + ' von 42 Tagen übrig'],
  ]];
  return ['Etappe 1: Der Aufbruch am Strand', [
    ['X-Wing (weiß)', '1 Tag'],
    ['U-Boot (gelb)', '4 Tage Reisedauer'],
    ['Einsteigen', 'hinlaufen und Y drücken'],
    ['Zeit', (42 - story.tage) + ' von 42 Tagen übrig'],
  ]];
}
function hilfeHtml(spalten){
  return spalten.map(([titel, zeilen]) => '<div class="hcol"><div class="htitle">' + titel + '</div>'
    + zeilen.map(([k, v]) => '<div class="hrow"><span>' + k + '</span><b>' + v + '</b></div>').join('')
    + '</div>').join('');
}
function hilfeEl(){ return document.getElementById('hint'); }
function hilfeOffen(){ const h = hilfeEl(); return !!(h && h.classList.contains('show')); }
let aufgabeEl = null, aufgabeAuf = false;
function zeigeHilfe(art){
  if(art === 'aufgabe'){
    if(!aufgabeEl){
      aufgabeEl = document.createElement('div');
      aufgabeEl.id = 'aufgabe';
      // gleicher Stil wie #hint (siehe index.html), aber eigenes Element -> keine Pause
      aufgabeEl.style.cssText = 'position:absolute;bottom:12px;left:12px;color:#fff;display:none;gap:26px;'
        + 'background:rgba(10,25,40,0.72);border-radius:10px;padding:12px 16px;font-size:13px;'
        + 'line-height:1.55;pointer-events:none;user-select:none;z-index:15;';
      document.body.appendChild(aufgabeEl);
    }
    aufgabeAuf = !aufgabeAuf;
    if(aufgabeAuf){ const h = hilfeEl(); if(h) h.classList.remove('show'); }
    aufgabeEl.style.display = aufgabeAuf ? 'flex' : 'none';
    return;
  }
  const h = hilfeEl(); if(!h) return;
  if(hilfeOffen()){ h.classList.remove('show'); return; }
  h.innerHTML = hilfeHtml(ANLEITUNG);
  h.classList.add('show');
  if(aufgabeAuf) zeigeHilfe('aufgabe');      // Aufgabe schliessen, damit sich nichts ueberlappt
}
// Inhalt der Aufgabe folgt dem Spielstand (Phase, Tage), solange sie offen ist
function updateAufgabe(){
  if(!aufgabeAuf || !aufgabeEl) return;
  const html = hilfeHtml([aufgabeText()]).replace(/class="hcol"/, 'class="hcol" style="min-width:210px"');
  if(aufgabeEl._html !== html){ aufgabeEl.innerHTML = html; aufgabeEl._html = html; }
}
function hookHilfe(){
  { const h = hilfeEl(); if(h) h.innerHTML = hilfeHtml(ANLEITUNG); }   // Flugspiel-Text sofort weg
  const st = document.createElement('style');
  st.textContent = '#aufgabe .htitle{font-weight:bold;font-size:14px;margin-bottom:5px;color:#cfe}'
    + '#aufgabe .hrow{display:flex;justify-content:space-between;gap:10px}'
    + '#aufgabe .hrow span{color:#9cf;white-space:nowrap}';
  document.head.appendChild(st);
  toggleHelp = function(){ zeigeHilfe('anleitung'); };
  addEventListener('keydown', e => { if(e.code === 'KeyT' && !e.repeat) zeigeHilfe('aufgabe'); });
  // D-Pad rechts (15; Live-Wunsch 02.01.2027, links ruft jetzt das Skateboard) – die Engine ruft dort cycleModel, das im Spiel nichts tut
  let prev = false;
  (function pad(){
    const gp = gamepadIndex !== null ? navigator.getGamepads()[gamepadIndex] : null;
    const d = !!(gp && gp.buttons[15] && gp.buttons[15].pressed);
    if(d && !prev) zeigeHilfe('aufgabe');
    prev = d;
    requestAnimationFrame(pad);
  })();
}

// ---- Startszene ------------------------------------------------------------------------------
function startStrand(){
  placeAtStart('XWing');           // -> findStart-Wrapper: am Strand
  fadeHold = 0; flashFade(1.0);    // den Hangar-Vorhang der Engine nicht abwarten
  evaExit();                       // Samu steht neben dem X-Wing ...
  introVorbereiten();              // ... und wird vor die Schultuer gestellt
  setzeMarken();
}

// ---- U-Boot legt sich in die Kurve (Live-Wunsch 19.10.2026) ---------------------------------------------------
// Die Engine neigt es schon (SUB_ROLL 0,18: hoechstens 10 Grad, und nur nach dem Ruderausschlag) – beim 95-m-Rumpf von hinten
// sah man das kaum. Hier wird die Schraeglage aus der ECHTEN Drehrate gesetzt: im Stand (das Ruder dreht kaum) bleibt es
// gerade, in voller Fahrt durch die Kurve liegt es bis U_ROLL_MAX schraeg, und zwar zur Kurveninnenseite wie ein Schiff, das
// nach innen kraengt. Weich nachgefuehrt (U_ROLL_FOLGT). Nur Optik: Fahrt, Tiefe und Kollision rechnet stepSub ohne die
// Querlage (waagerechte Nasenrichtung, Bug/Mitte/Heck laengs).
const U_ROLL_MAX = 0.26;      // rad (~15 Grad)
const U_ROLL_PRO = 0.55;      // rad Querlage je rad/s Drehrate (SUB_YAW 0,55 rad/s volle Fahrt -> 0,30, gekappt auf U_ROLL_MAX)
const U_ROLL_FOLGT = 2.2;     // 1/s
// Motorboote (Feuerwehrboot, Schnellboot E4b – stepBoat; Live-Wunsch 19.10.2026: "auch leicht neigen, dann wirkt es realistischer").
// Die Engine neigt sie schon mit BOAT_ROLL 0,25 (14 Grad) nach dem RUDERAUSSCHLAG – also auch im Stand voll. Hier wie beim
// U-Boot aus der echten Drehrate, aber nur leicht: hoechstens B_ROLL_MAX.
const B_ROLL_MAX = 0.16;      // rad (~9 Grad; Live-Wunsch 19.10.2026: bei 6 Grad sah man es kaum – nur wenig mehr)
const NEIG_FAHRT_VOLL = 0.6;  // ab 60 % der Hoechstfahrt die volle Neigung (darunter weniger, im Stand keine)
const B_ROLL_PRO = 0.16;      // rad je rad/s (BOAT_YAW 0,9 rad/s volle Fahrt -> 0,14, gekappt)
// Die Huelle um stepSub/stepBoat: das Original rechnet Kurs, Nicken (Duenung) und Fahrt, danach wird nur die Querlage ersetzt.
function neigenWieDrehrate(name, max, pro){
  const orig = window[name];
  let yawVor = null, roll = 0;
  window[name] = function(dt, inp){
    const r = orig.apply(this, arguments);
    const e = new THREE.Euler().setFromQuaternion(state.quat, 'YXZ');
    if(yawVor === null || dt <= 0){ yawVor = e.y; return r; }
    let dy = e.y - yawVor; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yawVor = e.y;
    const rate = dy / dt;                                         // rad/s, + = nach links
    // Kraengung kommt von der Fliehkraft, also von Fahrt UND Drehung: auf der Stelle drehen (die Schraube drueckt aufs Ruder)
    // legt kein Boot schief. Darum mit dem Anteil an der Hoechstfahrt gewichtet (gemessen: ohne das 5 Grad im Stand).
    const fahrt = Math.min(1, Math.hypot(state.vel.x, state.vel.z) / Math.max(1, spec.vMax || 1));
    // Das Schnellboot (Etappe 4b) lenkt in voller Fahrt nur mit 22 % Ruder (etappe4b.js ruderFaktor) – seine Drehrate bleibt
    // klein, gemessen nur 3 Grad. Dafuer ein eigener Faktor (story.neigFaktor, sonst 1).
    const k = (typeof story.neigFaktor === 'function' ? story.neigFaktor(name) : 1) || 1;
    const ziel = Math.max(-max, Math.min(max, rate * pro * k * fahrt / NEIG_FAHRT_VOLL));
    roll += (ziel - roll) * Math.min(1, U_ROLL_FOLGT * dt);
    // Vorzeichen: Linkskurve (yaw waechst) -> linke Seite runter. Bei 'YXZ' ist das ein positives z (wie die Engine:
    // roll = -inp.yaw * SUB_ROLL, und inp.yaw < 0 ist links).
    state.quat.setFromEuler(new THREE.Euler(e.x, e.y, roll, 'YXZ'));
    return r;
  };
}
function hookUbootNeigen(){
  neigenWieDrehrate('stepSub', U_ROLL_MAX, U_ROLL_PRO);
  neigenWieDrehrate('stepBoat', B_ROLL_MAX, B_ROLL_PRO);
}

// Der Todesstern (Lizenz CC-BY-NC-ND) gehoert nicht zu diesem Spiel (Live-Wunsch 23.10.2026): tools/build_engine.ps1 laesst die
// Datei weg, und hier faellt er auch als Himmelskoerper der Engine heraus – sonst stuende er unsichtbar im All, mit Hangar-Landung.
function ohneTodesstern(){
  if(typeof bodies === 'undefined' || typeof BODY_DEFS === 'undefined') return;   // global-ok: Engine
  for(const L of [bodies, BODY_DEFS]){ const i = L.findIndex(b => (b.def ? b.def.key : b.key) === 'death'); if(i >= 0) L.splice(i, 1); }
  // ... und nirgends im Hangar landen (Live-Wunsch 23.10.2026): weder am Todesstern noch an Star Destroyer oder ISS, auch kein
  // Start im Hangar. Das Hangar-Modell laesst build_engine.ps1 ebenfalls weg.
  if(typeof enterHangar === 'function') enterHangar = function(){ return false; };   // global-ok: Engine
}
// ---- Propellerton (Live-Wunsch 26.10.2026) ------------------------------------------------------------------------------
// "Zu hell, klingt wie ein Rasenmaeher", und am Anfang der Aufnahme steckt ein Startgeraeusch: Die Schleife beginnt PROP_START s
// spaeter, ein Tiefpass nimmt die Schaerfe, und die Tonhoehe bleibt tief – mit dem Schub wird der Motor nur lauter (leise und
// tief im Leerlauf, laut und tief bei Vollgas). Turbinen (Alpha Jet, X-Wing, Airbus) und Boote bleiben wie in der Engine.
// Die Engine selbst bleibt unveraendert (startEngineLoop und updateEngineSound werden nur umhuellt).
const PROP_START = 1.0, PROP_TIEF = 1300, PROP_RATE = 0.72, PROP_LEISE = 0.04, PROP_LAUT = 0.27, PROP_UEBER = 0.3;
// Nahtlose Schleife (Live-Befund 26.10.2026: "eine kurze Pause dazwischen" – beim Sprung vom Ende zurueck passten Klang und
// Lautstaerke nicht zusammen): einmal je Aufnahme ein eigener Puffer ab PROP_START, dessen letzte PROP_UEBER s weich in den
// Anfang uebergeblendet sind (gleiche Leistung) – das Ende geht ohne Sprung in den Anfang ueber.
const propSchleifen = new WeakMap(), propFertig = new WeakSet();
function propSchleife(buf){
  if(propFertig.has(buf)) return buf;                                   // schon eine fertige Schleife (die Engine gibt sie zurueck)
  if(propSchleifen.has(buf)) return propSchleifen.get(buf);
  const sr = buf.sampleRate, a = Math.floor(PROP_START * sr), x = Math.floor(PROP_UEBER * sr), L = buf.length - a - x;
  const out = audioCtx.createBuffer(buf.numberOfChannels, L, sr);                                       // global-ok: Engine
  for(let c = 0; c < buf.numberOfChannels; c++){ const d = buf.getChannelData(c), o = out.getChannelData(c);
    for(let i = 0; i < L; i++) o[i] = d[a + i];
    for(let i = 0; i < x; i++){ const k = i / x; o[i] = d[a + i] * Math.sin(k * Math.PI / 2) + d[a + L + i] * Math.cos(k * Math.PI / 2); } }
  propSchleifen.set(buf, out); propFertig.add(out); return out;
}
function propellerTon(buf){
  const m = MODEL_NAMES[currentModel];                                                                   // global-ok: Engine
  if(m === 'AlphaJet' || m === 'XWing' || m === 'Airbus') return false;
  if((typeof boatEngineBuf !== 'undefined' && buf === boatEngineBuf) || (typeof subEngineBuf !== 'undefined' && buf === subEngineBuf)) return false;   // global-ok
  return !(typeof isWaterCraft === 'function' && isWaterCraft()) && (propFertig.has(buf) || buf.duration > PROP_START + PROP_UEBER + 0.5);   // global-ok: Engine
}
// ---- Pause haelt auch den Ton an (Live-Wunsch 26.10.2026: "Pause sollte doch grundsaetzlich alles pausieren") ------------
// In der Pause ruft die Engine updateEngineSound und die Umgebungstoene nicht mehr auf – der Motor lief auf seiner letzten
// Lautstaerke weiter. Darum haelt die Pause die ganze Web-Audio-Ausgabe an (audioCtx.suspend, auch Musik, Wind, Sirene) und die
// Ansage; danach geht alles an derselben Stelle weiter. Nur was wir selbst angehalten haben, setzen wir fort.
let pauseTonAn = false, pauseTonUns = false;
function pauseTonSchritt(){
  const p = hilfeOffen();
  if(p === pauseTonAn) return; pauseTonAn = p;
  const ctx = typeof audioCtx !== 'undefined' ? audioCtx : null;                                       // global-ok: Engine
  if(p){ if(ctx && ctx.state === 'running'){ ctx.suspend(); pauseTonUns = true; } try { speechSynthesis.pause(); } catch(e){} }
  else { if(ctx && pauseTonUns && ctx.state === 'suspended') ctx.resume(); pauseTonUns = false; try { speechSynthesis.resume(); } catch(e){} }
}
function hookPauseTon(){ const loopOrig = loop; loop = function(){ const r = loopOrig.apply(this, arguments); pauseTonSchritt(); return r; }; }   // global-ok: Engine
function hookPropeller(){
  if(typeof startEngineLoop !== 'function') return;
  const startOrig = startEngineLoop;                                                                    // global-ok: Engine
  startEngineLoop = function(buf){
    if(!audioCtx || !buf || !propellerTon(buf)) return startOrig.apply(this, arguments);                // global-ok: Engine
    if(engineSrc){ try { engineSrc.stop(); } catch(e){} }                                               // global-ok: Engine
    const s = audioCtx.createBufferSource(); s.buffer = propSchleife(buf); s.loop = true; s.quelle = buf;
    const f = audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = PROP_TIEF; f.Q.value = 0.7;
    const g = audioCtx.createGain(); g.gain.value = 0;
    s.connect(f).connect(g).connect(audioCtx.destination); s.start(); s.propeller = true;
    // als aktueller Puffer der Engine anmelden – sonst startete sie den Loop jedes Bild neu (sie vergleicht engineSrc.buffer)
    engineSrc = s; engineGain = g; engineBufCurrent = s.buffer;                                        // global-ok: Engine
  };
  const tonOrig = updateEngineSound;                                                                    // global-ok: Engine
  updateEngineSound = function(){
    const r = tonOrig.apply(this, arguments);
    // nur, wenn die Engine den Motor gerade laufen laesst (sonst hat sie die Lautstaerke auf 0 gesetzt – das bleibt so)
    if(engineSrc && engineSrc.propeller && engineGain && engineGain.gain.value > 0){                   // global-ok: Engine
      const t = Math.max(0, Math.min(1, state.throttle));                                              // global-ok: Engine
      engineSrc.playbackRate.value = PROP_RATE; engineGain.gain.value = PROP_LEISE + t * (PROP_LAUT - PROP_LEISE);
    }
    return r;
  };
}
// ---- Propeller der C-400 drehen (Live-Wunsch 03.11.2026, wie im Flugspiel flugspiel_neu.js Abschnitt 15) ----------------------
// Die Engine dreht nur den Propeller der Mustang (Knoten 'propeler'). Die C-400 (Modell 'Transall') hat vier Naben (Propeller1..4,
// Kinder von Engine1..4) und 32 Blaetter (BladeCW / BladeCCW), die NICHT an den Naben haengen, sondern direkt am Modell. Nachgemessen
// (Knoten-Matrizen aufmultipliziert): je Nabe 8 Blaetter, der Blatt-Ursprung liegt genau auf der Wellenachse, die Welle ist das lokale
// y der Nabe. Darum: jedes Blatt an die naechste Nabe haengen (attach behaelt die Lage) und die Nabe um ihr y drehen; innen und aussen
// gegenlaeufig (CW/CCW aus den Blattnamen). Der GLTFLoader entfernt Punkte aus den Namen (BladeCW.001 -> BladeCW001). Tempo wie die
// Mustang (PROP_LEER .. PROP_VOLL nach dem Schub), je Bild hoechstens C400_SCHRITT rad: bei 8 Blaettern (0,79 rad Teilung) und
// Vollgas waeren es ~0,87 rad je Bild – das Auge saehe stehende oder rueckwaerts laufende Blaetter (Stroboskop).
const C400_SCHRITT = 0.3;
const c400 = { hubs: [], speed: 0 }, _c4q = new THREE.Quaternion(), _c4y = new THREE.Vector3(0, 1, 0), _c4a = new THREE.Vector3(), _c4b = new THREE.Vector3();
function c400Propeller(wurzel){
  c400.hubs = []; c400.speed = 0;
  const hubs = [], blaetter = [];
  wurzel.traverse(o => { if(/^Propeller\d$/.test(o.name)) hubs.push(o); else if(/^BladeC{1,2}W(\.?\d+)?$/.test(o.name)) blaetter.push(o); });
  if(!hubs.length) return;
  wurzel.updateMatrixWorld(true);
  const dreh = hubs.map(() => 0);
  for(const b of blaetter){
    b.getWorldPosition(_c4a);
    let best = 0, bd = Infinity;
    hubs.forEach((h, i) => { const d = h.getWorldPosition(_c4b).distanceTo(_c4a); if(d < bd){ bd = d; best = i; } });
    hubs[best].attach(b); dreh[best] += /CCW/.test(b.name) ? -1 : 1;
  }
  hubs.forEach((h, i) => c400.hubs.push({ node: h, basis: h.quaternion.clone(), w: 0, dir: dreh[i] < 0 ? -1 : 1 }));
}
function hookC400Propeller(){
  const baueOrig = buildModel;                                                                          // global-ok: Engine
  buildModel = function(name){
    const r = baueOrig.apply(this, arguments);
    c400.hubs = [];
    if(name === 'Transall') c400Propeller(modelHolder);                                                 // global-ok: Engine
    return r;
  };
  const drehOrig = updatePropSpin;                                                                      // global-ok: Engine
  updatePropSpin = function(dt){
    const r = drehOrig.apply(this, arguments);
    if(c400.hubs.length && c400.hubs[0].node.parent){
      const soll = (eva || state.crashed) ? 0 : PROP_LEER + Math.max(0, state.throttle) * (PROP_VOLL - PROP_LEER);   // global-ok: Engine
      c400.speed += (soll - c400.speed) * Math.min(1, dt * (soll > c400.speed ? 1.6 : 0.6));
      const schritt = Math.min(c400.speed * dt, C400_SCHRITT);
      for(const h of c400.hubs){ h.w = (h.w + h.dir * schritt) % (Math.PI * 2); h.node.quaternion.copy(h.basis).multiply(_c4q.setFromAxisAngle(_c4y, h.w)); }
    }
    return r;
  };
  // schon gebaut (das Startmodell kann die Transall sein): gleich einrichten
  if(MODEL_NAMES[currentModel] === 'Transall') c400Propeller(modelHolder);                              // global-ok: Engine
}
// ---- Bahnbefeuerung wie im Flugspiel (Live-Wunsch 04.11.2026: "die tollen Lichter, die nachts auch leuchten") ---------------
// Randlichter alle 15 m (gelblich weiss), Schwellen an beiden Enden (gruen), Anflugbalken hinter den Enden (weiss, 12..60 m,
// nur wo opt.anflug(x, z) zulaesst). Unbeleuchtete Materialien (MeshBasic): sie leuchten auch nachts. Keine Grenze (flach, klein).
// opt: { x, z, breite, laenge, y, laengsX (Bahn laengs x statt z), anflug }. Koordinaten im System der Gruppe g.
const BAHN_LICHT = { rand: new THREE.MeshBasicMaterial({ color: 0xfff1b8 }), schwelle: new THREE.MeshBasicMaterial({ color: 0x5cff7a }),
  anflug: new THREE.MeshBasicMaterial({ color: 0xffffff }) };
story.bahnLichter = function(g, o){
  const je = { rand: [], schwelle: [], anflug: [] }, hb = o.breite / 2, hl = o.laenge / 2;
  for(let u = -hl; u <= hl + 0.1; u += 15) for(const q of [-(hb + 0.8), hb + 0.8]) je.rand.push([q, u]);
  const n = Math.max(4, Math.round(o.breite / 3));
  for(const s of [-1, 1]){
    for(let i = 0; i < n; i++) je.schwelle.push([-hb + 1.5 + i * (o.breite - 3) / (n - 1), s * (hl + 0.6)]);
    if(o.anflug) for(let d = 12; d <= 60; d += 12){ const u = s * (hl + d);
      if(!o.anflug(o.laengsX ? o.x + u : o.x, o.laengsX ? o.z : o.z + u)) break;
      for(let i = -2; i <= 2; i++) je.anflug.push([i * 2, u]); }
  }
  const geo = new THREE.BoxGeometry(0.4, 0.35, 0.4), m = new THREE.Matrix4(), grp = new THREE.Group();
  grp.userData.keinKoerper = true; grp.userData.deko = true;
  for(const art in je){
    const l = je[art]; if(!l.length) continue;
    const im = new THREE.InstancedMesh(geo, BAHN_LICHT[art], l.length);
    l.forEach(([q, u], i) => { m.makeTranslation(o.laengsX ? o.x + u : o.x + q, o.y, o.laengsX ? o.z + q : o.z + u); im.setMatrixAt(i, m); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false;
    grp.add(im);
  }
  g.add(grp); return grp;
};
// Inselbahnen der Engine (Etappe 5 Mustang, Etappe 6 Alpha Jet, alle Inseln): die Bahn ist die 24 m breite Flaeche in runwayMat
function hookBahnLichter(){
  const bauOrig = buildIsland;                                        // global-ok: Engine
  buildIsland = function(cx, cz){                                    // global-ok: Engine
    const g = bauOrig.apply(this, arguments); if(!g) return g;
    const bahn = g.children.find(o => o.isMesh && o.material === runwayMat && o.geometry.parameters && o.geometry.parameters.width === 24);   // global-ok: Engine
    const info = islandInfo(cx, cz);                                   // global-ok: Engine
    if(bahn && info) story.bahnLichter(g, { x: bahn.position.x, z: bahn.position.z, breite: 24, laenge: bahn.geometry.parameters.height,
      y: ISLAND_Y + 0.18, anflug: (x, z) => Math.hypot(x, z) < info.radius * 0.95 });   // global-ok: Engine
    return g;
  };
}
window.STORY_HOOK = function(){
  if(typeof strandleben !== 'undefined') strandleben.an = true;
  hookBahnLichter();   // Forellen im Flachwasser, Seeloewen am Strand (Engine)
  // Live-Wunsch (08.10.2026): Alpha Jet bis 3000 m (Engine: 2200) – der Fuji ist 2 km hoch, der Lavaschacht endet darueber
  if(PLANE_SPECS.AlphaJet) PLANE_SPECS.AlphaJet.maxAlt = 3000;
  hookWelt();
  hookSamu();
  hookIntro();
  hookRadar();
  hookRadarAnzeige();
  hookEinsteigen();
  hookHud();
  hookHilfe();
  hookTon();
  hookPropeller(); hookC400Propeller();
  hookPauseTon();
  hookPad();
  hookSchwimmen();
  hookMaster();
  hookSchatten();
  hookWarp();
  hookMars();
  hookVerdreht();
  hookModellHalter();
  hookSchubGerade(); hookGyroUboot();
  hookJetLandung();
  ohneTodesstern();
  hookLoop();
  hookUbootNeigen();
  hookAbflugErde();
};
window.STORY_START = function(){
  startStrand();
};
story.onIntroEnde = function(){
  hinweis('Zwei Wege: X-Wing (weiß) oder U-Boot (gelb) – hinlaufen und Y drücken');
  spaeter(12, () => { if(eva) hinweis(''); });
};
})();
