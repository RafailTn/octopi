"""Exercise desk, riddle and menu returns from partway across a tile."""
from pathlib import Path
import tempfile, os, json, subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    path = Path(state) / 'progress.json'
    path.write_text(json.dumps({'version':2, 'game':{'traveller':'female','gacha':{'ink':50}},
                                'lessons':{'f01-randomness':{'done':True,'best':1}}}))
    Path(state,'progress-2.json').write_text(json.dumps({'version':2,'game':{
        'traveller':'male', 'world':{'island':'foundations','x':-1,'y':-1},
        'finals':{'foundations/0':{'right':4,'total':5}}}}))
    server = subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--port','0',
                               '--no-runtime-file','--no-idle-exit'], env={**os.environ,'OCTOPI_GAME_STATE_DIR':state},
                              stdout=subprocess.PIPE,text=True)
    try:
        base=json.loads(server.stdout.readline())['url']
        browser=pw.chromium.launch()
        page=browser.new_page(reduced_motion='reduce')
        page.add_init_script('localStorage.setItem("octopi-game-world",JSON.stringify({speed:"Instant"}))')
        page.set_default_timeout(6000)
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(base+'#/world')
        page.wait_for_selector('.world-canvas')

        def click(text):
            page.get_by_role('button',name=text,exact=True).click()

        def approach(kind, target=None):
            page.evaluate("""([kind,target])=>{
                const w=window.__octopi.world, o=w.find(kind,target ?? undefined);
                w.place(o.x,o.y+1);
                document.querySelector('.world-canvas').focus();
            }""",[kind,target])
            page.keyboard.down('ArrowUp')
            page.wait_for_function('()=>window.__octopi.world.state().y % 1 < 0.4')
            page.keyboard.up('ArrowUp')
            page.wait_for_function('()=>!window.__octopi.world.busy()')
            page.evaluate('window.standing=window.__octopi.world;window.before=standing.state();window.offset=scrollY')
            assert page.evaluate('before.y % 1 < 0.4')

        def ask():
            # Capture before the world's handler runs, even if the camera is still easing.
            page.evaluate("""window.addEventListener('keydown', () => {
                window.before=standing.state();window.offset=scrollY;
            }, {capture:true,once:true})""")
            page.keyboard.press('Enter')

        def choices():
            page.wait_for_selector('.world-dialog:not([hidden])')
            for _ in range(12):
                if page.locator('.vn-choices').is_visible(): return
                page.keyboard.press('Enter')
            raise AssertionError('Could not reach dialogue choices')

        def returned(desk=False, rebuilt=False):
            page.wait_for_selector('.sounding-desk' if desk else '.world-canvas')
            assert page.evaluate('window.standing!==window.__octopi.world') == rebuilt
            assert page.evaluate("""()=>{
                const now=window.__octopi.world.state();
                return ['x','y','face','cam','T'].every(k=>JSON.stringify(now[k])===JSON.stringify(before[k]))
            }"""), page.evaluate('[window.before,window.__octopi.world.state()]')
            if not desk:
                assert page.evaluate('!__octopi.world.dialogOpen() && !__octopi.world.sceneOpen()')
                assert page.locator('.world-canvas').evaluate('el=>document.activeElement===el')
                assert not page.locator('.sounding-desk').count()
                assert page.evaluate('scrollY===window.offset'), page.evaluate('[scrollY,window.offset]')

        # A commissioned desk offers a trial as well as a lesson.
        approach('keeper','f01-randomness')
        ask()
        choices()
        page.locator('.vn-choices button',has_text='Trial ·').click()
        page.wait_for_selector('.scene-top')
        click('Leave')
        if page.evaluate('__octopi.world.dialogOpen()'): click('Close')
        returned()

        approach('camp')
        page.keyboard.press('j')
        page.wait_for_selector('.journal')
        page.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
        assert page.evaluate('scrollY>0')
        page.keyboard.press('Escape')
        returned()
        click('Field journal (J)')
        click('Scholar’s Index · Search completed records')
        page.wait_for_selector('.units')
        click('← Island')
        returned()
        page.keyboard.press('Enter')
        click('Change traveller')
        click('Male')
        returned()

        approach('pool')
        page.keyboard.press('Enter')
        click('Summon · 10 ink')
        page.wait_for_selector('.pull')
        assert page.locator('.pool-ink b').inner_text() == '40'
        click('← Island')
        returned()
        click('Party · 2 hints')
        assert 'Ask a companion' in page.locator('.note.how').inner_text()
        click('← Island')
        returned()
        page.keyboard.press('Escape')
        click('Camp & Companions')
        click('✓ In the party')
        click('← Island')
        returned(desk=True)
        click('Resume')
        returned()

        # A standalone lesson outlives the paused map. Restore the pose on remount.
        page.keyboard.press('j')
        click('Scholar’s Index · Search completed records')
        page.locator('.units summary').first.click()
        click('Revisit the keeper')
        page.wait_for_url('**#/lesson/f01-randomness')
        click('← Island')
        returned(rebuilt=True)

        page.keyboard.press('j')
        page.wait_for_selector('.journal')
        page.evaluate("""import('/octopi/game/runtime/progress.js').then(P=>
            P.setWorldPos({island:'maths',x:-1,y:-1}))""")
        page.keyboard.press('Escape')
        page.wait_for_function("()=>window.__octopi.world?.island==='maths'")

        # A cold desk must lock movement while its lesson is still in flight.
        page.emulate_media(reduced_motion='no-preference')
        page.goto(base+'?slot=2#/world')
        page.wait_for_selector('.world-canvas')
        approach('keeper','f01-randomness')
        pending=[]
        page.route('**/f01-randomness.js',pending.append,times=1)
        with page.expect_request('**/f01-randomness.js'):
            ask()
        page.keyboard.down('ArrowRight')
        page.wait_for_timeout(150)
        page.keyboard.up('ArrowRight')
        pending.pop().continue_()
        choices()
        click('Start')
        page.wait_for_selector('.scene-top')
        click('Leave')
        page.wait_for_selector('.world-dialog:not([hidden])')
        fading=page.get_by_role('button',name='Close',exact=True).evaluate("""el=>{
            el.click();
            const veil=document.querySelector('.island-return');
            return veil && getComputedStyle(veil).pointerEvents==='none' && veil.getAnimations().length>0;
        }""")
        assert fading
        page.wait_for_selector('.island-return',state='detached')
        returned()

        # One Escape exits the riddle. A separate Escape closes the farewell.
        page.emulate_media(reduced_motion='reduce')
        page.set_viewport_size({'width':390,'height':844})
        page.reload()
        page.wait_for_selector('.world-canvas')
        approach('keeper','f01-randomness')
        ask()
        choices()
        page.locator('.vn-choices .primary').first.click()
        page.wait_for_selector('.scene-top')
        page.keyboard.press('Escape')
        page.wait_for_selector('.world-dialog:not([hidden])')
        page.keyboard.press('Escape')
        assert not page.locator('.island-return').count()
        returned()
        ask()
        choices()
        page.locator('.vn-choices button',has_text='Field riddles').click()
        click('Back to the island')
        page.wait_for_function('()=>!__octopi.world.dialogOpen()')
        returned()

        # Deferring the final riddle leaves the map live. Passing it opens a
        # gate and requires a fresh map, still with the very same pose.
        page.evaluate('window.scrollTo(0,65)')
        approach('guardian',0)
        for solve in (False,True):
            ask()
            choices()
            click('Resume final riddle')
            if solve:
                page.fill('.last-riddle input','3/4')
                click('Answer')
                click('Continue')
            else:
                click('Return later')
            page.wait_for_function('()=>!__octopi.world.dialogOpen()')
            returned(rebuilt=solve)
            assert page.evaluate('!!__octopi.world.find("gate",1)') != solve
        assert not errors,errors
        print('Lesson, trial, field and guardian riddles, desk shortcuts, party changes and island travel passed.')
        browser.close()
    finally:
        server.terminate()
        server.wait()
