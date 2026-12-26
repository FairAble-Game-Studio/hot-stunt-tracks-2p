#!/usr/bin/env python3
# Playwright test for Hot Stunt Tracks 3D (2P)
import sys, threading, http.server, socketserver, os, functools
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else ''
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
passed, failed = [], []
def check(name, cond, info=''):
    (passed if cond else failed).append(name)
    print(('PASS ' if cond else 'FAIL ') + name + (('  ' + str(info)) if info != '' else ''), flush=True)

httpd = None
if len(sys.argv) <= 1:
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', 0), h)
    BASE = 'http://127.0.0.1:%d/' % httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

class Watch:
    def __init__(self, pg, local_origin):
        self.errs, self.ext = [], []
        pg.on('pageerror', lambda e: self.errs.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: self.errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
        def req(r):
            u = r.url
            if u.startswith(('data:', 'blob:', 'about:')): return
            if local_origin and u.startswith(local_origin): return
            if 'supabase.co' in u: return
            self.ext.append(u)
        pg.on('request', req)

def phone(b, w, h):
    ctx = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, device_scale_factor=2)
    return ctx, ctx.new_page()

def ev(pg, js, arg=None):
    return pg.evaluate(js, arg) if arg is not None else pg.evaluate(js)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    origin = BASE.split('/')[0] + '//' + BASE.split('/')[2]
    allw = []

    for (w, h) in [(375, 667), (390, 844), (667, 375), (844, 390)]:
        ctx, pg = phone(b, w, h); W = Watch(pg, origin); allw.append(W)
        pg.goto(BASE); pg.wait_for_timeout(1600)
        for sel in ['#bMake', '#bJoin']:
            bb = pg.locator(sel).bounding_box()
            ok = bb is not None and bb['x'] >= -0.5 and bb['y'] >= -0.5 and bb['x'] + bb['width'] <= w + 0.5 and bb['y'] + bb['height'] <= h + 0.5 and pg.locator(sel).is_visible()
            check(f'menu {w}x{h} {sel} fully visible without scrolling', ok, bb)
        ctx.close()

    ctx, pg = phone(b, 844, 390); W = Watch(pg, origin); allw.append(W)
    pg.goto(BASE); pg.wait_for_timeout(1500)
    n = ev(pg, "() => __C.CARS.length")
    check('fleet has 60 toy cars', n == 60, n)
    cats = ev(pg, "() => [0,1,2,3,4,5].map(k => __C.CARS.filter(c => c.cat === k).length)")
    check('6 categories of 10 cars', cats == [10, 10, 10, 10, 10, 10], cats)
    label = pg.locator('.cat').first.inner_text()
    check('menu label uses CARS.length (60)', '60' in label, label)
    cards = pg.locator('#grid .card[data-s]').count()
    check('all 60 cars listed on menu', cards == 60, cards)
    rendered = ev(pg, """() => {
      let ok = 0;
      for (let i = 0; i < __C.CARS.length; i++) {
        const m = __C.buildCar(__C.CARS[i], null);
        let meshes = 0; m.traverse(o => { if (o.isMesh) meshes++; });
        if (meshes >= 3) ok++;
      }
      return ok;
    }""")
    check('all 60 cars build a 3D model', rendered == 60, rendered)
    picked = 0
    for i in range(60):
        pg.locator(f'#grid .card[data-s="{i}"]').click()
        if ev(pg, "() => __C.S.car") == i:
            picked += 1
    check('all 60 cars selectable', picked == 60, picked)
    pg.locator('#grid .card[data-s="0"]').click()

    # preset tracks
    for ti, name in [(0, 'Giant Loop Arena'), (1, 'Corkscrew Speedway'), (2, 'Mega Jump Sky Track')]:
        ev(pg, "(t) => { __C.S.track = t; }", ti)
        pg.click('#b1p'); pg.wait_for_timeout(700)
        pg.wait_for_function("() => __C.W.phase === 'race'", timeout=15000)
        check(name + ' starts', ev(pg, "() => __C.G.state === 'play' && __C.W.trackIdx === " + str(ti)))
        pg.keyboard.down('ArrowUp')
        s0 = ev(pg, "() => __C.paneCar(0).s")
        pg.wait_for_timeout(4500)
        info = ev(pg, """() => { const c = __C.paneCar(0); return { s: c.s, v: c.v, lap: c.lap, n: __C.W.cars.length }; }""")
        moved = info['s'] > s0 + 20 or info['lap'] > 0
        check(name + ' drives forward', moved, (round(s0, 1), round(info['s'], 1), round(info['v'], 1)))
        check(name + ' has 6 racers', info['n'] == 6, info['n'])
        pg.keyboard.up('ArrowUp')
        pg.evaluate("() => { const b = document.querySelector('.bt.pau'); }")
        # back to menu via reload to reset
        pg.goto(BASE); pg.wait_for_timeout(1200)

    # loop inversion, boost, cameras
    ev(pg, "() => { __C.S.track = 0; }")
    pg.click('#b1p'); pg.wait_for_timeout(800)
    pg.keyboard.down('ArrowUp')
    inv = False; boost = False; minNy = 1
    for k in range(180):
        pg.wait_for_timeout(150)
        r = ev(pg, """() => { const c = __C.paneCar(0); const f = __C.frameAt(c.s); return { kind: f.kind, ny: f.N.y, boost: c.boostT, hit: __C.W.cars.some(x => x.hitBoost > 0 || x.boostT > 0) ? 1 : 0, v: c.v, y: c.pos.y }; }""")
        if r['kind'] == 'loop':
            minNy = min(minNy, r['ny'])
            if r['ny'] < -0.5:
                inv = True
        if r.get('hit', 0) > 0 or (r['boost'] and r['boost'] > 0):
            boost = True
        if inv and boost:
            break
    check('360 loop turns the car upside down', inv, round(minNy, 2))
    check('speed booster gate activates', boost)
    modes = []
    for k in range(3):
        modes.append(ev(pg, "() => __C.G.camMode[0]"))
        pg.locator('.bt.cam').first.click(); pg.wait_for_timeout(250)
    check('camera cycles chase / hood / wide', modes == [0, 1, 2], modes)
    pg.keyboard.up('ArrowUp')
    ctx.close()

    # custom builder
    ctx, pg = phone(b, 844, 390); W = Watch(pg, origin); allw.append(W)
    pg.goto(BASE); pg.wait_for_timeout(1400)
    ev(pg, "() => { __C.S.custom = ['S','L','S','L']; }")
    pg.locator('#tabs button[data-t="trk"]').click(); pg.wait_for_timeout(300)
    pg.locator('#grid .card[data-w="3"]').click(); pg.wait_for_timeout(500)
    if not pg.locator('#buildOv').is_visible():
        pg.click('#b1p'); pg.wait_for_timeout(400)
    check('custom track builder opens', pg.locator('#buildOv').is_visible())
    for pid in ['O', 'C', 'B']:
        pg.locator(f'#bPieces button[data-p="{pid}"]').click(); pg.wait_for_timeout(150)
    custom = ev(pg, "() => __C.S.custom.slice()")
    check('builder adds loop, corkscrew and boost', all(x in custom for x in ['O', 'C', 'B']), custom)
    pg.click('#bPlay'); pg.wait_for_timeout(700)
    pg.wait_for_function("() => __C.W.phase === 'race'", timeout=15000)
    check('race starts on custom track', ev(pg, "() => __C.G.state === 'play' && __C.W.trackIdx === 3"))
    pg.keyboard.down('ArrowUp')
    s0 = ev(pg, "() => __C.paneCar(0).s")
    pg.wait_for_timeout(4000)
    s1 = ev(pg, "() => __C.paneCar(0).s + __C.paneCar(0).lap * __C.TRACK.len")
    check('custom track drives smoothly', s1 > s0 + 20, (round(s0, 1), round(s1, 1)))
    pg.keyboard.up('ArrowUp')
    ctx.close()

    # 2P split
    ctx, pg = phone(b, 844, 390); W = Watch(pg, origin); allw.append(W)
    pg.goto(BASE); pg.wait_for_timeout(1400)
    ev(pg, "() => { __C.S.track = 0; }")
    pg.click('#b2p'); pg.wait_for_timeout(1200)
    rects = ev(pg, "() => __C.G.rects.length")
    check('2P split-screen has 2 views', ev(pg, "() => __C.G.play === '2p'") and rects == 2, rects)
    flip0 = ev(pg, "() => __C.G.flip")
    pg.locator('.pane.p2 .bt.flp').click(); pg.wait_for_timeout(300)
    check('P2 screen flip toggles', ev(pg, "() => __C.G.flip") != flip0)
    pg.screenshot(path=os.path.join(ROOT, 'test', 'local_stunt_2p.png'))
    ctx.close()

    # online 2P
    ctx1, a = phone(b, 844, 390); W1 = Watch(a, origin); allw.append(W1)
    ctx2, c = phone(b, 844, 390); W2 = Watch(c, origin); allw.append(W2)
    a.goto(BASE); c.goto(BASE); a.wait_for_timeout(1400); c.wait_for_timeout(1400)
    a.evaluate("() => { __C.S.track = 0; }")
    a.click('#bMake'); a.wait_for_timeout(3500)
    code = a.locator('#lbCode').inner_text().strip()
    check('online room created', len(code) >= 4, code)
    c.click('#bJoin'); c.wait_for_timeout(300)
    c.fill('#codeIn', code)
    c.click('#joinGo'); c.wait_for_timeout(4000)
    ros = [ev(a, "() => __C.NET.ros.length"), ev(c, "() => __C.NET.ros.length")]
    check('online guest joined room', ros[0] >= 2 and ros[1] >= 2, ros)
    a.click('#lbGo'); a.wait_for_timeout(2500)
    st = [ev(a, "() => __C.G.state"), ev(c, "() => __C.G.state")]
    check('online race starts on both phones', st == ['play', 'play'], st)
    a.keyboard.down('ArrowUp'); c.keyboard.down('ArrowUp')
    a.wait_for_timeout(3500)
    sync = ev(c, "() => __C.W.cars.filter(x => x.mesh).length")
    check('online guest sees synced racers', sync >= 2, sync)
    a.keyboard.up('ArrowUp'); c.keyboard.up('ArrowUp')
    ctx1.close(); ctx2.close()

    # file offline
    ctx, pg = phone(b, 390, 844); W = Watch(pg, 'file:'); allw.append(W)
    pg.goto('file://' + ROOT + '/index.html'); pg.wait_for_timeout(1500)
    pg.evaluate("() => { __C.S.track = 0; }")
    pg.click('#b1p'); pg.wait_for_timeout(1200)
    check('offline file:// play works', ev(pg, "() => __C.G.state === 'play'"))
    ctx.close()

    if BASE.startswith('http'):
        ctx, pg = phone(b, 390, 844); W = Watch(pg, origin); allw.append(W)
        pg.goto(BASE); pg.wait_for_timeout(1500)
        swok = pg.evaluate("async () => { if (!('serviceWorker' in navigator)) return false; const r = await navigator.serviceWorker.ready; return !!r.active; }")
        check('service worker registered & active', swok)
        pg.reload(); pg.wait_for_timeout(1500)
        ctx.set_offline(True)
        try:
            pg.reload(); pg.wait_for_timeout(2000)
            pg.evaluate("() => { __C.S.track = 0; }")
            pg.click('#b1p'); pg.wait_for_timeout(1200)
            check('offline reload served from SW cache and playable', ev(pg, "() => __C.G.state === 'play'"))
        except Exception as e:
            check('offline reload served from SW cache and playable', False, str(e)[:120])
        ctx.set_offline(False)
        ctx.close()
    b.close()

errs = [e for w in allw for e in w.errs]
ext = [u for w in allw for u in w.ext]
check('0 console/page errors', len(errs) == 0, errs[:6])
check('0 external requests (except online Supabase realtime)', len(ext) == 0, ext[:6])
print(f'\nRESULT: {len(passed)}/{len(passed)+len(failed)} passed, {len(failed)} failed; errors={len(errs)} external={len(ext)}')
if httpd: httpd.shutdown()
sys.exit(1 if failed else 0)
