"""Keyboard, reflow and in-place plot magnification with disposable saves."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
sizes = [(320, 568), (360, 800), (390, 844), (768, 1024),
         (1024, 768), (1366, 768), (1920, 1080), (2560, 1440)]

with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(
        ['node', str(root / 'game/server.mjs'), '--ready-file', '-', '--port', '0',
         '--no-idle-exit', '--no-runtime-file'],
        env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state}, text=True, stdout=subprocess.PIPE)
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        p = browser.new_page(viewport={'width': 320, 'height': 568}, has_touch=True,
                             device_scale_factor=2, reduced_motion='reduce')
        p.set_default_timeout(10000)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))

        def btn(name):
            return p.get_by_role('button', name=name, exact=True)

        def fit(label):
            for width, height in sizes:
                p.set_viewport_size({'width':width, 'height':height})
                actual = p.evaluate('document.documentElement.scrollWidth')
                assert actual <= width, (label, width, actual)
            p.set_viewport_size({'width':320, 'height':568})

        def visible_focus():
            assert p.evaluate("""() => {
                const f = document.activeElement, r = f.getBoundingClientRect();
                return f !== document.body && f.contains(document.elementFromPoint(
                    (r.left + r.right) / 2, (r.top + r.bottom) / 2));
            }"""), p.evaluate('document.activeElement.outerHTML.slice(0,200)')

        p.goto(base)
        btn('New Voyage').press('Enter')
        p.locator('.slot').first.press('Enter')
        btn('Female').press('Enter')
        btn('Begin voyage').press('Enter')
        btn('Skip').wait_for()
        p.keyboard.press('Tab')
        assert btn('Skip').evaluate('el => document.activeElement === el')
        p.keyboard.press('Enter')
        p.locator('.landing-scene').wait_for()
        for _ in range(10):
            if p.locator('.vn-choices').is_visible(): break
            p.keyboard.press('Enter')
        visible_focus()
        for _ in range(6):
            if p.evaluate("document.activeElement.innerText === 'Step ashore'"):
                break
            p.keyboard.press('Tab')
            visible_focus()
        assert p.evaluate("document.activeElement.innerText === 'Step ashore'")
        p.keyboard.press('Enter')
        p.locator('.landing-scene').wait_for(state='detached')
        p.keyboard.press('Escape')
        btn('Settings').click()
        p.get_by_label('Text size (%)').select_option(label='150')
        p.get_by_label('Movement keys').select_option(label='ESDF')
        p.keyboard.press('Escape')
        p.keyboard.press('Escape')
        p.locator('.world-places summary').click()
        fit('Places')
        p.evaluate("""() => {
            const w = window.__octopi.world;
            w.travel(w.find('keeper','f01-randomness'));
        }""")
        p.locator('.world-dialog:visible').wait_for()
        for _ in range(12):
            if p.locator('.vn-choices').is_visible():
                break
            p.locator('.vn-box').press('Enter')
        p.locator('.vn-choices .primary').press('Enter')
        p.locator('.scene-lesson').wait_for()
        visible_focus()
        if not p.evaluate("document.activeElement.innerText === 'Continue'"):
            p.keyboard.press('Tab')
        visible_focus()
        assert p.evaluate("document.activeElement.innerText === 'Continue'")
        p.keyboard.press('Enter')
        p.locator('.step-predict').wait_for()
        visible_focus()

        for page in ['pool', 'camp']:
            p.goto(base + '?slot=1#/' + page)
            p.locator('.pool-draw' if page == 'pool' else '.companion-card').first.wait_for()
            fit(page)

        # Changing a party member near the bottom must not restart the Camp screen.
        owned = {name: {'n': 1} for name in ['laplace','bernoulli','pascal','alhaytham']}
        owned['bernoulli']['n'] = 2
        camp = {'traveller': 'female', 'gacha': {'owned': owned, 'party': ['laplace','bernoulli'],
                                                 'protection': {'rare': True}}}
        Path(state, 'progress-3.json').write_text(json.dumps({'version': 2, 'game': camp}))
        p.goto(base + '?slot=3#/pool')
        p.locator('.pool-protected').wait_for()
        p.get_by_text('Scientist upgrades', exact=True).click()
        p.get_by_text('Summon odds and duplicates', exact=True).click()
        fit('Tide Pool with protection and upgrades')
        btn('Camp').click()
        p.locator('.companion-card .scientist-upgrades').first.wait_for()
        fit('Camp with upgrades')
        chips = p.locator('.companion-card .chip')
        last = chips.last
        last.focus()
        visible_focus()
        assert p.evaluate('window.scrollY > 0')
        last.press('Enter')
        assert last.get_attribute('aria-pressed') == 'true'
        assert chips.nth(2).is_disabled()
        assert last.evaluate('el=>document.activeElement===el && window.scrollY>0')
        last.press('Enter')
        assert last.get_attribute('aria-pressed') == 'false' and chips.nth(2).is_enabled()
        visible_focus()

        # Enter a real chamber with a disposable unlocked encounter. Substitute
        # the roster names in the same header to exercise the longest labels.
        foe = {'monster': 0, 'visits': ['h', 'x0'], 'solved': 10}
        foe['field'] = dict(attempt=1, last='foundations-post-x0', run=1, cleared=['foundations-post-x0'])
        game = {'traveller': 'female', 'battle': {'foes': {'foundations': foe}}}
        Path(state, 'progress-2.json').write_text(json.dumps({'version': 2, 'game': game, 'lessons': {k: {'done': True} for k in ('f01-randomness','f02-conditional')}}))
        p.goto(base + '?slot=2#/world')
        p.locator('.world-canvas').wait_for()
        p.evaluate("""() => {
            const w = window.__octopi.world, o = w.find('monster');
            w.place(o.x, o.y + 1);
        }""")
        p.locator('.world-canvas').press('Enter')
        floor = p.locator('.chamber-floor')
        assert 'E S D F' in floor.get_attribute('aria-label')
        for width, height in sizes[:5]:
            p.set_viewport_size(dict(width=width, height=height))
            overlap = p.evaluate("""async () => {
                const {ROSTER} = await import('/octopi/game/lib/battle.js');
                const label = document.querySelector('.chamber-label');
                const button = document.querySelector('.chamber-exit');
                const name = label.querySelector('strong'), original = name.textContent;
                const offenders = ROSTER.filter(m => {
                    name.textContent = m.name;
                    const a = label.getBoundingClientRect(), b = button.getBoundingClientRect();
                    return a.right > b.left && a.top < b.bottom && a.bottom > b.top;
                }).map(m => m.name);
                name.textContent = original;
                return offenders;
            }""")
            assert not overlap, (width, overlap)
        p.set_viewport_size(dict(width=320, height=568))
        p.keyboard.press('Escape')

        def step(lesson, key):
            p.goto(base + '?test#/lesson/' + lesson)
            p.wait_for_function('id => window.__octopi?.player?.view?.lesson.id === id', arg=lesson)
            p.evaluate("""async key => {
                const pl = window.__octopi.player;
                pl.go(pl.items.findIndex(i => i.lesson.steps[i.index].id === key));
                await pl.ready;
            }""", key)

        step('f08-pvalue', 'test-recipe')
        fit('order')
        rows = p.locator('.order-item')
        rows.nth(1).locator('.up').press('Enter')
        assert rows.first.locator('.down:focus').count()
        visible_focus()
        rows.nth(rows.count()-2).locator('.down').press('Space')
        assert rows.last.locator('.up:focus').count()
        visible_focus()
        for lesson, key in [('mm18-jacobians', 'jacobian-entries'), ('f02-conditional', 'count-table')]:
            step(lesson, key)
            fit(lesson)
            labels = p.locator('.numeric.cell').evaluate_all("""cells => cells.map(c => {
                const refs = c.getAttribute('aria-describedby').split(' ');
                if (!refs.every(id => document.getElementById(id)?.matches('th[scope]'))) return null;
                return c.getAttribute('aria-label');
            })""")
            assert len(labels) >= 2 and all(labels) and len(labels) == len(set(labels)), labels
            p.locator('.numeric.cell').last.focus()
            visible_focus()

        # Render the whole course's table inputs offscreen. Restrict accessible
        # descriptions to the given headers, never the hidden target values.
        counts = p.evaluate("""async () => {
            const {StepView}=await import('/octopi/game/runtime/player.js');
            const {allLessons}=await import('/octopi/content/course.js');
            const {loadLesson}=await import('/octopi/app/runtime/lessons.js');
            let tables=0, inputs=0;
            for (const {id,track} of allLessons()) {
                const {lesson,ctx}=await loadLesson(track,id);
                for (const step of lesson.steps.filter(s=>s.kind==='table')) {
                    const inputEl=document.createElement('div');
                    StepView.prototype.buildTable.call({step,ctx,inputEl});
                    const names=new Set();
                    for (const cell of inputEl.querySelectorAll('input')) {
                        const name=cell.getAttribute('aria-label');
                        const headers=(cell.getAttribute('aria-describedby')||'').split(' ').filter(Boolean);
                        if (!/^Row [0-9]+, column [0-9]+$/.test(name) || names.has(name) ||
                            cell.value || cell.title || cell.placeholder ||
                            headers.some(key=>!inputEl.querySelector('th[scope]#'+key)))
                            throw Error(id+' exposed an unexpected table cue');
                        names.add(name);
                        inputs++;
                    }
                    tables++;
                }
            }
            return [tables,inputs];
        }""")
        assert counts == [75, 270], counts
        print('Table questions and initially blank labelled cells', counts)

        for lesson, key in [('f11-correlation','flip-correlation'),
                            ('mm32-svm-margin','only-support-vectors-matter'),
                            ('c08-chains-forks-colliders','redraw-chain-equivalent')]:
            step(lesson, key)
            fit(lesson)
            plot = p.locator('.w-plot').first
            state_of_plot = lambda: p.evaluate('window.__octopi.view().widget.getState()')
            before = state_of_plot()
            btn('Enlarge plot').press('Enter')
            p.keyboard.press('Tab')
            assert plot.evaluate('e => e === document.activeElement && e.scrollWidth > e.clientWidth')
            p.keyboard.press('ArrowRight')
            # Finish the keyboard pan before measuring a point for the mouse drag.
            p.locator('.w-plot.enlarged').evaluate("""async e => {
                for (let n=0, still=0; n<40 && still<3; n++) {
                    const x=e.scrollLeft;
                    await new Promise(requestAnimationFrame);
                    still=x>0 && x===e.scrollLeft ? still+1 : 0;
                }
            }""")
            assert plot.evaluate('e=>e.scrollLeft > 0')
            assert plot.evaluate("""e => {
                e.scrollLeft = e.scrollWidth;
                const legend = e.querySelector('.legend');
                return !legend?.clientWidth || legend.getBoundingClientRect().left >= e.getBoundingClientRect().left - 1;
            }""")
            assert p.evaluate('document.documentElement.scrollWidth') == 320
            assert state_of_plot() == before
            if lesson == 'f11-correlation':
                dot = p.locator('circle.draggable').first
                dot.scroll_into_view_if_needed()
                box = dot.bounding_box()
                x, y = box['x'] + box['width']/2, box['y'] + box['height']/2
                p.mouse.move(x, y)
                p.mouse.down()
                p.mouse.move(x+18, y-18, steps=4)
                p.mouse.up()
                moved = state_of_plot()['points'][0]
                assert moved['x'] > before['points'][0]['x'] and moved['y'] > before['points'][0]['y']
                for direction, axis, bound in [('Right', 'x', 10), ('Up', 'y', 10),
                                               ('Left', 'x', 0), ('Down', 'y', 0)]:
                    for _ in range(11):
                        p.keyboard.press('Shift+Arrow' + direction)
                    assert state_of_plot()['points'][0][axis] == bound
                    assert dot.evaluate("""e => {
                        const frame = e.closest('.w-plot').getBoundingClientRect();
                        const r = e.getBoundingClientRect();
                        // The focus ring must also clear the scrollport edges.
                        return document.activeElement === e && r.left >= frame.left + 4 &&
                            r.right <= frame.right - 4 && r.top >= 4 && r.bottom <= innerHeight - 4;
                    }"""), direction
                    visible_focus()
                for axis in ['x', 'y']:
                    control = btn('Increase ' + axis)
                    control.press('Enter')
                    assert control.evaluate('e => e === document.activeElement')
                    assert state_of_plot()['points'][0][axis] > 0
                    visible_focus()
            changed = state_of_plot()
            btn('Fit plot').tap()
            assert state_of_plot() == changed and not p.locator('.w-plot.enlarged').count()
        assert not errors, errors
        print('Passed landing and scene focus, eight sizes, chamber, reorder, table labels, plot pan/zoom and drag.')
        browser.close()
    finally:
        server.terminate()
        server.wait()
