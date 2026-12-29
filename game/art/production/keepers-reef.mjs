import {actor,I,S,D,M,L,H,G,W,B,R,T,A} from './keepers-ink.mjs';
const keeper=(n,poses,draw)=>actor('modelling',n,poses,draw);

// Antlered Witness. Palm, raised finger, sleeve drop, antler sweep.
keeper(0,[
 [14,24,8,21,34,0],[14,23,9,20,33,0],[15,22,10,19,33,-1],[15,23,10,20,34,-1],
 [13,25,7,23,36,0],[11,24,6,21,36,0],[12,21,9,16,34,-1],[15,19,15,14,32,-2],[17,20,20,17,31,-1],[16,23,13,20,32,1],
 [14,22,9,18,33,1],[13,20,10,15,32,1],[14,17,13,11,30,2],[15,18,15,12,31,2]
],({print,l,ridge,drape,glove},[x,y,a,b,h,t])=>{
 const horns=(u,v)=>v<=8&&u<48||v<=15&&(u<27||u>=39&&u<47);
 print((u,v)=>!horns(u,v)&&!(u<20&&v<29));
 print(horns,t,0);ridge(31,11,2,28+t,8,1,25+t,8,1);
 const robe=[0x19163a,0x353459,0x525279,0x74759b,0x989ac0];
 // The outer fibre trails the wrist. The inner fold rejoins the long,
 // stationary hem while the hand turns to point.
 drape(robe,21,24,4,18,29,3.8,18,34,2.4,17,38,1.3);
 drape(robe,x+1,y+1,2.8,x+1,h-5,2.6,x-1,h+1,1.4,x-3,h+4,1);
 l(robe[3],x,y+3,x,h-5,x-2,h+2);
 l(robe[2],x-2,h+1,x-4,h+5,x-5,h+5);
 l(robe[4],19,27,17,32,17,36);
 drape(robe,23,22,3.3,18,25,3.4,x,y,2.1);
 l(robe[1],x+1,y+1,x+3,y,x+5,y+2);
 l(robe[4],x+1,y,x+3,y-1);
 print((u,v)=>u>=22&&v>=18&&v<=26);
 ridge(x,y,2,a,b,1);
 ridge(x,y,1,a,b+3,1,a-1,b+2,1);glove(x,y,-1);
});

// Spore Widow. Bell lip and fringe tilt against the opposite wrist.
// The hanging filaments are rooted on the new gill edges in every pose.
keeper(1,[
 [16,8,16,40,0],[15,8,15,39,-1],[14,9,15,38,-1],[15,10,16,39,0],
 [18,9,18,41,1],[20,5,20,42,2],[13,11,14,37,-2],[17,6,16,40,1],[15,10,15,39,-1],[16,9,16,40,0],
 [14,7,14,38,1],[12,6,12,35,2],[10,5,11,32,3],[11,6,12,33,3]
],({print,p,l,o,ridge,drape,eye},[y,b,x,v,k],i)=>{
 print((a,t)=>t>=24&&(a>=26||t>=47&&a>=13)||a>=32&&a<=41&&t>11);
 const stalk=[0x1b1739,0x3a375a,0x53547b,0x6a6b92,0x8889ae];
 const elbow=26+Math.round((v-38)*.36);
 drape(stalk,32,21,2.7,27,elbow,2.3,23,elbow+1,2,x+4,v-8,1.7,x,v,1.2,x+2,v+3,.8);
 l(stalk[3],31,20,28,elbow-2,26,elbow,23,elbow);
 l(stalk[2],x+4,v-8,x+1,v-5,x,v,x+2,v+3);
 l(stalk[1],x+4,v-8,x-2,v-5,x-3,v-1);
 l(stalk[3],x+3,v-8,x-2,v-6,x-3,v-2);
 p(I,15,y,20,y-7,29,3,38,1,46,2,51,b,47,b+5,37,15,25,y+5,16,y+3);
 p(M,16,y,21,y-6,29,4,38,2,45,3,50,b,34,10);
 p(D,16,y,35,9,50,b,47,b+4,36,14,26,y+4,18,y+2);
 for(let j=0;j<=9;j++){
   const a=17+3.5*j,t=Math.round(y+(b-y)*j/10)+1;
   l(S,35,12,a,t+2);l(L,35,11,a-1,t);
   if(j===0||j===2||j===8||j===9)l(D,a,t,a+k,t+5,a+k-1,t+9+j%3);
 }
 for(const [a,t,r] of [[22,y-6,2],[28,4,2],[32,5,3],[40,3,2],[45,b-2,2]]){
   o(S,a,t,r,2);o(M,a,t-1,r,1);l(L,a-1,t-2,a+1,t-2);
 }
 l(L,16,y,32,10,49,b);ridge(36,12,3,37,17,2);
 eye(35,12,1,1);eye(38,12,1,1);
 // Two spores leave the outer gills on the upswing and drift beyond the wrist.
 const spores=[[[48,22],[45,25]],[[51,26],[48,29]],[[55,31],[52,34]]];
 for(const [a,t] of spores[i-6]??[])p(0xd4a15f,a,t,a+1,t,a+1,t+1,a,t+1);
});

// Specimen Keeper. Bring the sealed vial to the mask. The liquid stays
// level while the little curled specimen drifts up and down in the glass.
keeper(2,[
 [50,17,43,24,1,0],[50,16,43,23,1,-1],[49,16,42,23,0,-1],[49,17,42,24,0,0],
 [51,19,44,25,1,1],[53,20,45,26,2,2],[52,17,45,24,2,1],[48,15,44,23,0,-1],[45,16,42,24,-1,-2],[47,18,42,25,0,-1],
 [51,16,44,23,1,0],[53,14,46,22,1,-1],[54,12,47,21,1,-2],[54,13,47,22,0,-1]
],({print,drape,eye,p,l,o,d},[x,y,a,b,k,h])=>{
 print((u,v)=>u<40||v>=29||u<42&&v>24||u<45&&v<14);
 const coat=[0x130f31,0x2e2c51,0x4f4f77,0x7376a0,0x8f93be];
 // The shoulder gives under the load. The cape covers its root, with
 // a short gusset at the elbow and a turned cuff under the glass.
 const rise=Math.round((17-y)/3),reach=Math.round((a-43)/2);
 const ex=a,ey=b+Math.max(0,Math.round((17-y)/4));
 drape(coat,36+reach,18-rise,3.8,39+reach,21-rise,3.4,ex,ey,3.4,
   ex+1,ey+.5,3,x-3,y+3,2.6,x-2,y+1,2.2);
 l(coat[1],ex-4,ey,ex-1,ey+3,ex+1,ey+2);
 l(coat[3],ex-2,ey-1,ex,ey+1,ex+2,ey);
 l(coat[4],x-5,y+3,x-3,y+5,x-1,y+5);
 l(coat[1],x-5,y+4,x-3,y+6,x-2,y+6);
 print((u,v)=>u>=31&&u<=38&&v>=14&&v<=21+(u-36)*.65);
 l(coat[3],36,16,38+reach,18-rise,39+reach,20-rise);
 l(coat[1],35,19,37+reach,21-rise,39+reach,21-rise);
 p(I,x-4,y,x-4,y-10,x+4,y-10,x+4,y,x+2,y+1);
 p(T,x-3,y-1,x-3,y-8,x+3,y-8,x+3,y-1);
 p(D,x-2,y-2,x-2,y-6,x+2,y-6,x+2,y-2);
 l(A,x-3,y-7,x+2,y-7,x+2,y-2);
 l(B,x-3,y-9,x+3,y-9);
 const t=y-4+h;
 o(G,x,t,2,1);l(W,x-1,t,x,t-1,x+1,t,x,t+2,x-2,t+2);
 o(coat[0],x-2,y+1,2.6,2.2);o(coat[2],x-2,y+1,1.8,1.5);
 l(coat[3],x-4,y,x-2,y-1,x-1,y-1);d(H,x-3,y);
 l(coat[4],x-2,y+2,x+1,y+1);l(coat[1],x-3,y+1,x-1,y);
 eye(33,7,2,2,k);
});

// Hollow Elder. The trunk gathers, branches trail and crooked fingers
// rake the current. Rebuild the bark between the fixed roots and crown.
keeper(3,[
 [0,0,51,39,59],[1,0,52,38,60],[2,1,53,37,60],[2,2,54,38,61],
 [1,3,54,40,61],[-1,2,52,41,60],[-4,-1,48,42,57],[-5,-4,45,41,55],[-3,-5,46,39,55],[-1,-3,49,39,57],
 [1,-1,51,37,60],[2,1,52,34,60],[3,2,51,30,59],[3,3,50,31,58]
],({sample,d,drape,l},[t,k,x,y,a])=>{
 // Carry the engraved grain from the anchored roots through the waist
 // into the crown. The far claw stays still as its branch bends.
 const bend=v=>v<20?k:v<31?k+(t-k)*(v-20)/11:v<46?t*(46-v)/15:0;
 for(let v=0;v<64;v++){
   const end=v<23||v>50?64:v<30?36:v<35?38:46;
   const sway=bend(v);
   // Read towards the moving shoulder from the planted claw. Sampling
   // every destination column keeps the fine outer branch continuous.
   for(let u=0;u<64;u++){
     const from=v<21||u>=24+sway?u-sway:u<=12?u:12+(u-12)*12/(12+sway);
     const r=Math.round(from);
     if(r>=end||v<21&&r>52)continue;
     const c=sample(r,v);
     if(c!==null)d(c,u,v);
   }
 }
 const bark=[0x242144,0x3b395f,0x5a5b83,0x7477a1,0x888cb7];
 const shoulder=35+bend(23),joint=40+bend(27),w=y-2,bough=Math.max(26,w-5);
 drape(bark,shoulder-1,22,2.8,shoulder+2,26,2.2,joint+2,28,2.6,x-2,bough,2,x,w,2.5);
 l(bark[3],shoulder-2,21,shoulder+2,25,joint+3,27,x-2,bough);
 l(bark[1],shoulder,23,shoulder+1,27,joint+2,29);
 l(bark[4],x-3,bough-1,x-1,w-3,x-1,w+1);
 l(bark[2],joint+1,26,joint+2,28,joint+4,29);
 // As on the left hand, the outer twig forks back in on itself.
 drape(bark,x,w,2.2,a-2,y,1.8,a,y+3,1.5,a-1,y+8,1,a-3,y+10,.7);
 drape(bark,x,w,1.9,x-3,y,1.5,x-5,y+4,1,x-4,y+6,.6);
 drape(bark,x+1,w,1.9,x+4,y+4,1.4,x+3,y+9,.7);
 l(bark[3],x,w,a-2,y-1,a,y+3,a-1,y+7);
 l(bark[2],a-2,y,a-4,y+3,a-4,y+7,a-6,y+9);
 l(bark[3],x+1,w,x+3,y+3,x+3,y+7);
 l(bark[2],x-1,w,x-3,y,x-5,y+4);
});

// Eyed Moth. Fore and hind wings have independent hinges and pupils.
// Forewings eclipse the upper edge of the hind pair during the fold.
keeper(4,[
 [3,8,11,39,2],[4,7,12,38,2],[5,7,13,37,1],[4,8,13,38,1],
 [3,10,11,40,0],[7,9,12,39,0],[14,6,16,37,1],[19,4,20,35,2],[10,5,17,36,4],[4,7,12,39,3],
 [3,7,10,38,3],[4,5,10,37,4],[6,3,11,34,5],[5,4,10,35,4]
],({print,ridge,l,p,eye},[x,y,a,b,h])=>{
 for(const s of [-1,1]){
  const X=u=>32+s*(u-32),r=X(30),m=X(a),f=X(x);
  p(I,r,17,m+3*s,19,m-3*s,b-7,m,b,m+2*s,b-8,r,26);
  p(M,r,18,m+4*s,20,m-2*s,b-8,m,b-4,m+3*s,b-9,r,24);
  l(S,r,20,m,b-7);l(L,r,22,m-2*s,b-9);
  eye(X(Math.round((a+28)/2)),24,3,Math.max(1,h-1));
  p(I,r,16,f+5*s,y,f,y,f+s,y+8,f+6*s,24,f+12*s,23,r,19);
  p(M,r,17,f+5*s,y+1,f+s,y+1,f+2*s,y+8,f+7*s,23,r,18);
  l(L,r,16,f+4*s,y+2,f+s,y+1);
  for(let j=0;j<4;j++)l(S,r,18,f+(3+j)*s,y+4+j*3);
  eye(X(Math.round((x+25)/2)),Math.round((y+22)/2),4,Math.min(h,3));
 }
 print((u,v)=>v>=42||v>=34&&u>17&&u<47||u>=26&&u<=38||v<14&&u>=18&&u<=46);
 ridge(28,16,2,32,21,3,36,16,2);
});

// Pitcher Bloom. Jaw hinge, upper fang, lower fang and hanging nectar.
// The far teeth sit inside the bowl. They are occluded when it snaps.
keeper(5,[
 [49,8,44,19,16],[49,7,44,20,17],[50,7,45,20,18],[50,8,45,19,19],
 [51,6,44,21,17],[51,5,44,22,16],[50,10,45,17,16],[48,14,47,15,18],[47,13,46,16,19],[48,10,45,18,18],
 [49,6,44,21,15],[50,5,44,22,14],[52,4,45,23,13],[52,5,46,22,15]
],({print,p,l,o,ridge},[x,y,a,b,z])=>{
 print((u,v)=>v>=24||u<=27||u<=35&&v>17);
 ridge(21,34,1,16,41,1,10,43,1,10,48,1);
 ridge(32,27,3,35,21,4,30,13,4);
 p(I,28,13,x-3,y,a,b,35,18);
 for(let j=0;j<6;j++){
  const u=32+3*j,v=Math.round(13+(y-13)*j/5);
  p(L,u,v,u+2,v,u+1,Math.min(v+4,b-1));
  const k=Math.round(17+(b-17)*j/5);
  p(H,u,k,u+2,k,u+1,Math.max(y+1,k-3));
 }
 ridge(30,14,3,35,17,3,a,b,2,a+1,b+2,1);
 p(I,27,14,29,6,35,2,x-4,y-3,x+2,y,x+1,y+5,x-2,y+1,36,11,31,15);
 p(M,28,13,30,7,35,3,x-4,y-2,x+1,y,x,y+2,x-2,y,36,10);
 l(L,30,9,35,4,x-3,y-1);l(D,34,4,37,8,40,7,43,y-1);
 l(I,x+1,y+3,x+1,z);o(B,x+1,z,1,2);o(W,x+1,z,1);
});

// Masked Naturalist. Grip, sample stem, largest cup and tiny side cap.
// The smaller curling stem follows the wrist after the main cap settles.
keeper(6,[
 [47,16,50,6,54,0],[47,15,50,5,54,-1],[46,15,50,5,53,-1],[46,16,50,6,52,0],
 [48,18,53,8,55,1],[49,18,55,9,57,2],[47,16,51,7,56,1],[44,14,49,8,53,-1],[43,15,48,10,53,-2],[45,16,49,8,53,-1],
 [48,15,52,5,56,0],[50,14,55,4,58,-1],[52,12,56,3,58,-2],[52,13,55,4,58,-1]
],({print,l,ridge,o,drape,d},[x,y,a,b,u,h],i)=>{
 print((t,v)=>t<38||v>27||t<44&&v<12);
 const coat=[0x161235,0x302c4d,0x4e4d73,0x676584,0x8b8eb9];
 const j=41+Math.round((x-47)/2),k=24+h;
 drape(coat,35,18,3.3,j-2,k-1,3.3,j,k+1,3.1,x-2,y+3,2.7,x,y,2.1);
 l(coat[1],j-4,k-3,j-2,k+1,j+1,k+3);
 l(coat[4],j-1,k-3,j,k,j+1,k);
 print((t,v)=>t>=30&&t<=36&&v>=13&&v<=21);
 ridge(x-3,y+7,1,x,y,1,a,b,1);
 ridge(x,y-2,1,u,b+2,1);
 l(0x926b49,j,k-2,x-2,y+1);
 l(coat[1],x-4,y+1,x-2,y+4,x+1,y+4);
 l(0xd5b16a,x-3,y+1,x-1,y+3,x+1,y+3);
 const close=i>=7&&i<=9;
 for(const [m,n,r] of [[a,b,5],[u,b+2,3],[x+(close?3:-1),y-(close?3:4),3]]){
   o(I,m,n,r,2);o(B,m,n,r-1,1);l(G,m-r+2,n-1,m,n-2,m+r-2,n-1);
   l(M,m-1,n+1,m+1,n+1);
 }
 o(coat[0],x,y,2.6,2.4);o(0x826453,x,y,1.8,1.6);
 l(0xd4ac70,x-2,y-1,x+1,y-1);d(W,x-1,y-1);
 l(0xdeb66f,x-1,y+1,x+1,y);d(coat[1],x+1,y+1);
});

// Fen Lantern. Open the hinge below the eye first. Then the lure bows
// and its chain carries the heavy brass cage through the low point.
keeper(7,[
 [58,19,51,18,57,10],[57,20,51,19,57,11],[56,20,50,20,56,12],[55,19,50,20,55,12],
 [53,18,49,19,53,11],[51,17,48,17,53,9],[53,15,49,14,56,7],[57,15,51,14,59,6],[59,16,52,15,60,8],[59,18,52,17,59,9],
 [57,18,51,18,55,10],[55,17,50,20,53,12],[53,16,49,22,52,14],[52,17,49,21,52,13]
],({print,ridge,band,o,p,l,eye,ring},[x,y,a,b,m,h],i)=>{
 if(i>=4&&i<=6||i>=11){x++;m++;}
 print((u,v)=>u<=43&&v<11||u<=37||v>=23&&u<54);
 ridge(39,7,2,45,5,2,49,8,1);
 p(I,38,10,48,8,a,b,40,14);
 for(let j=0;j<7;j++){
   const t=40+j*2,k=Math.round(13+(b-13)*j/6);
   p(W,t,9,t+1,8,t+1,Math.min(k,11+j%2));
   p(R,t,k,t+1,k,t,Math.max(9,k-3));
 }
 ridge(37,13,2,43,14,2,a,b,2);ridge(38,9,2,43,6,2,49,8,1);
 eye(41,6,2,2);
 band(I,42,5,1,48,2,1,m-3,3,1,m,h,1,x,y,1);
 l(M,42,5,48,2,m-3,3,m,h,x,y);
 ring(x,y+1,2);
 p(I,x-3,y+4,x,y+2,x+3,y+4,x+3,y+10,x-3,y+10);
 p(R,x-2,y+5,x+2,y+5,x+2,y+9,x-2,y+9);
 o(W,x,y+7,1,2);l(G,x-2,y+4,x+2,y+4);l(I,x-3,y+10,x+3,y+10);
});
