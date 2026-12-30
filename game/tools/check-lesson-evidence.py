"""Check the evidence a learner can read, keyboard controls, and credit in a scene."""
import json
import math
import os
from pathlib import Path
import re
import subprocess
import tempfile

from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(
        ['node', str(root / 'game/server.mjs'), '--ready-file', '-', '--port', '0',
         '--no-idle-exit', '--no-runtime-file'],
        env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state}, text=True, stdout=subprocess.PIPE)
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        p = browser.new_page(reduced_motion='reduce')
        p.set_default_timeout(6000)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto(base)
        p.get_by_role('button', name='New Voyage', exact=True).wait_for()

        def lesson(id, step):
            p.evaluate("""async ([id, step]) => {
                const {Player} = await import('/octopi/game/runtime/player.js');
                const {present} = await import('/octopi/game/lib/records.js');
                const {loadLesson} = await import('/octopi/app/runtime/lessons.js');
                const {findLesson} = await import('/octopi/content/course.js');
                const source = await loadLesson(findLesson(id).track, id);
                const lesson = present(source.lesson);
                const index = lesson.steps.findIndex(s => s.id === step || s.title === step);
                if (index < 0) throw Error(step);
                window.practice?.destroy();
                window.earned = [];
                window.practice = new Player(document.getElementById('app'), {
                    layout: 'scene', title: lesson.title, lesson, game: {instrument:{instrument:'Bench'}},
                    items: [{lesson, index, ctx:source.ctx}, {lesson, index:0, ctx:source.ctx}],
                    onAnswer: r => window.earned.push(r)
                });
                await practice.ready;
            }""", [id, step])
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), id

        def setting(values):
            p.evaluate('v => practice.view.widget.setState(v)', values)

        def credited():
            assert p.evaluate('earned.length === 1 && earned[0].firstTry'), p.evaluate('earned')
            assert p.get_by_role('button', name='Continue', exact=True).is_enabled()

        for width, height in [(1366, 768), (412, 865)]:
            p.set_viewport_size(dict(width=width, height=height))
            lesson('mm39-svm-numerical', 'effect-of-c')
            cards = p.locator('.fit-card')
            assert cards.count() == 3
            p.locator('.fit-report summary').press('Enter')
            rows = p.locator('.fit-table tbody tr')
            assert rows.count() == 60
            assert p.locator('.fit-table tbody th[scope=row]').count() == 60
            values = []
            for j in range(3):
                # Compute solely from the visible weights and individual status cells.
                card = cards.nth(j).inner_text()
                w = re.search(r'w = \(([^)]+)\)', card)[1].split(', ')
                support = [i + 1 for i, status in enumerate(p.locator(
                    f'.fit-table tbody td:nth-child({j+3})').all_text_contents()) if status == 'Yes']
                assert support == [int(x) for x in re.findall(r'\d+', card.split('Support point IDs')[1])]
                values.extend([f'{1/math.hypot(*map(float, w)):.2f}', str(len(support))])
            p.locator('.fit-report summary').press('Enter')
            cells = p.locator('input.numeric.cell')
            assert cells.count() == len(values)
            for i, value in enumerate(values):
                assert not cells.nth(i).input_value()
                cells.nth(i).fill(value)
            p.get_by_role('button', name='Check', exact=True).click()
            credited()

            # The existing three-miss fallback still records assisted credit.
            lesson('mm39-svm-numerical', 'effect-of-c')
            for i in range(len(values)):
                cells.nth(i).fill('0')
            for _ in range(3):
                p.get_by_role('button', name='Check', exact=True).click()
            p.get_by_role('button', name='Show the answer', exact=True).click()
            assert [cells.nth(i).input_value() for i in range(len(values))] == values
            assert p.evaluate('earned.length === 1 && !earned[0].firstTry')

            lesson('m30-maxent-links', 'link-step')
            p.locator('[data-ctl=at]').press('Home')
            assert '0.0042' in p.locator('.w-readout').inner_text()
            p.get_by_role('button', name='Check', exact=True).click()
            p.locator('select').select_option('log')
            assert 'ratio' in p.locator('.w-readout').inner_text()
            credited()

            lesson('m30-maxent-links', 'link-step')
            p.get_by_role('button', name='Check', exact=True).click()
            assert p.evaluate('earned.length === 0 && practice.view.tries === 1')

            lesson('mm40-expectation-independence', 'Change the pairing')
            assert p.locator('.w-readout .katex').count() == 4
            assert p.locator('.w-readout strong').count() == 3
            assert '$' not in p.locator('.w-readout').inner_text()

            lesson('mm06-linear-maps', 'find-kernel-vector')
            assert 'w = col 1' in p.locator('.linmap-plot').text_content()
            p.locator('.handle-xy').press('ArrowDown')
            assert 'w = col 1' not in p.locator('.linmap-plot').text_content()

            lesson('mm13-cholesky-diagonalisation', 'Split, stretch, add')
            dot = p.get_by_role('slider', name='the arrow w')
            dot.click()
            start = dot.get_attribute('aria-valuetext')
            p.keyboard.press('ArrowRight')
            assert start != dot.get_attribute('aria-valuetext')
            assert dot.evaluate("""g => g === document.activeElement &&
                getComputedStyle(g.querySelector('.hit')).stroke !== 'none'""")
            p.keyboard.press('ArrowUp')
            credited()

            lesson('f01-randomness', 'Three sequences')
            setting({'n': 5000})
            for _ in range(3):
                p.get_by_role('button', name='New sequences').click()
                deviation = p.evaluate('practice.view.widget.getState().maxDev.toFixed(3)')
                assert deviation in p.locator('.scene-said').inner_text()
                credited()

            lesson('f02-conditional', 'Recalibrate the lamp')
            for prev in [10, 6, 1]:
                setting({'prev': prev, 'spec': 95})
                share = p.evaluate('(100*practice.view.widget.getState().ppv).toFixed(0)')
                assert 'now ' + share + '%' in p.locator('.scene-said').inner_text()
                credited()

            lesson('m12-splines', 'Set the weights by hand')
            p.evaluate('''() => {
                const v = practice.view;
                v.widget.setState(v.step.solution(v.ctx));
            }''')
            for _ in range(2):
                p.locator('.handle-xy').first.press('ArrowUp')
                sd = p.evaluate('practice.view.widget.getState().rmse.toFixed(5)')
                assert sd in p.locator('.scene-said').inner_text()
                assert sd in p.locator('.w-readout').inner_text()
                credited()
        assert not errors, errors
        print('Passed first-try solver and logit checks, live readings, formulae and keyboard controls at both widths.')
        browser.close()
    finally:
        server.terminate()
        server.wait()
