"""Test world controls and delayed artwork using Chromium and disposable saves."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
sizes = [(320, 568), (360, 800), (390, 844), (768, 1024),
         (1024, 768), (1366, 768), (1920, 1080), (2560, 1440)]


def capture(page, name):
    if out := os.getenv('OCTOPI_TEST_SHOTS'):
        Path(out).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(out) / f'world-{name}.png')


def enter(page, url):
    page.set_default_timeout(10000)
    page.goto(url + '?test#/world', wait_until='domcontentloaded')
    page.wait_for_function('window.__octopi?.ready && window.__octopi.world')
    page.evaluate('window.W = window.__octopi.world')


def controls(page):
    canvas = page.locator('.world-canvas')
    for layout, scale in [('WASD', 85), ('ZQSD', 115), ('ESDF', 100)]:
        page.keyboard.press('Escape')
        page.get_by_role('button', name='Settings', exact=True).click()
        page.get_by_label('Movement keys').select_option(label=layout)
        page.get_by_label('Display scale').select_option(label=str(scale))
        page.get_by_role('button', name='Back', exact=True).click()
        page.get_by_role('button', name='Resume', exact=True).click()
        assert ' '.join(layout) in canvas.get_attribute('aria-label')
        for w, h in sizes:
            page.set_viewport_size(dict(width=w, height=h))
            tiles = page.evaluate("""async () => {
                const result = [];
                for (let i=0; i<3; i++) {
                    W.setZoom(i);
                    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                    result.push(W.state().T);
                }
                return result;
            }""")
            assert 24 <= tiles[0] < tiles[1] < tiles[2] <= 84, (w, scale, tiles)
            if scale == 100:
                print(w, page.evaluate('devicePixelRatio'), tiles)
        page.set_viewport_size(dict(width=390, height=844))
        page.evaluate('W.setZoom(1)')
    for selector in ('.world-map', '.world-dialog'):
        if selector == '.world-map':
            page.keyboard.press('m')
        else:
            page.evaluate("W.talk({title:'Test dialogue', lines:['First', 'Second']})")
        page.locator(selector).wait_for()
        assert canvas.evaluate('e => e.inert') and page.locator('.world-hint').evaluate('e => e.inert')
        for key in ['Shift+Tab', 'Tab', 'Tab', 'Shift+Tab']:
            page.keyboard.press(key)
            assert page.locator(selector).evaluate('e => e.contains(document.activeElement)')
        page.keyboard.press('Escape')
        assert canvas.evaluate('e => !e.inert && e === document.activeElement')


def steering(page):
    canvas = page.locator('.world-canvas')
    canvas.evaluate("""c => {
        window.events = [];
        for (const k of ['pointerdown','pointermove','pointercancel','pointerup'])
            c.addEventListener(k, e => events.push(k));
    }""")
    box = canvas.bounding_box()
    st = page.evaluate('W.state()')
    x = box['x'] + (st['x'] - st['cam']['x']) * st['T']
    y = box['y'] + (st['y'] - st['cam']['y']) * st['T']
    cdp = page.context.new_cdp_session(page)

    def send(kind, dy=None):
        points = [] if dy is None else [dict(x=x, y=y+dy)]
        cdp.send('Input.dispatchTouchEvent', dict(type=kind, touchPoints=points))

    send('touchStart', 4 * st['T'])
    send('touchCancel')
    assert not page.evaluate('W.busy()'), 'A cancelled touch left a route active'
    send('touchStart', 0)
    for i in range(1, 25):
        send('touchMove', i * 7)
        page.wait_for_timeout(35)
    send('touchEnd')
    page.wait_for_function('!W.busy()')
    distance = page.evaluate('W.state().y') - st['y']
    events = page.evaluate('events.slice(events.lastIndexOf("pointerdown"))')
    assert events[-1] == 'pointerup' and distance > 2, (distance, events)
    print('Touch', events.count('pointermove'), 'moves,', round(distance, 2), 'tiles')
    page.touchscreen.tap(x, y + st['T'])
    page.wait_for_function('!W.busy() && W.state().y < ' + str(st['y'] + 2))


def delayed_art(page, url):
    # Hold the main sheets and the alternate engraved desk until all three
    # fallback silhouettes have actually been painted on the game canvas.
    held = []
    page.route('**/night/{remnants,strongholds,places}.png', held.append)
    page.route('**/scenery/desk.png', held.append)
    enter(page, url)
    # Check the relief at native resolution as well as the actual scene.
    # Contact shading follows the step or feet, with light between desk legs.
    page.evaluate("""async () => {
        const {spareDesk,spareDoor,spareResident}=await import('/octopi/game/lib/world-fallbacks.js');
        const {drawStructure}=await import('/octopi/game/lib/grounding.js');
        for(const make of [spareDesk,spareDoor,spareResident]) {
            const s=make(), w=s.width, h=s.height;
            const ctx=s.getContext('2d');
            if (s!==make()) throw Error('uncached fallback');
            for(let y=0;y<h;y++) {
                if (!ctx.getImageData(0,y,w,1).data.some((v,i)=>i%4===3 && v))
                    throw Error('disconnected horizontal band');
            }
            if(make===spareResident) continue;
            const canvas=document.createElement('canvas');
            canvas.width=w; canvas.height=h+3;
            const g=canvas.getContext('2d');
            const alpha=x=>g.getImageData(x,h,1,1).data[3];
            const {baseline}=drawStructure(g,s,w/2,h,w,[1,h/w]);
            if(baseline!==h || !alpha(2) || !alpha(w-3) || !!alpha(w/2)!==(make===spareDoor))
                throw Error('incorrect fallback ground contact');
        }
    }""")
    page.locator(".world-banner").wait_for(state="hidden")
    palettes = {'monster': [194,120,67], 'resident': [78,151,148], 'scout': [116,67,62]}
    for phase in ('delayed', 'recovered'):
        for kind, rgb in palettes.items():
            page.evaluate('k => {const o = W.find(k); W.place(o.x,o.y+2)}', kind)
            page.wait_for_function("""([kind, rgb, expected]) => {
                const s = W.state(), o = W.find(kind), t = s.T;
                const c = document.querySelector('.world-canvas');
                const pixels = c.getContext('2d').getImageData(
                    (o.x-s.cam.x)*t, (o.y-.5-s.cam.y)*t, t, t*1.5).data;
                let n = 0;
                for(let i=0; i<pixels.length; i+=4) {
                    if (pixels[i]===rgb[0] && pixels[i+1]===rgb[1] && pixels[i+2]===rgb[2]) n++;
                }
                return (n > 12) === expected && Math.abs(o.x+.5 - s.cam.x - c.width/(2*t)) < 1;
            }""", arg=[kind, rgb, phase == 'delayed'])
            capture(page, f'{phase}-{kind}')
        if phase == 'delayed':
            assert len(held) == 4, [r.request.url for r in held]
            for route in held:
                route.continue_()
            page.wait_for_load_state('load')
    assert not page.evaluate('__octopi.errors')


with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state})
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        for dpr, motion in [(2, 'reduce'), (1, 'no-preference')]:
            p = browser.new_page(bypass_csp=True, viewport=dict(width=390, height=844), has_touch=True, is_mobile=True,
                                 device_scale_factor=dpr, reduced_motion=motion)
            if dpr == 2:
                p.add_init_script("""localStorage.setItem('octopi-game-world', JSON.stringify({
                    keys:null, zoom:99, text:0, scale:'oops', quiet:true
                }))""")
            enter(p, base)
            if dpr == 2:
                assert p.evaluate("""async () => {
                    const {prefs} = await import('/octopi/game/lib/preferences.js');
                    return prefs.quiet && W.state().zoom === 1 && W.state().T === 34 &&
                      document.documentElement.style.fontSize === '100%';
                }""")
                p.locator('.world-banner').wait_for()
                assert p.locator('.world-banner').inner_text() == p.locator('.world-stage > .sr-only').inner_text()
                assert p.locator('.world-hint').is_hidden()
                capture(p, 'phone-banner')
                p.locator('.world-hint').wait_for()
                capture(p, 'phone-hint')
                steering(p)
            controls(p)
            assert not p.evaluate('__octopi.errors')
            p.close()
        delayed_art(browser.new_page(bypass_csp=True, viewport=dict(width=1024, height=768), reduced_motion='reduce'), base)
        print('World controls and delayed artwork passed')
    finally:
        server.terminate()
        server.wait()
