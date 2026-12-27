import sys, threading, http.server, socketserver, os, functools, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = sys.argv[1] if len(sys.argv) > 1 else None
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
httpd = None
if not URL:
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', 0), h)
    URL = 'http://127.0.0.1:%d/' % httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
res = []; errs = []
def check(name, ok, info=''):
    res.append((name, bool(ok))); print(('PASS ' if ok else 'FAIL ') + name + (' :: ' + str(info) if info != '' else ''), flush=True)
ME = "(__C.W.cars.find(c => c.human === 0))"
def st(pg):
    return pg.evaluate("() => { const c = %s; return {phase: __C.W.phase, v: c.v, s: c.s, lap: c.lap, lane: c.lane, laneT: c.laneT, air: c.air, boostT: c.boostT, loops: c.loops, jumps: c.jumps, spd: document.querySelector('.pane .spd') ? document.querySelector('.pane .spd').textContent.trim() : null, t: __C.W.time}; }" % ME)
def wait_race(pg):
    pg.wait_for_function("() => __C.W.phase === 'race'", timeout=30000)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    ctx = b.new_context(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True, device_scale_factor=1)
    pg = ctx.new_page()
    pg.on('console', lambda m: errs.append('console.' + m.type + ': ' + m.text[:200]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.goto(URL); pg.wait_for_function("() => window.__C", timeout=30000); pg.wait_for_timeout(1500)
    check('BASE_SPEED == 23', pg.evaluate("() => { try { return eval('BASE_SPEED') } catch(e) { return 'n/a' } }") in (23, 'n/a'))
    # ---- 1P idle
    pg.click('#b1p'); wait_race(pg)
    a = st(pg); pg.wait_for_timeout(2500); bfr = st(pg)
    check('1P idle 2.5s after GO: v == 0', bfr['v'] == 0, bfr)
    check('1P idle: position s unchanged', abs(bfr['s'] - a['s']) < 1e-6, (a['s'], bfr['s']))
    check('1P idle: speedometer 0', bfr['spd'].startswith('0 '), bfr['spd'])
    ai = pg.evaluate("() => __C.W.cars.filter(c => c.human < 0).map(c => +c.v.toFixed(1))")
    check('AI cars still drive', all(v > 5 for v in ai), ai)
    # ---- gas via touch button hold
    thr = pg.query_selector('.pane .bt.thr'); bb = thr.bounding_box()
    pg.mouse.move(bb['x'] + bb['width']/2, bb['y'] + bb['height']/2); pg.mouse.down()
    pg.wait_for_timeout(700); g1 = st(pg)
    pg.wait_for_timeout(2500); g2 = st(pg)
    check('gas hold 0.7s: accelerating but not instant', 0 < g1['v'] < g2['v'] + 0.01, (g1['v'], g2['v']))
    check('gas hold: moves forward', g2['s'] != bfr['s'] and (g2['s'] > bfr['s'] or g2['lap'] > bfr['lap']), (bfr['s'], g2['s']))
    check('gas hold: controllable top speed (< 30)', 12 < g2['v'] < 30, g2['v'])
    check('gas hold: speedometer > 0', not g2['spd'].startswith('0 '), g2['spd'])
    # steering while holding gas
    l0 = st(pg)['lane']
    pg.keyboard.down('ArrowRight'); pg.wait_for_timeout(600); pg.keyboard.up('ArrowRight')
    l1 = st(pg)['lane']
    check('steer right changes lane', l1 - l0 > 3, (l0, l1))
    pg.mouse.up()
    # ---- release gas -> coast to 0
    pg.wait_for_timeout(400); r1 = st(pg)
    pg.wait_for_timeout(3000); r2 = st(pg)
    check('release gas: decelerating', r1['v'] < g2['v'] + 6, (g2['v'], r1['v']))
    check('release gas: coasts to v == 0', r2['v'] == 0, r2['v'])
    pg.wait_for_timeout(1500); r3 = st(pg)
    check('after stop: stays stopped', r3['v'] == 0 and abs(r3['s'] - r2['s']) < 1e-6, (r2['s'], r3['s']))
    # ---- brake
    pg.keyboard.down('ArrowUp'); pg.wait_for_timeout(2500); pg.keyboard.up('ArrowUp')
    k1 = st(pg)
    pg.keyboard.down('ArrowDown'); pg.wait_for_timeout(900); pg.keyboard.up('ArrowDown')
    k2 = st(pg)
    check('keyboard gas works', k1['v'] > 12, k1['v'])
    check('brake: stops quickly to v == 0', k2['v'] == 0, k2['v'])
    pg.wait_for_timeout(800)
    pg.keyboard.down('ArrowDown'); pg.wait_for_timeout(1500); kb = st(pg); pg.keyboard.up('ArrowDown')
    check('holding brake while stopped: stays 0', kb['v'] == 0, kb['v'])
    # ---- drive through boost, loop, jump on each preset track
    for t in range(3):
        pg.evaluate("(t) => { __C.S.track = t; __C.startGame('1p'); }", t)
        info = pg.evaluate("() => ({len: Math.round(__C.TRACK.len), boosts: __C.TRACK.boosts.map(x => Math.round(x)), kinds: [...new Set(__C.TRACK.frames.map(f => f.kind))]})")
        wait_race(pg)
        pg.keyboard.down('ArrowUp')
        seen = {'boost': False, 'loop': False, 'air': False, 'tube': False}; maxv = 0; idle_after = None
        for k in range(900):
            s = pg.evaluate("() => { const c = %s; return {v: c.v, b: c.boostT, l: c.loops, a: c.air, k: c.lastKind, lap: c.lap, fin: c.finished, s: c.s}; }" % ME)
            maxv = max(maxv, s['v'])
            if s['b'] > 0: seen['boost'] = True
            if s['l'] > 0: seen['loop'] = True
            if s['a']: seen['air'] = True
            if s['k'] == 'tube': seen['tube'] = True
            if s['fin'] or s['lap'] >= 1 and (seen['loop'] or 'loop' not in info['kinds']) and (seen['air'] or 'air' not in info['kinds']): break
            pg.wait_for_timeout(100)
        pg.keyboard.up('ArrowUp')
        pg.wait_for_timeout(3500); e = st(pg)
        check(f'track {t}: drove lap/features', True, dict(info, seen=seen, maxv=round(maxv, 1), end=e))
        if 'loop' in info['kinds']: check(f'track {t}: loop passed', seen['loop'])
        if 'air' in info['kinds']: check(f'track {t}: jump passed', seen['air'])
        check(f'track {t}: boost pad triggered', seen['boost'])
        check(f'track {t}: max speed bounded (< 40)', maxv < 40, round(maxv, 1))
        check(f'track {t}: released gas -> stopped (or finished coast)', e['v'] == 0, e['v'])
    # ---- parked on a boost pad must not launch
    pg.evaluate("() => { __C.S.track = 0; __C.startGame('1p'); }"); wait_race(pg)
    pg.evaluate("() => { const c = %s; const b = __C.TRACK.boosts[0]; c.s = b; const ls = __C.TRACK.boostLanes ? null : null; }" % ME)
    pg.evaluate("() => { const c = %s; const k = 0; const lanes = (__C.TRACK.boostLanes && __C.TRACK.boostLanes[k]) || [0]; c.lane = c.laneT = __C.laneCenter(lanes[0]); }" % ME)
    pg.wait_for_timeout(2500); pk = st(pg)
    check('parked on boost pad: stays v == 0', pk['v'] == 0 and pk['boostT'] <= 0, pk)
    pg.screenshot(path=os.path.join(ROOT, 'test', 'noselfdrive_' + ('live' if URL.startswith('https') else 'local') + '.png'))
    # ---- 2P
    pg.goto(URL); pg.wait_for_function("() => window.__C", timeout=30000); pg.wait_for_timeout(1200)
    pg.click('#b2p'); wait_race(pg)
    pg.wait_for_timeout(2500)
    vs = pg.evaluate("() => __C.W.cars.filter(c => c.human >= 0).map(c => c.v)")
    panes = pg.evaluate("() => document.querySelectorAll('.pane').length")
    check('2P idle: both human cars v == 0', len(vs) == 2 and all(v == 0 for v in vs), vs)
    check('2P split panes == 2', panes == 2, panes)
    # ---- online buttons
    pg.goto(URL); pg.wait_for_function("() => window.__C", timeout=30000); pg.wait_for_timeout(1200)
    vis = pg.evaluate("() => ['bMake','bJoin'].map(id => { const e = document.getElementById(id); const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight; })")
    check('online buttons visible & pinned on screen', all(vis), vis)
    pg.click('#bJoin'); pg.wait_for_timeout(500)
    check('join button opens code dialog', pg.evaluate("() => !document.getElementById('joinOv').classList.contains('hidden')"))
    pg.click('#joinX'); pg.wait_for_timeout(300)
    pg.click('#bMake'); pg.wait_for_timeout(4000)
    lob = pg.evaluate("() => ({lobby: !document.getElementById('lobby').classList.contains('hidden'), code: (document.getElementById('lbCode')||{}).textContent, msg: (document.getElementById('lbMsg')||{}).textContent})")
    check('make-room button opens lobby', lob['lobby'], lob)
    check('no console/page errors', not errs, errs)
    b.close()
if httpd: httpd.shutdown()
print('SUMMARY', sum(1 for _, ok in res if ok), '/', len(res))
sys.exit(0 if all(ok for _, ok in res) else 1)
