
// ===================== ONLINE (Supabase Realtime Broadcast) =====================
const SB_HOST = 'gnekmucmrbhgroogcask.supabase.co', SB_KEY = 'sb_publishable_rz5UJIdh7vr_IALCYRppHQ_Bpcrj27j';
const NET = { ws: null, code: null, id: 'c' + Math.random().toString(36).slice(2, 10), isHost: false, joined: false, ref: 0, joinRef: null, hb: null, ros: [], want: false, retry: 0, slot: -1, cb: null, started: false, cfg: null, lastRx: 0, helloT: null, wd: null };
const NETIN = {};
const CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function genCode() { let s = ''; for (let i = 0; i < 4; i++) s += CHARS[Math.floor(Math.random() * CHARS.length)]; return s; }
const topic = () => 'realtime:hotstunt-' + NET.code;
function dot(s) { $('netDot').className = 'dot ' + (s === 'ok' ? 'ok' : s === 'bad' ? 'bad' : ''); }
function netConnect(cb) {
  NET.want = true; try { if (NET.ws) { NET.ws.onclose = null; NET.ws.close(); } } catch (e) {} clearInterval(NET.hb); NET.joined = false; dot('wait'); let ws;
  try { ws = new WebSocket('wss://' + SB_HOST + '/realtime/v1/websocket?apikey=' + SB_KEY + '&vsn=1.0.0'); } catch (e) { dot('bad'); return; } NET.ws = ws;
  if (cb) NET.cb = cb;
  ws.onopen = () => { NET.retry = 0; NET.lastRx = Date.now(); NET.hb = setInterval(() => { if (ws.readyState === 1) ws.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++NET.ref) })); }, 8000); netJoin(); };
  ws.onmessage = (ev) => {
    NET.lastRx = Date.now(); let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.event === 'phx_reply' && m.ref === NET.joinRef) { if (m.payload && m.payload.status === 'ok') { NET.joined = true; dot('ok'); const c = NET.cb; NET.cb = null; if (c) c(); else rejoined(); } else { dot('bad'); setTimeout(() => { if (NET.want && !NET.joined) netJoin(); }, 1500); } return; }
    if (m.event === 'broadcast' && m.payload && m.payload.payload) { const d = m.payload.payload; if (d.from !== NET.id) handleNet(d); }
  };
  ws.onclose = () => { if (NET.ws !== ws) return; clearInterval(NET.hb); NET.joined = false; if (!NET.want) return; dot('bad'); NET.retry++; setTimeout(() => { if (NET.want && NET.ws === ws) netConnect(null); }, Math.min(4000, 600 * NET.retry)); };
  ws.onerror = () => {};
  if (!NET.wd) NET.wd = setInterval(() => { if (!NET.want) return; const w = NET.ws; if (!w || w.readyState === 3) { netConnect(null); return; } if (w.readyState === 1 && Date.now() - NET.lastRx > 25000) { try { w.close(); } catch (e) {} } if (w.readyState === 1 && !NET.joined && Date.now() - (NET.joinAt || 0) > 8000) netJoin(); }, 3000);
}
function netJoin() { const ws = NET.ws; if (!ws || ws.readyState !== 1) return; NET.joinRef = String(++NET.ref); NET.joinAt = Date.now(); ws.send(JSON.stringify({ topic: topic(), event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: NET.id } } }, ref: NET.joinRef, join_ref: NET.joinRef })); }
function netSend(m) { const ws = NET.ws; if (!ws || ws.readyState !== 1 || !NET.joined) return false; m.from = NET.id; ws.send(JSON.stringify({ topic: topic(), event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: m }, ref: String(++NET.ref) })); return true; }
function rejoined() { if (!NET.code) return; if (NET.isHost) sendLobby(); else netSend({ t: 'hello', car: S.car, rj: 1 }); hide('rjOv'); }
const wake = () => { if (!NET.want || !NET.code) return; const w = NET.ws; if (!w || w.readyState > 1) netConnect(null); else if (NET.joined) rejoined(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) saveRJ(); else wake(); });
window.addEventListener('online', wake); window.addEventListener('pageshow', (e) => { if (e.persisted) wake(); });
function netLeave() { saveRJ(false); NET.want = false; clearInterval(NET.hb); clearInterval(NET.helloT); try { if (NET.ws) { NET.ws.onclose = null; NET.ws.close(); } } catch (e) {} NET.ws = null; NET.joined = false; NET.code = null; NET.ros = []; NET.isHost = false; NET.started = false; NET.slot = -1; G.online = false; }
function saveRJ(keep) {
  try { if (keep === false || !NET.code) { if (keep === false) localStorage.removeItem('hotstunt2p_rj'); return; } localStorage.setItem('hotstunt2p_rj', JSON.stringify({ code: NET.code, id: NET.id, host: NET.isHost, at: Date.now(), started: NET.started, cfg: NET.cfg, slot: NET.slot })); } catch (e) {}
}
function loadRJ() { try { const o = JSON.parse(localStorage.getItem('hotstunt2p_rj') || 'null'); if (o && Date.now() - o.at < 2 * 3600e3) return o; } catch (e) {} return null; }
function cfgNow() { return { track: S.track, custom: S.custom.slice(), cars: NET.ros.map((r) => [r.slot, r.car]) }; }
function sendLobby() { netSend({ t: 'lobby', ros: NET.ros, cfg: NET.started && NET.cfg ? NET.cfg : cfgNow(), st: NET.started }); }
function openLobby(msg) { G.online = true; $('lbCode').textContent = NET.code; $('lbMsg').textContent = msg || ''; renderLobby(); show('lobby'); }
function renderLobby() {
  $('lbRos').innerHTML = NET.ros.map((r) => { const c = CARS[clamp(r.car | 0, 0, CARS.length - 1)]; return '<div>' + ['🔵', '🔴', '🟢', '🟠'][r.slot % 4] + ' P' + (r.slot + 1) + ' · ' + c.em + ' ' + c.th + (r.id === NET.id ? ' (คุณ)' : '') + '</div>'; }).join('') || '<div>กำลังเชื่อมต่อ...</div>';
  const c = NET.isHost ? cfgNow() : (NET.cfg || cfgNow());
  const tr = TRACKS[clamp(c.track | 0, 0, 3)];
  $('lbInfo').textContent = tr.em + ' ' + tr.th + ' · ' + tr.en + ' · 🏁 แข่ง ' + LAPS + ' รอบ';
  $('lbGo').style.display = NET.isHost ? '' : 'none'; if (!NET.isHost && !$('lbMsg').textContent) $('lbMsg').textContent = 'รอหัวหน้าห้องกดเริ่ม...';
}
function makeRoom() { netLeave(); G.online = true; NET.isHost = true; NET.code = genCode(); NET.slot = 0; NET.started = false; NET.ros = [{ id: NET.id, slot: 0, car: S.car }]; openLobby(''); netConnect(sendLobby); saveRJ(); }
function joinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); if (code.length !== 4) { $('joinErr').textContent = 'ใส่รหัสให้ครบ 4 ตัวนะ'; return; }
  const o = loadRJ(); netLeave(); G.online = true; NET.isHost = false; NET.code = code; NET.slot = -1; NET.ros = []; if (o && o.code === code) NET.id = o.id;
  hide('joinOv'); openLobby('กำลังเข้าห้อง...'); let n = 0; netConnect(() => netSend({ t: 'hello', car: S.car }));
  clearInterval(NET.helloT); NET.helloT = setInterval(() => { if (NET.slot >= 0 || !NET.code) { clearInterval(NET.helloT); return; } n++; if (NET.joined) netSend({ t: 'hello', car: S.car }); if (n === 6) $('lbMsg').textContent = 'ยังไม่เจอห้องนี้ ลองเช็กรหัสอีกครั้งนะ'; }, 1500);
  saveRJ();
}
function handleNet(m) {
  if (m.t === 'hello') {
    if (!NET.isHost) return;
    let r = NET.ros.find((x) => x.id === m.from);
    if (!r) { if (NET.ros.length >= 4) { netSend({ t: 'full', to: m.from }); return; } const used = NET.ros.map((x) => x.slot); let slot = 0; while (used.includes(slot)) slot++; r = { id: m.from, slot, car: clamp(m.car | 0, 0, CARS.length - 1) }; NET.ros.push(r); }
    else if (m.car != null) r.car = clamp(m.car | 0, 0, CARS.length - 1);
    sendLobby(); if (NET.started && NET.cfg) netSend({ t: 'start', cfg: NET.cfg, ros: NET.ros }); renderLobby();
  } else if (m.t === 'lobby') {
    if (NET.isHost) return; NET.ros = m.ros || []; NET.cfg = m.cfg; const me = NET.ros.find((x) => x.id === NET.id); NET.slot = me ? me.slot : -1;
    if (NET.slot >= 0) { $('lbMsg').textContent = m.st ? '' : 'รอหัวหน้าห้องกดเริ่ม...'; saveRJ(); }
    renderLobby(); if (m.st && G.state !== 'play' && NET.cfg) beginOnline(NET.cfg);
  } else if (m.t === 'full') { if (m.to === NET.id) $('lbMsg').textContent = 'ห้องเต็มแล้ว (4 คน)'; }
  else if (m.t === 'start') { if (NET.isHost) return; NET.ros = m.ros || NET.ros; NET.cfg = m.cfg; beginOnline(m.cfg); }
  else if (m.t === 'in') {
    if (!NET.isHost) return;
    const r = NET.ros.find((x) => x.id === m.from); if (!r) return;
    NETIN[r.slot] = { steer: m.st || 0, gas: !!m.g, brake: !!m.b, nitro: !!m.n };
  }
  else if (m.t === 'snap') { if (NET.isHost) return; applySnap(m); }
  else if (m.t === 'end') { if (NET.isHost) return; if (!W.over) { W.over = true; W.phase = 'done'; showEnd(); } }
  else if (m.t === 'bye') { if (NET.isHost) { NET.ros = NET.ros.filter((x) => x.id !== m.from); sendLobby(); renderLobby(); } }
}
function beginOnline(cfg) {
  NET.started = true; NET.cfg = cfg; saveRJ();
  S.track = clamp(cfg.track | 0, 0, 3); if (Array.isArray(cfg.custom) && cfg.custom.length) S.custom = cfg.custom;
  hide('lobby'); G.state = 'play'; startGame('online', { cfg });
}

let netT = 0;
function netTick(dt) {
  if (G.play !== 'online' || G.state !== 'play') return;
  netT -= dt; if (netT > 0) return; netT = 0.07;
  if (!NET.isHost) {
    const m = CLIENT_IN || {};
    netSend({ t: 'in', st: r2(m.steer || 0), g: m.gas ? 1 : 0, b: m.brake ? 1 : 0, n: m.nitro ? 1 : 0 });
    return;
  }
  netSend({ t: 'snap', tm: r2(W.time), ph: W.phase, cd: r2(W.cd), ov: W.over ? 1 : 0,
    c: W.cars.map((c) => [r2(c.s), r2(c.lane), r2(c.v), c.lap, c.finished ? 1 : 0, r2(c.nitro), r2(c.boostT), c.air ? 1 : 0, r2(c.airH || 0), c.rank]) });
}
function applySnap(m) {
  if (!W.cars.length) return;
  W.phase = m.ph; W.cd = m.cd; W.time = m.tm;
  (m.c || []).forEach((a, i) => {
    const c = W.cars[i]; if (!c) return;
    c.ts = a[0]; c.tl = a[1];
    if (c.snapN == null) { c.s = a[0]; c.lane = a[1]; }
    c.snapN = 1;
    c.v = a[2]; c.lap = a[3]; c.finished = !!a[4]; c.nitro = a[5]; c.boostT = a[6]; c.air = !!a[7]; c.airH = a[8]; c.rank = a[9];
  });
  if (m.ov && !W.over) { W.over = true; showEnd(); }
}
function clientInterp(dt) {
  for (const c of W.cars) {
    if (c.ts == null) continue;
    let d = c.ts - c.s; if (d > TRACK.len / 2) d -= TRACK.len; if (d < -TRACK.len / 2) d += TRACK.len;
    if (Math.abs(d) > 60) c.s = c.ts; else c.s = ((c.s + d * Math.min(1, dt * 10)) % TRACK.len + TRACK.len) % TRACK.len;
    c.lane = lerp(c.lane, c.tl, Math.min(1, dt * 10));
  }
}
function bootRejoin() {
  const url = new URLSearchParams(location.search).get('room');
  if (url) { setTimeout(() => joinRoom(url), 300); return; }
  const o = loadRJ(); if (!o) return;
  NET.id = o.id || NET.id; $('rjCode').textContent = o.code; show('rjOv');
  setTimeout(() => {
    if ($('rjOv').classList.contains('hidden')) return;
    G.online = true; NET.code = o.code; NET.isHost = !!o.host; NET.cfg = o.cfg; NET.started = !!o.started;
    if (NET.isHost) { NET.slot = 0; NET.ros = [{ id: NET.id, slot: 0, car: S.car }]; netConnect(() => { sendLobby(); hide('rjOv'); openLobby('🔄 กลับเข้าห้องเดิมแล้ว'); if (NET.started && NET.cfg) beginOnline(NET.cfg); }); }
    else { NET.slot = -1; netConnect(() => netSend({ t: 'hello', car: S.car, rj: 1 })); openLobby('🔄 กำลังกลับเข้าห้อง...'); setTimeout(() => hide('rjOv'), 1500); }
  }, 1200);
}

// ===================== MENU =====================
let tab = 'car', carCat = 0;
function renderMenu() {
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
  const g = $('grid');
  if (tab === 'car') {
    const idx = CARS.map((c, i) => i).filter((i) => carCat === 0 || CARS[i].cat === carCat - 1);
    g.innerHTML = '<div class="cats">' + CAR_CATS.map((n, k) => '<button class="cat ' + (carCat === k ? 'on' : '') + '" data-c="' + k + '">' + (k === 0 ? n + ' (' + CARS.length + ' คัน)' : n) + '</button>').join('') + '</div>' +
      '<div class="gh">🏎️ เลือกรถของเล่น · Choose your toy stunt car</div><div class="gr">' + idx.map((i) => { const c = CARS[i]; return '<button class="card ' + (S.car === i ? 'on' : '') + '" data-s="' + i + '">' + (CAR_THUMBS[i] ? '<img class="carThumb" alt="' + c.th + '" src="' + CAR_THUMBS[i] + '">' : '<span class="em">' + c.em + '</span>') + c.th + '<small>' + c.en + '</small></button>'; }).join('') + '</div>';
  } else if (tab === 'trk') g.innerHTML = '<div class="gh">🧡 เลือกลูกราง · Choose a stunt track</div><div class="gr">' + TRACKS.map((s, i) => '<button class="card ' + (S.track === i ? 'on' : '') + '" data-w="' + i + '"><span class="em">' + s.em + '</span>' + s.th + '<small>' + s.en + '</small><small>' + s.desc + '</small></button>').join('') + '</div>' + (S.track === 3 ? '<div class="row" style="margin-top:6px"><button class="sm or" id="bBuild">🛠️ เปิดตัวต่อราง · Open Track Builder</button></div>' : '');
  else g.innerHTML = '<div class="gh">📖 วิธีเล่น · How to play</div><div class="abil">' +
    '<div>◀ ▶ <b>ซ้าย / ขวา</b> เปลี่ยนเลนบนรางส้ม · <b>↑ เร่ง</b> · <b>↓ เบรก</b></div>' +
    '<div>⚡ <b>ไนโตร</b> พุ่งเร็ว · วิ่งผ่านประตู <b>⚡ บูสต์</b> ให้ตรงเลน</div>' +
    '<div>🔄 <b>ลูปตีลังกา 360°</b> รถวิ่งกลับหัว · 🌀 <b>ท่อหมุนเกลียว</b> · ↪️ <b>โค้งชัน</b></div>' +
    '<div>🚀 <b>แรมป์กระโดด</b> บินข้ามช่องว่าง ลงจอดแล้วได้บูสต์!</div>' +
    '<div>🎥 <b>มุมกล้อง</b> ไล่ตามหลัง / กระโปรงหน้ารถ / มุมกว้าง</div>' +
    '<div>🛠️ <b>ต่อรางเอง</b> แตะชิ้นราง แล้วกด <b>🏁 ลงแข่งบนรางนี้เลย!</b></div>' +
    '<div>👫 2 คนจอเดียว มีปุ่ม <b>🔄 หมุนจอ P2</b> · 🌐 ออนไลน์ 2–4 คน</div>' +
    '<div>🏁 แข่ง ' + LAPS + ' รอบ กับรถคู่แข่ง ใครเข้าเส้นชัยก่อนชนะ!</div></div>';
  $('selInfo').textContent = CARS[S.car].em + ' ' + CARS[S.car].th + ' · ' + TRACKS[S.track].em + ' ' + TRACKS[S.track].th;
  const bb = $('bBuild'); if (bb) bb.onclick = () => openBuilder();
}
$('tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; renderMenu(); } });
$('grid').addEventListener('click', (e) => {
  const cb = e.target.closest('.cat'); if (cb) { carCat = +cb.dataset.c; renderMenu(); return; }
  const c = e.target.closest('.card'); if (!c) return;
  if (c.dataset.s != null) { S.car = +c.dataset.s; if (NET.code && !NET.isHost) netSend({ t: 'hello', car: S.car }); else if (NET.code && NET.isHost) { const r = NET.ros.find((x) => x.id === NET.id); if (r) r.car = S.car; sendLobby(); renderLobby(); } showMenuCar(); }
  else if (c.dataset.w != null) { S.track = +c.dataset.w; if (S.track === 3) { saveSel(); openBuilder(); return; } previewTrack(); }
  saveSel(); renderMenu();
});
function startPressed(play, opt) {
  if (S.track === 3) { openBuilder(play, opt); return; }
  G.state = 'play'; startGame(play, opt);
}
$('b1p').onclick = () => startPressed('1p');
$('b2p').onclick = () => startPressed('2p');
$('bTut').onclick = () => show('tutOv');
$('tutClose').onclick = () => { hide('tutOv'); startPressed('1p', { tut: true }); };
$('bMake').onclick = () => makeRoom();
$('bJoin').onclick = () => { $('joinErr').textContent = ''; $('codeIn').value = ''; show('joinOv'); setTimeout(() => $('codeIn').focus(), 50); };
$('joinX').onclick = () => hide('joinOv');
$('joinGo').onclick = () => joinRoom($('codeIn').value);
$('codeIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') joinRoom($('codeIn').value); });
$('lbGo').onclick = () => { if (!NET.isHost) return; NET.cfg = cfgNow(); NET.started = true; netSend({ t: 'start', cfg: NET.cfg, ros: NET.ros }); beginOnline(NET.cfg); };
$('lbLeave').onclick = () => { netSend({ t: 'bye' }); netLeave(); hide('lobby'); };
$('lbCopy').onclick = () => { try { navigator.clipboard.writeText(NET.code); $('lbMsg').textContent = 'คัดลอกรหัสแล้ว!'; } catch (e) {} };
$('lbLink').onclick = () => { const u = location.origin + location.pathname + '?room=' + NET.code; try { navigator.clipboard.writeText(u); $('lbMsg').textContent = 'คัดลอกลิงก์แล้ว!'; } catch (e) {} };
$('pGo').onclick = () => togglePause();
$('pFlip').onclick = () => { G.flip = !G.flip; layout(); };
$('pMenu').onclick = () => { hide('pauseOv'); goMenu(); };
$('endAgain').onclick = () => { hide('endOv'); const pl = G.play; G.state = 'play'; if (pl === 'online') { if (NET.isHost) { netSend({ t: 'start', cfg: NET.cfg || cfgNow(), ros: NET.ros }); beginOnline(NET.cfg || cfgNow()); } else { toast(null, 'รอหัวหน้าห้องเริ่มใหม่'); goMenu(); } } else startGame(pl); };
$('endMenu').onclick = () => { hide('endOv'); goMenu(); };
$('rjCancel').onclick = () => { hide('rjOv'); netLeave(); };

// ===================== TRACK BUILDER =====================
let builderPlay = '1p', builderOpt = null;
function openBuilder(play, opt) {
  builderPlay = play || '1p'; builderOpt = opt || null;
  S.track = 3; G.builder = true;
  hide('menu'); show('buildOv');
  renderBuilder();
}
function renderBuilder() {
  $('bPieces').innerHTML = PIECES.map((p) => '<button data-p="' + p.id + '"><span>' + p.em + '</span>' + p.th + '</button>').join('');
  $('bList').innerHTML = S.custom.map((p) => { const q = PIECES.find((x) => x.id === p); return '<i title="' + q.th + '">' + q.em + '</i>'; }).join('') || '<i>แตะชิ้นรางด้านล่างเพื่อต่อราง</i>';
  buildTrackData(3);
  buildTrackMeshes();
  const cnt = (id) => S.custom.filter((p) => p === id).length;
  $('bInfo').textContent = 'ชิ้นราง ' + S.custom.length + ' ชิ้น · 🔄 ลูป ' + cnt('O') + ' · 🌀 ท่อหมุน ' + cnt('C') + ' · ⚡ บูสต์ ' + cnt('B') + ' · 🚀 แรมป์ ' + cnt('J') + ' · ต่อกลับเป็นวงปิดอัตโนมัติ';
  $('bList').scrollLeft = 9999;
}
$('bPieces').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (S.custom.length >= 32) return; S.custom.push(b.dataset.p); SFX.snap(); saveSel(); renderBuilder(); });
$('bUndo').onclick = () => { S.custom.pop(); saveSel(); renderBuilder(); };
$('bClear').onclick = () => { S.custom = []; saveSel(); renderBuilder(); };
$('bBack').onclick = () => { G.builder = false; hide('buildOv'); show('menu'); renderMenu(); };
$('bPlay').onclick = () => {
  if (S.custom.length < 2) S.custom = ['S', 'L', 'O', 'L', 'C', 'L', 'B', 'L'];
  S.track = 3; G.builder = false; hide('buildOv'); saveSel();
  G.state = 'play'; startGame(builderPlay, builderOpt || {});
};

// ===================== REAL 3D CAR THUMBNAILS (rendered from each car's actual 3D model) =====================
const CAR_THUMBS = [];
let thR = null, thScene = null, thCam = null, thIdx = 0;
const thCv = document.createElement('canvas'); thCv.width = 192; thCv.height = 128;
function carThumbStep() {
  if (thIdx >= CARS.length) return;
  try {
    if (!thR) {
      thR = new THREE.WebGLRenderer({ canvas: thCv, antialias: true, alpha: true, preserveDrawingBuffer: true });
      thR.setSize(192, 128, false); thR.setClearColor(0x000000, 0); thR.outputColorSpace = THREE.SRGBColorSpace;
      thScene = new THREE.Scene();
      thScene.add(new THREE.HemisphereLight(0xffffff, 0x8a6a4a, 2.2));
      const l = new THREE.DirectionalLight(0xffffff, 2.4); l.position.set(5, 8, 7); thScene.add(l);
      const l2 = new THREE.DirectionalLight(0xc8e0ff, 0.9); l2.position.set(-6, 4, -5); thScene.add(l2);
      thCam = new THREE.PerspectiveCamera(30, 192 / 128, 0.1, 200);
    }
    const i = thIdx++;
    const m = buildCar(CARS[i], null);
    thScene.add(m); m.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(m), ctr = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
    const R = Math.max(sz.x, sz.y, sz.z, 3);
    // cool 3/4 front angle
    thCam.position.set(ctr.x + R * 1.25, ctr.y + R * 0.85, ctr.z + R * 1.55);
    thCam.lookAt(ctr.x, ctr.y + sz.y * 0.05, ctr.z);
    thR.render(thScene, thCam);
    CAR_THUMBS[i] = thCv.toDataURL('image/png');
    thScene.remove(m);
    m.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  } catch (e) { thIdx = CARS.length; }
  if ((thIdx % 6 === 0 || thIdx >= CARS.length) && G.state === 'menu' && tab === 'car') {
    const g = $('grid'), keep = g.scrollTop;
    g.querySelectorAll('.card[data-s]').forEach((b) => {
      const i = +b.dataset.s, em = b.querySelector('.em');
      if (em && CAR_THUMBS[i]) { const im = document.createElement('img'); im.className = 'carThumb'; im.alt = CARS[i].th; im.src = CAR_THUMBS[i]; em.replaceWith(im); }
    });
    g.scrollTop = keep;
  }
}
