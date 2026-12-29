import {boss, jade, moss, wine, bone, sides} from './bosses-ink.mjs';
// Retain the bottom two turns. Rebuild the dark far turn behind the
// conspicuous lifting neck and engrave the ventral shields along its arc.
// Skull x/y, throat bend x/y, belly bend x, tail tip x/y, fork length.
boss('base-rate-basilisk',[
 [0,0,45,43,69,112,34,0],[-1,1,44,44,70,111,33,3],[-3,2,43,43,69,109,33,9],
 [-4,1,42,42,67,108,35,6],[-3,0,43,41,66,108,37,2],[-1,-1,44,42,67,110,36,0],
 [1,2,47,45,71,113,36,2],[4,4,50,48,74,114,39,0],[6,1,51,43,73,114,42,4],[5,-2,49,39,71,112,42,10],
 [-2,1,42,44,67,111,33,2],[-7,4,38,47,64,110,30,7],[-13,9,34,50,60,107,27,15],[-15,12,33,54,59,103,27,19],
 [2,0,46,43,68,113,35,2],[6,-1,49,41,66,116,32,5],[11,1,51,42,65,119,29,8],[14,5,54,45,67,120,31,14],
 [0,-2,43,40,67,110,35,0],[-5,1,39,43,63,106,30,4],[-8,14,39,54,70,101,28,21],[-6,11,40,53,71,101,30,15],
 [2,-1,47,40,70,114,35,8],[5,2,51,42,72,114,39,4],[6,7,53,47,72,114,44,1],
 [4,13,51,54,69,113,49,0],[1,19,49,59,66,111,53,0],[-2,22,47,63,65,109,55,0]
],({stamp,pen,line,poly,oval},[x,y,b,h,c,tx,ty,fork],i)=>{
  pen(moss,[106,78,6],[103,61,6],[94,ty+10,4],[tx-7,ty-3,2],[tx,ty,.35]);
  pen(moss,[18,84,8],[33,66,10],[57,66,11],[84,69,11],[102,75,9]);
  pen(moss,[25,92,7],[38,80,10],[59,85,11],[80,88,10],[104,76,8]);
  // Continue the curved scutes under both sides of the moving neck.
  for(const [u,v] of [[43,65],[68,67],[43,82],[68,86]])for(let k=0;k<3;k++){
    const a=u+5*k,b=v+k,s=u<60?-1:1;
    line(moss[1],a,b-8,a+2*s,b-5,a+3*s,b-1,a+s,b+4,a-s,b+6);
    line(moss[4],a-s,b-7,a+s,b-5,a+2*s,b-1,a,b+3);
    line(moss[5],a+s,b-3,a+2*s,b-1,a+s,b+1);
    line(moss[2],a+3*s,b-1,a+5*s,b-1);
  }
  stamp((u,v)=>v>=58&&(v>=96||u<43||u>82||v>87&&u<52));
  const spine=pen(moss,[41,91,9],[c-2,84,13],[c,62,13],[b,h,11],[b+4,h-14,10],[66+x,29+y,8]);
  for(let j=8;j<spine.length-12;j+=7){
    const [u,v,r]=spine[j], [w,z]=spine[j+2],len=Math.hypot(z-v,w-u)||1;
    const ax=(z-v)/len,ay=(u-w)/len;
    const q=(a,b)=>[u+r*a*ax-ay*b,v+r*a*ay+ax*b];
    for(const s of sides){
      line(moss[1],...q(s*.42,0),...q(s*.68,2),...q(s*.87,1));
      line(moss[4],...q(s*.46,-1),...q(s*.68,1));
    }
    line(moss[2],...q(-.36,0),...q(.04,1),...q(.44,0));
    line(moss[5],...q(-.34,-1),...q(.05,0),...q(.38,-1));
  }
  stamp((u,v)=>v>97 || v>91&&u<40);
  stamp((u,v)=>v<49&&u<=(v<26?93:84)&&(v<27||u>=59&&u>v+17||u>40&&v<34),x,y);
  if(i>=25)for(const side of sides)line(moss[1],69+x+side*3,29+y,69+x+side*7,26+y);
  if(fork){
    pen(wine,[69+x,43+y,1.3],[70+x,46+y+fork*.42,1.4],[69+x,46+y+fork,.8]);
    for(const s of sides)line(wine[4],69+x,46+y+fork,69+x+s*3,49+y+fork);
  }
});
// Heads speak in succession. The far head rises from behind the common
// breast. All three have their own hinge, crest, tongue and throat curve.
// Left, high and outer skull offsets, sternum pull and active jaw.
boss('forking-paths-hydra',[
 [0,0,0,0,0,0,0,0],[-2,1,1,0,0,-1,-1,1],[-3,3,2,2,1,-2,-1,1],
 [-1,2,2,3,2,-1,0,2],[1,0,1,2,2,1,1,3],[1,-1,0,1,1,1,1,0],
 [2,2,-2,2,-2,1,0,0],[4,3,-4,4,-5,2,-1,2],[-1,-2,-6,2,-4,-1,-3,1],[-4,-6,-5,-1,0,-5,-4,3],
 [-1,1,2,2,1,1,0,0],[-4,4,4,3,2,-1,-1,1],[-4,9,5,0,3,-4,-4,1],[-4,13,3,-2,1,-6,-6,1],
 [1,-1,-3,0,0,2,0,0],[3,-3,-7,2,2,5,2,2],[5,-4,-12,6,6,10,5,2],[6,-3,-15,10,9,13,7,3],
 [4,5,0,3,-2,4,1,2],[1,0,-3,1,3,-1,0,3],[-4,-8,-7,0,8,-8,-1,4],[-2,-6,-8,3,7,-6,-2,4],
 [2,0,2,1,1,-1,1,3],[3,4,1,3,0,1,1,2],[5,9,-2,5,-2,6,0,1],
 [6,14,-5,5,-4,11,-1,0],[5,18,-7,10,-7,15,-2,0],[3,21,-9,15,-8,18,-3,0]
],({stamp,pen,line,poly},[a,b,c,d,e,f,p,jaw])=>{
  pen(jade,[32,84,8],[46,79,14],[57,78,11],[78,88,7]);
  stamp((x,y)=>y>=65&&(y>87||x<34||x>56));
  function neck(knots){
    const path=pen(jade,...knots);
    for(let j=3;j<path.length-3;j+=5){
      const [x,y,r]=path[j],[u,v]=path[j+1],w=Math.hypot(v-y,u-x)||1;
      const dx=(v-y)/w*r*.48,dy=(x-u)/w*r*.48;
      line(moss[2],x-dx,y-dy,x,y+1,x+dx,y+dy);
      line(moss[5],x-dx,y-dy-1,x,y,x+dx,y+dy-1);
    }
  }
  function head(n,x,y,mask,ox,oy,s){
    stamp(mask,x,y);
    if(jaw===n||jaw===4){
      const u=x+ox,v=y+oy;
      poly(wine[0],u,v,u+10*s,v+2,u+9*s,v+8);
      line(wine[4],u,v+2,u+s*10,v+6,u+s*10,v+5);
      pen(jade,[u,v+2,2],[u+s*5,v+6,2.1],[u+s*10,v+8,1.4]);
      line(bone[5],u+s*8,v+1,u+s*8,v+4);
    }
  }
  neck([[46+p,58,8],[35+p,43,6],[30+a,24+b,5],[21+a,20+b,5]]);
  head(1,a,b,(x,y)=>x<28&&y<36,18,26,-1);
  neck([[47+p,55,7],[64+c,36+d,5],[67+c,15+d,5],[83+c,9+d,5]]);
  head(2,c,d,(x,y)=>x>77&&y<20,86,12,1);
  neck([[56,101,6],[43+p,87,9],[46+p,66,9],[54+p,48,8],[78+e,32+f,6],[96+e,28+f,5]]);
  head(3,e,f,(x,y)=>x>=90&&y>=22&&y<=42,100,34,1);
  stamp((x,y)=>y>=72&&x>51&&x<74);
});
