// Editable cel artwork for Driftwood's Chance guardian and Dice Mite.
// Run node game/art/pilot/gate.mjs with Node 22+ to publish both PNGs.
// Each row in the two exposure sheets is one drawing. Coordinates describe
// contacts, contour corners and overlapping plates, never a rig or tween.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';

const out=fileURLToPath(new URL('../../img/pilot/',import.meta.url));
mkdirSync(out,{recursive:true});
const armour=['19152e','30203c','482d4a','603956','79516a','8e5871','a76a82','c08793','d4a39f','f5c984','ffdf9a','ffecd0'];
const chitin=['19152e','302339','433245','584657','6c5663','806974','937d80','ab9290','ccb0a0','e3b775','ffdf9a','fff4d8'];
const round=Math.round;
// Integer raster tools. The same compact palette covers cloth, bone and iron.
function sketch(){
  const ink=new Int8Array(64*64).fill(-1);
  function dot(c,x,y){
    x=round(x); y=round(y);
    if(x>=0&&x<64&&y>=0&&y<64)ink[64*y+x]=c;
  }
  function line(c,x,y,...p){
    for(let i=0;i<p.length;i+=2){
      const u=p[i],v=p[i+1],n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
      for(let j=0;j<=n;j++)dot(c,x+(u-x)*j/n,y+(v-y)*j/n);
      x=u;y=v;
    }
  }
  function fill(c,...p){
    if(p.length%2 || p.some(t=>!Number.isFinite(t)))throw Error(p);
    for(let y=0;y<64;y++){
      const crossings=[];
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        if((p[i+1]>y)!==(p[j+1]>y))
          crossings.push(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1]));
      }
      crossings.sort((a,b)=>a-b);
      for(let k=0;k<crossings.length;k+=2)
        for(let x=Math.ceil(crossings[k]);x<=crossings[k+1];x++)dot(c,x,y);
    }
    line(c,...p,p[0],p[1]);
  }
  function plate(c,...p){fill(c,...p);line(0,...p,p[0],p[1]);}
  return {ink,dot,line,fill,plate};
}
function atlas(name,cols,palette,cels,draw){
  const rgb=palette.map(c=>Buffer.from(c+'ff','hex'));
  const w=cols*64,h=cels.length/cols*64,bytes=Buffer.alloc(w*h*4),unique=new Set();
  for(const [i,pose] of cels.entries()){
    const pen=sketch();
    draw(pen,pose);
    unique.add(pen.ink.join(','));
    // These two designs have no free particles. A second connected
    // component means a snapped chain, isolated toe or floating detail.
    const unseen=new Set(pen.ink.keys());
    for(const j of unseen)if(pen.ink[j]<0)unseen.delete(j);
    const stack=[unseen.values().next().value];
    while(stack.length){
      const k=stack.pop();
      if(!unseen.delete(k))continue;
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        if((k%64+dx)>=0 && (k%64+dx)<64 && unseen.has(k+dx+64*dy))stack.push(k+dx+64*dy);
      }
    }
    assert.equal(unseen.size,0,name+' frame '+i+' has detached pixels');
    for(let j=0;j<4096;j++){
      const c=pen.ink[j];
      if(c>=0)rgb[c].copy(bytes,4*((64*Math.floor(i/cols)+(j>>6))*w+(i%cols)*64+j%64));
    }
  }
  assert.equal(unique.size,cels.length,name+' contains duplicate drawings');
  function chunk(name,data){
    const type=Buffer.from(name),len=Buffer.alloc(4),crc=Buffer.alloc(4);
    len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(data,crc32(type)));
    return Buffer.concat([len,type,data,crc]);
  }
  const header=Buffer.alloc(13);
  header.writeUInt32BE(w);header.writeUInt32BE(h,4);header[8]=8;header[9]=6;
  const raw=Buffer.alloc((4*w+1)*h);
  for(let y=0;y<h;y++)bytes.copy(raw,y*(4*w+1)+1,4*w*y,4*w*(y+1));
  writeFileSync(out+name+'.png',Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))
  ]));
}

// Breastplate x, shoulder drop, helm x/y/turn, elbow x/y, fist x/y,
// beam centre x/y, pan tilt, suspension swing, shield x/y/width,
// left hem x/y, windward pennant y, front boot x.
const sentinel=[
  // Waiting. The folds lift after the intake of breath.
  [32,0,33,1, 0,17,14,11,7, 12,15, 0,0, 47,28,10, 4,48,20,19],
  [32,1,32,2,-1,17,15,11,8, 12,16, 1,0, 47,29,10, 6,49,22,19],
  [32,1,32,2,-1,17,15,11,8, 12,16, 0,1, 46,29,10, 7,47,19,19],
  [32,0,33,1, 0,17,14,11,7, 12,15,-1,0, 47,28,10, 6,46,18,19],
  // Brace, take the slack, lift, overshoot, rebound and level.
  [33,2,33,3,-1,18,17,12,10,13,18, 0,0, 48,30,10, 6,49,24,19],
  [34,2,34,3,-1,18,16,14,8, 14,16,-2,-1,49,29,10, 7,50,21,19],
  [33,0,32,2,-1,18,12,14,3, 14,11,-3,-1,49,27,10, 4,48,18,19],
  [32,0,31,1,-1,17,11,13,2, 13,10, 4,1, 48,26,10, 2,45,15,19],
  [32,0,32,1, 0,17,12,12,3, 12,11,-2,2, 47,27,10, 3,44,16,19],
  [32,0,33,1, 0,17,12,12,4, 12,12, 0,0, 47,27,10, 5,46,19,19],
  // Reconsider. Look down at the lower pan, then close the shield.
  [32,0,32,2,-1,17,13,12,5, 12,13, 2,0, 46,26,10, 5,47,18,19],
  [31,1,30,4,-2,17,15,12,8, 12,16, 3,1, 43,25,11, 6,49,17,19],
  [31,2,30,5,-2,16,16,11,9, 12,17, 1,0, 41,26,11, 7,50,21,19],
  [32,1,31,3,-1,17,15,11,8, 12,16,-1,0, 44,28,10, 5,49,23,19],
  // Passage. Reverse the helmet, shift the forward boot, turn shield edge-on.
  [33,1,34,2,1,18,15,13,7, 14,15,-1,0, 49,28, 9, 4,47,21,19],
  [35,2,37,3,2,21,17,16,9, 16,17,-2,-2,51,29, 8, 5,45,17,22],
  [38,1,40,2,2,25,18,20,11,20,19,2,-2,53,30, 6, 9,43,16,26],
  [39,0,42,1,2,27,17,23,11,23,19,0,0, 54,30, 5,13,47,20,29]
];
function chance({line:l,fill:f,plate:p,dot:d},pose){
  const [x,y,h,k,turn,ex,ey,hx,hy,bx,by,tilt,wind,sx,sy,r,u,v,flag,boot]=pose;
  const step=Math.max(0,boot-19),lift=step===3?3:step===7?2:0;
  // Torn strips of the cloak behind the shield.
  p(3,x+4,10+y,x+15,12+y,61,flag,54,flag-1,62,flag+7,53,flag+5,59,flag+11,46,48,x+2,49);
  l(6,x+6,11+y,51,flag-3,60,flag);
  l(1,x+8,15+y,54,flag+3,60,flag+6);
  l(5,51,flag+5,56,flag+11,51,flag+17);
  p(2,x-9,14+y,x+7,21+y,x+6,45,33+step,54,26+step,59,27+step,54,9+step,58,14+step,52,u,56,u+5,49,u-1,v+2,u+1,v-4,x-14,32,x-10,23);
  f(4,x-9,20+y,x-12,32,u+2,v-3,u,v,u+6,v-3,u+5,v+1,x-10,39);
  f(5,x-9,32,u+11,v-5,u+6,52,u+13,49,x-5,34);
  l(6,x-11,30,u+5,v-6,u+1,v-2);l(1,u+4,54,x-10,40,x-8,32);
  l(6,u+6,53,x-12,42);l(3,u+7,55,x-9,47);l(5,u+13,54,x-3,37);
  // Narrow seams distinguish the cloak lining from the long outer folds.
  l(3,u+5,v-2,x-12,35,x-10,32);
  l(5,u+2,v-2,u+5,v-5);l(6,u+10,52,u+13,49);
  l(4,x-8,43,x-11,49,x-15,52);
  // Strapped greaves, lifted boot and receding boot.
  function leg(ax,knee,foot,kneeY,sole,s){
    p(2,ax-3,32,ax+3,31,knee+3,kneeY,knee+2,kneeY+4,foot+2,sole-5,foot+2,sole-1,foot-2,sole-1,foot-2,sole-6,knee-3,kneeY);
    // Trace heel to toe in ankle-local coordinates on either side.
    p(3,foot-2*s,sole-5,foot+2*s,sole-5,foot+5*s,sole-2,foot+6*s,sole,foot-2*s,sole);
    l(6,foot-1,sole-4,foot+2*s,sole-4,foot+4*s,sole-2);
    l(5,ax-2,34,knee-2,kneeY-2);l(4,ax+1,36,knee+1,kneeY-2);
    p(5,knee-3,kneeY-1,knee,kneeY-4,knee+3,kneeY-1,knee+2,kneeY+2,knee,kneeY+3,knee-3,kneeY+2);
    l(7,knee-2,kneeY-1,knee,kneeY-3,knee+1,kneeY-2);d(9,knee-1,kneeY);
    l(5,knee-1,kneeY+4,foot-1,sole-6,foot+2*s,sole-2,foot+5*s,sole-1);
    l(6,foot-1,sole-5,foot+2*s,sole-3);l(3,knee+1,kneeY+4,foot+1,sole-6);
    l(4,knee-2,kneeY,knee,kneeY+2,knee+2,kneeY-1);
    d(6,knee+1,kneeY);d(7,knee-1,kneeY-2);
    l(7,knee-2,kneeY+5,knee,kneeY+5);l(1,foot-2,sole-7,foot+1,sole-7);
  }
  leg(x+5,41+round(step/4),43,41,62,1);
  leg(x-6,25+round(step*.7),boot,40-lift,62-lift,-1);
  // Tabard, split leather lames, sash and exposed breastplate beneath the arm.
  p(4,x-6,25+y,x+6,25+y,x+7,39,x+3,37,x,48,x-2,44,x-4,51,x-5,40,x-9,41);
  f(2,x-4,29,x-1,34,x-3,44);l(6,x,30,x,42);l(1,x+3,29,x+4,37);
  for(let j=0;j<3;j++){
    const a=26+y+j*3;
    l(2,x-9,a,x-4,a+1,x,a+3,x+7,a);l(6,x-9,a-1,x-5,a);
    d(7,x-7,a);d(5,x+4,a+1);
  }
  p(3,x-11,11+y,x-3,8+y,x+4,8+y,x+10,12+y,x+9,21+y,x+5,28+y,x-6,27+y,x-10,20+y);
  f(5,x-8,12+y,x-2,10+y,x+1,12+y,x,22+y,x-5,20+y);
  f(4,x+2,13+y,x+7,12+y,x+6,18+y,x+2,21+y);
  for(let j=0;j<3;j++){
    const a=14+y+4*j;
    l(1,x-7,a,x,a+3,x+6,a);l(6,x-7,a-1,x-1,a+2);l(4,x+1,a+2,x+6,a-1);
  }
  for(const s of [-1,1]){
    l(4,x+2*s,11+y,x+5*s,14+y);
    d(7,x+5*s,13+y);d(3,x+4*s,17+y);d(7,x+4*s,18+y);
    d(6,x+5*s,22+y);d(2,x+4*s,23+y);
  }
  l(7,x-1,12+y,x,16+y);l(1,x-7,25+y,x+6,25+y);l(5,x-7,26+y,x+5,26+y);
  f(8,x-2,25+y,x,24+y,x+1,25+y,x,27+y);d(3,x,25+y);
  // Raised shoulder and hand painted around the two moving elbow seams.
  p(4,x-6,10+y,x-11,8+y,ex,ey-3,hx,hy-2,hx-2,hy+2,ex-2,ey+2,ex+3,ey+3,x-7,16+y);
  l(7,hx+2,hy,ex,ey-2,x-10,9+y);l(2,hx+1,hy+2,ex-1,ey+1,ex+2,ey+2);
  l(5,hx+3,hy+2,ex,ey);l(1,ex-1,ey-2,ex+2,ey+1);
  p(4,x-14,12+y,x-11,7+y,x-6,7+y,x-3,10+y,x-6,14+y,x-10,13+y);
  l(7,x-13,11+y,x-10,8+y,x-7,8+y);l(2,x-12,12+y,x-8,11+y,x-5,12+y);
  d(8,x-10,9+y);d(6,x-7,10+y);
  // Cubic helmet. The two profiles expose different pip arrangements.
  const side=Math.sign(turn)||-1, depth=1+Math.abs(turn);
  p(2,x-5,8+y,x-3,6+y,x+3,6+y,x+5,10+y,x,13+y,x-5,10+y);
  l(6,x-4,9+y,x,11+y,x+4,9+y);
  const a=h-4,b=h+4,corner=h+side*(4-depth);
  p(5,a,k+1,h,k,b,k+1,b,k+7,h,k+9,a,k+7);
  f(3,corner,k+2,h+side*3,k+1,h+side*3,k+6,corner,k+7);
  l(7,a+1,k+1,h,k+1,b-1,k+1);l(6,a+1,k+2,a+1,k+5);l(2,corner,k+2,corner,k+7);
  const eye=h+side*(depth-1);
  l(0,eye-2,k+4,eye+2,k+4);d(9,eye+side,k+4);
  d(1,h-side*2,k+3);d(1,h-side*2,k+6);d(2,h,k+6);
  if(depth>1)d(7,h+side*3,k+3);
  if(depth===3)d(2,h+side*3,k+5);
  l(1,a+1,k+7,h,k+8,b-1,k+7);
  // Bossed shield. Turning it edge-on exposes the arm and the far pauldron.
  p(3,x+6,10+y,x+10,10+y,sx+3,sy-7,sx+2,sy+3,x+6,sy-6);
  l(6,x+9,11+y,sx+1,sy-6);
  p(3,sx-r,sy-8,sx-2,sy-13,sx+r-2,sy-9,sx+r+1,sy-2,sx+r-1,sy+6,sx+1,sy+13,sx-r,sy+7);
  const q=r-2;
  p(4,sx-q,sy-7,sx-2,sy-11,sx+q-1,sy-8,sx+q,sy+4,sx,sy+11,sx-q,sy+6);
  l(7,sx-r+1,sy-8,sx-2,sy-12,sx+r-2,sy-8);
  l(6,sx-r+1,sy-7,sx-r+1,sy+6,sx,sy+12);
  for(const sign of [-1,1]){
    l(2,sx,sy-9,sx+sign*(q-1),sy-5,sx,sy+7);
    l(5,sx+sign*(q-1),sy-3,sx+sign*(q-1),sy+3,sx,sy+9);
    d(7,sx+sign*(r-1),sy-4);d(6,sx+sign*(r-1),sy+4);
  }
  l(6,sx-1,sy-9,sx-1,sy+8);l(2,sx+1,sy-7,sx+1,sy+7);
  p(5,sx-q/2,sy,sx,sy-4,sx+q/2,sy,sx,sy+4);d(8,sx-1,sy-1);d(7,sx,sy);
  // Chamfered metal, tiny copper nails and wear around the boss.
  if(r>=8){
    l(5,sx-5,sy+4,sx-2,sy+7);l(2,sx+3,sy+5,sx+6,sy+2);
    l(6,sx-6,sy-5,sx-3,sy-8);l(1,sx+3,sy-8,sx+6,sy-6);
    for(const s of [-1,1]){
      d(7,sx+5*s,sy-3);d(6,sx+5*s,sy+3);d(2,sx+4*s,sy+3);
      d(7,sx+s,sy-6);d(5,sx+s,sy+6);
    }
    l(6,sx-2,sy,sx,sy-2,sx+2,sy);l(3,sx-2,sy+1,sx,sy+2,sx+2,sy+1);
  }
  // Balance with real suspension. Both chains begin at the beam. The
  // swinging bowls stay horizontal even while the beam tips past level.
  p(3,hx-1,hy,hx+1,hy,bx+1,by+3,bx-1,by+3);
  l(7,hx,hy+1,bx,by+2);
  p(5,hx-2,hy-1,hx+1,hy-2,hx+3,hy+1,hx+1,hy+3,hx-2,hy+1);
  l(7,hx-1,hy-1,hx+1,hy-1);l(2,hx-1,hy+1,hx+1,hy+1);d(9,hx,hy);
  for(const s of [-1,1]){
    const pin=bx+s*6,py=by+tilt*s,pan=pin+wind,lip=py+12;
    l(0,bx,by,pin,py);l(6,bx,by-1,pin,py-1);d(9,pin,py);
    l(1,pin-1,py,pan-5,lip,pan+5,lip,pin+1,py);
    l(5,pin,py,pan-4,lip,pan+4,lip,pin,py);l(4,pin,py,pan,lip);
    d(5,pin,py+2);d(5,round((pin+pan-4)/2),py+6);
    l(6,pan-3,lip-2,pan-4,lip);l(4,pan+3,lip-2,pan+4,lip);
    p(4,pan-4,lip,pan+4,lip,pan+2,lip+2,pan,lip+3,pan-2,lip+2);
    l(7,pan-3,lip,pan+3,lip);d(9,pan-2,lip);d(6,pan,lip+2);
  }
  d(10,bx,by);
}
atlas('chance',6,armour,sentinel,chance);

// Dice Mite. Left, rear, right and near corners of the shell, head centre,
// the two searching claws, and contacts of the other three pairs of feet.
// Each walk drawing alternates four load-bearing legs and four in recovery.
// The pips are on one permanent face of the die throughout.
const mite=[
  // Probe left, then right.
  [14,22,30,4,54,10,37,29, 21,35, 2,55,34,58, 1,47,3,41,12,39, 61,43,56,52,25,53],
  [13,21,30,4,54,11,36,29, 20,34, 3,48,34,58, 1,47,3,41,12,39, 61,43,56,52,25,53],
  [14,20,31,3,55,9,38,28, 22,34, 6,52,37,51, 1,47,3,41,12,39, 61,43,56,52,25,53],
  [14,21,30,3,54,10,37,29, 22,35, 2,55,37,56, 1,47,3,41,12,39, 61,43,56,52,25,53],
  // Eight contact drawings. Left forefoot reaches forward while the far
  // rear foot catches the weight. The shell follows a shallower arc.
  [13,21,29,4,54,12,36,29, 20,35, 2,57,38,50, 5,45,2,43,12,39, 62,44,55,52,28,50],
  [14,22,30,5,55,11,37,30, 21,36, 4,56,35,48, 4,43,4,42,10,38, 63,43,53,49,26,52],
  [15,22,32,5,56,11,38,29, 22,35, 7,55,32,49, 1,46,6,40,9,40, 61,39,52,50,24,53],
  [15,20,33,3,56,9,39,27, 23,33, 10,53,29,54, 2,48,9,38,10,41, 58,40,53,53,24,54],
  [15,20,33,3,55,8,39,27, 23,34, 12,49,28,58, 3,47,8,36,11,40, 58,43,56,53,25,53],
  [14,22,32,5,54,10,38,29, 22,36, 10,46,31,58, 6,46,5,35,13,39, 59,44,59,51,27,52],
  [13,22,30,5,53,12,36,30, 20,36, 6,47,34,56, 8,45,2,38,14,37, 60,43,60,48,29,50],
  [12,21,29,4,53,12,35,29, 19,34, 3,52,37,54, 7,44,1,42,14,37, 61,43,57,49,29,49],
  // Alert. Crouch, reveal the underside, extend the palps, listen.
  [14,25,32,8,55,14,37,30, 21,37, 4,55,33,57, 1,48,3,41,12,39, 61,43,56,52,25,53],
  [13,20,30,4,54,9,35,26, 19,34, 3,54,35,58, 1,48,3,41,12,39, 61,43,56,52,25,53],
  [12,15,29,1,53,6,35,22, 18,31, 2,47,37,49, 1,48,3,41,12,39, 61,43,56,52,25,53],
  [12,16,30,2,54,7,36,23, 18,32, 3,47,39,51, 1,48,3,41,12,39, 61,43,56,52,25,53],
  // Draw up the front feet and shelter beneath the shell.
  [13,18,31,3,54,8,37,24, 19,33, 5,49,37,52, 1,47,3,41,12,39, 61,43,56,52,25,53],
  [15,23,32,7,55,12,39,30, 22,36, 10,52,34,53, 5,45,7,40,14,39, 59,44,56,50,25,51],
  [16,26,33,10,55,14,39,33, 24,39, 15,53,31,54, 8,46,10,43,16,42, 57,46,52,51,26,52],
  [15,24,32,8,54,13,38,32, 23,38, 13,53,33,54, 7,47,9,42,15,40, 58,45,53,51,26,52]
];
function diceMite({line:l,fill:f,plate:p,dot:d},pose){
  const [ax,ay,bx,by,cx,cy,dx,dy,x,y,lx,ly,rx,ry,a,b,c,e,g,h,i,j,m,n,o,q]=pose;
  const crouch=y-35;
  // Carapace underside and the eight armour-plated, hooked legs.
  function limb(hipX,hipY,kx,ky,ax,ay,tx,ty,near){
    const s=tx>hipX?1:-1;
    tx=Math.max(3,Math.min(60,tx));
    p(near?5:3,hipX,hipY-2,kx,ky-1,kx+s,ky+1,hipX,hipY+2);
    l(near?7:5,hipX,hipY-1,kx,ky);
    // Fill each bone perpendicular to its travel, including shallow legs.
    function bone(x0,y0,x1,y1){
      const vx=Math.abs(y1-y0)>=Math.abs(x1-x0)?1:0,vy=1-vx;
      f(1,x0-vx,y0-vy,x0+vx,y0+vy,x1+vx,y1+vy,x1-vx,y1-vy);
    }
    bone(kx,ky,ax,ay);bone(ax,ay,tx,ty);
    f(near?5:3,kx-1,ky,kx,ky-1,kx+1,ky,kx,ky+1);
    l(near?5:3,kx,ky,ax,ay,tx,ty);l(near?6:4,kx,ky,kx+(ax-kx)*.6,ky+(ay-ky)*.6);
    l(1,tx,ty,tx+s*2,ty);d(7,kx,ky);d(near?7:5,ax,ay);
    d(1,kx,ky+1);d(1,ax-s,ay);d(near?5:3,tx+s,ty);
  }
  limb(27,y-5,17,y-11,13,h-8,g,h,false);
  limb(22,y-1,12,y-8,c+4,e-4,c,e,false);
  limb(22,y+3,12,y+4,a+4,b-4,a,b,false);
  limb(29,y+2,29,y+6,o-2,q-4,o,q,false);
  limb(47,y-7,54,y-5,i-4,j-4,i,j,false);
  limb(43,y+1,51,y+4,m-4,n-3,m,n,false);
  p(2,ax+1,ay+5,cx-3,cy+12,cx-5,y+1,dx+1,y+8,x-3,y+6,x-7,y);
  for(let t=0;t<4;t++){
    const u=x+6+t*4;
    l(4,u,y-2,u-1,y+2,u+2,y+5);l(1,u+1,y-2,u,y+1,u+3,y+4);
  }
  const corner=dx+1,base=dy+11;
  // The bevel on each plane changes with the tilt. Pips are drawn as
  // inset ellipses across the top and the foreshortened side face.
  p(3,ax,ay,dx,dy,corner,base,ax+1,ay+12);
  f(4,ax+1,ay+2,dx-2,dy+1,dx-1,base-2,ax+2,ay+10);
  l(6,ax+2,ay+5,dx-2,dy+4);
  p(3,dx,dy,cx,cy,cx-1,cy+16,corner,base);
  f(4,dx+2,dy+1,cx-1,cy+3,cx-3,cy+14,corner+1,base-3);
  l(6,dx+1,dy+1,cx-1,cy+2);l(2,corner,base-1,cx-2,cy+15);
  for(const z of [.29,.74]){
    const u=round(dx+(cx-dx)*z),v=round(dy+(cy-dy)*z+7);
    f(1,u-2,v,u,v-3,u+1,v-3,u+1,v,u-2,v+3);
    l(0,u-1,v,u+1,v-2);l(5,u,v+2,u+2,v-1);d(7,u,v-2);
  }
  p(6,ax,ay,ax,ay-2,bx-2,by,bx+2,by,cx-2,cy-1,cx,cy,cx,cy+2,dx+2,dy,dx-1,dy,ax,ay+1);
  l(7,ax+1,ay-2,bx-1,by+1,bx+3,by+1);l(5,bx+4,by+2,cx-1,cy+1,dx,dy-1);
  l(8,ax+1,ay,dx-1,dy-1);d(9,dx,dy-1);d(8,ax+2,ay-2);
  for(const [u,v] of [[.23,.22],[.74,.22],[.5,.5],[.23,.78],[.76,.78]]){
    const px=round((ax*(1-v)+bx*v)*(1-u)+(dx*(1-v)+cx*v)*u);
    const py=round((ay*(1-v)+by*v)*(1-u)+(dy*(1-v)+cy*v)*u);
    f(1,px-3,py,px-1,py-2,px+2,py-2,px+3,py-1,px+2,py+1,px,py+2,px-3,py+1);
    l(0,px-2,py,px,py-1,px+2,py-1);l(5,px-2,py+2,px+1,py+2,px+3,py);
    d(7,px+2,py);d(2,px-1,py+1);
  }
  // Scrimshaw hatching follows the two lower edges of the shell.
  for(let i=0;i<5;i++){
    const u=(i+1)/7;
    const px=round(ax+(dx-ax)*u),py=round(ay+(dy-ay)*u);
    d(7,px,py-2);d(5,px+1,py-3);d(3,px,py+3);
    const bx=round(dx+(cx-dx)*u),by=round(dy+(cy-dy)*u);
    d(5,bx,by+10);d(2,bx,by+11);
  }
  // The front knees lift clear of the face and the tips fold under on rest.
  limb(x+2,y+4,x-5,y+5,lx+5,ly-5,lx,ly,true);
  limb(x+7,y+1,x+15,y+7,rx-2,ry-4,rx,ry,true);
  p(4,x-7,y-5,x-1,y-8,x+4,y-8,x+9,y-4,x+8,y+2,x+3,y+7,x-5,y+6,x-7,y+3);
  f(5,x-6,y-4,x,y-7,x+4,y-6,x+6,y-3,x+1,y+2,x-6,y+1);
  l(7,x-6,y-3,x-3,y-5,x,y-6,x+3,y-6);
  l(6,x-5,y,x-1,y-2,x+3,y-1);l(2,x+4,y-5,x+7,y-2,x+6,y+2);
  p(2,x-7,y+1,x-5,y,x-3,y+1,x-4,y+3,x-7,y+3);
  p(1,x+1,y+2,x+3,y-1,x+6,y,x+5,y+3,x+3,y+4);
  d(crouch<0?10:8,x-5,y+1);d(crouch<0?10:8,x+3,y+1);
  d(7,x+6,y+4);d(6,x-2,y+2);
  l(6,x-3,y-3,x-1,y-4,x+3,y-4);d(8,x-2,y-3);
  d(3,x-2,y-2);d(3,x+2,y-3);d(3,x+3,y-2);d(3,x-4,y-1);
  d(4,x-1,y+1);d(2,x-1,y+3);d(7,x-6,y+3);

  const gap=crouch<0?3:1;
  l(1,x-5,y+4,x-4-gap,y+7,x-3-gap,y+9,x-2,y+8);
  l(6,x-4,y+4,x-3-gap,y+7,x-2-gap,y+8);
  l(1,x+2,y+4,x+gap,y+8,x-1,y+9);
  l(5,x+1,y+4,x-1+gap,y+7,x-1,y+8);
  l(3,x-5,y,x-9,y-3,x-13,y-2-gap);d(7,x-13,y-2-gap);
  l(3,x+5,y+1,x+10,y-2,x+11,y-6-gap);d(8,x+11,y-6-gap);
}
atlas('dice-mite',5,chitin,mite,diceMite);
