import {actor,I,S,D,M,L,H,G,W,B,R,T,A} from './keepers-ink.mjs';

// Hermit Crab. Carpus, lower tooth, gape, strip of paper and stalks.
// Let the tooth catch before loading the carpus. The far legs stay down.
actor('foundations',1,[
 [11,48,8,56,4,0,0],[12,47,8,55,5,0,-1],[12,46,9,54,6,0,-2],[11,47,8,55,5,0,-2],
 [9,48,6,56,6,0,-1],[8,50,5,58,4,0,0],[8,51,5,59,1,0,1],[11,50,8,58,1,3,1],[13,48,10,57,2,5,0],[12,48,9,56,3,2,0],
 [10,47,6,54,5,0,-1],[9,45,5,51,6,0,-3],[8,42,3,48,9,0,-4],[9,43,4,49,8,0,-4]
],({print,l,p,d,o,ridge,eye},[x,y,a,b,g,t,v],i)=>{
 print((u,w)=>!(u<19&&w>=41)&&!(u<27&&w>=30&&w<39&&u>14));
 ridge(24,41,3,23,47,3,20,52,2,19,55,1);
 ridge(17,39,4,21,35,4,26,35,3);
 for(const k of [16,22]){
   ridge(20,38,2,k,34+v,1.5);eye(k,33+v,1,1);
 }
 l(I,18,37,8,38+v,1,43+v);l(D,17,38,9,39+v,4,42+v);
 // Loose end of a narrow inventory ribbon hanging from the lower scroll.
 l(I,23,34,18,40,16,50,13,57,8+t,60);l(B,24,34,19,40,17,50,14,57,9+t,60);
 p(I,1+t,58,7+t,57,10+t,59,9+t,62,3+t,62);
 p(R,2+t,59,7+t,58,9+t,60,8+t,61,4+t,61);l(W,2+t,59,7+t,58);l(B,4+t,60,7+t,60);
 // The folded corner hangs below the closing tooth until it lets go.
 if(i>=6 && i<=8){
   p(I,a-4,b-1,a-2,b-1,a,b+1,a-2,b+3,a-4,b+2);
   p(W,a-3,b,a-2,b,a-2,b+2,a-3,b+1);
 }
 ridge(17,40,3,15,43,3,x,y,4);
 p(I,x+2,y-3,x+4,y+1,a+g+1,b-2,a+g,b+1,a+g-2,b-2,x,y+3,x-3,y+1);
 p(M,x+1,y-2,x+3,y+1,a+g,b-1,x,y+2);
 ridge(x,y,5,x-3,y+2,4,a-1,b-2,2,a,b,1);
 l(L,x-4,y,x-2,y-3,x+1,y-3);d(G,x-2,y-2);d(S,x,y-1);
});

// Cuttlefish. Nib on the ledger, feather bow, gripping coil and eyelid.
// Each pair presses and lifts. The mantle and the left page curl stay still.
actor('foundations',3,[
 [39,48,59,9,0,2],[39,47,57,8,-1,2],[40,46,56,7,-2,0],[39,47,58,8,-1,2],
 [36,49,56,10,0,2],[40,50,60,11,1,1],[36,51,54,9,-1,2],[41,52,58,12,1,2],[37,53,52,11,0,2],[40,54,57,14,2,1],
 [40,46,59,7,-1,2],[42,43,57,5,-2,3],[43,40,54,3,-4,3],[42,41,53,4,-3,3]
],({print,l,p,d,ridge,eye},[x,y,h,k,q,lid],i)=>{
 print((a,b)=>a<38||b>=45&&a<51||a>=51&&b>=50);
 // Uncovered scroll and back arms.
 p(0xc9a374,34,44,47,43,53,46,51,52,38,51);
 ridge(35,31,4,43,37,3,53,32,3,58,34,2,58,38,2,54,40,1);
 ridge(37,34,3,44,42,3,50,39,2,55,41,2,52,46,2,55,50,1);
 for(let j=0;j<3;j++)if(i>=5+j*2)l(B,36+j%2,49+j*2,39+j,50+j*2);
 ridge(27,27,4,29,25,3);
 eye(27,27+Math.min(0,q),3,lid,i>=10?0:1);
 const a=x+4,b=y-8;
 ridge(33,31,4,35,39+q,3,39,42+q,2,a,b,2);
 l(I,x,y,a,b,h,k);l(B,x+1,y-2,a+1,b,h+1,k);
 p(I,a+1,b-2,h-8,k+6,h-2,k,h+1,k-1,h,k+7,h-4,k+13,a+4,b-4);
 p(R,a+2,b-4,h-7,k+7,h,k,h-1,k+7,h-5,k+13);
 l(W,a+1,b-3,h-2,k+4,h,k);l(G,h-7,k+8,h-3,k+3);
 for(let j=0;j<4;j++)l(B,h-3-j,k+5+2*j,h-j,k+3+2*j);
 ridge(a-3,b+1,2,a+1,b+1,2,a+2,b-2,1,a,b-3,1);
 d(W,a,b);d(G,a-2,b);
});

// Barnacled Librarian. A key swings from the upcurled tip, with a second
// bend travelling towards the shell. The heavy book never comes along.
actor('foundations',6,[
 [4,31,7,24,4,2],[5,30,8,23,3,2],[6,30,9,23,4,1],[6,31,10,24,6,2],
 [5,33,8,26,8,2],[6,35,7,29,9,1],[10,36,6,32,12,0],[12,34,7,30,11,1],[10,31,8,26,7,2],[6,30,8,24,5,2],
 [4,29,7,22,4,1],[5,26,9,19,4,2],[7,23,10,17,5,3],[8,24,11,18,8,3]
],({print,l,d,ridge,eye,ring,band},[x,y,u,v,a,z],i)=>{
 print((h,k)=>!(h<12&&k>=20&&k<51)&&!(h<16&&k>31&&k<43));
 ridge(19,35,4,14,39,3,11,42,2,15,44,1);
 // The tip swings clear of the lower curl while the ring stays in its grip.
 const pull=i>=5 && i<=7;
 if(pull)a-=[2,4,3][i-5];
 band(I,x,y+3,1.6,a,y+15,1.7);l(R,x,y+3,a,y+15);l(W,x-1,y+4,a-1,y+11);
 l(I,a,y+11,a+4,y+11,a+4,y+14,a,y+14);l(R,a,y+12,a+3,y+12,a+3,y+13);
 if(pull){l(G,a,y+12,a+3,y+12);l(I,a+2,y+13,a+2,y+14);d(G,a,y+13);d(G,a+3,y+13);}
 ring(x,y+2,3);
 ridge(17,35,3,13,38,3,10,36,3,u+3,v+4,2,u,v,2,x,v+1,2,x-1,y-2,2,x,y,1);
 l(L,13,36,11,35,u+2,v+3);d(W,x,y-1);
 eye(20,29,4,z,i>=10?1:-1);
});
