import {actor,I,S,M,L,G,W,B,R,T} from './keepers-ink.mjs';
const keeper=(n,poses,draw)=>actor('causal',n,poses,draw);

// Brass Engineer. Grip, heel, elbow, jaw offset, lean and dip. The far
// shoulder is behind the coat. Keep the near arm on the engraved plate.
keeper(0,[
 [48,18,46,26,42,22,1,0,0],[47,18,44,26,42,22,0,0,0],[46,17,42,25,41,22,0,0,0],[47,18,44,26,42,23,1,0,0],
 [49,19,48,27,43,24,1,1,0],[50,19,50,27,44,24,2,1,1],[47,18,44,26,43,24,2,1,1],[43,15,37,21,41,22,1,0,0],[41,13,34,17,40,21,0,0,0],[45,17,40,24,41,22,0,0,0],
 [49,18,47,26,43,22,0,0,0],[51,18,52,26,44,22,1,1,0],[54,17,58,24,46,21,2,2,0],[53,18,56,25,46,22,2,2,0]
],({print,band,l,p,d,o},[x,y,a,b,u,v,t,lean,dip])=>{
 // Match the warm ink, half-tones and worn edges of the other sleeve.
 const shade=0x392c44,fold=0x594759,coat=0x79636e,edge=0x987d82;
 const sx=37+lean,sy=14+dip;
 band(I,sx,sy,3,u,v,3,x,y,2);
 band(shade,sx,sy,2,u,v,2,x,y,1);
 band(fold,sx,sy,2,u,v-1,2);
 l(coat,sx+2,sy+1,u+1,v-2,u-1,v-2);
 l(shade,u-2,v-3,u,v-4,u+1,v-4);
 l(coat,u-2,v-4,u-1,v-4);d(edge,u-1,v-4);
 // Taper the weight shift through the straps to the fixed belt. Keep
 // the engraved edge of the waist behind the elbow on the return.
 print((h,k)=>k>=26&&(h<42||k>29));
 print((h,k)=>k>=20&&k<26&&h<(k<24?40:42),Math.min(lean,1));
 print((h,k)=>k<20&&h<40,lean,dip);
 l(shade,38+lean,15+dip,39+lean,18+dip,39+Math.min(lean,1),21);
 // The forearm folds forward over the seam as the spanner comes back.
 band(fold,u,v,2,x,y,1);
 l(coat,u,v-1,x,y-1);l(coat,u,v,x-1,y);
 l(edge,u+1,v-1,u+2,v-2);d(shade,u-1,v+1);d(fold,u+1,v);
 const cx=Math.round((u+2*x)/3),cy=Math.round((v+2*y)/3);
 l(shade,cx-1,cy-1,cx+1,cy+1);d(edge,cx-1,cy-1);
 // Cold shadow under the forging, warm reflected light on the bevel.
 // The two worn patches on the shaft travel with the grip and heel.
 const deep=0x302339,steel=0x584354,patina=0x816270,brass=0xb48b79,
       glint=0xdeb586,shine=0xffdfa0;
 band(I,a,b,1.5,x,y,2,50,10,2);
 band(steel,a,b,.5,x,y,1,50,10,1);
 l(patina,a,b,x,y,50,10);
 l(brass,a,b,(a+x)/2,(b+y)/2);d(glint,(3*a+x)/4,(3*b+y)/4);
 l(brass,(x+50)/2,(y+10)/2,50,10);
 // The nut stays put as the jaws turn around it. Leave a dark line
 // between the inner faces and the little bright facet on the nut.
 o(I,50,9,4);o(deep,50,9,3);
 p(deep,45+t,9,47+t,5,50+t,4,48+t,8,52+t,10,55+t,7,54+t,12,50+t,14);
 p(patina,46+t,9,48+t,5,49+t,5,48+t,9,52+t,11,54+t,9,53+t,12,50+t,13);
 l(steel,47+t,9,50+t,12,53+t,12);l(I,49+t,8,52+t,9,53+t,8);
 l(brass,46+t,9,48+t,6,49+t,5);l(glint,47+t,7,48+t,5);
 d(shine,49+t,5);d(glint,46+t,9);d(steel,49+t,6);
 l(brass,47+t,10,49+t,11);l(brass,52+t,11,54+t,9);
 d(glint,54+t,8);d(glint,48+t,10);d(patina,50+t,13);
 d(I,49,7);d(shine,50,7);d(G,51,7);d(R,51,8);d(B,52,8);
 // A rolled cuff and gloved fingers wrap over the near side of the haft.
 o(I,x,y,3);o(fold,x,y,2);l(fold,cx,cy,x-1,y+1);
 l(coat,x-2,y,x-1,y-1,x+1,y-1);l(edge,x-1,y-1,x,y-2);
 l(shade,x-1,y,x+1,y);l(coat,x-1,y+1,x+1,y+1);
 d(edge,x+1,y-1);d(fold,x-2,y+2);
 o(steel,a,b,1);d(glint,a-1,b);d(shine,a,b-1);d(brass,a,b);
});

// Walking Clock. Wind at the little side wheel. The pendulum runs on
// until it meets the stop. Independent hands cross on the final lift.
keeper(1,[
 [33,52,25,18,40,19,2],[36,51,25,17,41,20,1],[39,50,26,17,41,20,0],[38,51,26,17,42,21,-1],
 [34,52,27,16,42,22,-2],[30,52,28,16,42,23,-3],[26,50,29,15,42,24,-2],[24,49,28,16,41,25,-1],[26,50,26,17,41,23,0],[29,51,25,18,40,20,1],
 [33,51,27,16,39,18,0],[35,49,29,15,37,16,-1],[34,47,31,15,34,15,-2],[33,46,31,15,35,15,-1]
],({print,l,d,o,band,ring},[x,y,a,b,u,v,t])=>{
 print((h,k)=>h<29||h>36||k<40);
 // A tarnished bezel casts a crescent of shade onto the enamel. Keep
 // the reflection fixed under the hands as they sweep across the dial.
 const enamel=[0x4c3546,0x76505a,0x9d7062,0xbc8e71,0xd4a978,0xe8c384,0xf5d697,0xffe6aa];
 for(let j=-11;j<=11;j++)for(let i=-11;i<=11;i++){
   const r=Math.hypot(i,j);
   if(r>10.9)continue;
   const light=6.2-(i+j)*.12-Math.max(0,r-7)*1.6;
   const stipple=((i*3+j*5+80)%7-3)*.14;
   d(enamel[Math.max(0,Math.min(7,Math.round(light+stipple)))],32+i,26+j);
 }
 l(0xc69b7a,22,23,24,19,27,17);l(0xdda978,35,36,39,34,41,32);
 l(0xffedb5,25,24,26,21,28,20);d(0xffedb5,29,19);
 for(const [h,k] of [[32,16],[37,18],[40,21],[42,26],[40,31],[37,34],[32,36],[27,34],[24,31],[22,26],[24,21],[27,18]]){
   l(0x69414a,h,k,Math.round((h*4+32)/5),Math.round((k*4+26)/5));
 }
 band(0x38263a,a,b,.65,32,26,1,u,v,.65);l(0x75505a,32,26,u,v);
 o(0x352336,32,26,2);o(0xac7156,32,26,1);d(0xffdfa1,31,25);
 band(I,32,38,1.5,x,y,1.5);l(R,32,39,x,y);ring(x,y,3);o(W,x,y,1);
 ring(46,19,4);l(G,46+t,16,46,19,46-t,22);l(L,43,19-t,49,19+t);
});

// Iron Raven. Alula and pinions part around the toothed shoulder.
// The outer primaries lag behind the lift of the wrist.
keeper(2,[
 [36,11,57,3,54,30,1],[37,10,58,2,55,29,1],[38,10,59,2,57,28,0],[38,11,59,3,57,29,1],
 [37,13,58,6,56,33,1],[35,15,57,10,54,38,1],[34,12,56,8,56,35,2],[33,8,53,2,58,27,2],[35,7,55,2,58,22,1],[36,9,57,2,56,25,1],
 [36,12,57,4,54,32,2],[34,15,56,9,53,37,3],[32,17,52,15,49,42,4],[33,16,53,14,50,41,3]
],({print,l,p,d,drape},[x,y,a,b,u,v,h])=>{
 const iron=[0x181228,0x4b3949,0x806472,0xa48483,0xcba592];
 const back=[0x150f26,0x362639,0x705461,0x92737b,0xb99588];
 // The last three feathers tuck back toward the flank. Their tips lag
 // behind the wrist, while the leading edge rides the raised knuckle.
 const sweep=[0,3,3,2,1,-2,-7,-12,-18];
 const trail=[0,1,3,5,7,9,10,10,9];
 for(let j=8;j>=0;j--){
   const f=Math.round(a+(u-a)*j/8)+sweep[j];
   const k=Math.round(b+(v-b)*j/8)+trail[j];
   const r=x-Math.round(j*1.25),t=y+2*j;
   const m=Math.round((r+f)/2),n=Math.round((t+k)/2)-1;
   const tones=j%3===2?back:iron;
   const tipY=Math.round(k+(n-k)*.25);
   drape(tones,r,t,3.8,m,n,j===0?2.3:3.5,f-3,tipY,2.1,f,k,.7);
   l(tones[3],m-3,n-1,m,n-1,m+2,n);
   d(tones[4],m+1,n-1);d(tones[2],f-2,tipY);
 }
 // Retain the breast and engraved shoulder. The wrist bearing travels
 // as a solid part, recessed into the coverts above the flight feathers.
 drape(back,23,27,5,x-6,y+5,5,x,y,5);
 drape(iron,22,24,2.4,x-6,y-1,3.4,x+2,y-3,2.4);
 print((r,t)=>r<21||t>32&&r<26+(t-32)*.68||r<30&&t>23||Math.hypot(r-24,t-28)<6);
 print((r,t)=>Math.hypot(r-35,t-15)<5.4,x-35,y-15);
 l(iron[4],x-3,y-2,x-1,y-3,x+1,y-3);d(0xe2b480,x-1,y-3);
 d(iron[1],x,y+1);d(0xc39772,x,y);
 p(I,10,20,3,24+h,9,23+h,13,21);l(iron[3],5,23+h,11,21);
});

// Warm shadow, leather, worn cloth and rim light from the Keys engravings.
const leather=[0x1d152b,0x423045,0x715863,0x9b7f81,0xcfac99];
const steel=[0x181329,0x3d2c43,0x715364,0xad8a8b,0xe5c19d];
const wool=[0x1b152d,0x423349,0x685363,0x896e7a,0xb99791];

// The fingers close over a tool, leaving its dark edge visible in the palm.
function gauntlet({l,d,o},x,y,side=1){
 const [ink,shade,hide,fold,edge]=leather;
 o(ink,x,y,3);o(shade,x,y,2);
 l(fold,x-2*side,y-1,x,y-2,x+side,y-1);
 l(hide,x-2*side,y,x+side,y-1,x+side,y+1);
 l(ink,x-side,y,x+side,y);d(edge,x-side,y-1);
 l(fold,x-side,y+1,x+side,y+1);d(hide,x,y+2);
}

// Pendulum Headsman. Shoulder, gripping fist, haft endpoints and watch.
// The watch keeps moving after the blade reaches the top of its arc.
keeper(3,[
 [18,5,9,2,54,17,25,44],[18,6,9,3,55,18,24,44],[19,7,10,4,55,19,23,44],[19,6,10,3,55,18,22,43],
 [19,8,10,4,53,23,23,44],[18,10,10,5,50,28,25,44],[17,9,9,5,51,26,27,44],[17,6,8,4,55,16,29,43],[18,5,8,4,56,14,28,44],[18,5,9,3,55,15,26,44],
 [17,6,8,3,54,19,24,44],[16,8,7,4,51,23,23,44],[15,11,7,6,48,28,22,43],[15,10,7,5,49,27,23,43]
],(pen,[x,y,a,b,u,v,m,n])=>{
 const {print,l,d,ring,drape,o}=pen;
 // Restore the original robe, including the folds behind the watch.
 print((r,t)=>t>=32||t>=19&&r<=Math.min(40,t+10)||t>=15&&r<20);
 const elbow=13+Math.round((x-15)*.6),bend=15+Math.round((y-5)*.62);
 drape(wool,21,22,4,elbow,bend,3.7,x-2,y+5,3.3,x,y,2.1);
 l(wool[1],elbow-2,bend-2,elbow+1,bend,elbow+3,bend-1);
 l(wool[3],elbow-1,bend-3,elbow+1,bend-1,elbow+2,bend-2);
 l(wool[1],elbow+1,bend+1,elbow-3,bend+6,elbow-4,bend+12);
 l(wool[3],elbow,bend+1,elbow-4,bend+6);
 l(wool[2],elbow-1,bend-1,elbow-6,bend+3);
 drape(leather,a,b,1.5,x,y,1.8,u,v,1.9);
 // Preserve both cutting edges from the original axe. Its haft passes
 // behind the hood, where the original narrow eye openings stay visible.
 print((r,t)=>r>=40&&t<=29&&(t>=19||r>=46),u-54,v-16);
 print((r,t)=>r>=20&&r<=29&&t>=10&&t<=24&&r>=25-Math.floor((t-10)*.39));
 l(wool[0],25,16,24,19);l(wool[0],27,16,27,18);
 d(wool[4],25,17);d(wool[4],27,17);
 gauntlet(pen,x,y);o(B,a,b,1);
 l(wool[1],24,33,25,39,25,44);l(wool[2],25,34,26,40,26,44);
 l(I,25,27,m,n);l(R,26,27,m+1,n);ring(m,n,3);o(G,m,n,1);
});

// Stringless Puppet. Reach with the socket first. The severed line hangs
// from the elbow and responds a beat later than the hand.
keeper(4,[
 [47,19,51,8,59,3,47],[46,19,50,8,58,4,47],[45,18,49,8,56,4,46],[46,18,50,7,57,3,45],
 [47,21,53,11,60,8,45],[49,22,55,13,61,11,48],[48,19,54,9,61,5,50],[46,16,50,5,57,2,50],[44,15,47,5,51,2,48],[45,17,49,6,55,3,46],
 [47,18,52,7,60,5,47],[49,18,55,8,60,7,48],[50,19,57,11,60,10,50],[49,19,56,10,60,8,51]
],({print,l,d,o,drape},[x,y,u,v,a,b,h])=>{
 print((r,t)=>(r<37||t>34||t>25&&r<43)&&!(r>48&&t>=59)&&!(r>=19&&r<24&&t>=62));
 // Warm painted wood, sampled from the arm braced on the floor. A
 // narrow dark socket separates the two turned, tapered sections.
 const ivory=[0x180f2a,0x443347,0x816972,0xb89994,0xd3b299];
 const [ink,shade,half,light,edge]=ivory;
 l(ink,x,y,x-1,y+5,h+1,y+9,h,y+14);l(half,x,y+2,x,y+5,h,y+9);
 d(half,h,y+13);d(shade,h-1,y+14);
 const m=Math.round((37+x)/2),n=Math.round((20+y)/2);
 const f=Math.round((2*x+u)/3),g=Math.round((2*y+v)/3);
 drape(ivory,36,20,2.7,m,n,2.6,x,y,1.8);
 drape(ivory,x,y,1.9,f,g,2.7,u,v,1.45);
 l(light,m-1,n-1,m+1,n-1);d(edge,m,n-1);
 l(light,f-1,g+1,f,g-1);d(edge,f,g-1);
 for(const [j,k] of [[37,20],[x,y]]){
   o(ink,j,k,2);o(shade,j,k,1);l(half,j-1,k,j,k-1,j+1,k-1);
   d(0xcea581,j,k-1);d(0x916d62,j,k);
 }
 // The palm rolls forward. Stagger the middle and curled fingers so
 // the reach still has negative space when the wrist folds back.
 const knuckle=Math.min(a-2,u+4);
 drape(ivory,u,v,1.35,knuckle,v-2,2.25);
 l(shade,u-1,v,u,v+1);d(light,u+1,v-1);
 l(ink,knuckle-1,v-3,a-2,b-1,a,b,a+1,b+1);
 l(half,knuckle-1,v-3,a-2,b-1,a,b);d(light,a-2,b-1);
 l(ink,knuckle,v-2,a,b+2,a+1,b+3);
 l(half,knuckle,v-2,a-1,b+2,a,b+2);
 l(shade,knuckle,v-1,a-2,b+4,a-1,b+5);
 l(half,knuckle,v-1,a-2,b+3);
 l(shade,u+1,v,u+3,v+1,u+3,v+3);d(half,u+2,v+1);
});

// Cinder Smith. The haft passes behind the visor. The free forearm
// counterbalances the hammer, then settles against the belt.
keeper(5,[
 [19,12,11,14,49,8,45,34],[19,13,11,15,49,9,46,34],[20,14,12,16,50,9,47,33],[20,13,12,15,50,8,47,34],
 [20,15,12,17,51,10,46,35],[19,17,11,18,50,13,45,36],[17,14,9,17,48,9,44,34],[16,10,8,11,47,7,42,32],[17,9,9,9,48,7,43,31],[18,11,10,12,49,8,44,32],
 [19,12,11,13,49,9,46,33],[18,11,10,11,48,8,48,31],[16,10,8,10,47,8,50,28],[17,10,9,11,48,7,50,29]
],(pen,[x,y,a,b,u,v,m,n])=>{
 const {print,l,p,d,drape}=pen;
 // Keep the entire apron and both feet, cutting only around the old fist.
 print((r,t)=>t>=38 || t>=24&&r<=41 || t>=17&&r>=22&&r<40);
 // Worn hammer head and the haft behind the visor.
 drape(leather,a,b,1.8,x,y,2,u-3,v,1.8);
 print((r,t)=>r>=42&&t<17&&(r>=45||t<=7),u-49,v-6);
 l(steel[1],u-5,v-1,u-4,v+5,u-2,v+7);
 l(steel[3],u-4,v-1,u-3,v+4,u-2,v+5);
 l(steel[1],u+1,v-4,u+2,v+3,u+1,v+7);
 l(steel[4],u+2,v-3,u+3,v+2);d(steel[4],u+2,v+5);
 // The hammer grip compresses into a crooked, foreshortened elbow.
 const ex=x-1,ey=20+Math.round((y-12)*.45);
 drape(leather,25,16,4,ex,ey,3.8,x-1,y+3,3.1,x,y,2.4);
 l(steel[1],ex-3,ey-2,ex,ey-1,ex+3,ey-3);
 l(steel[3],ex-2,ey-3,ex,ey-2,ex+2,ey-3);
 d(steel[4],ex-1,ey-3);
 // The far arm rotates under the bell of the shoulder plate. The elbow
 // leads the return instead of staying nailed to the belt.
 const h=45+Math.round((m-45)*.38),k=25+Math.round((n-34)*.48);
 drape(leather,41,17,4.2,h,k,3.8,m,n,2.5);
 l(steel[1],h-3,k+1,h,k,h+3,k-1);
 l(steel[3],h-3,k,h,k-1,h+3,k-2);d(steel[4],h-1,k-1);
 l(leather[1],h-2,k+2,m-2,n-2);l(leather[3],h,k+1,m,n-3);
 print((r,t)=>r>=24&&r<40&&t<=20 || r>=38&&r<=48&&t>=10&&t<=20&&r<=35+t*.7);
 p(I,33,4,38,3,38,9,34,10);l(G,35,5,35,8);l(W,37,4,37,8);
 gauntlet(pen,x,y);gauntlet(pen,m,n,-1);
});

// Broken Lancer. The point and pennant respond to a sagging grip. The
// lower ferrule is planted. Armoured plates close under the visor.
keeper(6,[
 [0,0,47,40,60,2,32,41],[0,1,47,41,60,2,32,42],[-1,2,46,42,59,2,31,43],[-1,1,46,41,59,2,31,42],
 [1,2,47,42,59,2,33,43],[2,4,46,44,57,2,34,45],[3,6,45,46,55,3,35,47],[3,7,45,47,54,4,35,48],[2,5,46,45,56,3,34,46],[1,2,47,42,58,2,33,43],
 [0,-1,48,39,60,2,32,40],[-1,-2,49,38,61,2,31,38],[-2,-2,50,37,61,2,30,36],[-2,-2,50,38,61,2,30,37]
],(pen,[a,b,x,y,u,v,m,n])=>{
 const {print,drape,ridge,l,p,d}=pen;
 // The original boot, knee, thigh and skirt are one continuous piece.
 // Peel off the lance diagonally, clear the gauntlet over the thigh,
 // and keep the shaded underside of the raised knee behind it.
 const helm=(r,t)=>r>=34&&r<49&&t<21&&r>=39-Math.floor(t/3);
 print((r,t)=>!helm(r,t)&&(t<23?r<46:
   t>=60?r<50:t>=43?r<43-Math.floor((t-43)*.19):
   r<=(t<31?36:Math.min(41,33+Math.floor((t-28)*.55)))));
 // Mail at the neck remains covered in the lifted and bowed poses.
 drape(steel,30,16,4.5,35,17,4,38+a,18+b,3.5);
 drape(leather,38,22,3.6,40+Math.round(a*.65),y-9,3.1,x,y,2.2);
 l(steel[3],40+a,y-8,x-1,y-2);
 l(steel[1],39+a,y-6,43+a,y-9);d(steel[4],40+a,y-6);
 ridge(41,61,1.5,x,y,1.5,u-4,v+12,1.5);
 p(I,u-7,v+14,u,v-1,u,v+10,u-3,v+8,u-4,v+14);
 l(L,u-5,v+11,u-1,v+2,u-2,v+8);
 ridge(u-5,v+13,1,u-4,v+17,1,u-1,v+22,1);
 l(M,u-6,v+13,u-9,v+17,u-8,v+24);
 gauntlet(pen,x,y,-1);
 print(helm,a,b);
 // One overlapping vambrace and a raised brass bevel at each elbow.
 const h=27+Math.round((m-30)*.55),k=n-10;
 drape(steel,26,20,3.8,h,k,3.4,m,n-2,2.8,m,n,2);
 l(steel[1],h-3,k,h,k+2,h+3,k);l(steel[3],h-3,k-1,h,k+1,h+2,k-1);
 d(steel[4],h-1,k);l(steel[3],h,k+3,m-1,n-3);l(steel[1],h+2,k+2,m+2,n-2);
 print((r,t)=>r>=20&&r<=32&&t>=13&&t<=21);
 gauntlet(pen,m,n);
});

// Last Watchmaker. The dial in the upper frame turns while the glass
// remains upright. Both wrists bear on the base rail independently.
keeper(7,[
 [47,18,38,23,0,2],[47,17,38,22,1,2],[48,17,39,22,2,1],[48,18,39,23,2,0],
 [49,20,40,24,2,-1],[50,21,41,25,1,-2],[51,19,41,24,0,-2],[50,16,40,22,-1,-2],[48,15,39,21,-2,-1],[47,17,38,22,-1,1],
 [48,17,39,22,1,1],[50,16,41,21,2,0],[52,15,42,20,2,-1],[52,16,42,21,1,-1]
],(pen,[x,y,a,b,u,v])=>{
 const {print,l,p,ridge,d,drape,o}=pen;
 // A dark far sleeve begins behind the mantle and supports the right
 // corner of the glass. The coat is complete down to the belt.
 const ex=a+4,ey=b+3;
 drape([I,0x35283e,0x514053,0x705568,0x9c7980],34,17,4,ex,ey,3.2,x+4,y+1,2.2);
 print((r,t)=>t>=36||r<=(t<16?39:t<29?36+Math.floor((t-16)*.58):44));
 l(wool[1],37,20,39,24,42,29,43,35);
 l(wool[3],37,22,39,27,41,32,41,35);
 l(wool[0],39,23,41,26,44,31,44,35);
 // The puffed sleeve emerges below the scalloped cape. A deep crease
 // closes at the elbow and the stitched cuff follows the wrist.
 drape(wool,28,19,4.6,a-2,b,4.4,a,b,3.8,x-3,y+1,2.2);
 l(wool[1],a-4,b+2,a-2,b-1,a-2,b-3);
 l(wool[3],a-3,b+2,a-1,b,a,b-2);d(wool[4],a-1,b-1);
 l(wool[1],a,b+2,x-4,y+3);l(wool[3],a+1,b,x-5,y+1);
 l(wool[1],x-7,y,x-5,y+4);l(wool[4],x-6,y,x-4,y+3);
 print((r,t)=>t>=11&&t<=21&&r>=20&&r<=33&&t<=16+Math.abs(r-27)*.62);
 for(const s of [-1,1])ridge(x+4*s,y-11,1,x+4*s,y,1);
 p(I,x-4,y-10,x+4,y-10,x+1,y-6,x+4,y-1,x-4,y-1,x-1,y-6);
 p(T,x-3,y-9,x+3,y-9,x,y-6,x+3,y-2,x-3,y-2,x,y-6);
 l(G,x-2,y-8,x+2,y-8);l(W,x,y-7,x,y-3);l(G,x-2,y-2,x,y-3,x+2,y-2);
 ridge(x-5,y-11,1,x+5,y-11,1);ridge(x-5,y,1,x+5,y,1);
 l(I,x-3,y-8,x+3,y-8);
 o(I,x,y-11,3);o(R,x,y-11,2);o(S,x,y-11,1);
 const r=3/Math.hypot(u,v);
 l(G,x,y-11,x+u,y-11+v);
 d(W,x+Math.round(r*u),y-11+Math.round(r*v));
 gauntlet(pen,x-3,y+1);gauntlet(pen,x+4,y+1,-1);
});
