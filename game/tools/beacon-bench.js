// A separate page keeps the prototype out of the game's module graph.
// No network or player state is needed. The webgl-only preference makes
// unsupported hardware explicit rather than timing Canvas against itself.
import {BEACON, beaconTextures, beaconFrame, beaconPose, canvasBeacon} from '../lib/beacon.js';

async function pixiBeacon(canvas,textures) {
  const {Application,Sprite,Texture,RendererType}=await import('./pixi/pixi.min.mjs');
  const app=new Application();
  await app.init({canvas,preference:['webgl'],width:canvas.width,height:canvas.height,
    autoStart:false,antialias:false,resolution:1,manageImports:false});
  if(app.renderer.type!==RendererType.WEBGL) throw Error('WebGL renderer unavailable');
  const atlas=Object.fromEntries(Object.entries(textures).map(([id,t])=>[id,Texture.from(t)]));
  const pool=[];
  let used=0;
  app.stage.scale.set(canvas.width/BEACON.width,canvas.height/BEACON.height);
  function sprite(id,x,y,w,h,opacity) {
    if(!pool[used]) pool.push(app.stage.addChild(new Sprite(atlas[id])));
    const item=pool[used++];
    item.visible=true;
    item.texture=atlas[id];
    item.position.set(x,y);
    item.width=w; item.height=h; item.alpha=opacity;
  }
  return {
    draw(board,time,reaction,still) {
      used=0;
      const head=textures.gremlin0?beaconPose(time,reaction,still,null,time%1000):null;
      beaconFrame(sprite,board,time,reaction,still,{head});
      for(let j=used;j<pool.length;j++) pool[j].visible=false;
      app.render();
    },
    destroy(){app.destroy(false,{children:true,texture:true,textureSource:true});}
  };
}

const stage=document.querySelector('#stage'), output=document.querySelector('pre');
const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const percentile=(sorted,q)=>+sorted[Math.ceil(q*sorted.length)-1].toFixed(2);
export async function benchmark({width=1152,frames=180,warmup=30,reverse=false,still=false}={}) {
  const height=Math.round(width*BEACON.height/BEACON.width);
  const started=performance.now(), textures=await beaconTextures();
  const results={width,height,frames,warmup,still,assetsMs:Math.round(performance.now()-started),runs:[]};
  const order=['Canvas 2D','PixiJS 8.24.0 WebGL'];
  if(reverse) order.reverse();
  for(const name of order) {
    const canvas=Object.assign(document.createElement('canvas'),{width,height});
    stage.replaceChildren(canvas);
    output.textContent='Testing '+name+'…';
    const start=performance.now();
    let renderer;
    try {
      renderer=name.startsWith('Canvas') ?
        {draw:canvasBeacon(canvas,textures)} : await pixiBeacon(canvas,textures);
      const intervals=[], submission=[];
      let prior=await next(), first;
      for(let i=0;i<warmup+frames;i++) {
        const board=Array.from({length:16},(_,j)=>Math.floor((i+j*13)/24)%3);
        const t=performance.now();
        renderer.draw(board,i*1000/60,['watch','warning','released'][Math.floor(i/60)%3],still);
        const elapsed=performance.now()-t;
        if(!i) first=Math.round(performance.now()-start);
        const now=await next();
        if(i>=warmup) {intervals.push(now-prior); submission.push(elapsed);}
        prior=now;
      }
      intervals.sort((a,b)=>a-b); submission.sort((a,b)=>a-b);
      results.runs.push({name,firstDrawMs:first,medianMs:percentile(intervals,.5),p95Ms:percentile(intervals,.95),
        submitP95Ms:percentile(submission,.95),over34ms:intervals.filter(d=>d>=34).length});
    } catch (e) {results.runs.push({name,error:e.message});}
    finally {renderer?.destroy?.();}
  }
  output.textContent=JSON.stringify(results,null,2);
  return results;
}
const run=document.querySelector('button');
run.onclick=async()=>{run.disabled=true;try {await benchmark();} finally {run.disabled=false;}};
