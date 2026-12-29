import {detents} from './chamber-motion.js';
// Canonical identities from identities.js. One atlas per actor, no global
// image cache. The scene owns decoded artwork and the simulation owns time.
function clip(ids,holds,loop=false,still=ids[0]){
  const frames=ids.map((id,i)=>({id,ms:holds[i]}));
  return {frames,loop,still,contact:holds[0]+holds[1]+holds[2],duration:holds.reduce((a,b)=>a+b,0)};
}
const keeper=(...work)=>({
  work:clip([0,1,2,3,4,5,6,7,8,9],[690,220,165,350,...work],true),
  greet:clip([10,11,12,13],[140,150,225,230],false,13),
  resume:clip([12,11,10,0],[125,130,135,150])
});
const chance={
  waiting:clip([0,1,2,3],[750,230,450,260],true),
  ready:clip([0,4,5,6,7,8,9,8,7,6,5,4],[690,170,115,95,160,230,440,165,140,110,120,160],true,9),
  pending:clip([10,11,12,13,12,11],[220,170,380,550,270,240],true,12),
  passed:clip([14,15,16,17],[145,130,165,500],false,17)
};
const mite={
  idle:clip([0,1,2,3],[470,150,240,200],true),
  walk:clip([4,5,6,7,8,9,10,11],Array(8).fill(60),true),
  alert:clip([12,13,14,15],[100,90,160,220],false,15),
  settle:clip([16,17,18,19],[100,130,175,280],false,19)
};
const monster={
  idle:clip([0,1,2,3,4,5],[360,180,180,400,200,200],true),
  notice:clip([6,7,8,9,8,7,6],[110,100,100,155,100,95,100],false,9),
  lift:clip([10,11,12,13,12,11,10],[80,95,100,145,95,90,90],false,13),
  dial:clip([14,15,16,17,16,15,14],[80,90,105,145,105,90,80],false,17),
  warning:clip([18,19,20,21,20,19,18],[80,95,145,190,120,90,80],false,21),
  released:clip([22,23,24,25,26,27],[90,100,110,120,150,500],false,27)
};
// Listen, cup one ear, echo two short taps and one late knock. The
// clattering teeth and lowered ears come after the echo.
const perch={...monster,idle:clip(
  [0,1,2,3,4,5,10,11,12,13,12,11,10,0,
    14,15,16,17,16,15,16,17,16,15,16,17,16,14,0,
    18,19,20,21,20,19,18,0,22,23,24,25,26,27,26,25,24,23,22],
  [580,160,210,90,120,240,105,95,160,560,130,95,90,300,
    110,160,65,90,65,105,65,100,95,440,70,200,95,120,740,
    160,105,120,100,95,105,155,400,120,140,170,170,180,520,190,160,150,140,120],true)};
function sheetSpec(file,cols,rows,clips,size=64){
  return {file,src:'/octopi/game/img/pilot/'+file+'.png',cols,rows,clips,size};
}
export const pilotCels={
  'keeper/foundations/7':sheetSpec('index-ray',7,2,keeper(170,145,170,220,160,230)),
  'keeper/foundations/5':sheetSpec('seahorse',7,2,keeper(150,150,170,155,255,170)),
  'keeper/foundations/0':sheetSpec('heron',7,2,{...keeper(160,150,180,145,320,165),
    acknowledge:clip([9,8,7,8,9,10,11,12,13],[75,90,120,110,75,90,90,90,230],false,13)}),
  'keeper/foundations/2':sheetSpec('turtle',7,2,keeper(270,225,230,90,280,170)),
  'keeper/foundations/4':sheetSpec('eel',7,2,keeper(180,195,120,240,180,150)),
  'guardian/foundations-0':sheetSpec('chance',6,3,chance),
  'creature/foundations-0':sheetSpec('dice-mite',5,4,mite),
  'boss/noise-gremlin':sheetSpec('noise-gremlin',7,4,perch,128),
  'boss/outlier':sheetSpec('outlier',7,4,monster,128)
};
// Exposures in registry order within each island. Keep the nine original
// specs addressable separately for the harbour regression checks.
export const campaignCels={...pilotCels};
function register(key,cols,rows,clips,extra={}){
  const file=key.replaceAll('/','-');
  campaignCels[key]={...sheetSpec(file,cols,rows,clips,cols===7&&rows===4?128:64),
    src:'/octopi/game/img/production/'+file+'.png',...extra};
}
const workTimes={
  foundations:[null,[220,125,290,145,200,270],null,[120,95,120,95,140,270],null,null,[260,190,115,130,220,350]],
  maths:[[260,210,165,360,195,225],[140,150,230,110,190,265],[290,180,110,380,120,210],[210,160,400,300,175,145],
    [280,200,170,445,235,310],[190,140,105,235,170,240],[240,185,160,210,245,295],[190,155,250,475,185,250]],
  modelling:[[230,135,210,130,175,240],[170,110,85,110,130,355],[235,165,340,315,160,220],[320,245,190,260,350,380],
    [115,90,120,355,150,175],[185,345,85,110,240,295],[130,160,265,165,195,250],[250,195,170,205,340,235]],
  causal:[[165,130,90,225,140,240],[195,115,130,255,140,190],[145,95,135,105,155,290],[285,210,165,170,290,335],
    [155,205,140,310,170,275],[265,215,160,90,185,350],[230,175,110,325,255,300],[135,130,190,110,245,230]]
};
const gateTempo={
  foundations:[0,1.08],maths:[1.15,.94,1.2,.88,1.06,1.14,1.24,.91,1.1,1.29],
  modelling:[1.22,1.03,1.11,.92,1.19,.86,1.31,1.13],causal:[1.18,.97,1.14,.82,1.09]
};
function pace(seq,factor){
  return clip(seq.frames.map(f=>f.id),seq.frames.map(f=>Math.round(f.ms*factor)),seq.loop,seq.still);
}
// Distance per complete cycle in tiles, rest rhythm, facing in the drawing.
const fauna={
  foundations:[null,[1,[240,135,155,180],true],[.52,[550,95,115,155]]],
  maths:[[.72,[190,85,115,135]],[1.35,[420,310,270,340],true],[.68,[360,130,215,140]]],
  modelling:[[.95,[285,160,235,195]],[1,[490,210,130,315],true],[1.25,[410,320,265,330]]],
  causal:[[.62,[620,125,85,185]],[.78,[340,150,180,215]],[.85,[460,205,310,175]]]
};
for(const island of Object.keys(workTimes)){
  workTimes[island].forEach((times,i)=>{
    if(times)register('keeper/'+island+'/'+i,7,2,keeper(...times));
  });
  gateTempo[island].forEach((rate,i)=>{
    if(rate)register('guardian/'+island+'-'+i,6,3,Object.fromEntries(
      Object.entries(chance).map(([name,seq])=>[name,pace(seq,rate)])));
  });
  fauna[island].forEach((row,i)=>{
    if(!row)return;
    const [stride,holds,facesRight=false]=row;
    register('creature/'+island+'-'+i,5,4,{...mite,idle:clip([0,1,2,3],holds,true)},{stride,facesRight});
  });
}
// Preserve the later drawings for comparisons. These encounters use the
// original chamber sheet and the continuous, control-driven idle rigs.
const originalBosses=new Set([
  'singular-shade','dimension-leviathan','flat-prior-phantom',
  'overdispersion-ogre','confounder','simpsons-chimera'
]);
const bossTempo={
  'base-rate-basilisk':1.12,'forking-paths-hydra':.93,'commutator-imp':.76,'singular-shade':1.25,
  'saddle-wyvern':1.08,'dimension-leviathan':1.57,'flat-prior-phantom':1.31,'overdispersion-ogre':1.18,
  'divergence-djinn':.89,'overfit-kraken':1.36,confounder:1.04,'mediator-mimic':.83,
  'collider-golem':1.46,'simpsons-chimera':1.09
};
for(const [id,rate] of Object.entries(bossTempo)){
  register('boss/'+id,7,4,{...monster,idle:pace(monster.idle,rate),released:pace(monster.released,rate)},
    {controls:detents[id],originalRig:originalBosses.has(id)});
}
export function campaignKey({kind,island,cell,id}){
  const key=kind==='boss'?'boss/'+id:kind+'/'+island+(kind==='keeper'?'/':'-')+cell;
  if(Object.hasOwn(campaignCels,key))return key;
}
export function pilotKey({kind,island,cell,id}){
  if(island!=='foundations')return;
  if(kind==='boss')return 'boss/'+id;
  return kind+'/'+island+(kind==='keeper'?'/':'-')+cell;
}
export function frameAt(seq,ms,still=false){
  if(still)return seq.still;
  let age=Math.max(0,ms);
  if(seq.loop) age%=seq.duration;
  for(const frame of seq.frames){
    if(age<frame.ms)return frame.id;
    age-=frame.ms;
  }
  return seq.frames.at(-1).id;
}

// Each state has a key drawing for reduced motion. A clip is never allowed
// to block an interaction, change a puzzle value or advance a checkpoint.
export function celDirector(spec){
  const clips=spec.clips;
  let closing=null,reverse=false;
  let active='',start=0,priorStroke=null,hold=0,facing=false,priorChallenge=false;
  return (ms,state={})=>{
    const {still=false,near=false,stroke,reaction='watch'}=state;
    const enter=name=>{active=name;start=ms;hold=0;};
    const age=()=>ms-start;
    const done=()=>active && age()>=clips[active].duration;
    if(clips.work){
      if(!active)enter('work');
      // Finish the contact before turning. A page or quill in mid-air
      // lands within 300 ms, independently of dialogue and movement.
      if(near && active==='work' && !still){
        const id=frameAt(clips.work,age());
        if(!closing && id>=4)closing={id,at:ms};
        if(closing){
          const next=closing.id+Math.floor((ms-closing.at)/50);
          if(next<=9)return {name:'work',id:next,flip:false};
        }
      }
      closing=null;
      if(near && active!=='greet' && active!=='acknowledge'){
        enter(state.record && clips.acknowledge?'acknowledge':'greet');
      }
      if(!near && (active==='greet'||active==='acknowledge'))enter('resume');
      if(active==='resume' && (done()||still))enter('work');
    }else if(clips.passed){
      const mode=state.gate||'waiting';
      if(mode!==active)enter(mode);
    }else if(clips.walk){
      if(state.right!==undefined)facing=state.right!==!!spec.facesRight;
      const mode=state.mode||'idle';
      if(active!==mode)enter(mode);
      if(mode==='walk'){
        const step=Math.floor((state.distance||0)*8/(spec.stride||1.15))%8;
        return {name:active,id:still?clips.walk.still:clips.walk.frames[step].id,flip:facing};
      }
    }else{
      if(!active)enter('idle');
      if(reaction!=='watch'){
        if(active!==reaction)enter(reaction);
      }else if(stroke && stroke!==priorStroke){
        const limb=spec.controls?.[stroke.index]??(stroke.index===0?1:2);
        const name=['','lift','dial','notice'][Math.abs(limb)];
        const nextReverse=limb*stroke.direction<0;
        if(active!==name || ms>hold+260)enter(name);
        else if(reverse!==nextReverse){
          // Exchange the loaded and resting ends without skipping a drawing.
          const seq=clips[name];
          const idx=frameAt(seq,Math.min(age(),seq.contact))-seq.frames[0].id;
          start=ms-seq.frames.slice(0,3-idx).reduce((t,f)=>t+f.ms,0);
        }
        // Rapid dial updates prolong the contact without replaying the windup.
        reverse=nextReverse;
        hold=ms+230;
      }else if(!stroke && priorStroke && hold)enter('idle');
      else if(state.challenge && !priorChallenge)enter('notice');
      else if(active==='warning'||active==='released'||(!state.challenge && priorChallenge))enter('idle');
      else if(!still && done() && !clips[active].loop && ms>hold+260)enter('idle');
      priorChallenge=state.challenge;
      priorStroke=stroke;
    }
    const seq=clips[active];
    const contact=hold?seq.contact:0;
    const elapsed=hold?Math.min(age(),contact+Math.max(0,ms-hold)):age();
    const backwards=reverse && hold && !still;
    const id=frameAt(seq,backwards?Math.min(elapsed,contact):elapsed,still);
    // Negative changes ease down from the loaded pose.
    return {name:active,id:backwards?seq.frames[0].id+seq.frames[3].id-id:id,flip:facing};
  };
}

export function paintCel(g,img,spec,id,flip=false){
  const n=spec.size;
  g.clearRect(0,0,n,n);
  g.save();
  if(flip){g.translate(n,0);g.scale(-1,1);}
  g.drawImage(img,id%spec.cols*n,Math.floor(id/spec.cols)*n,n,n,0,0,n,n);
  g.restore();
}

// Waiting and cleared guards retain the visible state tint, while gold
// hardware and the deepest engraved shadows keep their original colours.
function guardInk(g,n,gate){
  if(gate!=='waiting' && gate!=='passed')return;
  const image=g.getImageData(0,0,n,n),d=image.data;
  for(let i=0;i<d.length;i+=4){
    const v=d[i]-d[i+1];
    if(!d[i+3]||v<4||d[i+2]<d[i+1])continue;
    d[i]-=v*.65; d[i+1]+=v*.57;
    d[i+2]+=gate==='waiting'?v*.54:-v*.46;
  }
  g.putImageData(image,0,0);
}

export function loadCels(key,onReady){
  const spec=campaignCels[key];
  if(!spec || spec.originalRig)return null;
  let img=new Image(),ready=false;
  img.onload=()=>{
    if(!img)return;
    ready=img.naturalWidth===spec.size*spec.cols && img.naturalHeight===spec.size*spec.rows;
    if(ready)onReady?.();
  };
  img.src=spec.src;
  return {
    dispose(){
      if(!img)return;
      ready=false;
      img.onload=null;
      img.removeAttribute('src');
      img=null;
    },
    actor(box){
      const canvas=document.createElement('canvas'),n=spec.size;
      canvas.width=canvas.height=n;
      canvas.box=box;canvas.idle=true;
      canvas.dataset.actor=key;
      const g=canvas.getContext('2d'),direct=celDirector(spec);
      let last=-1,flipped;
      return (ms,state)=>{
        if(!ready)return null;
        const {id,name,flip}=direct(ms,state);
        if(id!==last||flipped!==flip||canvas.dataset.clip!==name){
          paintCel(g,img,spec,id,flip);
          if(spec.clips.passed)guardInk(g,n,name);
          canvas.dataset.cel=String(id);canvas.dataset.clip=name;
          last=id;flipped=flip;
        }
        return canvas;
      };
    }
  };
}
