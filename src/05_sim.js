// ===================== RACE SIMULATION =====================
const W = { cars: [], time: 0, cd: 3.2, phase: 'count', over: false, results: [], trackIdx: 0, maxLoopY: 0, events: [] };
const BASE_SPEED = 23;   // was 34: slower, controllable pace for young players
function isAuthority() { return !(G.play === 'online' && !NET.isHost); }

function carLabel(c) {
  if (c.human === 0 && G.play !== '1p') return { text: 'P1', color: '#4fc3ff' };
  if (c.human === 1 && G.play === '2p') return { text: 'P2', color: '#ff8a80' };
  if (c.human >= 0 && G.play === 'online') return { text: 'P' + (c.human + 1), color: ['#4fc3ff', '#ff8a80', '#9dff7a', '#ffd54a'][c.human % 4] };
  if (c.human === 0) return { text: 'P1', color: '#4fc3ff' };
  return null;
}

function resetRace(trackIdx, humans) {
  // humans: array of {slot, car}
  buildTrackData(trackIdx);
  buildTrackMeshes();
  for (const c of W.cars) if (c.mesh) scene.remove(c.mesh);
  W.cars = []; W.time = 0; W.cd = 3.4; W.phase = 'count'; W.over = false; W.results = []; W.trackIdx = trackIdx; W.maxLoopY = 0;
  const n = 6;
  const used = humans.map((h) => h.car);
  let ai = 0;
  for (let i = 0; i < n; i++) {
    let def, human = -1;
    const h = humans.find((x) => x.i === i);
    if (h) { def = h.car; human = h.slot; }
    else { do { def = (i * 3 + 2 + ai) % CARS.length; ai++; } while (used.includes(def) && ai < 20); used.push(def); }
    const row = Math.floor(i / NLANES);
    const c = { i, def, human, s: -10 - (1 - row) * 11, lane: laneCenter(i % NLANES), laneT: laneCenter(i % NLANES), homeLane: i % NLANES, v: 0, lap: 0, finished: false, finT: 0, boostT: 0, nitro: 100, nitroOn: false, air: false, airT: 0, airDur: 0, airFrom: 0, airTo: 0, airH: 0, lastKind: 'road', hitBoost: 0, loops: 0, inLoop: false, upside: false, aiLaneT: 0, aiSeed: rnd() * 10, rank: i + 1, input: { steer: 0, gas: false, brake: false, nitro: false }, mesh: null, y: 0, jumps: 0, tubeT: 0 };
    c.mesh = buildCar(CARS[def], carLabel(c));
    scene.add(c.mesh);
    W.cars.push(c);
  }
  placeCars(0);
}

function progress(c) { return c.lap * TRACK.len + c.s; }

function findGapEnd(s) {
  const F = TRACK.frames, M = F.length;
  let f = frameAt(s);
  let i = f.idx;
  for (let k = 0; k < M; k++) { const j = (i + k) % M; if (F[j].kind !== 'air') return F[j].s; }
  return s + 30;
}

function stepCar(c, dt, ctrl) {
  const racing = W.phase === 'race' || (W.phase === 'done');
  const D = CARS[c.def];
  if (!racing) { c.v = 0; return; }
  if (c.finished) {
    // after the finish: gently coast to a full stop
    c.v = Math.max(0, c.v - 10 * dt);
    if (c.v < 0.1) c.v = 0;
  } else if (c.human < 0) {
    // AI rivals drive themselves at a kid-friendly pace (80%..92% of base speed)
    let target = BASE_SPEED * (0.86 + 0.06 * Math.sin(W.time * 0.3 + c.aiSeed)) * (c.rank === 1 && W.time > 10 ? 0.97 : 1.0);
    if (c.boostT > 0) { target *= 1.2; c.boostT -= dt; }
    c.nitroOn = false;
    c.nitro = Math.min(100, c.nitro + 7 * dt);
    const acc = (target > c.v ? 12 : 26) * D.accel;
    c.v += clamp(target - c.v, -acc * dt, acc * dt);
  } else {
    // human player: the car only moves while the player holds gas / nitro (never drives by itself)
    const gas = !!ctrl.gas, brake = !!ctrl.brake;
    const nitro = !!ctrl.nitro && c.nitro > 1 && !brake;
    const top = BASE_SPEED * D.speed;
    let target = (gas || nitro) ? top : 0;
    if (brake) target = 0;
    if (c.boostT > 0) {
      // booster push only carries a car that is already rolling (a parked car is never launched)
      if (!brake && c.v > 3) { target = Math.max(target, top * 1.12); target *= 1.18; }
      c.boostT -= dt;
    }
    c.nitroOn = false;
    if (nitro) { target *= 1.18; c.nitro = Math.max(0, c.nitro - 38 * dt); c.nitroOn = true; }
    else c.nitro = Math.min(100, c.nitro + 7 * dt);
    let acc;
    if (target > c.v) acc = 12 * D.accel;          // smooth build-up
    else if (brake) acc = 38 * D.accel;             // crisp braking to a full stop
    else acc = 14;                                  // natural rolling coast down to 0
    c.v += clamp(target - c.v, -acc * dt, acc * dt);
    if (target === 0 && c.v < 0.1) c.v = 0;
    if (c.v < 0) c.v = 0;
  }
  // mid-air over a jump gap: keep enough forward speed to finish the jump arc instead of freezing in the air
  if (c.air && c.v < 14) c.v = 14;
  // steering
  let steer = ctrl.steer || 0;
  if (c.human < 0) {
    c.aiLaneT -= dt;
    if (c.aiLaneT <= 0) { c.aiLaneT = 1.5 + rnd() * 2.5; c.laneT = laneCenter(Math.random() < 0.65 ? c.homeLane : Math.floor(rnd() * NLANES)); }
    // seek boost pads
    for (const b of TRACK.boosts) { let d = b - c.s; if (d < -TRACK.len / 2) d += TRACK.len; if (d > 0 && d < 70) { const ls = boostLanesOf(b); if (!ls.includes(laneIndex(c.laneT))) { let bk = ls[0]; for (const q of ls) if (Math.abs(laneCenter(q) - c.lane) < Math.abs(laneCenter(bk) - c.lane)) bk = q; c.laneT = laneCenter(bk); } } }
  } else {
    c.laneT = clamp(c.laneT + steer * 15 * dt, -LANE_MAX, LANE_MAX);
  }
  c.lane = lerp(c.lane, c.laneT, Math.min(1, dt * (c.human < 0 ? 2 : 9)));
  const prevS = c.s;
  c.s += c.v * dt;
  if (c.s >= TRACK.len) { c.s -= TRACK.len; if (c.lap >= 0) { c.lap++; if (c.lap >= LAPS && !c.finished) finishCar(c); else if (isLocalCar(c)) { SFX.lap(); toast(c, '🏁 รอบ ' + Math.min(c.lap + 1, LAPS) + '/' + LAPS); } } }
  // boost pads
  const f = frameAt(c.s);
  for (const b of TRACK.boosts) {
    let d = Math.abs(c.s - b); d = Math.min(d, TRACK.len - d);
    if (d < 4.5 && boostLanesOf(b).includes(laneIndex(c.lane)) && c.hitBoost <= 0 && c.v > 3) { c.boostT = 1.8; c.hitBoost = 2.5; if (isLocalCar(c)) { SFX.boost(); toast(c, '⚡ บูสต์สปีด!'); } }
  }
  c.hitBoost -= dt;
  // loop / tube sounds
  if (f.kind === 'loop' && !c.inLoop) { c.inLoop = true; c.loops++; if (isLocalCar(c)) SFX.whoosh(); }
  if (f.kind !== 'loop') c.inLoop = false;
  if (f.kind === 'tube' && c.lastKind !== 'tube' && isLocalCar(c)) SFX.tube();
  // jump
  if (!c.air && f.kind === 'air') {
    c.air = true; c.airFrom = c.s; c.airTo = findGapEnd(c.s); let gap = c.airTo - c.airFrom; if (gap < 0) gap += TRACK.len;
    c.airGap = gap; c.airDur = Math.max(0.4, gap / Math.max(12, c.v)); c.airT = 0; c.jumps++;
    if (isLocalCar(c)) SFX.jump();
  }
  if (c.air) {
    c.airT += dt;
    const u = clamp((() => { let d = c.s - c.airFrom; if (d < 0) d += TRACK.len; return d / c.airGap; })(), 0, 1);
    c.airH = Math.sin(Math.PI * u) * 5.5;
    if (u >= 0.999 || f.kind !== 'air' && c.airT > 0.2) { c.air = false; c.airH = 0; c.boostT = Math.max(c.boostT, 1.0); if (isLocalCar(c)) { SFX.land(); toast(c, '🚀 ลงจอดสวย! บูสต์!'); } }
  }
  c.lastKind = f.kind;
  c.upside = f.N.y < -0.2 && !c.air;
  if (f.kind === 'loop') W.maxLoopY = Math.max(W.maxLoopY, f.p.y);
}
function boostLane(b) { return laneCenter(boostLanesOf(b)[0]); }
function boostIndex(b) { return TRACK.boosts.indexOf(b); }
function boostLanesOf(b) { const k = TRACK.boosts.indexOf(b); return (TRACK.boostLanes && TRACK.boostLanes[k]) || [0, 1, 2, 3, 4, 5]; }

function finishCar(c) {
  c.finished = true; c.finT = W.time;
  W.results.push(c.i);
  if (isLocalCar(c)) { SFX.finish(); }
  if (!W.over && W.results.some((i) => W.cars[i].human >= 0)) { /* keep racing until local humans finish or all */ }
  const humans = W.cars.filter((x) => x.human >= 0);
  if (humans.length && humans.every((x) => x.finished)) { W.over = true; W.phase = 'done'; setTimeout(() => showEnd(), 900); if (G.play === 'online' && NET.isHost) netSend({ t: 'end' }); }
}

function updateRanks() {
  const order = W.cars.slice().sort((a, b) => { if (a.finished && b.finished) return a.finT - b.finT; if (a.finished) return -1; if (b.finished) return 1; return progress(b) - progress(a); });
  order.forEach((c, k) => c.rank = k + 1);
}

// car-car separation
function separate() {
  for (let i = 0; i < W.cars.length; i++) for (let j = i + 1; j < W.cars.length; j++) {
    const a = W.cars[i], b = W.cars[j];
    let ds = a.s - b.s; if (ds > TRACK.len / 2) ds -= TRACK.len; if (ds < -TRACK.len / 2) ds += TRACK.len;
    // multi-lane raceway: cars in different dedicated lanes never touch; only cars sharing a lane bump gently
    if (Math.abs(ds) < 5.2 && Math.abs(a.lane - b.lane) < 3.4 && !a.air && !b.air) {
      const push = (3.4 - Math.abs(a.lane - b.lane)) * 0.5;
      const sg = a.lane >= b.lane ? 1 : -1;
      a.lane = clamp(a.lane + sg * push * 0.3, -LANE_MAX, LANE_MAX); b.lane = clamp(b.lane - sg * push * 0.3, -LANE_MAX, LANE_MAX);
      if (Math.abs(a.lane - b.lane) < 3.0) { if (ds > 0) b.v *= 0.985; else a.v *= 0.985; }
    }
  }
}

const _m4 = new THREE.Matrix4(), _f = { p: V3(0, 0, 0), T: V3(0, 0, 1), N: V3(0, 1, 0), B: V3(1, 0, 0) };
function carPose(c, out) {
  const f = frameAt(c.s, _f);
  out = out || { p: V3(0, 0, 0), T: V3(0, 0, 1), N: V3(0, 1, 0), B: V3(1, 0, 0) };
  out.p.copy(f.p).addScaledVector(f.B, c.lane).addScaledVector(f.N, 0.05 + (c.air ? c.airH : 0));
  if (c.air) { out.N.set(0, 1, 0).addScaledVector(f.T, -f.T.y).normalize(); out.T.copy(f.T); out.B.crossVectors(out.N, out.T).normalize(); }
  else { out.N.copy(f.N); out.T.copy(f.T); out.B.copy(f.B); }
  out.kind = f.kind;
  return out;
}
const _pose = { p: V3(0, 0, 0), T: V3(0, 0, 1), N: V3(0, 1, 0), B: V3(1, 0, 0) };
function placeCars(dt) {
  for (const c of W.cars) {
    const ps = carPose(c, _pose);
    c.mesh.position.copy(ps.p);
    _m4.makeBasis(ps.B, ps.N, ps.T);
    c.mesh.quaternion.setFromRotationMatrix(_m4);
    // lean into lane changes
    c.mesh.rotateZ(clamp((c.laneT - c.lane) * -0.08, -0.2, 0.2));
    for (const w of c.mesh.userData.wheels) w.rotation.x += c.v * dt * 1.6;
    if (c.mesh.userData.lights) { const on = Math.floor(performance.now() / 180) % 2; c.mesh.userData.lights[0].visible = !!on; c.mesh.userData.lights[1].visible = !on; }
    c.pos = c.mesh.position.clone(); c.up = ps.N.clone(); c.fwd = ps.T.clone();
  }
}

function simStep(dt) {
  W.time += dt;
  if (W.phase === 'count') {
    const before = Math.ceil(W.cd - 0.4);
    W.cd -= dt;
    const after = Math.ceil(W.cd - 0.4);
    if (after !== before && after >= 0 && after <= 3) SFX.beep(after === 0);
    if (W.cd <= 0.4) { W.phase = 'race'; toast(null, '🚦 ไปเลย!'); }
  }
  const inputs = gatherCarInputs();
  for (const c of W.cars) stepCar(c, dt, inputs[c.i] || c.input);
  separate();
  updateRanks();
  boostRollers.forEach((r) => r.rotation.x += dt * 12);
}
