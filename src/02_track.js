// ===================== TRACK: turtle pieces -> closed spline -> parallel-transport frames =====================
// MEGA multi-lane super raceway: 6 racers = 6 dedicated parallel lanes (รางที่ 1 .. รางที่ 6)
const NLANES = 6;
const LANE_W = 8.4;      // width of one dedicated lane (widest toy car ~7.1)
const HW = NLANES * LANE_W / 2; // half track width = 25.2 (was 4.4)
const LANE_MAX = HW - 3.4;      // max lateral offset (was 2.9)
const TS = 1.9;          // overall track size scale (length, turns, loops, tubes, jumps)
function laneCenter(k) { return -HW + LANE_W * (k + 0.5); }
function laneIndex(lat) { return clamp(Math.floor((lat + HW) / LANE_W), 0, NLANES - 1); }
const BASE_Y = 1.6;      // track height above floor on straights
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// turtle pieces in the ground plane (heading 0 = +Z)
function turtlePieces(pieces, opt) {
  opt = opt || {};
  const U = opt.unit || 26 * TS, R = opt.radius || 24 * TS;
  let x = 0, z = 0, h = 0, y = BASE_Y, prevP = '';
  const nodes = [];
  const push = (kind, bank, extra) => nodes.push(Object.assign({ x, y, z, h, kind: kind || 'road', bank: bank || 0 }, extra || {}));
  const fwd = (d) => { x += Math.sin(h) * d; z += Math.cos(h) * d; };
  push('road', 0);
  for (const p of pieces) {
    if (p === 'S' || p === 'B') {
      const n = 4; for (let i = 1; i <= n; i++) { fwd(U / n); push(p === 'B' && i >= 2 && i <= 3 ? 'boost' : 'road', 0); }
    } else if (p === 'L' || p === 'R') {
      const sg = p === 'L' ? -1 : 1, n = 9;
      for (let i = 1; i <= n; i++) {
        const dh = sg * (Math.PI / 2) / n;
        // arc step
        const step = R * (Math.PI / 2) / n;
        h += dh / 2; fwd(step); h += dh / 2;
        const k = Math.sin(Math.PI * i / n);
        push('bank', sg * 0.95 * Math.pow(k, 0.6));
      }
    } else if (p === 'O') {
      // consecutive loops would otherwise sit on the same circle (a loop returns to its entry)
      if (prevP === 'O') {
        const adv = (opt.loopR || 15 * TS) * 2 + 10 * TS, nA = 4;
        for (let i = 1; i <= nA; i++) { fwd(adv / nA); push('road', 0); }
      }
      push('road', 0);
      const RL = opt.loopR || 15 * TS, n = 48;
      const x0 = x, z0 = z, h0 = h;
      for (let i = 1; i <= n; i++) {
        const a = Math.PI * 2 * i / n;
        const f = RL * Math.sin(a);
        x = x0 + Math.sin(h0) * f; z = z0 + Math.cos(h0) * f; y = BASE_Y + RL * (1 - Math.cos(a));
        push('loop', 0);
      }
      y = BASE_Y; push('road', 0);
    } else if (p === 'C') {
      const len = opt.cork || 64 * TS, rc = 3.4 * 1.6, n = 48;
      const x0 = x, z0 = z, h0 = h;
      for (let i = 1; i <= n; i++) {
        const u = i / n, a = Math.PI * 2 * u;
        const f = len * u, lat = rc * Math.sin(a);
        x = x0 + Math.sin(h0) * f + Math.cos(h0) * lat; z = z0 + Math.cos(h0) * f - Math.sin(h0) * lat;
        y = BASE_Y + 3.4 + rc * (1 - Math.cos(a)) * 0 + rc * (Math.cos(a) * -1 + 1) * 0 + 0;
        y = BASE_Y + rc * (1 - Math.cos(a));
        push('tube', 0);
      }
      y = BASE_Y;
    } else if (p === 'J') {
      const n = 5;
      for (let i = 1; i <= n; i++) { fwd(4 * TS); y = BASE_Y + 7 * TS * Math.pow(i / n, 1.6); push('ramp', 0); }
      // gap
      const gap = 30 * TS, steps = 8;
      for (let i = 1; i <= steps; i++) { fwd(gap / steps); const u = i / steps; y = BASE_Y + (7 + 5 * Math.sin(Math.PI * u) - 5.5 * u) * TS; push('air', 0, { gap: true }); }
      y = BASE_Y + 1.5 * TS;
      for (let i = 1; i <= 4; i++) { fwd(4 * TS); y = lerp(BASE_Y + 1.5 * TS, BASE_Y, i / 4); push('land', 0); }
    }
    prevP = p;
  }
  return nodes;
}

// preset tracks
function presetPieces(idx) {
  if (idx === 0) return ['L', 'B', 'O', 'S', 'L', 'O', 'L', 'S', 'B', 'L'];
  if (idx === 1) return ['L', 'B', 'C', 'S', 'L', 'O', 'L', 'S', 'C', 'B', 'L'];
  if (idx === 2) return ['L', 'B', 'J', 'S', 'L', 'O', 'L', 'S', 'J', 'L'];
  return S.custom.slice();
}
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

const TRACK = { frames: [], len: 0, nodes: [], pieces: [], idx: 0, boosts: [], group: null, center: V3(0, 0, 0), radius: 100, tubes: [], customClosed: false };

function buildTrackData(idx, piecesOverride) {
  let pieces = piecesOverride || presetPieces(idx);
  if (!pieces || pieces.length < 2) pieces = ['L', 'L', 'L', 'L'];
  let nodes = turtlePieces(pieces, idx === 2 ? { loopR: 18 * TS } : {});
  // drop last node if it coincides with first
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (Math.hypot(last.x - first.x, last.z - first.z, last.y - first.y) < 3 * TS) nodes.pop();
  // auto-close custom tracks: if the end is far from start or heading differs, insert a smooth return using extra nodes
  let closed = true;
  const endD = Math.hypot(last.x - first.x, last.z - first.z);
  const dh = Math.abs(angDiff(last.h, first.h));
  if (endD > 8 * TS || dh > 0.3) {
    closed = false;
    // add return nodes: go forward a bit, then curve around outside back to start
    const ret = closePath(nodes);
    nodes = nodes.concat(ret);
    closed = true;
  }
  // resample closed Catmull-Rom
  const N = nodes.length;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const p0 = nodes[(i - 1 + N) % N], p1 = nodes[i], p2 = nodes[(i + 1) % N], p3 = nodes[(i + 2) % N];
    const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y, p2.z - p1.z);
    const steps = Math.max(2, Math.ceil(segLen / 1.1));
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const kind = t < 0.5 ? p1.kind : p2.kind;
      pts.push({ p: V3(catmull(p0.x, p1.x, p2.x, p3.x, t), catmull(p0.y, p1.y, p2.y, p3.y, t), catmull(p0.z, p1.z, p2.z, p3.z, t)), kind: (p1.gap && p2.gap) || (kind === 'air') ? 'air' : kind, bank: lerp(p1.bank, p2.bank, t), gap: !!(p1.gap && (t > 0.05)) && !!(p2.gap || t < 0.5) });
    }
  }
  // frames via parallel transport
  const M = pts.length;
  const frames = [];
  for (let i = 0; i < M; i++) {
    const a = pts[(i - 1 + M) % M].p, b = pts[(i + 1) % M].p;
    const T = b.clone().sub(a).normalize();
    frames.push({ p: pts[i].p, T, N: null, B: null, kind: pts[i].kind, bank: pts[i].bank, gap: pts[i].kind === 'air', s: 0 });
  }
  let nrm = V3(0, 1, 0);
  nrm.addScaledVector(frames[0].T, -nrm.dot(frames[0].T)).normalize();
  const q = new THREE.Quaternion();
  for (let i = 0; i < M; i++) {
    if (i > 0) { q.setFromUnitVectors(frames[i - 1].T, frames[i].T); nrm.applyQuaternion(q); }
    nrm.addScaledVector(frames[i].T, -nrm.dot(frames[i].T)).normalize();
    frames[i].N0 = nrm.clone();
  }
  // close twist: distribute residual rotation so the frame matches at the seam
  q.setFromUnitVectors(frames[M - 1].T, frames[0].T);
  const nEnd = frames[M - 1].N0.clone().applyQuaternion(q);
  let twist = Math.atan2(new THREE.Vector3().crossVectors(nEnd, frames[0].N0).dot(frames[0].T), nEnd.dot(frames[0].N0));
  // arc length
  let s = 0;
  for (let i = 0; i < M; i++) { frames[i].s = s; const nx = frames[(i + 1) % M].p; s += nx.distanceTo(frames[i].p); }
  const len = s;
  for (let i = 0; i < M; i++) {
    const f = frames[i];
    const corr = twist * (f.s / len);
    const ang = corr + f.bank;
    const nn = f.N0.clone().applyAxisAngle(f.T, ang);
    f.N = nn;
    f.B = new THREE.Vector3().crossVectors(nn, f.T).normalize();
  }
  // put the start/finish on the longest flat straight so the starting grid is level
  {
    const flat = (f) => (f.kind === 'road' || f.kind === 'boost') && f.N.y > 0.96 && Math.abs(f.bank || 0) < 0.08 && f.p.y < BASE_Y + 0.6;
    let best = 0, bestEnd = -1, run = 0, runStart = 0;
    for (let i = 0; i < M * 2; i++) {
      if (flat(frames[i % M])) { if (run === 0) runStart = i; run++; if (run > best && runStart < M) { best = run; bestEnd = i; } }
      else run = 0;
    }
    if (bestEnd >= 0 && best > 4) {
      const runStartIdx = bestEnd - best + 1;
      // start a little after the beginning of the straight, leaving room behind for the grid
      let startIdx = runStartIdx + Math.floor(best * 0.62);
      startIdx = ((startIdx % M) + M) % M;
      if (startIdx !== 0) {
        const rot = frames.slice(startIdx).concat(frames.slice(0, startIdx));
        frames.length = 0; for (const f of rot) frames.push(f);
        let ss = 0;
        for (let i = 0; i < M; i++) { frames[i].s = ss; ss += frames[(i + 1) % M].p.distanceTo(frames[i].p); }
      }
    }
  }
  TRACK.frames = frames; TRACK.len = len; TRACK.nodes = nodes; TRACK.pieces = pieces; TRACK.idx = idx; TRACK.customClosed = closed;
  // boosts: contiguous boost frames -> center s
  TRACK.boosts = [];
  let inB = false, bs = 0, bn = 0;
  for (let i = 0; i < M; i++) { if (frames[i].kind === 'boost') { if (!inB) { inB = true; bs = 0; bn = 0; } bs += frames[i].s; bn++; } else if (inB) { TRACK.boosts.push(bs / bn); inB = false; } }
  if (inB) TRACK.boosts.push(bs / bn);
  // plenty of extra ⚡ booster gates: spread along flat road sections, never on loops / tubes / jumps, spaced apart
  {
    const cand = [];
    for (let i = 0; i < M; i++) {
      const f = frames[i];
      if (f.kind !== 'road' || f.N.y < 0.96 || Math.abs(f.bank || 0) > 0.08 || f.p.y > BASE_Y + 0.6) continue;
      // must be inside a flat run (not right at a corner / loop entry)
      let ok = true;
      for (let k = -6; k <= 6 && ok; k++) { const g = frames[((i + k) % M + M) % M]; if (g.kind !== 'road' && g.kind !== 'boost') ok = false; }
      if (ok) cand.push(f.s);
    }
    const dd = (x, y) => { let d = Math.abs(x - y); return Math.min(d, len - d); };
    const SP = 55;
    for (const cs of cand) {
      if (TRACK.boosts.length >= 10) break;
      if (dd(cs, 0) < 40) continue;
      if (TRACK.boosts.every((b) => dd(b, cs) >= SP)) TRACK.boosts.push(cs);
    }
    TRACK.boosts.sort((x, y) => x - y);
  }
  // each booster gate serves 3 of the 6 lanes, alternating sides so both รางที่ 1 (left) and the right lanes get boosters
  TRACK.boostLanes = TRACK.boosts.map((b, k) => (k % 2 === 0 ? [0, 2, 4] : [1, 3, 5]));
  const c = V3(0, 0, 0); frames.forEach((f) => c.add(f.p)); c.multiplyScalar(1 / M); TRACK.center = c;
  let rad = 0; frames.forEach((f) => { rad = Math.max(rad, Math.hypot(f.p.x - c.x, f.p.z - c.z)); }); TRACK.radius = rad;
  return TRACK;
}

// Close an open path back to the start by snapping on turtle pieces (straights + 90° banked turns), choosing the
// candidate route that stays clear of the pieces already built, so the return never lies on top of the outbound track.
const CLEAR = 2 * HW + 8; // keep the wide return track clear of the outbound track
function closePath(nodes) {
  const a = nodes[nodes.length - 1], b = nodes[0];
  const R = 24 * TS;
  const hi = (hh) => ((Math.round(hh / (Math.PI / 2)) % 4) + 4) % 4;
  // simulate a program of tokens: number = straight length, 'L'/'R' = quarter turn
  const simulate = (prog) => {
    let x = a.x, z = a.z, h = a.h; const pts = [];
    const fwd = (d) => { x += Math.sin(h) * d; z += Math.cos(h) * d; };
    for (const tk of prog) {
      if (tk === 'L' || tk === 'R') { const sg = tk === 'L' ? -1 : 1; for (let i = 1; i <= 6; i++) { const step = R * (Math.PI / 2) / 6; h += sg * (Math.PI / 2) / 12; fwd(step); h += sg * (Math.PI / 2) / 12; pts.push([x, z]); } }
      else { const n = Math.max(1, Math.ceil(tk / 5)); for (let i = 1; i <= n; i++) { fwd(tk / n); pts.push([x, z]); } }
    }
    return { x, z, h, pts };
  };
  const clearScore = (pts) => {
    let pen = 0;
    for (const [px, pz] of pts) {
      if (Math.hypot(px - a.x, pz - a.z) < 26 * TS || Math.hypot(px - b.x, pz - b.z) < 26 * TS) continue;
      let md = 1e9; for (const n of nodes) md = Math.min(md, Math.hypot(n.x - px, n.z - pz));
      if (md < CLEAR) pen += (CLEAR - md) * 4;
    }
    return pen;
  };
  const rel = ((hi(b.h) - hi(a.h)) % 4 + 4) % 4;
  const cands = [];
  const Ds = [0, 12, 26, 40, 60, 90, 130].map((v) => v * TS);
  const Ws = [0, 10, 26, 44, 70, 100].map((v) => v * TS);
  if (rel === 0) {
    for (const sg of ['L', 'R']) { const ot = sg === 'L' ? 'R' : 'L';
      for (const W of Ws) for (const u of Ds) {
        // U-turn style rectangle on side sg: turn, W, turn, back leg, turn, W (+lateral), turn
        cands.push([u, sg, W, sg, 0, sg, W, sg]);
        cands.push([u, sg, W, ot, 0, ot, W, sg]);
      }
    }
  } else if (rel === 2) {
    for (const sg of ['L', 'R']) for (const u of Ds) for (const W of Ws) { cands.push([u, sg, W, sg]); cands.push([u, sg, W, sg, 0]); }
  } else {
    const sg = rel === 1 ? 'R' : 'L';
    for (const u of Ds) for (const v of Ds) { cands.push([u, sg, v]); }
    const ot = sg === 'L' ? 'R' : 'L';
    for (const u of Ds) for (const W of Ws) for (const v of Ds) {
      cands.push([u, ot, W, ot, v, ot, W, sg]);
      cands.push([u, sg, v, sg, W, sg, 0, sg]);
      // three turns the long way (e.g. L,L,L) also ends 90 degrees around, and can swing clear of the outbound track
      cands.push([u, ot, W, ot, v, ot, 0]);
    }
  }
  let best = null;
  const hi0 = (hh) => ((Math.round(hh / (Math.PI / 2)) % 4) + 4) % 4;
  for (const prog of cands) {
    // indices of straight tokens that can be solved: use the longest straight slot as free variable, scan values
    const idx = []; prog.forEach((t, i) => { if (typeof t === 'number') idx.push(i); });
    const trials = [prog.slice()];
    for (const si of idx) for (let L = 0; L <= 400 * TS; L += 4 * TS) { const q = prog.slice(); q[si] = L; trials.push(q); }
    if (idx.length > 1) for (const u of [0, 20, 40, 70].map((v) => v * TS)) for (let L = 0; L <= 400 * TS; L += 4 * TS) { const q = prog.slice(); q[idx[0]] = u; q[idx[idx.length - 1]] = L; trials.push(q); }
    for (const q of trials) {
      const sim = simulate(q);
      if (hi0(sim.h) !== hi0(b.h)) continue;
      const err = Math.hypot(sim.x - b.x, sim.z - b.z);
      if (err > 5.5 * TS) continue;
      const score = clearScore(sim.pts) + sim.pts.length * 0.25;
      if (!best || score < best.score) best = { prog: q, score };
    }
  }
  TRACK._close = best ? best.prog : 'HERMITE';
  const out = [];
  if (!best) {
    // fallback Hermite
    const d = Math.hypot(b.x - a.x, b.z - a.z); const m = Math.max(30 * TS, d * 0.6);
    const t0 = { x: Math.sin(a.h) * m, z: Math.cos(a.h) * m }, t1 = { x: Math.sin(b.h) * m, z: Math.cos(b.h) * m };
    const n = Math.max(6, Math.ceil((d + m) / 6)); let px = a.x, pz = a.z;
    for (let i = 1; i < n; i++) { const t = i / n, t2 = t * t, t3 = t2 * t; const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      const x = h00 * a.x + h10 * t0.x + h01 * b.x + h11 * t1.x, z = h00 * a.z + h10 * t0.z + h01 * b.z + h11 * t1.z;
      out.push({ x, y: BASE_Y, z, h: Math.atan2(x - px, z - pz), kind: 'road', bank: 0 }); px = x; pz = z; }
    return out;
  }
  // emit nodes
  let x = a.x, z = a.z, h = a.h;
  const push = (kind, bank) => out.push({ x, y: BASE_Y, z, h, kind: kind || 'road', bank: bank || 0 });
  const fwd = (d) => { x += Math.sin(h) * d; z += Math.cos(h) * d; };
  for (const tk of best.prog) {
    if (tk === 'L' || tk === 'R') { const sg = tk === 'L' ? -1 : 1, n = 9; for (let i = 1; i <= n; i++) { const step = R * (Math.PI / 2) / n; h += sg * (Math.PI / 2) / (2 * n); fwd(step); h += sg * (Math.PI / 2) / (2 * n); push('bank', sg * 0.95 * Math.pow(Math.sin(Math.PI * i / n), 0.6)); } }
    else { const n = Math.max(1, Math.round(tk / 7)); for (let i = 1; i <= n; i++) { fwd(tk / n); push('road', 0); } }
  }
  if (out.length && Math.hypot(out[out.length - 1].x - b.x, out[out.length - 1].z - b.z) < 6 * TS) out.pop();
  return out;
}

// sample frame at distance s (wrap)
const _fa = { p: V3(0, 0, 0), T: V3(0, 0, 1), N: V3(0, 1, 0), B: V3(1, 0, 0), kind: 'road', idx: 0 };
function frameAt(s, out) {
  const F = TRACK.frames, M = F.length, L = TRACK.len;
  s = ((s % L) + L) % L;
  // binary search
  let lo = 0, hi = M - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (F[mid].s <= s) lo = mid; else hi = mid - 1; }
  const i = lo, j = (i + 1) % M;
  const s0 = F[i].s, s1 = j === 0 ? L : F[j].s;
  const t = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
  out = out || { p: V3(0, 0, 0), T: V3(0, 0, 1), N: V3(0, 1, 0), B: V3(1, 0, 0) };
  out.p.lerpVectors(F[i].p, F[j].p, t);
  out.T.lerpVectors(F[i].T, F[j].T, t).normalize();
  out.N.lerpVectors(F[i].N, F[j].N, t);
  out.N.addScaledVector(out.T, -out.N.dot(out.T)).normalize();
  out.B.crossVectors(out.N, out.T).normalize();
  out.kind = t < 0.5 ? F[i].kind : F[j].kind;
  out.idx = i;
  return out;
}
