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
          // Interior landmarks in the 96px resident cells. These stay
          // covered even when a wrist, hood or prop moves off the torso.
          const seams={
            fen:[38,74], pip:[66,68], orra:[65,34], net:[51,66], sella:[59,65],
            bottle:[52,46], widow:[32,51], post:[63,66], passenger:[58,46],
            apprentice:[56,54], prism:[54,69], choir:[63,55], brother1:[61,59],
            brother2:[62,58], brother3:[27,43], miner:[58,51], neris:[62,49],
            pilgrim:[19,43], hermit:[26,48], pockets:[52,59], cartographer:[46,74],
            astronomer:[34,53], snow:[53,62], window:[54,56], blank:[36,58],
            mould:[63,71], shepherd:[36,44], counter:[57,55], tired:[50,29],
            tender:[63,73], student:[45,71], garden:[72,66], pearl:[37,63],
            name:[57,45], fern:[45,29], crier:[31,41], nurse:[58,43], frog:[58,65],
            maro:[60,63], rain:[41,46], courier:[66,71], scribe:[60,44], clerk:[49,50],
            engineer:[67,61], village:[30,39], hospital:[51,74], operator:[40,43],
            ferry:[67,47]
          };
          // Trace eight-connected ink through partly transparent edge
          // pixels. Ignore isolated antialiasing but never solid colour.
          function checkBody(frame,id,tick) {
            const n=96, ink=frame.getContext('2d').getImageData(0,0,n,n).data;
            const [x,y]=seams[id], start=y*n+x, at=id+' tick '+tick;
            if(ink[4*start+3]<200) throw Error(at+' has an open seam');
            const seen=new Uint8Array(n*n), queue=[start];
            seen[start]=1;
            for(let j=0;j<queue.length;j++){
              const i=queue[j];
              for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
                const k=i+dy*n+dx;
                if(seen[k] || k<0 || k>=n*n || Math.abs(k%n-i%n)>1 || ink[4*k+3]<80)continue;
                seen[k]=1;
                queue.push(k);
              }
            }
            let bottom=0, amber=0;
            for(let i=0;i<seen.length;i++){
              const k=4*i;
              if(ink[k+3]<180)continue;
              const x=i%n, y=Math.floor(i/n);
              if(!seen[i])throw Error(at+' detached ink at '+[x,y]);
              bottom=y;
              if(id==='fern' && y>=25 && y<50 && x>=56 && x<78 &&
                 ink[k]>196 && ink[k+1]>120 && ink[k+2]<140)amber++;
            }
            if(id==='fern' && amber<8)throw Error(at+' lost the amber slit');
            return bottom;
          }
          function check(source,n,x,y,rig) {
            const draw=idleFrame(source,x*n,y*n,n,rig);
            // Remove only effects that can intentionally leave the body.
            const plain=rig.kind==='resident' && idleFrame(source,x*n,y*n,n,{...rig,accent:null});
            let floor;
            const outlines=new Set();
            let rest, maxChange=0;
            // Keep scenery fixed even when a creature moves directly above it.
            const regions=rig.kind!=='creature'?[]:
              rig.island==='modelling' && rig.cell===1 ? [[1,42,16,10],[44,42,17,10]]:
              rig.island==='foundations' && rig.cell===2 ? [[41,32,18,6]]:[];
            const scenery=[];
            const label=rig.kind+' '+(rig.id||rig.island+'-'+rig.cell);
            let previous, maxDelta=0;
            const etched=['keeper','guardian','creature'].includes(rig.kind);
            // Exercise the real render path. A pose-only assertion missed
            // the renderer silently discarding every joint translation.
            const stationary=etched && idleFrame(source,x*n,y*n,n,{
              ...rig,score:{...rig.score,travel:rig.score.travel.map(()=>0)}
            });
            let movedByTravel=false;
            for(let f=0;f<=36;f+=(etched || rig.kind==='boss' ? .5 : 1)) {
              g.clearRect(0,0,56,56);
              const frame=draw(f*rig.step-rig.phase+1);
              if(plain){
                const y=checkBody(plain(f*rig.step-rig.phase+1),rig.id,f);
                floor ??= y;
                if(floor!==y) throw Error(label+' moved its feet on tick '+f);
              }
              if(stationary && !movedByTravel && f>=5) {
                const control=stationary(f*rig.step-rig.phase+1);
                const alpha=control.getContext('2d').getImageData(0,0,n,n).data;
                const ink=frame.getContext('2d').getImageData(0,0,n,n).data;
                let delta=0;
                for(let i=3;i<ink.length;i+=4)delta+=Math.abs(ink[i]-alpha[i]);
                movedByTravel=delta>12*255;
              }
              regions.forEach((rect,i)=>{
                const pixels=frame.getContext('2d').getImageData(...rect).data;
                scenery[i] ??= pixels;
                if(pixels.some((v,j)=>v!==scenery[i][j]))throw Error(label+' moved its scenery');
              });
              g.drawImage(frame,0,0,56,56);
              const pixels=g.getImageData(0,0,56,56).data;
              if(!rest) rest=pixels;
              let changed=0, outline='';
              for(let i=3;i<pixels.length;i+=4) {
                if(Math.abs(pixels[i]-rest[i])>80) changed++;
                outline+=pixels[i]>=128?'1':'0';
              }
              if(f===36 && changed) throw Error(label+' did not loop');
              if(etched && previous) {
                // How much ink disappeared or appeared in one exposure?
                // Counts both internal holes and clipping at the edge.
                let delta=0;
                for(let i=3;i<pixels.length;i+=4) delta+=Math.abs(previous[i]-pixels[i]);
                maxDelta=Math.max(maxDelta,delta/255);
              }
              previous=pixels;
              if(etched || rig.kind==='resident') {
                // Check the bottom three rows of the feet, clear of handheld props.
                const foot=53*56*4;
                if(!pixels.subarray(foot).every((v,i)=>rest[foot+i]===v))
                  throw Error(label+' moved its feet');
              }
              maxChange=Math.max(maxChange,changed);
              outlines.add(outline);
            }
            if(etched && !movedByTravel) throw Error(label+' ignored its joint travel');
            if(outlines.size<8 || maxChange<40) throw Error(label+' barely moves');
            // Even the largest wing sweep should replace less than 3%
            // of the 56 × 56 cell in a single exposure.
            if(etched && maxDelta>56*56*.03) throw Error(label+' jumped '+maxDelta+' pixels');
            count++;
          }
          const locals=await image('night/remnants'), party=await image('night/spirits');
          const bosses=await image('night/bosses');
          for(const o of residents)
            check(locals,96,o.cell%8,Math.floor(o.cell/8),rigFor(o.kind,o.island,o.cell,o.id));
          const operator=residents.find(o=>o.id==='operator');
          const alternate=rigFor('resident',operator.island,operator.cell,operator.id);
          alternate.accent=null;
          check(await image('night/operator-empty'),96,0,0,alternate);
          const {bossFields}=await import(lib+'boss-motion.js');
          const {layersFor}=await import(lib+'idle-parts.js');
          const {detents}=await import(lib+'chamber-motion.js');
          const {enterChamber}=await import(lib+'chamber.js');
          // Compare every exposure of the live chamber to its approved art.
          for(const [i,o] of ROSTER.entries()) {
            const sheet=await image('bosses/'+o.id);
            const ref=document.createElement('canvas');
            ref.width=ref.height=768;
            const g=ref.getContext('2d',{willReadFrequently:true});
            g.drawImage(sheet,0,0);
            const stage=document.createElement('div');
            document.body.append(stage);
            const index=i%4;
            const room=enterChamber(stage,{island:o.island,index,monsterId:o.id,monster:o.name,hall:o.name},
              null,()=>{},()=>{},()=>{});
            const selector='.chamber-boss canvas[data-motion="sheet"]';
            for(let j=0;j<90 && !stage.querySelector(selector);j++)await new Promise(requestAnimationFrame);
            const actor=stage.querySelector(selector);
            if(!actor)throw Error('Missing sprite for '+o.id);
            const distinct=new Set();
            for(let tick=0;tick<=36;tick++){
              const f=tick%36;
              room.tick(tick?100:0);
              const actual=actor.getContext('2d').getImageData(0,0,128,128).data;
              const saved=g.getImageData(f%6*128,Math.floor(f/6)*128,128,128).data;
              if(actual.some((v,j)=>v!==saved[j]))throw Error(o.id+' differs from sheet at tick '+tick);
              distinct.add(actor.toDataURL());
            }
            if(distinct.size!==36)throw Error('Duplicate frames for '+o.id);
            if(o.id==='noise-gremlin'){
              const {beaconTextures,beaconTicks}=await import(lib+'beacon.js');
              const board=await beaconTextures();
              if(beaconTicks.length!==8)throw Error('Missing Beacon reactions');
              for(const [i,f] of beaconTicks.entries()){
                const actual=board['gremlin'+i].getContext('2d').getImageData(0,0,128,128).data;
                const saved=g.getImageData(f%6*128,Math.floor(f/6)*128,128,128).data;
                if(actual.some((v,j)=>v!==saved[j]))throw Error('Beacon pose '+i+' differs from sheet');
              }
            }
            room.destroy();
            stage.remove();
          }
          // The archived articulated rigs are still used by capture-originals.py.
          ROSTER.forEach((o,i)=>{
            const rig=rigFor('boss',o.island,i%4,o.id);
            check(bosses,128,i%4,i>>2,rig);
            // Stress the skin beyond the idle poses. Adjacent texels
            // must keep their winding even with opposing control pulls.
            const field=bossFields(128,layersFor(rig).parts);
            for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]) {
              const shift=k=>a*field[k]+b*field[k+2]+c*field[k+4];
              for(let y=0;y<127;y++)for(let x=0;x<127;x++) {
                const k=6*(y*128+x),right=k+6,below=k+6*128;
                const u=shift(k),v=shift(k+1);
                const area=(1+shift(right)-u)*(1+shift(below+1)-v)
                  -(shift(right+1)-v)*(shift(below)-u);
                if(!(area>0))throw Error(o.id+' folded skin at '+x+','+y);
              }
            }
            // Compare both stroke directions at one identical idle phase.
            // The Gremlin's shutter reactions belong to the Beacon renderer.
            const draw=idleFrame(bosses,(i%4)*128,(i>>2)*128,128,rig);
            if(o.id==='overdispersion-ogre') {
              const top=draw(0).getContext('2d').getImageData(0,0,128,1).data;
              if(top.some((v,i)=>i%4===3 && v))throw Error('Shade fragment above the Ogre');
            }
            let ms=7*rig.step-rig.phase+1;
            for(const index of (detents[o.id]||[]).keys()) {
              const frames=[-1,1].map(direction=>{
                const stroke={index,direction};
                draw(ms);
                draw(ms+5,stroke);
                const held=draw(ms+210,stroke).getContext('2d').getImageData(0,0,128,128);
                ms+=36*rig.step;
                return held.data;
              });
              if(frames[0].every((v,k)=>v===frames[1][k]))throw Error(o.id+' ignored control '+index);
            }
          });
          const {makeSpirit}=await import(lib+'spirits.js');
          const turns=new Image();
          turns.src='/octopi/game/img/night/spirit-turns.webp';
          await turns.decode();
          const seen=new Set();
          AVATARS.forEach((id,i)=>{
            const spirit=makeSpirit(party,i,turns);
            const traveller={b:{x:0,y:0}};
            function draw(clock,idle,reduced=false,face=null,position={x:0,y:-1}) {
              g.clearRect(0,0,56,56);
              Object.assign(traveller,{idle,face,moving:!!face});
              spirit(g,28,28,56,clock,traveller,reduced,!face,position);
              return g.getImageData(0,0,56,56).data;
            }
            const rest=draw(0,0,true),still=draw(4400,4400,true);
            if(!rest.every((v,k)=>v===still[k])) throw Error(id+' moved with reduced motion');
            if(rest.filter((v,k)=>k%4===3 && v>150).length<250) throw Error(id+' is missing');
            seen.add(rest.join(','));
            // Hold hover time constant so a bob alone cannot pass the acting check.
            const neutral=draw(2000,0);
            let changed=0;
            for(let ms=850;ms<7250;ms+=125){
              const pose=draw(2000,ms);
              if(pose.some((v,k)=>Math.abs(v-neutral[k])>16))changed++;
            }
            if(changed<10) throw Error(id+' has no discernible gesture');
            // Hold hover and tail time fixed. Check that the head still
            // performs the gesture in both three-quarter views and from behind.
            const idleViews=new Set();
            for(const position of [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}]){
              const pose=ms=>draw(2000,ms,false,null,position);
              const start=pose(600);
              idleViews.add(start.join(','));
              const changed=[1750,2500,3100,3800,4400,4900].filter(ms=>
                pose(ms).subarray(0,56*24*4).some((v,k)=>Math.abs(v-start[k])>16));
              if(changed.length<2) throw Error(id+' missed idle gesture at '+JSON.stringify(position));
              const still=draw(0,0,true,null,position);
              if(draw(2200,3200,true,null,position).some((v,k)=>v!==still[k]))
                throw Error(id+' idle reduced motion at '+JSON.stringify(position));
            }
            if(idleViews.size!==4) throw Error(id+' ignored the traveller’s position');
            const views=new Set();
            for(const face of [[0,1],[0,-1],[-1,0],[1,0]]){
              const still=draw(0,0,true,face);
              if(still.filter((v,k)=>k%4===3 && v>150).length<250) throw Error(id+' missing view '+face);
              if(draw(2100,0,true,face).some((v,k)=>v!==still[k])) throw Error(id+' reduced motion '+face);
              views.add(still.join(','));
              // Sample at equal hover height with particles off. The outline
              // below the waist must change independently of the face and coat.
              const base=draw(0,0,false,face);
              let moved=false;
              for(let n=1;n<=5;n++){
                const next=draw(6000*n,0,false,face);
                let delta=0;
                for(let k=3;k<base.length;k+=4){
                  if(Math.abs(base[k]-next[k])<60) continue;
                  if(k<4*56*32) throw Error(id+' upper body moved '+face);
                  if(k>=4*56*40) delta++;
                }
                if(delta>=10) moved=true;
              }
              if(!moved) throw Error(id+' tail is still '+face);
            }
            if(views.size!==4) throw Error(id+' repeated travel view');
            count++;
          });
          if(seen.size!==AVATARS.length) throw Error('Repeated spirit artwork');

          // Combine the three ink masks at the renderer's working size.
          async function engraving(path,kind,island,cell) {
            const im=await image(path), sprite=document.createElement('canvas');
            sprite.width=sprite.height=64;
            const ctx=sprite.getContext('2d');
            // Composite the full-sized masks before downsampling, as in world.js.
            // Scaling each one independently can conceal a cracked fine edge.
            const full=document.createElement('canvas'),layer=document.createElement('canvas');
            const n=im.height;
            full.width=full.height=layer.width=layer.height=n;
            const target=full.getContext('2d'),ink=layer.getContext('2d');
            ['#19152e','#968caa','#ffdf9a'].forEach((colour,k)=>{
              ink.globalCompositeOperation='copy';
              ink.drawImage(im,k*n,0,n,n,0,0,n,n);
              ink.globalCompositeOperation='source-in';
              ink.fillStyle=colour;
              ink.fillRect(0,0,n,n);
              target.drawImage(layer,0,0);
            });
            ctx.drawImage(full,0,0,64,64);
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
