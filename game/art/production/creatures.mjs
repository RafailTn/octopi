// Engraved fauna. Each row is an exposure, in idle, travel, alarm, arrival order.
// Ribbons are drawn through centres of joints, with a radius at each joint.
// Paint the whole volume first so a bent joint never contains a cut edge.
import {sheet} from '../pilot/ink.mjs';
const ink=0x17142b,deep=0x342843,shade=0x544263,fur=0x816c91,moon=0xb19cb7,
 rim=0xe0cacf,gold=0xd69a59,light=0xffe6a3,bronze=0x87524a;
const skin=[ink,deep,shade,fur,moon,rim],far=[ink,ink,deep,shade,fur,moon],
 metal=[ink,deep,bronze,gold,light,rim];
function animal(id,poses,draw){
 if(poses.length!==20)throw Error(id);
 sheet('../production/creature-'+id,64,64,5,poses,({line:l,poly:p,dot:d},pose,i)=>{
  function band(nodes,pal=skin){
   const map=new Map();
   function daub(x,y,r){
    for(let b=Math.ceil(y-r);b<=y+r;b++)for(let a=Math.ceil(x-r);a<=x+r;a++){
     const dist=Math.hypot(a-x,b-y),z=r-dist;
     if(z<0)continue;
     const key=b*100+a;
     if(map.get(key)?.z>z)continue;
     const slope=(y-b+(x-a)*.32)/r;
     map.set(key,{a,b,z,t:z<.74&&r>1?0:slope>.57?4:slope>.02?3:slope>-.53?2:1});
    }
   }
   for(let j=1;j<nodes.length;j++){
    const [x,y,r]=nodes[j-1],[u,v,s]=nodes[j],n=Math.ceil(2*Math.hypot(u-x,v-y))||1;
    for(let k=0;k<=n;k++)daub(x+(u-x)*k/n,y+(v-y)*k/n,r+(s-r)*k/n);
   }
   for(const {a,b,t} of map.values())d(pal[t],a,b);
  }
  function oval(x,y,w,h,pal=skin){
   for(let b=-h;b<=h;b++){
    const r=Math.round(w*Math.sqrt(1-b*b/(h*h)));
    l(pal[0],x-r,y+b,x+r,y+b);
    if(r>0)l(pal[b<-.55*h?4:b<0?3:b<h*.55?2:1],x-r+1,y+b,x+r-1,y+b);
   }
  }
  function eye(x,y,closed=false){
   l(ink,x-2,y,x+1,y-1,x+2,y);if(!closed){l(ink,x-1,y+1,x+1,y+1);d(light,x,y);d(gold,x-1,y)}
  }
  draw({band,oval,eye,l,p,d},pose,i,i>=4&&i<12?i-4:-1);
 });
}
// Coin Sprite — pin the sovereign to the breast, roll it up on its milled
// edge, then catch the weight with both hands. Wing elbows lead the pinions.
// elbow rise, lower tip, raised knee, coin x/y, face rise, far wing tip
animal('foundations-1',[
 [0,53,13,32,31,0,9],[3,47,11,32,30,1,6],[1,51,14,33,30,0,8],[-3,57,17,32,32,-1,14],
 [2,48,13,32,30,1,8],[6,33,16,31,28,2,4],[7,24,21,30,27,3,3],[3,37,23,30,28,2,9],
 [-2,50,19,31,30,0,19],[-5,58,14,33,32,-2,31],[-4,56,10,34,32,-1,23],[-1,54,9,33,31,0,15],
 [-4,56,16,33,33,-2,16],[1,49,12,34,28,1,10],[5,38,8,36,23,3,5],[4,41,7,37,22,4,4],
 [3,44,10,36,24,3,6],[0,51,16,34,29,1,10],[-4,58,19,32,34,-2,17],[-1,55,14,32,32,0,11]
],({band:b,oval:o,eye,l,p,d},[a,t,k,x,y,h,v],i)=>{
 // Scalloped webbing on the far wing and the lower, near wing.
 function wing(X,Y,u,w,q,r,s){
  p(ink,X,Y,u-1,w,u+2,w-2,q,r-2,s,r+2,q-3,r+2,q-6,r+7,u+4,w+12,X+2,Y+4);
  p(shade,X,Y,u,w,q,r-1,s-2,r+1,q-4,r+1,q-7,r+5,u+3,w+10);
  l(moon,X,Y,u,w,q,r-1,s-1,r+1);l(deep,u,w,q-6,r+6);l(fur,u+1,w,q-4,r+2);
  l(ink,u,w,u+3,w+11);
 }
 wing(26,26,32,11-a,49,v,57);
 const w=Math.min(t-13,25-a);
 p(ink,21,32,11,w-2,7,w-1,1,w+7,2,t-8,6,t-2,12,t,9,t-7,11,w+10,15,w+7,19,37);
 p(fur,20,32,10,w,3,w+7,4,t-8,9,t-2,7,t-9,11,w+8,15,w+5,18,35);
 l(moon,3,w+8,9,w,19,31);l(deep,9,w,6,w+9,9,t-4);l(ink,9,w,14,w+6);
 b([[31,45,2],[28,50,1.4],[22,51+a/2,1.7],[19,55+a/3,1.4],[20,59,1.2],[25,60,1]]);p(ink,23,58,27,62,23,61);
 b([[34,40,4],[44,31,3],[48,22,2],[54,k+1,2.4],[56,k,2]]);
 o(55,k,3,2);l(moon,54,k,57,k-3,60,k-2);l(deep,56,k,60,k);l(fur,55,k+1,58,k+2,59,k+1);
 b([[22,25-h,5],[25,34,6],[33,43,5],[37,44,3]]);
 b([[35,44,4],[47,34+h,3],[51,40+h,2],[55,52+h,2],[59,56+h,1]]);
 l(moon,55,52+h,59,54+h);l(deep,56,55+h,57,58+h);
 const f=18-h;
 p(ink,21,f,7,f-5,16,f+3,22,f+4);l(fur,11,f-3,19,f+1);
 o(21,f,6,7);l(rim,17,f-3,20,f-5,23,f-4);p(fur,20,f,25,f-2,29,f+2,25,f+2,24,f+5,21,f+4);
 for(let j=0;j<4;j++)l(j%2?moon:gold,15+j,f-4,14+j,f-8,20+j,f-6,23+j,f-4);
 l(deep,19,f+1,22,f+3,24,f+3);l(moon,20,f-2,24,f-3);eye(23,f,i===3);l(ink,23,f+4,26,f+3);d(light,25,f+3);
 o(x,y,10,11,metal);o(x,y,8,9);l(gold,x-7,y+3,x-8,y-2,x-5,y-7,x,y-9,x+5,y-7);
 l(gold,x+8,y+3,x+6,y+7,x+3,y+9,x,y+9);
 p(deep,x-4,y+5,x-2,y+2,x-4,y-2,x-2,y-5,x+2,y-5,x+5,y,x+3,y,x+3,y+3,x,y+3,x+2,y+6);
 l(rim,x-3,y-3,x,y-5,x+2,y-4,x+4,y-1);p(fur,x-2,y-3,x+1,y-4,x+4,y,x+2,y,x+2,y+2,x,y+2,x-2,y);d(light,x+1,y-2);l(gold,x-3,y+5,x,y+3,x+3,y+5);
 b([[26,25-h,2],[x-3,y-10,2],[x+2,y-10,2],[x+5,y-8,1]]);
 b([[18,27-h,3],[21,39-h,3],[x+1,y+6,2],[x+6,y+4,2]]);
 for(let j=0;j<3;j++)l(moon,x+3,y+4+j,x+7,y+1+j);
});
// Rat — fore and hind contacts are opposed. The line leaves the incisors,
// stays under tension and tows the bound scores along the lower edge.
// nose height, shoulders, rump, tail crook, tip, whisker sweep
animal('foundations-2',[
 [38,30,26,20,23,0],[37,29,26,18,20,-4],[38,30,27,17,18,3],[37,30,26,19,19,-2],
 [36,29,26,21,24,1],[37,30,25,20,25,-1],[38,31,24,18,24,2],[36,30,25,16,21,3],
 [35,29,27,15,18,1],[36,30,28,17,16,-2],[38,31,28,19,18,-3],[37,30,27,21,21,-1],
 [39,31,28,22,24,2],[35,28,26,18,22,-2],[30,25,26,14,16,-5],[29,24,27,13,13,-3],
 [32,26,26,14,11,-1],[36,29,27,18,15,2],[40,32,28,22,21,4],[39,31,27,21,24,1]
],({band:b,oval:o,eye,l,p,d},[y,s,h,c,t,w],i,j)=>{
 b([[33,h,2],[40,h-1,2],[45,c,1.6],[49,c-3,1.5],[55,c-3,1.2],[60,t-4,1],[61,t,.6]]);
 l(fur,25,h-4,30,h-7);l(moon,40,h-2,45,c-1,49,c-4,54,c-4);
 function paw(x,v,z,back,pal){
  const [dx,dy]=j<0?[0,0]:[[-5,0],[-2,0],[1,0],[4,0],[6,-1],[3,-4],[-1,-5],[-5,-2]][(j+z)%8];
  const a=x+dx-3,r=(pal===skin?46:43)+dy;
  b([[x,v,back?5:3],[x+(back?-3:2)+dx/2,v+6,2.4],[a+2,r-2,1.6],[a-1,r,1.2],[a-3,r,.7]],pal);
  l(fur,a-2,r-1,a-4,r+1);
 }
 paw(22,s,4,false,far);paw(34,h+3,0,true,far);
 b([[13,y-5,5],[19,s,7],[27,h,9],[32,h+1,8]]);
 // Fur follows the shoulder at the nape, then the rump as the nose rises.
 for(let a=0;a<12;a++){
  const y0=a<4?s-5:Math.max(s-8,h-7+Math.max(0,a-8));
  l(a%3===0?moon:shade,16+a*1.5,y0,19+a*1.5,y0-2);
 }
 for(let m=0;m<5;m++){l(moon,19+m*2,h-2,21+m*2,h-4);l(shade,25+m*2,h,27+m*2,h-2)}
 paw(30,h+3,4,true,skin);paw(17,s+2,0,false,skin);
 b([[16,s,6],[11,y-4,5],[7,y,2]]);
 o(15,y-7,3,4);o(15,y-7,2,2,far);eye(10,y-4,i===18);d(ink,5,y);d(light,7,y+1);
 for(let q=-1;q<=1;q++)l(deep,8,y-1,4,y-2+q*2,1,y-2+q*4+w);
 l(ink,7,y+2,43,37);l(gold,8,y+1,43,36);
 for(let a=0;a<3;a++){
  const v=34+a*3;
  p(ink,41,v,59,v-4,61,v-3,60,v-1,42,v+3);l(fur,42,v+1,59,v-3);
  for(let m=0;m<5;m++)l(moon,47+m*2,v-m/2,48+m*2,v-m/2-2);
 }
 l(bronze,43,33,45,41);l(gold,44,33,46,41);
});
// Vector Wasp. Two separate arrow veins. A fold exposes the dark reverse.
// fore and aft tips, abdominal knuckle, sting x/y, bent tarsus
animal('maths-0',[
 [3,15,34,40,59,1],[9,21,35,38,57,2],[5,18,37,35,56,4],[2,14,35,37,58,2],
 [2,17,32,41,57,0],[11,19,31,42,56,1],[25,28,32,44,55,3],[32,36,34,43,54,4],
 [24,34,36,39,55,5],[13,27,37,36,56,3],[5,21,35,37,58,2],[3,18,33,40,58,1],
 [10,23,36,38,57,3],[4,16,39,33,54,5],[2,11,41,28,50,6],[3,12,43,26,47,7],
 [7,18,42,29,49,6],[12,24,39,32,53,4],[8,20,35,38,59,2],[4,16,33,41,60,0]
],({band:b,oval:o,eye,l,p,d},[u,v,a,x,y,k],i)=>{
 for(let j=0;j<3;j++){
  const h=20+j*4;
  b([[h,30,1.8],[h+2,35,1.5],[h-3+j*5,37,1],[h-7+j*7,45-k,1]],far);
 }
 // Curl the abdomen into the base of the sting during the threat. The
 // bands turn with the last segments as the point swings under the legs.
 const curl=[
  [42,38,46,44,44,48,39,50],
  [41,38,44,44,41,49,35,49],
  [40,38,42,44,39,48,33,48],
  [41,38,44,44,41,48,36,49],
  [42,38,46,44,44,48,39,49]
 ][i-13];
 if(curl){
  const [m,n,r,s,t,w,j,h]=curl;
  b([[25,29,2],[34,30,2],[m,n,4],[r,s,4],[t,w,3.8],[j,h,2.4],[x,y,1]]);
  for(const [cx,cy,dx,dy] of [[m-3,n-3,2,-1],[m+1,n+2,2,-1],[r-1,s+1,2,1],[t-1,w,1,2]]){
   l(deep,cx-dx,cy-dy,cx+dx,cy+dy);l(gold,cx-dx,cy-dy,cx,cy);
  }
  p(ink,x,y,j-1,h-2,j+2,h,j+1,h+2);l(moon,x+2,y,j-1,h-1);
 }else{
  b([[25,29,2],[34,30,2],[42,a,4],[47,a+5,4],[46,46,3],[x+5,y-6,1.5],[x,y,1]]);
  for(const [m,n] of [[37,a-2],[42,a],[45,a+4],[45,Math.max(a+6,45)]]){
   l(deep,m-1,n+3,m+1,n-1,m+4,n-2);l(gold,m,n+2,m+2,n-1);
  }
  p(ink,x,y,x+2,y-8,x+4,y-6,x+8,y-5);l(moon,x+1,y-2,x+4,y-6);
 }
 for(const [X,Y,w] of [[61,v,4],[57,u,6]]){
  const A=40,B=Math.round((Y+25)/2);
  p(ink,23,26,A-3,B-w+1,X-6,Y-1,X,Y,X-3,Y+6,A+6,B+w,25,28);
  p(Y>=25?shade:fur,25,26,A-2,B-w+2,X-5,Y,X-1,Y+1,X-4,Y+5,A+6,B+w-1,26,27);
  l(moon,26,25,A-3,B-w+2,X-6,Y);l(ink,25,26,A,B,X-2,Y+1);
  if(Y<25)p(deep,X-10,Y+1,X-2,Y+1,X-7,Y+6);
  else p(deep,X-9,Y+1,X-2,Y+1,X-7,Y+5);
  l(shade,A-3,B-w+2,A,B,A+6,B+w-1);l(shade,A+4,B-2,A+6,B+3);
 }
 o(22,28,7,6);o(23,27,4,4);o(14,29,5,5);o(15,28,3,4,far);eye(15,28);
 p(ink,10,30,14,33,11,36);d(gold,11,33);
 l(ink,12,27,8,22-k/2,4,22-k/2,1,24-k/2);l(deep,11,29,7,26,3,27,1,31);
 for(let j=0;j<3;j++){
  const h=19+j*4;
  b([[h,31,1.6],[h-1,36,1.4],[h-6+j*4,37+k/2,1.2],[h-11+j*7,44+j*2-k,1]]);
  l(moon,h-1,35,h-6+j*4,36+k/2);
 }
});
// Gradient Slug. Raised pleats travel down the mantle over a ventral wave.
// tip of muzzle, two eye stalks, bunching crest, pulse beneath sole
animal('maths-1',[
 [48,37,41,26,17],[46,34,38,25,24],[45,33,36,24,31],[47,35,39,25,38],
 [48,38,41,28,8],[47,36,40,30,14],[45,34,39,32,20],[44,34,37,33,26],
 [45,35,36,32,32],[47,36,39,31,38],[49,39,43,30,44],[49,40,44,29,50],
 [49,41,44,26,35],[45,32,37,25,32],[41,27,33,24,30],[39,24,29,23,29],
 [42,28,32,24,27],[47,36,39,25,23],[50,41,43,27,20],[49,39,42,27,18]
],({band:b,oval:o,l,p,d},[y,t,u,a,k])=>{
 b([[4,23,1],[11,27,5],[21,35,7],[34,42,7],[46,47,6],[53,y,4]]);
 for(let j=8;j<51;j++){
  const v=Math.round(27+.85*j-.006*j*j)+(j>39?Math.round((y-48)*(j-39)/11):0)-Math.max(0,3-Math.abs(j-k)*.6);
  l(ink,j,v-3,j,v);l(j%3?fur:moon,j,v-4,j,v-1);
 }
 b([[8,25,4],[19,27,10],[a,28,14],[39,34,11],[48,y-3,6],[54,y,4]]);
 for(let j=0;j<7;j++){
  const x=a-14+j*4,v=24+j*3-Math.max(0,5-Math.abs(j-2)*2);
  l(deep,x,v+9,x+2,v+2,x+7,v-4,x+13,v-5,x+16,v-3);
  l(moon,x+1,v+9,x+3,v+2,x+8,v-4,x+12,v-4);
  d(gold,x+9,v-4);
 }
 o(35,36,2,3,far);l(gold,33,36,35,33);
 for(const [x,v] of [[56,t],[61,u]]){
  b([[52,y,2],[x-3,v+3,1.1],[x,v,1.3]]);d(light,x,v);
 }
 l(deep,53,y+2,56,y+5);l(fur,55,y+1,60,y+3);
 l(deep,7,24,3,20,10,17,4,13,9,10,6,6);l(moon,7,23,4,20,11,17,5,13,10,10,7,6);l(gold,4,20,9,17);d(light,8,10);
});
// Matrix Crab — successive lateral tripods support a rigid carapace.
// left wrist, gape, right wrist, gape, eyestalk extension, shell rise.
animal('maths-2',[
 [44,3,44,3,1,0],[41,5,45,2,2,1],[43,2,40,6,3,1],[45,1,42,4,2,0],
 [40,4,43,2,2,1],[42,3,42,3,3,2],[44,2,41,4,2,1],[45,1,40,5,1,0],
 [43,2,39,6,2,1],[41,4,41,5,3,2],[40,6,43,3,2,1],[39,5,44,2,1,0],
 [46,1,46,1,0,-1],[40,5,42,4,3,1],[34,9,37,7,4,3],[33,8,33,9,5,4],
 [35,7,34,8,4,3],[40,4,37,6,2,1],[46,2,43,3,1,-1],[45,3,45,2,1,0]
],({band:b,oval:o,eye,l,p,d},[L,g,R,h,e,z],i,j)=>{
 for(const s of [-1,1])for(let q=0;q<3;q++){
  const [dx,dy]=j<0?[0,0]:[[-3,0],[-1,0],[1,0],[3,0],[4,-1],[2,-4],[-1,-5],[-3,-2]][(j+q*3+(s>0?4:0))%8];
  b([[32+s*11,21+q*6-z,3],[32+s*19,15+q*7-z+dy/2,2.4],[32+s*25+dx*.5,20+q*8+dy,1.8],[32+s*26+dx,26+q*9+dy,.8]],q===2?skin:far);
 }
 p(ink,15,10-z,48,10-z,47,33-z,38,37-z,25,37-z,16,33-z);
 p(fur,16,11-z,47,11-z,46,32-z,17,32-z);
 for(let x=16;x<=48;x+=8)l(deep,x,11-z,x,32-z);
 for(let y=11;y<=32;y+=5){l(shade,16,y-z,47,y-z);for(let x=17;x<47;x+=8)l(moon,x,y+1-z,x+4,y+1-z)}
 for(const s of [-1,1]){
  const x=32+s*6,y=34-e-z,w=s<0?L:R,r=s<0?g:h;
  o(x,y,3,3,far);eye(x,y);l(deep,32+s,34-z,32+s*4,38-z,32+s*3,40-z);
  b([[32+s*12,32-z,3],[32+s*19,36-z,3],[32+s*17,w,5],[32+s*12,w+5,4],[32+s*6,w+9,1]]);
  b([[32+s*16,w,3],[32+s*11,w+2-r/2,2.2],[32+s*6,w+7-r,1]]);
  l(gold,32+s*19,w-2,32+s*14,w+3);d(light,32+s*12,w+4);
 }
});
// Prior Moth. The lower fan folds a beat behind the leading costa.
// outer span, tip height, trailing lobe, abdomen, antenna angle
animal('modelling-0',[
 [30,18,23,49,1],[27,14,22,50,2],[22,10,19,51,3],[28,15,20,50,1],
 [29,16,19,50,2],[22,11,21,51,3],[12,7,16,52,4],[9,9,10,51,3],
 [17,19,12,49,2],[28,26,18,47,0],[30,28,24,46,-1],[30,22,25,48,0],
 [26,16,23,51,2],[16,10,19,53,4],[10,5,12,54,5],[8,4,9,55,6],
 [11,7,10,53,5],[20,12,13,51,3],[30,21,22,48,0],[29,19,24,49,1]
],({band:b,oval:o,eye,l,p,d},[a,t,h,y,k])=>{
 for(const s of [-1,1]){
  const X=u=>32+s*u;
  const P=(c,...q)=>p(c,...q.map((v,i)=>i%2?v:X(v)));
  const L=(c,...q)=>l(c,...q.map((v,i)=>i%2?v:X(v)));
  P(ink,2,27,h-3,24,h,34,h-3,41,h-6,40,h-9,44,5,37);
  P(fur,3,28,h-4,25,h-1,34,h-3,39,h-6,39,h-9,42,6,36);
  L(deep,3,30,h-7,35,h-9,41);L(moon,4,32,h-11,37,h-10,40);
  L(shade,4,29,h-5,33,h-3,39);
  P(ink,2,26,a-7,t,a-2,t-1,a,t+1,a-1,t+7,a-5,t+13,5,32);
  P(a<15?shade:fur,3,26,a-6,t+1,a-2,t,a-1,t+2,a-2,t+7,a-5,t+12,5,31);
  L(moon,3,26,a-6,t+1,a-2,t);L(deep,4,29,a-8,t+4,a-2,t+4);
  L(deep,4,29,a-7,t+9,a-5,t+12);L(gold,6,31,a-6,t+12);
  // The return of the curved vein disappears behind the leading fold.
  if(a>=15)L(deep,a-8,t+4,a-9,t+6,a-8,t+8,a-7,t+9);
  o(X(a-5),t+5,2,2,far);d(light,X(a-5),t+4);
  L(ink,2,25,6,20,11,17-k);L(deep,3,36,7,41,10,49-k);
  b([[X(1),24,1],[X(5),17,1.8],[X(13-k),12-k,1]]);
  for(let m=0;m<5;m++)L(fur,4+m,18-m,7+m,18-m-k/2);
 }
 b([[32,28,5],[32,37,5],[32,y,1.4]]);
 for(let j=33;j<y;j+=4){
  const w=Math.min(4,Math.ceil((y-j)/4));
  l(deep,32-w,j,32,j+1,32+w,j);l(gold,32-w,j+1,32,j+2,32+w,j+1);
 }
 o(32,27,6,6);o(32,23,4,3);eye(30,23);eye(34,23);
 for(let j=-3;j<=3;j+=2)l(moon,32+j,26,31+j,30);
});
// Markov Toad — hands reach before the hind feet come under the pelvis.
// The pair of stepping stones is fixed; a travelling hop has no ground tile.
// pelvic x/y, brow x/y, heel x/y, toe x/y, wrist x/y
animal('modelling-1',[
 [25,31,43,22,16,36,9,43,49,39],[25,32,43,24,17,36,9,43,49,39],[24,33,42,25,18,35,9,43,49,39],[25,31,43,23,17,36,9,43,49,39],
 [23,37,41,31,18,35,11,44,46,43],[24,34,42,25,15,38,10,44,47,42],[26,28,45,19,14,36,8,44,49,35],[27,22,46,15,13,29,5,35,53,27],
 [27,19,46,14,12,24,4,27,54,26],[26,21,45,17,14,25,6,29,52,31],[25,26,44,23,17,28,8,35,49,39],[24,33,43,30,19,33,12,41,47,43],
 [24,34,42,26,19,34,9,43,49,39],[23,32,42,21,18,35,9,43,49,39],[24,30,43,17,16,36,9,43,49,39],[25,29,44,16,15,37,9,43,49,39],
 [27,26,45,21,13,32,7,39,50,39],[26,32,44,28,17,35,9,43,49,39],[24,36,42,32,19,35,9,43,49,39],[25,33,42,26,17,35,9,43,49,39]
],({band:b,oval:o,eye,l,p,d},[x,y,u,v,a,h,t,r,w,z],i,j)=>{
 if(j<0)for(const m of [11,52]){
  o(m,47,10,4,far);l(moon,m-8,46,m-4,44,m+5,44,m+8,46);l(fur,m-4,46,m+2,46);
 }
 for(const s of [1,0]){
  const pal=s?far:skin;
  if(!s){
   b([[x,y,6],[x+8,y-4,8],[u-3,v+2,7],[u+5,v+1,4]]);
   for(let q=0;q<7;q++)o(x+q*2,y-5-(q%3)-q*.6,2,2);
   o(u,v-2,4,4);eye(u+1,v-3,i===18);l(ink,u-3,v+4,u+3,v+3,u+8,v+2);d(gold,u+6,v);
  }
  const m=t+4*s,n=r-3*s,A=w+4*s,B=z-3*s;
  b([[x,y,4],[x+5,y+4,4],[a+3*s,h-2*s,2.5],[m,n,1.6]],pal);
  b([[u-6,v+5,3],[u-4+s*5,(v+z)/2+4,2.8],[A,B,1.7]],pal);
  for(let f=-1;f<=1;f++){
   l(ink,m,n,m-3,n+3+f*2);l(ink,A,B,A+f*3+1,B+4-Math.abs(f));d(fur,m-2,n+2+f*2);d(fur,A+f*2,B+2);
  }
 }
});
// Residual Eel — one continuous figure-eight, rear crossing painted first.
// jaw, crown, throat, rising crossing, tail tip, opening
animal('modelling-2',[
 [6,8,15,30,55,2],[5,7,14,29,54,3],[6,6,13,28,52,4],[7,7,14,29,53,3],
 [6,9,16,30,54,3],[8,11,17,33,51,3],[10,12,16,36,48,2],[11,10,14,38,47,1],
 [10,7,12,37,49,2],[8,5,11,34,52,3],[6,5,12,31,56,4],[5,7,14,29,57,4],
 [8,10,16,31,54,1],[7,7,13,33,52,3],[5,5,11,35,50,5],[4,4,10,36,49,7],
 [5,6,12,34,50,6],[7,10,16,32,53,3],[9,12,18,30,56,1],[7,9,16,29,56,2]
],({band:b,oval:o,eye,l,p,d},[x,y,h,c,t,g])=>{

 // From muzzle through the distant loop, around the left eye, over the
 // crossing and down around the right eye. The near return hides the join.
 b([[x,y,3],[17,y+3,5],[29,h+2,6],[42,17,6],[49,20,6],[52,27,5],[49,34,5],[42,37,5],[c+1,36,5],[22,28,6],[14,25,5],[8,29,5],[7,35,5],[12,41,5],[20,42,5]]);
 b([[20,42,5],[c,34,6],[43,27,6],[51,26,6],[57,29,5],[58,35,5],[54,40,5],[46,42,5],[c+2,40,4],[c-6,43,5],[18,46,6],[14,51,6],[18,56,6],[28,57,5],[40,53,4],[51,49,3],[58,50,2],[60,t,1.5],[56,t+3,.7]]);
 for(const [u,v] of [[15,33],[36,24],[49,34],[32,50]]){
  o(u,v,3,3);l(moon,u-2,v,u-1,v-2,u+1,v-2);d(light,u-1,v-1);
 }
 l(rim,11,26,15,24,20,26);l(moon,23,37,c,31,43,24,50,23,54,24);
 l(gold,29,h-1,36,16,42,15);l(shade,20,y+4,25,h+4,30,h+5);
 l(moon,15,47,22,42,29,39);l(gold,21,54,27,55,32,54);
 b([[x+11,y+3,4],[x+6,y+g+2,2.1],[x-1,y+g,1.5]]);
 b([[x+12,y+2,4],[x+4,y,3],[x-1,y-1,1.8]]);
 eye(x+7,y-1);l(gold,x+9,y-2,x+14,y+1,22,h);l(deep,x,y+1,x+5,y+2);
});
// Arrow Lizard — dorsum ripples into a serrated spear. Opposite diagonal
// limbs catch the body after the nose has moved. Arrow tip, bend, jaw, tongue.
animal('causal-0',[
 [34,6,56,19,49,0],[32,5,55,18,48,3],[30,6,55,17,47,6],[33,7,56,18,49,2],
 [35,9,58,21,49,0],[38,8,59,23,48,0],[40,6,58,21,46,1],[37,5,56,18,47,2],
 [33,6,54,16,49,3],[29,7,52,17,50,1],[28,9,53,19,51,0],[31,10,56,20,50,0],
 [36,8,57,20,51,0],[31,7,55,18,47,3],[26,6,53,16,44,6],[23,5,52,15,43,8],
 [25,6,54,16,45,5],[29,8,57,20,48,2],[36,9,58,22,51,0],[35,7,57,21,50,0]
],({band:b,oval:o,eye,l,p,d},[x,y,u,v,h,t],i,j)=>{
 function leg(a,r,s,z){
  const [m,n]=j<0?[0,0]:[[-5,0],[-2,0],[1,0],[4,0],[5,-2],[2,-4],[-1,-4],[-4,-2]][(j+z)%8];
  const X=a+s*8+m,Y=r+9*s+n;
  b([[a,r,3],[a+6*s+m/2,r+3*s,2.7],[X-2*s,Y-s,1.8],[X,Y,1.4]],s<0?far:skin);
  for(const q of [-1,0,1])l(deep,X,Y,X+q*3,Y+3*s-Math.abs(q));
 }
 leg(19,43,-1,4);leg(33,34,-1,0);
 b([[31,36,5],[43,32,4],[u-4,v+8,3.8],[u,v,3],[u-2,v-6,2.7],[u-8,y+2,2.4],[x+5,y,2]]);
 p(ink,x,y,x+12,y-4,x+10,y,x+13,y+5);p(fur,x+2,y,x+10,y-2,x+8,y,x+10,y+3);
 l(moon,x+3,y,x+9,y-1);l(gold,x+8,y,u-9,y+1,u-3,v-5);
 b([[9,h-2,4],[18,44,6],[26,40,7],[34,35,5]]);
 leg(17,47,1,0);leg(36,36,1,4);
 for(let m=0;m<13;m++){
  const a=13+3*m,r=41-m*1.25;
  p(deep,a,r,a+3,r-4,a+2,r+1);l(gold,a,r,a+2,r-2);
  l(moon,a,r+3,a+2,r+1);
 }
 b([[14,h-3,4],[9,h-2,4],[4,h,2]]);eye(8,h-3);l(ink,3,h+1,11,h);d(gold,5,h-2);
 if(t){l(bronze,5,h+1,3,h+t,1,h+t+1);l(gold,3,h+t,4,h+t+2)}
});
// Knot Ferret — a long rolling lope, the rope crosses over/under the
// shoulders and rump. Snout, withers, hips, tail tip, knot tension.
animal('causal-1',[
 [48,34,27,48,11,0],[50,35,27,46,10,1],[47,34,26,44,9,2],[49,35,26,46,10,1],
 [45,34,30,50,14,2],[48,36,28,52,16,3],[50,37,25,51,13,2],[47,34,23,48,10,1],
 [43,31,25,44,9,0],[41,29,28,42,10,-1],[42,30,31,43,11,-2],[44,32,32,47,12,0],
 [50,36,28,48,13,1],[45,32,27,45,10,2],[40,29,26,42,8,3],[38,28,26,40,7,4],
 [41,30,27,41,9,3],[46,34,29,46,12,1],[51,37,28,50,15,0],[50,36,27,49,13,-1]
],({band:b,oval:o,eye,l,p,d},[h,s,r,x,y,k],i,j)=>{
 b([[42,r,5],[52,r-2,5],[58,r-9,4.5],[56,y+3,4],[x+5,y,3],[x,y+3,1]]);
 l(moon,51,r-6,56,r-10,54,y+3,x+4,y-2,x,y+2);
 function leg(a,v,z,hind,pal){
  const [m,n]=j<0?[0,0]:[[-7,-1],[-4,0],[0,0],[4,0],[7,-2],[4,-6],[0,-7],[-5,-4]][(j+z)%8];
  const X=a+m-(hind?0:6),Y=(hind?49:55)+n-(z%4?4:0);
  b([[a,v,4],[a+(hind?-3:2)+m/2,v+8,3],[X+2,Y-4,2],[X,Y,1.6],[X-3,Y+1,1]],pal);
  l(moon,X-1,Y-1,X-4,Y+1);
 }
 leg(26,s,5,false,far);leg(43,r+3,1,true,far);
 b([[12,h-6,5],[20,s,7],[30,s-6,8],[38,r,8],[43,r+1,6]]);
 leg(20,s,0,false,skin);leg(38,r+4,4,true,skin);
 for(const [a,v,q] of [[20,s,k],[42,r+1,-k]]){
  for(const m of [-1,1]){
   b([[a-6,v-6+m,1.4],[a+q,v,2],[a+5,v+6+m,1.4]],metal);
   b([[a+5,v-6+m,1.6],[a+q,v,2],[a-4,v+7+m,1.7]]);
  }
  if(a===20)l(ink,a+q-3,v+2,a+q-2,v+3,a+q+1,v+4,a+q+3,v+2);
  o(a+q,v,3,3,metal);l(ink,a+q-2,v+1,a+q+1,v-1);
  l(deep,a+q,v,a+q+6,v+11,a+q+4,v+16,a+q+7,v+19);
  p(bronze,a+q+5,v+18,a+q+9,v+20,a+q+7,v+16);
 }
 l(moon,20,s,15,s-9,18,s-16,14,s-20);l(deep,19,s,14,s-9,17,s-16,13,s-20);p(gold,12,s-22,13,s-17,16,s-19);
 l(fur,43,r-1,53,r+3,60,r+4);l(ink,43,r,53,r+4,60,r+5);p(gold,57,r+3,62,r+5,57,r+6);
 b([[16,h-9,5],[10,h-6,5],[5,h,2]]);o(14,h-10,3,3,far);eye(9,h-5,i===18);
 d(ink,3,h);for(const q of [-1,1])l(gold,7,h-1,2,h+2*q);
});
// Twin Newt — two independent cervical arcs. The far head counterbalances
// the nearer head. One broad tapering tail runs under the grounded hind leg.
// left jaw, right jaw, hip roll, tail bend, tail tip, near elbow
animal('causal-2',[
 [9,8,0,42,27,0],[7,10,1,43,24,1],[8,12,0,44,22,2],[10,10,-1,43,25,1],
 [10,8,1,42,25,2],[12,7,2,40,29,3],[13,8,1,38,33,1],[11,10,0,39,35,-1],
 [8,12,-1,42,32,-2],[6,13,-2,45,28,-3],[7,11,-1,46,24,-2],[9,9,0,44,22,0],
 [12,11,2,43,25,2],[8,9,1,45,22,1],[6,7,0,46,19,0],[5,6,-1,47,18,-1],
 [7,7,-1,46,19,-2],[11,9,1,44,24,0],[13,12,2,41,29,2],[11,10,1,42,28,1]
],({band:b,oval:o,eye,l,p,d},[L,R,z,t,x,e],i,j)=>{
 const foot=(a,r,s,q,pal)=>{
  const [m,n]=j<0?[0,0]:[[-4,0],[-2,0],[0,0],[2,0],[4,-1],[2,-3],[0,-4],[-3,-2]][(j+q)%8];
  const u=a+m-5,h=r+n;
  b([[a,23+s,3.5],[a+e+1,28+s,2.7],[u,h,1.5]],pal);
  for(const d of [-1,0,1])l(deep,u,h,u+3*d-1,h+3-Math.abs(d));
 };
 foot(13,33,-2,4,far);foot(52,34,-1,0,far);
 b([[42,22,6],[52,26+z,6],[57,33+z,5],[49,t-3,5],[36,t,5],[19,t+3,4],[13,t+8,3],[15,56,2],[x,60,1]]);
 for(let a=0;a<8;a++)o(20+4*a,t+1-a*.57,1,1,far);
 b([[14,17,5],[22,23+z,6],[32,24+z,6],[41,21,6],[49,16,5]]);
 for(const [u,v,s] of [[8,L,1],[55,R,-1]]){
  b([[u+11*s,21,5],[u+7*s,v+4,5],[u+3*s,v,4],[u-4*s,v+1,3]]);
  eye(u,v-1,i===(s===1?2:17));l(deep,u-6*s,v+2,u+4*s,v+2);l(gold,u+2*s,v-3,u+6*s,v-1);
 }
 for(let a=0;a<9;a++)d(gold,20+a*3,20+z+(a%2));
 foot(23,38,2,0,skin);foot(42,36,1,4,skin);
});
