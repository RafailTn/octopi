"""Verify the lead spirit on the island, in a building and in a boss chamber."""
import json
import math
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
        # Follow the source crop through the cached layers to the actual game canvases.
        # Distinguish a gesture (redrawn frame) from floating (changing transform).
        page.add_init_script("""{
          const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
          const source = new WeakMap(), revisions = new WeakMap();
          window.visibleSpirits = [];
          proto.drawImage = function(src, ...args) {
            if (src.src?.endsWith('/night/spirits.png'))
              source.set(this.canvas, (args[1]*3+args[0])/418);
            if (source.has(src)) {
              if (this.canvas.matches('.world-canvas, .interior-floor, .chamber-floor')) {
                const {e,f,a} = this.getTransform();
                visibleSpirits.push({index:source.get(src), scene:this.canvas.classList[0],
                  x:e, y:f, scale:a, pose:revisions.get(src)});
                if (visibleSpirits.length>120) visibleSpirits.shift();
              } else if (this.canvas.width===418) {
                source.set(this.canvas,source.get(src));
                revisions.set(this.canvas,(revisions.get(this.canvas)||0)+1);
              }
            }
            return draw.call(this, src, ...args);
          };
        }""")
        page.goto(base + '#/world')
        page.wait_for_function('() => visibleSpirits.length')
        rows = page.evaluate("""async () => (await import('/octopi/game/lib/follower.js')).AVATARS""")
        page.evaluate('window.island = __octopi.world; void 0')

        def reset():
            page.evaluate('visibleSpirits.length=0')

        def idle(name, scene):
            reset()
            page.wait_for_function("""() => new Set(visibleSpirits.map(f=>f.pose)).size>=5 &&
              new Set(visibleSpirits.map(f=>f.y)).size>=5""")
            frames = page.evaluate("visibleSpirits")
            assert all(f['index']==rows.index(name) and f['scene']==scene for f in frames), frames[-1]
            assert all(f['scale']>0 for f in frames)

        def move(name, scene, *keys):
            reset()
            for key in keys:
                page.keyboard.down(key)
            try:
                page.wait_for_function("""() => visibleSpirits.length>=6 &&
                  visibleSpirits.some(f=>Math.hypot(f.x-visibleSpirits[0].x,f.y-visibleSpirits[0].y)>15)""")
                frames = page.evaluate('visibleSpirits')
                assert all(f['index']==rows.index(name) and f['scene']==scene for f in frames)
                # The idle rig returns to its neutral pose while travelling.
                assert len({f['pose'] for f in frames[-4:]}) == 1
            finally:
                for key in keys:
                    page.keyboard.up(key)

        idle('pascal', 'world-canvas')
        move('pascal', 'world-canvas', 'ArrowDown')
        move('pascal', 'world-canvas', 'ArrowUp')
        page.goto(base + '#/camp')
        page.locator('.companion-card', has_text='Blaise Pascal').locator('.chip').click()
        page.get_by_role('button', name='← Island').click()
        page.wait_for_selector('.world-canvas')
        assert page.evaluate('island === __octopi.world')
        idle('noether', 'world-canvas')

        # Use the open diagonal through the Foundry harbour, including the first corner.
        page.evaluate('island.place(26,9)')
        page.keyboard.down('ArrowLeft')
        page.keyboard.down('ArrowDown')
        try:
            page.wait_for_function('() => island.state().x < 25')
            reset()
            # Stop before the harbour railing at y=14.78 bends the path.
            page.wait_for_function('() => island.state().x < 22')
            pos = page.evaluate('island.state()')
            assert abs(pos['x'] + pos['y'] - 36) < .35, pos
            helper = pos['follower']
            assert abs(math.hypot(pos['x']-helper['x'],pos['y']-helper['y'])-1)<.01, pos
            assert page.evaluate('i=>visibleSpirits.length && visibleSpirits.every(f=>f.index===i && f.scale>0)',
                                 rows.index('noether'))
        finally:
            page.keyboard.up('ArrowLeft')
            page.keyboard.up('ArrowDown')

        page.evaluate("""() => {
          const door = island.entrance('mould');
          island.place(door.x, door.y+1);
        }""")
        page.keyboard.press('Enter')
        page.wait_for_selector('.interior-floor')
        idle('noether', 'interior-floor')
        move('noether', 'interior-floor', 'ArrowUp')
        page.keyboard.press('Escape')
        page.wait_for_selector('.interior-floor',state='detached')
        # A legacy pending save still needs the first district's commissions.
        page.evaluate("""async () => {
          const P=await import('/octopi/game/runtime/progress.js');
          const B=await import('/octopi/game/lib/battle.js');
          const {findTrack}=await import('/octopi/content/course.js');
          for(const {id} of findTrack('modelling').units[0].lessons) if(id) {
            P.progress().lessons[id]={done:true};
            B.creditCommission(P.progress().game.battle,'modelling',id);
          }
          __octopi.world.refreshProgress();
          if (!P.gameView('modelling').pending) throw Error('First boss still sealed');
        }""")
        page.evaluate("""() => {
          const door = island.find('monster');
          island.place(door.x, door.y+1);
        }""")
        page.keyboard.press('ArrowUp')
        page.keyboard.press('Enter')
        page.wait_for_selector('.chamber-floor')
        idle('noether', 'chamber-floor')
        move('noether', 'chamber-floor', 'ArrowRight')
        move('noether', 'chamber-floor', 'ArrowLeft')
        move('noether', 'chamber-floor', 'ArrowRight', 'ArrowUp')
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_timeout(350)
        reset()
        page.wait_for_function('() => visibleSpirits.length>=8')
        assert page.evaluate('new Set(visibleSpirits.map(f=>JSON.stringify(f))).size===1')
        assert not errors, errors
        print('Spirit hovering, movement, idle poses, Camp lead change, building, chamber and reduced motion passed.')
    finally:
        server.terminate()
        server.wait()
