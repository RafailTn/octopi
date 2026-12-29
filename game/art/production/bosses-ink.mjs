// Fixed 128px concertina plates, read in the same order as the dialogue registry.
// Painting utilities are for the exporter only. No animation or timing code here.
import {readFileSync,mkdirSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {sheet} from '../pilot/ink.mjs';
import {identities} from '../../lib/identities.js';
const folder=new URL('../../img/production/',import.meta.url);
mkdirSync(folder,{recursive:true});
// PNG row filters, after pilot/bosses.mjs. Decode the whole plate for all islands.
function sourcePlate() {
  const src=readFileSync(new URL('../night/bosses.png',folder)),parts=[];
  if(src.readUInt32BE(16)!==512||src.readUInt32BE(20)!==512||src[24]!==8||src[25]!==6||src[28])throw Error('Expected the 512px RGBA source plate');
  for(let i=8;i<src.length;){
    const len=src.readUInt32BE(i);
    if(src.toString('ascii',i+4,i+8)==='IDAT')parts.push(src.subarray(i+8,i+8+len));
    i+=12+len;
  }
  const bytes=inflateSync(Buffer.concat(parts)),stride=512*4, out=Buffer.alloc(stride*512);
  for(let y=0;y<512;y++) for(let x=0;x<stride;x++){
    const pos=y*stride+x,mode=bytes[pos-x+y];
    const a=x<4?0:out[pos-4],b=y?out[pos-stride]:0,c=x<4||!y?0:out[pos-stride-4];
    const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);
    const pred=[0,a,b,(a+b)>>1,pa<=pb&&pa<=pc?a:pb<=pc?b:c][mode];
    out[pos]=bytes[pos+y+1]+pred;
  }
  return out;
}
const atlas=sourcePlate();
export const colors=s=>s.split(' ').map(c=>parseInt(c,16));
export const bone=colors('130e21 513041 996455 d99574 ffe2b3 fffae2');
export const gold=colors('190d20 552125 995026 dc862b ffc65a fff6b5');
export const wine=colors('140c20 420f28 8b1d3b c7394a f97072 ffc59b');
export const blue=colors('0a091a 21204f 344e89 527cc0 85bbf2 dcfbff');
export const jade=colors('060e1b 06303e 116050 2a9c74 6fda9d d6ffd1');
export const violet=colors('120924 321849 6a397d b16fc1 e8abe6 fff0f6');
export const moss=colors('0a0919 103311 386512 79a419 c6e934 fff9a4');
export const sides=[-1,1];
export const range=(x,y,r,b)=>(a,c)=>a>=x&&a<=r&&c>=y&&c<=b;
// Catmull–Rom ink nib, tapered to the width specified at every contour knot.
function trace(knots){
  const points=[knots[0]];
  for(let i=1;i<knots.length;i++){
    const a=knots[i-2]||knots[0],b=knots[i-1],c=knots[i],d=knots[i+1]||c;
    const steps=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*1.5)||1;
    for(let j=1;j<=steps;j++){
      const t=j/steps;
      points.push(b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*v-a[k]-3*c[k]+d[k])))));
    }
  }
  return points;
}
export function boss(id,poses,draw){
  if(poses.length!==28)throw Error(id+' missing poses');
  const {cell}=identities.find(p=>p.key==='boss/'+id).sprite;
  let pixels=[];
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const k=4*(512*(128*(cell>>2)+y)+128*(cell%4)+x);
    if(atlas[k+3]>95)pixels.push([x,y,atlas.readUInt32BE(k)>>>8]);
  }
  // The Ogre is painted amid loose pebbles. Isolate his actual engraving
  // before laying in the newly exposed shoulders and skirt.
  if(id==='overdispersion-ogre'){
    const ink=new Set(pixels.map(([x,y])=>x+y*128)),body=new Set(),stack=[64+64*128];
    while(stack.length){
      const k=stack.pop();
      if(!ink.delete(k))continue;
      body.add(k);
      for(const dy of [-128,0,128])for(const dx of [-1,0,1])stack.push(k+dx+dy);
    }
    pixels=pixels.filter(([x,y])=>body.has(x+128*y));
  }
  sheet('../production/boss-'+id,128,128,7,poses,({line,poly,dot},pose,i)=>{
    const stamp=(inLayer,dx=0,dy=0)=>{
      for(const [x,y,c] of pixels)if(inLayer(x,y,c))dot(c,x+dx,y+dy);
    };
    const oval=(c,x,y,w,h=w)=>{
      for(let j=Math.ceil(y-h);j<=y+h;j++){
        const span=w*Math.sqrt(Math.max(0,1-((j-y)/h)**2));
        for(let k=Math.ceil(x-span);k<=x+span;k++)dot(c,k,j);
      }
    };
    function pen(p,...knots){
      const path=trace(knots);
      for(const [j,w] of [1,.87,.7,.52,.33,.13].entries()){
        for(const [x,y,r] of path){
          const offset=j*Math.max(0,r-1)*.09;
          oval(p[j],x-offset*.74,y-offset,Math.max(j===0?.73:.28,r*w));
        }
      }
      return path;
    }
    const ball=(p,x,y,r)=>pen(p,[x,y,r]);
    draw({line,poly,dot,oval,stamp,pen,ball},pose,i);
  });
}
