
// ===================== FLOW & MAIN LOOP =====================
let menuCar = null, menuCarDef = -1;
function clearRaceCars() { for (const c of W.cars) if (c.mesh) scene.remove(c.mesh); W.cars = []; }
function previewTrack() { buildTrackData(S.track); buildTrackMeshes(); }
function showMenuCar() {
  if (menuCar) { scene.remove(menuCar); menuCar = null; }
  menuCar = buildCar(CARS[S.car], null); scene.add(menuCar); menuCarDef = S.car;
  const f = frameAt(4);
  menuCar.position.copy(f.p).addScaledVector(f.N, 0.05);
  menuCar.quaternion.setFromRotationMatrix(_m4.makeBasis(f.B, f.N, f.T));
}
function humansFor(play, cfg) {
  if (play === '1p') return [{ i: 0, slot: 0, car: S.car }];
  if (play === '2p') return [{ i: 0, slot: 0, car: S.car }, { i: 1, slot: 1, car: S.car2 === S.car ? (S.car + 1) % CARS.length : S.car2 }];
  const ros = (NET.ros.length ? NET.ros : [{ slot: 0, car: S.car }]).slice().sort((a, b) => a.slot - b.slot);
  return ros.map((r, k) => ({ i: k, slot: r.slot, car: clamp(r.car | 0, 0, CARS.length - 1) }));
}
function startGame(play, opt) {
  opt = opt || {};
  G.play = play; G.state = 'play'; G.paused = false; G.flip = false; G.camMode = [0, 0]; G.builder = false;
  if (menuCar) { scene.remove(menuCar); menuCar = null; }
  hide('menu'); hide('endOv'); hide('pauseOv'); hide('buildOv');
  clearRaceCars();
  for (const k in NETIN) delete NETIN[k];
  resetRace(S.track, humansFor(play, opt.cfg));
  buildPanes();
  { const pc = paneCar(0); camPos[0].copy(pc.mesh.position).addScaledVector(pc.fwd, -15).addScaledVector(pc.up, 7); camPos[1].copy(camPos[0]); }
  camUp[0].set(0, 1, 0); camUp[1].set(0, 1, 0);
  TOASTS[0] = { m: '', t: 0 }; TOASTS[1] = { m: '', t: 0 };
  G.tut = !!opt.tut;
  if (G.tut) tutStart(); else tutEnd();
  SFX.engine(0, true);
  layout();
}
function goMenu() {
  G.state = 'menu'; G.paused = false; tutEnd();
  hide('pauseOv'); hide('endOv'); hide('lobby'); hide('buildOv'); G.builder = false;
  hud.innerHTML = ''; G.panes = [];
  document.body.classList.remove('split');
  SFX.engine(0, false);
  clearRaceCars();
  previewTrack();
  show('menu'); showMenuCar(); renderMenu(); layout();
}
function togglePause() {
  if (G.state !== 'play' || W.over) return;
  G.paused = !G.paused;
  if (G.paused) { const c = paneCar(0); $('pInfo').textContent = CARS[c.def].em + ' ' + CARS[c.def].th + ' · 🏆 อันดับ ' + c.rank + '/' + W.cars.length; show('pauseOv'); } else hide('pauseOv');
}
function showEnd() {
  const order = W.cars.slice().sort((a, b) => a.rank - b.rank);
  const me = paneCar(0);
  const won = me.rank === 1;
  $('endTitle').textContent = won ? '🏆 ชนะเลิศ! อันดับ 1' : '🏁 จบการแข่ง · อันดับ ' + me.rank;
  $('endInfo').innerHTML = order.map((c) => '<div>' + ['🥇', '🥈', '🥉'][c.rank - 1] + ' ' + c.rank + '. ' + (c.human >= 0 ? '<b>P' + (c.human + 1) + '</b> ' : '🤖 ') + CARS[c.def].em + ' ' + CARS[c.def].th + (c.finished ? '' : ' (รอบ ' + Math.min(LAPS, c.lap + 1) + ')') + '</div>').join('');
  $('endInfo').classList.add('ros');
  if (G.play === 'online' && !NET.isHost) $('endAgain').textContent = '🏠 กลับห้องรอหัวหน้าห้อง';
  else $('endAgain').textContent = '🔁 แข่งอีกครั้ง';
  setTimeout(() => { if (W.over) show('endOv'); }, 800);
}

// ---------- tutorial ----------
const TUT = [
  ['กด <b>↑ เร่ง</b> ค้างไว้ ให้รถออกตัว!', () => { const c = paneCar(0); return c.v > 12 && W.phase === 'race'; }],
  ['เก่งมาก! กด <b>◀ ▶ ซ้าย / ขวา</b> เปลี่ยนเลน', () => tutSteer],
  ['⚡ กด <b>ไนโตร</b> เพื่อพุ่งเร็ว!', () => tutNitro],
  ['🔄 ขับผ่าน <b>ลูปตีลังกา</b> หรือ 🌀 ท่อหมุน ให้ได้!', () => { const c = paneCar(0); return c.loops > 0 || c.lastKind === 'tube' || tutT > 40; }],
  ['🎥 ลองกด <b>มุมกล้อง</b> แล้วแข่งให้ครบ ' + LAPS + ' รอบ!', () => G.camMode[0] !== 0 || paneCar(0).lap > 0],
];
let tutStep = -1, tutT = 0, tutSteer = false, tutNitro = false, tutLane0 = null;
function tutStart() { tutStep = 0; tutT = 0; tutSteer = false; tutNitro = false; tutLane0 = null; $('tutBox').style.display = 'block'; tutShow(); }
function tutShow() { if (tutStep >= 0) $('tutBox').innerHTML = '🎓 ' + (tutStep + 1) + '/' + TUT.length + ' · ' + TUT[tutStep][0]; }
function tutEnd() { tutStep = -1; $('tutBox').style.display = 'none'; G.tut = false; }
function tutTick(dt) {
  if (tutStep < 0) return; tutT += dt;
  const c = paneCar(0);
  if (tutLane0 == null) tutLane0 = c.laneT; if (Math.abs(c.laneT - tutLane0) > 0.8) tutSteer = true;
  if (c.nitroOn) tutNitro = true;
  if (TUT[tutStep][1]()) { tutStep++; SFX.lap(); if (tutStep >= TUT.length) { $('tutBox').innerHTML = '🎉 เก่งมาก! พร้อมเป็นแชมป์รถแข่งฮอตวิลล์แล้ว!'; setTimeout(tutEnd, 2500); tutStep = -2; } else tutShow(); }
}

// ---------- loop ----------
let last = performance.now(), endCheck = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.25, (now - last) / 1000); // keep real-time speed on slow / software-GL devices last = now;
  if (G.state === 'play') {
    if (!G.paused) {
      if (isAuthority()) simStep(dt);
      else { gatherCarInputs(); clientInterp(dt); boostRollers.forEach((r) => r.rotation.x += dt * 12); }
      placeCars(dt);
      tutTick(dt);
      // safety: end race if a human finished and time passed
      if (isAuthority() && !W.over && W.results.some((i) => W.cars[i].human >= 0)) { endCheck += dt; if (endCheck > 25) { W.over = true; W.phase = 'done'; showEnd(); if (G.play === 'online' && NET.isHost) netSend({ t: 'end' }); } } else endCheck = 0;
      const me = paneCar(0); if (me) SFX.engine(me.v, true);
    }
    netTick(dt);
    updateHUD(dt);
  } else {
    carThumbStep();
    if (!G.builder && menuCar) { for (const w of menuCar.userData.wheels) w.rotation.x += dt * 2; }
  }
  const n = G.state === 'play' ? G.rects.length : 1;
  if (G.state !== 'play') { G.rects = [[0, 0, G.W, G.H]]; }
  for (let i = 0; i < n; i++) updateCamera(i, dt);
  renderViews();
}

// ---------- boot ----------
layout();
previewTrack();
showMenuCar();
renderMenu();
requestAnimationFrame(frame);
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
if (location.protocol !== 'file:') { $('mf').href = 'manifest.json'; if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {}); } else $('mf').remove();
bootRejoin();

// debug/test API
window.__C = { G, W, S, NET, TRACK, CARS, TRACKS, PIECES, PINS, startGame, openBuilder, frameAt, paneCar, buildCar, scene, renderer, get CAR_THUMBS() { return CAR_THUMBS; }, laneCenter, laneIndex, NLANES, HW, LANE_W };
</script>
</body>
</html>
