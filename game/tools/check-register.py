"""Rebuild labelled comparisons and the unlabeled recognition sheet."""
import json, os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(['node', str(root/'game/server.mjs'), '--ready-file', '-', '--port', '0',
                               '--no-runtime-file', '--no-idle-exit'], stdout=subprocess.PIPE,
                              text=True, env={**os.environ,'OCTOPI_GAME_STATE_DIR':state})
    try:
        base=json.loads(server.stdout.readline())['origin']
        page=pw.chromium.launch().new_page(viewport={'width':1450,'height':1000})
        page.on('pageerror',lambda e: print(e.stack))
        page.goto(base+'/octopi/game/tools/register.html')
        page.wait_for_selector('body[data-ready]')
        assert page.locator('article').count()==153
        # A unique filename or atlas cell could still contain a duplicate
        # picture. Compare the rendered pixels, including packed masks.
        page.evaluate('''() => {
          const seen = new Map();
          for(const row of document.querySelectorAll('article')) {
            const key=row.dataset.key;
            for (const [i,c] of [...row.querySelectorAll('canvas')].entries()) {
              const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
              let area=0;
              for (let a=3;a<pixels.length;a+=4) area+=pixels[a]/255;
              if(area<c.width*c.height*.04) throw Error('Empty image '+key+' column '+i);
              // An ear-only crop also passes the nonempty and uniqueness
              // checks. Both bright eyes belong in the 112px head study.
              if(key==='boss/noise-gremlin' && i===1){
                for(const left of [14,75]){
                  let eye=0;
                  for(let y=42;y<60;y++)for(let x=left;x<left+23;x++){
                    const p=(y*c.width+x)*4;
                    if(pixels[p]>185 && pixels[p+3]>240)eye++;
                  }
                  if(eye<50)throw Error('Missing Gremlin eye at '+left);
                }
              }
              const raster=i+' '+c.toDataURL();
              if(seen.has(raster)) throw Error('Duplicate image '+key+' and '+seen.get(raster)+' column '+i);
              seen.set(raster,key);
            }
          }
        }''')
        for mode in ('cast','heads'):
            if mode=='heads':
                page.locator('button').click()
            page.locator('main').screenshot(path=str(root/f'game/docs/sea/{mode}-review.jpg'),quality=88)
        # The six replacement plates at dialogue scale with the unmodified
        # walking frame and silhouette beside them.
        page.evaluate('''() => {
          const main=document.querySelector('main');
          main.classList.remove('faces');
          const keepers=['foundations/6','maths/1','maths/4','maths/7','modelling/6','modelling/7'];
          const rows=keepers.map(id=>document.querySelector('[data-key="keeper/'+id+'"]'));
          main.replaceChildren(...rows);
        }''')
        page.add_style_tag(content='''
          main{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
          article{padding:18px;text-align:center}
          canvas:first-child{display:block;max-width:100%;margin:auto}
          canvas{vertical-align:middle}summary{font-size:23px;margin-top:12px;list-style:none}
        ''')
        page.locator('main').screenshot(path=str(root/'game/docs/sea/keeper-plates.jpg'),quality=92)
    finally:
        server.terminate()
        server.wait()
