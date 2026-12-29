// Canonical three-pass engravings supply stationary surfaces. Work at the
// game's 64 px scale and keep the original optical centres and ground line.
import {readFileSync,mkdirSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {sheet} from '../pilot/ink.mjs';
import {identities} from '../../lib/identities.js';
mkdirSync(new URL('../../img/production/',import.meta.url),{recursive:true});

export const [I,S,D,M,L,H,G,W,B,R,T,A]=[
  0x19152e,0x332b49,0x504366,0x786987,0xa99bb3,0xe0d4d7,
  0xffc565,0xffe6a3,0x99624d,0xbb8356,0x698b9b,0xadd7d5
];
function engraving(key){
  const entry=identities.find(k=>k.key===key);
  const bytes=readFileSync(new URL('../../'+entry.sprite.src.split('/game/')[1],import.meta.url));
  const parts=[];
  if(bytes.readUInt32BE(16)!==1152||bytes.readUInt32BE(20)!==384||bytes[24]!==8||bytes[25]!==4)
    throw Error('Expected three 384px gray-alpha masks at '+key);
  for(let i=8;i<bytes.length;){
    const len=bytes.readUInt32BE(i);
    if(bytes.toString('ascii',i+4,i+8)==='IDAT')parts.push(bytes.subarray(i+8,i+8+len));
    i+=12+len;
  }
  const input=inflateSync(Buffer.concat(parts)),stride=1152*2+1;
  for(let y=0;y<384;y++)for(let x=0;x<1152;x++){
    const i=y*stride+2+2*x;
    const a=x?input[i-2]:0,b=y?input[i-stride]:0,c=x&&y?input[i-stride-2]:0;
    const p=a+b-c,u=Math.abs(p-a),v=Math.abs(p-b),w=Math.abs(p-c);
    input[i]+=[0,a,b,(a+b)>>1,u<=v&&u<=w?a:v<=w?b:c][input[y*stride]];
  }
  const mid={foundations:[153,122,166],maths:[146,139,150],modelling:[137,141,175],causal:[169,144,144]}[entry.island];
  const art=[];
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    let alpha=0,r=0,g=0,b=0;
    for(let j=0;j<6;j++)for(let i=0;i<6;i++){
      const n=(6*y+j)*stride+2+2*(6*x+i);
      const h=input[n+1536]/255,m=input[n+768]/255*(1-h),s=input[n]/255*(1-h-m);
      alpha+=s+m+h;
      r+=s*25+m*mid[0]+h*255;g+=s*21+m*mid[1]+h*223;b+=s*46+m*mid[2]+h*154;
    }
    const ink=c=>Math.max(14,Math.min(255,Math.round((c/alpha-94)*1.32+94)));
    if(alpha>10)art.push([x,y,ink(r)*65536+ink(g)*256+ink(b)]);
  }
  return art;
}
export function actor(island,cell,poses,draw){
  const plate=engraving('keeper/'+island+'/'+cell);
  const pixels=Array(64*64).fill(null);
  for(const [x,y,c] of plate)pixels[y*64+x]=c;
  const sample=(x,y)=>x>=0&&x<64&&y>=0&&y<64?pixels[y*64+x]:null;
  if(poses.length!==14)throw Error('Keeper exposure count');
  sheet('../production/keeper-'+island+'-'+cell,64,64,7,poses,({line:l,poly:p,dot:d},pose,i)=>{
    function print(keep=()=>true,dx=0,dy=0){
      for(const [x,y,c] of plate)if(keep(x,y))d(c,x+dx,y+dy);
    }
    function oval(c,x,y,u,v=u){
      if(!v)return l(c,x-u,y,x+u,y);
      for(let j=-Math.floor(v);j<=v;j++){
        const w=Math.floor(u*Math.sqrt(1-(j/v)**2)+.18);
        l(c,x-w,y+j,x+w,y+j);
      }
    }
    // A pressure stroke through hand-placed knots. Each knot gives x,y,radius.
    function band(c,...points){
      for(let j=3;j<points.length;j+=3){
        const [x,y,r,X,Y,Q]=points.slice(j-3,j+3),n=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)));
        for(let k=0;k<=n;k++)oval(c,x+(X-x)*k/n,y+(Y-y)*k/n,r+(Q-r)*k/n);
      }
    }
    function ridge(...q){
      band(I,...q);
      band(D,...q.map((v,j)=>j%3===2?Math.max(.15,v-1):v));
      band(M,...q.map((v,j)=>j%3===2?Math.max(.15,v*.43):v-Math.floor(q[j-j%3+2]/4)));
      l(L,...q.flatMap((v,j)=>j%3===2?[]:[v-Math.floor(q[j-j%3+2]/2)]));
    }
    // Soft edges and broken folds for sleeves and bark, in the local inks of
    // the plate. Measure creases along each segment so they turn with the
    // elbow. Shade the joined silhouette once, including at the bends.
    function drape(tones,...q){
      const cloth=new Map();
      for(let j=3;j<q.length;j+=3){
        const [ax,ay,r,bx,by,s]=q.slice(j-3,j+3),dx=bx-ax,dy=by-ay;
        const len=Math.hypot(dx,dy)||1,w=Math.max(r,s);
        for(let y=Math.ceil(Math.min(ay,by)-w);y<=Math.max(ay,by)+w;y++){
          for(let x=Math.ceil(Math.min(ax,bx)-w);x<=Math.max(ax,bx)+w;x++){
            const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(len*len)));
            const u=x-ax-t*dx,v=y-ay-t*dy,rad=r+(s-r)*t;
            const inset=rad-Math.hypot(u,v),key=64*y+x;
            if(inset<0||inset<=(cloth.get(key)?.inset??-1))continue;
            const across=(dx*v-dy*u)/len;
            const light=-(.55*u+.85*v)/Math.max(1,rad);
            const fold=Math.cos(2*Math.PI*t+across*.9+j);
            const grain=Math.cos(5*across+3*Math.PI*t);
            let value=2.35+light*1.6+.48*fold+.27*grain;
            if(inset<1.1)value=Math.min(value,inset*1.55+.24*light);
            cloth.set(key,{x,y,inset,value});
          }
        }
      }
      for(const {x,y,value} of cloth.values()){
        const v=Math.max(0,Math.min(4,value)),i=Math.min(3,Math.floor(v));
        const a=tones[i],b=tones[i+1];
        const channel=n=>Math.round(((a>>n)&255)*(1-v+i)+((b>>n)&255)*(v-i));
        d(channel(16)<<16|channel(8)<<8|channel(0),x,y);
      }
    }
    function eye(x,y,u=3,v=2,pupil=0){
      oval(I,x,y,u+1,v+1);
      if(v>0){oval(G,x,y,u,v);oval(I,x+pupil,y,Math.max(0,Math.floor(u/3)),v);d(W,x-1,y-1);}
      l(L,x-u,y-v,x-1,y-v-1,x+u,y-v);
    }
    function ring(x,y,r,metal=R){
      oval(I,x,y,r);oval(metal,x,y,r-1);oval(S,x,y,r-2);
      l(W,x-r+1,y-1,x-1,y-r+1,x+1,y-r+1);
    }
    function glove(x,y,sign=1){
      oval(I,x,y,3,3);oval(M,x,y,2,2);
      for(let j=-1;j<2;j+=2)l(L,x-sign,y+j,x+sign,y+j);
      l(I,x-2*sign,y,x,y-1,x+sign,y);d(W,x-sign,y-1);
    }
    draw({print,sample,l,p,d,o:oval,band,ridge,drape,eye,ring,glove},pose,i);
  });
}
