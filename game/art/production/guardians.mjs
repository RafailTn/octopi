// Run node game/art/production/guardians.mjs from the checkout.
// Native drawing coordinates, light from upper left. Each score is four
// rows of landmarks: implement, counter-motion, head lead and shoulder drop.
// Columns: watch x4, challenge x6, deferred x4, yield x4. The rows contain
// coordinates or signed offsets, not keyframes for procedural interpolation.
import {sheet} from '../pilot/ink.mjs';
import {GUARDIANS} from '../../lib/bestiary.js';
import {mkdirSync} from 'node:fs';
mkdirSync(new URL('../../img/production/',import.meta.url),{recursive:true});
const palette=[0x19152e,0x281e38,0x422c47,0x603952,0x79516a,0x925970,0xab7086,0xc58b99,0xe5b2ab,0xcc8e5e,0xffcf82,0xffedbf,0xb3b4d7];
const round=Math.round;
let d,l,f,p,lit;
function draw(key,A,B,H,Y,artist){
  if(!GUARDIANS[key] || [A,B,H,Y].some(t=>t.length!==18))throw Error(key);
  lit=['foundations-1','maths-1','maths-3','maths-5','maths-6','maths-8','maths-9',
    'modelling-0','modelling-1','modelling-2','modelling-3','modelling-4','modelling-6',
    'modelling-7','causal-0','causal-1','causal-2','causal-3'].includes(key);
  sheet('../production/guardian-'+key,64,64,6,A,({dot,line,poly},a,i)=>{
    d=(c,...pts)=>dot(palette[c],...pts);
    l=(c,...pts)=>line(palette[c],...pts);
    f=(c,...pts)=>poly(palette[c],...pts);
    p=(c,...pts)=>{f(c,...pts);l(0,...pts,...pts.slice(0,2));};
    artist(a,B[i],H[i],Y[i],i);
  });
}
function oval(c,x,y,w,h=w){
  for(let j=-h;j<=h;j++){
    const r=round(w*Math.sqrt(1-j*j/(h*h)));
    l(c,x-r,y+j,x+r,y+j);
  }
}
function cab(x,y,r=2){
  oval(0,x,y,r);oval(4,x,y,r-1);d(9,x-1,y);d(10,x,y-1);
}
function rod(x,y,u,v,c=6){
  const k=Math.abs(u-x)>Math.abs(v-y)?0:1;
  l(0,x-k,y-1+k,u-k,v-1+k);l(0,x+k,y+1-k,u+k,v+1-k);
  l(c,x,y,u,v);
}
function hand(x,y,s=1){
  p(4,x-2,y-2,x+1,y-2,x+2,y-1,x+2,y+2,x-1,y+2,x-2,y+1);
  l(7,x-1,y-1,x+1,y-1);l(2,x-s,y+1,x+s,y+1);d(8,x-s,y);
}
// Draw two independent sections of a sleeve. The elbow rounds over their
// inner seam. Leave hands for a final pass on top of tool handles.
function arm(x,y,e,g,u,v,w=3,cloth=false){
  function bone(x,y,a,b,r){
    const j=Math.abs(a-x)>Math.abs(b-y)?0:1,k=1-j;
    p(cloth?3:4,x-j*r,y-k*r,a-j*r,b-k*r,a+j*r,b+k*r,x+j*r,y+k*r);
    l(cloth?5:7,x-j*(r-1),y-k*(r-1),a-j*(r-1),b-k*(r-1));
    l(2,x+j*(r-1),y+k*(r-1),a+j*(r-1),b+k*(r-1));
    l(cloth?4:5,x,y,a,b);
  }
  bone(x,y,e,g,w);oval(1,e,g,w);oval(4,e-1,g-1,w-1);
  bone(e,g,u,v,w);l(6,e-2,g-1,e,g-2);d(8,e-1,g-2);
  if(!cloth){
    p(4,x-5,y+1,x-3,y-3,x+1,y-4,x+4,y-2,x+5,y+1,x+3,y+3,x,y+2,x-4,y+3);
    l(7,x-4,y+1,x-2,y-2,x+1,y-3,x+3,y-2);l(2,x-2,y+1,x+2,y);d(8,x-2,y-1);
  }
}
function boot(x,y,k,m,u,v,s,w=3){
  p(3,x-w,y,x+w,y,k+w,m,u+2,v-5,u+2,v-1,u-2,v-1,u-2,v-5,k-w,m);
  f(5,x-2,y,k-2,m,k,m-1,x+1,y);l(6,k-2,m,u-1,v-5);l(1,k+2,m,u+1,v-5);
  p(4,k-3,m-1,k,m-4,k+3,m-1,k+2,m+2,k,m+3,k-3,m+1);
  l(7,k-2,m-1,k,m-3,k+1,m-2);l(2,k-1,m+1,k+1,m);d(8,k-1,m-1);
  p(3,u-s*2,v-5,u+s*2,v-5,u+s*4,v-2,u+s*6,v-1,u+s*6,v,u-s*2,v);
  l(6,u-s,v-4,u+s*2,v-3,u+s*4,v-1);l(2,u-s,v-2,u+s,v-2);
  l(7,u-2,v-7,u+1,v-7);l(1,u-2,v-6,u+1,v-6);
}
function cape(x,y,a,b,c,h=55){
  p(2,x-8,y,x+8,y,b-4,h-16,b,h-6,b-6,h-9,b-4,h,x+3,h-3,x-3,h+1,a+5,h-3,a,h-1,a+3,h-11,a-1,h-8);
  f(4,x-7,y+3,a+1,h-11,a+5,h-16,a+3,h-6,x-5,h-19);
  l(5,x-8,y+7,a+2,h-13);l(1,x-5,y+8,a+6,h-5);
  l(4,x+6,y+2,b-2,h-10,b-6,h-13,b-6,h-7);
  f(3,x+4,y+8,b-8,h-8,b-11,h-6,b-13,h-8);
  l(5,x+6,y+3,b-5,h-15);l(1,x+3,y+8,x+c,h-4);
  l(3,x+c-2,h-5,x,h-18);
}
function trunk(x,y,style='iron',hem=40){
  const iron=style==='iron',t=y+14;
  p(3,x-6,t-5,x+6,t-5,x+10,hem-4,x+6,hem-5,x+3,hem,x,hem-2,x-5,hem+1,x-10,hem-3);
  f(5,x-5,t,x-2,t,x-5,hem-2,x-8,hem-4);l(7,x-5,t+3,x-7,hem-5);
  f(2,x+1,t,x+4,t,x+5,hem-5,x+3,hem-1);l(5,x+4,t+2,x+7,hem-6);
  l(1,x-1,t+3,x-2,hem-2);l(6,x,t+2,x+1,hem-4);l(4,x-9,hem-4,x-6,hem-3);
  p(3,x-10,y,x-5,y-4,x+4,y-4,x+10,y-1,x+8,y+7,x+5,t,x-6,t,x-9,y+7);
  f(5,x-8,y,x-4,y-2,x+1,y,x-2,y+9,x-6,y+6);
  f(4,x+1,y,x+7,y-1,x+5,y+6,x+1,y+8);
  if(iron){
    for(let i=0;i<3;i++){const j=y+2+3*i;l(1,x-7,j,x,j+3,x+6,j);l(6,x-7,j-1,x-1,j+2);l(5,x+1,j+2,x+5,j);}
    l(7,x-1,y,x,y+4);d(8,x-1,y+2);
  }else{
    l(2,x-6,y-2,x+2,y+5,x+4,t);l(6,x-6,y-3,x+1,y+2);
    l(1,x-7,y+7,x+6,y-2);l(7,x-8,y+5,x+5,y-3);l(5,x-5,y+10,x+6,y+1);
  }
  l(0,x-6,t-2,x+6,t-2);l(1,x-6,t,x+6,t);l(6,x-5,t-1,x-2,t-1);
  cab(x,t-1);
}
function hood(x,y,s=0,beard=false){
  p(3,x-8,y+4,x-5,y-2,x-3,y-5,x+1,y-6,x+4,y-4,x+7,y+2,x+9,y+5,x+3,y+4,x,y+7,x-6,y+4);
  l(6,x-7,y+3,x-4,y-2,x-2,y-4,x+1,y-5,x+4,y-3);
  l(4,x-5,y+3,x-2,y-3,x+1,y-4);l(2,x+3,y-2,x+6,y+4);
  x+=s;
  f(0,x-4,y+2,x-2,y-2,x+1,y-3,x+4,y+1,x+2,y+4,x,y+5,x-3,y+3);
  l(2,x-2,y-1,x+1,y-2,x+2,y-1);l(3,x,y+1,x,y+2,x+1,y+2);
  d(10,x-2,y);d(10,x+1,y);
  if(lit){
    l(9,x-3,y+1,x,y+4,x+2,y+2);l(10,x-2,y+1,x,y+2,x+2,y+1);
    l(9,x-2,y-1,x+1,y-2,x+2,y-1);d(11,x,y+1);
  }
  if(beard){f(5,x-3,y+1,x,y+3,x+3,y+1,x+2,y+6,x,y+10,x-2,y+5);l(7,x-2,y+2,x,y+7);l(3,x+1,y+3,x+1,y+6);}
}
function helm(x,y,s=0,mode='cap',wind=0){
  if(mode==='plume'){
    p(3,x-2,y-4,x-1,y-8,x+4,y-11,x+7,y-10,x+10+wind,y-6,x+10+wind,y-2,x+7+wind,y-5,x+6+wind,y-3,x+3,y-7,x+1,y-4);
    l(7,x-1,y-6,x+1,y-9,x+5,y-10,x+8+wind,y-6);
    l(5,x+2,y-8,x+5,y-8,x+8+wind,y-5);
    l(1,x+4,y-7,x+6,y-6);
  }
  p(4,x-5,y-1,x-4,y-4,x,y-6,x+4,y-4,x+5,y+1,x+3,y+5,x,y+7,x-4,y+4);
  f(5,x-4,y-1,x-3,y-3,x,y-5,x+2,y-2);
  l(7,x-4,y-2,x-1,y-5,x+2,y-4);l(2,x+3,y-3,x+4,y+1,x+2,y+4);
  if(mode==='brim'){p(4,x-7,y,x-3,y-3,x,y-4,x+5,y-2,x+8,y,x+1,y-1);l(7,x-6,y-1,x,y-3,x+4,y-2);}
  x+=s;
  l(0,x-4,y,x,y+1,x+3,y);l(0,x-3,y+1,x+2,y+1);
  l(7,x-3,y-1,x,y,x+3,y-1);d(10,x+s,y+1);
  l(2,x-2,y+2,x,y+5,x+2,y+3);l(6,x-1,y+2,x,y+4);d(1,x+1,y+2);
  if(lit){
    l(9,x-3,y+2,x,y+5,x+2,y+3);l(10,x-2,y+2,x,y+3,x+2,y+2);d(11,x-1,y+2);
  }
}
function lamp(x,y,w=4,h=11){
  l(0,x,y,x-w,y+5,x+w,y+5,x,y);l(6,x,y+1,x-w+1,y+5,x+w-1,y+5,x,y+1);
  y+=5;
  p(3,x-w-1,y+1,x,y-2,x+w+1,y+1,x+w,y+2,x+w,y+h-1,x+w+1,y+h,x,y+h+2,x-w-1,y+h,x-w,y+h-1,x-w,y+2);
  l(7,x-w,y+1,x,y-1,x+w,y+1);l(9,x-w,y+h,x+w,y+h);
  f(9,x-w+2,y+3,x+w-2,y+3,x+w-2,y+h-2,x-w+2,y+h-2);
  l(10,x-1,y+3,x+1,y+h-2,x-1,y+h-2,x+1,y+3);d(11,x,y+5);l(6,x-w+1,y+2,x-w+1,y+h-2);
}
function stance(x,y,spread=11){
  boot(x-5,y+14,x-8,43,x-spread,62,-1);
  boot(x+5,y+14,x+8,43,x+spread,62,1);
}
// Sampling: wrist driving the sieve, lantern lift, eye lead, depth of bow.
draw('foundations-1',
 [0,1,1,-1, 2,-1,-4,1,-3,0, -2,-1,1,2, 1,3,6,8],
 [0,1,2,1, -2,1,5,8,7,6, 3,1,-1,0, 0,1,3,4],
 [0,0,1,1, -1,-2,-2,-1,0,1, 0,-1,-2,-2, 1,2,3,3],
 [0,1,1,0, 2,1,0,-1,-1,0, 0,1,3,2, 1,2,1,0],
 (a,b,h,y,i)=>{
  const x=33+round(h/2),u=18+a,v=23+y-(i>=5&&i<=9?3:0),j=50+round(h/2),k=13-b;
  cape(x,14+y,17+a,46,0,54);stance(33,14,8);trunk(x,13+y,'linen',56);
  arm(x+7,14+y,44,19+y,j,k,4,true);arm(x-7,15+y,21+a,18+y,u,v,4,true);
  hood(33+h,8+y,Math.sign(h));
  l(6,x-7,13+y,x-2,16+y,x+5,12+y);cab(x+4,13+y);
  lamp(j,k,5,16);hand(j,k);
  const c=u+round(a/2),t=v+9;
  oval(0,c,t,10,9);oval(6,c,t,9,8);oval(2,c,t,8,7);
  for(let r=-6;r<=6;r+=2)for(let q=-7;q<=7;q+=2)
    if(q*q+r*r<49){d(4,c+q,t+r);d(5,c+q+1,t+r+1);}
  l(7,c-9,t-2,c-6,t-6,c-2,t-8,c+4,t-7);l(3,c+6,t+5,c+1,t+8,c-5,t+6);
  l(9,c-6,t+1,c-2,t+3,c+4,t+2,c+6,t+1);
  if(i>=6&&i<=9){l(9,c+4,t-7,c+7,t-5,c+9,t-2);d(10,c+7,t-5);}
  hand(u,v);
 });
function spear(x,y=2,b=62){
  rod(x,y+7,x,b,5);
  p(5,x-3,y+8,x,y,x+3,y+8,x,y+6);
  l(7,x-2,y+6,x,y+2,x,y+5);l(9,x-1,y+9,x+1,y+9);l(6,x-1,b-2,x+1,b-2);
}
function grid(x,y){
  for(let j=0;j<4;j++){
    const a=y+j*3,w=j<2?7:5;
    l(2,x-w,a,x,a+1,x+w,a);l(6,x-w,a-1,x,a,x+w,a-1);
    for(let i=-4;i<=4;i+=4)l(1,x+i,a,x+i,a+2);
  }
}
// Lancer: raise the gripping hand on a planted shaft, then sight towards its tip.
// The trailing plume changes direction a beat after the head.
draw('maths-0',
 [0,-1,-2,-1, 2,1,-2,-5,-7,-6, -4,-1,2,3, 0,3,6,7],
 [0,-1,0,1, 2,1,0,2,1,-1, -2,-1,1,2, 1,-2,-3,-1],
 [0,-1,-1,0, 1,0,-2,-4,-5,-6, -3,-2,-1,0, 1,3,4,5],
 [0,0,1,1, 2,1,1,0,0,1, 1,2,3,2, 1,2,1,0],
 (a,b,h,y)=>{
  const x=32+round(h/2),t=16+y,j=18+a;
  cape(x,t,24+b,49+b,3,55);stance(32,16,10);trunk(x,t);grid(x,t);
  for(const z of [x-4,x+4]){
    l(0,z,t+1,z,t+10);
    for(let n=1;n<10;n+=3)l(6,z-1,t+n,z-1,t+n+1);
  }
  arm(x+8,t,x+13,24+y,x+6,30+y);hand(x+6,30+y);
  arm(x-8,t,19+round(h/3),24+y,14,j);spear(14);hand(14,j);
  helm(32+h,12+y,Math.sign(h),'plume',b);
 });
// Geometer: fixed drafting legs, the triangle rolls over the right palm.
draw('maths-1',
 [0,1,2,1, -2,-1,3,6,8,7, 4,1,-2,-4, 0,4,8,10],
 [0,0,1,2, 1,-1,-2,-3,-1,1, 2,3,4,2, 2,0,-2,-3],
 [0,1,1,0, -1,0,1,2,3,3, 2,1,0,-1, -1,-2,-3,-3],
 [0,1,1,0, 2,2,1,0,-1,0, 1,2,3,3, 1,2,1,0],
 (a,b,h,y)=>{
  const x=32+h,t=15+y,u=44+round(a/2),v=29-a;
  cape(x,t,19+b,47-b,2);stance(32,15);trunk(x,t,'linen',54);hood(x,8+y,Math.sign(h),true);
  arm(x-7,t,21,24+y,14,16,4,true);
  rod(15,18,8,62);rod(13,18,20,62);rod(14,18,7,62);rod(14,18,21,62);rod(12,31,16,31);cab(14,20,3);hand(14,16);
  arm(x+7,t,42+b,30+y,u,v,3,true);
  const sx=57+b,sy=8+round(a/3),j=u-4,k=v-8;
  p(5,j,k,sx,sy,u,v);p(1,j+3,k+1,sx-4,sy+3,u,v-3);
  l(7,j+1,k,sx-1,sy+1);hand(u,v);
 });
// Stone: break the line of plates at two different levels. The deeply
// recessed basalt tenons remain visible when the squared blocks slide.
function ashlar(x,y,w,h){
  p(3,x-w,y+1,x-1,y-1,x+w,y+1,x+w,y+h-1,x+1,y+h+1,x-w,y+h-1);
  f(5,x-w+1,y+2,x,y+3,x,y+h-1,x-w+1,y+h-2);
  l(7,x-w+1,y+1,x-1,y,x+w-1,y+1);l(1,x,y+3,x+w-1,y+2);
  l(6,x-w+1,y+3,x-w+1,y+h-2);d(7,x-2,y+2);
}
draw('maths-2',
 [0,0,1,1, -1,0,2,5,7,8, 4,3,2,1, 1,3,6,9],
 [0,1,2,0, 2,3,1,-2,-4,-3, 0,2,4,3, 1,0,-2,-5],
 [0,0,1,0, 0,-1,-2,-2,-1,0, 1,1,0,-1, 1,2,3,4],
 [0,1,1,0, 3,2,1,0,-1,-1, 0,1,2,1, 1,1,0,-1],
 (a,b,h,y)=>{
  for(const s of [-1,1]){
    const x=32+s*7,u=32+s*(13+a),v=14+y+s*b;
    for(let k=0;k<4;k++)ashlar(x+round(k/2)*s,32+k*7,4,7);
    ashlar(x+3*s,58,5,3);
    rod(x,16+y,u,v+3,2);rod(x,19+y,u,v+6,3);
    for(let k=0;k<4;k++)ashlar(u+s*round(k/2),v+k*6,k===3?4:3,6);
  }
  ashlar(32,26+y,9,7);ashlar(32,16+y,8,9);
  for(const s of [-1,1]){
    const x=32+s*(5+round(a/2));ashlar(x,10+y+s*round(b/2),5,7);ashlar(x,19+y,4,6);
  }
  l(9,32,12+y,32,22+y);cab(32,18+y);
  ashlar(32+h,3+y,5,7);l(0,28+h,6+y,36+h,6+y);d(10,30+h,6+y);d(10,34+h,6+y);
 });
// Spiral: a bank made of overlapping primaries and two telescoping
// wing bones. Counterweight is the bronze crook, opened toward the wind.
draw('maths-3',
 [0,1,2,1, -3,-1,3,6,8,7, 3,0,-2,-4, 1,4,6,8],
 [0,-1,0,1, 1,2,2,0,-2,-3, -2,0,2,3, 0,-2,-4,-5],
 [0,0,-1,-1, 1,2,1,0,-1,-2, -2,-1,0,1, 1,2,2,3],
 [0,1,1,0, 2,3,1,0,-1,0, 1,2,3,2, 1,0,-1,-1],
 (a,b,h,y,i)=>{
  const x=32+h,t=22+y;
  for(const s of [-1,1]){
    const e=32+s*16,j=17-a+s*b,k=32+s*23,m=11-round(a/2)+s*b;
    p(3,x+s*4,t,e,j,k,m,k+5*s,m+10,e,j+12,x+6*s,t+6);
    for(let z=5;z>=0;z--){
      const u=e+s*(2*z-3),v=j+3-z,r=u+s*(z<3?2:3),q=v+10+z*2-round(a/2);
      p(3,u-s*3,v+1,u,v,r,q,r-s*3,q-6);
      l(5,u-s,v+2,r-s,q-5);l(6,u-s*2,v+2,u,v+4);
    }
    rod(x+s*4,t,e,j);rod(e,j,k,m);cab(e,j);
  }
  cape(x,t,18+b,48+b,4,49);stance(32,20,9);trunk(x,t,'iron',43);helm(x,16+y,Math.sign(h));
  const u=19+b,v=27-a;
  arm(x+7,t,44,28+y,46+b,34+y);hand(46+b,34+y);
  arm(x-7,t,22,29+y,u,v);
  rod(u,v+5,u-2,v-10);
  // Long recurved cutting edge on the outside of the spiral.
  const tip=v-17;
  l(0,u-3,v-8,u-3,v-12,u,v-16,u+5,tip,u+9,tip+2,u+10,tip+5,u+8,tip+8);
  l(7,u-2,v-8,u-2,v-12,u+1,v-15,u+5,tip+1,u+8,tip+2,u+9,tip+5);
  rod(u-2,v-10,u+1,v-15);rod(u+1,v-15,u+7,v-15);
  rod(u+7,v-15,u+9,v-12);rod(u+9,v-12,u+7,v-9);l(7,u+7,v-9,u+4,v-9,u+4,v-12,u+6,v-12);
  hand(u,v);
 });
// Oracle: open the fingers away from the urn. Marble stays in the palm.
function urn(x,y){
  p(4,x-5,y-7,x+5,y-7,x+3,y-4,x+7,y-1,x+6,y+5,x+3,y+8,x-3,y+8,x-6,y+5,x-7,y-1,x-3,y-4);
  l(7,x-5,y-6,x+4,y-6);l(1,x-3,y-4,x+3,y-4);
  l(6,x-5,y+4,x-6,y,x-3,y-2);l(2,x+4,y-2,x+5,y+3,x+2,y+6);
  l(9,x-5,y+2,x,y+4,x+5,y+2);cab(x,y);
  for(const s of [-1,1])l(4,x+s*4,y-4,x+s*8,y-4,x+s*8,y,x+s*5,y+2);
}
draw('maths-4',
 [0,1,2,1, -2,2,8,15,22,26, 19,15,12,10, 4,0,-3,-5],
 [0,1,1,0, 2,-2,-5,-6,-5,-3, -3,-1,1,3, 2,0,-1,0],
 [0,0,-1,-1, -2,-1,0,2,3,3, 2,1,0,-1, -1,0,1,2],
 [0,0,1,1, 2,1,0,0,1,2, 1,2,3,2, 2,1,0,0],
 (a,b,h,y,i)=>{
  const x=32+h,t=14+y;
  // Roll the wrist outward at the apex. Leave the marble against open
  // sky beside the hood, including in the held ready pose.
  const [j,k]=i===8?[26,10]:i===9?[23,9]:[13+a,27-round(a*.55)+b];
  cape(x,t,21,45+b,3,58);trunk(x,t,'linen',61);
  arm(x+7,t,48,27+y,49,26+b,4,true);urn(47,20+b);hand(49,26+b);
  hood(x,7+y,Math.sign(h));l(7,x-6,9+y,x+3,13+y,x+6,11+y);
  arm(x-7,t,20+round(a*.32),22-round(a*.2)+y,j,k,3,true);hand(j,k);
  l(6,j-2,k,j-4,k-1,j-6,k);
  if(i===8||i===9){cab(j-4,k-3,2);d(11,j-4,k-4);}
  else cab(j-3,k-3,2);
 });
// Ice slope: braced against a planted pick. Only the raised boot slips.
draw('maths-5',
 [0,-1,0,1, -2,-3,1,5,8,6, 3,2,1,0, -1,1,4,5],
 [0,0,1,1, 1,0,2,4,3,2, 1,2,3,4, 1,-1,-3,-4],
 [0,0,1,1, 2,1,-1,-3,-4,-3, -2,-2,-1,0, 1,3,4,5],
 [0,1,1,0, 2,1,2,4,5,3, 1,2,3,2, 1,2,1,0],
 (a,b,h,y)=>{
  const x=34+h,t=14+y;
  cape(x,t,27,48+b,3,38);
  boot(x-5,t+14,24+round(a/2),31+a,23+round(a/2),47+a,-1);
  boot(x+4,t+13,43,43+y,48,62,1);
  trunk(x,t,'linen',35+y);helm(x,8+y,Math.sign(h),'brim');
  arm(x+8,t,46+b,21+y,41+b,15+y);hand(41+b,15+y);
  arm(x-7,t,22+h,24+y,15,23+b);
  rod(16,16,11,60);p(4,8,20,12,16,17,15,22,16,20,19,15,18,11,19);
  l(7,9,19,13,16,19,16);hand(15,23+b);
 });
function ledger(x,y,r){
  p(3,x-r,y-11,x+r-3,y-13,x+r,y-11,x+r,y+10,x-r+3,y+12,x-r,y+10);
  l(7,x-r+1,y-10,x+r-3,y-12,x+r-1,y-11);
  l(6,x-r+2,y-9,x-r+2,y+9,x+r-1,y+8);l(2,x-r+3,y-9,x-r+3,y+8);
  for(const k of [-6,0,6]){
    l(1,x-r+1,y+k,x+r,y+k-1);l(6,x-r+1,y+k-1,x+r,y+k-2);
    cab(x-r+3,y+k-1);
  }
  l(9,x+r-2,y-11,x+r-2,y+7);
}
// Archivist: counterraise a ledger behind the far arm and rake the spine
// with lantern light. Turn the volume to show the edge on release.
draw('maths-6',
 [0,1,1,0, -2,0,4,7,9,8, 6,5,3,2, 1,-1,-3,-4],
 [0,0,1,1, 2,1,-1,-3,-4,-5, -4,-2,0,2, 1,3,6,8],
 [0,-1,0,1, -1,-2,-1,0,2,3, 3,2,2,1, 0,-1,-2,-3],
 [0,0,1,1, 2,1,0,-1,0,1, 1,2,3,2, 1,2,1,0],
 (a,b,h,y,i)=>{
  const x=32+h,t=15+y,u=13+round(a/2),v=14-a,j=46+Math.max(0,b),k=27+b;
  cape(x,t,13+round(a/2),49+h,1);stance(32,15);trunk(x,t);
  arm(x-7,t,20,19+y,u,v);lamp(u,v,4,10);hand(u,v);
  helm(x,8+y,Math.sign(h));arm(x+7,t,j+3,24+y,j,k);
  ledger(j,k,i<14?8:7-(i-14));hand(j+(i<14?7:6-(i-14)),k+3);
 });
// Axial lancer: sighting prism extends laterally, bracer turns under it.
draw('maths-7',
 [0,1,2,1, -1,0,3,5,7,9, 6,4,2,1, 2,5,8,10],
 [0,1,0,-1, 2,3,1,-2,-5,-6, -3,0,2,3, 1,-1,-4,-5],
 [0,0,1,1, -1,-2,-1,0,1,2, 2,1,0,-1, 0,1,2,3],
 [0,1,1,0, 1,2,1,0,-1,-1, 0,1,2,2, 1,0,0,1],
 (a,b,h,y,i)=>{
  const x=32+h,t=17+y,u=42+round(a/2),v=33-a*2;
  cape(x,t,23+b,49+b,2,57);stance(32,17);trunk(x,t);
  arm(x-8,t,19,25+y,14,22+b);spear(14,1);hand(14,22+b);
  helm(x,11+y,Math.sign(h));
  p(4,x-7,10+y,x+2,3+y,x+7+round(a/3),9+y,x+1,12+y);
  l(7,x-5,10+y,x+2,4+y,x+5+round(a/3),8+y);
  l(9,x+2,5+y,x+1,10+y,x+5,9+y);d(11,x+1,9+y);
  arm(x+7,t,46+round(a/2),25+y,u,v);hand(u,v);
  l(7,u+1,v,u+4,v-1);
  if(a>=5){
    l(10,x+4,9+y,x+8,10+y);
    const raised=i>=7&&i<=9,sight=raised?v-3:v-1;
    if(raised)l(0,u-1,sight+1,u+3,sight+1,u+3,sight);
    l(9,u-1,sight,u+2,sight);d(11,u+1,sight);
  }
 });
// Three hoods: left and right necks bow independently before the central
// face answers. Interrupted consultation closes the middle hand on its clasp.
draw('maths-8',
 [0,1,2,1, -1,2,4,5,3,1, 1,3,4,5, 0,-2,-3,-4],
 [0,0,1,1, 2,1,-1,0,2,5, 4,2,1,0, -1,-2,-2,-3],
 [0,-1,-1,0, -1,-2,-3,-1,1,3, 2,1,0,-2, 1,2,3,4],
 [0,1,0,0, 1,2,1,0,1,2, 1,2,3,2, 1,2,1,0],
 (a,b,h,y,i)=>{
  const t=18+y,u=32+h,j=26+y+(i>13?i-14:0);
  cape(34,t,17+round(a/2),54-round(b/2),1,55);stance(34,17);trunk(34,t,'linen',57);
  arm(26,t,19,29+y,14,23+y,4,true);rod(14,16,14,61);cab(14,14,4);hand(14,23+y);
  arm(43,t,47,24+y,u+3,j,4,true);hand(u+3,j);
  for(const s of [-1,1]){
    const z=s===1?b:a,k=11+z;
    // Both side faces need room when the middle hood turns into the
    // bow. Carry the neck with each hood, in order from chin to nape.
    const gap=Math.max(s===1?13:12,11-round(z*.65)-s*h);
    const x=34+h+s*gap;
    p(3,34+s*4,t+2,x-s*4,k-1,x+s*4,k-1,34+s*13,t+2);
    l(2,x-s*2,k+2,34+s*6,t+1);
    l(5,x+s*2,k+1,34+s*11,t+1);
    hood(x,k,-s*Math.sign(z));l(6,34+s*14,t,34+s*6,t+3,34,19+y);
  }
  hood(34+h,11+y,Math.sign(h));cab(34,19+y,3);
 });
function shield(x,y,r,n,tree=false){
  p(3,x-r,y+2,x-r+3,y,x+r-2,y,x+r,y+2,x+r,y+n-3,x+1,y+n,x-r,y+n-3);
  p(2,x-r+2,y+3,x+r-2,y+2,x+r-2,y+n-5,x,y+n-2,x-r+2,y+n-4);
  l(7,x-r+1,y+n-4,x-r+1,y+3,x-r+3,y+1,x+r-3,y+1);
  l(5,x+r-1,y+4,x+r-1,y+n-4,x,y+n-1);
  for(let i=4;i<n-2;i+=5){d(8,x-r+1,y+i);d(6,x+r-1,y+i);}
  rod(x,y+5,x,y+n-5,tree?7:5);
  for(let j=11;j<n-6;j+=tree?10:6)for(const s of [-1,1]){
    if(tree&&r<=4)continue;
    const tip=tree&&j===11,k=x+s*(r-(tip?4:3));
    l(tree?7:4,x,y+j,k,y+j-4,k,y+j-6);
    if(tip)l(7,k-2,y+j-4,k,y+j-7,k+2,y+j-4);
    else l(tree?7:3,k-1,y+j-4,k,y+j-6,k+1,y+j-4);
  }
  cab(x,y+6);
}
// Wall: tethered counterweights retract while hands spread under load.
// At passage both sets fold in against the narrow face of the shield.
draw('maths-9',
 [0,1,2,1, -2,-3,0,3,5,6, 4,2,0,-1, 1,-1,-4,-7],
 [0,0,1,1, 2,3,1,0,-2,-3, -1,0,2,3, 1,0,-2,-3],
 [0,-1,0,1, -1,-2,-1,0,1,2, 1,0,-1,-2, 1,2,3,4],
 [0,0,1,0, 1,2,1,0,0,1, 1,2,3,2, 1,1,0,0],
 (a,b,h,y,i)=>{
  const x=32+h,t=18+y,j=i<14?32:32+(i-13)*3;
  cape(x,t,13+b,51-b,2);stance(32,17,13);trunk(x,t);helm(x,12+y,Math.sign(h),'plume',b);
  for(const s of [-1,1]){
    const u=32+s*(17+a),v=28+b*s;
    arm(x+s*7,t,32+s*13,23+y,u,v);hand(u,v);
    for(const [dx,dy] of [[2,-5],[4,2],[-2,3]]){
      rod(u,v,u+s*dx,v+dy,2);cab(u+s*dx,v+dy,3);
    }
  }
  shield(j,21+y,i<14?7:7-(i-14),40-y);
 });
// Golem Reef. The book has a permanent central sewing. A leaf turns
// only after the wrist has borne the weight of the lamp.
function book(x,y,a){
  for(const s of [-1,1]){
    p(3,x,y-3,x+s*5,y-6,x+s*11,y-6,x+s*11,y+2,x+4*s,y+3,x,y+5);
    l(7,x,y-2,x+5*s,y-5,x+10*s,y-5);l(1,x,y+4,x+5*s,y+2,x+11*s,y+1);
    for(const i of [0,2])l(5,x+s*2,y+i,x+s*6,y+i-2,x+s*9,y+i-2);
  }
  const b=round(Math.abs(a)/2);
  p(6,x,y-3,x+a,y-10+b,x+a,y-4+b,x,y+3);
  l(8,x,y-3,x+a,y-10+b);
}
draw('modelling-0',
 [0,1,1,0, -2,-1,2,5,7,6, 4,3,2,1, -1,-3,-5,-6],
 [-9,-9,-8,-7, -9,-7,-5,-2,2,8, 8,6,4,3, 5,7,8,9],
 [0,-1,0,1, 0,-1,-2,-1,1,2, 2,1,0,-1, 0,1,2,3],
 [0,1,1,0, 2,1,0,0,1,2, 1,2,3,3, 2,1,0,0],
 (a,b,h,y)=>{
  const x=31+h,t=15+y,u=12+round(a/2),v=13-a,j=46+round(h/2),k=22+y+round(a/2);
  cape(x,t,15,45+h,2);stance(31,15);trunk(x,t,'iron',49);hood(x,8+y,Math.sign(h),true);
  arm(x-8,t,18,t+6,u,v);lamp(u,v,4,10);hand(u,v);
  arm(x+7,t,j-3,30+y,j,k+4);hand(j,k+4);book(j,k,b);
 });
// A straight grade: both hands slide on the same ruled staff. The
// lower hand releases its pinch as the upper hand approaches the tip.
draw('modelling-1',
 [0,1,1,0, -2,-3,0,4,7,8, 5,2,-1,-4, 1,3,7,9],
 [0,0,1,1, 1,-1,-3,-2,1,3, 2,1,0,-2, 0,2,5,7],
 [0,1,0,-1, -2,-3,-1,1,2,3, 2,1,0,-1, 0,1,2,3],
 [0,0,1,1, 2,3,2,1,0,-1, 0,1,2,3, 2,1,0,0],
 (a,b,h,y)=>{
  const x=31+h,t=15+y,u=43+a,j=26+b;
  cape(x,t,14+round(a/3),45+b,2);stance(31,15);trunk(x,t);
  helm(x,9+y,Math.sign(h));
  arm(x-8,t,18+h,27+y,j,63-j);arm(x+7,t,44+round(a/2),26+y,u,63-u);
  rod(3,60,60,3);
  for(let n=6;n<60;n+=5)d(9,n,63-n);
  hand(j,63-j);hand(u,63-u);
 });
// Dendrite shield: set down the iron foot, follow branches with the
// helmet, then pivot inwards until the pole and shield bookend the body.
draw('modelling-2',
 [0,1,1,0, -1,-3,-4,-1,3,4, 3,2,1,0, 1,3,4,4],
 [0,0,1,1, 2,3,1,-1,-2,-1, -2,-3,-2,-1, 1,3,5,7],
 [0,1,0,-1, 0,1,2,3,3,2, 1,2,1,0, 0,-1,-2,-3],
 [0,1,1,0, 1,2,1,0,2,3, 2,1,2,3, 1,2,1,0],
 (a,b,h,y,i)=>{
  const x=30+h,t=17+y,j=45+b;
  cape(x,t,14,46+h,3);stance(30,16,8);trunk(x,t);helm(x,12+y,Math.sign(h),'plume',-h);
  arm(x-7,t,18,26+y,13,22+a);spear(13);hand(13,22+a);
  arm(x+7,t,42+b,24+y,j,31+a);shield(j,17+a,i<14?9:8-(i-14)*2,41,true);
 });
// The original ranger carries a thorn vine. Forked stems are rooted in
// the grasp. The lower hand pulls the snarl tight against the knife.
// The elbow swings across the ribs under the knife, then folds back
// towards the hip. The wrist follows the same cut throughout.
const knifeElbow=[
 [24,26],[25,26],[25,27],[24,26], [22,27],[20,28],[21,29],[24,28],[28,27],[30,26],
 [28,27],[27,27],[26,28],[24,28], [23,27],[21,28],[20,27],[20,25]
];
draw('modelling-3',
 [0,-1,-2,-1, 2,4,2,-1,-5,-6, -4,-2,1,2, 1,3,5,6],
 [0,1,1,0, -2,-4,-3,0,4,6, 4,3,2,0, -1,-3,-4,-5],
 [0,0,1,1, -1,-2,-1,0,1,2, 2,1,0,-1, 0,1,2,3],
 [0,1,1,0, 1,2,3,2,1,0, 1,2,3,3, 1,2,1,0],
 (a,b,h,y,i)=>{
  const x=28+h,t=14+y,u=45+a,v=11+round(a/2),j=37+b,k=27-round(b/2);
  cape(x,t,8+a,42,0,39);stance(28,15,12);trunk(x,t,'linen',40);hood(x,8+y,1);
  arm(x+7,t,39+h,17+y,u,v,3,true);
  rod(u,v-4,u,v+5,4);rod(u,v+5,j+4,k,4);rod(j+4,k,42,39,4);rod(42,39,35+b,50,4);
  for(const [w,z,s] of [[u,v+2,1],[j+4,k,1],[42,39,1],[42,39,-1],[35+b,50,-1]]){
    const q=w+7*s;
    l(0,w,z,q,z-5,q+3*s,z-1,q,z+3,w+s*3,z+1);
    l(5,w,z+1,q,z-4,q+2*s,z-1,q,z+2);
    f(3,q,z-4,q+s*2,z-9,q+s*2,z-5);d(7,q,z-5);
  }
  const [e,g]=knifeElbow[i];
  hand(u,v);arm(x-7,t,e,g,j,k);
  // The rolled cuff turns with the wrist. Keep the elbow crease clear
  // of the cape even when the blade crosses the front of the coat.
  const cuff=k+round((g-k)*.33);
  l(2,e+2,g-2,e+1,g+1,e+2,g+2);
  l(1,j-4,cuff-2,j-5,cuff+1,j-5,cuff+2);l(6,j-3,cuff-2,j-4,cuff);
  p(5,j,k-1,j+9,k-10,j+7,k-4,j+1,k+1);l(8,j,k-1,j+8,k-9);hand(j,k);
 });
// Chain: the elbow pulls twice. Success draws the slack behind the
// pilgrim. A single link is painted over its neighbour at every junction.
function chain(knots){
  for(let i=1;i<knots.length;i++){
    const [x,y]=knots[i-1],[u,v]=knots[i],n=Math.ceil(Math.hypot(u-x,v-y)/4);
    l(1,x,y,u,v);
    for(let j=0;j<n;j++){
      const a=round(x+(u-x)*j/n),b=round(y+(v-y)*j/n);
      oval(0,a,b,2,2);l(6,a-1,b,a,b-1,a+1,b);d(3,a,b+1);
      if(i===4&&j<2)l(12,a-1,b,a,b-1);
    }
  }
}
draw('modelling-4',
 [0,1,1,0, -2,1,5,3,8,10, 7,5,4,2, 3,-2,-4,-5],
 [0,0,1,1, 1,-1,-3,-2,-4,-5, -4,-3,-2,0, 1,3,5,7],
 [0,-1,0,1, 2,1,-1,0,-2,-3, -2,-1,0,1, 0,1,2,3],
 [0,0,1,1, 2,2,1,2,1,0, 1,2,3,2, 1,2,1,0],
 (a,b,h,y)=>{
  const x=26+h,t=15+y,u=39+b,v=31-a;
  cape(x,t,18,50+round(b/2),3,50);stance(26,15,8);trunk(x,t,'linen',43);
  helm(x,9+y,Math.sign(h),'brim');
  arm(x-7,t,15,26+y,10,22+y);rod(10,9,10,62);hand(10,22+y);
  arm(x+7,t,37+round(b/2),22+y,u,v);
  chain([[u,v],[u+2,v+12],[41+b,54-round(a/2)],[45+b,59],[55+round(b/2),55],[61,50]]);
  hand(u,v);
 });
// Automaton. The crank pin runs around the toothed drum in a shallow
// ellipse. The far fist ratchets up to the drum and catches the handle.
function wheel(x,y,r,a,b){
  oval(0,x,y,r);oval(6,x,y,r-1);oval(2,x,y,r-2);
  for(const [u,v] of [[a,b],[-b,a],[-a,-b],[b,-a]]){
    const j=x+u,k=y+v;
    l(5,x,y,j,k);l(4,x+1,y,j+1,k);cab(j,k,2);
  }
  cab(x,y,3);
}
// Keep the outer hinge clear of the wheel as the crank turns. The
// upper link swings down while the lower link folds across the gear.
const crankElbow=[
 [53,18],[53,19],[52,20],[53,18], [52,21],[53,19],[51,21],[47,25],[43,27],[41,26],
 [43,26],[46,26],[47,27],[50,24], [49,24],[48,22],[44,23],[41,26]
];
draw('modelling-5',
 [7,7,6,7, 6,7,5,0,-5,-7, -5,-2,0,3, 5,2,-3,-7],
 [0,1,3,2, -3,0,5,7,5,0, 5,6,7,6, -5,-7,-6,-2],
 [0,1,1,0, 1,2,2,1,-1,-2, -2,-1,0,1, 1,0,-1,-2],
 [0,0,1,1, 2,1,0,1,2,1, 1,2,3,2, 1,0,1,2],
 (a,b,h,y,i)=>{
  const x=31,t=15+y,u=x+a+7,v=t+6+b;
  stance(31,15,10);ashlar(x,26+y,7,8);ashlar(x,t,9,12);
  arm(22,t,18,26+y,16+h,34+y,2);hand(16+h,34+y);
  helm(x+h,8+y,Math.sign(h));wheel(x,t+6,10,a,b);
  l(9,x-8,t+4,x-5,t,x,t-2,x+4,t-1);l(10,x-5,t,x-2,t-1);
  l(9,x,t+6,x+a,t+6+b);cab(x+a,t+6+b);
  const [e,g]=crankElbow[i];
  arm(41,t,e,g,u,v,2);cab(e,g);
  rod(x+a,v,u+2,v,9);
  if(a<=0)l(1,x+a+1,v+2,u-3,v+2);
  hand(u,v);
 });
// Tiered castle: descending weight is taken first at the foundation,
// then the gallery, finally the upper battlement and crenellated crown.
function gallery(x,y,r){
  p(3,x-r-1,y,x-r+3,y+1,x+r-3,y+1,x+r+1,y,x+r-2,y+7,x-r+2,y+7);
  l(7,x-r,y+1,x-r+4,y+2,x+r-3,y+2,x+r,y+1);
  for(let j=x-r+4;j<=x+r-4;j+=4){
    l(1,j-1,y+6,j-1,y+4,j,y+3,j+1,y+4,j+1,y+6);
    l(5,j,y+4,j,y+6);d(9,j,y+4);
  }
  l(6,x-r+2,y+6,x+r-2,y+6);
}
draw('modelling-6',
 [0,0,1,1, 2,3,1,-1,-2,-1, 0,2,2,3, 1,0,-1,-2],
 [0,1,1,0, 1,2,3,1,-1,-2, -1,0,1,2, 1,2,4,5],
 [0,-1,0,1, 1,0,-1,-2,-1,0, 1,1,0,-1, 1,2,3,4],
 [0,0,1,1, 1,2,3,2,0,-1, 0,1,2,2, 1,0,0,-1],
 (a,b,h,y,i)=>{
  const x=33,t=16+y;
  boot(25,36,22,47,19,62,-1,5);boot(41,36,44,47,47,62,1,5);
  ashlar(x,13,11,30);
  arm(24,t,15,23+y,10,21+b);spear(10);hand(10,21+b);
  arm(42,t,49,22+b,52+round(b/2),32+b);hand(52+round(b/2),32+b);
  gallery(x,38+a,15);gallery(x,28+b,13);gallery(x,18+y,12);
  if(i>=16)for(let j=x-8;j<=x+8;j+=4)
    l(1,j-1,28+y,j-1,27+y,j,26+y,j+1,27+y,j+1,28+y);
  helm(x+h,8+y,Math.sign(h),'brim');gallery(x+h,13+y,10);
 });
// Survey captain: lift the brass sextant to the eye while the folded
// outer panel of the chart comes forward. The lower paper corner lags.
draw('modelling-7',
 [0,-1,-1,1, -2,-3,0,4,7,8, 5,2,1,0, -1,-3,-4,-5],
 [0,0,1,1, -2,-3,-2,0,2,3, 3,2,0,-1, -2,-3,-4,-5],
 [0,-1,-1,0, 1,0,-1,-2,-3,-3, -1,0,1,2, 1,2,3,4],
 [0,0,1,1, 2,2,1,0,0,1, 1,2,3,2, 1,0,0,1],
 (a,b,h,y)=>{
  const x=31+h,t=15+y,u=15+round(a*.7),v=22-Math.min(a,4),j=45+round(h/2),k=21+y,r=10+b;
  cape(x,t,7+b,43+h,-4,54);stance(31,15,13);trunk(x,t,'linen',43);
  helm(x,9+y,-1,'brim');
  arm(x-8,t,18+round(a/3),27-a,u,v,3,true);
  rod(u,v-8,u-5,v+2);rod(u,v-8,u+6,v+1);rod(u-5,v+2,u+1,v+4,9);rod(u+1,v+4,u+6,v+1,9);
  // Once raised, pivot the eyepiece with the visor as the hand draws
  // it closer. The brass rail ends just short of the lit eye.
  rod(u,v-8,Math.min(u+9,x-3),a>=4?10+y:v-8,9);
  rod(u,v-8,u,v+3);cab(u,v-8);hand(u,v);
  arm(x+7,t,42+h,26+y,j,k,3,true);
  p(5,j-r,k+6,j,k,j+r,k+1,j+r-2,k+13,j+r,k+19,j+4,k+17,j+3,k+19,j-r,k+22,j-r+2,k+15);
  l(7,j-r+1,k+6,j,k+1,j+r-1,k+2);l(3,j,k+2,j+1,k+17);
  l(2,j-r+2,k+14,j-2,k+10,j+1,k+10,j+3,k+6,j+r-2,k+5);
  l(4,j-2,k+17,j+3,k+13,j+r-3,k+15);hand(j,k);
 });
// Arrowhead. The warden pays out rope through the forward fist in three
// catches. Keep all three rungs and the soles registered on the ground.
draw('causal-0',
 [0,1,1,0, -2,2,6,7,12,16, 11,10,8,7, 4,1,-2,-4],
 [0,0,1,1, 1,0,-1,-2,-1,1, 2,1,-1,-2, 0,1,3,4],
 [0,-1,-1,0, 1,0,-1,-2,-3,-3, -2,-1,-2,-1, 0,1,2,3],
 [0,0,1,1, 1,2,1,0,1,2, 1,2,3,2, 1,0,0,1],
 (a,b,h,y)=>{
  const x=34+h,t=15+y,u=15+b,v=17+round(a/3),k=20+a;
  for(const z of [27,41])rod(z,44,z,62);
  for(const r of [45,52,59])rod(27,r,41,r);
  cape(x,t,24,52+b,4,36);
  for(const s of [-1,1])boot(34+s*4,25,34+s*5,33,34+s*5,44,s,2);
  trunk(x,t,'iron',35);helm(x,8+y,Math.sign(h));
  arm(x+7,t,47,20+y,42,26+y);hand(42,26+y);
  arm(x-7,t,20,19+y,u,v);rod(u,v,u,k,9);lamp(u,k,3,9);hand(u,v);
 });
// A constellation of tenons is embossed on the shield. The outer disc
// counterturns against a stationary rim while the fan of darts opens.
draw('causal-1',
 [6,6,5,6, 5,6,4,1,-3,-6, -4,-1,2,4, 6,4,0,-5],
 [0,1,2,1, -3,0,4,6,5,1, 4,6,6,4, -2,-4,-6,-3],
 [0,0,-1,-1, 0,1,2,3,2,1, 0,-1,-2,-2, 0,1,2,3],
 [0,1,1,0, 1,2,1,0,0,1, 1,2,3,2, 1,2,1,0],
 (a,b,h,y,i)=>{
  const x=31+h,t=17+y,u=43+round(b/2),v=29+y,j=14+round(a/3);
  cape(x,t,19,51+b,2);stance(31,16);trunk(x,t);helm(x,12+y,Math.sign(h),'plume',h);
  arm(x-7,t,20,27+y,j,24+y);
  for(const s of [-1,0,1]){
    const q=j+s*(4+round(b/3));
    rod(j,23+y,q,11+y);p(4,q-2,12+y,q,6+y,q+2,12+y);
    rod(j,24+y,j+s*3,40+y);l(6,j+s*3-1,39+y,j+s*3,36+y,j+s*3+1,39+y);
  }
  hand(j,24+y);arm(x+7,t,43,23+y,u,v);
  p(3,u-11,v-9,u+6,v-10,u+11,v+2,u+8,v+18,u+4,v+22,u-7,v+13);
  l(6,u-8,v+5,u+6,v+17,u+8,v+11);
  l(2,u-5,v+6,u+6,v+14,u+6,v+6);cab(u+4,v+15);
  wheel(u,v,11,a,b);
  l(6,u+a,v+b,u-b,v+a,u-a,v-b);l(5,u-a,v-b,u+b,v-a,u+a,v+b);
  cab(u,v);
 });
// The jambs stay planted as the grille and lock withdraw to the right.
// The key bow goes edge-on at the deepest point of the turn.
draw('causal-2',
 [0,-1,-1,1, -2,-3,0,4,7,8, 6,4,3,2, 0,-3,-5,-6],
 [0,0,1,1, 1,2,1,-1,-2,-3, -2,-1,1,2, 0,2,4,6],
 [0,0,1,1, -1,-2,0,1,2,3, 2,1,0,-1, 0,-1,-2,-3],
 [0,1,1,0, 1,2,1,0,0,1, 1,2,3,2, 1,0,0,1],
 (a,b,h,y,i)=>{
  const x=28+h,t=15+y,u=17+a,v=17+b,q=42+a,k=39+b;
  const slide=i<14?0:[0,3,13,26][i-14];
  if(slide)rod(32,10,32,59,3);
  for(let z=32+slide;z<57;z+=5)rod(z,10,z,59,3);
  rod(57,10,57,59,3);
  for(const z of [13,60])rod(31,z,58,z,4);
  if(slide<26)for(const z of [29,53])rod(31+slide,z,58,z,4);
  p(4,30,12,31,7,38,3,50,3,58,8,59,12,55,12,54,9,48,6,39,6,34,9,34,12);
  l(7,31,10,34,6,40,4,49,4,56,8);
  if(51+slide<57)cab(51+slide,39,4);
  cape(x,t,13+a,40,1);stance(28,15,8);trunk(x,t,'linen',53);helm(x,9+y,Math.sign(h),'brim');
  const j=u+4,m=v+4;
  arm(x-7,t,16+a,28+y,j,m,4,true);arm(x+7,t,41+h,24+y,u+17,v+15,4,true);
  rod(u,v+1,q,k+1,4);rod(u,v,q,k,8);
  const r=6-Math.max(0,round(a/2));
  oval(0,u,v,r+1,6);oval(6,u,v,r,5);oval(1,u,v,r-1,4);
  l(8,u-r+1,v-2,u,v-5,u+r-1,v-2);
  p(4,q-5,k-4,q,k,q-r,k+r,q-r-2,k+r-2,q-r+1,k+r-4,q-r-3,k+r-4);
  l(7,q,k,q-r,k+r);hand(j,m);hand(u+17,v+15);
 });
// Crossbow. Retract the catch, drive the stock into the shoulder, then
// drop the muzzle. Both palms follow the same stock at their own stations.
draw('causal-3',
 [0,-1,0,1, 3,1,-3,-6,-7,-5, -4,-3,-2,0, -1,3,8,13],
 [0,0,1,1, -1,0,1,2,-3,-1, 0,1,2,2, 1,0,-1,-2],
 [0,1,1,0, -1,0,1,2,-1,0, 1,2,2,1, 0,-1,-2,-2],
 [0,1,1,0, 2,1,0,0,1,1, 0,1,2,3, 1,2,1,0],
 (a,b,h,y,i)=>{
  const x=28+h,t=16+y,j=26+b,k=18+y,u=50+b,v=k+a;
  for(let w=0;w<4;w++){
    rod(21+w,36,9+2*w,11-w,4);
    l(6,9+2*w,11-w,7+2*w,9-w,9+2*w,9-w);
  }
  p(3,10,15,18,12,26,32,19,36);l(7,11,16,18,14);
  boot(x-5,28,19,43,12,62,-1);boot(x+5,28,41,43,48,62,1);
  trunk(x,t,'iron',39);grid(x,t);helm(x,9+y,1,'brim');
  const w=j+15,z=k+round(a*15/24);
  arm(x+7,t,36,29+y,w,z+1);arm(x-7,t,22,25+y,j+4,k+round(a/6));
  rod(j-5,k-round(a/5),u+6,v+round(a/4),4);rod(j,k-1,u+8,v-1+round(a/3),7);
  const q=i===8?u-2:u-10;
  l(0,u-3,v-6,q,v,u-4,v+6);l(6,u-3,v-5,q,v,u-4,v+5);
  rod(u-4,v-6,u+2,v-3);rod(u+2,v-3,u+2,v+2);rod(u+2,v+2,u-4,v+6);
  hand(j+4,k+round(a/6));hand(w,z+1);
 });
// Explorer. Supporting hand slides along the draw tube. The objective
// extends as the compass is lowered and collapses back on passage.
draw('causal-4',
 [0,-1,-2,-1, 2,4,1,-3,-6,-7, -4,-2,0,1, 3,7,11,15],
 [0,1,1,0, -1,-2,0,2,4,5, 4,3,2,1, -1,-3,-5,-6],
 [0,0,-1,-1, 1,2,0,-1,-2,-2, -1,0,1,2, 1,0,-1,-2],
 [0,1,1,0, 1,2,1,0,0,1, 0,1,2,3, 1,2,1,0],
 (a,b,h,y)=>{
  const x=31+h,t=16+y,j=10-b,k=11+y+a,u=47+h,v=28+b;
  cape(x,t,24,53+b,3,35);
  p(3,x+4,t,48,12+y,54+b,17+y,59,15+y,57,23+y,51,19+y,45,21+y);
  l(6,x+6,t,48,13+y,54+b,18+y,57,17+y);
  boot(x-5,30,21,43,14,62,-1);boot(x+5,30,40,43,48,62,1);trunk(x,t);
  helm(x,10+y,-1,'brim');
  arm(x+7,t,42,29+y,u,v);hand(u,v);cab(u+1,v-3,4);l(10,u-1,v-1,u+3,v-5);
  const q=round((x+j)/2)-2,z=round((11+y+k)/2);
  arm(x-8,t,15+h,24+round(a/2),q,z+1);
  rod(x-4,11+y,j,k,9);rod(q,z-1,j,k-1,6);rod(q,z+1,j,k+1,4);
  p(4,j-2,k-3,j+2,k-3,j+2,k+3,j-2,k+3);l(10,j-1,k-2,j-1,k+2);d(11,j-1,k-1);
  hand(q,z+1);
 });
