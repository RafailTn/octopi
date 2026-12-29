"""Verify the Operator's field sprite and portraits using three disposable voyages."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[2]
islands = ['foundations', 'maths', 'modelling', 'causal']
passes = {f'{t}/{i}': {'best': .8} for t, n in zip(islands, [2, 10, 8, 5]) for i in range(n)}
shots = os.environ.get('OCTOPI_TEST_SHOTS')


def screen(label):
    if shots:
        Path(shots).mkdir(exist_ok=True, parents=True)
        page.locator('.world-banner').wait_for(state='hidden')
        page.screenshot(path=Path(shots) / f'{case}-{label}.png', animations='disabled')


def field(expected):
    page.wait_for_selector('.world-canvas')
    page.evaluate("""() => {
        const w = __octopi.world, o = w.find('resident','operator');
        w.place(o.x,o.y+2);
    }""")
    page.wait_for_function('expected => window.operatorDraw === expected', arg=expected)
    screen('field-' + expected)


def portrait(selector, expected):
    node = page.locator(selector)
    node.wait_for()
    node.evaluate('img => img.decode()')
    assert node.get_attribute('src').endswith('/' + expected + '.webp')


def visit(expected):
    page.evaluate("() => {const w = __octopi.world; w.travel(w.find('resident','operator'))}")
    page.wait_for_selector('.world-dialog:visible')
    for _ in range(12):
        if page.locator('.vn-choices').is_visible():
            break
        page.locator('.vn-box').press('Enter')
    page.wait_for_selector('.vn-choices:visible')
    portrait('.world-dialog .remnant-portrait', expected)
    screen('dialogue-' + expected)


with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(
        ['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
         '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
        text=True, env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state})
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        errors = []
        for slot, case in enumerate(['admit', 'listen', 'victory'], 1):
            path = Path(state) / ('progress.json' if slot == 1 else f'progress-{slot}.json')
            done = {'sounder/' + k: True for k in ['ink', 'chair', 'cuff']}
            foes = {t: {'monster': 4, 'solved': 0, 'visits': []} for t in islands}
            foes['causal']['monster'] = int(case == 'victory')
            game = {'traveller': 'female', 'world': {'island': 'causal', 'x': -1, 'y': -1},
                    'quests': {'stories': {'done': done}}, 'battle': {'foes': foes}}
            path.write_text(json.dumps({'version': 2, 'checkpoints': passes, 'game': game}))
            page = browser.new_page(viewport={'width': 1024, 'height': 768},
                                    reduced_motion='no-preference' if slot == 1 else 'reduce')
            page.set_default_timeout(7000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            # Observe the actual plate sampled by the animated rig or the direct still.
            page.add_init_script("""(() => {
                const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
                proto.drawImage = function (src, ...args) {
                    if (src.src?.endsWith('/night/operator-empty.png')) window.operatorDraw = 'empty';
                    if (src.src?.endsWith('/night/remnants.png') && args[0] === 576 && args[1] === 480)
                        window.operatorDraw = 'key';
                    return draw.call(this, src, ...args);
                };
            })()""")
            page.goto(base + f'?slot={slot}#/world')
            initial = 'operator-empty' if case == 'victory' else 'operator'
            field('empty' if case == 'victory' else 'key')
            visit(initial)
            page.locator('button.quest-action[data-beat="sounder/key"]').click()
            portrait('.quest-face', initial)
            if case != 'victory':
                for i in range(3):
                    page.locator('button.quest-piece').nth(i).click()
                page.locator('.quest-answer').nth(slot-1).click()
                portrait('.quest-face', 'operator-empty')
                screen('choice')
                page.locator('.quest-result button').click()
                field('empty')
                assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>P.saveNow())")
                assert json.loads(path.read_text())['game']['quests']['stories']['done']['sounder/key'] == case
                page.reload()
                field('empty')
                visit('operator-empty')
                page.locator('button.quest-replay[data-replay="sounder/key"]').click()
                portrait('.quest-face', 'operator-empty')
            page.close()
            assert not errors, errors
        # A later voyage remembers the same choice in the mail and at the council.
        path = Path(state) / 'progress.json'
        dawn = json.loads(path.read_text())
        dawn['game']['battle']['foes']['causal']['monster'] = 4
        dawn['game']['memories'].update(sunrise=True, council=6)
        path.write_text(json.dumps(dawn))
        page = browser.new_page(reduced_motion='reduce')
        page.set_default_timeout(7000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(base + '?slot=1#/journal')
        page.locator('.morning-post summary').first.click()
        page.locator('.morning-post details summary').first.click()
        portrait('.morning-post [data-from="operator"] img', 'operator-empty')
        page.get_by_text('Return to the sunrise', exact=True).click()
        page.get_by_text('Letters from the first morning', exact=False).click()
        portrait('.council-letter:visible img', 'operator-empty')
        assert not errors, errors
        browser.close()
        print('Operator field, dialogue, both choices, reload, replay, victory and first morning passed.')
    finally:
        server.terminate()
        server.wait()
