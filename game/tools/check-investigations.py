"""Walk independent cases in the standalone game, in Chromium, using disposable
local progress. Adapted from tools/check-investigations.py; runs game/server.mjs."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    path = Path(state) / 'progress.json'
    # Every checkpoint passed, so no gate guardian bars a case (the locks are checked in check-review.py).
    passed = {f'{t}/{i}': {'best': 1, 'runs': 1} for t in ('foundations', 'maths', 'modelling', 'causal') for i in range(12)}
    gacha = {'owned': {'gosset': {'n': 1}}, 'party': ['gosset']}
    path.write_text(json.dumps({'version': 2, 'lessons': {'f08-pvalue': {'done': True}},
                                'checkpoints': passed, 'game': {'gacha': gacha}}))
    server = subprocess.Popen(['node', str(root / 'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state})
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={'width': 390, 'height': 820})
        page.set_default_timeout(5000)
        page.goto(base + '#/journal')
        page.get_by_text('Scholar’s Index · Search completed records').click()
        page.locator('input[type=search]').fill('shuffling')
        page.locator('.unit summary').click()
        page.get_by_text('Revisit the keeper', exact=True).wait_for()
        for i, key in enumerate(['f08-pvalue', 'm08-ppc', 'mm12-eigenvectors', 'c08-chains-forks-colliders', 'c10-backdoor', 'tutoring']):
            page.goto(base + '#/case/' + key)
            page.locator('.plan textarea').wait_for()
            main = page.locator('.lesson-foot .primary')
            assert main.is_disabled()
            page.locator('.plan textarea').fill('Private plan')
            main.click()
            if i == 0:
                assert not page.get_by_role('button', name='Hint', exact=True).count()
                page.get_by_role('button', name='Ask a companion', exact=True).click()
                page.locator('.companion-pick', has_text='Gosset').click()
                page.locator('.companion-hint.tier-rare').wait_for()
                page.wait_for_timeout(500)
                assert 'Private' not in path.read_text()
                page.reload()
                page.locator('.plan textarea').fill('Private plan')
                main.click()
                assert page.evaluate("""window.__octopi.view().asked.has('gosset')
                                      && window.__octopi.view().assist?.companion==='gosset'""")
            assert page.evaluate('window.__octopi.view().lesson.sourceId') == ('c10-backdoor' if key=='tutoring' else key)
            for _ in range(2 if key == 'tutoring' else 1):
                page.locator('.numeric').wait_for()
                answer = page.evaluate('window.__octopi.view().step.answer.value')
                page.locator('.numeric').fill(str(answer))
                main.click()
                main.click()
            if i == 0:
                # The hint was consumed on the calculation. Resuming at the
                # same scenario must preserve the mark even after passing it.
                page.wait_for_timeout(500)
                page.reload()
                page.locator('.plan textarea').fill('Private plan')
                main.click()
                page.locator('.numeric').fill(str(answer))
                main.click()
                main.click()
            page.locator('.case-plan summary').click()
            assert 'Private plan' in page.locator('.case-plan').inner_text()
            page.locator('textarea').fill('Private report')
            main.click()
            page.locator('[data-rating=partly]').click()
            main.click()
            page.get_by_text('Try another version').wait_for()
            page.wait_for_timeout(350)
            record = json.loads(path.read_text())['cases'][key]
            assert record['independent'] == (i != 0) and record['rating'] == 'partly'
            assert 'Private' not in path.read_text()
            assert not page.evaluate('window.__octopi.errors')
            print(key, 'passed')
        page.get_by_text('Try another version').click()
        page.locator('.plan textarea').wait_for()
        browser.close()
    finally:
        server.terminate()
        server.wait()
