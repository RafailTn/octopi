"""Move real lesson points with keys and touch. All progress is disposable."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-idle-exit', '--no-runtime-file'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state})
    try:
        url = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        page = browser.new_page(reduced_motion='reduce', has_touch=True, bypass_csp=True)
        page.set_default_timeout(12000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))

        def step(lesson, sid):
            page.goto(url + '?test#/lesson/' + lesson)
            page.wait_for_function('id=>window.__octopi?.player?.view?.lesson.id===id', arg=lesson)
            page.evaluate("""async sid=>{
              const p=window.__octopi.player;
              p.go(typeof sid==='number'?sid:p.lesson.steps.findIndex(s=>s.id===sid));
              await p.ready;
            }""", sid)
            page.locator('circle.draggable').first.wait_for()

        def widget():
            return page.evaluate('window.__octopi.view().widget.getState()')

        def check():
            page.keyboard.press('Enter')
            page.wait_for_function('window.__octopi.view().passed')

        def capture(name):
            if 'OCTOPI_TEST_SHOTS' in os.environ:
                path = Path(os.environ['OCTOPI_TEST_SHOTS'])
                path.mkdir(exist_ok=True, parents=True)
                page.evaluate('document.fonts.ready')
                page.locator('.w.fnplot').evaluate("el=>el.scrollIntoView({block:'center'})")
                page.screenshot(path=str(path/(name+'.png')))

        dots = page.locator('circle.draggable')
        for width, height in [(1280, 900), (320, 568)]:
            page.set_viewport_size({'width':width, 'height':height})
            step('f11-correlation', 'flip-correlation')
            initial = widget()['points']
            index = max(range(len(initial)), key=lambda i:initial[i]['x'])
            dot = dots.nth(index)
            dot.focus()
            capture(f'f11-{width}')
            assert 'arrow keys' in dot.get_attribute('aria-label')
            assert page.locator('.point-picker select').evaluate('el=>el.selectedIndex') == index
            for key in ['Shift+ArrowRight', 'Shift+ArrowDown']:
                for _ in range(10):
                    page.keyboard.press(key)
            assert dot.evaluate('el=>el===document.activeElement')
            result = widget()
            assert result['r'] < 0 and result['points'][index] == {'x':10, 'y':0}
            assert sum(a != b for a,b in zip(initial, result['points'])) == 1
            check()

            step('mm32-svm-margin', 'only-support-vectors-matter')
            dots.first.focus()
            capture(f'mm32-{width}')
            for _ in range(4):
                page.keyboard.press('Shift+ArrowLeft')
                page.keyboard.press('Shift+ArrowUp')
            assert widget()['moved'] and dots.first.evaluate('el=>el===document.activeElement')
            check()

        step('f11-correlation', 'flip-correlation')
        initial = widget()['points']
        picker = page.locator('.point-picker select')
        picker.focus()
        page.keyboard.press('Enter')
        page.keyboard.press('Escape')
        assert page.evaluate('window.__octopi.view().tries') == 0
        picker.select_option(index=2)
        page.get_by_role('button', name='Increase x', exact=True).tap()
        changed = widget()['points']
        assert abs(changed[2]['x']-initial[2]['x']-.1) < 1e-10
        assert changed[2]['y'] == initial[2]['y'] and changed[0] == initial[0]
        page.get_by_role('slider', name='y coordinate').tap()
        assert widget()['points'][2]['y'] != changed[2]['y']
        assert page.locator('.w.fnplot').evaluate('el=>el.scrollWidth<=el.clientWidth')
        assert page.locator('.point-axis button').first.bounding_box()['height'] >= 32

        step('f05-summaries', 2)
        initial = widget()['points'][0]
        dots.first.focus()
        page.keyboard.press('ArrowRight')
        assert widget()['points'][0]['x'] > initial['x'] and widget()['points'][0]['y'] == .3
        assert page.locator('.point-axis').count() == 1

        # A cancelled drag and a destroyed widget must both release capture,
        # even if no pointerup reaches the dot.
        page.set_viewport_size({'width':1280, 'height':900})
        step('mm32-svm-margin', 'only-support-vectors-matter')
        dot = dots.first
        dot.scroll_into_view_if_needed()
        for cancel in [True, False]:
            box = dot.bounding_box()
            x, y = box['x']+box['width']/2, box['y']+box['height']/2
            initial = widget()['points']
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x-40, y-10)
            changed = widget()['points']
            assert changed != initial and dot.evaluate('el=>el.hasPointerCapture(1)')
            if cancel:
                dot.dispatch_event('pointercancel', {'pointerId':1})
            else:
                page.evaluate('window.__octopi.view().widget.destroy()')
            assert not dot.evaluate('el=>el.hasPointerCapture(1)')
            page.mouse.move(x-80, y-20)
            page.mouse.up()
            assert widget()['points'] == changed
        # Repeated redraws and remounts in the same document must release
        # their old points and event listeners. Compare after warm-up and GC.
        cdp = page.context.new_cdp_session(page)
        samples = []
        for i in range(13):
            step('f11-correlation', 'flip-correlation')
            dots.first.press('ArrowRight')
            step('mm32-svm-margin', 'only-support-vectors-matter')
            dots.first.press('ArrowLeft')
            if i in (2, 5, 12):
                cdp.send('Runtime.discardConsoleEntries')
                cdp.send('HeapProfiler.collectGarbage')
                samples.append(cdp.send('Memory.getDOMCounters'))
        print('Point remounts after GC', samples)
        for key in ('nodes', 'jsEventListeners'):
            assert samples[-1][key] <= 1.25 * max(s[key] for s in samples[:-1]), key
        assert samples[-1]['documents'] == 1
        assert not errors and not page.evaluate('window.__octopi.errors')
        print('F11 and MM32 keyboard grades at 1280 and 320, touch, F05 fixed row, cancellation and disposal passed')
        browser.close()
    finally:
        server.terminate()
        server.wait()
