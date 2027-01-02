import {actor,I,G,W,B,R} from './keepers-ink.mjs';

// From the lit edge of the walking legs, the soft mantle and the folded
// tentacles under the book. Each material has its own depth and sheen.
const carapace=[0x150e31,0x48345f,0x785a8d,0x9d77af,0xb38bb9];
const mantle=[0x261939,0x4c3763,0x705385,0x856499,0x936faa];
const curl=[0x100e23,0x332045,0x614877,0x916da2,0xb78fae];

// Hermit Crab. Carpus, lower tooth, gape, strip of paper and stalks.
// Let the tooth catch before loading the carpus. The far legs stay down.
actor('foundations',1,[
 [11,48,8,56,4,0,0],[12,47,8,55,5,0,-1],[12,46,9,54,6,0,-2],[11,47,8,55,5,0,-2],
 [9,48,6,56,6,0,-1],[8,50,5,58,4,0,0],[8,51,5,59,1,0,1],[11,50,8,58,1,3,1],[13,48,10,57,2,5,0],[12,48,9,56,3,2,0],
 [10,47,6,54,5,0,-1],[9,45,5,51,6,0,-3],[8,42,3,48,9,0,-4],[9,43,4,49,8,0,-4]
],({print,l,p,d,drape,eye},[x,y,a,b,g,t,v],i)=>{
 // Keep the engraved rim above the eyes and the entire second walking leg.
 print((u,w)=>w<36||u>=(w<41?15:w<49?22:19));
 drape(carapace,16,38,2.7,20,37,2.6,22,36,1.8);
 for(const k of [16,22]){
   drape(carapace,20,38,1.8,k,34+v,1.45);eye(k,33+v,1,1);
 }
 l(carapace[1],18,37,8,38+v,1,43+v);l(carapace[2],17,38,9,39+v,4,42+v);
 // Loose end of a narrow inventory ribbon hanging from the lower scroll.
 l(I,23,34,18,40,16,50,13,57,8+t,60);l(B,24,34,19,40,17,50,14,57,9+t,60);
 p(I,1+t,58,7+t,57,10+t,59,9+t,62,3+t,62);
 p(R,2+t,59,7+t,58,9+t,60,8+t,61,4+t,61);l(W,2+t,59,7+t,58);l(B,4+t,60,7+t,60);
 // The folded corner hangs below the closing tooth until it lets go.
 if(i>=6 && i<=8){
   p(I,a-4,b-1,a-2,b-1,a,b+1,a-2,b+3,a-4,b+2);
   p(W,a-3,b,a-2,b,a-2,b+2,a-3,b+1);
 }
 // The small tooth pivots behind the palm. Keep the two tips separated
 // until the paper is gripped, even when the wrist comes up to greet.
 drape(carapace,19,40,2.6,15,42,3.2,x,y,3.7);
 drape(carapace,x+2,y,3,x+4,y+3,2.25,a+g+1.5,b-2,1.9,a+g,b,1);
 l(carapace[3],x+4,y+2,a+g+1,b-2);
 drape(carapace,x,y,4.9,x-3,y+2,3.9,a-1,b-3,2.7,a-1,b-1,1.9,a,b,1);
 // Broken ridges and a worn spot on the domed shell follow the wrist.
 l(carapace[1],x+3,y-2,x+2,y-3,x+1,y-3);
 l(carapace[3],x-4,y,x-2,y-2,x,y-3);
 l(carapace[4],x-3,y,x-2,y-1);d(0xd099ab,x-2,y-2);
 d(carapace[2],x+1,y-1);d(carapace[3],x+1,y+1);
 l(carapace[2],a-2,b-2,a-1,b-4,x,y+2);
 if(g>2)l(carapace[0],x+2,y+2,x,y+3,a+1,b-2);
});

// Cuttlefish. Nib on the ledger, feather bow, gripping coil and eyelid.
// Each pair presses and lifts. The mantle and the left page curl stay still.
actor('foundations',3,[
 [39,48,59,9,0,2],[39,47,57,8,-1,2],[40,46,56,7,-2,0],[39,47,58,8,-1,2],
 [36,49,56,10,0,2],[40,50,60,11,1,1],[36,51,54,9,-1,2],[41,52,58,12,1,2],[37,53,52,11,0,2],[40,54,57,14,2,1],
 [40,46,59,7,-1,2],[42,43,57,5,-2,3],[43,40,54,3,-4,3],[42,41,53,4,-3,3]
],({print,sample,l,p,d,drape,eye},[x,y,h,k,q,lid],i)=>{
 // Cut along the old feather, retaining both far curls and the rolled
 // edge of the page. Mend the gap behind the feather with mantle ink.
 print((u,w)=>u<=42||w>=35||w>=29&&u>=82-w);
 drape(mantle,41,33,2.6,45,34,2.4,49,32,2.6,54,31,2.3);
 print((u,w)=>u>=51&&w>=32&&w<=36||u<=41&&w<36);
 l(mantle[2],44,36,46,36);d(mantle[3],44,37);
 // Only the old nib needs to be erased. Borrow the neighbouring paper
 // and keep the original shadow where the arms meet the sheet.
 for(let row=45;row<=48;row++)l(sample(35,row),39,row,42,row);
 l(mantle[1],42,40,42,42,41,43);l(mantle[2],43,40,43,42);
 l(0xc6a879,40,44,42,44);
 for(let j=0;j<3;j++)if(i>=5+j*2)l(B,36+j%2,49+j*2,39+j,50+j*2);
 drape(mantle,27,27,3.5,29,25,2.9);
 eye(27,27+Math.min(0,q),3,lid,i>=10?0:1);
 const a=x+4,b=y-8;
 const bend=Math.round((a+34)/2),low=Math.min(41+q,b+1);
 drape(mantle,34,31,3.6,35,38+q,3.25,bend,low,2.9,a-2,b+2,2.5,a,b,2);
 l(mantle[3],34,33,34,37+q,bend-1,low-1);
 l(mantle[2],36,35+q,37,38+q);d(mantle[4],bend,low-1);
 print((u,w)=>u>=31&&u<=38&&w<=30-Math.abs(34-u)*.5);
 l(I,x,y,a,b,h,k);l(B,x+1,y-1,a+1,b,h+1,k);
 p(I,a+1,b-2,h-8,k+6,h-2,k,h+1,k-1,h,k+7,h-4,k+13,a+4,b-4);
 p(R,a+2,b-4,h-7,k+7,h,k,h-1,k+7,h-5,k+13);
 l(W,a+1,b-3,h-2,k+4,h,k);l(G,h-7,k+8,h-3,k+3);
 for(let j=0;j<4;j++)l(B,h-3-j,k+5+2*j,h-j,k+3+2*j);
 drape(mantle,a-3,b+1,2.2,a+1,b+1,2.2,a+2,b-1,1.75,a+1,b-3,1.1,a,b-3,.9);
 l(mantle[3],a-2,b+1,a+1,b,a+1,b-1);
 d(0xb78b9d,a+1,b-2);d(mantle[4],a-2,b+1);
});

// Barnacled Librarian. A key swings from the upcurled tip, with a second
// bend travelling towards the shell. The heavy book never comes along.
actor('foundations',6,[
 [4,31,7,24,4,2],[5,30,8,23,3,2],[6,30,9,23,4,1],[6,31,10,24,6,2],
 [5,33,8,26,8,2],[5,35,9,28,7,1],[6,36,10,29,6,0],[7,34,11,27,5,1],[6,31,10,25,7,2],[5,30,9,24,5,2],
 [4,29,7,22,4,1],[5,26,9,19,4,2],[7,23,10,17,5,3],[8,24,11,18,8,3]
],({print,l,d,drape,eye,ring,band},[x,y,u,v,a,z],i)=>{
 print((h,k)=>k<22||k>=50||h>=(k<43?12:8));
 // The tip swings clear of the lower curl while the ring stays in its grip.
 const pull=i>=5 && i<=7;
 band(I,x,y+3,1.6,a,y+15,1.7);l(R,x,y+3,a,y+15);l(W,x-1,y+4,a-1,y+11);
 l(I,a,y+11,a+4,y+11,a+4,y+14,a,y+14);l(R,a,y+12,a+3,y+12,a+3,y+13);
 if(pull){l(G,a,y+12,a+3,y+12);l(I,a+2,y+13,a+2,y+14);d(G,a,y+13);d(G,a+3,y+13);}
 // Roll the tip over the bow of the key. Its return bend is behind the
 // ring on the downstroke, keeping the aperture visible through the pull.
 drape(curl,17,35,3.2,13,38,2.9,10,36,2.65,u+2,v+4,2.55,u+1,v+1,2.4,
   u-1,v,2.3,x,v+1,2.2,x-1,y-2,1.85,x,y,1.3);
 l(curl[3],14,36,12,37,10,35);d(curl[4],11,36);
 l(curl[3],u+1,v+3,u,v+1,u-2,v);d(curl[4],u-1,v-1);
 print((h,k)=>h>=14&&h<=20&&k>=32&&k<=36);
 ring(x,y+2,3);
 l(curl[2],x-1,y-2,x,y,x+1,y);d(curl[4],x-1,y-1);
 eye(20,29,4,z,i>=10?1:-1);
});
