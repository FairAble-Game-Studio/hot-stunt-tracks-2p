// ===================== HUD PANES & INPUT =====================
const hud = $('hud');
const PINS = []; // per local pane input
function mkPin() { return { left: false, right: false, gas: false, brake: false, nitro: false, kx: 0 }; }
const CAM_NAMES = ['🎥 ไล่ตามหลัง', '🎥 กระโปรงหน้ารถ', '🎥 มุมกว้าง'];

// which car does pane i control
function paneCar(i) {
  if (G.play === 'online') { const c = W.cars.find((x) => x.human === NET.slot); return c || W.cars[0]; }
  if (G.play === '2p') { const c = W.cars.find((x) => x.human === i); return c || W.cars[i]; }
  return W.cars.find((x) => x.human === 0) || W.cars[0];
}
function isLocalCar(c) {
  if (!c) return false;
  if (G.play === 'online') return c.human === NET.slot;
  return c.human >= 0;
}

function paneHTML(i) {
  let h = '<div class="top"><div class="role"></div><div class="spd">0 <small>กม./ชม.</small></div><div class="lap"></div>' +
    '<div class="bar"><i>⚡</i><u><b class="bnit" style="background:#4fc3ff"></b></u></div></div>';
  h += '<div class="camName"></div><div class="toast"></div><div class="cd"></div>';
  h += '<div class="btns">';
  h += '<button class="bt ll" data-a="ll">◀</button><button class="bt rr" data-a="rr">▶</button>';
  h += '<button class="bt thr" data-a="thr">↑<br>เร่ง</button><button class="bt brk" data-a="brk">↓<br>เบรก</button><button class="bt nit" data-a="nit">⚡<br>ไนโตร</button>';
  h += '<button class="bt cam" data-a="cam">🎥 มุมกล้อง</button><button class="bt pau" data-a="pau">⏸</button><button class="bt flp" data-a="flp">🔄 หมุนจอ P2</button>';
  h += '</div><div class="pl">P' + (i + 1) + '</div>';
  return h;
}
function buildPanes() {
  hud.innerHTML = ''; G.panes = []; PINS.length = 0;
  const n = G.play === '2p' ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('div');
    p.className = 'pane' + (i === 1 ? ' p2' : '');
    p.innerHTML = paneHTML(i);
    hud.appendChild(p); G.panes.push(p); PINS.push(mkPin());
    bindPane(p, i);
  }
  layout();
}
function bindHold(el, down, up) {
  let pid = null;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); if (pid !== null) return; pid = e.pointerId; try { el.setPointerCapture(pid); } catch (x) {} el.classList.add('press'); down(); });
  const end = (e) => { if (pid === null || e.pointerId !== pid) return; pid = null; el.classList.remove('press'); if (up) up(); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
}
function bindPane(p, i) {
  const pin = () => PINS[i];
  p.querySelectorAll('.bt').forEach((b) => {
    const a = b.dataset.a;
    if (a === 'thr') bindHold(b, () => { pin().gas = true; }, () => { pin().gas = false; });
    else if (a === 'brk') bindHold(b, () => { pin().brake = true; }, () => { pin().brake = false; });
    else if (a === 'nit') bindHold(b, () => { pin().nitro = true; }, () => { pin().nitro = false; });
    else if (a === 'll') bindHold(b, () => { pin().left = true; }, () => { pin().left = false; });
    else if (a === 'rr') bindHold(b, () => { pin().right = true; }, () => { pin().right = false; });
    else bindHold(b, () => {
      if (a === 'cam') { G.camMode[i] = (G.camMode[i] + 1) % 3; }
      else if (a === 'pau') togglePause();
      else if (a === 'flp') { G.flip = !G.flip; layout(); }
    });
  });
}
const KEY = {};
window.addEventListener('keydown', (e) => {
  KEY[e.code] = true;
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  if (e.code === 'KeyC' && G.state === 'play') G.camMode[0] = (G.camMode[0] + 1) % 3;
  if (e.code === 'KeyV' && G.state === 'play') G.camMode[1] = (G.camMode[1] + 1) % 3;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => { KEY[e.code] = false; });

// returns input per car index
function gatherCarInputs() {
  const out = {};
  const fromPin = (pin, keys) => {
    let steer = (pin.right ? 1 : 0) - (pin.left ? 1 : 0);
    let gas = pin.gas, brake = pin.brake, nitro = pin.nitro;
    if (keys) {
      if (KEY[keys[0]]) steer = -1; if (KEY[keys[1]]) steer = 1;
      if (KEY[keys[2]]) gas = true; if (KEY[keys[3]]) brake = true; if (KEY[keys[4]]) nitro = true;
    }
    if (G.flip && pin === PINS[1]) steer = -steer;
    return { steer, gas, brake, nitro };
  };
  if (G.play === '1p') {
    const c = W.cars.find((x) => x.human === 0);
    out[c.i] = fromPin(PINS[0] || mkPin(), ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);
    if (KEY.KeyA) out[c.i].steer = -1; if (KEY.KeyD) out[c.i].steer = 1; if (KEY.KeyW) out[c.i].gas = true; if (KEY.KeyS) out[c.i].brake = true; if (KEY.ShiftLeft) out[c.i].nitro = true;
  } else if (G.play === '2p') {
    const c1 = W.cars.find((x) => x.human === 0), c2 = W.cars.find((x) => x.human === 1);
    out[c1.i] = fromPin(PINS[0] || mkPin(), ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftRight']);
    out[c2.i] = fromPin(PINS[1] || mkPin(), ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space']);
  } else {
    const mine = fromPin(PINS[0] || mkPin(), ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);
    if (KEY.KeyA) mine.steer = -1; if (KEY.KeyD) mine.steer = 1; if (KEY.KeyW) mine.gas = true;
    if (NET.isHost) {
      const c = W.cars.find((x) => x.human === NET.slot); if (c) out[c.i] = mine;
      for (const k in NETIN) { const slot = +k; if (slot === NET.slot) continue; const rc = W.cars.find((x) => x.human === slot); if (rc) out[rc.i] = NETIN[k]; }
    } else {
      CLIENT_IN = mine;
    }
  }
  return out;
}
let CLIENT_IN = { steer: 0, gas: false, brake: false, nitro: false };

// ---------- toast ----------
const TOASTS = [{ m: '', t: 0 }, { m: '', t: 0 }];
let globalToast = { m: '', t: 0 };
function toast(c, m) {
  if (!c) { globalToast = { m, t: 2.2 }; return; }
  let idx = 0;
  if (G.play === '2p') idx = c.human === 1 ? 1 : 0;
  TOASTS[idx] = { m, t: 2.2 };
}

// ---------- HUD update ----------
function updateHUD(dt) {
  globalToast.t -= dt; TOASTS.forEach((t) => t.t -= dt);
  G.panes.forEach((p, i) => {
    const c = paneCar(i); if (!c) return;
    const q = (s) => p.querySelector(s);
    const who = G.play === '1p' ? CARS[c.def].em + ' ' + CARS[c.def].th : 'P' + ((G.play === 'online' ? NET.slot : i) + 1) + ' ' + CARS[c.def].em + ' ' + CARS[c.def].th;
    q('.role').textContent = who;
    q('.spd').innerHTML = Math.round(c.v * 4.2) + ' <small>กม./ชม.</small>' + (c.boostT > 0 ? ' ⚡' : '') + (c.nitroOn ? ' 🔥' : '');
    q('.lap').textContent = '🏁 รอบ ' + Math.min(LAPS, c.lap + 1) + '/' + LAPS + ' · 🏆 อันดับ ' + c.rank + '/' + W.cars.length;
    q('.bnit').style.width = c.nitro + '%';
    q('.camName').textContent = CAM_NAMES[G.camMode[i]];
    const tt = q('.toast');
    const t = TOASTS[i].t > 0 ? TOASTS[i] : globalToast;
    tt.textContent = t.m; tt.classList.toggle('show', t.t > 0);
    const cd = q('.cd');
    if (W.phase === 'count') { cd.style.display = 'block'; const k = Math.ceil(W.cd - 0.4); cd.textContent = k > 0 ? String(k) : 'GO!'; }
    else if (W.phase === 'race' && W.time < 4.6 && W.cd <= 0.4 && cd.textContent === 'GO!') { setTimeout(() => {}, 0); cd.style.display = W.cd > -0.6 ? 'block' : 'none'; W.cd -= dt; }
    else cd.style.display = 'none';
  });
}

// ---------- layout / cameras ----------
function layout() {
  const w = window.innerWidth, h = window.innerHeight;
  G.W = w; G.H = h;
  document.body.classList.toggle('land', w > h);
  const split = G.play === '2p' && G.state === 'play';
  document.body.classList.toggle('split', split);
  renderer.setSize(w, h, false);
  const rects = [];
  if (split) {
    if (h >= w) { rects.push([0, 0, w, h / 2], [0, h / 2, w, h / 2]); } else { rects.push([0, 0, w / 2, h], [w / 2, 0, w / 2, h]); }
  } else rects.push([0, 0, w, h]);
  G.rects = rects;
  G.panes.forEach((p, i) => {
    const r = rects[i] || rects[0];
    p.style.left = r[0] + 'px'; p.style.top = r[1] + 'px'; p.style.width = r[2] + 'px'; p.style.height = r[3] + 'px';
    p.style.transform = (G.flip && i === 1) ? 'rotate(180deg)' : '';
  });
  cams.forEach((cam, i) => { const r = rects[i] || rects[0]; cam.aspect = r[2] / r[3]; cam.fov = r[2] / r[3] < 0.8 ? 74 : 62; cam.updateProjectionMatrix(); });
}
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', () => setTimeout(layout, 200));

const camPos = [V3(0, 40, -100), V3(0, 40, -100)];
const camUp = [V3(0, 1, 0), V3(0, 1, 0)];
const _cp = { p: V3(0, 0, 0), T: V3(0, 0, 1), N: V3(0, 1, 0), B: V3(1, 0, 0) };
function updateCamera(i, dt) {
  const cam = cams[i];
  if (G.state !== 'play') {
    const t = performance.now() / 1000;
    const c = TRACK.center, R = TRACK.radius;
    cam.position.set(c.x + Math.sin(t * 0.12) * (R + 70), 55 + R * 0.25, c.z + Math.cos(t * 0.12) * (R + 70));
    cam.up.set(0, 1, 0); cam.lookAt(c.x, 8, c.z);
    return;
  }
  const car = paneCar(i); if (!car || !car.pos) return;
  const mode = G.camMode[i];
  const up = car.up, fw = car.fwd;
  let want, look, wantUp;
  if (mode === 1) {
    // hood / bumper
    want = car.pos.clone().addScaledVector(fw, 5.6).addScaledVector(up, 3.1);
    look = car.pos.clone().addScaledVector(fw, 34).addScaledVector(up, 0.6);
    look = car.pos.clone().addScaledVector(fw, 30).addScaledVector(up, 1.0);
    wantUp = up.clone().lerp(V3(0, 1, 0), 0.25).normalize();
    cam.position.copy(want);
  } else if (mode === 2) {
    // wide stunt view
    const c = TRACK.center;
    const dir = car.pos.clone().sub(c); dir.y = 0; if (dir.length() < 1) dir.set(0, 0, 1); dir.normalize();
    want = car.pos.clone().addScaledVector(dir, 48).add(V3(0, 38, 0)).addScaledVector(fw, -18);
    look = car.pos.clone().addScaledVector(fw, 6);
    wantUp = V3(0, 1, 0);
    cam.position.lerp(want, Math.min(1, dt * 2.5));
  } else {
    // chase: sit on the track behind the car so loops and tubes do not put the camera inside the ribbon
    const back = frameAt(car.s - 16, _cp);
    const u = back.N.clone().lerp(V3(0, 1, 0), Math.max(0, back.N.y) * 0.45).normalize();
    want = back.p.clone().addScaledVector(back.B, car.lane * 0.35).addScaledVector(u, 6.2);
    look = car.pos.clone().addScaledVector(fw, 12).addScaledVector(up, 1.5);
    wantUp = up.clone().lerp(V3(0, 1, 0), Math.max(0, up.y) * 0.6).normalize();
    camPos[i].lerp(want, Math.min(1, dt * 6));
    cam.position.copy(camPos[i]);
  }
  camUp[i].lerp(wantUp, Math.min(1, dt * 5)).normalize();
  cam.up.copy(camUp[i]);
  cam.lookAt(look);
  cam.fov = (mode === 1 ? 78 : cam.fov) ;
}
function renderViews() {
  const h = G.H;
  renderer.setScissorTest(true);
  const n = G.state === 'play' ? G.rects.length : 1;
  for (let i = 0; i < n; i++) {
    const r = G.rects[i] || [0, 0, G.W, G.H];
    const y = h - r[1] - r[3];
    renderer.setViewport(r[0], y, r[2], r[3]);
    renderer.setScissor(r[0], y, r[2], r[3]);
    renderer.clear();
    renderer.render(scene, cams[i]);
  }
  renderer.setScissorTest(false);
}
