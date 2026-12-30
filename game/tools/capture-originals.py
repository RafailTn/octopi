"""Archive the legacy renderer for comparison only. Run before changing fallback rigs."""
from pathlib import Path
from base64 import b64decode
from playwright.sync_api import sync_playwright
import subprocess, tempfile, os, json
root=Path(__file__).resolve().parents[2]
out=root/'game/art/originals'
out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    with subprocess.Popen(['node',str(root/'game/server.mjs'),'--ready-file','-','--no-idle-exit','--port','0','--no-runtime-file'],stdout=subprocess.PIPE,text=True,env={**os.environ,'XDG_STATE_HOME':state}) as server:
        try:
            base=json.loads(server.stdout.readline())['url']
            browser=pw.chromium.launch()
            p=browser.new_page(bypass_csp=True)
            p.goto(base+'tools/register.html')
            p.evaluate("""async()=>{
              const {identities}=await import('/octopi/game/lib/identities.js');
              const {idleFrame,rigFor}=await import('/octopi/game/lib/idle.js');
              window.cast=identities.filter(a=>['keeper','guardian','creature','boss'].includes(a.kind));
              window.capture=async a=>{
                const ref=a.kind==='boss'?a.portrait:a.sprite;
                const img=new Image();img.src=ref.src;await img.decode();
                const n=a.kind==='boss'?128:64;
                const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}).getContext('2d');
                const g=surface(n,n),s=img.height;
                if(ref.mask){
                  const full=surface(s,s);
                  for(const [i,tone] of ['#19152e','#9985ad','#ffdf9a'].entries()){
                    const t=surface(s,s);t.drawImage(img,-i*s,0);t.globalCompositeOperation='source-in';t.fillStyle=tone;t.fillRect(0,0,s,s);full.drawImage(t.canvas,0,0);
                  }
                  g.drawImage(full.canvas,0,0,n,n);
                }else g.drawImage(img,-ref.cell%ref.columns*n,-Math.floor(ref.cell/ref.columns)*n);
                const rig=rigFor(a.kind,a.island,a.cell,a.home||a.key.split('/')[1]);
                const draw=idleFrame(g.canvas,0,0,n,rig),strip=surface(6*n,6*n);
                for(let i=0;i<36;i++)strip.drawImage(draw((36+i)*rig.step-rig.phase),i%6*n,Math.floor(i/6)*n);
                return [strip.canvas.toDataURL(),rig.step];
              }
            }""")
            times={}
            for key in p.evaluate('cast.map(a=>a.key)'):
                data,times[key]=p.evaluate('key=>capture(cast.find(a=>a.key===key))',key)
                (out/(key.replace('/','-')+'.png')).write_bytes(b64decode(data.split(',')[1]))
            (out/'timing.json').write_text(json.dumps(times,indent=2))
            browser.close()
        finally:
            server.kill()
