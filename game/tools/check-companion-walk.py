"""Verify the lead scientist's actual walking frames on the island and in a chamber."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright


root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    Path(state, 'progress.json').write_text(json.dumps({'version': 2, 'game': {
        'traveller': 'male', 'world': {'island': 'modelling', 'x': -1, 'y': -1},
        'battle': {'foes': {'modelling': {'hp': 0, 'pending': True}}},
        'gacha': {'owned': {'pascal': {'n': 1}, 'noether': {'n': 1}}, 'party': ['pascal', 'noether']},
    }}))
    server = subprocess.Popen(
        ['node', str(root / 'game/server.mjs'), '--ready-file', '-', '--port', '0',
         '--no-runtime-file', '--no-idle-exit'], env={**os.environ, 'OCTOPI_GAME_STATE_DIR': state},
        stdout=subprocess.PIPE, text=True)
    try:
        base = json.loads(server.stdout.readline())['url']
        page = pw.chromium.launch().new_page(viewport={'width': 1152, 'height': 800})
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        # Associate each generated walking strip with its source row and view.
        # Record only frames painted on screen, not frames produced by the cache.
        page.add_init_script("""{
          const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
          const strips = new WeakMap();
          window.walk = new Set();
          proto.drawImage = function(src, ...args) {
            const sheet = src.src?.endsWith('/night/companions.png');
            if (sheet && this.canvas.width === 32*72 && args[2] === 72)
              strips.set(this.canvas, [Math.floor(args[1]/72), args[0]/72]);
            if (this.canvas.matches?.('.world-canvas, .chamber-floor')) {
              const flip = this.getTransform().a < 0;
              if (sheet) window.rest = [args[1]/72, args[0]/72, flip];
              if (strips.has(src)) {
                window.rest = null;
                window.walk.add(JSON.stringify([...strips.get(src), flip, args[0]/72]));
              }
            }
            return draw.call(this, src, ...args);
          };
        }""")
        page.goto(base + '#/world')
        page.wait_for_function('() => window.rest')
        rows = page.evaluate("""async () => (await import('/octopi/game/lib/follower.js')).AVATARS""")
        page.evaluate('window.island = __octopi.world; void 0')

        def walk(key, name, column):
            expected = [rows.index(name), column, key == 'ArrowLeft']
            page.evaluate('walk.clear()')
            page.keyboard.down(key)
            try:
                # The follower turns a tile after the traveller.
                page.wait_for_function("""expected => [...walk].map(JSON.parse).filter(frame =>
                    expected.every((value,i) => frame[i] === value)).length >= 5""", arg=expected)
            finally:
                page.keyboard.up(key)
            page.wait_for_function('() => window.rest')
            assert page.evaluate('rest') == expected, (key, name, page.evaluate('rest'))

        def steady_diagonal(horizontal, vertical, name, wait_for_turn, wait_for_stride):
            page.evaluate('walk.clear()')
            page.keyboard.down(horizontal)
            page.keyboard.down(vertical)
            try:
                page.wait_for_function(wait_for_turn)
                page.evaluate('walk.clear()')
                page.wait_for_function(wait_for_stride)
                frames = page.evaluate('[...walk].map(JSON.parse)')
                views = {tuple(frame[:3]) for frame in frames}
                assert len(frames) >= 5 and len(views) == 1, (views, len(frames))
                row = rows.index(name)
                assert views.pop() in [(row, 4, horizontal == 'ArrowLeft'),
                                       (row, 2 if vertical == 'ArrowUp' else 0, False)]
            finally:
                page.keyboard.up(horizontal)
                page.keyboard.up(vertical)
            page.wait_for_function('() => window.rest')

        walk('ArrowDown', 'pascal', 0)
        walk('ArrowUp', 'pascal', 2)
        page.goto(base + '#/camp')
        page.locator('.companion-card', has_text='Blaise Pascal').locator('.chip').click()
        page.get_by_role('button', name='← Island').click()
        page.wait_for_selector('.world-canvas')
        assert page.evaluate('island === __octopi.world')
        walk('ArrowDown', 'noether', 0)

        # A long open diagonal through the Foundry harbour. Wait until the
        # scientist has rounded the initial turn before sampling the frames.
        page.evaluate('island.place(26, 9)')
        steady_diagonal('ArrowLeft', 'ArrowDown', 'noether',
                        '() => island.state().x < 25', '() => island.state().x < 21')
        state = page.evaluate('island.state()')
        assert abs(state['x'] + state['y'] - 36) < .3, state

        page.evaluate("""() => {
          const door = island.find('monster');
          island.place(door.x, door.y+1);
        }""")
        page.keyboard.press('ArrowUp')
        page.keyboard.press('Enter')
        page.wait_for_selector('.chamber-floor')
        walk('ArrowRight', 'noether', 4)
        walk('ArrowLeft', 'noether', 4)
        steady_diagonal('ArrowRight', 'ArrowUp', 'noether',
                        '() => [...walk].map(JSON.parse).some(([,column,flip]) => column === 2 || (column === 4 && !flip))',
                        '() => walk.size >= 12')
        assert not errors, errors
        print('Cardinal and diagonal walking, resting frames, Camp leader change and chamber passed.')
    finally:
        server.terminate()
        server.wait()
