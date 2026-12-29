"""Try every optional district mechanism and claim at touch and desktop widths."""
import json, os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--port','0',
        '--no-runtime-file','--no-idle-exit'],stdout=subprocess.PIPE,text=True,
        env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base=json.loads(server.stdout.readline())['url']
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={'width':360,'height':800},has_touch=True,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.goto(base+'?test#/journal')
        page.wait_for_selector('.sea-book')
        ids=page.evaluate("""async()=>{
          const {districtCase}=await import('/octopi/game/lib/districts.js');
          const {districtReport,reports}=await import('/octopi/game/lib/district-report.js');
          const P=await import('/octopi/game/runtime/progress.js');
          const host=document.createElement('main');
          host.className='sea-book';
          document.body.replaceChildren(host);
          window.pack=(id,small)=>{
            const [island,i]=id.split('/');
            const file=districtCase(island,+i,()=>true);
            const data={};
            window.writes=0;
            const game={quests:()=>data,saveQuests:()=>window.writes++};
            host.className=small?'quest-desk island-desk':'sea-book';
            host.replaceChildren(districtReport(file,game));
            window.fileAgain=()=>host.replaceChildren(districtReport(file,game));
            window.claim=right=>[...host.querySelectorAll('.report-choices button')].find(b=>b.textContent===reports[id][right?1:2]).click();
          };
          window.same=JSON.stringify(P.progress());
          return Object.keys(reports);
        }""")
        assert len(ids)==25
        for width in [360,1280]:
            page.set_viewport_size({'width':width,'height':844})
            for id in ids:
                page.evaluate('args=>window.pack(...args)',[id,width==360])
                panel=page.locator('.district-report')
                if id=='foundations/0':
                    panel.locator('select').select_option('flags')
                else:
                    panel.locator('.exhibit-device > summary').press('Enter')
                    device=panel.locator('.exhibit-device')
                    device.locator('svg').first.wait_for()
                    assert device.locator('svg').first.evaluate('s=>s.querySelectorAll("path,circle,rect,line,polygon,text").length>1 && !s.textContent.includes("[object ")'),id
                    assert device.locator('input,button,select').count(),id
                    for ctrl in device.locator('input[type=range]').all():
                        if ctrl.is_visible():
                            ctrl.press('Home')
                            ctrl.press('End')
                    for ctrl in device.locator('button').all():
                        if ctrl.is_visible() and ctrl.is_enabled(): ctrl.tap()
                    if width==360 and (folder:=os.environ.get('OCTOPI_TEST_SHOTS')):
                        Path(folder).mkdir(exist_ok=True,parents=True)
                        device.screenshot(path=str(Path(folder)/('exhibit-'+id.replace('/','-')+'.png')))
                assert panel.evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(width,id,'overflow')
                assert page.evaluate('window.writes')==0,(id,'instrument credited')
                page.evaluate('window.claim(false)')
                assert page.evaluate('window.writes')==0,id
                page.evaluate('window.claim(true)')
                page.evaluate('window.fileAgain()')
                assert page.evaluate('window.writes')==1 and not panel.locator('.report-choices button').count(),id
            print(width,'px, 25 district exhibits with reversible practice and one saved finding each',flush=True)
        assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>JSON.stringify(P.progress())===window.same)")
        assert not errors,errors
        browser.close()
    finally:
        server.terminate()
        server.wait()
