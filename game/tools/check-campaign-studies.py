"""Open all local lesson replays without touching a player's save or canonical marks."""
from pathlib import Path
import tempfile, os, json, subprocess
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
ids = json.loads((root/'content/available.json').read_text())
districts = {'foundations':2, 'maths':10, 'modelling':8, 'causal':5}
save = {'version':2, 'lessons':{key:{'done':True,'best':.6} for key in ids},
        'checkpoints':{f'{k}/{i}':{'best':.8} for k,n in districts.items() for i in range(n)},
        'game':{'traveller':'female','quests':{'stories':{'done':{},'known':{},'drafts':{}}}}}
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    path=Path(state)/'progress.json'
    path.write_text(json.dumps(save))
    server=subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--port','0',
        '--no-runtime-file','--no-idle-exit'],stdout=subprocess.PIPE,text=True,
        env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base=json.loads(server.stdout.readline())['url']
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda msg: print(msg.text,flush=True) if msg.type in ['error','info'] else None)
        page.set_default_timeout(12000)
        page.goto(base+'?slot=1#/journal')
        page.wait_for_selector('.sea-book')
        page.evaluate("""async()=>{
          const P=await import('/octopi/game/runtime/progress.js');
          if(!await P.saveNow())throw Error('save');
          window.snapshot=JSON.stringify(P.progress());
          for(const d of document.querySelectorAll('.record-studies')){
            for(let el=d;el;el=el.parentElement)if(el.matches('details'))el.open=true;
          }
        }""")
        page.wait_for_function("document.querySelectorAll('.campaign-study').length===143")
        before=path.read_bytes()
        result=page.evaluate("""async()=>{
          const P=await import('/octopi/game/runtime/progress.js');
          const pause=()=>new Promise(r=>setTimeout(r,15));
          const entries=[...document.querySelectorAll('.campaign-study')],errors=[];
          for (const [index,d] of entries.entries()) {
            const id=d.dataset.island+'/'+d.dataset.lesson;
            d.open=true;
            const start=performance.now();
            while(!d.querySelector('.plate-reading') && !d.textContent.includes('Could not open') && performance.now()-start<10000)await pause();
            try {
              const key=d.querySelectorAll('.plate-keys button');
              if(key.length<2)throw Error('missing instrument '+d.textContent.slice(0,200));
              const note=d.querySelector('.plate-reading');
              const initial=note.textContent;
              key[1].click();
              if(!note.textContent || initial===note.textContent || key[1].getAttribute('aria-pressed')!=='true')throw Error('comparison');
              if(d.scrollWidth>d.clientWidth+2)throw Error('overflow '+d.scrollWidth+' / '+d.clientWidth);
              key[0].click();
              if(note.textContent!==initial)throw Error('restore');
              if(d.dataset.lesson==='f02-conditional'){
                const group=d.querySelector('.wreck-strip');
                if(!group.textContent.includes('20 / 1000') || /disease/.test(d.textContent))throw Error('wrong source');
                group.querySelectorAll('button')[1].click();
                if(!group.textContent.includes('18 / 67'))throw Error('flag count');
              }
              if(d.dataset.lesson==='c08-chains-forks-colliders' && d.dataset.island==='causal'){
                key[2].click();
                if(!note.textContent.includes('collider'))throw Error('missing collider');
              }
              if(d.dataset.lesson==='c13-four-steps'){
                const panel=d.querySelector('.wreck-strip'), steps=[...panel.querySelectorAll('button')];
                const press=name=>steps.find(b=>b.textContent===name).click();
                press('Estimate');
                if(!panel.textContent.includes('assumed causes'))throw Error('missing feedback on premature estimate');
                for(const name of ['Model','Identify','Estimate','Refute'])press(name);
                if(!panel.textContent.includes('biased analysis'))throw Error('no placebo prediction');
                key[1].click();
                if(!note.textContent.includes('ignoring Q'))throw Error('missing confounding explanation');
                press('Lift seals');
                if(steps.some(b=>b.disabled))throw Error('seals not reset');
              }
              if(d.dataset.lesson==='m07-loss'){
                const group=d.querySelector('.wreck-strip');
                group.querySelectorAll('button')[1].click();
                if(!group.textContent.includes('75th percentile · 110.1 km/h'))throw Error('wrong wind loss');
              }
              if(d.dataset.lesson==='f11-correlation'){
                const ruler=d.querySelector('.wreck-strip input');
                ruler.value=ruler.max;ruler.dispatchEvent(new Event('input'));
                if(!d.textContent.includes('provisional'))throw Error('missing extrapolation caution');
              }
              if(d.dataset.lesson==='f12-many-tests'){
                d.querySelectorAll('.wreck-strip button')[2].click();
                if(d.textContent.includes('Widow'))throw Error('premature attribution');
              }
              d.open=false;
              await pause();
              if(d.querySelector('.plate-widget'))throw Error('unclosed widget');
              if(JSON.stringify(P.progress())!==window.snapshot)throw Error('canonical marks changed');
            } catch(e){errors.push(id+' '+e.message);d.open=false;}
            if((index+1)%25===0)console.info((index+1)+' replays');
          }
          return {count:entries.length,errors};
        }""")
        print(result,flush=True)
        assert not result['errors'] and result['count']==143 and not errors,errors
        for width,lesson in [(320,'mm23-gradient-descent'),(390,'f11-correlation'),(768,'m27-metropolis'),
                             (1280,'mm02-matrices'),(390,'m23-waic'),(390,'c29-project'),(1366,'c31-deep-causal')]:
            page.set_viewport_size({'width':width,'height':844})
            pane=page.locator('.campaign-study[data-lesson="'+lesson+'"]').first
            pane.locator('summary').press('Enter')
            pane.locator('.plate-keys button').last.tap()
            assert pane.evaluate('''async e => {
                await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
                return e.scrollWidth <= e.clientWidth+2 && [...e.querySelectorAll('svg.plot text')].every(t=>{
                    const m=t.getScreenCTM();
                    return !t.getBoundingClientRect().width || Math.hypot(m.a,m.b)*parseFloat(getComputedStyle(t).fontSize)>=9.99;
                });
            }'''), (width,lesson)
            if width==320:
                zoom=pane.locator('.plot-zoom')
                zoom.press('Enter')
                assert pane.locator('.w-plot').evaluate('e=>e.scrollWidth>e.clientWidth')
                zoom.press('Enter')
                assert pane.locator('.plate-keys button').last.get_attribute('aria-pressed')=='true'
            if folder:=os.environ.get('OCTOPI_TEST_SHOTS'):
                Path(folder).mkdir(exist_ok=True,parents=True)
                pane.screenshot(path=str(Path(folder)/(lesson+'-record.png')))
            pane.locator('summary').press('Enter')
        assert page.evaluate("import('/octopi/game/runtime/progress.js').then(P=>JSON.stringify(P.progress())===window.snapshot)")
        assert path.read_bytes()==before
        assert not errors,errors
        print('143 positions paired, 11 linked, keyboard and touch, no changes to marks or save')
        browser.close()
    finally:
        server.terminate()
        server.wait()
