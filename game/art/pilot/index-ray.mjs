// Index Ray. Each line places the far wingtip, near fin, brow, eye, tail arc
// and page. The two sides of the leaf and the pale ventral fin are drawn
// separately where they become visible. Coordinates stay on the 64px grid.
import {sheet} from './ink.mjs';
const poses=[
  [2,6,48,30, 0,0, 0,0], [1,9,49,32,1,0,1,0], [2,12,50,33,1,1,2,0], [3,8,49,31,0,0,1,0],
  [4,12,54,34,2,0,2,1], [6,15,51,31,3,1,3,2], [4,11,45,24,1,0,2,3],
  [2,6,38,19,-1,0,1,4], [1,4,34,25,-2,0,0,5], [2,7,41,29,0,0,0,6],
  [2,5,45,28,-1,0,1,0], [3,3,41,25,-3,1,2,0], [5,1,44,21,-5,2,3,0], [2,4,47,25,-3,2,2,0]
];
const ink=0x17142b,sh=0x312947,deep=0x48395b,mid=0x63517a,lit=0x917d9f,rim=0xc0adbd,
  paper=0xe0c18c,edge=0x907051,fold=0xb69267,white=0xffedb5,gilt=0xf8c065;
sheet('index-ray',64,64,7,poses,({line:l,poly:p,dot:d},[x,y,u,v,h,eye,t,page])=>{
  // The lower edge of the fin braces the book as the leading tip lifts.
  // Keep the edge behind the bound pages, including during the greeting.
  p(ink,20,30+h,32,26+h,46,33,38,43,29,47,24,43+h);
  p(deep,22,32+h,32,30+h,44,34,36,41,29,45,25,42+h);
  l(mid,25,38+h,29,42,37,39,42,34);
  l(lit,27,41+h,30,43,36,40);
  // Closed spine, stepped leaves and stitch marks.
  p(ink,20,53,51,28,63,29,63,36,41,63,22,61);
  p(deep,21,54,52,30,62,31,62,36,40,61,23,60);
  l(lit,22,55,40,59,61,35);l(sh,25,57,38,60);l(gilt,26,56,28,56);l(gilt,34,58,36,58);
  p(edge,24,53,51,30,61,31,61,35,40,58,25,55);
  l(paper,26,54,40,57,59,36);l(sh,39,56,61,33);
  p(paper,23,52,50,30,61,31,39,55);
  l(white,23,52,39,55,60,32);l(fold,39,54,49,39,58,32);
  for(let j=0;j<6;j++){
    const a=31+3*j,b=50-3*j;
    l(j===0?deep:edge,a,b,a+4,b+1);d(edge,a+6,b+1);
  }
  // Whiplike tail reaching behind the back. The turn lags the fin.
  p(ink,24,18,37,3+t,45,t,55,t,62,5+t,63,14+2*t,58,21+t,53,22+t,
    57,19+t,61,13+2*t,60,7+t,54,3+t,46,3+t,38,7+t,29,19);
  l(deep,32,12,39,5+t,46,2+t,54,2+t,61,6+t,62,14+2*t,57,20+t,54,21+t);
  l(mid,24,16,37,4+t,45,0+t,55,0+t,62,5+t,63,12+2*t);
  l(lit,33,8+t,38,4+t,45,1+t);
  p(sh,20,12,35,5+t,32,13,39,20,28,27);
  l(mid,27,15,34,7+t,32,14,39,19);
  // Far fin, leading ridge and alternating rows of markings.
  p(ink,x,y,10,9+h,23,12+h,32,10,30,24,19,38+h,5,35+h,1,22);
  p(deep,x+1,y+2,11,11+h,23,13+h,28,12,18,28+h,6,34+h,3,22);
  p(mid,x+2,y+2,16,14+h,22,14+h,10,23+h,5,26,3,19);
  l(lit,x+1,y+1,9,10+h,20,13+h,29,11);l(rim,x+1,y+1,x+3,y+3);
  for(let j=0;j<4;j++)l(sh,5+j*3,14+j+h,6+j*2,22+j+h,6+j,29+h);
  // Face and curled feeding lobes.
  p(ink,5,29+h,13,21+h,26,14+h,35,16+h,39,25+h,30,36+h,23,44+h,12,44+h,6,39+h,1,46+h,4,49+h,1,50+h,0,46+h);
  p(mid,6,30+h,16,21+h,28,15+h,35,19+h,28,33+h,18,39+h,8,36+h,3,42+h);
  p(deep,8,34+h,15,29+h,24,26+h,28,30+h,19,42+h,12,41+h);
  p(sh,6,37+h,11,35+h,20,36+h,26,31+h,20,43+h,17,50+h,10,52+h,8,49+h,14,46+h,14,40+h);
  l(lit,1,45+h,6,36+h,11,34+h,19,36+h,16,46+h,10,50+h);
  l(rim,2,43+h,5,38+h,8,37+h);l(mid,10,39+h,13,38+h,17,40+h);
  // A turn reveals the second eye and a strip of the mouth lining.
  if(eye===2){p(ink,7,31+h,9,28+h,12,29+h,11,33+h,8,33+h);d(gilt,9,31+h);l(paper,8,37+h,12,36+h,15,37+h);}
  const ex=19-eye*2,ey=30+h;
  p(ink,ex-4,ey,ex-1,ey-4,ex+3,ey-4,ex+4,ey,ex+1,ey+2,ex-2,ey+2);
  l(lit,ex-4,ey-2,ex,ey-5,ex+3,ey-5);
  if(eye!==1){l(gilt,ex-2,ey,ex,ey-2,ex+2,ey-2,ex+1,ey,ex-1,ey+1);d(white,ex-1,ey-1);d(ink,ex,ey);}
  else l(mid,ex-3,ey,ex+2,ey-2);
  for(let i=0;i<3;i++)l(ink,22+i*2,32+h-i,20+i*2,36+h-i);
  // Near wing: the leading edge bends back to expose the underside.
  p(ink,22,18+h,30,11,37,17,Math.min(44,u-1),21,u,v,38,33+h,30,37+h,26,33+h);
  p(deep,23,20+h,30,13,36,18,Math.min(42,u-2),22,u-2,v,33,33+h,27,31+h);
  p(mid,22,20+h,30,13,37,20,30,22,26,28+h);
  l(lit,24,18+h,30,12,37,18,Math.min(43,u-1),22,u-1,v-1);
  for(let i=0;i<4;i++)l(sh,30+i*3,21+i,27+i*2,28+h+i,28+i*2,32+h);
  if(page>=2&&page<=5||eye===2){
    p(lit,30,32+h,35,28+h,u,v,u-2,v+3,35,34+h);
    l(rim,32,32+h,36,30+h,u,v);l(sh,32,33+h,36,34+h,u-2,v+3);
  }
  for(const [a,b] of [[8,14],[12,17],[16,18],[11,22],[16,23],[21,20],[25,17],[29,16],[31,20],[35,22],[26,24]]){
    d(lit,a,b+h);d(rim,a+1,b+h);d(sh,a,b+h+1);
  }
  // Page turn: lift, curl, cross the fin, land, flatten.
  const leaves=[null,[40,55,56,34,62,29,59,36],[40,55,49,33,54,24,58,32],
    [40,55,40,32,44,19,51,25],[40,55,28,39,33,19,40,24],
    [40,55,23,46,26,29,34,32],[40,55,22,51,36,37,44,38]];
  if(page){
    const [a,b,c,e,f,g,i,j]=leaves[page];
    p(ink,a,b,c,e,f,g,i,j);p(page<4?paper:fold,a,b-1,c+1,e,f+1,g+1,i-1,j);
    l(white,a,b,c,e,f,g);l(edge,c+2,e,Math.min(f+2,63),g+3,i-1,j);
    if(page>=3)l(paper,c+2,e-1,i-1,j+1);
  }
});
