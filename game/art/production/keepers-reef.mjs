import {actor,I,M,G,W,B} from './keepers-ink.mjs';
const keeper=(n,poses,draw)=>actor('modelling',n,poses,draw);
const round=Math.round;

// Antlered Witness. Palm, raised finger, sleeve drop, antler sweep.
keeper(0,[
 [14,24,8,21,34,0],[14,23,9,20,33,0],[15,22,10,19,33,-1],[15,23,10,20,34,-1],
 [13,25,7,23,36,0],[11,24,6,21,36,0],[12,21,9,16,34,-1],[15,19,15,14,32,-2],[17,20,20,17,31,-1],[16,23,13,20,32,1],
 [14,22,9,18,33,1],[13,20,10,15,32,1],[14,17,13,11,30,2],[15,18,15,12,31,2]
],({print,l,d,drape},[x,y,a,b,h,t])=>{
 const horns=(u,v)=>v<=8&&u<48||v<=15&&(u<27||u>=39&&u<47);
 print((u,v)=>!horns(u,v)&&!(u<20&&v<29));
 const robe=[0x19163a,0x353459,0x525279,0x74759b,0x989ac0];
 print(horns,t,0);
 drape(robe,31,10,1.3,28+t,9,1.5,25+t,8,1);
 l(robe[3],27+t,8,29+t,9);d(robe[2],30,10);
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
 // Let the index uncurl from a cupped hand. Keep the knuckle light
 // broken like the fine highlights on the stationary staff hand.
 drape(robe,x+1,y+1,2.1,x-1,y,2.3,a,b,.85);
 drape(robe,x,y+1,1.8,a,b+3,1.2,a-1,b+2,.8);
 l(robe[3],x-1,y-1,a,b);d(robe[4],x-1,y-1);
 l(robe[1],x-2,y+1,x,y+1);d(robe[3],x,y);
});

// Spore Widow. Bell lip and fringe tilt against the opposite wrist.
// The hanging filaments are rooted on the new gill edges in every pose.
keeper(1,[
 [16,8,16,40,0],[15,8,15,39,-1],[14,9,15,38,-1],[15,10,16,39,0],
 [18,9,18,41,1],[20,5,20,42,2],[13,11,14,37,-2],[17,6,16,40,1],[15,10,15,39,-1],[16,9,16,40,0],
 [14,7,14,38,1],[12,6,12,35,2],[10,5,11,32,3],[11,6,12,33,3]
],({print,p,l,d,sample,drape},[y,b,x,v,k],i)=>{
 // Follow the scalloped left edge of the skirt below the free wrist.
 print((a,t)=>t>=47||t>=42&&a>=20||t>=36&&a>=22||t>=31&&a>=25||
   t>=27&&a>=29||t>=17&&a>=32&&a<=42);
 const stalk=[0x1b1739,0x3a375a,0x53547b,0x6a6b92,0x8889ae];
 const elbow=26+Math.round((v-38)*.36);
 drape(stalk,32,21,2.7,27,elbow,2.3,23,elbow+1,2,x+4,v-8,1.7,x,v,1.2,x+2,v+3,.8);
 l(stalk[3],31,20,28,elbow-2,26,elbow,23,elbow);
 l(stalk[2],x+4,v-8,x+1,v-5,x,v,x+2,v+3);
 l(stalk[1],x+4,v-8,x-2,v-5,x-3,v-1);
 l(stalk[3],x+3,v-8,x-2,v-6,x-3,v-2);
 // Tilt the engraved bell around the stalk. Read back through each
 // column so its shaded rim stays solid even on the deepest downbeat.
 const tilt=u=>u<35?(35-u)*(y-16)/20:(u-35)*(b-8)/16;
 for(let u=15;u<=51;u++){
   const end=u<27?21:u>42?15:17;
   for(let j=0;j<=26;j++){
     const t=round(j-tilt(u)*Math.min(1,j/(12+tilt(u))));
     if(t>end)continue;
     const c=sample(u,t);
     if(c!==null)d(c,u,j);
   }
 }
 for(const [u,t,length] of [[16,17,8],[22,20,4],[45,14,6],[48,13,9]]){
   const start=t+round(tilt(u)),tip=u+k;
   l(stalk[1],u,start,tip,start+length-2,tip-1,start+length);
   d(stalk[3],tip,start+length-2);
 }
 d(0xd8b37c,35,13);d(0xd8b37c,38,13);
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
],({print,drape,l,o,d},[x,y,a,b,k,h])=>{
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
 // Carry the original stopper and bevels. A thin meniscus stays level
 // behind the curled specimen, which drifts independently of the lift.
 print((u,v)=>u>=46&&u<=53&&v>=6&&v<=17,x-49,y-17);
 l(0x697b96,x-2,y-8,x+2,y-8);l(0xadc2c6,x-2,y-7,x-2,y-5);
 l(coat[1],x+3,y-7,x+3,y-3);l(coat[2],x-1,y-2,x+1,y-2);
 o(0x575576,x,y-5,1.7,2.6);
 const t=y-5+h;
 l(0xbe905d,x-1,t+1,x+1,t+1,x+1,t-1,x-1,t-1);
 l(0xffda8c,x-1,t,x,t-1,x+1,t);d(W,x-1,t);
 o(coat[0],x-2,y+1,2.6,2.2);o(coat[2],x-2,y+1,1.8,1.5);
 l(coat[3],x-4,y,x-2,y-1,x-1,y-1);d(coat[4],x-3,y);
 l(coat[4],x-2,y+2,x+1,y+1);l(coat[1],x-3,y+1,x-1,y);
 const pupil=33+k;
 l(coat[1],32,6,35,6);l(coat[3],32,7,35,7);
 d(0xf4cb87,pupil,7);d(W,pupil,6);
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
],({print,sample,d,l,o},[x,y,a,b,h])=>{
 // Measure the veins outwards from the thorax. Each wing carries its
 // own engraved scales and ocellus, even when seen almost edge-on.
 const crown=u=>Math.max(7,round(5+(u-3)*.42));
 const seam=u=>Math.min(25,round(25-(u-13)*.36));
 for(const s of [-1,1]){
   const X=u=>s<0?u:63-u;
   function wing(front,tip,dx,dy,ex,ey){
     const scale=(27-dx)/(27-tip);
     for(let u=dx;u<=27;u++){
       const r=round(27-(27-u)/scale);
       const shift=round(dy*(27-r)/(27-tip));
       const top=front?crown(r):seam(r)-2;
       const end=front?seam(r):r<13?38:r<17?36-(r-13):round(33-(r-17)*.4);
       for(let v=top;v<=end;v++){
         const c=sample(X(r),v);
         if(c!==null)d(c,X(u),v+shift);
       }
     }
     if(!front)l(0x454667,X(dx),dy+35,X(dx),dy+38,X(dx+1),dy+40);
     const cx=X(round(27-(27-ex)*scale)),cy=ey+round(dy*(27-ex)/(27-tip));
     const w=Math.max(1,round((front?3:2)*scale)),open=Math.min(w,round(h*.6));
     o(0x36365a,cx,cy,w+1,2);
     if(open){
       o(h>2?0xe9b86f:0xbca68c,cx,cy,w,open);
       l(0x282442,cx,cy-open,cx,cy+open);
       d(h>2?W:0xe4cf9f,cx-1,cy);
     }
     l(0x898cba,cx-w,cy-1,cx-1,cy-open-1,cx+w-1,cy-open);
   }
   wing(false,10,a,b-39,19,25);
   wing(true,3,x,y-7,13,15);
 }
 print((u,v)=>{
   const r=Math.min(u,63-u);
   return r>=27||v>=42||r>=20&&v>=32||r>=17&&v>=36||r>=15&&v<crown(r);
 });
});

// Pitcher Bloom. Jaw hinge, upper fang, lower fang and hanging nectar.
// The far teeth sit inside the bowl. They are occluded when it snaps.
keeper(5,[
 [49,8,44,19,16],[49,7,44,20,17],[50,7,45,20,18],[50,8,45,19,19],
 [51,6,44,21,17],[51,5,44,22,16],[50,10,45,17,16],[48,14,47,15,18],[47,13,46,16,19],[48,10,45,18,18],
 [49,6,44,21,15],[50,5,44,22,14],[52,4,45,23,13],[52,5,46,22,15]
],({print,p,l,d,drape,sample},[x,y,a,b,z])=>{
 print((u,v)=>v>=24||u<=27||u<=35&&v>17);
 const leaf=[0x14102b,0x353557,0x5d6084,0x8284af,0xa0a5cc];
 l(leaf[1],17,37,14,40,12,42);d(leaf[3],15,39);
 drape(leaf,32,25,3,34,20,3.8,30,13,3.7);
 // A continuous throat behind both moving lips. The tooth roots follow
 // the contour of each gum, disappearing into the folds at contact.
 const roof=u=>round(12+(y-12)*(u-29)/(x-29)-3*Math.sin(Math.PI*(u-29)/(x-29)));
 const lip=u=>round(14+(b-14)*(u-30)/(a-30));
 for(let u=29;u<=a;u++){
   const v=roof(u),k=lip(u),open=Math.max(0,k-v-4);
   const reach=round(open*Math.min(1,Math.max(0,(a-u)/6))**2/2);
   l(leaf[0],u,v-1,u,v+2+reach);l(0x27233f,u,k-2-reach,u,k);
   if(u<a-2)l(0x302a4b,u,v,u,v+1);
 }
 for(let j=0;j<5;j++){
   const u=round(34+j*(a-35)/4),v=roof(u),k=lip(u);
   if(k-v<4)continue;
   l(0x8789a5,u,v-1,u,v+2+j%2);d(0x5f5e84,u+1,v+1);
   if(k-v>6)l(0xb9b4b1,u,k-1,u,k-3-j%2);
 }
 drape(leaf,29,13,2.3,34,lip(34),2.6,a-3,lip(a-3),2.2,a,b,1.8,a+1,b+2,.9);
 l(leaf[3],32,lip(32)-1,37,lip(37)-1);d(leaf[4],39,lip(39));
 // Curve the upper petal over the hinge without flattening the veins.
 for(let u=28;u<=x;u++){
   const src=round(28+23*(u-28)/(x-28));
   const end=round(12-4*(src-28)/23-3*Math.sin(Math.PI*(src-28)/23));
   const rim=roof(u);
   for(let v=0;v<=end;v++){
     const c=sample(src,v);
     if(c!==null)d(c,u,Math.max(1,rim-end+v));
   }
   d(leaf[2],u,rim);
 }
 drape(leaf,x-2,y-1,1.5,x,y,1.3,x+1,y+3,.7);
 l(leaf[1],x+1,y+2,x+1,z);
 p(0x9a785c,x+1,z-2,x+2,z,x+1,z+1,x,z);d(0xfad68e,x+1,z);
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
],({print,drape,d,l},[x,y,a,b,m,h],i)=>{
 if(i>=4&&i<=6||i>=11){x+=2;m++;}
 print((u,v)=>u<=37||v>=23&&u<54);
 const bone=[0x1b1837,0x343150,0x535377,0x78799c,0x9898ae];
 const jaw=u=>round(13+(b-13)*(u-38)/(a-38));
 for(let u=38;u<=a-1;u++){
   const k=jaw(u),reach=round(Math.max(0,k-13)*Math.min(1,(a-u)/5)**2/2);
   l(bone[0],u,8,u,11+reach);l(0x30263a,u,k-2-reach,u,k);
 }
 // Stagger the short upper teeth and the lower fangs. The last fang
 // sits inboard of the chin, clear of the chain on the backswing.
 for(let u=41;u<=a-2;u+=2){
   const k=jaw(u);
   l(0xb69370,u,9,u,11+u%3);d(0xdac18e,u,11+u%3);
   if(k>15)l(0x94735e,u+1,k-1,u+1,k-3-u%2);
 }
 drape(bone,37,13,2.2,42,jaw(42),2.4,a-2,jaw(a-2),2.2,a,b,1.4);
 l(0x90725f,43,jaw(43)-1,a-2,jaw(a-2)-1);
 d(0xba9569,a-2,jaw(a-2)-1);
 print((u,v)=>u>=37&&(u<=43&&v<=12||u<=51&&v>=5&&v<=10));
 // A fine bowed lure carries a fluted brass cage. Preserve the dark
 // bars and confine the hottest light to the flame behind them.
 drape(bone,42,5,1.1,48,2,1.15,m-3,3,1,m,h,.9,x,y+2,.85);
 l(bone[2],43,4,48,2,m-3,3,m,h,x,y+2);
 l(0xba8d62,40,5,42,6);d(W,41,5);d(0xdeb675,42,5);
 print((u,v)=>u>=56&&v>=21&&v<=29,x-59,y-19);
 d(0xd5a767,x,y+2);l(0xd79853,x,y+5,x,y+8);
 d(W,x,y+6);d(0xe4b16a,x-2,y+7);d(0xc39660,x+2,y+7);
});
