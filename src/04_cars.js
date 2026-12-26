// ===================== TOY STUNT CARS (60 cars: modular body templates + accessories) =====================
const chromeMat = new THREE.MeshPhongMaterial({ color: 0xe8eef5, shininess: 140, specular: 0xffffff });
const tireMat = new THREE.MeshPhongMaterial({ color: 0x1a1a1a, shininess: 20 });
const glassMat = new THREE.MeshPhongMaterial({ color: 0x203050, shininess: 120, specular: 0xaaddff });
const darkMat = new THREE.MeshPhongMaterial({ color: 0x202024, shininess: 40 });
const whiteMat = new THREE.MeshPhongMaterial({ color: 0xfafafa, shininess: 60 });
const boneMat = new THREE.MeshPhongMaterial({ color: 0xf0ead8, shininess: 40 });
function lam(c, o) { return new THREE.MeshPhongMaterial(Object.assign({ color: c, shininess: 90, specular: 0x888888 }, o || {})); }
function glowM(c, op) { return new THREE.MeshBasicMaterial({ color: c, transparent: op != null, opacity: op == null ? 1 : op }); }
function bx(w, h, d, mat, x, y, z, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m; }
function cy(rt, rb, h, mat, x, y, z, parent, seg) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m; }
function sp(r, mat, x, y, z, parent) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m; }
function cn(r, h, mat, x, y, z, parent, seg) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 8), mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m; }

function buildCar(def, label) {
  const g = new THREE.Group();
  const acc = def.acc || [];
  const has = (a) => acc.includes(a);
  const body = lam(def.body, { shininess: 120, specular: 0xffffff });
  const trim = lam(def.trim, { shininess: 100, specular: 0xffffff });
  if (has('glass') || has('ghost')) { body.transparent = true; body.opacity = has('ghost') ? 0.62 : 0.82; }
  const t = def.tpl;
  let L = 4.6, Wd = 2.2, wheelR = 0.64, wheelW = 0.56;
  if (t === 'drag') L = 6.0;
  if (t === 'f1') Wd = 1.8;
  if (t === 'bus' || t === 'truck' || t === 'van' || t === 'semi') { L = 5.2; Wd = 2.4; }
  if (t === 'buggy') { wheelR = 1.05; wheelW = 0.9; Wd = 2.5; }
  const big = def.big || 1;
  wheelR *= big; wheelW *= Math.sqrt(big);
  const ride = wheelR;
  const top = ride + 0.55; // top of chassis
  let cabinTop = top;

  // ---------- body templates ----------
  if (t === 'sport' || t === 'muscle' || t === 'wedge' || t === 'rocket' || t === 'classic') {
    bx(Wd, 0.55, L, body, 0, ride + 0.25, 0, g);
    if (t === 'wedge') { const n = bx(Wd * 0.92, 0.3, 1.6, body, 0, ride + 0.12, L / 2 + 0.5, g); n.rotation.x = 0.12; L += 0.8; }
    if (t === 'muscle') bx(Wd * 0.9, 0.25, 1.6, body, 0, ride + 0.62, L / 2 - 0.9, g);
    if (t === 'classic') { for (const sg of [-1, 1]) { const f = cy(0.75, 0.75, 0.7, body, sg * (Wd / 2 - 0.1), ride + 0.3, L / 2 - 0.8, g); f.rotation.z = Math.PI / 2; const r2c = cy(0.75, 0.75, 0.7, body, sg * (Wd / 2 - 0.1), ride + 0.3, -L / 2 + 0.8, g); r2c.rotation.z = Math.PI / 2; } }
    const cab = bx(Wd * 0.78, t === 'wedge' ? 0.55 : 0.75, L * 0.42, glassMat, 0, top + 0.35, t === 'classic' ? -0.5 : -0.25, g);
    cabinTop = top + 0.72;
    if (t === 'rocket') { const nose = cn(0.7, 1.8, body, 0, ride + 0.35, L / 2 + 0.7, g, 12); nose.rotation.x = Math.PI / 2; }
  } else if (t === 'f1') {
    bx(Wd * 0.7, 0.45, L, body, 0, ride + 0.2, 0, g);
    bx(0.9, 0.4, 1.8, body, 0, ride + 0.25, L / 2 + 0.8, g);
    bx(0.9, 0.5, 1.2, trim, 0, ride + 0.65, -0.3, g);
    cabinTop = ride + 0.9;
  } else if (t === 'drag') {
    bx(Wd, 0.5, L * 0.7, body, 0, ride + 0.3, -L * 0.15, g);
    bx(1.0, 0.4, 3.0, body, 0, ride + 0.2, L / 2 + 0.6, g);
    bx(1.4, 0.6, 1.2, glassMat, 0, ride + 0.85, -1.2, g);
    cabinTop = ride + 1.15;
  } else if (t === 'truck' || t === 'pickup') {
    bx(Wd, 0.6, L, darkMat, 0, ride + 0.1, 0, g);
    bx(Wd, 1.3, 1.7, body, 0, ride + 1.0, L / 2 - 0.85, g); // cab
    bx(Wd * 0.9, 0.6, 0.1, glassMat, 0, ride + 1.25, L / 2 + 0.01, g);
    if (t === 'pickup') { bx(Wd, 0.7, L - 2.0, body, 0, ride + 0.7, -0.9, g); bx(Wd - 0.4, 0.3, L - 2.4, darkMat, 0, ride + 1.0, -0.9, g); }
    cabinTop = ride + 1.65;
  } else if (t === 'bus' || t === 'van') {
    const hgt = t === 'bus' ? 2.2 : 1.9;
    bx(Wd, hgt, L, body, 0, ride + hgt / 2, 0, g);
    bx(Wd + 0.04, 0.55, L * 0.8, glassMat, 0, ride + hgt - 0.55, -0.2, g);
    bx(Wd * 0.9, 0.6, 0.06, glassMat, 0, ride + hgt - 0.55, L / 2 + 0.01, g);
    cabinTop = ride + hgt;
  } else if (t === 'semi') {
    bx(Wd, 0.5, L + 3.5, darkMat, 0, ride + 0.05, -1.5, g);
    bx(Wd, 2.0, 1.8, body, 0, ride + 1.3, L / 2 - 0.6, g);
    cabinTop = ride + 2.3;
  } else if (t === 'buggy') {
    bx(Wd * 0.8, 0.5, L, body, 0, ride + 0.1, 0, g);
    bx(Wd * 0.6, 0.5, 1.4, glassMat, 0, ride + 0.6, -0.3, g);
    cabinTop = ride + 0.9;
  } else if (t === 'tank') {
    bx(Wd + 0.4, 0.8, L, trim, 0, ride * 0.6 + 0.2, 0, g);
    bx(Wd, 0.6, L * 0.8, body, 0, ride * 0.6 + 0.9, 0, g);
    cy(0.9, 1.0, 0.6, body, 0, ride * 0.6 + 1.5, -0.2, g);
    cabinTop = ride * 0.6 + 1.8;
  } else if (t === 'saucer') {
    const d = cy(2.4, 1.6, 0.6, body, 0, ride + 0.4, 0, g, 24); d.scale.z = 1.1;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.22, 8, 28), glowM(def.trim)); rim.rotation.x = Math.PI / 2; rim.position.y = ride + 0.4; g.add(rim);
    cabinTop = ride + 0.7;
  } else if (t === 'roller') {
    bx(Wd * 0.8, 1.4, 2.2, body, 0, ride + 0.9, -0.6, g);
    cabinTop = ride + 1.6;
  } else if (t === 'shoe') {
    bx(Wd, 0.7, L + 0.6, body, 0, ride + 0.3, 0, g);
    bx(Wd, 1.3, 2.2, body, 0, ride + 1.2, -L / 2 + 1.0, g);
    bx(Wd + 0.1, 0.25, L + 0.8, trim, 0, ride - 0.02, 0, g);
    cabinTop = ride + 1.85;
  } else if (t === 'toilet') {
    cy(1.1, 0.8, 1.2, body, 0, ride + 0.6, 0.4, g, 16);
    bx(Wd * 0.8, 1.8, 0.9, body, 0, ride + 1.2, -1.4, g);
    cabinTop = ride + 2.1;
  } else if (t === 'dice') {
    bx(2.8, 2.8, 2.8, body, 0, ride + 1.4, 0, g);
    cabinTop = ride + 2.8;
  }

  // ---------- accessories ----------
  const A = {
    flames() { for (const sg of [-1, 1]) { bx(0.5, 0.06, 2.0, glowM(0xffe14a), sg * 0.55, top + 0.02, 0.9, g); bx(0.22, 0.07, 1.4, glowM(0xff3b00), sg * 0.55, top + 0.03, 1.1, g); } },
    blower() { bx(1.0, 0.5, 1.1, chromeMat, 0, top + 0.25, 0.9, g); cy(0.3, 0.3, 0.2, darkMat, 0, top + 0.55, 0.9, g); },
    twinblow() { for (const sg of [-1, 1]) { const e = cy(0.42, 0.42, 1.3, chromeMat, sg * 0.5, top + 0.35, 0.8, g); e.rotation.x = Math.PI / 2; } },
    spoiler() { bx(Wd + 0.2, 0.12, 0.55, trim, 0, top + 0.75, -L / 2 + 0.2, g); for (const sg of [-1, 1]) bx(0.1, 0.6, 0.3, trim, sg * Wd * 0.4, top + 0.4, -L / 2 + 0.2, g); },
    bigwing() { bx(Wd + 0.9, 0.12, 0.8, trim, 0, top + 1.1, -L / 2 - 0.1, g); for (const sg of [-1, 1]) bx(0.1, 1.0, 0.4, darkMat, sg * Wd * 0.4, top + 0.55, -L / 2 - 0.1, g); },
    stripes() { for (const sg of [-1, 1]) bx(0.32, 0.05, L * 0.95, trim, sg * 0.35, top + 0.02, 0, g); },
    neon() { const gl = glowM(def.trim); for (const sg of [-1, 1]) bx(0.12, 0.1, L * 0.9, gl, sg * (Wd / 2 + 0.02), ride + 0.3, 0, g); bx(Wd * 0.9, 0.08, 0.3, gl, 0, top + 0.02, L / 2 - 0.3, g); bx(Wd + 0.4, 0.1, 0.6, gl, 0, top + 0.75, -L / 2 + 0.1, g); },
    thrusters() { for (const sg of [-1, 1]) { const th = cy(0.42, 0.55, 1.2, chromeMat, sg * 0.6, ride + 0.45, -L / 2 - 0.5, g); th.rotation.x = Math.PI / 2; const fl = cn(0.35, 1.2, glowM(0x66ccff, 0.85), sg * 0.6, ride + 0.45, -L / 2 - 1.6, g, 10); fl.rotation.x = -Math.PI / 2; } },
    nose() {},
    fwings() { bx(Wd + 1.6, 0.12, 0.7, body, 0, ride + 0.15, L / 2 + 1.4, g); bx(Wd + 0.8, 0.1, 0.6, trim, 0, ride + 1.1, -L / 2 + 0.1, g); for (const sg of [-1, 1]) bx(0.08, 0.8, 0.3, body, sg * 0.6, ride + 0.65, -L / 2 + 0.1, g); },
    bigrear() {},
    bolt() { const b = glowM(def.trim === 0x1a1a1a ? 0x1a1a1a : def.trim); for (let k = 0; k < 3; k++) { const s = bx(0.35, 0.06, 1.0, b, (k - 1) * 0.3, top + 0.03, 0.9 - k * 0.7, g); s.rotation.y = 0.6; } },
    katana() { for (const sg of [-1, 1]) { const k = bx(0.08, 0.08, 3.2, chromeMat, sg * (Wd / 2 + 0.1), top + 0.3, -0.4, g); k.rotation.x = -0.15; bx(0.12, 0.3, 0.12, trim, sg * (Wd / 2 + 0.1), top + 0.3, -1.9, g); } },
    spare() { const s = cy(0.6, 0.6, 0.3, tireMat, 0, ride + 0.6, -L / 2 - 0.1, g); s.rotation.x = Math.PI / 2; },
    crystals() { for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.35 + k * 0.05), lam(0xdff8ff, { transparent: true, opacity: 0.85, shininess: 160 })); c.position.set((k - 1) * 0.6, cabinTop + 0.3, -0.3); g.add(c); } },
    glass() {},
    lightbar() { bx(1.5, 0.3, 0.5, darkMat, 0, cabinTop + 0.15, -0.25, g); const rl = bx(0.7, 0.28, 0.52, glowM(0xff2020), -0.38, cabinTop + 0.16, -0.25, g); const bl = bx(0.7, 0.28, 0.52, glowM(0x2060ff), 0.38, cabinTop + 0.16, -0.25, g); g.userData.lights = [rl, bl]; },
    doors() { for (const sg of [-1, 1]) bx(0.06, 0.5, 1.2, trim, sg * (Wd / 2 + 0.02), ride + 0.3, 0.1, g); },
    ladder() { for (const sg of [-1, 1]) { const r = bx(0.12, 0.12, 4.2, chromeMat, sg * 0.45, cabinTop + 0.3, -0.8, g); } for (let k = 0; k < 6; k++) bx(1.0, 0.08, 0.08, chromeMat, 0, cabinTop + 0.3, 1.0 - k * 0.7, g); bx(Wd, 1.2, L - 1.9, body, 0, ride + 0.9, -0.9, g); },
    siren() { const s = cy(0.3, 0.35, 0.35, glowM(0xff2020), 0, cabinTop + 0.18, 0.6, g); g.userData.lights = [s, s]; },
    busroof() { bx(Wd * 0.8, 0.15, L * 0.9, trim, 0, cabinTop + 0.05, 0, g); bx(1.2, 0.3, 0.1, glowM(0xff2020), 0, cabinTop - 0.3, L / 2 + 0.02, g); for (const sg of [-1, 1]) for (let k = 0; k < 4; k++) bx(0.05, 0.5, 0.7, glassMat, sg * (Wd / 2 + 0.02), cabinTop - 0.6, 1.6 - k * 1.0, g); },
    stacks() { for (const sg of [-1, 1]) cy(0.12, 0.12, 2.2, chromeMat, sg * (Wd / 2 + 0.1), cabinTop + 0.4, L / 2 - 1.6, g); },
    trailer() { bx(Wd + 0.1, 2.3, 4.2, trim, 0, ride + 1.45, -2.6, g); bx(Wd + 0.14, 0.4, 4.24, body, 0, ride + 0.5, -2.6, g); },
    cross() { bx(0.9, 0.3, 0.06, glowM(def.trim), 0, ride + 1.0, -L / 2 - 0.02, g); bx(0.3, 0.9, 0.06, glowM(def.trim), 0, ride + 1.0, -L / 2 - 0.02, g); for (const sg of [-1, 1]) bx(0.06, 0.3, 1.0, glowM(def.trim), sg * (Wd / 2 + 0.02), ride + 1.0, -0.5, g); },
    rollbar() { for (const sg of [-1, 1]) cy(0.1, 0.1, 1.6, chromeMat, sg * 0.8, ride + 1.0, -0.6, g); bx(1.8, 0.1, 0.1, chromeMat, 0, ride + 1.8, -0.6, g); },
    cannon() { const c = cy(0.18, 0.22, 3.2, trim, 0, ride * 0.6 + 1.5, 1.8, g); c.rotation.x = Math.PI / 2; },
    treads() { for (const sg of [-1, 1]) bx(0.6, ride * 1.2, L + 0.4, darkMat, sg * (Wd / 2 + 0.2), ride * 0.6, 0, g); },
    bucket() { const b = bx(Wd + 0.6, 1.0, 0.9, trim, 0, ride * 0.5, L / 2 + 1.2, g); b.rotation.x = -0.3; for (const sg of [-1, 1]) { const arm = bx(0.18, 0.18, 2.4, chromeMat, sg * 0.9, ride + 0.9, L / 2 + 0.2, g); arm.rotation.x = -0.4; } },
    bin() { bx(Wd, 1.6, L - 1.9, trim, 0, ride + 1.1, -0.9, g); },
    jetpack() { for (const sg of [-1, 1]) { const j = cy(0.35, 0.45, 1.4, chromeMat, sg * 0.7, ride + 1.2, -L / 2 - 0.5, g); j.rotation.x = Math.PI / 2; const fl = cn(0.3, 1.0, glowM(0xffa030, 0.9), sg * 0.7, ride + 1.2, -L / 2 - 1.6, g); fl.rotation.x = -Math.PI / 2; } },
    sharkfin() { const fin = cn(0.55, 1.5, trim, 0, cabinTop + 0.4, -0.6, g, 3); fin.rotation.x = -0.5; fin.scale.x = 0.25; },
    teeth() { bx(Wd * 0.8, 0.35, 0.2, whiteMat, 0, ride + 0.25, L / 2 + 0.05, g); for (let k = -2; k <= 2; k++) { const tt = cn(0.12, 0.3, darkMat, k * 0.32, ride + 0.3, L / 2 + 0.17, g, 4); tt.rotation.x = Math.PI; } for (const sg of [-1, 1]) sp(0.18, whiteMat, sg * 0.6, ride + 0.6, L / 2 - 0.3, g); },
    wings() { for (const sg of [-1, 1]) { const wing = bx(1.8, 0.1, 1.4, trim, sg * (Wd / 2 + 0.8), cabinTop + 0.3, -L / 2 + 0.6, g); wing.rotation.z = sg * 0.35; } },
    horns() { for (const sg of [-1, 1]) { const h = cn(0.18, 0.9, trim, sg * 0.55, ride + 0.6, L / 2 + 0.3, g, 6); h.rotation.x = Math.PI / 2.4; } },
    spikes() { for (let k = 0; k < 5; k++) cn(0.2, 0.55, trim, 0, cabinTop + 0.2, 0.4 - k * 0.55, g, 5); },
    dinohead() { bx(1.3, 1.0, 1.2, body, 0, top + 0.6, L / 2 + 0.2, g); bx(1.1, 0.5, 1.3, body, 0, top + 0.25, L / 2 + 1.1, g); bx(1.12, 0.1, 1.2, whiteMat, 0, top + 0.12, L / 2 + 1.1, g); for (const sg of [-1, 1]) sp(0.14, glowM(0xffe14a), sg * 0.45, top + 0.85, L / 2 + 0.75, g); },
    tail() { const tl = cn(0.45, 2.6, body, 0, ride + 0.6, -L / 2 - 1.0, g, 8); tl.rotation.x = -Math.PI / 2 - 0.25; },
    frill() { const f = cy(1.3, 1.3, 0.15, trim, 0, top + 0.8, L / 2 - 0.4, g, 16); f.rotation.x = Math.PI / 2 - 0.4; },
    horns3() { for (const sg of [-1, 1]) { const h = cn(0.16, 1.3, boneMat, sg * 0.55, top + 0.8, L / 2 + 0.4, g, 6); h.rotation.x = Math.PI / 2.2; } const h3 = cn(0.14, 0.7, boneMat, 0, top + 0.25, L / 2 + 0.9, g, 6); h3.rotation.x = Math.PI / 2; },
    sting() { const s = cy(0.12, 0.18, 2.0, trim, 0, cabinTop + 0.9, -L / 2 - 0.3, g); s.rotation.x = -0.6; const tip = cn(0.2, 0.7, trim, 0, cabinTop + 1.9, -L / 2 + 0.3, g); tip.rotation.x = 0.9; },
    pincers() { for (const sg of [-1, 1]) { sp(0.45, trim, sg * 0.8, ride + 0.35, L / 2 + 0.7, g).scale.set(1, 0.6, 1.5); } },
    snout() { bx(1.2, 0.35, 2.2, body, 0, ride + 0.3, L / 2 + 1.6, g); for (let k = 0; k < 4; k++) bx(1.22, 0.12, 0.12, whiteMat, 0, ride + 0.2, L / 2 + 0.8 + k * 0.5, g); },
    ears() { for (const sg of [-1, 1]) { const e = cn(0.3, 0.8, body, sg * 0.6, cabinTop + 0.3, -0.2, g, 4); } },
    spots() { for (let k = 0; k < 8; k++) { const s = sp(0.18, darkMat, ((k % 3) - 1) * 0.6, top + 0.03, 1.6 - Math.floor(k / 3) * 1.2, g); s.scale.y = 0.2; } },
    hood() { const h = sp(1.0, trim, 0, cabinTop - 0.1, -0.2, g); h.scale.set(1.3, 0.9, 0.25); sp(0.5, body, 0, cabinTop + 0.3, L / 2 - 0.2, g); },
    beestripes() { for (let k = 0; k < 3; k++) bx(Wd + 0.04, 0.58, 0.4, darkMat, 0, ride + 0.26, -1.6 + k * 1.1, g); },
    beewings() { for (const sg of [-1, 1]) { const w = sp(0.9, glowM(0xdff8ff, 0.6), sg * 1.3, cabinTop + 0.3, -0.3, g); w.scale.set(1.2, 0.08, 0.6); } },
    skull() { sp(0.62, boneMat, 0, top + 0.45, L / 2 - 0.5, g); bx(0.7, 0.35, 0.5, boneMat, 0, top + 0.05, L / 2 - 0.2, g); for (const sg of [-1, 1]) sp(0.16, darkMat, sg * 0.24, top + 0.55, L / 2 + 0.02, g); },
    bones() { for (const sg of [-1, 1]) { const b = cy(0.09, 0.09, 2.2, boneMat, sg * (Wd / 2 + 0.08), ride + 0.35, -0.2, g); b.rotation.x = Math.PI / 2; } },
    ghost() { const gh = sp(0.8, glowM(0xeafff4, 0.75), 0, cabinTop + 0.5, -0.3, g); cn(0.8, 1.0, glowM(0xeafff4, 0.6), 0, cabinTop - 0.1, -0.3, g, 10).rotation.x = Math.PI; for (const sg of [-1, 1]) sp(0.12, darkMat, sg * 0.25, cabinTop + 0.65, 0.4, g); },
    glow() { const gl = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.12, 6, 24), glowM(def.trim, 0.8)); gl.rotation.x = Math.PI / 2; gl.position.y = 0.15; g.add(gl); },
    dish() { const d = cy(0.9, 0.2, 0.3, whiteMat, 0, cabinTop + 0.9, -1.2, g, 16); d.rotation.x = -0.6; cy(0.06, 0.06, 0.9, chromeMat, 0, cabinTop + 0.4, -1.2, g); },
    solar() { bx(Wd + 0.6, 0.08, 1.8, lam(0x1a2a6a, { shininess: 150 }), 0, cabinTop + 0.2, 0.6, g); },
    dome() { const d = sp(1.1, glowM(0x9dffb0, 0.6), 0, ride + 0.7, 0, g); d.scale.y = 0.7; sp(0.45, lam(0x39ff14), 0, ride + 0.9, 0, g); },
    robothead() { bx(1.2, 0.9, 1.0, chromeMat, 0, cabinTop + 0.45, -0.2, g); for (const sg of [-1, 1]) bx(0.3, 0.18, 0.05, glowM(def.trim), sg * 0.3, cabinTop + 0.55, 0.31, g); },
    antenna() { cy(0.05, 0.05, 1.0, chromeMat, 0, cabinTop + 1.3, -0.2, g); sp(0.15, glowM(0xff3030), 0, cabinTop + 1.85, -0.2, g); },
    zombie() { sp(0.6, lam(0x8bc34a), 0, cabinTop + 0.4, -0.2, g); for (const sg of [-1, 1]) sp(0.13, glowM(0xff2020), sg * 0.22, cabinTop + 0.5, 0.32, g); for (const sg of [-1, 1]) { const arm = bx(0.3, 0.3, 1.6, lam(0x8bc34a), sg * (Wd / 2 + 0.2), ride + 0.7, 1.0, g); } },
    lava() { for (let k = 0; k < 4; k++) { const s = bx(0.25, 0.06, 1.2, glowM(k % 2 ? 0xff5a00 : 0xffc020), ((k % 2) - 0.5) * 1.0, top + 0.03, 1.2 - k * 0.9, g); s.rotation.y = (k - 1.5) * 0.4; } },
    unihorn() { const h = cn(0.2, 1.4, lam(0xffe680, { shininess: 160 }), 0, cabinTop + 0.6, L / 2 - 0.6, g, 8); h.rotation.x = 0.5; },
    rainbow() { const cols = [0xff3b3b, 0xffa020, 0xffee33, 0x33cc55, 0x3399ff, 0xaa44ff]; cols.forEach((c, k) => bx(0.28, 0.05, L * 0.9, glowM(c), (k - 2.5) * 0.3, top + 0.02, 0, g)); },
    mane() { const cols = [0xff66cc, 0xffee33, 0x66ccff]; cols.forEach((c, k) => bx(0.3, 0.6, 0.5, glowM(c), 0, cabinTop + 0.1 - k * 0.05, -0.9 - k * 0.5, g)); },
    shuriken() { const s = bx(1.4, 0.08, 1.4, chromeMat, 0, cabinTop + 0.1, -0.3, g); s.rotation.y = Math.PI / 4; bx(1.4, 0.09, 1.4, chromeMat, 0, cabinTop + 0.1, -0.3, g); },
    ninja() { bx(Wd * 0.8, 0.2, 0.1, glowM(def.trim), 0, cabinTop - 0.35, -0.25 + L * 0.21, g); },
    pirateflag() { cy(0.06, 0.06, 2.4, boneMat, 0, cabinTop + 1.0, -1.4, g); const f = bx(0.05, 1.0, 1.4, darkMat, 0, cabinTop + 1.6, -0.7, g); sp(0.22, boneMat, 0.04, cabinTop + 1.65, -0.7, g); },
    cannons() { for (const sg of [-1, 1]) { const c = cy(0.2, 0.25, 1.2, darkMat, sg * (Wd / 2 + 0.3), ride + 0.5, 0.6, g); c.rotation.z = Math.PI / 2; } },
    web() { const wm = glowM(0xeeeeff); for (let k = 0; k < 4; k++) { const r = bx(0.06, 0.05, L * 0.9, wm, 0, top + 0.03, 0, g); r.rotation.y = k * Math.PI / 4; } for (let k = 1; k <= 2; k++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(k * 0.6, 0.03, 4, 16), wm); ring.rotation.x = Math.PI / 2; ring.position.y = top + 0.03; g.add(ring); } },
    spider() { sp(0.3, darkMat, 0, top + 0.1, -1.4, g); },
    batwings() { for (const sg of [-1, 1]) { const w = bx(2.4, 0.08, 1.6, darkMat, sg * (Wd / 2 + 1.1), cabinTop + 0.2, -0.8, g); w.rotation.z = sg * 0.25; cn(0.4, 0.8, darkMat, sg * (Wd / 2 + 2.1), cabinTop + 0.5, -1.4, g, 3); } },
    batlogo() { bx(1.2, 0.05, 0.5, glowM(def.trim), 0, top + 0.03, 1.0, g); },
    armor() { for (const sg of [-1, 1]) bx(0.3, 0.5, L * 0.7, trim, sg * (Wd / 2 + 0.05), ride + 0.35, 0, g); bx(Wd * 0.6, 0.06, 1.2, trim, 0, top + 0.03, 1.0, g); },
    reactor() { const r = cy(0.3, 0.3, 0.08, glowM(0x9ffcff), 0, top + 0.05, 0.9, g); },
    earwings() { for (const sg of [-1, 1]) { const w = bx(0.08, 0.7, 0.9, glowM(def.trim), sg * (Wd / 2 + 0.05), cabinTop - 0.1, -0.2, g); w.rotation.x = -0.4; } },
    fists() { for (const sg of [-1, 1]) bx(0.8, 0.8, 0.9, body, sg * (Wd / 2 + 0.4), ride + 0.5, L / 2 + 0.3, g); },
    shield() { const s = cy(0.9, 0.9, 0.15, trim, 0, cabinTop + 0.2, -1.2, g, 20); s.rotation.x = Math.PI / 2 - 0.3; const s2 = cy(0.55, 0.55, 0.17, whiteMat, 0, cabinTop + 0.22, -1.18, g, 20); s2.rotation.x = Math.PI / 2 - 0.3; const s3 = cy(0.25, 0.25, 0.19, lam(0x1f4fd0), 0, cabinTop + 0.24, -1.16, g, 5); s3.rotation.x = Math.PI / 2 - 0.3; },
    surfboards() { for (const sg of [-1, 1]) { const b = bx(0.6, 0.12, 3.6, sg < 0 ? whiteMat : lam(0xff5a8a), sg * 0.5, cabinTop + 0.1, -0.9, g); b.rotation.x = 0.05; } },
    rollers() { for (const zz of [L / 2 - 0.4, -L / 2 + 0.2]) { const r = cy(1.0, 1.0, Wd + 0.6, chromeMat, 0, 1.0, zz, g, 20); r.rotation.z = Math.PI / 2; g.userData.rollers = (g.userData.rollers || []).concat([r]); } },
    mixer() { const m = cy(0.9, 1.3, 2.8, trim, 0, ride + 1.7, -0.9, g, 14); m.rotation.x = Math.PI / 2 - 0.35; g.userData.spin = m; },
    crane() { const arm = bx(0.5, 0.5, 5.0, trim, 0, cabinTop + 1.2, -1.2, g); arm.rotation.x = -0.5; cy(0.04, 0.04, 1.6, darkMat, 0, cabinTop + 1.4, -3.4, g); bx(0.4, 0.4, 0.4, chromeMat, 0, cabinTop + 0.5, -3.4, g); },
    icecream() { const c = cn(0.8, 1.4, lam(0xe0a060), 0, cabinTop + 0.7, -0.4, g, 12); sp(0.75, lam(0xfff0f5), 0, cabinTop + 1.6, -0.4, g); sp(0.25, glowM(0xe02020), 0, cabinTop + 2.25, -0.4, g); },
    pizza() { const p = cy(1.5, 1.5, 0.25, lam(0xf0c060), 0, cabinTop + 0.15, -0.3, g, 20); for (let k = 0; k < 5; k++) { const a = k * 1.3; cy(0.22, 0.22, 0.08, glowM(0xd02020), Math.cos(a) * 0.9, cabinTop + 0.3, -0.3 + Math.sin(a) * 0.9, g); } },
    duck() { sp(1.0, body, 0, cabinTop + 0.6, -0.9, g); const beak = cn(0.45, 0.9, trim, 0, cabinTop + 0.6, 0.2, g); beak.rotation.x = Math.PI / 2; for (const sg of [-1, 1]) sp(0.12, darkMat, sg * 0.45, cabinTop + 0.95, -0.3, g); const tl = cn(0.4, 0.9, body, 0, cabinTop + 0.9, -2.0, g); tl.rotation.x = -0.8; },
    laces() { for (let k = 0; k < 4; k++) bx(1.4, 0.08, 0.14, trim, 0, ride + 0.75 + k * 0.02, 0.9 - k * 0.45, g); },
    tank() {},
    pips() { const pm = darkMat; const put = (x, y, z, rx, ry) => { const p = sp(0.22, pm, x, y, z, g); }; [[-0.7, -0.7], [0.7, 0.7]].forEach(([a, b]) => put(a, ride + 1.4 + b, 1.41)); [[-0.7, 0.7], [0.7, -0.7], [0, 0]].forEach(([a, b]) => put(1.41, ride + 1.4 + b, a)); [[-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, 0], [0.7, 0]].forEach(([a, b]) => put(a, cabinTop + 0.01, b)); },
    megabot() { bx(1.6, 1.2, 1.2, trim, 0, cabinTop + 0.6, -0.6, g); for (const sg of [-1, 1]) bx(0.35, 0.2, 0.05, glowM(0x66ff66), sg * 0.4, cabinTop + 0.75, 0.01, g); for (const sg of [-1, 1]) bx(0.5, 1.6, 0.6, body, sg * (Wd / 2 + 0.3), cabinTop - 0.2, -0.4, g); },
  };
  for (const a of acc) { if (A[a]) A[a](); }

  // ---------- wheels: oversized chrome/neon rims ----------
  if (t !== 'roller') {
    const rimCol = has('neon') ? 0x00f0ff : t === 'drag' ? 0xff2fa0 : has('glass') ? 0xbfefff : has('glow') ? def.trim : 0xf0f4fa;
    const rimMat = lam(rimCol, { shininess: 150, specular: 0xffffff });
    const wheels = [];
    const wz = L / 2 - 0.9;
    const nW = t === 'bus' || t === 'semi' ? 3 : 2;
    const zs = nW === 3 ? [wz, -wz * 0.2, -wz - (t === 'semi' ? 2.4 : 0)] : [wz + (t === 'drag' ? 2.2 : 0), -wz - (t === 'drag' ? 0.6 : 0)];
    for (const zz of zs) for (const sx of [-1, 1]) {
      const bgr = t === 'drag' && zz < 0 ? 1.25 : t === 'f1' ? 1.1 : 1;
      const w = new THREE.Group();
      const tire = cy(wheelR * bgr, wheelR * bgr, wheelW * bgr, tireMat, 0, 0, 0, w, 16); tire.rotation.z = Math.PI / 2;
      const rim = cy(wheelR * bgr * 0.62, wheelR * bgr * 0.62, wheelW * bgr + 0.06, rimMat, 0, 0, 0, w, 12); rim.rotation.z = Math.PI / 2;
      bx(wheelW * bgr + 0.1, wheelR * bgr * 1.1, 0.12, chromeMat, 0, 0, 0, w);
      w.position.set(sx * (Wd / 2 + wheelW * bgr * 0.35), wheelR * bgr, zz);
      g.add(w); wheels.push(w);
    }
    g.userData.wheels = wheels;
  } else g.userData.wheels = g.userData.rollers || [];

  // label sprite P1/P2 etc
  if (label) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const cx = c.getContext('2d');
    cx.fillStyle = label.color || '#ffd54a'; cx.beginPath(); if (cx.roundRect) cx.roundRect(4, 4, 120, 56, 16); else cx.rect(4, 4, 120, 56); cx.fill();
    cx.fillStyle = '#111'; cx.font = 'bold 40px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(label.text, 64, 34);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false })); spr.scale.set(3.2, 1.6, 1); spr.position.y = cabinTop + 3.0; g.add(spr); g.userData.tag = spr;
  }
  return g;
}
