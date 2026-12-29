"""Play Wrecklight keeper controls and post-recall replays in an empty session."""
import os, json, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
controls = {
    'f09-power': (2, 'Tighten bell', 'Loosen bell'),
    'f10-intervals': (4, 'Next survey', 'Unroll ten'),
    'f11-correlation': (2, 'Plate C', 'Turn the ruler'),
    'f12-many-tests': (4, 'Return quiet tests', 'File only alarms'),
}
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--port','0',
        '--no-runtime-file','--no-idle-exit'],stdout=subprocess.PIPE,text=True,
        env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base=json.loads(server.stdout.readline())['url']
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_default_timeout(10000)
        for id,(index,a,b) in controls.items():
            page.goto('about:blank')
            page.goto(base+'?test#/lesson/'+id)
            page.wait_for_selector('.step')
            seen=False
            for _ in range(35):
                if not page.evaluate('!!window.__octopi.player'): break
                assert not page.locator('.campaign-study').count()
                if page.evaluate('window.__octopi.player.index')==index:
                    seen=True
                    rail=page.locator('.bench-instrument')
                    rail.get_by_role('button',name=a,exact=True).tap()
                    if id.startswith('f12'):
                        assert 'quiet tests ·' in rail.locator('.bench-reading').inner_text()
                    rail.get_by_role('button',name=b,exact=True).press('Enter')
                    assert page.evaluate("""()=>{
                      const v=window.__octopi.view(),st=v.wstate;
                      return Object.entries(v.spec.def.derive(v.spec.params,st)).every(([k,x])=>Object.is(st[k],x));
                    }""")
                page.evaluate("""async()=>{
                  const p=window.__octopi.player;
                  if(!p.view.passed && !p.view.autoSolve().ok)throw Error('step '+p.index);
                  p.primary(); await p.ready;
                }""")
            assert seen
            page.locator('.finish .campaign-study > summary').press('Enter')
            page.locator('.plate-keys button').last.tap()
            assert page.locator('.plate-reading').inner_text()
            print(id,'keeper controls and recall passed')
        assert not errors,errors
        browser.close()
    finally:
        server.terminate()
        server.wait()
