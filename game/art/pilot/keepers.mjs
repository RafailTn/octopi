// Run with node game/art/pilot/keepers.mjs. These are native 64-pixel ink
// drawings. Each row specifies the landmarks of a separate exposure.
// Keep 0–3 listening, 4–9 at work, 10–13 turning to the traveller.
import {sheet} from './ink.mjs';

const ink=0x17142b,sh=0x312947,deep=0x48395b,mid=0x63517a,lit=0x917d9f,rim=0xc0adbd,
  paper=0xe0c18c,edge=0x907051,fold=0xb69267,white=0xffedb5,gilt=0xf8c065,
  rust=0x703f48,leather=0x9c5e51;

// HERON. Eye, beak tip, bend of neck, wing tip, page lift and face.
// A tucked neck makes room for the open book. The two eyes are only
// visible on the final turn. Gold bands stay attached to the shins.
const heron=[
  [22,7,10,22,32,8,50,45,0,0],
  [22,6,9,20,33,8,51,44,0,0],
  [23,5,10,19,34,7,52,43,0,1],
  [23,6,11,21,34,8,51,44,0,0],
  [24,5,13,22,35,7,51,43,0,0],
  [21,8,13,25,34,9,52,42,1,0],
  [17,12,16,29,30,12,54,39,2,0],
  [17,9,13,25,29,10,55,38,5,0],
  [19,6,12,22,30,7,54,40,7,0],
  [21,6,11,21,31,7,52,43,3,1],
  [23,7,13,23,33,8,51,44,0,0],
  [24,6,20,22,34,9,53,43,0,2],
  [26,5,27,19,35,9,54,41,0,3],
  [26,6,28,18,35,10,53,42,0,3]
];
sheet('heron',64,64,7,heron,({line:l,poly:p,dot:d},[x,y,bx,by,n,m,u,v,h,face])=>{
  // Planted toes, thin far tarsus and forward knee.
  for(const [a,b,k,t] of [[31,35,29,54],[38,36,36,57]]){
    p(ink,a-2,b,a+1,b,k+1,t,k-1,t);
    l(deep,a,b,k+1,t);l(mid,a-1,b,k,t);l(lit,a-1,b+3,k,t-2);
    l(ink,k-7,t+1,k,t-1,k+5,t+1);l(ink,k,t,k-4,t+6,k-6,t+6);
    l(ink,k,t,k+3,t+4);l(mid,k-6,t,k,t,k+4,t+1);l(mid,k-1,t,k-4,t+5);
    l(edge,k-1,t-6,k+1,t-6);d(paper,k-1,t-6);d(rim,k-2,t+1);
  }
  // Body beneath the neck and retracted wing, including the revealed breast.
  p(ink,22,17,31,10,42,16,47,24,45,34,39,42,37,39,32,42,27,38,21,39,17,33,18,25);
  p(deep,23,18,32,12,43,20,44,29,37,37,33,39,21,34,19,27);
  p(mid,21,21,28,16,33,22,28,31,21,34,18,29);
  for(let i=0;i<4;i++){
    l(sh,24+3*i,24,22+3*i,30,22+3*i,35,25+3*i,32);
    l(lit,22+3*i,26,21+3*i,30);
  }
  // The elbow opens away from the back before the folio rises.
  p(ink,30,13,37,12,46,18,u-2,26,u,v,u-5,v-5,u-5,v-1,u-10,v-8,u-11,v-6,32,32,28,20);
  p(deep,32,15,37,13,45,19,u-3,26,u-1,v-3,37,30,30,22);
  for(let i=0;i<4;i++){
    const a=32+3*i,b=22-i,c=u-12+4*i,e=v-8+2*i;
    p(sh,a,b,a+5,b+2,c,e,c-4,e-3);
    l(mid,a+1,b+1,c-1,e-3);
    l(lit,a,b,a+3,b+4);
  }
  p(mid,31,16,36,14,43,18,46,23,40,20,42,25,36,21,37,25,32,22);
  l(lit,31,16,36,14,42,17,45,21);l(rim,34,15,37,15);
  l(deep,34,18,39,21,37,18,43,22);
  // S-curve seen in profile with a high crest and plumage on the concave side.
  p(ink,x-3,y-2,x+2,y-4,n,y-4,n+3,m,n+2,m+4,27,17,30,22,27,27,25,23,22,26,19,21,20,15,n-5,m+2,n-6,m,x-1,y+4);
  p(mid,x-2,y-2,x+3,y-3,n-1,y-3,n+1,m,n,m+3,25,17,28,21,24,20,22,23,20,19,21,16,n-3,m+1,n-5,m-2,x,y+3);
  l(lit,x-3,y,x+2,y-3,n-1,y-3,n+1,m);l(rim,x+2,y-3,x+4,y-3);
  l(sh,n,m,n-1,m+2,24,16,23,20,25,23);l(deep,25,16,26,20,28,24);
  l(lit,20,19,21,16,n-4,m+2);l(rim,22,16,24,15);
  // Cover sits in a leather sling. Left leaf rises and shows its pale back.
  l(ink,16,30,19,23,22,22,32,28,30,33);
  l(edge,17,29,20,23,22,23,31,28,30,32);
  l(fold,19,25,20,23);d(gilt,30,28);
  p(ink,15,27,23,30,30,27,30,39,23,43,15,40);
  p(rust,16,29,23,32,29,29,29,38,23,41,16,39);
  l(leather,17,32,22,34,22,40);l(edge,16,38,22,40,28,37);
  l(gilt,23,32,23,40);l(paper,25,33,28,32);d(gilt,18,36);
  p(ink,14,26-h,20,27-h,23,30,29,26,30,30,23,34,15,31);
  p(fold,15,27-h,20,28-h,23,31,29,27,29,30,23,33,16,30);
  p(paper,15,27-h,19,27-h,23,31,17,29);
  l(white,15,27-h,19,27-h,23,30,28,27);
  if(h>1){l(edge,17,29-h,19,29-h);l(edge,18,31-h,20,31-h);}
  // Narrow head and pointed bill become a foreshortened frontal diamond.
  p(ink,x-5,y+2,x-3,y-2,x+1,y-4,x+7,y-3,x+8,y,x+4,y+3,x,y+5);
  p(lit,x-4,y+2,x-2,y-2,x+2,y-3,x+5,y-2,x+6,y,x+2,y+2,x-1,y+4);
  l(ink,x+1,y-3,x+7,y-5,x+12,y-4,x+15,y-2);
  l(paper,x-4,y,x-1,y-2,x+3,y-3);l(rim,x+5,y-4,x+9,y-4);
  const k=face===3?x+2:face===2?x:x-2;
  p(ink,k-2,y+2,k+2,y+2,bx,by);
  l(edge,k-1,y+3,bx,by-1);l(paper,k-1,y+2,Math.round((bx+k)/2),Math.floor((by+y)/2));
  if(face>=2){
    p(deep,x+2,y,x+6,y-1,x+5,y+3,x+2,y+5);
    d(gilt,x+5,y);l(ink,x+4,y+1,x+6,y+1);
  }
  l(ink,x-2,y+1,x-1,y-1,x+2,y,x+4,y-1);
  if(face!==1){d(gilt,x,y);d(ink,x+1,y);d(ink,x,y+1);}
  else l(deep,x-2,y,x,y+1,x+2,y);
});

// OLD TURTLE. Eye, wrist, quill plume, lid, head turn and counterweight.
// The wrist does not pivot with the plume. The wrist closes on the shaft,
// the nib leaves the paper and the free claw steadies the ledger.
const turtle=[
  [41,16,51,29,60,13,0,0,0], [42,17,51,30,61,15,0,0,1],
  [41,18,50,31,61,18,1,0,2], [40,17,51,30,60,15,0,0,1],
  [40,19,51,30,61,19,1,0,2], [39,21,51,31,62,24,2,0,3],
  [38,22,52,32,62,29,2,0,4], [43,15,53,28,61,18,0,0,1],
  [44,13,50,26,54,8,0,0,0], [43,15,50,29,57,12,1,0,0],
  [42,14,50,28,57,11,0,0,0], [40,12,49,27,51,9,0,1,1],
  [38,11,49,26,50,8,1,2,2], [38,12,48,27,49,9,0,2,1]
];
sheet('turtle',64,64,7,turtle,({line:l,poly:p,dot:d},[x,y,wx,wy,qx,qy,lid,turn,r],i)=>{
  // The desk, rails and round rear foot are painted even behind the hand.
  p(ink,4,36,19,25,32,33,30,56,24,62,18,55,18,41,12,55,6,57,3,53,6,46,3,49,0,50);
  p(deep,5,36,17,31,10,52,4,54,6,45,2,48);
  p(mid,16,34,25,35,23,56,27,60,20,56,18,40,12,52,8,55);
  l(lit,6,40,3,47);l(lit,16,39,11,51,7,54);l(sh,19,46,24,53,22,55);
  l(edge,19,55,23,58,27,58);d(gilt,26,58);
  p(ink,21,40,58,35,58,57,54,57,53,49,29,53,28,63,24,63);
  p(sh,27,43,54,42,54,47,28,51);
  l(mid,28,52,54,48);l(lit,36,50,49,48);
  l(deep,25,44,26,61,27,59,27,47);l(lit,25,46,26,59);
  l(mid,54,41,55,54,57,55,56,42);l(fold,55,42,55,46);l(edge,25,59,27,59);
  p(ink,19,39,43,29,59,33,61,38,25,46,19,44);
  p(deep,20,40,45,30,59,34,59,37,25,44,20,43);
  l(lit,20,40,26,42,59,36);l(sh,26,43,58,37);d(paper,57,36);
  // Upper arch, overlapping scutes and the dark socket behind the neck.
  p(ink,0,36,4,23,10,14,17,8,26,4,34,4,42,8,47,15,44,23,29,34,19,38,6,39);
  p(mid,1,34,5,23,11,14,18,9,27,5,34,5,41,9,45,15,32,19,19,32,8,37);
  p(sh,9,35,18,23,26,17,32,12,40,11,45,16,43,23,31,30,20,35);
  p(ink,18,29,30,17,37,13,42,16,37,24,27,32);
  l(rim,2,31,6,21,13,13,18,9,27,5,33,5);
  for(const [a,b,c,e] of [[4,28,11,22],[7,20,15,15],[15,13,21,9],[22,9,29,6],[28,7,35,6],[34,7,40,10]]){
    l(sh,a,b,a+2,b+3,c+2,e+3,c,e);
    l(lit,a,b-1,c,e,a+3,b);l(fold,a+1,b,a+3,b-2);
  }
  l(ink,1,35,8,28,17,20,27,13,38,9,45,13);
  l(lit,3,35,11,26,18,21,28,14,37,10,43,12);
  l(edge,2,35,9,30,17,23,29,15,35,12);l(paper,4,34,8,31);l(paper,20,21,25,17);
  // Soft striped throat wrinkles when the head tucks down.
  p(sh,25,24,x-5,y-3,x+4,y+1,x+1,y+10,31,29,24,30);
  p(deep,26,24,x-3,y,x+2,y+5,35,28,31,27);
  l(mid,29,23,32,26,38,27);l(lit,32,22,34,24,38,25);
  // Rear flipper reaching around the edge of the ledger.
  p(ink,10,33,18,23,24,19,30,22,30-r,29,26-r,36,18,42,13,51,8,56,9,45);
  p(mid,11,34,20,24,25,20,28,23,26-r,31,17,41,12,49,10,51);
  p(deep,17,37,23,23,27,24,24-r,33,17,41,13,48);
  for(const [a,b] of [[21,25],[18,29],[15,34],[13,39],[12,44],[22,30],[17,36]]){
    l(lit,a-1,b+1,a,b-1,a+2,b);l(sh,a,b+2,a+2,b+2,a+3,b);
  }
  l(fold,9,54,12,51);l(paper,11,49,12,48);
  // Repaint both sides of the binding below the writing claw.
  p(ink,24,31,31,28,39,29,45,27,55,30,58,35,43,39,30,40);
  p(edge,25,32,33,29,39,30,45,28,54,30,56,35,42,38,30,39);
  p(paper,25,31,32,29,38,30,42,37,31,37);
  p(paper,39,30,46,28,53,30,55,34,43,37);
  l(white,26,31,32,29,39,30,46,28,51,29);l(fold,38,30,42,37);
  l(edge,30,32,35,31);l(edge,32,34,36,33);l(edge,43,31,47,30);l(edge,44,33,49,32);
  // Wide craggy face. The far side of the muzzle and second eye appear
  // as the chin lifts clear of the ledger.
  const jaw=x+9-3*turn;
  p(ink,x-8,y+1,x-7,y-5,x-3,y-8,x+4,y-8,x+8,y-5,x+9,y,jaw+1,y+4,jaw-2,y+7,x-3,y+7,x-7,y+4);
  p(mid,x-7,y+1,x-6,y-5,x-2,y-7,x+4,y-7,x+7,y-4,x+8,y,jaw,y+4,jaw-3,y+6,x-3,y+6);
  p(deep,x-6,y+2,x-3,y+1,x+2,y+3,jaw,y+2,jaw-2,y+5,x-3,y+6);
  l(lit,x-6,y-4,x-2,y-7,x+4,y-7,x+7,y-4);l(rim,x-4,y-6,x-1,y-7,x+1,y-7);
  l(sh,x-1,y-6,x+1,y-4,x+5,y-5);d(lit,x+4,y-6);d(sh,x-5,y-3);
  l(lit,x-5,y+2,x-2,y+4,jaw-3,y+4,jaw,y+2);l(ink,x-3,y+3,jaw-3,y+3,jaw,y+1);
  const eye=(u,v)=>{
    l(sh,u-3,v-1,u-2,v-2,u+1,v-2,u+2,v-1);
    l(ink,u-2,v,u+2,v);l(ink,u-1,v+1,u+1,v+1);
    l(lit,u-2,v+2,u+1,v+2);
    if(lid===0){l(gilt,u-1,v,u+1,v);d(ink,u,v);d(white,u-1,v-1);}
    if(lid===1)d(paper,u-1,v);
    if(lid===2)l(mid,u-2,v,u+2,v);
  };
  eye(x-turn*2,y);if(turn)eye(x+5,y-1);
  d(ink,jaw-1,y);d(lit,jaw,y);
  // Writing forearm, then the feather; the fingers cross the shaft last.
  // The upper arm emerges from the shell below the jaw.
  p(ink,28,22,33,20,39,22,42,26,38,30,31,28);
  p(mid,30,23,33,22,39,24,38,28,32,26);
  l(lit,31,23,34,23,37,25);
  p(ink,34,25,39,22,wx,wy-3,wx+4,wy,wx+2,wy+4,wx-3,wy+4,37,29);
  p(deep,36,25,39,23,wx,wy-2,wx+3,wy,wx,wy+3,39,28);
  l(mid,38,24,wx-2,wy-1,wx+1,wy);
  const mx=Math.round((wx+qx)/2),my=Math.round((wy+qy)/2);
  const nx=wx-Math.round((qx-wx)*.35),ny=wy+Math.round((wy-qy)*.35);
  p(ink,wx,wy,qx-4,qy+1,qx,qy-1,qx+1,qy+4,mx+2,my+2);
  p(fold,wx,wy,qx-3,qy+2,qx,qy,qx,qy+4,mx+1,my+2);
  l(white,wx,wy,mx,my,qx,qy);l(paper,mx-1,my-1,qx-3,qy+2);
  if(i>=5 && i<=7)l(ink,mx+1,my+2,qx,qy+4,qx+1,qy+2);
  l(sh,nx,ny,wx,wy);d(ink,nx,ny);d(edge,mx+1,my);
  l(lit,wx-3,wy,wx,wy-1,wx+2,wy,wx+1,wy+2);l(mid,wx-2,wy+2,wx,wy+1,wx+1,wy+2);d(paper,wx,wy);
});

// LANTERN EEL. Eye, muzzle, gape, filament bend and pendant, dorsal
// crest and position of the nearer loop. The bulb overshoots the jaw.
const eel=[
  [15,24,6,32,1,4,22,3,38,1,0],
  [16,23,7,31,1,5,21,4,37,0,1],
  [17,22,8,30,2,6,19,6,35,0,2],
  [16,23,7,31,1,5,20,7,35,1,1],
  [17,25,9,34,0,6,22,7,39,2,0],
  [18,26,10,35,1,7,23,6,40,3,-2],
  [17,21,8,27,3,6,18,4,36,1,-2],
  [16,17,5,19,5,5,12,2,28,0,0],
  [15,18,5,21,4,5,13,3,27,0,2],
  [15,22,5,28,2,4,19,5,32,1,1],
  [17,22,10,30,1,6,18,5,35,1,0],
  [19,19,15,28,2,9,16,6,31,0,1],
  [21,18,21,27,3,12,13,8,29,0,2],
  [21,19,22,28,2,12,14,9,30,1,1]
];
sheet('eel',64,64,7,eel,({line:l,poly:p,dot:d},[x,y,m,n,j,a,b,u,v,h,r],i)=>{
  // A sealed leaf lies behind the near coil. No writing is a clue.
  p(ink,20,30,44,23,49,25,46,38,23,43);
  p(fold,21,31,44,24,48,26,45,37,24,41);
  p(paper,23,31,44,25,46,26,43,35,25,39);
  l(white,22,31,44,25,47,26);l(edge,28,32,37,29);l(edge,29,34,34,32);
  p(rust,39,29,42,28,43,31,41,33,38,31);d(gilt,40,30);
  // One continuous ribbon from the neck to the fine tip. Each station
  // pairs the outer and inner contours. The tip follows the bend a beat late.
  const [dx,dy]=[[0,0],[1,0],[2,1],[2,2],[0,2],[-2,1],[-3,-1],[-1,-2],
    [2,-1],[1,1],[0,0],[-1,0],[-2,1],[-1,1]][i];
  const stations=[
    [16,17,25,25],[24,8+h,32,20+h],[35,3+h,38,18+h],[46,4+h,44,20+h],
    [56,10+h,48,25],[62,19,49,31],[63,29,46,36],[59,39,41,40],
    [51,47+r,34,43+r],[40,53+r,26,44+r],[28,55+r,20,42+r],
    [17,53+r,17,41+r],[10,48+r,15,37+r],
    [6,41+r,17,33+r],[8,33+r,21,32+r],[15,28+r,24,33+r],
    [22,27+r,26,35+r],[29,30+r,27,37+r],[32,34+dy,29,38+dy],
    [35+dx,35+dy,34+dx,38+dy],[38+dx,33+dy,38+dx,33+dy]];
  const band=(lo,hi,colour)=>{
    const edge=t=>stations.map(([x0,y0,x1,y1])=>[Math.round(x0+t*(x1-x0)),Math.round(y0+t*(y1-y0))]);
    const outer=edge(lo),inner=edge(hi);
    for(let k=1;k<outer.length;k++)
      p(colour,...outer[k-1],...outer[k],...inner[k],...inner[k-1]);
  };
  p(ink,28,9+h,36,h,39,3+h,44,h,47,4+h,51,3+h,56,12+h,39,10+h);
  band(0,1,ink);band(.12,.88,sh);band(.19,.72,deep);band(.28,.55,mid);
  l(lit,20,15,26,9+h,37,5+h,46,7+h,53,11+h,58,20,58,26);
  l(rim,25,11+h,31,8+h,35,7+h);l(lit,54,17,55,24,51,32,45,37+r);
  l(lit,54,39,47,44+r,39,48+r,28,51+r,19,49+r,13,45+r,11,39+r,14,34+r,20,30+r,25,31+r);
  l(rim,15,34+r,20,30+r,24,31+r);l(fold,39,48+r,44,46+r);
  l(lit,25,31+r,29,34+r,31,36+dy,34+dx,36+dy,37+dx,34+dy);
  for(const [xx,yy] of [[29,11],[33,9],[37,8],[42,8],[47,10],[51,13]]){
    l(sh,xx-1,yy+h,xx,yy+2+h,xx+2,yy+1+h);d(lit,xx+1,yy+h);
  }
  for(const [xx,yy] of [[15,45],[20,48],[26,49],[32,48],[38,47],[43,45],[48,42],[52,39]]){
    l(deep,xx-1,yy+r,xx,yy+1+r,xx+2,yy+r);d(mid,xx+1,yy+r);
  }
  // Jaw lining is separately painted under the moving upper jaw.
  const front=i>=11, chin=m+(front?3:2), hinge=x+7;
  p(ink,x-1,y+1,m,n,chin,n+j+3,hinge,y+6,x+10,y-2);
  p(rust,m+1,n,chin,n+j+1,x+5,y+5,x+4,y+2);
  l(mid,chin-1,n+j+2,chin+3,n+j+1,hinge,y+4);
  if(j>1){d(white,m+3,n+1);d(paper,m+5,n);d(paper,chin+1,n+j);}
  p(ink,27,11+h,33,14+h,29,20+h,hinge,y+5,x+1,y+4,m+2,n+1,m-1,n,m,n-4,x-2,y-5);
  p(mid,26,11+h,32,14+h,28,19+h,x+5,y+4,x+2,y+2,m+1,n,m,n-3,x-1,y-4);
  p(deep,28,15+h,x+7,y-2,x+4,y+3,x,y+2,m+1,n,m+4,n-5);
  l(lit,m,n-2,x-1,y-3,26,11+h,34,9+h);l(rim,x-1,y-3,x+3,y-5);
  for(let k=0;k<3;k++) l(sh,x+4+2*k,y-k-1,x+5+2*k,y-k+2);
  l(ink,m+1,n,m+3,n-1,x+3,y+3);d(paper,m,n-1);d(ink,m+2,n-2);
  function eye(ex,ey){
    p(ink,ex-2,ey,ex,ey-2,ex+2,ey-1,ex+2,ey+1,ex-1,ey+2);
    l(gilt,ex-1,ey,ex+1,ey-1,ex+1,ey+1,ex-1,ey+1);
    d(ink,ex,ey);d(white,ex-1,ey-1);
  }
  eye(x,y);if(front)eye(x+6,y-1);
  // Fin rays and filament are separate ink lines. No detached light.
  p(ink,x-1,y-2,a+2,b-1,a-1,b+1,u+1,v,u-1,v,a-3,b,a+2,b-4,x,y-4);l(lit,x,y-3,a+2,b-3,a-2,b,u,v);
  p(ink,u-2,v,u,v-3,u+2,v,u+2,v+3,u,v+5,u-2,v+3);
  p(gilt,u-1,v,u,v-2,u+1,v,u+1,v+2,u,v+4,u-1,v+2);
  l(white,u,v-1,u,v+2);if(j>=3){d(white,u+1,v);d(white,u-1,v+1);}
});

// SEAHORSE. Eye, snout, back of neck, fin, curl and trace progress.
// The folded chart remains pinned beneath the tail. The snout doubles as
// the pen, touching each successive segment before a new mark appears.
const seahorse=[
  [34,12,41,28,21,3,1,0,0], [35,11,42,27,22,2,2,0,0],
  [34,10,42,25,22,1,4,1,0], [33,11,40,27,21,2,2,0,0],
  [33,14,39,31,20,4,1,2,0], [34,17,38,34,21,5,0,3,0],
  [37,18,42,36,23,6,2,4,1], [41,20,46,38,26,8,4,4,2],
  [43,18,50,37,27,6,3,3,3], [39,14,47,31,24,3,1,2,3],
  [35,11,40,25,22,2,2,1,0], [34,9,36,23,21,1,3,0,0],
  [32,9,31,20,19,0,4,0,0], [32,9,30,22,19,1,2,1,0]
];
sheet('seahorse',64,64,7,seahorse,({line:l,poly:p,dot:d},[x,y,s,t,a,h,f,b,j],i)=>{
  // Rolled upper edge, dark reverse, coast, sounds and compass rose.
  p(ink,37,29,59,31,63,33,50,59,22,53);
  p(edge,37,30,61,33,49,57,24,52);
  p(paper,38,31,60,34,48,55,26,51);
  l(white,37,31,59,34);l(fold,58,35,48,54,30,51);l(sh,25,53,49,58,51,55);
  p(ink,38,30,43,24,48,23,54,28,62,29,63,33,61,35,43,32);
  p(mid,42,29,45,25,48,24,53,29,61,30,62,33,47,31);
  l(lit,43,28,47,25,51,29,59,30);l(fold,45,30,59,32);d(white,60,32);
  l(fold,33,45,38,42,41,43,39,46,41,49,47,50,51,47);
  l(edge,33,44,37,43,39,44,38,46,40,49);
  l(fold,47,43,49,46,51,43,48,45,46,45);l(edge,48,41,49,47);
  d(white,49,44);d(rust,38,34);
  // Faded linework stays on the chart between demonstrations.
  l(j>0?rust:fold,38,34,39,36,42,36);
  l(j>1?rust:fold,42,36,43,39,46,38);
  l(j>2?rust:fold,46,38,48,36,50,37);
  // Dorsal fin fans out, behind the fluted belly.
  p(ink,13,16,5+f,15,8,18,2+f,18,5,23,f,27,5,30,1+f,38,12,34,18,25);
  p(deep,14,19,7+f,16,10,21,4+f,20,8,24,2+f,27,8,29,3+f,36,13,32);
  for(let k=0;k<4;k++){
    l(mid,12,23+k,5+f,18+k*5,10,25+k);
    l(lit,11,24+k,4+f,17+k*5);
  }
  // Body joins the coil before the small gripping fin crosses the chart.
  p(ink,14,12,21,11,25,19,29,24,33,28,40,30,34,34,29,33,22,40,15,44,17,51,24,55,32,52,32,46,29,45,27,47,29,49,27,51,22,49,22,44,26,41,32,42,37,46,36,54,31,60,23,63,16,61,10,56,6,48,6,43,2,43,5,37,5,26,8,18);
  p(mid,13,14,20,13,23,20,29,28,27,33,20,39,13,43,15,51,22,56,31,55,34,51,33,45,28,43,24,46,26,49,24,48,24,44,29,42,35,46,35,53,30,59,22,61,16,59,10,53,8,47,8,42,5,41,8,36,6,27);
  p(deep,17,17,24,23,28,29,23,35,15,39,12,44,14,52,9,48,10,42,8,32);
  l(lit,13,15,9,22,9,31,13,36,10,42,11,49,17,57,23,59,30,57,34,52);
  // Armour bands cross the turning belly and diminish into the tail.
  for(const [xx,yy,w] of [[11,18,11],[9,23,15],[9,28,18],[10,33,15],[9,38,11],[7,43,6],[9,48,5]]){
    l(ink,xx-2,yy-2,xx+2,yy,xx+w,yy-2);
    l(lit,xx,yy-2,xx+3,yy-1,xx+w-1,yy-3);l(rim,xx+2,yy-2,xx+4,yy-2);
    d(gilt,xx+4,yy-1);d(mid,xx+w,yy);
  }
  for(const [xx,yy,dx,dy] of [[11,54,5,-3],[15,58,4,-4],[20,61,2,-5],[25,61,-1,-5],[30,59,-2,-4],[34,55,-3,-2]]){
    l(sh,xx,yy,xx+dx,yy+dy);d(lit,xx+1,yy-1);
  }
  // A fleshy tail tip curls over the bottom of the map.
  p(ink,35,53,31,49,25,49,22,46-b,25,42-b,30,42-b,31,44-b,27,45-b,28,46,33,46,36,49);
  p(mid,34,51,31,48,26,48,23,46-b,26,43-b,29,43-b,26,45-b,27,47,32,47);
  l(rim,23,45-b,25,43-b,28,43-b);l(deep,28,46,32,47,34,50);
  p(ink,24,26,30,28,37,27,40,29,37,31,29,32,24,31);
  l(lit,26,27,31,29,37,28,38,29);l(mid,25,29,30,31,35,30);
  // Arch opens away from the back and folds low when the snout touches.
  p(ink,7,18,12,10+h,17,10+h,a,5+h,a+8,3+h,x,y-6,x+2,y-2,x-4,y+2,a+3,11+h,22,19,16,23);
  p(mid,9,17,14,11+h,a,7+h,a+7,4+h,x,y-5,x-2,y,a+4,9+h,19,18,16,21);
  l(lit,12,14,16,11+h,a,7+h,a+6,5+h,x-3,y-5);l(rim,17,11+h,a,7+h);
  for(let k=0;k<3;k++){
    const xx=a-7+4*k,yy=h+10-2*k;
    p(sh,xx,yy,xx-3,yy-4,xx+3,yy-1,xx+5,yy+4);
    l(lit,xx-2,yy-3,xx+1,yy-1,xx+4,yy+3);d(gilt,xx+1,yy-1);
  }
  // The crown, cheek, and jaw are drawn on the new side during greeting.
  const front=i>=11;
  p(ink,x-8,y-5,x-4,y-8,x+1,y-6,x+4,y-9,x+5,y-3,x+8,y-4,x+6,y+2,x+4,y+6,s+1,t,s-2,t,x-2,y+7,x-7,y+3);
  p(mid,x-7,y-4,x-4,y-7,x+2,y-5,x+4,y-7,x+4,y-1,x+6,y-2,x+3,y+5,s,t-1,s-1,t-1,x-1,y+6,x-5,y+2);
  l(lit,x-6,y-5,x-3,y-6,x+1,y-5,x+4,y-8);
  l(edge,x-7,y-4,x-10,y-9,x-6,y-6,x-2,y-4,x-2,y-8);d(gilt,x-3,y-5);
  l(deep,x-5,y-1,x-2,y+4,s-1,t-1);l(lit,x+2,y+4,s,t-1);l(paper,s-1,t-1,s,t);
  l(sh,x-5,y+1,x-1,y+6,x+2,y+4);d(lit,x-4,y+2);
  for(const px of front?[x-4,x+2]:[x]){
    p(ink,px-2,y,px,y-2,px+2,y-1,px+2,y+1,px,y+2);
    l(fold,px-1,y,px+1,y-1);d(white,px,y-1);d(gilt,px+1,y);
  }
});
