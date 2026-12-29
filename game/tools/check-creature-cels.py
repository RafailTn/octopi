"""Walk into each review species' sight line using disposable past-due saves."""
import json, os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
shots=Path(os.environ.get('OCTOPI_TEST_SHOTS',root/'shots'))
shots.mkdir(exist_ok=True,parents=True)
targets={
    'foundations':['f01-randomness','f06-sampling-variation','f09-power'],
    'maths':['mm01-systems','mm07-norms-inner-products','mm11-determinant-trace'],
    'modelling':['m01-golems','m09-why-normal','m13-spurious'],
    'causal':['c01-confounding','c06-graphs','c13-four-steps']}
with sync_playwright() as pw, tempfile.TemporaryDirectory() as state:
    ids=sum(targets.values(),[])
    review={k+'#3':{'box':2,'due':'2000-01-01'} for k in ids}
    save={'version':2,'lessons':{k:{'done':True,'best':1,'runs':1,'step':0} for k in ids},
          'review':review,'game':{'traveller':'female'},
          'checkpoints':{f'{t}/{i}':{'best':1} for t,n in zip(targets,[2,10,8,5]) for i in range(n)}}
    (Path(state)/'progress.json').write_text(json.dumps(save))
    server=subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--port','0',
        '--no-idle-exit','--no-runtime-file'],stdout=subprocess.PIPE,text=True,
        env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base=json.loads(server.stdout.readline())['url']
        browser=pw.chromium.launch()
        page=browser.new_page(bypass_csp=True,has_touch=True,viewport={'width':960,'height':720})
        page.set_default_timeout(6000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script("""window.draws={};
          const ctx=CanvasRenderingContext2D.prototype, draw=ctx.drawImage;
          ctx.drawImage=function(img,...args){
            if(img.dataset?.actor?.startsWith('creature/') && this.canvas.classList.contains('world-canvas')){
              const {actor,clip,cel}=img.dataset;
              ((draws[actor]??={})[clip]??=new Set()).add(cel);
            }
            return draw.call(this,img,...args)
          }""")
        page.goto(base+'#/journal')
        for island,lessons in targets.items():
            page.wait_for_selector('.sea-book')
            page.evaluate("id=>import('/octopi/game/runtime/progress.js').then(P=>P.setWorldPos({island:id,x:-1,y:-1}))",island)
            page.goto(base+'#/world')
            page.wait_for_selector('.world-canvas')
            for i,lesson in enumerate(lessons):
                key=f'creature/{island}-{i}'
                m=page.evaluate("""id=>{
                    const w=__octopi.world,m=w.find('creature',id);
                    if(!m)throw Error(id+' missing '+w.actors.filter(a=>a.kind==='creature').map(a=>a.id));
                    const [dx,dy]=m.face;
                    w.place(m.x+dx*2,m.y+dy*2);return m.face
                }""",lesson)
                page.wait_for_function('k=>draws[k]?.idle?.size>=2',arg=key)
                page.screenshot(path=shots/(key.replace('/','-')+'.jpg'))
                page.locator('.world-canvas').focus()
                arrow={1:'ArrowRight',-1:'ArrowLeft'}[m[0]] if m[0] else {1:'ArrowDown',-1:'ArrowUp'}[m[1]]
                page.keyboard.down(arrow)
                page.wait_for_function('k=>draws[k]?.alert?.size',arg=key)
                page.keyboard.up(arrow)
                page.wait_for_function('()=>__octopi.world.dialogOpen()')
                page.wait_for_timeout(750)
                observed=page.evaluate('k=>Object.fromEntries(Object.entries(draws[k]).map(([n,s])=>[n,s.size]))',key)
                print(key,observed,flush=True)
                assert observed.get('walk',0)>=2 and observed.get('settle',0)>=2, key
                for _ in range(20):
                    if page.locator('.vn-choices').is_visible(): break
                    page.locator('.world-dialog .vn-box').tap(position={'x':30,'y':30})
                page.locator('.vn-choices .btn',has_text='Not now').tap()
                page.wait_for_function('()=>!__octopi.world.dialogOpen()')
            page.goto(base+'#/journal')
        assert not errors,errors
        assert page.evaluate("async()=> (await import('/octopi/game/runtime/progress.js')).progress().review")==review
        browser.close()
    finally:
        server.terminate()
        server.wait()
