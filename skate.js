// ==== Skateboard zu Fuss (Live-Wunsch 02.01.2027, wie im Flugspiel) =====================================================
// In jeder Etappe, auch auf Mond und Mars: D-Pad links (Tastatur G) ruft das Brett unter Samus Fuesse, noch einmal (oder Y) steigt er
// ab. Steuerung wie im Flugspiel: RT (W / Pfeil hoch) Gas, LT (S / Pfeil runter) bremsen und langsam rueckwaerts, linker Stick lenken,
// A (Leertaste) Sprung (Ollie), in der Luft rechter Stick Tricks (links/rechts drehen, vor/zurueck Flip; Tastatur Q/E, I/K).
// Gefahren wird mit der Laufphysik der Engine (updateEva) – nur schneller: Waende, Stege, Tiere, Kanten und Grenzen der Etappen
// gelten dadurch wie beim Gehen. Landet Samu im Wasser (schwimmt) oder steht er darin (Watzone, flaches Ufer), ist das Brett weg
// (Reset) und kann an Land neu gerufen werden.
// Haltung wie beim Snowboard im Finale (finale.js haltung/fuesseAusrichten/haltungKnochen): 'idle' angehalten, Fuesse laengs aufs
// Brett, Becken und Oberkoerper seitlich gedreht.
// Modell: "Skateboard Free" von Daniel Moon (Sketchfab, CC-BY-4.0), skate_glb.js aus dem Flugspiel.
(function(){
'use strict';
const story = window.STORY;
const SKT = {
  VMAX: 80 / 3.6,     // m/s Hoechsttempo (wie im Flugspiel)
  RUECK: 8 / 3.6,     // m/s rueckwaerts
  ACC: 6,             // m/s² Gas
  BREMS: 9,           // m/s² Bremse
  VERZ: 1.2,          // m/s² Ausrollen ohne Gas
  LENK: 1.7,          // rad/s lenken (die Engine dreht mit EVA_TURN)
  LUFT_LENK: 0.6,     // Anteil in der Luft
  SPRUNG: 7.5,        // m/s Absprung (Erde ~2,9 m; auf Mond und Mars hoeher, die Engine rechnet mit der Schwerkraft des Orts)
  SPIN: 8, FLIP: 7.5, // rad/s Tricks mit dem rechten Stick
  PIV: 0.8,           // m ueber dem Brett: Drehpunkt der Tricks
  L: 0.9              // m Brettlaenge
};
const S = story.skate = { an: false, brett: null, v: 0, spin: 0, flip: 0, luft: false, kalT: 0, kal: false, ruhe: null, sperre: 0, oben: 0.12 };

// ---- Modell ----
let vorlage = null, laedt = false;
function laden(){
  if(vorlage || laedt || !window.SKATE_GLB || !THREE.GLTFLoader) return;
  laedt = true;
  const b = atob(window.SKATE_GLB.split(',')[1]), u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  new THREE.GLTFLoader().parse(u.buffer, '', (gl) => {
    const o = gl.scene;
    if(gl.animations && gl.animations[0]){ const mx = new THREE.AnimationMixer(o); mx.clipAction(gl.animations[0]).play(); mx.setTime(0); }
    o.updateMatrixWorld(true);
    // alle Teile je Material zu einem Mesh (das GLB hat viele kleine Knoten)
    const teile = new Map(), v = new THREE.Vector3();
    o.traverse(m => { if(!m.isMesh || !m.geometry || !m.geometry.attributes.position) return;
      const p = m.geometry.attributes.position, idx = m.geometry.index; let T = teile.get(m.material); if(!T){ T = { pos: [], idx: [] }; teile.set(m.material, T); }
      const off = T.pos.length / 3; for(let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); T.pos.push(v.x, v.y, v.z); }
      if(idx) for(let i = 0; i < idx.count; i++) T.idx.push(off + idx.getX(i)); else for(let i = 0; i < p.count; i++) T.idx.push(off + i); });
    const w = new THREE.Group();
    for(const [mat, T] of teile){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.pos, 3)); g.setIndex(T.idx); g.computeVertexNormals();
      const mm = mat.clone(); if('metalness' in mm) mm.metalness = 0.1; if('roughness' in mm) mm.roughness = 0.7; mm.side = THREE.DoubleSide;
      const me = new THREE.Mesh(g, mm); me.castShadow = true; me.frustumCulled = false; w.add(me); }
    const bb = new THREE.Box3().setFromObject(w), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
    const laengsX = sz.x > sz.z, k = SKT.L / Math.max(sz.x, sz.z);
    w.position.set(-c.x, -bb.min.y, -c.z);
    const s = new THREE.Group(); s.add(w); s.scale.setScalar(k); if(laengsX) s.rotation.y = Math.PI / 2;   // Laenge entlang Z (Fahrtrichtung)
    S.oben = sz.y * k;
    vorlage = s;
  }, (e) => { console.warn('Skateboard-GLB', e); laedt = false; });
}

// ---- wann darf er ----
function frageOffen(){
  return !!((story.flugschule && story.flugschule.schritt === 'frage') || (story.airRace && story.airRace.frage));
}
function darf(){
  const sw = story.schwimm;
  return !!(vorlage && eva && eva.group && !eva.boat && !eva.rover && !eva.jet && locale !== 'space' && !story.samuVersteckt   // global-ok: Engine
    && samu().obj && samu().obj.parent === eva.group && !(sw && sw.aktiv) && story.steuerbar()
    && story.phase !== 'reise' && story.phase !== 'platzhalter' && story.phase !== 'finale' && !frageOffen());
}
const samu = () => story.samu;

// ---- Auf- und Absteigen ----
function auf(){
  if(S.an || !darf() || !eva.onGround) return false;
  const t = story.tricks; if(t){ t.aktiv = null; t.moon = false; t.steht = 0; }
  const b = vorlage.clone(true); eva.group.add(b);
  S.an = true; S.brett = b; S.v = 0; S.spin = 0; S.flip = 0; S.luft = false; S.kalT = 0; S.kal = false; S.ruhe = { x: 0, z: 0, ry: 0 };
  const fig = samu().obj; fig.rotation.set(0, 0, 0); fig.position.set(0, S.oben, 0);
  if(!S.gezeigt){ S.gezeigt = true; hinweisKurz('🛹 Skateboard: RT Gas · LT bremsen · A Sprung · in der Luft rechter Stick = Tricks · Y oder D-Pad links = absteigen', 7); }
  return true;
}
function ab(){
  if(!S.an) return;
  S.an = false; S.sperre = 2;
  if(S.brett && S.brett.parent) S.brett.parent.remove(S.brett);
  S.brett = null; S.v = 0;
  const k = samu(), fig = k && k.obj;
  if(fig){ fig.rotation.set(0, 0, 0); fig.quaternion.identity(); fig.position.set(0, 0, 0); }
  if(k && k.acts.idle) k.acts.idle.paused = false;
}
story.skateAb = ab;
let hid = 0;
function hinweisKurz(t, sek){ const id = ++hid; story.hinweis(t); if(story.spaeter) story.spaeter(sek || 2.5, () => { if(hid === id) story.hinweis(''); }); }

// ---- Eingaben ----
function pad(){ return typeof gamepadIndex !== 'undefined' && gamepadIndex !== null ? navigator.getGamepads()[gamepadIndex] : null; }   // global-ok: Engine
const knopf = (gp, i) => !!(gp && gp.buttons[i] && gp.buttons[i].pressed);
const wert = (gp, i) => (gp && gp.buttons[i] ? gp.buttons[i].value : 0);
const prev = { l: true, a: true, y: true };
const tipp = { l: false };
addEventListener('keydown', e => { if(e.code === 'KeyG' && !e.repeat) tipp.l = true; });
function rStick(gp){
  let x = (keys['KeyE'] ? 1 : 0) - (keys['KeyQ'] ? 1 : 0), y = (keys['KeyK'] ? 1 : 0) - (keys['KeyI'] ? 1 : 0);   // global-ok: Engine
  if(gp){ const ax = gp.axes[2] || 0, ay = gp.axes[3] || 0; if(Math.abs(ax) > 0.25) x = ax; if(Math.abs(ay) > 0.25) y = ay; }
  return { x, y };
}

// samuEingabe (story.js) formt den Stick in Geh-/Renntempo um – hier umgekehrt: welcher Ausschlag ergibt Tempo f * EVA_SPEED
function ausschlagFuer(f){
  const gm = story.gehMax || 0.3;
  return f <= gm ? f / gm * 0.5 : 0.5 + (f - gm) / (1 - gm) * 0.5;
}

// ---- Tricks / Haltung ----
const _q = new THREE.Quaternion(), _qs = new THREE.Quaternion(), _qf = new THREE.Quaternion(), _qr = new THREE.Quaternion();
const _Y = new THREE.Vector3(0, 1, 0), _X = new THREE.Vector3(1, 0, 0), _p = new THREE.Vector3(), _r = new THREE.Vector3();
function lage(){
  const fig = samu().obj, b = S.brett; if(!fig || !b) return;
  _qs.setFromAxisAngle(_Y, S.spin); _qf.setFromAxisAngle(_X, S.flip); _q.copy(_qs).multiply(_qf);
  const P = _p.set(0, S.oben + SKT.PIV, 0);
  // Brett: Ruhelage im Ursprung
  _r.set(0, 0, 0).sub(P).applyQuaternion(_q).add(P); b.position.copy(_r); b.quaternion.copy(_q);
  // Samu: Ruhelage auf dem Brett (nach dem Ausrichten der Fuesse)
  _r.set(S.ruhe.x, S.oben, S.ruhe.z).sub(P).applyQuaternion(_q).add(P); fig.position.copy(_r);
  _qr.setFromAxisAngle(_Y, S.ruhe.ry); fig.quaternion.copy(_q).multiply(_qr);
}
const DREH = { mixamorigSpine: 0.35, mixamorigSpine1: 0.3, mixamorigSpine2: 0.25, mixamorigNeck: 0.25, mixamorigHead: 0.25 };
let knochen = null;
const _qk = new THREE.Quaternion();
function haltungKnochen(){
  const k = samu(); if(!k || !k.obj) return;
  if(!knochen){ knochen = []; k.obj.traverse(o => { if(DREH[o.name] !== undefined) knochen.push([o, DREH[o.name]]); }); }
  for(const [o, w] of knochen){
    const u = o.userData;
    if(!u.qSet || !o.quaternion.equals(u.qSet)) u.qBase = (u.qBase || new THREE.Quaternion()).copy(o.quaternion);   // Mixer hat neu geschrieben
    o.quaternion.copy(u.qBase).multiply(_qk.setFromAxisAngle(_Y, w));
    u.qSet = (u.qSet || new THREE.Quaternion()).copy(o.quaternion);
  }
}
const _fl = new THREE.Vector3(), _fr = new THREE.Vector3(), _mi = new THREE.Matrix4();
function fussPunkte(g){
  g.updateMatrixWorld(true); _mi.copy(g.matrixWorld).invert(); let l = null, r = null;
  g.traverse(o => { if(o.name === 'mixamorigLeftFoot') l = o; else if(o.name === 'mixamorigRightFoot') r = o; });
  if(!l || !r) return false; l.getWorldPosition(_fl).applyMatrix4(_mi); r.getWorldPosition(_fr).applyMatrix4(_mi); return true;
}
// einmal je Auffahrt, nachdem die Haltung eingeblendet ist: Fusslinie laengs aufs Brett, Mitte aufs Brett
function fuesseAusrichten(){
  if(S.kal || S.kalT < 0.6 || S.luft) return;
  const g = eva.group, fig = samu().obj, sp = S.spin, fp = S.flip; S.spin = 0; S.flip = 0; lage();
  for(let i = 0; i < 4; i++){
    if(!fussPunkte(g)) break;
    const w = Math.atan2(_fr.x - _fl.x, _fr.z - _fl.z); if(Math.abs(w) < 0.03) break;
    S.ruhe.ry -= w; lage();
  }
  if(fussPunkte(g)){ S.ruhe.x -= (_fl.x + _fr.x) / 2; S.ruhe.z -= (_fl.z + _fr.z) / 2; }
  S.spin = sp; S.flip = fp; lage();
  S.kal = true;
}
function trickName(spin, flip){
  const n = Math.round(Math.abs(spin) / (2 * Math.PI)), f = Math.round(flip / (2 * Math.PI)), t = [];
  if(n) t.push(String(n * 360));
  if(f){ const a = Math.abs(f); t.push((a === 2 ? 'Doppel-' : a >= 3 ? a + 'fach-' : '') + (f > 0 ? 'Backflip' : 'Frontflip')); }
  return t.join(' ');
}
function gelandet(){
  const name = trickName(S.spin, S.flip);
  S.spin = 0; S.flip = 0; S.luft = false;
  if(name){ const t = { n: name, s: 'skate' }; if(story.trickZaehlen) story.trickZaehlen(t); hinweisKurz('✨ ' + name + '!', 2); }
}

// ---- jedes Bild ----
function schritt(dt, inp, orig, self, args){
  const gp = pad();
  // Tasten (Flanken): D-Pad links / G = ab, Y = ab, A = Sprung
  const l = knopf(gp, 14) || tipp.l, y = knopf(gp, 3) || !!keys['KeyY'], a = knopf(gp, 0) || !!keys['Space'];   // global-ok: Engine
  const lNeu = l && !prev.l, yNeu = y && !prev.y, aNeu = a && !prev.a;
  prev.l = l; prev.y = y; prev.a = a; tipp.l = false;
  if(lNeu || yNeu){ ab(); return orig.apply(self, args); }
  if(aNeu && eva.onGround){ eva.vy = SKT.SPRUNG; eva.onGround = false; evaJumpFrom = eva.group.position.clone(); evaJumpDist = 0; }   // global-ok: Engine
  // Gas / Bremse
  const stick = inp.pitch || 0;
  const gas = Math.max(wert(gp, 7), keys['KeyW'] ? 1 : 0, stick < -0.15 ? -stick : 0);   // global-ok: Engine
  const brems = Math.max(wert(gp, 6), keys['KeyS'] ? 1 : 0, stick > 0.15 ? stick : 0);  // global-ok: Engine
  if(eva.onGround){
    if(gas > 0.05) S.v += (S.v < 0 ? SKT.BREMS : SKT.ACC) * gas * dt;
    if(brems > 0.05){ if(S.v > 0) S.v = Math.max(0, S.v - SKT.BREMS * brems * dt); else S.v = Math.max(-SKT.RUECK, S.v - SKT.ACC * 0.5 * brems * dt); }
    if(gas <= 0.05 && brems <= 0.05){ const d = SKT.VERZ * dt; S.v = Math.abs(S.v) <= d ? 0 : S.v - Math.sign(S.v) * d; }
    S.v = Math.max(-SKT.RUECK, Math.min(SKT.VMAX, S.v));
  } else {
    S.luft = true;
    const rs = rStick(gp); S.spin -= rs.x * SKT.SPIN * dt; S.flip += rs.y * SKT.FLIP * dt;
  }
  // an die Engine: Tempo als Stick-Ausschlag, Lenken gedaempft
  const t = story.tricks; if(t){ t.aktiv = null; t.moon = false; t.steht = 0; }
  const f = Math.abs(S.v) / EVA_SPEED;                                        // global-ok: Engine
  const lenk = (inp.yaw || 0) * SKT.LENK / EVA_TURN * (eva.onGround ? 1 : SKT.LUFT_LENK) * (S.v < -0.1 ? -1 : 1);   // global-ok: Engine
  const e = Object.assign({}, inp, { pitch: f > 0.001 ? -Math.sign(S.v) * ausschlagFuer(f) : 0, yaw: lenk });
  const p = eva.group.position, x0 = p.x, z0 = p.z, warLuft = !eva.onGround;
  const r = orig.call(self, dt, e);
  if(!S.an) return r;
  if(!eva || !eva.group || !S.brett || S.brett.parent !== eva.group){ ab(); return r; }   // Etappenwechsel, Fahrzeug, Reset
  // Wasser: schwimmt er oder steht er darin, ist das Brett weg
  const sw = story.schwimm, q = eva.group.position;
  if(eva.boat || (sw && sw.aktiv) || (locale === 'earth' && eva.onGround && q.y < seaYAt(q.x, q.z) - 0.05)){   // global-ok: Engine
    ab(); hinweisKurz('Platsch! Das Skateboard ist weg – an Land mit D-Pad links neu holen.', 3); return r; }
  // gegen eine Wand: stehen bleiben
  if(eva.onGround && !warLuft){
    const soll = Math.abs(S.v) * dt, ist = Math.hypot(q.x - x0, q.z - z0);
    if(soll > 0.02 && ist < soll * 0.3) S.v = 0;
  }
  if(eva.onGround && S.luft) gelandet();
  return r;
}

function hookSkate(){
  laden();
  // D-Pad links / G zum Aufsteigen (in updateEva, nur zu Fuss)
  const evaOrig = updateEva;
  updateEva = function(dt, inp){
    if(S.an) return schritt(dt || 0, inp || {}, evaOrig, this, arguments);
    const gp = pad(), l = knopf(gp, 14) || tipp.l; const neu = l && !prev.l; prev.l = l; tipp.l = false;
    prev.a = knopf(gp, 0) || !!keys['Space']; prev.y = knopf(gp, 3) || !!keys['KeyY'];   // global-ok: Engine
    if(neu) auf();
    return evaOrig.apply(this, arguments);
  };
  // Animation (story.js updateSamu fragt story.skateSamu): auf dem Brett feste Stehhaltung (wie das Snowboard), Tricks drehen
  // Brett und Samu zusammen. true = erledigt
  story.skateSamu = function(dt){
    if(!S.an) return false;
    const k = samu();
    if(!darf()){ ab(); return false; }
    k.mixer.update(dt);
    if(!eva || !eva.group || k.obj.parent !== eva.group) return true;
    story.samuAnim('idle', 0.2);
    const a = k.acts.idle; if(a && !a.paused){ a.time = 0.4; a.paused = true; }
    S.kalT += dt;
    haltungKnochen();
    if(S.luft || !eva.onGround){ lage(); }
    else {                                                                     // am Boden: Reste der Drehung weich zurueck
      S.spin *= Math.max(0, 1 - 12 * dt); S.flip *= Math.max(0, 1 - 12 * dt); lage();
    }
    fuesseAusrichten();
    return true;
  };
  // Tricks zu Fuss (A springen, X tanzen, Y Twirl, Moonwalk) gelten auf dem Brett nicht – und im Bild nach dem Absteigen nicht
  // (story.js samuTasten fragt story.skateTasten: true = gesperrt)
  story.skateTasten = function(){
    if(!S.an && S.sperre <= 0) return false;
    if(S.sperre > 0) S.sperre--;
    return true;
  };
  // In der Luft gehoert der rechte Stick den Tricks, nicht der Kamera
  const leseOrig = readInput;
  readInput = function(){ const r = leseOrig.apply(this, arguments); if(S.an && eva && !eva.onGround){ lookX = 0; lookY = 0; } return r; };   // global-ok: Engine
  // Reset: Brett weg
  const resetOrig = resetPlane;
  resetPlane = function(){ ab(); return resetOrig.apply(this, arguments); };
}
const hookVorher = window.STORY_HOOK;
window.STORY_HOOK = function(){ if(hookVorher) hookVorher(); hookSkate(); };
})();
