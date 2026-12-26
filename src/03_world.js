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
scene.fog = new THREE.Fog(0xf3dcc0, 900, 2400);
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
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshLambertMaterial({ map: floorTex }));
  floor.rotation.x = -Math.PI / 2; room.add(floor);
  const wallMat = new THREE.MeshLambertMaterial({ map: wallTex, side: THREE.BackSide });
  const walls = new THREE.Mesh(new THREE.CylinderGeometry(980, 980, 380, 48, 1, true), wallMat); walls.position.y = 190; room.add(walls);
  const ceil = new THREE.Mesh(new THREE.CircleGeometry(980, 48), new THREE.MeshLambertMaterial({ color: 0xfff6e8 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 380; room.add(ceil);
  // toy blocks, balls, teddy-ish props around the room
  const cols = [0xff3b3b, 0x2f8cff, 0xffd21a, 0x2ecc40, 0xff7a00, 0xb14cff];
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * Math.PI * 2 + rnd() * 0.1, r = 640 + rnd() * 280;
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
  const R = TRACK.radius + HW + 50;
  room.getObjectByName('rug').scale.set(R, R, 1); room.getObjectByName('rug').position.set(TRACK.center.x, 0.03, TRACK.center.z);
  room.getObjectByName('rug2').scale.set(R, R, 1); room.getObjectByName('rug2').position.set(TRACK.center.x, 0.05, TRACK.center.z);
}

function textTex(txt, fg, bg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 112; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 112);
  g.fillStyle = fg; g.font = 'bold 62px "Noto Sans Thai", "Thonburi", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(txt, 256, 60, 496);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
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
    dm.visible = false; // replaced by the multi-lane divider ridges
    trackGroup.add(dm);
    // 6 dedicated lanes: painted lane colour strips + raised plastic divider ridges between lanes
    const laneCols = [0x2f8cff, 0xff3b3b, 0x2ecc40, 0xffd21a, 0xb14cff, 0x00e5ff];
    for (let k = 0; k < NLANES; k++) {
      const c0 = laneCenter(k);
      const stripe = run.map((i) => { const f = F[i]; return [P(f, c0 - 0.35, 0.07), P(f, c0 + 0.35, 0.07)]; });
      trackGroup.add(new THREE.Mesh(openStrip(stripe, 2), new THREE.MeshBasicMaterial({ color: laneCols[k], side: THREE.DoubleSide, transparent: true, opacity: 0.55 })));
    }
    const divMat = new THREE.MeshPhongMaterial({ color: 0xfff200, shininess: 110, specular: 0x888844, side: THREE.DoubleSide });
    const divMat2 = new THREE.MeshPhongMaterial({ color: 0x1f6fff, shininess: 110, specular: 0x444488, side: THREE.DoubleSide });
    for (let k = 1; k < NLANES; k++) {
      const d = -HW + LANE_W * k, mid = k === NLANES / 2;
      const hgt = mid ? 1.5 : 0.85, w2 = mid ? 0.55 : 0.32;
      const ridge = run.map((i) => { const f = F[i]; return [P(f, d - w2, 0), P(f, d - w2, hgt), P(f, d + w2, hgt + 0.08), P(f, d + w2, 0)]; });
      trackGroup.add(new THREE.Mesh(openStrip(ridge, 4), mid ? divMat2 : divMat));
    }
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
  // booster gates: glowing spinning rollers over the lanes that boost at this gate
  const LANE_COLS = [0x2f8cff, 0xff3b3b, 0x2ecc40, 0xffd21a, 0xb14cff, 0x00e5ff];
  TRACK.boosts.forEach((bs, bi) => {
    const f = frameAt(bs);
    const g = new THREE.Group();
    const lanes = (TRACK.boostLanes && TRACK.boostLanes[bi]) || [0, 1, 2, 3, 4, 5];
    const mat = new THREE.MeshPhongMaterial({ color: 0x00e5ff, emissive: 0x0088aa, shininess: 100 });
    for (const sg of [-1, 1]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 10, 8), mat); post.position.set(sg * (HW + 1.2), 4.6, 0); g.add(post); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 3.6, 1.8, 1.6), new THREE.MeshPhongMaterial({ color: 0xfff200, emissive: 0x886600 })); top.position.y = 9.6; g.add(top);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.2), new THREE.MeshBasicMaterial({ map: textTex('⚡ บูสเตอร์', '#fff200', '#1a1a1a'), transparent: true, side: THREE.DoubleSide }));
    sign.position.set(0, 9.6, 0.9); g.add(sign);
    const sign2 = sign.clone(); sign2.position.z = -0.9; sign2.rotation.y = Math.PI; g.add(sign2);
    for (const k of lanes) {
      const cx = laneCenter(k);
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, LANE_W - 1.2, 14), new THREE.MeshPhongMaterial({ color: bi % 2 ? 0x00e5ff : 0x39ff14, emissive: bi % 2 ? 0x006688 : 0x117700 }));
      roller.rotation.z = Math.PI / 2; roller.position.set(cx, 6.6, 0); g.add(roller); boostRollers.push(roller);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(LANE_W - 1.0, 0.12, 8), new THREE.MeshBasicMaterial({ color: bi % 2 ? 0x00e5ff : 0x39ff14, transparent: true, opacity: 0.8 })); pad.position.set(cx, 0.1, 0); g.add(pad);
      for (let q = -1; q <= 1; q++) { const ar = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.4, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); ar.rotation.x = Math.PI / 2; ar.position.set(cx, 0.25, q * 2.6); g.add(ar); }
    }
    q.setFromRotationMatrix(m4.makeBasis(f.B, f.N, f.T)); g.quaternion.copy(q); g.position.copy(f.p);
    trackGroup.add(g);
  });
  // corkscrew tubes: huge translucent glowing tube, wide enough for the 6-lane track and the chase camera
  const TUBE_RX = HW + 7, TUBE_RY = 12, TUBE_CY = 3.2;
  let tubeRun = [];
  const flushTube = () => {
    if (tubeRun.length > 3) {
      const ringMat = new THREE.MeshPhongMaterial({ color: 0x00e5ff, emissive: 0x005577, transparent: true, opacity: 0.3, side: THREE.DoubleSide, shininess: 120 });
      const ringMat2 = new THREE.MeshPhongMaterial({ color: 0xff4fd8, emissive: 0x661144, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
      const shellRows = [];
      tubeRun.forEach((i, k) => {
        const f = F[i]; const c = f.p.clone().addScaledVector(f.N, TUBE_CY);
        const row = [];
        for (let j = 0; j <= 28; j++) { const a = j / 28 * Math.PI * 2; row.push(c.clone().addScaledVector(f.B, Math.cos(a) * TUBE_RX).addScaledVector(f.N, Math.sin(a) * TUBE_RY)); }
        shellRows.push(row);
        if (k % 4 === 0) {
          const curve = new THREE.CatmullRomCurve3(row, true);
          const ring = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.6, 6, true), (k / 4) % 2 ? ringMat2 : new THREE.MeshPhongMaterial({ color: 0xfff200, emissive: 0x665500 }));
          trackGroup.add(ring);
        }
      });
      trackGroup.add(new THREE.Mesh(openStrip(shellRows, 29), ringMat));
    }
    tubeRun = [];
  };
  for (let i = 0; i < M; i++) { if (F[i].kind === 'tube') tubeRun.push(i); else flushTube(); }
  flushTube();
  // start / finish line with รางที่ 1 .. รางที่ 6 labels
  {
    const f = frameAt(0);
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 5), new THREE.MeshBasicMaterial({ map: checkerTex, side: THREE.DoubleSide }));
    fin.position.copy(P(f, 0, 0.1)); q.setFromRotationMatrix(m4.makeBasis(f.B, f.T.clone().negate(), f.N)); fin.quaternion.copy(q);
    trackGroup.add(fin);
    const gate = new THREE.Group();
    for (const sg of [-1, 1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(1.2, 13, 1.2), new THREE.MeshLambertMaterial({ color: sg < 0 ? 0xff3b3b : 0x2f8cff })); post.position.set(sg * (HW + 1.4), 6.5, 0); gate.add(post); }
    const ban = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 4, 3.0, 0.6), new THREE.MeshBasicMaterial({ map: checkerTex })); ban.position.y = 12.4; gate.add(ban);
    q.setFromRotationMatrix(m4.makeBasis(f.B, f.N, f.T)); gate.quaternion.copy(q); gate.position.copy(f.p);
    trackGroup.add(gate);
    // lane labels painted just behind the start line (grid side)
    for (let k = 0; k < NLANES; k++) {
      const fs = frameAt(TRACK.len - 7);
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(LANE_W - 1.2, 3.4), new THREE.MeshBasicMaterial({ map: textTex('รางที่ ' + (k + 1), '#ffffff', '#' + LANE_COLS[k].toString(16).padStart(6, '0')), transparent: true, side: THREE.DoubleSide }));
      lab.position.copy(P(fs, laneCenter(k), 0.12));
      q.setFromRotationMatrix(m4.makeBasis(fs.B, fs.T.clone().negate(), fs.N)); lab.quaternion.copy(q);
      trackGroup.add(lab);
    }
  }
  // split sections: central island sign  ⬅️ รางที่ 1 | รางที่ 6 ➡️  on the tall middle divider, on 2 flat straights
  {
    let placed = 0, lastS = -1e9;
    for (let i = 0; i < M && placed < 2; i += 3) {
      const f = F[i];
      if (f.kind !== 'road' || f.N.y < 0.97 || f.p.y > BASE_Y + 0.6) continue;
      if (f.s - lastS < TRACK.len / 3 || f.s < 30) continue;
      const board = new THREE.Group();
      const panelA = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: textTex('⬅️ รางที่ 1 · 2 · 3 | รางที่ 4 · 5 · 6 ➡️', '#ffffff', '#1f3fa8'), side: THREE.DoubleSide }));
      board.add(panelA);
      const poleL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 0.4), new THREE.MeshLambertMaterial({ color: 0x333333 })); poleL.position.set(0, -2.4, -5); board.add(poleL);
      const poleR = poleL.clone(); poleR.position.z = 5; board.add(poleR);
      board.position.copy(P(f, 0, 4.2));
      q.setFromRotationMatrix(m4.makeBasis(f.B, f.N, f.T)); board.quaternion.copy(q);
      trackGroup.add(board);
      placed++; lastS = f.s;
    }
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
