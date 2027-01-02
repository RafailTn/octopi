import {actor,I,S,D,M,L,H,G,W,B,R,T,A} from './keepers-ink.mjs';
const keeper=(n,poses,draw)=>actor('maths',n,poses,draw);

// Hollow Astronomer. Objective, ocular, cloth point and aperture.
// The altitude bearing stays on the tripod as the sleeve bunches up.
keeper(0,[
 [56,9,34,16,24,2],[57,10,34,15,23,2],[57,11,34,15,22,1],[56,10,34,16,23,2],
 [57,12,34,15,24,1],[57,13,34,14,25,1],[56,10,34,16,26,2],[54,7,35,18,27,3],[53,5,36,19,26,3],[55,7,35,18,25,2],
 [56,9,34,16,24,1],[57,12,34,14,23,2],[57,15,34,13,21,3],[57,16,34,12,20,3]
],({print,l,o,ridge,band,drape,glove,ring},[x,y,a,b,h,r],i)=>{
 print((u,v)=>u<32||v>=25||v>=20&&u<38||v>19&&u>=41&&u<=47);
 const cloth=[0x140f2a,0x2a2340,0x524a62,0x776e81,0xa197a4];
 // The split cuff slides over the robe. The dark inner fold stops at
 // the elbow, leaving the original fabric visible as the hand rises.
 drape(cloth,25,21,3.8,29,h,3.7,a-1,b+3,3,a+1,b,2.1);
 l(cloth[1],26,21,27,h-1,30,h+1,32,h);
 l(cloth[3],25,20,26,h-1,28,h+1);
 l(cloth[3],29,h-1,31,h-2,a-2,b+2);
 l(cloth[4],30,h-2,31,h-3);
 l(cloth[4],a-3,b+3,a-2,b+5,a,b+5);
 l(cloth[1],a-3,b+4,a-2,b+6,a,b+6);
 print((u,v)=>u<27&&v>=16&&v<=24);
 band(I,44,21,2,44,14,3);ridge(a,b,2,44,14,3,x,y,4);
 l(R,a,b+1,44,15,x,y+2);l(H,39,b-2,44,12,x,y-3);
 ring(44,17,3);o(R,44,17,1);
 ring(x,y,5);o(T,x,y,3);o(A,x,y,r);o(W,x-1,y-1,1);
 glove(a+1,b);
 if(i>=10){o(I,28,14,3,4);l(G,28,13,29,13);}
});

// Many-Eyed Sphere. A brass meridian tips through the polar bearings,
// the equatorial ring chases it and the small eyes track a beat late.
keeper(1,[
 [47,33,-2,0,-1],[49,34,-1,-1,-2],[50,35,1,-1,-1],[51,36,2,0,0],
 [53,37,3,1,1],[54,39,4,2,2],[52,38,2,3,3],[47,34,-1,2,3],[42,30,-4,0,0],[44,31,-3,-1,-2],
 [46,32,-1,0,-1],[43,29,0,1,0],[38,27,1,2,1],[37,28,0,2,0]
],({sample,d,l,o,band},[m,y,k,v,t])=>{
 // Wrap the back of the meridian around the sphere. Pick up adjacent
 // engraving in the tracks vacated by BOTH bands of the original globe.
 const brass=0xa98c75,glow=0xefd196;
 l(S,32,3,28,4,23,10,23,53,27,59,32,61);
 for(let j=5;j<=55;j++)for(let x=6;x<59;x++){
   if(((x-32)/26)**2+((j-30)/25)**2>=1)continue;
   const belt=36-Math.round((x-31)**2/230);
   const arc=49-Math.round((j-30)**2/75);
   const a=Math.abs(arc-x)<=1?x+3:x;
   const b=Math.abs(j-belt)<=1?j+(j<belt?-3:3):j;
   const c=sample(a,b)??sample(x,j)??S;
   // Avoid picking up the lamps of a neighbouring socket in a repair.
   d((a!==x||b!==j)&&(c>>16)-(c&255)>28?sample(x-4,33)??S:c,x,j);
 }
 // Keep the bevels and asymmetrical sockets. Light pools on the lower
 // lip, with a much smaller catchlight on the travelling slit.
 for(const [x,b,u,h] of [[19,16,6.6,5.3],[44,19,2.7,2.8],[15,42,2.7,3.2],[44,41,3.7,3.1],[32,25,1.8,1.6],[27,29,1.8,1.8],[34,31,1.8,1.8],[28,49,1.8,1.8]]){
   const f=u>5?k:Math.round(t*u/7),lead=u>5?v:0;
   for(let j=-Math.ceil(h)-1;j<=h+1;j++)for(let i=-Math.ceil(u)-1;i<=u+1;i++){
     const a=i/u,c=(j+i*.38)/h,r=a*a+c*c;
     if(r>1.16)continue;
     const slit=(i+.28*j-f)/Math.max(.5,u*.18),lift=(j-lead*.66)/h;
     const iris=slit*slit+lift*lift*1.35;
     const edge=r-.22*c+.12*a;
     const gold=edge>1.04?0x967154:edge>.81?0xc49461:edge>.57?0xefbc73:edge>.34?0xffdb8b:0xffeaaa;
     d(iris<.85?0x21182c:iris<1.6?0x81503e:gold,x+i,b+j);
   }
   d(0xfff6c6,x+f-1,b-1+Math.round(lead/2));
   if(u>5)l(0xfff0b4,x+2,b+1,x+3,b);
 }
 const orbit=[32,3,Math.round((32+m)/2),5,m-3,10,m,21,m,y,m-2,47,Math.round((m+33)/2),57,36,60,32,61];
 const bandY=Math.round(30+(y-30)*.55);
 const equator=[6,25,3,27,2,bandY,6,bandY+2,16,y,28,y+1,m,y,56,32,60,30,61,28,57,25];
 for(const path of [orbit,equator]){
   band(0x211b33,...path.flatMap((p,i)=>i%2?[p,1]:[p]));
   l(brass,...path);
 }
 l(0xcfaa79,orbit[2],5,m-3,10);l(glow,19,y,24,y+1);
 l(0x78605c,m-2,47,orbit[12],57);
 o(0x251d31,m,y,3);o(0x9b7758,m,y,2);o(glow,m,y,1);d(W,m-1,y-1);
 o(glow,32,3,1);d(B,32,61);
 l(brass,5,bandY-5,5,bandY+4);l(glow,2,bandY,8,bandY);
 o(W,5,bandY,1);
});

// Glacier Sentinel. The two gauntlets lock across the breast one by one.
// Far and near facets are re-cut between shoulder, elbow and knuckles.
keeper(2,[
 [9,40,55,42,17,49],[10,39,54,42,17,49],[11,38,54,41,16,48],[10,40,55,41,16,49],
 [9,42,56,43,17,50],[13,39,56,44,16,50],[20,33,54,43,14,49],[29,29,48,38,14,49],[28,30,36,31,15,48],[17,36,46,37,16,48],
 [11,39,53,40,15,47],[13,36,52,36,13,45],[14,31,51,30,11,43],[15,32,50,31,12,44]
],({print,p,l,d,drape},[a,b,c,e,u,v])=>{
 print((x,y)=>y>=47&&x>=13&&x<=51||x>=20&&x<=44||y<21&&x>14&&x<49);
 const stone=[0x150f26,0x342d49,0x595168,0x7f7686,0xaba0a8];
 // Paint the far hand first. Each set of points follows its own wrist,
 // including the bevel under the near fist when the palms overlap.
 for(const [s,k,x,y] of [[-1,v,c,e],[1,u,a,b]]){
   const h=s>0?22:42,w=s>0?16:18;
   drape(stone,h,w,4.6,h-3*s,w+4,5.1,k,26,5,x,y,3.5);
   print((r,t)=>t<20&&t>7&&(s>0?r>=14&&r<=24:r>=40&&r<=48));
   l(stone[1],h-s,w+1,k-3*s,21,k-2*s,25);
   l(stone[4],h+s,w,k-2*s,21,k-s,24);
   const len=Math.hypot(x-k,y-26),dx=(x-k)/len,dy=(y-26)/len;
   const q=(along,across)=>[k+along*dx-s*across*dy,26+along*dy+s*across*dx];
   // The smaller spurs split off from a shared block of ice. Stagger
   // the fractures so the arm still has mass when viewed end-on.
   drape(stone,...q(-1,1),4.6,...q(len*.43,3.2),3.1,...q(len-2,4.1),2.1,...q(len+2,4.9),.55);
   drape(stone,...q(2,-1),4.1,...q(len*.62,-3.2),2.7,...q(len+1,-3.6),1.6,...q(len+4,-4.2),.6);
   drape(stone,...q(-2,0),3.5,...q(len*.28,.2),4.8,...q(len*.8,.5),3.6,...q(len+2,-.2),2.2,...q(len+7,-1),.55);
   p(stone[1],...q(len*.45,-2),...q(len*.7,-2.6),...q(len+5,-1),...q(len,-1.5));
   l(stone[3],...q(1,2),...q(len*.5,2.6),...q(len*.82,1.5));
   l(stone[2],...q(len*.4,3.5),...q(len*.6,3),...q(len,2));
   l(stone[4],...q(len*.52,1.7),...q(len*.72,1.5),...q(len+1,.2));
   l(stone[3],...q(len*.4,-3),...q(len*.6,-4),...q(len*.88,-4));
   l(stone[2],...q(-1,-2),...q(3,-.4),...q(len*.61,-1.2));
   // Warm light catches the chipped, upward-facing elbow and skips
   // across one broken plane on the outside of the wrist.
   p(stone[2],...q(2,4),...q(-5,4.4),...q(-2,.3),...q(2,-2));
   l(stone[4],...q(-4,4),...q(-2,3),...q(0,1));
   l(0xc69e77,...q(0,3.9),...q(-.6,.6),...q(.4,-2));
   l(0xf7d08c,...q(-1,2),...q(0,.3),...q(1,-1.5));d(0xffedb5,...q(0,1));
   l(0xcab08d,...q(len*.48,4.8),...q(len*.59,4.7));
   d(0xeed6aa,...q(len*.53,4.8));
 }
});

// Blind Surveyor. Left and right compass shoes are set down successively.
// The scarf lifts into the pause between soundings.
keeper(3,[
 [51,39,45,58,4,19],[51,38,45,58,5,17],[52,38,46,58,6,16],[52,39,46,58,6,18],
 [52,38,45,58,7,20],[53,36,45,56,8,21],[54,35,48,54,7,22],[54,38,50,57,5,23],[53,40,50,60,4,22],[52,39,47,59,5,21],
 [51,37,44,57,5,17],[50,36,44,56,4,15],[49,34,43,54,2,13],[49,35,43,55,3,14]
],({print,l,ridge,drape,glove,ring},[x,y,a,b,u,v])=>{
 // The halo's left arc and its small radial spike sit behind the scarf.
 print((h,k)=>!(h>=45&&k>26)&&!(h<26&&k<=21&&k>=13));
 l(0x514b63,23,11,23,14,25,17);
 const wool=[0x19142f,0x37304b,0x524b63,0x6f677a,0x897f8b];
 // The split ends of the scarf curl at different heights. Keep the
 // underside a value darker than the lit crease at the knot.
 const j=Math.round(14+(v-15)*.64);
 drape(wool,29,14,2.7,23,j+1,2.7,19,v,2.3,15,v+2,1.4,u+6,v+3,.6);
 drape(wool,29,13,2.2,24,j,2.8,18,v-2,2.5,u+6,v-1,1.9,u+2,v+2,1,u,v+1,.55);
 l(wool[1],27,14,23,j+1,19,v,17,v);
 l(wool[3],25,j-1,21,v-2,18,v-3);
 l(wool[4],u+5,v-1,u+7,v-2,u+8,v-2);
 l(wool[2],17,v+1,14,v+2,u+6,v+3);
 drape(wool,40,25,3.6,43,y-8,3.1,x-2,y-6,2.2,x,y-5,1.5);
 l(wool[1],41,26,41,y-8,43,y-6);
 l(wool[3],42,y-10,43,y-8,45,y-8);
 l(wool[1],x-3,y-8,x-4,y-5,x-3,y-4);
 l(wool[4],x-2,y-8,x-3,y-6);
 print((h,k)=>h<=40&&k>=20&&k<=28);
 ridge(x,y,2,a,b,1);ridge(x,y,2,59,60,1);
 l(R,x,y-5,x,y);ring(x,y,3);glove(x,y-5);
});

// Bishop. The halo stays vertical. The crescent sinks between the shoulders,
// then the two fingers of the blessing unbend together.
keeper(4,[
 [51,18,10,0,0],[51,17,9,0,-1],[50,17,9,-1,-1],[50,18,11,-1,0],
 [50,19,13,0,1],[48,21,16,1,2],[45,23,20,2,4],[44,24,21,2,5],[46,22,18,1,4],[49,20,14,0,2],
 [52,17,9,1,0],[54,16,8,2,-1],[55,14,6,3,-1],[54,15,7,3,0]
],({print,l,d,band,drape},[x,y,t,a,b])=>{
 // Outline the crescent separately from the one-pixel halo, including
 // the two rows where the tip shares a contour with the rim.
 const face=(u,v)=>v>=2&&v<=15&&u>=(v===2?31:v===3?29:v===4||v>=13?28:27)
   &&u<=(v===9||v===10?41:38);
 print((u,v)=>!face(u,v)&&!(u>46&&v<25));
 const vestment=[0x160f2b,0x302845,0x504764,0x71687b,0x988b97];
 const bone=[0x20172e,0x473b4b,0x705c5a,0x9d8372,0xd1ae80];
 // The neck is behind the moving crescent. Retain the embroidered
 // collar below it and turn a narrow gilt edge over the front fold.
 drape(vestment,31,14,2.4,33,17,3.8,34,19,3.2);
 print((u,v)=>u>=26&&u<=40&&v>=18&&v<=23);
 l(vestment[1],26,18,31,22,34,22,39,18);
 l(0x9f805f,26,17,31,21,34,21,39,17);
 l(0xe1b979,28,18,30,20);d(0xffdf96,33,21);
 print(face,a,b);
 // Let the hanging sleeve gather at the elbow as the wrist descends.
 // The pauldrons sit behind it, and the old wrist leaves no dark cut.
 const j=Math.round(48+(x-50)*.5),k=Math.max(26,y+4);
 drape(vestment,44,23,3.5,j,k,4.7,j+1,k+5,3.2,51,34,1.3);
 drape(vestment,j,k+2,3.8,j+1,k-1,4,x,y+4,3.3,x,y+1,2.4);
 l(vestment[1],j-2,k+4,j-1,k,x-2,y+4);
 l(vestment[3],j+1,k+2,j+2,k-1,x+1,y+4);
 l(vestment[2],j+3,k+1,j+2,k+5,51,34);
 l(0x8e725d,x-2,y+3,x,y+4,x+2,y+3);d(0xe4c084,x-1,y+3);
 // The fingers turn into the palm at the bottom of the blessing.
 const tilt=y>21?-1:0,tip=x+tilt;
 band(vestment[0],x-1,y,1.3,tip-1,t+2,1.2,tip,t,.7);
 band(vestment[1],x+1,y,1,tip+2,t+3,1.1,tip+2,t+1,.7);
 l(bone[3],x-1,y,tip-1,t+2,tip,t);
 l(bone[3],x+1,y,tip+2,t+3,tip+2,t+1);
 d(bone[4],tip-1,t+2);d(bone[4],tip+2,t+1);
 drape(bone,x,y+1,1.9,x,y,2.5,x,y-1,2.1);
 l(bone[3],x-2,y-1,x-1,y,x,y-1);d(bone[4],x-1,y-1);
 l(bone[1],x,y+1,x+1,y,x+1,y-1);
});

// Oracle. The leading vanes close first, pinions trail. The outstretched
// palms remain in front of both wings throughout the fold.
keeper(5,[
 [4,58,59,59,0],[5,57,59,58,0],[6,55,58,57,-1],[6,54,57,56,-1],
 [4,56,59,57,0],[3,58,60,58,1],[7,57,58,59,2],[13,54,54,57,3],[17,51,49,53,2],[10,55,55,56,1],
 [4,57,59,57,-1],[3,53,60,54,-2],[2,48,61,49,-4],[3,49,60,50,-3]
],({print,d,l,p,drape},[a,b,c,e,h])=>{
 const shadow=[0x160f2a,0x302846,0x4d445e,0x655b73,0x827a87];
 const feather=[0x201830,0x413754,0x6a6077,0x93889a,0xb6a9ac];
 const ivory=[0x21182e,0x514050,0x897575,0xc0a88b,0xffdda2];
 for(const [s,u,y] of [[1,a,b],[-1,63-c,e]]){
   // Work from the wing root outwards. A bent leading edge carries
   // the coverts, while the long flight feathers swing in beneath it.
   const X=x=>s===1?x:63-x;
   const top=11+h,tip=Math.round(7+u*.88),bow=Math.round(3+u*.72);
   const bend=Math.round(10+u*.41),mid=29+h;
   p(shadow[1],X(26),21,X(17),top,X(bend),top+6,X(bow),mid,X(tip),y-7,X(22),36+h,X(26),27);
   for(let j=4;j>=0;j--){
     const root=X(bend+j*2),start=19+h+j;
     const arc=X(bow+3*j),end=X(tip+Math.round(j*(3.25-u*.1)));
     const low=y-[0,4,9,15,19][j],k=Math.round((low+mid)/2);
     const shaft=Math.round(arc*.65+end*.35);
     const tones=j<2?feather:shadow;
     drape(tones,root,start,3,arc,mid,3.4,shaft,k,3,end-s,low-4,1.6,end,low,.5);
     l(tones[1],arc+s,mid+1,shaft+s,k,end,low-3);
     l(tones[3],arc-s,mid+2,shaft-s,k,shaft,k+2);
     l(tones[2],end-2*s,low-6,end-s,low-3);
     if(j<2)l(tones[4],shaft-s,k-2,shaft-s,k+1);
   }
   for(let j=2;j>=0;j--){
     const sx=X(17+j),ex=X(bend+j*3),ey=top+10+j*3;
     drape(shadow,sx,top+2,2.7,ex,ey,3.9,ex-s,ey+8-j,1.9,ex,ey+11-j,.6);
     l(shadow[3],ex+s,ey-2,ex,ey,ex-s,ey+4);
     l(shadow[1],ex+s,ey+2,ex,ey+7-j);
   }
   drape(feather,X(25),21,2.9,X(20),top+5,2.6,X(18),top,2.8,
     X(bend),top+5,3.3,X(bow+2),mid-5,3.3,X(bow),mid+3,2.5,X(bow),mid+10,.7);
   l(feather[1],X(17),top+2,X(bend+2),top+7,X(bow+3),mid-4);
   l(feather[4],X(17),top-1,X(bend),top+4,X(bend-1),top+6);
   l(feather[3],X(bow+2),mid-7,X(bow),mid-3,X(bow-1),mid+1);
   d(0xdac6ac,X(17),top);d(0xb9a59b,X(bend-1),top+5);
 }
 print((x,y)=>x>=22&&x<42&&(y<23||x>=25&&x<=38||y>30));
 l(shadow[1],41,13,41,14,40,15);
 // Warm porcelain against the cool pinions. A shaded underside holds
 // the separation between the palms and the wing even at full fold.
 for(const s of [-1,1]){
   const x=32+s*18,y=30+h,elbow=32+s*8;
   drape(feather,32+s*6,20,2.4,elbow,26+h*.4,2.5,elbow+s*3,28+h*.6,2);
   drape(ivory,elbow,26+h*.4,1.8,elbow+s*5,y-1,2,x,y,1.8,x+2*s,y-1,1.1);
   l(ivory[3],elbow,26+h*.4,elbow+s*4,y-2,x,y-1);
   l(ivory[4],elbow+s*2,26+h*.4,elbow+s*4,y-2);
   l(ivory[1],x-s*2,y+1,x,y+2,x+2*s,y+1,x+3*s,y-1);
   l(ivory[3],x-s,y,x+s,y,x+3*s,y-2);
   d(ivory[4],x,y-1);d(ivory[2],x-2*s,y-2);
 }
});

// Prism Wraith. Refract the lower point and split the robes under the eye.
// The small crystals ride three articulated rays around the engraved frame.
keeper(6,[
 [32,48,1,0,2],[33,47,2,-1,2],[35,46,3,-2,1],[34,47,4,-1,2],
 [33,49,5,0,3],[30,51,6,2,3],[27,50,5,3,2],[26,47,3,1,0],[28,45,1,-1,1],[31,46,0,-2,2],
 [33,48,2,0,3],[35,49,4,2,4],[37,50,6,3,5],[36,49,7,2,4]
],({l,p,d,eye,ridge},[x,y,a,b,z])=>{
 // Tethers and robes sit behind the prism, including on its deepest lean.
 const shards=[[32+a,6,32,12],[7,25+b,22,24],[56,25-b,42,24],[49+a,39,36,32],[14-a,38,26,32],[33-b,56,x,y-2]];
 for(const [u,v,h,k] of shards)l(D,u,v,h,k);
 for(let j=0;j<5;j++){
   const h=21+j*5,k=46+(j%3)*5;
   ridge(h,25,4,h+b-2,34,3,h+b,40,3,h-a,k,2,h-a-3,k+5,1);
 }
 const deep=0x392952,shade=0x59417c,violet=0x8263a8,lit=0xb099d3,glint=0xe6d9fc;
 p(deep,14,13,50,13,x,y);
 // The carved eye and its folds turn inside the frame.
 const m=32+Math.round((x-32)*.45), q=Math.round(32+(x-32)*.7),r=y-10;
 l(shade,19,16,22,20,28,17,32,16,38,17,42,20,45,16);
 l(violet,21,21,26,18,32,16,38,18,43,21);
 p(I,21,23,28,18,34,17,39,19,44,23,38,27,32,29,26,27);
 p(violet,23,23,29,21,37,20,42,23,37,26,31,27);
 l(lit,22,23,27,20,32,18,37,19,42,22);
 eye(33,22,5,z,b);
 l(I,23,23,27,25,32,26+Math.max(0,z-3),37,26,42,23);
 l(lit,24,25,28,27,33,28,38,26,41,24);
 if(z>1)d(W,33+b,21);
 l(shade,25,28,30,30,35,30,39,27);
 l(violet,27,30,m,32,36,30);
 l(shade,27,30,m-2,34,q,r);
 l(I,30,32,m+1,34,q+1,r-2);
 l(violet,m-2,33,q-1,r-2);
 // Trace both bevels from the horns all the way to the moving apex.
 // A single span per row keeps the rim intact at the eye and at narrow tips.
 for(let v=10;v<=y;v++){
   const t=(v-10)/(y-10);
   const left=Math.round(11+(x-11)*t),right=Math.round(53+(x-53)*t);
   for(let u=left;u<=right;u++){
     const dl=u-left,dr=right-u,top=v-10-Math.round((21-Math.abs(u-32))/10);
     if(top<0)continue;
     let c;
     if(!top || !dl || !dr)c=I;
     else if(top===1)c=glint;
     else if(top===2)c=lit;
     else if(top===3)c=violet;
     else if(dr===1)c=lit;
     else if(dr<=3)c=violet;
     else if(dr===4)c=shade;
     else if(dl===1)c=violet;
     else if(dl===2)c=shade;
     else if(dl===3 || dr===5 || top===4)c=I;
     if(c!==undefined)d(c,u,v);
   }
 }
 for(const [u,v] of shards){
  p(I,u-3,v,u,v-5,u+2,v,u,v+5);p(M,u-2,v,u,v-4,u+1,v,u,v+3);l(A,u-2,v,u,v-3);l(S,u,v,u,v+3);
 }
});

// The Last Cube. The elbow bears the weight before the wrist lifts.
// Top and side planes exchange area as the palm rolls towards the visitor.
keeper(7,[
 [51,16,44,23,4],[50,17,43,24,4],[49,18,43,25,3],[49,19,43,26,3],
 [48,21,43,27,3],[49,22,44,28,2],[52,20,45,26,3],[55,16,46,24,4],[55,13,46,22,5],[53,14,45,22,4],
 [52,16,45,24,4],[54,15,46,24,5],[56,14,48,23,6],[56,15,48,24,6]
],({print,l,p,drape,sample,d},[x,y,a,b,k])=>{
 print((u,v)=>u<41||v>=36||u<44&&v>=23);
 const silk=[0x130e2d,0x2f2844,0x51485e,0x736b7f,0x938a9a];
 // Carry the stationary mantle behind the sleeve, replacing the old
 // vertical gold cuff with a narrow fold in the same fabric.
 for(let v=30;v<36;v++)d(sample(42,v)??silk[1],44,v);
 const hem=b+6;
 drape(silk,38,19,3.3,a,b,2.9,a,hem-3,2.1,a+1,hem,1);
 l(silk[1],40,20,a-1,b+1,a,hem);
 l(silk[3],39,19,a,b-1,a+1,hem-2);
 drape(silk,a,b,2.8,x-3,y+1,2,x+1,y,1.5,x+5,y-2,1);
 l(0x936c4e,a+1,hem,a+2,b+1,x-3,y+2);
 l(0xe5bd80,a+1,hem-2,a+1,b,x-3,y+1);
 l(silk[4],x-5,y+1,x-3,y+3);
 print((u,v)=>u>=34&&u<=40&&v>=14&&v<=20+(u-38)*.7);
 const t=y-7;
 p(I,x-6,t-3,x,t-6,x+6,t-3,x+6,t+4,x,t+7,x-6,t+4);
 p(M,x-5,t-2,x-k+4,t+1,x-k+4,t+5,x-5,t+3);
 p(D,x-k+4,t+1,x+5,t-2,x+5,t+3,x-k+4,t+5);
 p(W,x-5,t-3,x,t-5,x+5,t-3,x-k+4,t);
 l(L,x-5,t-2,x-k+4,t+1,x+5,t-2);l(G,x-5,t-3,x,t-5);
 l(H,x-3,y,x+1,y-1,x+3,y-2);
});
