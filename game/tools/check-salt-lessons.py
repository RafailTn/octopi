"""Use the Saltstone instruments on a disposable voyage in Chromium."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
advance = """async () => {
    const p = window.__octopi.player;
    if (!p.view.passed && !p.view.autoSolve().ok) throw Error('Could not solve '+p.index);
    p.primary();
    await p.ready;
}"""
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(
        ['node', str(root / 'game/server.mjs'), '--ready-file', '-', '--port', '0',
         '--no-runtime-file', '--no-idle-exit'],
        env={**os.environ, 'OCTOPI_GAME_STATE_DIR':state}, stdout=subprocess.PIPE, text=True)
    try:
        base = json.loads(server.stdout.readline())['url']
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, reduced_motion='reduce')
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(10000)
        for lesson in ['f06-sampling-variation','f07-clt','f08-pvalue']:
            page.goto('about:blank')
            page.goto(base+'?test#/lesson/'+lesson)
            page.wait_for_selector('.step')
            rail=page.locator('.bench-instrument')
            def press(name):
                rail.get_by_role('button',name=name,exact=True).press('Enter')
            def read():
                return page.evaluate('window.__octopi.view().wstate')
            for _ in range(2):
                assert not rail.count() and not page.locator('.salt-study').count()
                page.evaluate(advance)
            for width in [1280,390]:
                page.set_viewport_size({'width':width,'height':844})
                assert rail.evaluate('e=>e.scrollWidth<=e.clientWidth+1'), (lesson,width)
            rail.get_by_role('button',name='Pin setting').tap()
            if lesson=='f08-pvalue':
                press('Shuffle once')
                assert read()['n']==1
                press('Shuffle 1,000')
                assert not page.evaluate('window.__octopi.view().passed')
                press('Shuffle 1,000')
                assert read()['n']==2001
                assert str(read()['tailCount'])+' of 2001' in rail.inner_text()
            else:
                press('Stamp one')
                assert read()['n']==1
                press('Stamp 1,000')
                first=read()
                if lesson=='f07-clt':
                    press('Means of 30')
                    assert read()['size']==30 and read()['n']==0
                    press('Stamp 1,000')
                    press('Individuals')
                    assert read()==first
                    press('Means of 30')
                    assert read()['n']==1000 and not page.evaluate('window.__octopi.view().passed')
                    press('Stamp 1,000')
            assert page.evaluate('window.__octopi.view().passed')
            captured=read()
            press('Swap settings')
            assert read()['n']==0
            press('Swap settings')
            assert read()==captured
            if lesson=='f06-sampling-variation':
                page.evaluate(advance)
                press('Stamp 1,000')
                assert not page.evaluate('window.__octopi.view().passed')
                press('40 pupils')
                assert read()['n']==0
                press('Stamp 1,000')
                assert read()['size']==40 and page.evaluate('window.__octopi.view().passed')
            assert page.evaluate("""() => {
                const v=window.__octopi.view(), state=v.wstate;
                const reference=v.spec.def.derive(v.spec.params,state);
                return Object.entries(reference).every(([k,x])=>Object.is(state[k],x));
            }""")
            if shots:=os.environ.get('OCTOPI_TEST_SHOTS'):
                Path(shots).mkdir(exist_ok=True,parents=True)
                rail.screenshot(path=str(Path(shots)/(lesson+'-rail.png')))
            for _ in range(30):
                if not page.evaluate('!!window.__octopi.player'):
                    break
                assert not page.locator('.salt-study').count()
                if page.evaluate('window.__octopi.view().step.phase!=="explore"'):
                    assert not page.locator('.salt-register,.salt-press').count()
                page.evaluate(advance)
            note=page.locator('.finish .salt-study[data-lesson="'+lesson+'"]')
            note.locator('summary').press('Enter')
            note.locator('.salt-plate svg').wait_for()
            print(lesson,'guided controls, native simulation and post-recall desk OK',flush=True)
        assert not errors,errors
        browser.close()
    finally:
        server.terminate()
        server.wait()
