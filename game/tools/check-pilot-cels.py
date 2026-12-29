"""Check actual world draws, authored sheets, reduced motion and a missing sheet."""
import json
import os
import pathlib
import subprocess
import tempfile
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[2]
lessons = ["f01-randomness", "f02-conditional", "f03-discrete", "f04-continuous", "f05-summaries"]
record = {"version": 1, "xp": 0, "days": {},
          "lessons": {l: {"done": True, "best": 1, "runs": 1, "step": 0} for l in lessons[1:3]},
          "review": {l+"#3": {"box": 2, "due": "2000-01-01"} for l in lessons[1:3]}}
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    path = pathlib.Path(state) / "octopi-game"
    path.mkdir()
    (path / "progress.json").write_text(json.dumps(record))
    server = subprocess.Popen(["node", str(root / "game/server.mjs"), "--ready-file", "-", "--no-idle-exit",
                               "--port", "0", "--no-runtime-file"], stdout=subprocess.PIPE, text=True,
                              env={**os.environ, "XDG_STATE_HOME": state})
    try:
        base = json.loads(server.stdout.readline())["url"]
        browser = pw.chromium.launch()
        for mode in ["animated", "reduced", "fallback"]:
            page = browser.new_page(bypass_csp=True, reduced_motion="reduce" if mode == "reduced" else "no-preference")
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.add_init_script("""window.draws={};
              const ctx=CanvasRenderingContext2D.prototype, draw=ctx.drawImage;
              ctx.drawImage=function(img,...args){
                if(img.idle && this.canvas.classList.contains('world-canvas')){
                  const {actor,clip,cel}=img.dataset;
                  (draws[actor||'fallback']??=new Set()).add(clip+'/'+cel);
                }
                return draw.call(this,img,...args)
              }""")
            blocked = []
            if mode == "fallback":
                def fail(route):
                    blocked.append(route.request.url)
                    route.abort()
                page.route("**/pilot/index-ray.png", fail)
            page.goto(base+"#/")
            page.wait_for_function("window.__octopi?.ready")
            page.wait_for_timeout(600)
            if page.locator(".traveller-picker").count():
                page.locator(".traveller-picker .female").click()
            page.wait_for_selector(".world-canvas")
            if mode == "animated":
                counts = page.evaluate("""async()=>{
                  const {pilotCels}=await import('/octopi/game/lib/pilot-cels.js');
                  const totals={},issues=[];
                  const {bossPortrait}=await import('/octopi/game/lib/boss-portrait.js');
                  const icon=bossPortrait('noise-gremlin'),atlas=new Image();
                  atlas.src=icon.src;await atlas.decode();
                  const rest=document.createElement('canvas');
                  rest.width=rest.height=128;
                  rest.getContext('2d').drawImage(atlas,-128*(icon.cell%icon.columns),-128*Math.floor(icon.cell/icon.columns));
                  const portrait=rest.toDataURL();
                  // Sample the delivered artwork after shrinking it as on the
                  // world map. A thin knee or antenna may vanish only at zoom.
                  const sample=document.createElement('canvas'),pen=sample.getContext('2d',{willReadFrequently:true});
                  function inspect(cv,n,label){
                    sample.width=sample.height=n;
                    pen.drawImage(cv,0,0,n,n);
                    const rgba=pen.getImageData(0,0,n,n).data;
                    const pixels=new Set();
                    for(let i=0;i<n*n;i++)if(rgba[4*i+3]>30)pixels.add(i);
                    const stack=[pixels.values().next().value];
                    while(stack.length){
                      const pos=stack.pop();
                      if(!pixels.delete(pos))continue;
                      for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
                        const j=pos+x+n*y;
                        if(pos%n+x>=0 && pos%n+x<n && pixels.has(j))stack.push(j);
                      }
                    }
                    if(pixels.size)issues.push(label+' at '+n+'px has detached ink at '+[...pixels].slice(0,8));
                    if(label.startsWith('eel/') && n===64 && rgba.some((v,i)=>i%4===3 && i>=58*64*4 && v))
                      throw Error(label+' has ink below the moving coil');
                  }
                  for(const s of [...Object.values(pilotCels),{file:'beacon-head',size:128,cols:4,rows:2}]){
                    const img=new Image(); img.src=s.src||'/octopi/game/img/pilot/beacon-head.png';
                    await img.decode();
                    const cv=document.createElement('canvas'),g=cv.getContext('2d'),set=new Set();
                    cv.width=s.size;cv.height=img.height/s.rows;
                    for(let y=0;y<s.rows;y++)for(let x=0;x<s.cols;x++){
                      g.clearRect(0,0,cv.width,cv.height);g.drawImage(img,-x*cv.width,-y*cv.height);
                      for(const n of s.size===64?[32,48,64]:[128])
                        inspect(cv,n,s.file+'/'+(y*s.cols+x));
                      if(s.file==='noise-gremlin' && !x && !y && cv.toDataURL()!==portrait)
                        throw Error('Gremlin dialogue and chamber poses differ');
                      set.add(cv.toDataURL())
                    }
                    totals[s.file]=set.size
                  }
                  if(issues.length)throw Error(issues.join(' | '));return totals
                }""")
                assert sum(counts.values()) == 172, counts
            targets = [("keeper", l, "keeper/foundations/"+str(i)) for l,i in zip(lessons,[7,5,0,2,4])]
            targets += [("guardian", 0, "guardian/foundations-0"), ("creature", None, "creature/foundations-0")]
            for kind, name, key in targets:
                page.evaluate("""([kind,name])=>{
                    const w=__octopi.world,o=w.find(kind,name??undefined);
                    w.place(o.x,o.y+1);window.draws={};
                }""", [kind, name])
                page.wait_for_timeout(950 if kind == "keeper" else 1400)
                frames = page.evaluate("Object.fromEntries(Object.entries(draws).map(([k,v])=>[k,[...v]]))")
                if mode == "fallback":
                    assert blocked and key not in frames and "fallback" in frames, frames
                    break
                assert key in frames, (key,frames)
                if kind == "keeper":
                    assert "greet/13" in frames[key], frames
                    assert (len(frames[key]) == 1) == (mode == "reduced"), frames
            assert not errors, errors
            print(mode, "OK")
            page.close()
    finally:
        server.kill()
        server.wait()
