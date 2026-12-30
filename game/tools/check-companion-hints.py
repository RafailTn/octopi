"""Check the companion picker, charge use and feedback in an island commission."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    party = ['bernoulli', 'nightingale', 'laplace']
    save = {'version': 2, 'game': {
        'traveller': 'female', 'world': {'island': 'foundations', 'x': -1, 'y': -1},
        'gacha': {'owned': {key: {'n': 1} for key in party}, 'party': party}}}
    Path(state, 'progress.json').write_text(json.dumps(save))
    save['review'] = {'f01-randomness#after-streak': {'box': 1, 'due': '2000-01-01'}}
    Path(state, 'progress-2.json').write_text(json.dumps(save))
    server = subprocess.Popen(['node', str(root / 'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state},
                              stdout=subprocess.PIPE, text=True)
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        page = browser.new_page(reduced_motion='reduce', viewport={'width': 390, 'height': 844}, has_touch=True)
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(base + '#/world')
        page.wait_for_selector('.world-canvas')
        page.evaluate("""() => {
            const w = window.__octopi.world;
            w.travel(w.find('keeper','f01-randomness'));
        }""")
        page.wait_for_selector('.world-dialog:not([hidden])')
        for _ in range(12):
            if page.locator('.vn-choices').is_visible():
                break
            page.keyboard.press('Enter')
        page.locator('.vn-choices .primary').first.click()
        ask = page.get_by_role('button', name='Ask a companion', exact=True)
        picker = page.get_by_role('dialog', name='Ask a companion')

        def jump(step):
            page.evaluate("""async step => {
                const p = window.__octopi.player;
                p.go(p.items.findIndex(i => i.lesson.steps[i.index].id === step));
                await p.ready;
            }""", step)

        def left():
            return page.evaluate('() => __octopi.player.game.party().map(c => c.left)')

        def scientist(name):
            return picker.locator('.companion-pick', has_text=name)

        def signal(label, ready):
            assert page.locator('.step-score').inner_text() == label
            assert ask.locator('.reply-spark').is_visible() == ready
            assert ask.evaluate("el => getComputedStyle(el).boxShadow !== 'none'") == ready
            assert bool(ask.get_attribute('aria-description')) == ready

        def no_free_hints():
            for label in ('Hint', 'Another hint'):
                assert not page.get_by_role('button', name=label, exact=True).count()
            page.keyboard.press('h')
            page.keyboard.press('Shift+h')
            assert not page.locator('.step-hints .hint').count()
            assert page.evaluate('() => __octopi.view().firstTry')
            assert left() == [2, 3, 1]

        signal('Unscored', False)
        ask.tap()
        assert 'scored question' in picker.inner_text()
        assert not picker.locator('.companion-pick:enabled').count()
        page.keyboard.press('Escape')
        assert ask.is_visible() and not picker.count() and left() == [2, 3, 1]

        # A prediction and a worked example can both ask for an answer without scoring it.
        for kind in ['predict', 'explore', 'example', 'recall']:
            page.evaluate("""async kind => {
                const p = __octopi.player;
                p.go(p.items.findIndex(i => i.lesson.steps[i.index].kind === kind));
                await p.ready;
                if (p.view.kind !== kind) throw Error(kind);
            }""", kind)
            signal('Unscored', False)

        jump('five-heads')
        signal('Scored', True)
        number = page.locator('input.numeric')
        number.fill('0.4')
        number.press('a')
        assert picker.is_visible() and number.input_value() == '0.4'
        page.keyboard.press('Escape')
        assert number.evaluate('el => document.activeElement === el')

        # A player can still forfeit a question after three misses.
        reveal = page.get_by_role('button', name='Show the answer', exact=True)
        for _ in range(3):
            assert not reveal.count()
            number.fill('0.4')
            page.get_by_role('button', name='Check', exact=True).click()
        reveal.click()
        signal('Scored', False)
        assert page.evaluate('() => __octopi.view().passed && __octopi.view().revealed')
        assert left() == [2, 3, 1]

        jump('after-streak')
        signal('Scored', True)
        no_free_hints()
        if shots := os.environ.get('OCTOPI_TEST_SHOTS'):
            for width, height in [(390, 844), (1280, 900)]:
                page.set_viewport_size({'width': width, 'height': height})
                page.screenshot(path=Path(shots) / f'companion-ready-{width}.png')
            page.set_viewport_size({'width': 390, 'height': 844})
        page.keyboard.press('a')
        assert 'Get hint' in scientist('Bernoulli').inner_text()
        assert 'Get joke' in scientist('Nightingale').inner_text()
        for width, height in [(1280, 900), (320, 568), (390, 844)]:
            page.set_viewport_size({'width': width, 'height': height})
            assert picker.evaluate('el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().bottom <= innerHeight')
        page.keyboard.press('1')
        assert page.evaluate('() => __octopi.view().response === null && !__octopi.view().passed')
        scientist('Nightingale').tap()
        signal('Scored', True)
        assert left() == [2, 2, 1]
        assert not page.evaluate('() => __octopi.view().assist')
        ask.tap()
        assert scientist('Nightingale').is_disabled()
        scientist('Bernoulli').press('Enter')
        assert left() == [1, 2, 1]
        reply = page.locator('.companion-hint.tier-rare')
        assert '1 hint left today' in reply.inner_text()
        assert reply.evaluate("""el => {
            const r = el.getBoundingClientRect();
            return el === document.activeElement && el.contains(document.elementFromPoint(r.left + 12, r.top + 10));
        }""")
        assert page.evaluate('() => __octopi.view().assist.companion') == 'bernoulli'
        # Back and Continue must restore both replies in order, even a joke.
        replies = page.locator('.companion-hint').all_inner_texts()
        assert len(replies) == 2
        page.get_by_role('button', name='Back', exact=True).tap()
        page.evaluate("""async () => {
            const p = __octopi.player;
            await p.ready;
            if (!p.view.passed) p.view.autoSolve();
            p.primary();
            await p.ready;
        }""")
        assert page.locator('.companion-hint').all_inner_texts() == replies
        signal('Scored', True)
        assert left() == [1, 2, 1]
        assert not reply.evaluate('el => document.activeElement === el')
        page.evaluate('() => __octopi.view().autoSolve()')
        signal('Scored', False)
        assert page.evaluate("""async () => {
            const p = __octopi.player, result = p.results.get(p.items[p.pos]);
            const P = await import('/octopi/game/runtime/progress.js');
            return result.firstTry && !P.independent(result);
        }""")
        ask.tap()
        assert not picker.locator('.companion-pick:enabled').count()
        page.keyboard.press('Escape')
        jump('roulette-red')
        signal('Unscored', False)
        assert 'scored' in page.locator('.plan small').inner_text()
        ask.tap()
        assert 'plan' in picker.inner_text()
        assert not picker.locator('.companion-pick:enabled').count()
        page.keyboard.press('a')
        page.get_by_role('button', name='Show options', exact=True).tap()
        signal('Scored', True)
        ask.tap()
        scientist('Laplace').tap()
        assert left() == [1, 2, 0]
        struck = page.locator('.option.struck:disabled')
        crossed = struck.all_inner_texts()
        assert crossed
        jump('count-vs-proportion')
        jump('roulette-red')
        assert not page.locator('.companion-hint').count()
        page.get_by_role('button', name='Show options', exact=True).tap()
        assert struck.all_inner_texts() == crossed
        assert page.locator('.companion-hint.tier-legendary').count() == 1
        assert left() == [1, 2, 0]
        jump('count-vs-proportion')
        ask.tap()
        assert scientist('Laplace').is_disabled()
        assert 'Back tomorrow' in scientist('Laplace').inner_text()
        # A miss clears the scoring bonus, but the reply is still readable.
        scientist('Bernoulli').tap()
        before_miss = reply.inner_text()
        assert page.evaluate('() => __octopi.view().autoWrong()?.ok === false')
        jump('roulette-red')
        jump('count-vs-proportion')
        assert reply.inner_text() == before_miss and left() == [0, 2, 0]
        assert page.evaluate('() => !__octopi.view().firstTry && !__octopi.view().assist')

        # Only a joke is left. The glow lasts until the last eligible reply,
        # even though this scientist still has another charge for a different question.
        signal('Scored', True)
        ask.tap()
        assert 'Get joke' in scientist('Nightingale').inner_text()
        scientist('Nightingale').tap()
        assert left() == [0, 1, 0]
        signal('Scored', False)
        jump('roulette-red')
        page.get_by_role('button', name='Show options', exact=True).tap()
        signal('Scored', True)
        ask.tap()
        scientist('Nightingale').tap()
        assert left() == [0, 0, 0]
        jump('after-streak')
        signal('Scored', False)

        # A standalone mixed review keeps the subject hidden until the player chooses.
        page.goto(base + '?slot=2#/review')
        page.wait_for_selector('.lesson-foot .ask')
        signal('Scored', True)
        no_free_hints()
        ask.tap()
        assert picker.locator('.companion-pick-action').all_inner_texts() == ['Ask'] * 3
        scientist('Bernoulli').tap()
        assert left() == [1, 3, 1]
        assert reply.evaluate('el => el.getBoundingClientRect().bottom <= document.querySelector(".lesson-foot").getBoundingClientRect().top')
        # Paid replies survive a reload even if the scientist has returned to Camp.
        original = reply.inner_text()
        assert page.evaluate("""async () => {
            const P = await import('/octopi/game/runtime/progress.js');
            P.setParty(['nightingale']);
            return P.saveNow();
        }""")
        page.reload()
        reply.wait_for()
        assert reply.inner_text() == original and left() == [3]
        signal('Scored', True)
        ask.tap()
        assert not scientist('Bernoulli').count()
        assert scientist('Nightingale').is_enabled()
        assert scientist('Nightingale').locator('.companion-pick-action').inner_text() == 'Ask'
        scientist('Nightingale').tap()
        signal('Scored', False)
        assert not errors, errors
        browser.close()
        print('Companion picker, charge limits, planning, and restored replies after Back, misses and party changes passed.')
    finally:
        server.terminate()
        server.wait()
