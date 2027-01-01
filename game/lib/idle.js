import { gestureDetails } from './gesture-details.js';
import { signatures } from './signature-motion.js';
import { bossFrame } from './boss-motion.js';
import { chamberMotion } from './chamber-motion.js';
import { keeperFrame } from './keeper-motion.js';
import { residentBody, drawResident, lineResident } from './resident-motion.js';
import { layersFor, linings, windowArch, people } from './idle-parts.js';

// The pose names select timing tracks. Individual cutouts and pivots are
// specified separately so two people doing the same job can hold different tools.
export const residentsIdle = {
  fen:'swing', pip:'peek', orra:'scan', net:'stitch', sella:'stitch', bottle:'lift',
  widow:'bow', post:'lift', passenger:'swing', apprentice:'tick', prism:'polish', choir:'sing',
  brother1:'polish', brother2:'lift', brother3:'nod', miner:'swing', neris:'lift', pilgrim:'nod',
  hermit:'bow', pockets:'stitch', cartographer:'scan', astronomer:'peek', snow:'polish', window:'lift',
  blank:'peek', mould:'lift', shepherd:'nod', counter:'stitch', tired:'doze', tender:'scan',
  student:'bow', garden:'pour', pearl:'tick', name:'peek', fern:'swing', crier:'ring',
  nurse:'sing', frog:'lift', maro:'ring', rain:'swing', courier:'scan', scribe:'stitch',
  clerk:'lift', engineer:'tick', village:'nod', hospital:'bow', operator:'ring', ferry:'swing'
};

// Small secondary motions attached to props, in the resident sheet's 96px cells.
const accents = {
  fen:['lamp',32,62], miner:['lamp',53,14], hermit:['lamp',82,51],
  rain:['lamp',72,29], prism:['glint',68,54], pilgrim:['glint',75,38],
  astronomer:['glint',81,36], window:['glint',67,35], operator:['glint',66,41],
  bottle:['glint',65,48], apprentice:['glint',63,54], pearl:['glint',53,51],
  frog:['steam',70,48], counter:['spores',60,47], fern:['spores',33,44],
  shepherd:['spores',47,17], garden:['drops',77,70]
};

// Model the hand, head or paired appendages separately from the rib cage.
// Repeated sprites keep their character's gesture with individual timing.
export function rigFor(kind,island,cell,id) {
  const score=signatures[kind==='scout'?'keeper':kind]?.[island]?.[cell];
  if (kind==='companion') return null; // Spirits use their own layers and timing in spirits.js.
  let seed=2166136261;
  for (const c of [kind,island,cell,id].join('/')) seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
  const move=kind==='resident'?residentsIdle[id]:score?.name;
  const turn=({peek:-11,doze:12,bow:11,scan:-10,sing:-12,nod:10})[move]??(seed&1?7:-7);
  return {kind,id,move,score,turn,cell,island,phase:seed%3600,step:88+(seed>>>12)%24,
    accent:kind==='resident'?accents[id]:null};
}

// Exposure sheet, 36 ticks. Pairs are frame and fraction of the full
// gesture. Repeated values hold the pose. Negative keys anticipate the move.
const tracks={
  ring:[0,0,3,-.25,6,1,8,1,11,-.5,14,.9,16,.9,20,-.25,24,0],
  nod:[0,0,4,-.23,7,1,9,1,13,0,16,.65,20,0],
  scan:[0,0,5,-.65,10,-.65,15,1,22,1,27,0],
  stitch:[0,0,4,-.18,7,1,10,0,13,.83,17,0,20,.75,24,0],
  tick:[0,0,4,.85,7,.85,10,-.4,13,-.4,16,1,20,1,24,0],
  polish:[0,0,4,1,7,-.32,10,.88,13,-.25,16,.75,20,0],
  peek:[0,0,4,-.25,9,1,16,1,20,.48,23,.68,27,0],
  lift:[0,0,4,-.2,9,1,16,1,21,.25,24,.35,28,0],
  sing:[0,0,4,-.3,8,1,13,1,16,.35,19,.78,23,0],
  pour:[0,0,5,-.15,11,1,19,1,24,.2,27,.32,30,0],
  doze:[0,0,6,.24,15,1,21,1,24,-.35,27,.08,31,0],
  bow:[0,0,4,-.12,12,1,17,1,24,-.12,27,0],
  guard:[0,0,5,-.35,9,.9,13,.9,18,0,23,.38,26,0],
  wings:[0,0,4,-.38,7,1,10,-.28,13,.88,17,-.18,22,0,29,.28,35,0],
  claws:[0,0,4,-.3,7,1,11,1,14,.3,17,.8,21,0],
  pulse:[0,0,5,1,8,.6,11,1,17,0,24,-.35,33,0],
  wave:[0,0,5,.9,11,-.55,17,.72,24,-.35,31,0],
  coil:[0,0,7,1,11,1,19,-.7,23,-.7,32,0],
  swing:[0,0,4,-.32,10,1,12,1,18,-.5,23,.3,28,0]
};

function sample(keys,t) {
  for(let i=2;i<keys.length;i+=2) {
    if(t>keys[i]) continue;
    const f=(t-keys[i-2])/(keys[i]-keys[i-2]);
    return keys[i-1]+(keys[i+1]-keys[i-1])*f;
  }
  return 0;
}
const breathing=[0,0,2,0,6,1,9,1,14,0,18,0];
const engraved = kind => kind==='keeper' || kind==='guardian' || kind==='creature';
export function pose(rig,ms) {
  // Half-ticks keep thin engraved tools from jumping several pixels.
  const rate=engraved(rig.kind) || rig.kind==='boss' ? 2 : 1;
  const frame=Math.floor((ms+rig.phase)/rig.step*rate)/rate%36;
  const key=rig.score?.first ?? tracks[rig.move];
  const gesture=sample(key,frame);
  const air=sample(breathing,frame%18);
  const lead=rig.score?.third ? sample(rig.score.third,frame) : sample(key,(frame+2)%36);
  const follow=rig.score?.second ? sample(rig.score.second,frame) : sample(key,(frame+34)%36);
  const blink=rig.move==='doze'?frame>=10&&frame<=22:frame===26+(rig.phase%7);
  const nod=rig.move==='nod'||rig.move==='doze'||rig.move==='bow';
  return {frame,air,gesture,lead,follow,blink,
    angle:rig.turn*Math.PI/180*(nod?gesture:lead),
    sway:lead, drop:Math.round(air*3+(nod?3:1)*Math.max(0,lead))};
}

// Cut the original drawing into rigid cels once. A binary mask keeps
// neighbouring layers from sharing translucent outlines along a seam.
function surface(n) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingEnabled=false;
  return g;
}

// Include detached tips of the original shape in the moving layer.
// A single-pixel fringe at a slant otherwise hangs in mid-air.
function collectTips(base,patch,n) {
  const seen=new Uint8Array(base.length);
  for(let i=0;i<base.length;i++) {
    if(seen[i] || !(base[i]>>>24)) continue;
    const queue=[i];
    seen[i]=1;
    let touches=false;
    for(let j=0;j<queue.length;j++) {
      const k=queue[j];
      for(const d of [1,-1,n,-n]) {
        const q=k+d;
        if(Math.abs(q%n-k%n)>1) continue;
        if(patch[q]>>>24) touches=true;
        if(seen[q] || !(base[q]>>>24)) continue;
        queue.push(q);
        seen[q]=1;
      }
    }
    if(touches && queue.length<n*.52) {
      for(const k of queue) { patch[k]=base[k]; base[k]=0; }
    }
  }
}

function cut(body,outline,backfill) {
  const n=body.canvas.width, g=surface(n);
  g.scale(n/96,n/96);
  g.beginPath();
  for(let i=0;i<outline.length;i+=2) g.lineTo(outline[i],outline[i+1]);
  g.closePath();
  g.fill();
  g.resetTransform();
  const layer=g.getImageData(0,0,n,n), patch=new Uint32Array(layer.data.buffer);
  const original=body.getImageData(0,0,n,n), base=new Uint32Array(original.data.buffer);
  for(let i=0;i<base.length;i++) {
    if(layer.data[4*i+3]<128) patch[i]=0;
    else { patch[i]=base[i]; base[i]=0; }
  }
  if(backfill!==false) collectTips(base,patch,n);
  // Paint only along a connected seam. Sampling through transparent
  // space would leave a second outline behind when the limb swings out.
  if(backfill) {
    const neck=backfill==='neck', reach=Math.ceil(n*(neck ? .04 : .045));
    const pixels=base.slice();
    for(let i=0;i<patch.length;i++) {
      if((pixels[i]>>>24)<175) continue;
      for(const delta of neck?[-n]:[-1,1,-n,n]) {
        // Keep the extension inside the sleeve, away from exposed edges.
        const side=Math.abs(delta)===1?n:1;
        if(!(pixels[i-side]>>>24) || !(pixels[i+side]>>>24)) continue;
        if((patch[i+delta]>>>24)<155) continue;
        for(let d=1;d<=reach;d++) {
          const j=i+d*delta;
          if((patch[j]>>>24)<120 || Math.abs(j%n-i%n)>reach) break;
          if(!(patch[j-side]>>>24) || !(patch[j+side]>>>24)) break;
          if(!base[j]) base[j]=pixels[i];
        }
      }
    }
  }
  body.putImageData(original,0,0);
  g.putImageData(layer,0,0);
  return g.canvas;
}

function closedEyes(head,eyes) {
  const g=surface(96);
  g.drawImage(head,0,0);
  // The short eye at a turned cheek may end on a hat, beard or
  // spectacle rim. Pick adjacent skin before either lid is painted.
  const skin=[];
  for(let i=0;i<eyes.length;i+=2){
    const x=eyes[i],y=eyes[i+1];
    let best=null, light=-1;
    for(const dy of [3,4]){
      const [red,green,blue,a]=g.getImageData(x,y+dy,1,1).data;
      if(a>200 && red+green+blue>light){best=[red,green,blue];light=red+green+blue;}
    }
    const near=skin[0];
    skin.push(near && light<.72*(near[0]+near[1]+near[2])?near:best);
  }
  for(let i=0;i<eyes.length;i+=2){
    const colour=skin[i/2];
    if(!colour) continue;
    const x=eyes[i],y=eyes[i+1];
    g.fillStyle='rgb('+colour.join(',')+')';
    g.fillRect(x-2,y-2,4,5);
    g.fillStyle='#372536';
    g.fillRect(x-2,y+1,4,1);
  }
  return g.canvas;
}

function propEffect(g,rig,pose) {
  const [kind,cx,cy]=rig.accent;
  const t=pose.frame/36;
  g.save();
  if (kind==='lamp') {
    const glow=g.createRadialGradient(cx,cy,0,cx,cy,13);
    glow.addColorStop(0,'#fff6b8');
    glow.addColorStop(1,'#ffb64300');
    // Whole cycles keep the flame continuous across the last exposure.
    g.globalAlpha=.55+.19*Math.sin(6*Math.PI*t)+.12*Math.sin(16*Math.PI*t);
    g.fillStyle=glow;
    g.fillRect(cx-13,cy-13,26,26);
  } else if (kind==='glint') {
    const flash=Math.max(0,1-Math.abs(t-.34)*9);
    g.globalAlpha=flash;
    g.fillStyle='#ffface';
    const r=Math.round(5*flash);
    g.fillRect(cx-r,cy-1,2*r,2);
    g.fillRect(cx-1,cy-r,2,2*r);
  } else if (kind==='drops') {
    // Follow the metal spout through the wrist and torso rotations. Water
    // leaves the lip in the can's direction, then falls straight down.
    if (pose.gesture>=.6) {
      const lip=g.getTransform().transformPoint({x:cx,y:cy});
      const x=Math.round(lip.x), y=Math.round(lip.y);
      g.resetTransform();
      g.fillStyle='#b9eeff';
      g.fillRect(x,y,3,2);
      g.fillStyle='#76ccff';
      g.fillRect(x+2,y+1,2,3);
      for(let j=0;j<2;j++) {
        const age=(pose.frame%6)/6+j*.5;
        const f=age%1;
        g.fillRect(x+3+Math.round(2*f),y+4+Math.round(6*f*f),2,2);
      }
    }
  } else {
    g.fillStyle=kind==='steam'?'#ffebda':'#ffdf89';
    for (let j=0;j<3;j++) {
      const age=(t*2+j/3)%1;
      g.globalAlpha=Math.sin(age*Math.PI)*(kind==='steam' ? .42 : .86);
      const drift=Math.sin(age*5+j)*(kind==='steam'?3:10);
      g.fillRect(cx+Math.round(drift),cy-Math.round(20*age),2,2);
    }
  }
  g.restore();
}

function paintPatches(g,shapes) {
  for(const [ink,...points] of shapes) {
    g.fillStyle=ink;
    g.beginPath();
    for(let i=0;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
    g.fill();
  }
}

// The same atlas cell always has the same layers, even where several
// lessons use it. Only the exposure and output canvas belong to an actor.
const sheets=new WeakMap();
function separate(source,sx,sy,n,rig) {
  if(!sheets.has(source)) sheets.set(source,new Map());
  const cache=sheets.get(source), key=[sx,sy,n,rig.kind,rig.move].join('/');
  if(cache.has(key)) return cache.get(key);
  const body=surface(n);
  body.drawImage(source,sx,sy,n,n,0,0,n,n);
  const {head,eyes,parts,still}=layersFor(rig);
  // Deep overlaps (braids, veils, the window frame) have their own
  // painted underlayers. Other collars bend with the neck.
  const joined=rig.kind==='resident' && !['net','sella','widow','prism','miner','hermit','window','blank','counter','village'].includes(rig.id);
  const fixed=!joined && still && cut(body,still,false);
  if(rig.id==='window') {
    const pane=fixed.getContext('2d');
    pane.save();
    pane.globalCompositeOperation='destination-over';
    const arch=surface(n);
    paintPatches(arch,windowArch);
    pane.drawImage(arch.canvas,0,0);
    pane.restore();
  }
  const lining=rig.kind==='resident' && linings[rig.id];
  const props=parts.map(part=>cut(body,part.outline,lining?null:'arm'));
  const face=!joined && head && cut(body,head.outline,'neck');
  // Fill the regions uncovered by a moving limb once, after all cutouts
  // have been lifted. Clip the lining to the original silhouette so it
  // cannot close an opening in the net or paint beyond the clothing.
  if(lining) {
    const back=surface(n);
    paintPatches(back,lining);
    lineResident(rig.id,back,source,sx,sy,props[0]);
    back.globalCompositeOperation='destination-in';
    back.drawImage(source,sx,sy,n,n,0,0,n,n);
    body.save();
    body.globalCompositeOperation='destination-over';
    body.drawImage(back.canvas,0,0);
    body.restore();
  }
  const torso=joined && residentBody(body,rig,people[rig.id],closedEyes);
  const closed=face && eyes?.length && closedEyes(face,eyes);
  const layers={body:body.canvas,fixed,props,face,closed,torso};
  cache.set(key,layers);
  return layers;
}

export function idleFrame(source,sx,sy,n,rig) {
  const g=surface(n), canvas=g.canvas;
  canvas.box=source.box;
  canvas.idle=true;
  if (engraved(rig.kind)) {
    const draw=keeperFrame(g,source,sx,sy,n,layersFor(rig),rig.score.travel);
    let frame;
    return ms=>{
      const p=pose(rig,ms);
      if (frame!==p.frame) {
        draw(p);
        if(rig.score) gestureDetails(g,rig,p);
        frame=p.frame;
      }
      return canvas;
    };
  }
  if (rig.kind==='boss') {
    const draw=bossFrame(g,source,sx,sy,n,layersFor(rig).parts,rig.id);
    const respond=chamberMotion(rig.id);
    let frame,previous;
    return (ms,stroke)=>{
      const p=pose(rig,ms);
      if(frame===p.frame && stroke===previous)return canvas;
      frame=p.frame;
      previous=stroke;
      const angles=respond(p,ms,stroke);
      const anchor=draw(angles);
      gestureDetails(g,rig,{...p,gesture:angles[0],follow:angles[1],lead:angles[2],anchor});
      return canvas;
    };
  }
  const {body,fixed,props,face,closed,torso}=separate(source,sx,sy,n,rig);
  const drawBody=torso && drawResident(g,torso,rig);
  const {head,parts}=layersFor(rig);
  const hip=Math.round(n*.72), unit=n/96;
  const wide=rig.kind==='scout';
  const paint=img=>g.drawImage(img,0,0,n,n);
  const pivot=(part,angle,dx=0,dy=0)=>{
    const x=Math.round(part.x*unit), y=Math.round(part.y*unit);
    g.translate(x+Math.round(dx*unit),y+Math.round(dy*unit));
    g.rotate(angle);
    g.translate(-x,-y);
  };
  // Effects travel with the cel that owns the prop.
  const owner=rig.accent && ([fixed,face,...props].find(layer=>layer &&
    layer.getContext('2d').getImageData(rig.accent[1],rig.accent[2],1,1).data[3]>0) || body);
  let last=-1;
  return ms=>{
    const p=pose(rig,ms);
    if(last===p.frame) return canvas;
    last=p.frame;
    g.clearRect(0,0,n,n);
    // Let the keeper lean in front of the pane. The palm and sill are
    // in the foreground and stay together as the sleeve moves.
    const split=rig.id==='window'?51:0;
    if(split) g.drawImage(fixed,0,0,n,split,0,0,n,split);
    // Leave an overlap at the belt so a tilted waist cannot open a gap.
    const lean=(wide?0:rig.move==='doze'?-.065:.042)*p.lead;
    if(rig.id==='courier') p.scarf=4*(sample(tracks.scan,(p.frame+35)%36)-p.gesture);
    if(drawBody) drawBody(p,lean);
    else g.drawImage(body,0,hip-1,n,n-hip+1,0,hip-1,n,n-hip+1);
    g.save();
    // The torso settles over the hips. Hands trail the first weight shift.
    pivot({x:48,y:69},lean,0,wide?Math.min(p.drop,2):p.drop);
    if(!drawBody) g.drawImage(body,0,0,n,hip,0,0,n,hip);
    if(owner===body) propEffect(g,rig,p);
    if(face) {
      g.save();
      pivot(head,p.angle*(wide ? .65 : 1),0,rig.move==='sing'?-2*p.lead:0);
      paint(p.blink && closed?closed:face);
      if(owner===face) propEffect(g,rig,p);
      g.restore();
    }
    props.forEach((layer,i)=>{
      const part=parts[i];
      const a=rig.id==='pockets'?sample([0,0,17,0,20,1,21,.78,24,0],p.frame)
        :i===0?p.gesture:i===1?p.follow:p.lead;
      g.save();
      pivot(part,part.angle*a*Math.PI/180,part.dx*a,part.dy*a);
      paint(layer);
      if(owner===layer) propEffect(g,rig,p);
      g.restore();
    });
    g.restore();
    if(fixed) {
      if(split) g.drawImage(fixed,0,split,n,n-split,0,split,n,n-split);
      else paint(fixed);
      if(owner===fixed) propEffect(g,rig,p);
    }
    return canvas;
  };
}
