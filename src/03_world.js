// ===================== RENDERER / PLAYROOM / TRACK MESHES =====================
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.autoClear = false;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const cams = [new THREE.PerspectiveCamera(64, 1, 0.3, 3000), new THREE.PerspectiveCamera(64, 1, 0.3, 3000)];
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a6a4a, 1.05); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4e0, 1.5); sun.position.set(120, 260, 80); scene.add(sun);
const fill = new THREE.DirectionalLight(0xc8e0ff, 0.5); fill.position.set(-150, 120, -100); scene.add(fill);
scene.fog = new THREE.Fog(0xf3dcc0, 500, 1400);
scene.background = new THREE.Color(0xf6e2c8);

function canvasTex(w, h, draw, rx, ry) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx || 1, ry || 1); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const floorTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#d9a066'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#cf9458' : '#e0aa72'; g.fillRect(0, i * 32, w, 32); g.fillStyle = '#b87a42'; g.fillRect(0, i * 32, w, 2); }
  for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(120,70,30,' + (Math.random() * 0.12) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 1); }
}, 30, 30);
const wallTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#8fd3ff'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { if (((x + y) / 64) % 2 === 0) g.fillRect(x, y, 64, 64); }
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, w, h);
}, 24, 3);
const checkerTex = canvasTex(128, 32, (g, w, h) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 16, y * 16, 16, 16); } });

const room = new THREE.Group(); scene.add(room);
function buildRoom() {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshLambertMaterial({ map: floorTex }));
  floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallMat = new THREE.MeshLambertMaterial({ map: wallTex, side: THREE.BackSide });
  const walls = new THREE.Mesh(new THREE.CylinderGeometry(620, 620, 260, 40, 1, true), wallMat); walls.position.y = 130; room.add(walls);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(620, 40), new THREE.MeshLambertMaterial({ color: 0xfff6e8 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 260; room.add(ceil);
  // toy blocks, balls, teddy-ish props around the room
  const cols = [0xff3b3b, 0x2f8cff, 0xffd21a, 0x2ecc40, 0xff7a00, 0xb14cff];
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * Math.PI * 2 + rnd() * 0.1, r = 330 + rnd() * 230;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, c = cols[i % cols.length];
    const k = i % 3;
    let m;
    if (k === 0) { const s = 10 + rnd() * 12; m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, s / 2, z); m.rotation.y = rnd() * 3; }
    else if (k === 1) { const s = 8 + rnd() * 8; m = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), new THREE.MeshPhongMaterial({ color: c, shininess: 60 })); m.position.set(x, s, z); }
    else { const s = 7 + rnd() * 6; m = new THREE.Mesh(new THREE.CylinderGeometry(s, s, s * 2.2, 14), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, s * 1.1, z); }
    room.add(m);
  }
  // rug under the track area
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshLambertMaterial({ color: 0x3f7fd6 })); rug.rotation.x = -Math.PI / 2; rug.position.y = 0.03; rug.name = 'rug'; room.add(rug);
  const rug2 = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshLambertMaterial({ color: 0xffd21a })); rug2.rotation.x = -Math.PI / 2; rug2.position.y = 0.05; rug2.name = 'rug2'; room.add(rug2);
}
buildRoom();
function fitRug() {
  const R = TRACK.radius + 40;
  room.getObjectByName('rug').scale.set(R, R, 1); room.getObjectByName('rug').position.set(TRACK.center.x, 0.03, TRACK.center.z);
  room.getObjectByName('rug2').scale.set(R, R, 1); room.getObjectByName('rug2').position.set(TRACK.center.x, 0.05, TRACK.center.z);
}

// ---------- track mesh ----------
const trackGroup = new THREE.Group(); scene.add(trackGroup);
const ORANGE = 0xff6a00, ORANGE_D = 0xe2540a;
function disposeGroup(g) { while (g.children.length) { const o = g.children.pop(); if (o.geometry) o.geometry.dispose(); if (o.children) disposeGroup(o); } }
function stripGeo(rows, cols) {
  // rows: array of arrays of Vector3 (cols each)
  const pos = [], idx = [], uv = [];
  rows.forEach((r, i) => r.forEach((p, j) => { pos.push(p.x, p.y, p.z); uv.push(j / (cols - 1), i * 0.25); }));
  for (let i = 0; i < rows.length; i++) {
    const i2 = (i + 1) % rows.length;
    for (let j = 0; j < cols - 1; j++) {
      const a = i * cols + j, b = i * cols + j + 1, c = i2 * cols + j, d = i2 * cols + j + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const boostRollers = [];
function buildTrackMeshes() {
  disposeGroup(trackGroup); boostRollers.length = 0;
  const F = TRACK.frames, M = F.length;
  const deck = [], under = [], railL = [], railR = [], stripe = [];
  const P = (f, lat, up) => f.p.clone().addScaledVector(f.B, lat).addScaledVector(f.N, up);
  const solid = [];
  for (let i = 0; i < M; i++) {
    const f = F[i];
    if (f.gap) { solid.push(false); deck.push(null); continue; }
    solid.push(true);
    deck.push([P(f, -HW, 0), P(f, -HW * 0.5, 0.05), P(f, HW * 0.5, 0.05), P(f, HW, 0)]);
    under.push([P(f, HW, -0.7), P(f, -HW, -0.7)]);
  }
  // build deck in contiguous non-gap runs (closed)
  function runsOf() {
    const runs = []; let cur = null;
    for (let i = 0; i < M; i++) { if (solid[i]) { if (!cur) { cur = []; runs.push(cur); } cur.push(i); } else cur = null; }
    if (runs.length > 1 && solid[0] && solid[M - 1]) { const last = runs.pop(); runs[0] = last.concat(runs[0]); }
    return runs;
  }
  const runs = runsOf();
  const deckMat = new THREE.MeshPhongMaterial({ color: ORANGE, shininess: 70, specular: 0x553311, side: THREE.DoubleSide });
  const railMat = new THREE.MeshPhongMaterial({ color: 0xff8c1a, shininess: 90, specular: 0x664422, side: THREE.DoubleSide });
  const underMat = new THREE.MeshLambertMaterial({ color: ORANGE_D, side: THREE.DoubleSide });
  for (const run of runs) {
    if (run.length < 2) continue;
    const rows = run.map((i) => { const f = F[i]; return [P(f, -HW, 0), P(f, -HW * 0.5, 0.04), P(f, HW * 0.5, 0.04), P(f, HW, 0)]; });
    // open strip (not closed) — build manually
    trackGroup.add(new THREE.Mesh(openStrip(rows, 4), deckMat));
    const un = run.map((i) => { const f = F[i]; return [P(f, HW + 0.5, -0.1), P(f, HW + 0.5, -0.8), P(f, -HW - 0.5, -0.8), P(f, -HW - 0.5, -0.1)]; });
    trackGroup.add(new THREE.Mesh(openStrip(un, 4), underMat));
    for (const sg of [-1, 1]) {
      const rail = run.map((i) => { const f = F[i]; const a = sg * HW, b = sg * (HW + 0.55); return [P(f, a, 0), P(f, a, 1.25), P(f, b, 1.35), P(f, b, 1.25), P(f, b, -0.8)]; });
      trackGroup.add(new THREE.Mesh(openStrip(rail, 5), railMat));
    }
    // center dashed line
    const dash = run.map((i) => { const f = F[i]; return [P(f, -0.18, 0.08), P(f, 0.18, 0.08)]; });
    const dm = new THREE.Mesh(openStrip(dash, 2), new THREE.MeshBasicMaterial({ color: 0xffe0a0, side: THREE.DoubleSide }));
    trackGroup.add(dm);
  }
  // connector clips (blue / yellow) every ~14 frames, support pillars
  const clipGeo = new THREE.BoxGeometry(1.4, 1.0, 2.2);
  const clipMats = [new THREE.MeshPhongMaterial({ color: 0x1f6fff, shininess: 80 }), new THREE.MeshPhongMaterial({ color: 0xffd21a, shininess: 80 })];
  const pillarCols = [0x2f8cff, 0xffd21a, 0x2ecc40, 0xff3b3b, 0xb14cff];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V3(1, 1, 1);
  let pc = 0;
  for (let i = 0; i < M; i += 12) {
    const f = F[i]; if (f.gap) continue;
    for (const sg of [-1, 1]) {
      const clip = new THREE.Mesh(clipGeo, clipMats[(pc + (sg > 0 ? 1 : 0)) % 2]);
      clip.position.copy(P(f, sg * (HW + 0.3), 0.2));
      q.setFromRotationMatrix(m4.makeBasis(f.B, f.N, f.T)); clip.quaternion.copy(q);
      trackGroup.add(clip);
    }
    pc++;
    // pillar if elevated or every other
    const base = P(f, 0, -0.8);
    const hgt = base.y;
    if (hgt > 0.6 && f.N.y > 0.2 && (i % 24 === 0 || hgt > 4)) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, hgt, 10), new THREE.MeshPhongMaterial({ color: pillarCols[pc % pillarCols.length], shininess: 60 }));
      pil.position.set(base.x, hgt / 2, base.z); trackGroup.add(pil);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.5, 12), new THREE.MeshLambertMaterial({ color: 0x333333 })); foot.position.set(base.x, 0.25, base.z); trackGroup.add(foot);
    }
  }
  // loop supports: for loop frames near top, nothing extra
  // booster gates
  for (const bs of TRACK.boosts) {
    const f = frameAt(bs);
    const g = new THREE.Group();
    const mat = new THREE.MeshPhongMaterial({ color: 0x00e5ff, emissive: 0x0088aa, shininess: 100 });
    for (const sg of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 7, 8), mat); post.position.set(sg * (HW + 0.8), 3.2, 0); g.add(post); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 2.4, 1.2, 1.4), new THREE.MeshPhongMaterial({ color: 0xfff200, emissive: 0x886600 })); top.position.y = 6.8; g.add(top);
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, HW * 2, 12), new THREE.MeshPhongMaterial({ color: 0x39ff14, emissive: 0x117700 }));
    roller.rotation.z = Math.PI / 2; roller.position.y = 5.2; g.add(roller); boostRollers.push(roller);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 - 0.4, 0.12, 6), new THREE.MeshBasicMaterial({ color: 0x39ff14, transparent: true, opacity: 0.75 })); pad.position.y = 0.1; g.add(pad);
    // arrows
    for (let k = -1; k <= 1; k++) { const ar = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.2, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); ar.rotation.x = Math.PI / 2; ar.position.set(k * 2.6, 0.25, 0); g.add(ar); }
    q.setFromRotationMatrix(m4.makeBasis(f.B, f.N, f.T)); g.quaternion.copy(q); g.position.copy(f.p);
    trackGroup.add(g);
  }
  // corkscrew tubes: translucent glowing rings around tube frames
  let tubeRun = [];
  const flushTube = () => {
    if (tubeRun.length > 3) {
      const ringMat = new THREE.MeshPhongMaterial({ color: 0x00e5ff, emissive: 0x005577, transparent: true, opacity: 0.38, side: THREE.DoubleSide, shininess: 120 });
      const ringMat2 = new THREE.MeshPhongMaterial({ color: 0xff4fd8, emissive: 0x661144, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
      const shellRows = [];
      tubeRun.forEach((i, k) => {
        const f = F[i]; const c = f.p.clone().addScaledVector(f.N, 1.2);
        const row = [];
        for (let j = 0; j <= 18; j++) { const a = j / 18 * Math.PI * 2; row.push(c.clone().addScaledVector(f.B, Math.cos(a) * 6.4).addScaledVector(f.N, Math.sin(a) * 6.4)); }
        shellRows.push(row);
        if (k % 4 === 0) {
          const pts = row;
          const curve = new THREE.CatmullRomCurve3(pts, true);
          const ring = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.38, 6, true), (k / 4) % 2 ? ringMat2 : new THREE.MeshPhongMaterial({ color: 0xfff200, emissive: 0x665500 }));
          trackGroup.add(ring);
        }
      });
      trackGroup.add(new THREE.Mesh(openStrip(shellRows, 19), ringMat));
    }
    tubeRun = [];
  };
  for (let i = 0; i < M; i++) { if (F[i].kind === 'tube') tubeRun.push(i); else flushTube(); }
  flushTube();
  // start / finish line
  {
    const f = frameAt(0);
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 4), new THREE.MeshBasicMaterial({ map: checkerTex, side: THREE.DoubleSide }));
    fin.position.copy(P(f, 0, 0.1)); q.setFromRotationMatrix(m4.makeBasis(f.B, f.T, f.N)); fin.quaternion.copy(q);
    trackGroup.add(fin);
    const gate = new THREE.Group();
    for (const sg of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9, 0.8), new THREE.MeshLambertMaterial({ color: sg < 0 ? 0xff3b3b : 0x2f8cff })); post.position.set(sg * (HW + 1), 4.5, 0); gate.add(post); }
    const ban = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 3, 2.2, 0.5), new THREE.MeshBasicMaterial({ map: checkerTex })); ban.position.y = 8.6; gate.add(ban);
    q.setFromRotationMatrix(m4.makeBasis(f.B, f.N, f.T)); gate.quaternion.copy(q); gate.position.copy(f.p);
    trackGroup.add(gate);
  }
  // jump landing arrows
  fitRug();
}
function openStrip(rows, cols) {
  const pos = [], idx = [], uv = [];
  rows.forEach((r, i) => r.forEach((p, j) => { pos.push(p.x, p.y, p.z); uv.push(j / (cols - 1), i * 0.2); }));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cols - 1; j++) {
    const a = i * cols + j, b = i * cols + j + 1, c = (i + 1) * cols + j, d = (i + 1) * cols + j + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
