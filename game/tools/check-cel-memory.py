"""Look for retained atlases across repeated island and boss-room changes."""
import json, os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
islands=['foundations','maths','modelling','causal']
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    save={'version':2,'game':{'traveller':'female','battle':{'foes':{
        t:{'monster':1,'pending':True,'hp':0} for t in islands}}},
        'checkpoints':{f'{t}/{i}':{'best':1} for t,n in zip(islands,[2,10,8,5]) for i in range(n)}}
    (Path(state)/'progress.json').write_text(json.dumps(save))
    server=subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--port','0',
        '--no-idle-exit','--no-runtime-file'],stdout=subprocess.PIPE,text=True,
        env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base=json.loads(server.stdout.readline())['url']
        browser=pw.chromium.launch()
        page=browser.new_page(bypass_csp=True)
        page.set_default_timeout(7000)
        cdp=page.context.new_cdp_session(page)
        # Weak references let the probe observe images without extending their life.
        page.add_init_script("""window.images=[];
          window.Image=class extends Image {
            constructor(...args){ super(...args);images.push(new WeakRef(this)); }
          }""")
        page.goto(base+'#/journal')
        samples=[]
        for lap in range(3):
            for island in islands:
                page.locator('.sea-book').wait_for()
                page.evaluate("id=>import('/octopi/game/runtime/progress.js').then(P=>P.setWorldPos({island:id,x:-1,y:-1}))",island)
                page.goto(base+'#/world')
                page.locator('.world-canvas').wait_for()
                page.evaluate("""()=>{
                  const w=__octopi.world,o=w.map.objects.find(o=>o.kind==='monster'&&o.index===1);
                  w.place(o.x,o.y+1)
                }""")
                page.keyboard.press('Enter')
                page.locator('.chamber-boss canvas[data-actor]').wait_for()
                page.keyboard.press('Escape')
                page.locator('.world-canvas:visible').wait_for()
                assert not page.evaluate("()=>images.some(ref=>ref.deref()?.src.includes('/img/bosses/'))")
                # The Journal keeps a free-roaming island suspended for Back.
                # Navigate from inside a chamber to test full world disposal too.
                page.keyboard.press('Enter')
                page.locator('.chamber-boss canvas[data-actor]').wait_for()
                page.goto(base+'#/journal')
                page.locator('.sea-book').wait_for()
                page.wait_for_timeout(250)
                cdp.send('Runtime.discardConsoleEntries')
                cdp.send('HeapProfiler.collectGarbage')
                sample=cdp.send('Memory.getDOMCounters')
                sample['jsMiB']=round(cdp.send('Runtime.getHeapUsage')['usedSize']/1048576,2)
                live=page.evaluate(r"""()=>images.map(ref=>ref.deref()?.src).filter(src=>src&&/img\/(production|pilot|bosses)\//.test(src))""")
                print(lap,island,sample,'live atlas refs',live,flush=True)
                samples.append(sample)
                assert not live,live
        for key in ('nodes','jsMiB','jsEventListeners'):
            assert samples[-1][key]<=samples[7][key]*1.25,key
        browser.close()
    finally:
        server.terminate()
        server.wait()
