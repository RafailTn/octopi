"""Old first-landing hints migrate to voyage one and never leak to a new traveller."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright
from voyage_checks import check_opening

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
            hints: {move:true}, keys:'ESDF', speed:'Instant'
        }))""")

        def click(text):
            page.get_by_role('button', name=text, exact=True).click()

        def check_mobile_portrait():
            # Read both rectangles in one frame after the entrance animation.
            portrait, box = page.locator('.world-dialog').evaluate("""async dialog => {
                const parts = [...dialog.querySelectorAll('.vn-portrait, .vn-box')];
                await Promise.all(parts.flatMap(el => el.getAnimations().map(a => a.finished)));
                return ['.vn-figure', '.vn-box'].map(s => dialog.querySelector(s).getBoundingClientRect().toJSON());
            }""")
            assert portrait['height'] > 0 and abs(portrait['height'] - portrait['width']) < 1
            assert abs(portrait['bottom'] - box['top']) < 1, (portrait, box)
            assert abs(portrait['x'] + portrait['width']/2 - box['x'] - box['width']/2) < 1

        def check_outside():
            dialog = page.locator('.world-dialog')
            line = dialog.locator('.vn-text').inner_text()
            focused = page.evaluate_handle('document.activeElement')
            area = dialog.bounding_box()
            portrait = dialog.locator('.vn-portrait').bounding_box()
            page.mouse.click(area['x'] + 10, area['y'] + 10)
            page.touchscreen.tap(portrait['x'] + portrait['width']/2, portrait['y'] + portrait['height']/3)
            assert dialog.is_visible() and page.evaluate('__octopi.world.dialogOpen()')
            assert dialog.locator('.vn-text').inner_text() == line
            assert focused.evaluate('el => document.activeElement === el')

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
            if slot == 3:
                page.set_viewport_size({'width':390,'height':844})
            click('Begin voyage')
            check_opening(page, {2:'watch', 3:'tap', 1:'click'}[slot])
            page.wait_for_selector('.world-dialog .vn-box')
            assert page.locator('.vn-name').inner_text() == 'The Nameless Passenger'
            assert page.locator('.world-hint').is_hidden()
            assert page.locator('.world-banner').get_attribute('hidden') is not None
            if slot == 2:
                if os.environ.get('OCTOPI_TEST_SHOTS'):
                    page.locator('.vn-figure').evaluate('e=>e.decode()')
                    page.screenshot(path=Path(os.environ['OCTOPI_TEST_SHOTS'])/'welcome.png')
                # Leave motion on so a repeated harbour entrance is observable.
                page.add_init_script("""window.harbourFades = 0; window.dialogFades = 0;
                    document.addEventListener('animationstart', e => {
                        if (e.target.matches('.vn-scrim')) window.dialogFades++;
                        if (e.target.matches('.landing-scene .vn-scrim')) window.harbourFades++;
                    });""")
                page.reload()
                page.wait_for_selector('.world-dialog .vn-box')
                page.wait_for_function('window.harbourFades === 1')
                harbour = page.locator('.landing-scene .vn-scrim')
                harbour.evaluate('el => Promise.all(el.getAnimations().map(a => a.finished))')
                passenger = page.locator('.vn-figure').element_handle()
                check_outside()
                for _ in range(4): page.keyboard.press('Enter')
                assert '“Scored”' in page.locator('.vn-text').inner_text()
                page.keyboard.press('Enter')
                assert '“Ask a companion” glows' in page.locator('.vn-text').inner_text()
                page.keyboard.press('Enter')
                assert 'signal log' in page.locator('.vn-text').inner_text()
                click('What is a Sounder?')
                page.keyboard.press('Enter')
                click('Which answers go in the watch book?')
                assert 'Unscored' in page.locator('.vn-text').inner_text()
                page.keyboard.press('Enter')
                assert 'page number' in page.locator('.vn-text').inner_text()
                page.keyboard.press('Enter')
                assert 'recall' in page.locator('.vn-text').inner_text()
                click('Why is my lantern moving?')
                page.keyboard.press('Enter')
                lantern = page.locator('.vn-text').inner_text()
                assert 'spend 10 ink to summon a scientist' in lantern.lower(), lantern
                assert 'Ask a companion' in lantern, lantern
                click('Have we met?')
                page.keyboard.press('Enter')
                harbour.evaluate('el => Promise.all(el.getAnimations().map(a => a.finished))')
                assert page.evaluate('window.harbourFades') == 1, 'Asking a question restarted the harbour entrance'
                assert passenger.evaluate('el => el.isConnected'), 'The Passenger was replaced between questions'
                click('Step ashore')
            elif slot == 3:
                check_mobile_portrait()
                check_outside()
                for _ in range(10):
                    if page.locator('.vn-choices').is_visible(): break
                    page.locator('.vn-text').tap()
                check_mobile_portrait()
                page.get_by_role('button',name='Have we met?').tap()
                page.locator('.vn-text').tap()
                assert page.get_by_role('button',name='Have we met?').count() == 0
                assert page.evaluate('window.harbourFades') == 1
                page.get_by_role('button',name='Step ashore').tap()
                assert page.evaluate("""() => {
                    const box = s => document.querySelector(s).getBoundingClientRect();
                    const banner = box('.world-banner');
                    return banner.top > box('.world-tools').bottom && banner.bottom < box('.world-hint').top
                        && banner.left >= 0 && banner.right <= innerWidth;
                }""")
                page.set_viewport_size({'width':1280,'height':900})
            else:
                page.keyboard.press('Escape')
            landing('Arrow keys or E S D F')
            banner = page.locator('.world-banner')
            assert banner.inner_text().splitlines() == [
                'A flash on the sea wall. No ship in sight.', 'Signal strip added to Investigations.']
            assert banner.text_content() == page.locator('.world-stage > .sr-only').text_content()
            if slot == 2:
                # The clue stays legible while fading. Changing the tracking used to
                # move words from the second line to the first during the entrance.
                assert banner.evaluate("""el => {
                    const effect = el.getAnimations()[0].effect;
                    return effect.getTiming().duration >= 6000 &&
                        effect.getKeyframes().every(k => !('letterSpacing' in k));
                }""")
                banner.wait_for(state='hidden', timeout=8000)
                assert page.locator('.world-hint').is_visible()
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
                if port in ('Golem Reef','Arrowhead Keys'):
                    for _ in range(2): page.keyboard.press('Enter')
                    face=page.locator('.vn-figure').element_handle()
                    page.locator('.vn-choices button').first.click()
                    assert face.evaluate('el=>el.isConnected'),port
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

        # A follow-up should leave the current conversation mounted.
        scrim = page.locator('.world-dialog .vn-scrim')
        def fades():
            return scrim.evaluate('''async el=>{
                await Promise.all(el.getAnimations().map(a=>a.finished));
                return window.dialogFades;
            }''')
        def visit(kind, who):
            page.evaluate("([kind,id])=>{const w=window.__octopi.world;w.travel(w.find(kind,id))}", [kind,who])
            page.wait_for_selector('.world-dialog .vn-box')
            for _ in range(12):
                if page.locator('.vn-choices').is_visible(): break
                page.keyboard.press('Enter')
            page.wait_for_selector('.vn-choices:visible')
        resets=[]
        def follow_up(action):
            face=page.locator('.vn-figure').element_handle()
            before=fades()
            if action=='Escape': page.keyboard.press('Escape')
            else: click(action)
            if fades()!=before or not face.evaluate('el=>el.isConnected'): resets.append(action)
        visit('resident','passenger')
        check_outside()
        follow_up('Read the harbour signal strip')
        assert 'First watch' in page.locator('.vn-text').inner_text()
        check_outside()
        click('Leave')
        assert page.locator('.world-dialog').is_hidden()
        visit('keeper','f01-randomness')
        check_outside()
        for width, height in [(390, 844), (320, 568)]:
            page.set_viewport_size({'width':width, 'height':height})
            check_mobile_portrait()
        page.set_viewport_size({'width':1280, 'height':900})
        click('Leave')
        assert page.locator('.world-dialog').is_hidden()
        for action in ('Not now','Escape'):
            visit('keeper','f01-randomness')
            check_outside()
            follow_up(action)
            click('Close')
            assert page.locator('.world-dialog').is_hidden()

        visit('keeper','f01-randomness')
        page.locator('.vn-choices button',has_text='Field riddles').click()
        field=page.locator('.field-riddle[open]')
        face=field.locator('.duel-portrait').element_handle()
        for i in range(3):
            field.locator('input').fill('-100')
            field.locator('button[type=submit]').click()
            field.get_by_role('button',name='Next field riddle' if i<2 else 'Continue').click()
            if i<2 and not face.evaluate('el=>el.isConnected'): resets.append('Next field riddle')
        page.wait_for_selector('.field-riddle',state='detached')
        visit('keeper','f01-randomness')
        follow_up('Find another desk or speaking tube')
        assert 'different desk or speaking tube' in page.locator('.vn-text').inner_text()
        click('Close')
        assert page.locator('.world-dialog').is_hidden()
        assert not resets,resets
        leave()
        print('Migrated first landing, independent new slots, shared key bindings and replacement passed.')
    finally:
        server.terminate()
        server.wait()
