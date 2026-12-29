// Driftwood / the Beacon and Net Loft
// Run with Node 22 or later. No runtime, rig or image tools required.
// All coordinates are in the final 128px cell. Each row is a drawing.
// Cels 0–5 watch, 6–9 gather, 10–13 listen or hook, 14–17 knock or dial, 18–21 warning,
// 22–27 release. Success holds the last drawing. No live rig is sampled.
import {inflateSync,deflateSync,crc32} from 'node:zlib';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {tower} from './beacon-head.mjs';
const folder=fileURLToPath(new URL('../../img/pilot/',import.meta.url));
mkdirSync(folder,{recursive:true});
function sourcePlate() {
  const src=readFileSync(folder+'../night/bosses.png'),parts=[];
  if(src.readUInt32BE(16)!==512||src.readUInt32BE(20)!==512||src[24]!==8||src[25]!==6||src[28])throw Error('Expected the 512px RGBA source plate');
  for(let i=8;i<src.length;){
    const len=src.readUInt32BE(i);
    if(src.toString('ascii',i+4,i+8)==='IDAT')parts.push(src.subarray(i+8,i+8+len));
    i+=12+len;
  }
  const bytes=inflateSync(Buffer.concat(parts)),stride=512*4, out=Buffer.alloc(stride*128);
  for(let y=0;y<128;y++) for(let x=0;x<stride;x++){
    const pos=y*stride+x,mode=bytes[pos-x+y];
    const a=x<4?0:out[pos-4],b=y?out[pos-stride]:0,c=x<4||!y?0:out[pos-stride-4];
    const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);
    const pred=[0,a,b,(a+b)>>1,pa<=pb&&pa<=pc?a:pb<=pc?b:c][mode];
    out[pos]=bytes[pos+y+1]+pred;
  }
  return out;
}
const sheet=sourcePlate();
const S=3,N=128*S;
const paint=new Uint32Array(N*N);
const rgb=h=>parseInt(h,16)|0xff000000;
const array=s=>s.split(' ').map(rgb);
function polygon(c,points) {
  const edges=[];
  let lo=N,hi=0;
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i], [u,v]=points[(i+1)%points.length];
    if(y===v)continue;
    lo=Math.min(lo,y*S,v*S);hi=Math.max(hi,y*S,v*S);
    edges.push([x*S,y*S,v*S,(u-x)/(v-y)]);
  }
  for(let j=Math.max(0,Math.floor(lo));j<Math.min(N,hi);j++){
    const yy=j+.5, hits=[];
    for(const [x,y,v,k] of edges)if((yy<y)!==(yy<v))hits.push(x+k*(yy-y));
    hits.sort((a,b)=>a-b);
    for(let i=1;i<hits.length;i+=2){
      const a=Math.max(0,Math.ceil(hits[i-1]-.5)),b=Math.min(N,Math.ceil(hits[i]-.5));
      if(a<b)paint.fill(c,j*N+a,j*N+b);
    }
  }
}
function oval(c,x,y,rx,ry=rx) {
  for(let j=Math.max(0,Math.floor((y-ry)*S));j<Math.min(N,(y+ry)*S);j++){
    const h=(j+.5-y*S)/(S*ry),w=rx*S*Math.sqrt(1-h*h);
    const a=Math.max(0,Math.ceil(x*S-w-.5)),b=Math.min(N,Math.ceil(x*S+w-.5));
    if(a<b)paint.fill(c,j*N+a,j*N+b);
  }
}
// Curved outlines through the artist's knots, with width as the third coordinate.
function smooth(knots) {
  const out=[];
  for(let i=0;i<knots.length-1;i++){
    const a=knots[Math.max(0,i-1)], b=knots[i], c=knots[i+1], d=knots[Math.min(knots.length-1,i+2)];
    for(let j=0;j<6;j++){
      const t=j/6;
      out.push(b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*v-a[k]-3*c[k]+d[k])))));
    }
  }
  out.push(knots.at(-1));return out;
}
function band(col,points,f=1,dx=0,dy=0) {
  const edge=[],back=[];
  for(let i=0;i<points.length;i++){
    const [x,y,w]=points[i], [a,b]=points[Math.max(0,i-1)], [u,v]=points[Math.min(points.length-1,i+1)];
    const k=Math.max(.08,w*f)/Math.max(.001,Math.hypot(u-a,v-b));
    edge.push([x+dx+(v-b)*k,y+dy-(u-a)*k]);
    back.push([x+dx-(v-b)*k,y+dy+(u-a)*k]);
  }
  polygon(col,edge.concat(back.reverse()));
}
const line=(c,...knots)=>band(c,smooth(knots));
function relief(pal,knots,cast=1) {
  const p=smooth(knots);
  band(pal[0],p,1.08,.3,.5);band(pal[1],p,.94);
  band(pal[2],p,.75,-.4*cast,-.45*cast);
  band(pal[3],p,.51,-.85*cast,-.9*cast);
  band(pal[4],p,.25,-1.05*cast,-1.2*cast);
}
function pearl(pal,x,y,r) {
  for(const [i,d] of [1,.87,.75,.59,.41,.22].entries())oval(pal[i],x-i*r*.065,y-i*r*.09,r*d);
}
const ink=array('0c081d 231b3b 414168 666e9a 9ba6d1 d3dcfa f8f4ff');
const skin=array('090718 2a2248 515988 8593c2 c4cdf4 e9edff');
const hair=array('130b20 493351 815e79 b596ae e2c7d0 fbe4d9');
const brass=array('180e1c 542d2c 965434 d49149 ffd888 fff6d9');
const glass=array('100a21 222551 324375 466cb0 93caff e2faff');

// Outlier. The feet, hips, ear and mane are held cels from the atlas.
// Repaint the arm's entire previous footprint, down to the hidden rib tips.
function netLoft(){
  for(let y=0;y<128;y++) for(let x=0;x<128;x++){
    const k=(y*512+x+128)*4;
    if(sheet[k+3]<92)continue;
    const c=rgb('000000')|sheet[k]<<16|sheet[k+1]<<8|sheet[k+2];
    for(let i=0;i<S;i++) paint.fill(c,(y*S+i)*N+x*S,(y*S+i)*N+x*S+S);
  }
  polygon(ink[0],[[18,69],[23,57],[25,51],[30,42],[38,27],[40,19],[47,13],[56,13],[59,25],[44,56],[57,54],[66,51],[75,54],[85,62],[92,73],[92,88],[81,94],[61,95],[47,78],[38,82],[25,88],[17,85],[16,80]]);
  // The left knee and the shadowed sternum visible behind a raised arm.
  // The original elbow crossed the knee. Expose a single descending
  // thigh contour when the new arm comes up, with no second forearm.
  polygon(ink[0],[[12,67],[22,59],[35,68],[49,85],[42,91],[23,81],[15,77]]);
  relief(ink,[[13,61,3],[17,65,6],[25,77,5.4],[36,89,4],[42,97,1]],1.1);
  line(ink[3],[13,62,1],[18,69,1.3],[27,80,.8],[34,87,.2]);
  relief(ink,[[37,71,7],[49,79,6],[54,92,4],[62,102,.6]],1.1);
  polygon(ink[1],[[31,45],[44,20],[56,17],[53,48],[63,53],[88,60],[88,85],[60,86],[39,67],[27,66]]);
  for(let i=0;i<6;i++) {
    const x=52-i*3.4,y=30+i*5.7;
    relief(ink,[[x-7,y-4,2.4],[x,y+5,3.8],[x+10,y+9,2.5],[x+14,y+8,.1]],.9);
  }
  for(let i=0;i<4;i++) {
    const x=51+i*10;
    line(ink[0],[x,58,4],[x-3,69,4],[x+2,83,4]);
    line(ink[2],[x,59,1.8],[x-3,68,1.5],[x+1,82,.35]);
  }
  // Pin back the short cheek locks that were behind the old wrist.
  for(let j=0;j<3;j++)relief(hair,[[66+j*2,36,.6],[63+j*2,46,1.4],[66+j*3,54,.2]],.42);
  for(const [x,y] of [[64,87],[79,87],[59,96],[72,96],[84,96]])pearl(glass,x,y,6.6);
}
// Shoulder, elbow, wrist, thumb on hook, suspended hook centre, finger curl,
// lean into the load, upper eyelid, late hair sweep, rope tension.
const outlier=[
  [49,23,21,79,65,57,72,65,71,72,.25,0,1,0,0],
  [48,22,20,78,64,56,71,64,70,71,.29,-1,1,-1,.1],
  [47,21,19,77,64,55,71,63,70,70,.34,-2,.75,-2,.2],
  [47,20,19,76,65,54,72,62,71,69,.36,-2,.12,-3,.24],
  [48,21,20,77,66,55,73,63,72,70,.32,-1,.68,-2,.18],
  [49,22,21,78,66,56,73,64,72,71,.27,0,1,-1,.08],
  [50,24,22,81,66,59,72,67,71,74,.22,1,.75,1,0],
  [51,25,24,82,69,60,75,68,72,75,.48,2,.56,2,0],
  [50,24,23,79,70,58,75,66,72,73,.8,1,.85,3,.4],
  [48,21,20,75,68,54,73,61,72,68,1,0,1.2,2,.9],
  [49,24,22,79,67,58,72,65,70,72,.6,1,.75,1,.3],
  [46,21,18,73,63,50,68,56,66,63,1,-2,.6,3,.86],
  [44,19,16,68,58,43,63,49,61,56,1,-3,1.25,4,1],
  [45,20,17,70,59,45,64,51,62,58,.92,-3,1,1,1],
  [50,23,22,78,67,56,74,63,73,70,.4,0,.8,-1,.4],
  [51,24,24,77,71,55,78,62,77,69,.68,2,.9,-3,.6],
  [52,24,26,79,73,58,80,65,79,72,.79,3,.67,-4,.64],
  [51,23,25,81,70,62,77,69,76,76,.88,2,1,-1,.72],
  [50,26,24,83,70,62,76,70,74,77,.75,2,.22,1,.25],
  [45,19,16,69,53,45,58,52,56,59,1,-4,1.55,5,1],
  [43,18,14,66,51,42,56,48,54,55,1,-5,1.6,6,1],
  [46,21,17,71,56,47,61,54,59,61,.96,-3,1.28,3,.83],
  [46,20,17,72,60,49,65,55,63,62,1,-2,.95,-1,.95],
  [48,22,19,75,64,53,69,59,67,66,.85,-1,.86,0,.7],
  [50,24,21,78,65,57,70,65,69,72,.5,1,.75,2,.45],
  [51,25,22,80,61,60,67,67,70,76,.22,2,.4,3,.1],
  [51,26,23,82,54,65,60,73,71,80,.09,3,.12,3,0],
  [50,27,24,84,48,69,54,76,71,82,0,4,0,2,0]
];
function drawOutlier(row,i) {
  const [sx,sy,ex,ey,wx,wy,gx,gy,hx,hy,curl,bow,eye,sweep,tension]=row;
  netLoft();
  // Flexed back, two long taut tendons, far triceps.
  pearl(ink,sx,sy,10.4);
  relief(skin,[[sx-6,sy-4,4],[sx+2,sy-3,8.5],[sx+2,sy+5,7],[sx-3,sy+12,3]],1.45);
  relief(skin,[[sx+5,sy,4],[sx-1,sy+8,7.5],[ex+10,ey-23,5.7],[ex,ey,5.3]],1.65);
  line(ink[2],[sx+1,sy+4,1.3],[sx-5,sy+11,1],[ex+7,ey-15,1.1],[ex+2,ey-.5,.2]);
  line(ink[5],[sx-2,sy+6,.38],[sx-8,sy+12,.8],[ex+5,ey-18,.5],[ex-2,ey,.1]);
  // New facial plates slide over the cheeks. Closed eyes leave a dark slit.
  const x=84+bow*.4,y=41+bow*.8;
  polygon(ink[0],[[70,35],[96,35],[95,46],[86,54+bow*.5],[79,53],[73,45]]);
  for(const side of [-1,1]){
    const q=(u,v,w)=>[x+side*u,y+v,w];
    relief(ink,[q(.3,4,2),q(6,5,2.4),q(12,-.2,2)],.62);
    polygon(ink[2],[q(0,1),q(0,-7),q(10,-10),q(12,-6),q(7,-2)]);
    line(ink[0],q(0,2,1.35),q(6,.5,2.4),q(12,-3,1));
    line(eye>1.3?brass[4]:ink[5],q(2,1,.1),q(5,.4,eye*1.14),q(9,-1,.1));
    relief(skin,[q(-.2,.3-eye,1.2),q(5,-1-eye,2.1),q(12,-5-eye,.6)],.73);
    line(hair[3],q(10,-20,.2),q(16+sweep*.18,-9,.9),q(13+sweep*.36,2,.6),q(16+sweep*.6,14,.1));
    line(hair[1],q(14,-18,.3),q(18,-7,1),q(15+sweep*.25,1,.9),q(19+sweep,13,.1));
  }
  relief(ink,[[x,y+2,1.3],[x-.4,y+6,3],[x+1,y+9,3.7],[x,y+12,2.4]],.5);
  line(hair[3],[x-4,y+9,.2],[x,y+8,.8],[x+4,y+9,.25]);
  // Iron hook hanging from a tarred rope. The hand can open around the ring.
  const ax=67, slack=(1-tension)*6;
  const lifting=i>=10&&i<=13;
  const rope=[[ax,2,lifting?1:1.6],[ax+slack*.56,18,lifting?0.9:1.4],
    [hx+slack,hy-25,lifting?1:1.5],[hx,hy-11,1.5]];
  // Keep the tarred cord in shadow as the bright ring rises to the cheek.
  relief(lifting?[brass[0],brass[1],brass[1],brass[2],brass[3]]:brass,rope,.52);
  const path=smooth(rope);
  for(let j=0;j<10;j++){
    const r=(j+.5)/10;
    const [xx,yy]=path[Math.round(r*(path.length-1))];
    line(lifting?brass[2]:brass[3],[xx-1,yy+1,.5],[xx+1,yy-.5,.5]);
  }
  // The lifted weight leaves a visible cavity in the pyramid. On release
  // it seats between its neighbours before the hook swings clear.
  const height=Math.max(0,66-hy);
  const ballX=71+(hx-72)*Math.min(1,height/6);
  const ballY=76-height;
  pearl(glass,ballX,ballY,6.65);
  if(height>0){
    line(brass[2],[ballX-3,ballY-4,.96],[ballX-2,ballY-8,.89],[ballX+2,ballY-8,1],[ballX+3,ballY-4,1]);
    line(brass[4],[ballX-3,ballY-5,.38],[ballX-2,ballY-8,.57],[ballX+1,ballY-8,.48]);
  }
  relief(brass,[[hx,hy-14,1.8],[hx-1,hy-7,2.3],[hx+3,hy-1,2.1],[hx+1,hy+5,1.85],[hx-4,hy+5,1.45],[hx-6,hy+1,.25]],.63);
  line(brass[4],[hx-2,hy-12,.75],[hx+2,hy-12,.75]);
  line(brass[4],[hx-2,hy-10,.6],[hx+2,hy-10,.6]);
  // Forearm, palm, opposing thumb, then the four fingers wrapping over the ring.
  const mx=(ex+wx)/2,my=(ey+wy)/2;
  pearl(ink,ex,ey,6.2);
  relief(skin,[[ex-3,ey-3,3],[ex+2,ey,6.8],[mx-4,my+1,7.3],[wx-8,wy+2,4.2],[wx,wy,4.7]],1.6);
  line(ink[1],[ex-2,ey-.5,.5],[ex+6,ey-5,1],[mx,my-2,.7],[wx,wy,.25]);
  relief(skin,[[ex,ey-2,1.5],[ex+9,ey-8,3.9],[mx,my-3,2.8],[wx-5,wy-1,.55]],.85);
  relief(skin,[[wx-5,wy+1,3],[wx+1,wy,5.2],[gx,gy-3,4.5],[gx+3,gy+1,2]],1.1);
  const reach=1-curl;
  relief(skin,[[wx,wy,2.3],[wx-1,wy+6,2.9],[gx-9-reach*5,gy+4,2.1],[gx-9-reach*5,gy+8,1.35]],.71);
  line(brass[4],[gx-9-reach*5,gy+7,1.2],[gx-8-reach*5,gy+11,.2]);
  for(let j=3;j>=0;j--){
    const root=wx+1+j*2.7;
    const end=gx-3+3*j+reach*(j*2.4-2), bottom=gy+3+(3-j)*1.3+reach*(6-j);
    const knuckleX=end+2+curl*2, knuckleY=gy+1-j*.4;
    relief(skin,[[root,wy+j*.95,1.95],[knuckleX-1,knuckleY-3,2.3],
      [knuckleX,knuckleY+1,2],[end,bottom,1.45]],.77);
    line(brass[1],[end,bottom-1,1.5],[end-curl*2,bottom+3,.6]);
    line(brass[4],[end-.3,bottom-1,1],[end-curl*2-.5,bottom+3,.15]);
  }
}
// There are no free particles in these two drawings. Every visible island
// must belong to the body, even in the outer ear and the opened hand.
function checkSilhouette(name,frame,ink) {
  const first=ink.indexOf(1);
  if(first<0)throw Error('Empty frame '+name+' '+frame);
  const stack=[first];
  ink[first]=0;
  while(stack.length){
    const p=stack.pop(), x=p%128;
    for(let dx=-1;dx<=1;dx++){
      if(x+dx<0||x+dx>=128)continue;
      for(let dy=-1;dy<=1;dy++){
        const next=p+dy*128+dx;
        if(!ink[next])continue;
        stack.push(next);
        ink[next]=0;
      }
    }
  }
  const split=ink.indexOf(1);
  if(split!==-1)throw Error(name+' '+frame+' detached ink at '+split%128+','+(split>>7));
}
function exportStrip(name,frames,draw,cols=7) {
  const width=128*cols,height=128*frames.length/cols;
  const dst=Buffer.alloc(width*height*4),unique=new Set();
  for(const [i,row] of frames.entries()){
    paint.fill(0);
    draw(row,i);
    const silhouette=new Uint8Array(128*128);
    let hash=17;
    for(let y=0;y<128;y++) for(let x=0;x<128;x++){
      const target=4*((i%cols)*128+x+width*(Math.floor(i/cols)*128+y));
      // Rest and dialogue share even the original semi-transparent fringe.
      if(name==='noise-gremlin' && i===0){
        const src=(512*y+x)*4;
        sheet.copy(dst,target,src,src+4);
        silhouette[y*128+x]=Number(sheet[src+3]>30);
        hash=Math.imul(hash^dst.readUInt32LE(target),16777619);
        continue;
      }
      let r=0,g=0,b=0,a=0;
      for(let j=0;j<S;j++)for(let k=0;k<S;k++){
        const c=paint[(y*S+j)*N+x*S+k];
        if(!c)continue;
        r+=c>>16&255;g+=c>>8&255;b+=c&255;a++;
      }
      if(!a)continue;
      dst[target]=Math.round(r/a);dst[target+1]=Math.round(g/a);dst[target+2]=Math.round(b/a);dst[target+3]=Math.round(a*255/(S*S));
      if(dst[target+3]>30)silhouette[y*128+x]=1;
      hash=Math.imul(hash^dst.readUInt32LE(target),16777619);
    }
    checkSilhouette(name,i,silhouette);
    unique.add(hash);
  }
  if(unique.size!==frames.length)throw Error('Repeated cel in '+name);
  const num=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
  const chunk=(type,data)=>{const a=Buffer.concat([Buffer.from(type),data]);return Buffer.concat([num(data.length),a,num(crc32(a))]);};
  const bytes=Buffer.alloc((width*4+1)*height);
  for(let y=0;y<height;y++)dst.copy(bytes,1+y*(width*4+1),y*width*4,(y+1)*width*4);
  writeFileSync(folder+name+'.png',Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([num(width),num(height),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(bytes)),chunk('IEND',Buffer.alloc(0))]));
}
exportStrip('outlier',outlier,drawOutlier);

// The Gremlin listens for three knocks and tries to copy them. Each row sets
// the head, outer ear tips, eyelid, open jaw, then left and right hand pose.
// Hands are indexed into drawings with separate elbows, wrists and claws.
const knocks=[
  [0,0,0,0,0,0,0,0],[-1,-1,-3,1,0,0,0,0],[-1,-2,-7,3,1,0,0,0],
  [0,-1,-4,-1,2,0,0,0],[1,1,1,-4,1,0,0,0],[0,1,0,-2,0,0,0,0],
  [-2,2,4,5,1,0,0,0],[-3,0,-4,4,0,1,1,0],[-4,-3,-9,4,0,3,2,0],[-4,-5,-11,6,0,5,3,0],
  [-1,1,-4,4,0,0,1,0],[-2,0,-7,6,0,1,2,0],[-3,-2,-10,7,0,2,3,0],[-3,-3,-12,8,1,2,4,0],
  [2,0,3,-4,0,0,0,5],[3,-2,5,-8,0,1,0,6],[3,1,1,-3,1,0,0,7],[1,3,-2,2,2,0,0,8],
  [0,4,7,8,2,0,1,1],[0,-3,-7,-7,0,5,5,5],[0,-8,-14,-13,0,10,6,6],[1,-5,-9,-10,0,7,5,6],
  [0,-2,-6,-5,0,4,1,1],[1,1,2,1,1,2,0,0],[1,4,7,5,2,0,0,0],
  [0,7,11,10,2,0,9,9],[-1,10,16,15,2,0,10,10],[0,12,19,19,2,0,11,11]
];
const ochre=array('160e1e 492125 884526 c8792d f5b842 fff39b');
const earSkin=array('1c0c1a 4f2021 8f3830 c85a36 f08949 ffcb72');
// Palm, elbow, direction from wrist to fingertips, finger spread.
const claws=[null,[33,97,24,80,-.27,.96,.93],[23,76,23,89,-.58,-.8,.76],
 [21,67,23,87,-.23,-.97,.76],[21,61,23,85,-.08,-1,.78],
 [32,94,22,82,.64,.77,.83],[32,86,20,89,.8,.6,.77],
 [36,100,24,80,.35,.94,.89],[35,103,25,81,.05,1,.96],
 [37,101,24,81,.31,.95,.91],[39,101,24,82,.68,.73,.79],[40,102,24,83,.9,.42,.75]];
const paw=array('210f21 51232a 9c502d df903b ffc755 ffe898');
const talon=array('190d24 422031 844039 c47a51 edb478 ffe9b6');
const haunch=array('190d20 301624 532a22 774322 a8692a d89a4a');
function gremlin([dx,dy,left,right,lid,jaw,l,r]){
  // Held paint comes from the original gold sprite. Never copy a limb
  // under its moving replacement. The exposed haunch is painted first.
  function transfer(test,ox=0,oy=0){
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      const k=(y*512+x)*4;
      if(sheet[k+3]<92||!test(x,y))continue;
      const c=rgb('000000')|sheet[k]<<16|sheet[k+1]<<8|sheet[k+2];
      for(let j=0;j<S;j++) {
        const a=((y+oy)*S+j)*N+(x+ox)*S;
        paint.fill(c,a,a+S);
      }
    }
  }
  if(!dx&&!dy&&!left&&!right&&!l&&!r&&!lid&&!jaw){transfer(()=>true);return;}
  for(const side of [-1,1]){
    const X=x=>side<0?x:128-x;
    // The hand normally hides the rear foot. Keep its three toes on
    // the same stones for every lifted, tapping and listening drawing.
    if(!(side<0?l:r))continue;
    relief(haunch,[[X(47),97,7],[X(42),106,5],[X(38),110,4]],1);
    for(const j of [-1,0,1]){
      const x=X(38+5*j);
      relief(haunch,[[X(40+3*j),107,2.8],[x,111,3.5],[x-1,115,2.3],[x-2,117-Math.abs(j),.2]],.8);
      line(paw[3],[x-.4,112,1],[x-1,114,.8],[x-2,116-Math.abs(j),.1]);
    }
    oval(haunch[0],X(46),96,9.5,8);
    oval(haunch[2],X(46),96,8,7);
  }
  transfer((x,y)=>{
    const u=Math.min(x,127-x);
    return y>=70 && ((x<64?!l:!r) || u>=54&&y<=111 || u>=39&&y<103 || u>=36&&y<85);
  });
  // Lay the upper arm behind the head. The pointed elbow fringe comes
  // from the same elbow on the resting plate. Stop inside its outline
  // before the old forearm and keep the shaded knee below it stationary.
  for(const [side,id] of [[-1,l],[1,r]]){
    if(!id)continue;
    const [,,a,b]=claws[id];
    const P=(u,v,w)=>[side<0?u:128-u,v,w];
    relief(haunch,[P(48,77,5),P(39,77,7),P(a,b,7)]);
    relief(ochre,[P(42,76,3),P(36,74+(b-79)*.35,6.6),P(a,b,6.6)]);
    transfer((x,y)=>{
      const u=side<0?x:127-x;
      return y>=68 && y<99 && u<=34 && (y<81 || u<24.5+(y-81)*.12);
    },-side*(a-26),b-79);
  }
  // Scalloped ear cartilage opens from the root. The inner ribs and rim
  // follow the tip, with each lower notch folding by a different amount.
  for(const [side,h] of [[-1,left],[1,right]]){
    const P=(u,v,w)=>[64+dx+side*u,v+dy+h*Math.min(1,Math.max(0,(u-20)/40)),w];
    const end=59-Math.abs(dx);
    polygon(ochre[0],[P(14,49),P(42,29),P(end-4,25),P(end,28),P(50,40),P(51,48),P(43,54),P(42,63),P(34,63),P(28,71),P(17,63)]);
    polygon(earSkin[2],[P(19,54),P(end-4,29),P(46,41),P(49,47),P(40,52),P(41,61),P(33,59),P(27,68)]);
    for(let j=0;j<3;j++){
      const a=26+7*j,b=63-7*j;
      relief(earSkin,[P(a+3,b+2,1),P(a+6,b-4,3.8),P(a+2,b-14,.9)],1);
      line(earSkin[4],P(a+2,b+2,.5),P(a+6,b-3,1.3),P(a+9,b-4,.3));
    }
    relief(ochre,[P(15,49,7),P(28,43,9),P(44,32,5.7),P(end,28,.4)],1.4);
    line(ochre[5],P(26,38,.3),P(40,31,1),P(end-3,27,.1));
  }
  transfer((x,y)=>y<70? (y<43?x>=44&&x<=86:x>=37&&x<=94):
    y<=87 && Math.abs(x-66)<23-(y-70)*.62,dx,dy);
  for(const side of [-1,1]){
    const X=u=>66+dx+side*u,Y=v=>v+dy;
    if(lid){
      const offset=lid===1?0:4;
      polygon(ochre[1],[[X(4),Y(65)],[X(14),Y(59)],[X(17),Y(64+offset)],[X(6),Y(67+offset)]]);
      relief(ochre,[[X(4),Y(65+offset),1.2],[X(10),Y(63+offset),2.6],[X(17),Y(60+offset),.4]],.65);
      line(ochre[0],[X(5),Y(67+offset),.7],[X(11),Y(66+offset),.9],[X(16),Y(63+offset),.2]);
    }
  }
  if(jaw){
    const x=66+dx,y=77+dy;
    oval(ochre[0],x,y+jaw*.46,12,4+jaw*.6);
    oval(earSkin[2],x,y+jaw*.85,7,2);
    for(let j=-3;j<=3;j++){
      const u=x+j*3.1,v=y-2-Math.abs(j)*.55;
      polygon(0xffffd990,[[u-1.4,v],[u+1.4,v],[u,v+(Math.abs(j)===3?5:2.6)]]);
    }
    relief(ochre,[[x-15,y-4,.4],[x-8,y+jaw+3,2],[x,y+jaw+5,3],[x+10,y+jaw+1,2],[x+15,y-4,.5]],.7);
  }
  for(const [side,id] of [[-1,l],[1,r]]){
    if(!id)continue;
    const [x,y,a,b,u,v,spread]=claws[id];
    const P=(xx,yy,w)=>[side<0?xx:128-xx,yy,w];
    const D=(f,t,w)=>P(x+f*u+t*v*spread,y+f*v-t*u*spread,w);
    // Broad knuckles with four splayed, hooked claws. Keep the two
    // central talons longer, with dark tips like the planted paw.
    for(const [t,f,h] of [[-19,13,-1],[16,14,1],[-10,19,-1],[4,20,-1]]){
      relief(talon,[D(1,t*.23,4),D(f*.44,t*.64,4.8),D(f-4,t,4.25),D(f,t+h,2.7),D(f+3,t-h,.25)],.9);
      relief(paw,[D(0,t*.2,4.4),D(f*.38,t*.55,4.95),D(f-5,t*.93,3.8)],.8);
      line(talon[5],D(f-6,t*.88,.4),D(f-4,t,1.45),D(f-.6,t+h,.25));
    }
    const mx=a+(x-a)*.48,my=b+(y-b)*.48;
    oval(paw[1],...P(a,b,7.4));
    oval(paw[2],...P(a-.3,b-.5,6.2));
    oval(paw[3],...P(a-.6,b-.8,4.5));
    relief(paw,[P(a,b,7.3),P(mx,my,5.9),P(x-(x-a)*.13,y-(y-b)*.13,5.2),P(x,y,7)],.85);
    // Comb the forearm highlights through the elbow into the palm.
    for(const j of [-1,0,1]){
      line(j?paw[3]:paw[4],P(a-3+j*3,b-4,.1),P(a+j*3,b,1.9),
        P(mx+j*2,my,.7),P(x+j*2,y,1.75),D(5,j*5,.25));
    }
    // Let the resting tuft overlap the elbow. Break its edge at the
    // bend, with shorter locks facing the raised forearm.
    const lifted=y<b;
    transfer((sx,sy)=>{
      const u=side<0?sx:127-sx;
      return sy>=71 && u>=15 && u<(lifted?23:31) && sy<81+Math.abs(u-26)*.55;
    },-side*(a-26),b-79);
    for(const [j,h] of [[-5,6],[-2,9],[2,5]]){
      line(paw[j===-2?4:3],P(a+j,b-3,.15),P(a+j+1,b,1.15),P(a+j+1,b+(lifted?h*.6:h),.15));
    }
  }
}
exportStrip('noise-gremlin',knocks,gremlin);
exportStrip('beacon-head',tower,gremlin,4);
