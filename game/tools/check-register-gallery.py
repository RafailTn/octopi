"""Run the self-contained animation register offline, including every clip."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, subprocess, sys
root=Path(__file__).resolve().parents[2]
gallery=root/'game/docs/animation-gallery/index.html'
if not gallery.exists():
    subprocess.run([sys.executable, str(root/'game/tools/export-register.py')], check=True)
shots=Path(os.environ.get('OCTOPI_TEST_SHOTS',root/'shots'))
shots.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={'width':1200,'height':930},offline=True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(gallery.as_uri())
    page.wait_for_selector('body[data-ready]')
    page.locator('#play').click()
    assert page.locator('#who option').count()==85
    page.select_option('#isle','foundations')
    page.select_option('#kind','boss')
    assert page.locator('#who option').count()==4
    page.select_option('#who','boss/forking-paths-hydra')
    page.locator('body[data-ready="boss/forking-paths-hydra"]').wait_for()
    page.select_option('#clip','idle')
    page.screenshot(path=shots/'register-desktop.png')
    page.set_viewport_size({'width':360,'height':828})
    page.select_option('#bg','clear')
    page.check('#sil')
    page.screenshot(path=shots/'register-mobile.png',full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.select_option('#kind','')
    page.select_option('#isle','')
    page.locator('#next').click()
    assert page.locator('#track').input_value()=='1'
    page.locator('#back').click()
    assert page.locator('#track').input_value()=='0'
    page.locator('#track').press('End')
    assert page.locator('#track').input_value()==page.locator('#track').get_attribute('max')
    result=page.evaluate("""async()=>{
      let actions=0,frames=0;
      for(const row of cast){
        $('who').value=row.key;await load();
        if(document.body.dataset.ready!==row.key)throw Error(row.key);
        if(row.kind==='boss'&&!row.originalRig)throw Error('Missing original rig for '+row.key);
        if(row.originalRig){
          if(row.cols!==6||row.rows!==6||seq.length!==36||seq.some((f,i)=>f.id!==i||f.ms!==row.step))
            throw Error('Wrong original cycle for '+row.key);
          if(!$('afterLabel').textContent.includes('Restored'))throw Error(row.key);
        }
        for(const opt of $('clip').options){
          $('clip').value=opt.value;action();actions++;
          if(+document.querySelector('#track').max!==seq.length-1)throw Error(row.key);
          const n=row.size;
          for(const speed of [1,.5,.25,-1,-.25]){
            $('speed').value=String(speed);
            const start=speed<0?seq.length-1:0;
            seek(start);
            // Drive the viewer's actual animation clock at each speed, in
            // deterministic slices. Visit the middle of every exposure.
            time=seq[idx].ms/2;
            play(true);
            for(let i=0;i<seq.length;i++){
              const wanted=(start+Math.sign(speed)*i+seq.length)%seq.length;
              if(idx!==wanted)throw Error(row.key+' '+opt.value+' '+idx+' '+wanted);
              if(speed===1){
                const rgba=$('after').getContext('2d').getImageData(0,0,n,n).data;
                if(!rgba.some((b,i)=>i%4===3 && b))throw Error('empty '+row.key);
              }
              const following=(idx+Math.sign(speed)+seq.length)%seq.length;
              let remaining=(seq[idx].ms+seq[following].ms)/(2*Math.abs(speed));
              while(remaining>0){
                const step=Math.min(remaining,100);
                advance(step);
                remaining-=step;
              }
              frames++;
            }
            play(false);
            if(idx!==start)throw Error('loop '+row.key);
          }
        }
      }
      return {actions,frames};
    }""")
    print(result,flush=True)
    for speed in ['1','0.5','0.25','-1','-0.25']:
        page.select_option('#speed',speed)
        page.locator('#play').click()
        frame=page.locator('#track').input_value()
        page.wait_for_function('t=>document.querySelector("#track").value!==t',arg=frame)
        page.locator('#play').click()
    assert not errors,errors
    browser.close()
