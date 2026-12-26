// ===================== Hot Stunt Tracks 3D (2P) · เกมรถแข่งฮอตวิลล์ 3D =====================
'use strict';
const $ = (id) => document.getElementById(id);
const show = (id) => $(id).classList.remove('hidden');
const hide = (id) => $(id).classList.add('hidden');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const r2 = (v) => Math.round(v * 100) / 100;
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
let SEED = 777;
function rnd() { SEED = (SEED * 1664525 + 1013904223) >>> 0; return SEED / 4294967296; }

const CARS = [
  // 1. 🏎️ สปอร์ต & แข่งความเร็ว
  { em: '🔥', th: 'รถเปลวไฟ', en: 'Flame Muscle', cat: 0, body: 0xe0201a, trim: 0xff8a00, tpl: 'muscle', acc: ['flames', 'blower', 'spoiler'], speed: 1.0, accel: 1.0 },
  { em: '🌀', th: 'รถเครื่องคู่ทวินมิลล์', en: 'Twin Mill', cat: 0, body: 0x1f5fd6, trim: 0xd0d8e0, tpl: 'muscle', acc: ['twinblow', 'stripes'], speed: 1.03, accel: 1.02 },
  { em: '⚡', th: 'ซุปเปอร์คาร์นีออน', en: 'Cyber Neon', cat: 0, body: 0x7b1fd6, trim: 0x00f0ff, tpl: 'wedge', acc: ['neon'], speed: 1.05, accel: 1.0 },
  { em: '🚀', th: 'จรวดทองคำ', en: 'Golden Rocket', cat: 0, body: 0xf2c230, trim: 0xfff1a8, tpl: 'rocket', acc: ['thrusters', 'nose'], speed: 1.06, accel: 0.96 },
  { em: '🏁', th: 'รถสูตรหนึ่ง F1', en: 'Mini F1 Racer', cat: 0, body: 0xf0182a, trim: 0xffffff, tpl: 'f1', acc: ['fwings'], speed: 1.07, accel: 1.02 },
  { em: '🏎️', th: 'แดร็กสเตอร์เครื่องคู่', en: 'Twin-Turbo Dragster', cat: 0, body: 0xff2fa0, trim: 0x111111, tpl: 'drag', acc: ['twinblow', 'bigrear'], speed: 1.04, accel: 1.1 },
  { em: '🌩️', th: 'ไฮเปอร์คาร์สายฟ้า', en: 'Lightning Hypercar', cat: 0, body: 0xffe600, trim: 0x1a1a1a, tpl: 'wedge', acc: ['bolt', 'spoiler'], speed: 1.06, accel: 1.03 },
  { em: '🥷', th: 'รถดริฟต์ซามูไร', en: 'Samurai Drift', cat: 0, body: 0xf5f5f5, trim: 0xd01020, tpl: 'sport', acc: ['katana', 'bigwing'], speed: 1.01, accel: 1.05 },
  { em: '🎩', th: 'รถสปอร์ตคลาสสิก', en: 'Classic Roadster', cat: 0, body: 0x0f7a4a, trim: 0xf2e2b0, tpl: 'classic', acc: ['spare'], speed: 0.98, accel: 1.0 },
  { em: '❄️', th: 'รถคริสตัลน้ำแข็ง', en: 'Ice Crystal', cat: 0, body: 0x8fdcff, trim: 0xffffff, tpl: 'sport', acc: ['crystals', 'glass'], speed: 1.01, accel: 1.0 },
  // 2. 🚒 รถบรรทุก รถบัส & กู้ภัย
  { em: '🚓', th: 'รถตำรวจเทอร์โบ', en: 'Turbo Police', cat: 1, body: 0x15151c, trim: 0xffffff, tpl: 'sport', acc: ['lightbar', 'doors'], speed: 0.99, accel: 1.06 },
  { em: '🚒', th: 'รถดับเพลิงบันไดยักษ์', en: 'Ladder Fire Truck', cat: 1, body: 0xd81818, trim: 0xf0f0f0, tpl: 'truck', acc: ['ladder', 'siren'], speed: 0.96, accel: 1.02 },
  { em: '🚌', th: 'รถบัสโรงเรียนซิ่ง', en: 'School Bus Racer', cat: 1, body: 0xffc21a, trim: 0x1a1a1a, tpl: 'bus', acc: ['busroof'], speed: 0.95, accel: 1.0 },
  { em: '🚛', th: 'รถบรรทุกพ่วงยักษ์', en: 'Big Rig Hauler', cat: 1, body: 0x2050c0, trim: 0xd0d0d0, tpl: 'semi', acc: ['stacks', 'trailer'], speed: 0.95, accel: 0.98 },
  { em: '🚑', th: 'รถพยาบาลด่วนจี๋', en: 'Speedy Ambulance', cat: 1, body: 0xfafafa, trim: 0xe02020, tpl: 'van', acc: ['cross', 'siren'], speed: 0.98, accel: 1.04 },
  { em: '🛞', th: 'รถบักกี้ยักษ์', en: 'Monster Buggy', cat: 1, body: 0xffd21a, trim: 0x222222, tpl: 'buggy', acc: ['rollbar'], big: 1.6, speed: 0.97, accel: 1.08 },
  { em: '🛻', th: 'รถมอนสเตอร์ทรัคล้อยักษ์', en: 'Monster Truck', cat: 1, body: 0x7a2fd0, trim: 0x39ff14, tpl: 'truck', acc: ['flames'], big: 2.0, speed: 0.96, accel: 1.1 },
  { em: '🪖', th: 'รถถังซิ่ง', en: 'Turbo Tank', cat: 1, body: 0x4f6b2a, trim: 0x2f3f1a, tpl: 'tank', acc: ['cannon', 'treads'], speed: 0.94, accel: 1.0 },
  { em: '🚜', th: 'รถตักดินเทอร์โบ', en: 'Turbo Loader', cat: 1, body: 0xffb000, trim: 0x222222, tpl: 'truck', acc: ['bucket'], big: 1.3, speed: 0.95, accel: 1.02 },
  { em: '🗑️', th: 'รถขยะติดเจ็ท', en: 'Jet Garbage Truck', cat: 1, body: 0x2fa84f, trim: 0xd0d0d0, tpl: 'truck', acc: ['bin', 'jetpack'], speed: 0.97, accel: 1.0 },
  // 3. 🦖 สัตว์ มังกร & ไดโนเสาร์
  { em: '🦈', th: 'รถฉลามนักล่า', en: 'Shark Bite', cat: 2, body: 0x00a8a8, trim: 0xffffff, tpl: 'sport', acc: ['sharkfin', 'teeth'], speed: 1.02, accel: 0.98 },
  { em: '🐉', th: 'รถมังกรพ่นไฟ', en: 'Fire-Breathing Dragon', cat: 2, body: 0x12a84a, trim: 0xf2c230, tpl: 'sport', acc: ['wings', 'horns', 'spikes'], speed: 1.0, accel: 1.04 },
  { em: '🦖', th: 'รถไดโนเสาร์ทีเร็กซ์', en: 'T-Rex Crusher', cat: 2, body: 0x6b8e23, trim: 0xf5e6b0, tpl: 'muscle', acc: ['dinohead', 'tail', 'spikes'], speed: 0.99, accel: 1.05 },
  { em: '🦕', th: 'รถไตรเซราทอปส์', en: 'Triceratops Trike', cat: 2, body: 0xc08040, trim: 0xfff0c0, tpl: 'muscle', acc: ['frill', 'horns3'], speed: 0.98, accel: 1.02 },
  { em: '🦂', th: 'รถแมงป่องพิษ', en: 'Venom Scorpion', cat: 2, body: 0x3a1a4a, trim: 0xb14cff, tpl: 'sport', acc: ['sting', 'pincers'], speed: 1.01, accel: 1.03 },
  { em: '🐊', th: 'รถจระเข้เขียว', en: 'Green Croc', cat: 2, body: 0x2e8b3a, trim: 0xbfe07a, tpl: 'drag', acc: ['snout', 'spikes'], speed: 1.0, accel: 1.02 },
  { em: '🐺', th: 'รถหมาป่าเงิน', en: 'Silver Wolf', cat: 2, body: 0xb8c0cc, trim: 0x404858, tpl: 'sport', acc: ['ears', 'tail'], speed: 1.02, accel: 1.04 },
  { em: '🐆', th: 'รถเสือชีตาห์', en: 'Cheetah Sprint', cat: 2, body: 0xf0b030, trim: 0x1a1a1a, tpl: 'wedge', acc: ['spots', 'ears'], speed: 1.06, accel: 1.06 },
  { em: '🐍', th: 'รถงูเห่าคอบร้า', en: 'King Cobra', cat: 2, body: 0x1f7a3a, trim: 0xffe14a, tpl: 'sport', acc: ['hood', 'stripes'], speed: 1.01, accel: 1.0 },
  { em: '🐝', th: 'รถผึ้งสายฟ้า', en: 'Lightning Bee', cat: 2, body: 0xffd21a, trim: 0x111111, tpl: 'classic', acc: ['beestripes', 'beewings', 'sting'], speed: 1.0, accel: 1.05 },
  // 4. 💀 กระดูก ผี อวกาศ & แฟนตาซี
  { em: '💀', th: 'รถหัวกะโหลกกระดูก', en: 'Bone Shaker', cat: 3, body: 0x2a2a2a, trim: 0xf0ead8, tpl: 'muscle', acc: ['skull', 'bones', 'blower'], speed: 1.02, accel: 1.03 },
  { em: '👻', th: 'รถผีเรืองแสง', en: 'Glow Ghost', cat: 3, body: 0xd8fff0, trim: 0x7cffb2, tpl: 'classic', acc: ['ghost', 'glow'], speed: 1.0, accel: 1.0 },
  { em: '🌙', th: 'รถอวกาศมูนโรเวอร์', en: 'Moon Rover', cat: 3, body: 0xd8d8e0, trim: 0xffa020, tpl: 'buggy', acc: ['dish', 'solar'], big: 1.3, speed: 0.98, accel: 1.0 },
  { em: '🛸', th: 'รถจานบินยูเอฟโอ', en: 'UFO Saucer', cat: 3, body: 0x9aa8c0, trim: 0x39ff14, tpl: 'saucer', acc: ['dome', 'glow'], speed: 1.04, accel: 1.0 },
  { em: '🤖', th: 'รถหุ่นยนต์ไซเบอร์', en: 'Cyber Robot', cat: 3, body: 0x6070a0, trim: 0xff3030, tpl: 'sport', acc: ['robothead', 'antenna'], speed: 1.01, accel: 1.02 },
  { em: '🧟', th: 'รถซอมบี้เขียว', en: 'Green Zombie', cat: 3, body: 0x6aa84f, trim: 0x5a2a6a, tpl: 'muscle', acc: ['zombie', 'bones'], speed: 0.98, accel: 1.0 },
  { em: '🌋', th: 'รถลาวาภูเขาไฟ', en: 'Volcano Lava', cat: 3, body: 0x3a1a10, trim: 0xff5a00, tpl: 'muscle', acc: ['lava', 'flames'], speed: 1.0, accel: 1.04 },
  { em: '🦄', th: 'รถสายรุ้งยูนิคอร์น', en: 'Rainbow Unicorn', cat: 3, body: 0xffb6e6, trim: 0xffffff, tpl: 'sport', acc: ['unihorn', 'rainbow', 'mane'], speed: 1.02, accel: 1.0 },
  { em: '🌑', th: 'รถนินจาดำ', en: 'Black Ninja', cat: 3, body: 0x101014, trim: 0xd01020, tpl: 'wedge', acc: ['shuriken', 'ninja'], speed: 1.05, accel: 1.06 },
  { em: '🏴‍☠️', th: 'รถโจรสลัดทองคำ', en: 'Golden Pirate', cat: 3, body: 0x6a3a1a, trim: 0xf2c230, tpl: 'classic', acc: ['pirateflag', 'cannons', 'skull'], speed: 0.99, accel: 1.0 },
  // 5. 🦸 ซูเปอร์ฮีโร่ & ฮอตวิลล์คลาสสิก
  { em: '🕸️', th: 'รถใยแมงมุมแดงน้ำเงิน', en: 'Spider Web Racer', cat: 4, body: 0xd81828, trim: 0x1f4fd0, tpl: 'sport', acc: ['web', 'spider'], speed: 1.03, accel: 1.04 },
  { em: '🦇', th: 'รถค้างคาวดำติดปีก', en: 'Bat Wing Mobile', cat: 4, body: 0x141418, trim: 0xf2c230, tpl: 'wedge', acc: ['batwings', 'batlogo'], speed: 1.03, accel: 1.02 },
  { em: '🦾', th: 'รถเกราะเหล็กแดงทอง', en: 'Iron Armor Racer', cat: 4, body: 0xc01818, trim: 0xf2c230, tpl: 'sport', acc: ['armor', 'reactor'], speed: 1.02, accel: 1.05 },
  { em: '💨', th: 'รถสายฟ้าความเร็วแสง', en: 'Flash Bolt', cat: 4, body: 0xe02020, trim: 0xffe600, tpl: 'wedge', acc: ['bolt', 'earwings'], speed: 1.08, accel: 1.04 },
  { em: '💪', th: 'รถยักษ์เขียวจอมพลัง', en: 'Green Smash', cat: 4, body: 0x4caf2a, trim: 0x6a3aa0, tpl: 'muscle', acc: ['fists', 'blower'], big: 1.25, speed: 0.98, accel: 1.08 },
  { em: '🛡️', th: 'รถโล่ดาวกัปตัน', en: 'Star Shield', cat: 4, body: 0x1f4fd0, trim: 0xe02020, tpl: 'sport', acc: ['shield', 'stripes'], speed: 1.01, accel: 1.02 },
  { em: '🐲', th: 'รถกระดูกมังกร', en: 'Bone Dragon', cat: 4, body: 0xe8e0c8, trim: 0x3a3a3a, tpl: 'sport', acc: ['wings', 'skull', 'spikes'], speed: 1.0, accel: 1.02 },
  { em: '✨', th: 'รถทวินมิลล์ทอง', en: 'Gold Twin Mill', cat: 4, body: 0xf2c230, trim: 0xfff4c0, tpl: 'muscle', acc: ['twinblow', 'stripes'], speed: 1.04, accel: 1.02 },
  { em: '🏄', th: 'รถดีโอรา II', en: 'Deora Surf', cat: 4, body: 0x20c0d0, trim: 0xffffff, tpl: 'pickup', acc: ['surfboards'], speed: 0.99, accel: 1.0 },
  { em: '🌊', th: 'รถชาร์กครูเซอร์', en: 'Sharkruiser Classic', cat: 4, body: 0x3a7fd0, trim: 0xffffff, tpl: 'classic', acc: ['sharkfin', 'teeth'], speed: 1.0, accel: 1.0 },
  // 6. 🤪 รถประหลาด & รถก่อสร้าง
  { em: '🚧', th: 'รถบดถนนเทอร์โบ', en: 'Turbo Road Roller', cat: 5, body: 0xffc21a, trim: 0x333333, tpl: 'roller', acc: ['rollers'], speed: 0.93, accel: 1.0 },
  { em: '🌀', th: 'รถโม่ปูนซิ่ง', en: 'Cement Mixer Racer', cat: 5, body: 0xf07a1a, trim: 0xd0d0d0, tpl: 'truck', acc: ['mixer'], speed: 0.95, accel: 1.0 },
  { em: '🏗️', th: 'รถเครนยักษ์', en: 'Giant Crane', cat: 5, body: 0xffd21a, trim: 0xd02020, tpl: 'truck', acc: ['crane'], big: 1.2, speed: 0.94, accel: 0.98 },
  { em: '🍦', th: 'รถไอศกรีมด่วน', en: 'Ice Cream Speedy', cat: 5, body: 0xff9ad0, trim: 0xffffff, tpl: 'van', acc: ['icecream'], speed: 0.98, accel: 1.02 },
  { em: '🍕', th: 'รถพิซซ่าร้อน', en: 'Hot Pizza', cat: 5, body: 0xe8b060, trim: 0xd02020, tpl: 'van', acc: ['pizza'], speed: 0.99, accel: 1.02 },
  { em: '🦆', th: 'รถเป็ดยางเหลือง', en: 'Yellow Rubber Duck', cat: 5, body: 0xffe14a, trim: 0xff8a00, tpl: 'classic', acc: ['duck'], speed: 0.98, accel: 1.0 },
  { em: '👟', th: 'รถรองเท้าผ้าใบซิ่ง', en: 'Sneaker Racer', cat: 5, body: 0xf5f5f5, trim: 0x2060e0, tpl: 'shoe', acc: ['laces'], speed: 1.0, accel: 1.04 },
  { em: '🚽', th: 'รถชักโครกเทอร์โบ', en: 'Gotta Go Turbo', cat: 5, body: 0xfafafa, trim: 0x80c0ff, tpl: 'toilet', acc: ['tank'], speed: 0.97, accel: 1.06 },
  { em: '🎲', th: 'รถลูกเต๋า 6 หน้า', en: 'Six-Sided Dice', cat: 5, body: 0xfafafa, trim: 0x111111, tpl: 'dice', acc: ['pips'], speed: 0.98, accel: 1.0 },
  { em: '🦿', th: 'รถหุ่นยนต์เมกะบอต', en: 'Mega Bot', cat: 5, body: 0xd02020, trim: 0x3050c0, tpl: 'truck', acc: ['megabot', 'jetpack'], big: 1.2, speed: 0.98, accel: 1.04 },
];
const CAR_CATS = ['🚗 รถทั้งหมด', '🏎️ สปอร์ต & แข่งความเร็ว', '🚒 รถบรรทุก รถบัส & กู้ภัย', '🦖 สัตว์ มังกร & ไดโนเสาร์', '💀 กระดูก ผี อวกาศ & แฟนตาซี', '🦸 ซูเปอร์ฮีโร่ & ฮอตวิลล์คลาสสิก', '🤪 รถประหลาด & รถก่อสร้าง'];
const TRACKS = [
  { em: '🔥', th: 'ลูปยักษ์ห้องเล่น', en: 'Giant Loop Arena', desc: 'ลูป 360° สองวง + โค้งชัน + ประตูบูสต์' },
  { em: '🌀', th: 'ท่อหมุนและโค้งชัน', en: 'Corkscrew Speedway', desc: 'ท่อหมุนเกลียว + โค้งตัว S ชัน + ลูป' },
  { em: '🚀', th: 'แรมป์บินเหินเวหา', en: 'Mega Jump Sky Track', desc: 'แรมป์สูง + ลูปยักษ์ + ทางตรงบูสต์' },
  { em: '🛠️', th: 'ต่อรางเอง', en: 'Custom Track Builder', desc: 'ต่อชิ้นรางเองแล้วลงแข่ง!' },
];
const PIECES = [
  { id: 'S', em: '🟧', th: 'รางตรง' },
  { id: 'L', em: '↰', th: 'โค้งซ้ายชัน' },
  { id: 'R', em: '↱', th: 'โค้งขวาชัน' },
  { id: 'O', em: '🔄', th: 'ลูป 360°' },
  { id: 'C', em: '🌀', th: 'ท่อหมุน' },
  { id: 'B', em: '⚡', th: 'บูสต์สปีด' },
  { id: 'J', em: '🚀', th: 'แรมป์กระโดด' },
];
const S = { car: 0, car2: 1, track: 0, custom: ['S', 'L', 'O', 'L', 'C', 'L', 'B', 'L', 'J'] };
try { const o = JSON.parse(localStorage.getItem('hotstunt2p_sel') || 'null'); if (o) { S.car = clamp(o.car | 0, 0, CARS.length - 1); S.car2 = clamp(o.car2 == null ? 1 : o.car2 | 0, 0, CARS.length - 1); S.track = clamp(o.track | 0, 0, 3); if (Array.isArray(o.custom) && o.custom.length) S.custom = o.custom.filter((p) => PIECES.some((q) => q.id === p)).slice(0, 40); } } catch (e) {}
function saveSel() { try { localStorage.setItem('hotstunt2p_sel', JSON.stringify(S)); } catch (e) {} }

const G = { state: 'menu', play: '1p', flip: false, t: 0, paused: false, tut: false, online: false, W: 1, H: 1, camMode: [0, 0], panes: [], rects: [[0, 0, 1, 1]], builder: false };
const LAPS = 3;

// ===================== AUDIO (Web Audio, fully local) =====================
const SFX = (() => {
  let ac = null, master = null, noiseBuf = null, eng = null, engG = null, eng2 = null;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
      const n = ac.sampleRate * 2; noiseBuf = ac.createBuffer(1, n, ac.sampleRate); const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      eng = ac.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 60;
      eng2 = ac.createOscillator(); eng2.type = 'square'; eng2.frequency.value = 30;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      engG = ac.createGain(); engG.gain.value = 0;
      eng.connect(lp); eng2.connect(lp); lp.connect(engG); engG.connect(master); eng.start(); eng2.start();
    } catch (e) { ac = null; }
  }
  function tone(f, dur, type, vol, f2, delay) {
    if (!ac) return; const t0 = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(dur, vol, freq, type, f2, delay) {
    if (!ac) return; const t0 = ac.currentTime + (delay || 0);
    const s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq || 400, t0); if (f2) f.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t0 + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol || 0.5, t0 + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + 0.05);
  }
  return {
    init,
    engine(speed, on) { if (!ac || !eng) return; const f = 55 + speed * 2.6; eng.frequency.setTargetAtTime(f, ac.currentTime, 0.08); eng2.frequency.setTargetAtTime(f * 0.5, ac.currentTime, 0.08); engG.gain.setTargetAtTime(on ? 0.07 : 0, ac.currentTime, 0.15); },
    turbo() { noise(0.9, 0.35, 600, 'bandpass', 4000); tone(300, 0.8, 'sawtooth', 0.08, 1400); },
    boost() { noise(0.6, 0.4, 900, 'bandpass', 5000); tone(500, 0.5, 'square', 0.07, 1800); },
    nitro() { noise(1.0, 0.45, 500, 'bandpass', 6000); tone(200, 0.9, 'sawtooth', 0.1, 1600); },
    whoosh() { noise(1.1, 0.5, 300, 'bandpass', 2500); },
    tube() { noise(1.4, 0.35, 1200, 'bandpass', 400); tone(700, 1.2, 'sine', 0.06, 1400); },
    jump() { tone(400, 0.5, 'sine', 0.15, 1200); noise(0.5, 0.25, 2000, 'highpass'); },
    land() { noise(0.25, 0.5, 400); tone(90, 0.2, 'sine', 0.25, 40); },
    bump() { noise(0.15, 0.35, 700); },
    beep(go) { if (go) { tone(880, 0.6, 'square', 0.2); } else tone(440, 0.25, 'square', 0.18); },
    lap() { tone(784, 0.15, 'triangle', 0.2); tone(1046, 0.25, 'triangle', 0.2, null, 0.12); },
    snap() { tone(900, 0.08, 'square', 0.12, 600); },
    finish() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, 'triangle', 0.25, null, i * 0.16)); },
    lose() { [400, 350, 300, 220].forEach((f, i) => tone(f, 0.4, 'sawtooth', 0.15, null, i * 0.25)); },
  };
})();
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, () => SFX.init(), { passive: true }));
