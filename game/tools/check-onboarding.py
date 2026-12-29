"""Old first-landing hints migrate to voyage one and never leak to a new traveller."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    first = Path(state) / 'progress.json'
    first.write_text(json.dumps({'version': 2, 'game': {
        'traveller': 'male', 'world': {'island': 'foundations', 'x': -1, 'y': -1},
    }}))
    server = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state})
    try:
        base = json.loads(server.stdout.readline())['url']
        page = pw.chromium.launch().new_page(has_touch=True)
        page.set_default_timeout(6000)
        page.goto(base)
        page.evaluate("""localStorage.setItem('octopi-game-world', JSON.stringify({
            hints: {move:true}, keys:'ESDF', reduced:true
        }))""")

        def click(text):
            page.get_by_role('button', name=text, exact=True).click()

        def leave():
            page.keyboard.press('Escape')
            click('Save & Return to Title')
            page.wait_for_selector('.title-panel nav')

        def landing(text):
            page.wait_for_selector('.world-canvas')
            assert page.locator('.world-hint').inner_text().startswith(text)

        click('Continue')
        landing('Walk up')
        click('Skip')
        leave()
        assert set(json.loads(first.read_text())['game']['memories']['landingHints']) == {'move', 'talk', 'map'}
        click('Continue')
        page.wait_for_selector('.world-canvas')
        assert page.locator('.world-hint').is_hidden()
        leave()
        for slot in (2, 3, 1):
            click('New Voyage')
            page.locator('.slot').nth(slot-1).click()
            if slot == 1:
                click('Replace this voyage')
            click('Female')
            click('Begin voyage')
            page.wait_for_selector('.world-dialog .vn-box')
            assert page.locator('.vn-name').inner_text() == 'The Nameless Passenger'
            assert page.locator('.world-hint').is_hidden()
            if slot == 2:
                if os.environ.get('OCTOPI_TEST_SHOTS'):
                    page.locator('.vn-figure').evaluate('e=>e.decode()')
                    page.screenshot(path=Path(os.environ['OCTOPI_TEST_SHOTS'])/'welcome.png')
                page.reload()
                page.wait_for_selector('.world-dialog .vn-box')
                for _ in range(4): page.keyboard.press('Enter')
                click('What is a Sounder?')
                page.keyboard.press('Enter')
                click('Why is my lantern moving?')
                page.keyboard.press('Enter')
                assert 'Spend 8' in page.locator('.vn-text').inner_text()
                click('Have we met?')
                page.keyboard.press('Enter')
                click('Step ashore')
            elif slot == 3:
                page.set_viewport_size({'width':390,'height':844})
                for _ in range(4): page.locator('.vn-text').tap()
                page.get_by_role('button',name='Step ashore').tap()
                page.set_viewport_size({'width':1280,'height':900})
            else:
                page.keyboard.press('Escape')
            landing('Arrow keys or E S D F')
            assert 'signal strip' in page.locator('.world-banner').inner_text().lower()
            leave()
            save = first if slot==1 else Path(state)/f'progress-{slot}.json'
            memory = json.loads(save.read_text())['game']['memories']
            assert bool(memory.get('portClues',{}).get('fenCups')) == (slot!=1)
            assert not memory['voices']
            click('Continue')
            page.wait_for_selector('.world-canvas')
            assert page.locator('.world-dialog').is_hidden()
            landing('Arrow keys or E S D F')
            click('Skip')
            leave()
        click('Continue')
        page.wait_for_selector('.world-canvas')
        for port,person in [('The Lattice','An Astronomer'),('Golem Reef','The Golem Seeking a Name'),
                            ('Arrowhead Keys','A Displaced Ferryman'),('Driftwood Isle',None)]:
            page.evaluate("()=>{const w=window.__octopi.world;w.travel(w.find('dock'))}")
            page.locator('.vn-choices button',has_text=port).click()
            page.wait_for_selector('.world-canvas')
            if person:
                page.wait_for_selector('.world-dialog .vn-box')
                assert page.locator('.vn-name').inner_text()==person
                page.keyboard.press('Escape')
            else:
                assert page.locator('.world-dialog').is_hidden()
        page.evaluate("()=>{const w=window.__octopi.world;w.travel(w.find('resident','passenger'))}")
        for _ in range(5):
            if page.locator('.vn-choices').is_visible(): break
            page.keyboard.press('Enter')
        click('Recall the crossing')
        assert 'Mind the gap' in page.locator('.vn-text').inner_text()
        page.keyboard.press('Escape')
        leave()
        print('Migrated first landing, independent new slots, shared key bindings and replacement passed.')
    finally:
        server.terminate()
        server.wait()
