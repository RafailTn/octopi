"""Measure the actual sprite outlines at map scale over one full animation."""
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as state, sync_playwright() as pw:
    server = subprocess.Popen(
        ["node", str(root / "game/server.mjs"), "--ready-file", "-", "--port", "0",
         "--no-idle-exit", "--no-runtime-file"], stdout=subprocess.PIPE, text=True,
        env={**os.environ, "OCTOPI_GAME_STATE_DIR":state})
    try:
        page = pw.chromium.launch().new_page()
        page.goto(json.loads(server.stdout.readline())["url"])
        count = page.evaluate("""async () => {
          const lib = '/octopi/game/lib/';
          const {rigFor,idleFrame} = await import(lib+'idle.js');
          const {residents} = await import(lib+'remnants.js');
          const {ROSTER} = await import(lib+'battle.js');
          const {AVATARS} = await import(lib+'follower.js');
          const {rosters} = await import(lib+'keepers.js');
          const {GUARDIANS,MOBS} = await import(lib+'bestiary.js');
          async function image(name) {
            const im=new Image();
            im.src='/octopi/game/img/'+name+'.png';
            await im.decode();
            return im;
          }

          const canvas=document.createElement('canvas');
          canvas.width=canvas.height=56;
          const g=canvas.getContext('2d',{willReadFrequently:true});
          g.imageSmoothingEnabled=false;
          let count=0;
          function check(source,n,x,y,rig) {
            const draw=idleFrame(source,x*n,y*n,n,rig);
            const outlines=new Set();
            let rest, maxChange=0;
            const label=rig.kind+' '+(rig.id||rig.island+'-'+rig.cell);
            for(let f=0;f<=36;f++) {
              g.clearRect(0,0,56,56);
              g.drawImage(draw(f*rig.step-rig.phase+1),0,0,56,56);
              const pixels=g.getImageData(0,0,56,56).data;
              if(!rest) rest=pixels;
              let changed=0, outline='';
              for(let i=3;i<pixels.length;i+=4) {
                if(Math.abs(pixels[i]-rest[i])>80) changed++;
                outline+=pixels[i]>=128?'1':'0';
              }
              if(f===36 && changed) throw Error(label+' did not loop');
              if(['resident','companion'].includes(rig.kind)) {
                // Check the bottom three rows of the feet, clear of handheld props.
                const foot=53*56*4;
                if(!pixels.subarray(foot).every((v,i)=>rest[foot+i]===v))
                  throw Error(label+' moved its feet');
              }
              maxChange=Math.max(maxChange,changed);
              outlines.add(outline);
            }
            if(outlines.size<8 || maxChange<40) throw Error(label+' barely moves');
            count++;
          }
          const locals=await image('night/remnants'), party=await image('night/companions');
          const bosses=await image('night/bosses');
          for(const o of residents)
            check(locals,96,o.cell%8,Math.floor(o.cell/8),rigFor(o.kind,o.island,o.cell,o.id));
          ROSTER.forEach((o,i)=>check(bosses,128,i%4,i>>2,rigFor('boss',o.island,i%4,o.id)));
          AVATARS.forEach((id,i)=>{
            for(const x of [0,2,4]) check(party,72,x,i,rigFor('companion','',i,id));
          });

          // Combine the three ink masks at the renderer's working size.
          async function engraving(path,kind,island,cell) {
            const im=await image(path), sprite=document.createElement('canvas');
            sprite.width=sprite.height=64;
            const ctx=sprite.getContext('2d');
            for(let k=0;k<3;k++) ctx.drawImage(im,k*im.height,0,im.height,im.height,0,0,64,64);
            check(sprite,64,0,0,rigFor(kind,island,cell,path));
          }
          const coast=['heron','crab','turtle','cuttlefish','eel','seahorse','barnacle','ray'];
          for(const [island,list] of Object.entries(rosters)) {
            for(const i of list.keys()) {
              const path=island==='foundations'?'scenery/keeper-'+coast[i]:'keepers/'+island+'-'+i;
              await engraving(path,'keeper',island,i);
            }
            for(const i of MOBS[island].keys())
              await engraving('mobs/'+island+'-'+i,'creature',island,i);
          }
          for(const key of Object.keys(GUARDIANS)) {
            const [island,cell]=key.split('-');
            await engraving('guardians/'+key,'guardian',island,+cell);
          }
          return count;
        }""")
        print(f"OK · {count} idle cycles at 56 pixels")
    finally:
        server.terminate()
        server.wait()
