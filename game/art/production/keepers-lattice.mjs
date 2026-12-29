import {actor,I,S,D,M,L,H,G,W,B,R,T,A} from './keepers-ink.mjs';
const keeper=(n,poses,draw)=>actor('maths',n,poses,draw);

// Hollow Astronomer. Objective, ocular, cloth point and aperture.
// The altitude bearing stays on the tripod as the sleeve bunches up.
keeper(0,[
 [56,9,34,16,24,2],[57,10,34,15,23,2],[57,11,34,15,22,1],[56,10,34,16,23,2],
 [57,12,34,15,24,1],[57,13,34,14,25,1],[56,10,34,16,26,2],[54,7,35,18,27,3],[53,5,36,19,26,3],[55,7,35,18,25,2],
 [56,9,34,16,24,1],[57,12,34,14,23,2],[57,15,34,13,21,3],[57,16,34,12,20,3]
],({print,l,o,ridge,band,p,glove,ring},[x,y,a,b,h,r],i)=>{
 print((u,v)=>u<32||v>=25||v>19&&u>=41&&u<=47);
 p(I,30,18,36,17,38,27,32,31,26,26);p(D,31,19,36,20,37,26,33,29,30,26);
 ridge(25,21,4,30,h,4,a,b,3);
 band(I,44,21,2,44,14,3);ridge(a,b,2,44,14,3,x,y,4);
 l(R,a,b+1,44,15,x,y+2);l(H,39,b-2,44,12,x,y-3);
 ring(44,17,3);o(R,44,17,1);
 ring(x,y,5);o(T,x,y,3);o(A,x,y,r);o(W,x-1,y-1,1);
 glove(a+1,b);
 l(L,27,21,29,h-2,a-2,b+1);
 if(i>=10){o(I,28,14,3,4);l(G,28,13,29,13);}
});

// Many-Eyed Sphere. A brass meridian tips through the polar bearings,
// the equatorial ring chases it and the small eyes track a beat late.
keeper(1,[
 [47,33,-2,0,-1],[49,34,-1,-1,-2],[50,35,1,-1,-1],[51,36,2,0,0],
 [53,37,3,1,1],[54,39,4,2,2],[52,38,2,3,3],[47,34,-1,2,3],[42,30,-4,0,0],[44,31,-3,-1,-2],
 [46,32,-1,0,-1],[43,29,0,1,0],[38,27,1,2,1],[37,28,0,2,0]
],({print,l,o,band,eye,ring},[m,y,k,v,t],i)=>{
 print((x,y)=>((x-32)/26)**2+((y-30)/25)**2<1);
 for(const [x,b,u,h] of [[20,17,7,6],[44,19,4,3],[16,42,3,4],[44,41,5,4],[32,26,2,2],[28,31,2,2],[35,33,2,2],[29,49,2,2]]){
   const f=u===7?k:Math.round(t*u/7),a=b+(u===7?v:0);
   o(I,x,b,u+2,h+2);o(R,x,b,u+1,h+1);o(G,x,b,u,h);
   o(I,x+f,a,Math.max(1,Math.floor(u/4)),h-Math.abs(a-b));o(W,x+f-1,a-1,1);
   l(S,x-u,b-1,x-1,b-h+1,x+u,b-1);
 }
 const path=[32,3,1,m-4,9,1,m,21,1,m,y,1,m-3,49,1,37,59,1,32,61,1];
 band(I,...path);l(R,32,3,m-4,9,m,21,m,y,m-3,49,37,59,32,61);
 band(I,6,26,1,2,30,1,6,y-2,1,27,y+1,1,m,y,1,59,31,1,61,28,1,57,25,1);
 l(R,6,26,2,30,6,y-2,27,y+1,m,y,59,31,61,28,57,25);
 ring(m,y,3);o(G,m,y,1);o(G,32,3,1);o(B,32,61,1);
 l(W,5,y-7,5,y+1);l(G,2,y-3,8,y-3);
});

// Glacier Sentinel. The two gauntlets lock across the breast one by one.
// Far and near facets are re-cut between shoulder, elbow and knuckles.
keeper(2,[
 [9,40,55,42,17,49],[10,39,54,42,17,49],[11,38,54,41,16,48],[10,40,55,41,16,49],
 [9,42,56,43,17,50],[13,39,56,44,16,50],[20,33,54,43,14,49],[29,29,48,38,14,49],[28,30,36,31,15,48],[17,36,46,37,16,48],
 [11,39,53,40,15,47],[13,36,52,36,13,45],[14,31,51,30,11,43],[15,32,50,31,12,44]
],({print,p,l,ridge},[a,b,c,e,u,v])=>{
 print((x,y)=>y>=47&&x>=13&&x<=51||x>=20&&x<=44||y<21&&x>14&&x<49);
 for(const [s,k,x,y] of [[1,u,a,b],[-1,v,c,e]]){
   const h=s>0?22:42,w=s>0?16:18;
   ridge(h,w,5,k,26,6,x,y,4);
   p(I,h+4*s,w-2,h-5*s,w-6,k-5*s,29,k+2*s,32,h+3*s,w+4);
   p(M,h+2*s,w,h-4*s,w-4,k-4*s,26,k,29);
   l(H,h+3*s,w-1,h-4*s,w-4,k-3*s,24);l(G,h,w,h-3*s,w+1,k,27);
   for(let j=-1;j<2;j++){
     const t=x+4*j,n=y+(j===0?8:4);
     p(I,k+3*j,23,k+3*j-4,31,t,n,t+3,y-3);
     p(M,k+3*j,25,k+3*j-3,31,t,n-2,t+2,y-3);
     l(A,k+3*j,26,k+3*j-2,31,t,n-3);
   }
 }
});

// Blind Surveyor. Left and right compass shoes are set down successively.
// The scarf lifts into the pause between soundings.
keeper(3,[
 [51,39,45,58,4,19],[51,38,45,58,5,17],[52,38,46,58,6,16],[52,39,46,58,6,18],
 [52,38,45,58,7,20],[53,36,45,56,8,21],[54,35,48,54,7,22],[54,38,50,57,5,23],[53,40,50,60,4,22],[52,39,47,59,5,21],
 [51,37,44,57,5,17],[50,36,44,56,4,15],[49,34,43,54,2,13],[49,35,43,55,3,14]
],({print,p,l,ridge,glove,ring},[x,y,a,b,u,v])=>{
 print((h,k)=>!(h>=45&&k>26)&&!(h<26&&k<=21));
 p(I,30,12,23,v-4,u+5,v-2,u,v+3,u+10,v+1,16,v+4,25,v,31,15);
 p(M,30,13,22,v-3,u+6,v-1,u+2,v+1,18,v,25,v-1,31,14);l(L,27,13,20,v-2,u+6,v);
 ridge(40,25,4,43,y-8,4,x,y-5,2);
 ridge(x,y,2,a,b,1);ridge(x,y,2,59,60,1);
 l(R,x,y-5,x,y);ring(x,y,3);glove(x,y-5);
});

// Bishop. The halo stays vertical. The crescent sinks between the shoulders,
// then the two fingers of the blessing unbend together.
keeper(4,[
 [51,18,10,0,0],[51,17,9,0,-1],[50,17,9,-1,-1],[50,18,11,-1,0],
 [50,19,13,0,1],[48,21,16,1,2],[45,23,20,2,4],[44,24,21,2,5],[46,22,18,1,4],[49,20,14,0,2],
 [52,17,9,1,0],[54,16,8,2,-1],[55,14,6,3,-1],[54,15,7,3,0]
],({print,l,p,ridge,glove},[x,y,t,a,b])=>{
 const face=(u,v)=>u>26&&u<42&&v<16&&v>=2&&((u-33)**2+(v-10)**2<69||u>34&&v>7&&v<13);
 print((u,v)=>!face(u,v)&&!(u>46&&v<25));
 p(I,28,15,38,15,39,19,31,23,26,18);l(R,26,17,32,21,37,17);
 print(face,a,b);
 ridge(45,23,4,48,24,3,x,y,2);
 p(I,45,24,x+2,y+2,53,34,48,30);l(M,x,y+2,51,30);
 for(const k of [-1,1])ridge(x+k,y,1,x+k,t,1);
 glove(x,y);
});

// Oracle. The leading vanes close first, pinions trail. The outstretched
// palms remain in front of both wings throughout the fold.
keeper(5,[
 [4,58,59,59,0],[5,57,59,58,0],[6,55,58,57,-1],[6,54,57,56,-1],
 [4,56,59,57,0],[3,58,60,58,1],[7,57,58,59,2],[13,54,54,57,3],[17,51,49,53,2],[10,55,55,56,1],
 [4,57,59,57,-1],[3,53,60,54,-2],[2,48,61,49,-4],[3,49,60,50,-3]
],({print,ridge,l,p,glove},[a,b,c,e,h],i)=>{
 for(const [s,x,y] of [[1,a,b],[-1,c,e]]){
   const r=32-8*s,t=32-14*s;
   ridge(r,22,5,t,12+h,4,x+3*s,25+h,3);
   for(let j=0;j<6;j++){
     const end=x+(3+j*2)*s,k=y-4*j;
     const m=Math.round((x+t)/2)+s*j;
     p(I,t+j*s,13+h,m-4*s,24+h,end-s*2,k-7,end,k,m+5*s,29+h,t+j*s,20+h);
     p(j%2?D:M,t+j*s,15+h,m-3*s,24+h,end,k-3,m+3*s,29+h);
     l(L,t+j*s,16+h,m-2*s,24+h,end,k-4);
   }
   for(let j=0;j<3;j++)ridge(r-j*s,22,3,t+j*s,13+h+j*3,2,x+(j+2)*s,25+h+j*3,1);
 }
 print((x,y)=>x>=22&&x<42);
 for(const s of [-1,1]){
   const x=32+s*18,y=29+h;
   if(i===7 || i===8)l(I,x-s*3,y-3,x-s*4,y,x-s*3,y+3);
   ridge(32+s*7,23,2,32+s*10,27,2,32+s*16,y,1);
   glove(x,y,s);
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
],({print,l,p,ridge},[x,y,a,b,k])=>{
 print((u,v)=>u<41||v>=29||u<44&&v>15);
 ridge(39,20,4,a,b,3,x-3,y+1,2,x+2,y,1,x+5,y-2,1);
 l(G,a-1,b-2,x-4,y,x+2,y-1);
 const t=y-7;
 p(I,x-6,t-3,x,t-6,x+6,t-3,x+6,t+4,x,t+7,x-6,t+4);
 p(M,x-5,t-2,x-k+4,t+1,x-k+4,t+5,x-5,t+3);
 p(D,x-k+4,t+1,x+5,t-2,x+5,t+3,x-k+4,t+5);
 p(W,x-5,t-3,x,t-5,x+5,t-3,x-k+4,t);
 l(L,x-5,t-2,x-k+4,t+1,x+5,t-2);l(G,x-5,t-3,x,t-5);
 l(H,x-3,y,x+1,y-1,x+3,y-2);
});
