"""Loopback-only startup, corrupt primary recovery and keyboard diagram edits."""
import json
import os
from http.client import HTTPConnection, RemoteDisconnected
from pathlib import Path
import subprocess
import tempfile
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    path = Path(state) / 'progress.json'
    shots = Path(os.environ.get('OCTOPI_TEST_SHOTS', state))
    shots.mkdir(parents=True, exist_ok=True)
    # Interleave a large backlog on a voyage resumed after a long absence.
    index = json.loads((root / 'game/docs/professional-audit/evidence/learning.json').read_text())
    review = {lesson+'#'+step[0]: {'box': 2, 'n': 3, 'due': '2000-01-01'}
              for lesson, data in index['lessons'].items() for step in data['steps'] if len(step) == 6}
    good = {'version': 2, 'game': {'traveller': 'female'}, 'review': review,
            'lessons': {k: {'done': True, 'best': .85} for k in index['lessons']}}
    path.write_text(json.dumps({'version': 2, 'game': {'traveller': 'female',
                                                       'journal': {'seen': {'foundations': {}}}}}))
    backup = Path(str(path)+'.bak')
    backup.write_text(json.dumps(good))
    # Fail one read after stat without deleting or changing a real asset.
    fault = Path(state) / 'one-read.mjs'
    fault.write_text("""
        import fs from 'node:fs';
        import { Readable } from 'node:stream';
        const open = fs.createReadStream;
        fs.createReadStream = (file, ...options) => {
            if (!file.endsWith('/app/style.css')) return open(file, ...options);
            fs.createReadStream = open;
            return new Readable({read() { this.destroy(new Error('test read interruption')); }});
        };
    """)
    server = subprocess.Popen(['node', '--import', str(fault), str(root/'game/server.mjs'),
                               '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state,
                                              'XDG_RUNTIME_DIR': state})
    try:
        ready = json.loads(server.stdout.readline())
        base = ready['url']
        def request(target):
            conn = HTTPConnection('127.0.0.1', ready['port'], timeout=5)
            try:
                conn.request('GET', target)
                response = conn.getresponse()
                return response.status, response.read()
            finally:
                conn.close()

        assert request('/octopi/unfinished%')[0] == 400
        try:
            request('/octopi/app/style.css')
            raise AssertionError('Expected interrupted file read')
        except RemoteDisconnected:
            pass
        assert request('/octopi/app/style.css') == (200, (root/'app/style.css').read_bytes())
        print('Incomplete path, interrupted stream and healthy read on the same server passed.')
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={'width': 1024, 'height': 768}, reduced_motion='reduce')
        page.set_default_timeout(12000)
        errors, external, local = [], [], set()
        page.on('pageerror', lambda e: errors.append(str(e)))

        def restrict(route):
            url = urlsplit(route.request.url)
            if url.netloc != urlsplit(base).netloc:
                external.append(url.hostname)
                route.abort()
            else:
                local.add(url.path)
                route.continue_()

        page.route('**/*', restrict)
        page.goto(base)
        page.get_by_role('button', name='Continue', exact=True).click()
        page.get_by_role('button', name='Restore backup', exact=True).click()
        page.wait_for_selector('.world-canvas')
        page.locator(".world-tools").wait_for()
        # Entering the harbour may already have saved the recovered position.
        # Both generations must preserve the recovered educational evidence.
        for file in [path, backup]:
            saved = json.loads(file.read_text())
            assert saved['lessons'] == good['lessons'] and saved['review'] == review
            assert isinstance(saved['game'].get('journal', {}).get('seen', {}).get('foundations', []), list)
        assert len(review) == 792
        page.keyboard.press('Escape')
        page.locator('.sounding-desk').get_by_text('792 reviews', exact=False).wait_for()
        page.keyboard.press('Escape')
        page.keyboard.press('m')
        page.wait_for_selector('.world-map-canvas')
        page.keyboard.press('Escape')
        page.keyboard.press('j')
        page.wait_for_selector('.journal')
        assert json.loads(path.read_text())['review'] == review

        # The real widget is mounted in a real lesson. No submitted response,
        # expected answer, score or progression is required for these edits.
        page.goto(base+'?test#/lesson/c08-chains-forks-colliders')
        page.locator(".step").first.wait_for()
        page.evaluate("""async () => {
          const p=window.__octopi.player;
          p.go(p.lesson.steps.findIndex(s=>s.id==='redraw-chain-equivalent'));
          await p.ready;
        }""")
        board = page.locator('.dagw')
        board.wait_for()

        def press(name, key='Enter'):
            node = board.locator('[data-node="'+name+'"]')
            node.focus()
            page.keyboard.press(key)
            assert node.evaluate('e=>document.activeElement===e'), name

        def edges():
            return page.evaluate('window.__octopi.view().widget.getState().edges')

        original = edges()
        press('A')
        press('C')
        added = edges()
        assert added == original + [['A', 'C']]
        press('C', 'Space')
        press('A', 'Space')
        assert 'cycle' in board.locator('.w-readout').inner_text()
        assert edges() == added
        assert board.locator('.dag-edge').count() == 3
        assert board.locator('path.dag-edge').evaluate("""edge => {
            const node = edge.closest('svg').querySelector('[data-node="B"] circle');
            const p = edge.getPointAtLength(edge.getTotalLength()/2);
            return Math.hypot(p.x-node.cx.baseVal.value, p.y-node.cy.baseVal.value) > node.r.baseVal.value + 7 &&
                edge.getBBox().y > 0 && edge.getAttribute('marker-end') === 'url(#dag-arrow)';
        }""")
        board.screenshot(path=shots/'cycle.png')
        cdp = page.context.new_cdp_session(page)
        for vision in ['deuteranopia', 'achromatopsia']:
            cdp.send('Emulation.setEmulatedVisionDeficiency', {'type': vision})
            assert 'A to C' in board.locator('svg.dag').get_attribute('aria-description')
            assert 'cycle' in board.locator('.w-readout').inner_text()
            board.screenshot(path=shots/f'cycle-{vision}.png')
        cdp.send('Emulation.setEmulatedVisionDeficiency', {'type': 'none'})
        press('A')
        press('C')
        assert edges() == original
        press('B')
        press('A')
        assert ['B', 'A'] in edges() and ['A', 'B'] not in edges()
        board.get_by_role('button', name='Reset', exact=True).click()
        assert edges() == original
        # A satisfied exploration goal enables Continue, but the learner may
        # still want to compare other distributions in the native menu.
        page.goto(base+'?test#/lesson/f04-continuous')
        page.locator('.step').first.wait_for()
        pos = page.evaluate("""async () => {
          const p=window.__octopi.player;
          p.go(p.lesson.steps.findIndex(s=>s.title==='Other shapes for other quantities'));
          await p.ready;
          return p.pos;
        }""")
        picker = page.locator('.w select').first
        picker.select_option(value='beta')
        assert page.evaluate('!__octopi.player.mainBtn.disabled')
        picker.press('Enter')
        page.keyboard.press('Escape')
        assert page.evaluate('__octopi.player.pos') == pos
        page.get_by_role('button', name='Continue', exact=True).click()
        assert page.evaluate('__octopi.player.pos') == pos+1
        page.set_viewport_size({'width': 320, 'height': 568})
        page.evaluate("localStorage.setItem('octopi-game-world', JSON.stringify({text:150}))")
        Path(state,'progress-2.json').write_text(json.dumps({'version':2, 'game':{'traveller':'female','gacha':{'ink':10}}}))
        page.goto(base+'?slot=2#/pool')
        page.get_by_role('button',name='Summon · 10 ink').click()
        card = page.locator('.pool-result .companion-card')
        assert card.locator('.companion-subject').text_content().strip() == 'Chance'
        assert card.locator('.chance-die[aria-hidden=true]').count() == 2
        page.locator('.pool-odds summary').click()
        assert '70% Common' in page.locator('.pool-odds').inner_text()
        page.screenshot(path=shots/'320-summon-xl.png',full_page=True)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors and not external, (errors, external)
        print(f'Recovered {len(review)} overdue keys. {len(local)} distinct local paths, no external traffic.')
        print('DAG add / cyclic reversal / remove / reverse / reset and keyboard focus passed.')
        browser.close()
    finally:
        server.terminate()
        server.wait()
