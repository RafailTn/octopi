import {boss,colors,sides,jade,gold,bone,wine,moss,violet,blue} from './bosses-ink.mjs';
// Confounder. Both crossbars stay in hand. Two strings lift the arms,
// one checks the skull and one leads the knee. Rigid upper trunk carried
// on a bent spine; the knees move on the opposite beat to the wrists.
// Bar heights, swings, leading knees, elbow lag, hood inclination.
const shirt=colors('190b20 613546 976e6c c8a39b f1d5bd fffff1');
const red=colors('17071a 500923 98152e de2d33 ff6745 ffcc88');
boss('confounder',[
 [53,52,0,0,1,6,0,0],[52,53,-1,1,2,5,-1,0],[51,55,-2,2,4,3,-2,-1],
 [52,56,-1,2,5,1,-1,-1],[54,55,1,1,4,2,0,0],[54,53,1,0,2,5,1,1],
 [56,55,0,0,0,3,1,2],[57,57,-1,1,1,1,3,3],[51,50,-2,3,4,4,0,1],[46,45,-1,2,7,8,-2,-1],
 [55,53,0,0,0,5,1,1],[50,54,-2,1,3,3,0,0],[43,55,-3,1,7,2,-3,-1],[39,56,1,0,11,0,-6,-2],
 [54,55,1,0,2,4,1,0],[56,49,1,2,1,6,0,0],[57,43,0,4,0,9,-2,-1],[57,38,0,1,0,12,-5,-2],
 [57,57,-1,2,0,1,2,3],[48,46,-3,3,5,6,-1,0],[36,37,-1,1,10,11,-7,-2],[40,39,2,-1,9,10,-4,-1],
 [49,47,1,-1,4,7,-1,1],[54,52,2,-2,2,4,1,3],[58,57,1,-1,0,1,3,4],
 [62,61,0,0,-2,-1,5,5],[65,65,-1,1,-4,-3,6,6],[66,67,-2,2,-5,-5,7,7]
],({stamp,pen,ball,line,poly},[l,r,a,b,m,n,h,f])=>{
  stamp((x,v)=>v>=52&&x>=(v<97?41:v<109?34:29)&&x<=(v<97?81:81)||v>=10&&v<52&&x>39&&x<83&&(v>38||Math.abs(x-63)>17),0,0);
  stamp((x,v)=>v<=42&&Math.abs(x-63)<19&&v>3,0,f);
  for(const s of sides){
    const y=s<0?l:r,u=s<0?22:101,t=s<0?a:b,k=s<0?m:n;
    const ex=u+s*7,ey=y*.38+6+h;
    pen(red,[64+s*20,18+f,9],[64+s*33,17+h,7],[ex,ey,5],[u,y-8,4]);
    for(const j of [0,1,2])pen(red,[64+s*(15+j*6),9+f,3],[64+s*(24+j*5),19+h,3.8],[64+s*(22+j*6),29+h+j*3,.4]);
    pen(gold,[u-13,y+1,2.4],[u,y,2.3],[u+13,y-1,2.4]);
    for(const j of [-1.5,-.5,.5,1.5])pen(red,[u+j*2,y-13,2.4],[u+j*5,y-7,2.8],[u+j*5,y+1,1.8],[u+j*4,y+3,.6]);
    const q=Math.min(81,y+19),x=u+t,hip=q+16,down=Math.max(0,y-57);
    for(const j of sides){
      const vx=x+j*12,vy=q+12-j*s*k*.78+down*.45;
      line(0x30162a,u+j*13,y,u+j*(13+down*.3),y+9,vx,vy);
      pen(shirt,[x+j*3,q+4,3.3],[x+j*11,q+6-j*s*k*.42,2.5],[vx,vy,1.9]);
      ball(bone,vx,vy,2.3);
      const kneex=x+j*(4+(j*s>0?k*.79:1)),kneey=hip+10-(j*s>0?k:0)-down*.42;
      const footx=kneex-j*(j*s>0?k*.85:1),footy=kneey+13;
      if(j*s>0)line(0x382033,u+j*7,y,u+j*8,y+18,kneex,kneey);
      pen(gold,[x+j*2,hip,3.5],[kneex,kneey,2.9],[footx,footy,1.8],[footx+j*3,footy+1,1.3]);
    }
    line(0x30162a,u,y,u+t*.4+down*.38,y+7,x,q);
    pen(shirt,[x,q+3,5],[x+t,hip-4,4.4],[x,hip,3.8]);
    ball(gold,x,hip,4);
    ball(bone,x,q,4.9);
    line(bone[0],x-2,q,x-1,q,x+1,q+1,x+2,q);
  }
});
// Mimic. Hinge pins stay in the rim, front rail rises and falls. Mouth
// interior and both tooth rows are painted before the protruding tongue.
// Lid lift, tongue bend and tip, curl, raised brow, lateral jaw pressure.
const rose=colors('240b1c 751735 ab2852 e74c7d ff87ac ffc5cd');
boss('mediator-mimic',[
 [0,0,75,118,0,0,0],[1,1,76,117,1,0,0],[2,2,77,115,3,-1,0],
 [2,3,78,114,4,-1,1],[1,2,77,116,3,0,1],[0,1,76,118,1,0,0],
 [-2,1,75,116,2,1,0],[-4,3,73,113,4,2,1],[1,4,72,109,6,0,1],[6,2,69,105,7,-2,0],
 [-1,0,74,116,1,0,0],[-5,-2,71,107,3,1,-1],[-11,-4,65,86,7,3,-2],[-15,-6,64,68,6,4,-2],
 [1,2,76,117,1,-1,1],[3,6,82,114,3,-1,2],[5,11,93,108,5,-2,3],[6,14,100,98,9,-2,4],
 [-4,-2,74,109,5,1,0],[3,-3,68,101,6,-1,0],[9,-7,57,95,11,-3,-1],[7,-5,59,101,9,-2,-1],
 [3,0,72,114,3,0,0],[0,-2,70,108,4,1,0],[-4,-3,68,99,5,1,-1],
 [-10,-4,66,85,5,2,-1],[-15,-4,65,73,5,4,0],[-19,-2,64,68,3,5,0]
],({stamp,pen,ball,line,poly,oval},[lift,b,x,y,c,g,t])=>{
  stamp((u,v)=>v>=74&&(u<57||u>89)||v>=69&&(u<28||u>104));
  poly(wine[0],14,42-lift,114,42-lift,111,77,68,91,16,78);
  for(const s of sides){
    pen(gold,[64+s*51,69,5],[64+s*47,55-lift*.5,4.4],[64+s*52,39-lift,5]);
    ball(gold,64+s*51,70,5);
    pen([0x160b20,0x331933,0x562948,0x713254,0x924e72,0xaf6687],[64+s*18,90,12],[64+s*9,99,10],[64,100,10]);
  }
  pen(gold,[12,78,5],[35,80,5],[65,86,6],[94,80,5],[116,76,5]);
  for(let i=-4;i<=4;i++){
    const u=64+i*9,v=82-Math.abs(i)*1.6;
    poly(bone[2],u-4,v,u+4,v,u,v-10);
    poly(bone[5],u-2,v-2,u+2,v-2,u,v-9);
  }
  pen(gold,[47,86,3],[49,102,3],[64,106,3],[85,102,3],[86,85,3]);
  const depth=61-lift*.24;
  if(y>70){
    const path=[[59+t,depth,11],[69+b,depth+(y-depth)*.37,13],[x-5,y-4,8],[x+3,y,4.6],[x+10,y-4-c,1.1]];
    pen(rose,...path);
    pen(wine,[59+t,depth-1,1],[68+b,depth+(y-depth)*.37,1.4],[x-6,y-4,.3]);
    // The tongue retracts behind the moving upper gum. The window
    // between the eyes stays in shadow even on the way into a bite.
    poly(wine[0],42+t,42-lift,86+t,42-lift,86+t,51-lift,64+t,53-lift,42+t,51-lift);
  }
  stamp((u,v)=>v<46||v<53&&(u<52||u>81),t,-lift);
  for(const s of sides){
    const u=64+s*22+t,v=47-lift+g*.3;
    oval(wine[0],u,v,12,6);
    oval(0xc63514,u,v,8,4);
    oval(0xff9e0a,u,v,6,3);
    oval(0xffff86,u,v,3,2);
  }
  pen(wine,[24+t,51-lift,2],[64+t,53-lift,2],[104+t,51-lift,2]);
  for(let i=-5;i<=5;i++){
    const u=64+i*7.7+t,v=55-lift-Math.abs(i)*.65,len=Math.min(9+lift*.3,8+(Math.abs(i)===3?5:0));
    poly(bone[2],u-4,v-2,u+4,v-2,u,v+len);
    poly(bone[5],u-2,v,u+2,v,u,v+len-1);
  }
  for(const s of sides){
    pen(gold,[64+s*5+t,45-lift+g*.4,2],[64+s*22+t,40-lift+g*.4,2.5],[64+s*37+t,38-lift,1]);
  }
});
// Collider. Stone shoulders slide on two exposed pins; chamfered
// forearms move in front of the thighs. The arrows converge on the yoke.
// Fists x/y, shoulder compression, arrows left and right, skull drop.
const slate=colors('0a081d 172044 2a416f 43649c 7ca5d8 c7ebff');
const facets=colors('192654 233462 304779 3b568e 5273b0 6589c6 8eb7f2');
boss('collider-golem',[
 [16,84,111,84,0,0,0,0],[16,83,111,82,-1,1,0,-1],[17,81,110,80,-2,2,1,-1],
 [18,81,109,81,-2,2,2,-2],[18,82,110,83,-1,1,2,-1],[17,84,111,85,0,0,1,0],
 [16,86,111,86,2,2,2,1],[15,88,112,88,4,4,4,3],[16,80,111,80,1,7,7,2],[20,72,107,72,-2,9,9,0],
 [15,85,110,83,1,0,1,1],[18,77,111,84,-1,3,1,0],[24,67,113,86,-3,8,2,-2],[32,61,113,88,-4,12,2,-3],
 [17,82,112,85,1,1,0,1],[16,84,109,78,0,1,4,0],[14,86,102,68,-2,2,8,-2],[14,88,94,62,-4,2,12,-3],
 [18,87,109,87,3,3,3,2],[19,73,108,74,-1,6,6,-1],[29,60,98,61,-5,9,9,-4],[27,55,100,56,-4,8,8,-3],
 [18,78,109,78,-1,5,5,0],[17,83,110,83,1,4,4,2],[17,87,110,87,3,3,3,4],
 [19,91,108,91,6,2,2,7],[22,94,105,94,8,1,1,10],[24,96,103,96,9,0,0,12]
],({stamp,pen,ball,line,poly},[l,y,r,z,h,a,b,f],i)=>{
  stamp((x,v)=>v>=101||v>=65&&Math.abs(x-64)<31);
  function stone(x,y,w,d){
    const c=Math.min(5,w*.4,d*.5);
    for(const [color,n] of [[slate[0],0],[slate[2],1],[slate[3],3]]){
      const u=w-n,v=d-n;
      poly(color,x-u,y-v+c,x-u+c,y-v,x+u-c,y-v,x+u,y-v+c,x+u,y+v-c,x+u-c,y+v,x-u+c,y+v,x-u,y+v-c);
    }
    line(slate[4],x-w+2,y+d-c,x-w+2,y-d+c,x-w+c,y-d+2,x+w-c,y-d+2);
    line(slate[5],x-w+3,y-d+c,x-w+c,y-d+3);
    line(slate[1],x-w+c,y+d-2,x+w-c,y+d-2,x+w-2,y+d-c,x+w-2,y-d+c);
    if(w<9)return;
    // Carry the engraved stone's blue planes into the moving blocks.
    // Each chip is anchored in block coordinates, including the wrist.
    const l=x-w+3,r=x+w-3,t=y-d+3,b=y+d-3;
    poly(facets[2],l+2,b-2,x+2,y+2,r-1,y-2,r-1,b-2,r-4,b,x-1,b);
    poly(facets[1],x+1,b,r-4,b-3,r-1,b-5,r-1,b-2,r-4,b);
    poly(facets[4],l,t+3,l+3,t,r-3,t,x+2,t+3,x-1,t+3,l+3,y+1,l,y+1);
    line(facets[5],l+1,t+3,l+4,t+1,x-1,t+1);
    line(facets[6],l+1,t+4,l+3,t+2);
    line(facets[3],x-2,y+2,x+1,y,x+3,y+1);
    if(w===10||w===12){
      line(facets[1],r-3,t,r-4,t+3,r-6,t+4);
      line(facets[5],r-2,t,r-3,t+3);
    }
  }
  stone(64,53+h,28,21);
  stamp((x,v)=>v>47&&v<77&&Math.abs(x-64)<23,0,h);
  for(const s of sides){
    pen(slate,[64+s*18,78,11],[64+s*27,89,12],[64+s*31,106,10]);
    stone(64+s*28,90,12,10);
    stone(64+s*32,103,10,9);
    const u=s<0?l:r,v=s<0?y:z,ex=64+s*(46-(84-v)*.1),ey=64+h*.75+(v-84)*.36;
    const compress=i===19?1:i===20?2:0;
    const sx=64+s*(34-compress),sy=29+h+compress;
    pen(slate,[64+s*19,31+h,12],[sx,sy,13],[ex,ey,9],[u,v,8]);
    stone(64+s*19,42+h,12,13);
    stone((sx+ex)/2,(sy+ey)/2,11,11);
    stone(sx,sy,15,12);
    poly(slate[4],sx-11,sy-7,sx-5,sy-10,sx+8,sy-10,sx+11,sy-7,sx,sy-3);
    poly(facets[5],sx-9,sy-6,sx-6,sy-9,sx+5,sy-9,sx+1,sy-6,sx-3,sy-4);
    line(facets[6],sx-9,sy-7,sx-4,sy-9,sx,sy-8);
    line(slate[5],sx-9,sy-7,sx-6,sy-8);
    line(facets[2],sx+1,sy+2,sx-2,sy-1,sx-5,sy-1);
    line(slate[1],sx-10,sy+8,sx+3,sy+1,sx+8,sy-9);
    line(slate[4],sx-9,sy+9,sx+4,sy+2,sx+9,sy-8);
    ball(slate,ex,ey,10);
    stone((u+ex)*.5,(v+ey)*.5,12,9);
    stone(u,v,13,12);
    for(let j=-1;j<2;j++)stone(u+j*7.3,v+4,4.4,6);
  }
  // The head and shoulder plates settle at different rates. Bridge
  // the exposed gap with the shadow of the jaw and a split collar.
  for(const s of sides){
    poly(facets[1],64,38+f,64+s*8,37+f,64+s*7,47+h,64,44+h);
    poly(facets[3],64+s,43+f,64+s*6,41+f,64+s*6,47+h,64+s,44+h);
    line(facets[5],64+s*3,45+h,64+s*6,46+h);
  }
  stamp((x,v)=>v<40&&Math.abs(x-64)<13,0,f);
  for(const s of sides){
    const u=64+s*(15-(s<0?a:b)),v=47+h;
    const p=(x,y)=>[u+s*x,v+y];
    for(const [col,w] of [[slate[0],3],[slate[3],2],[0xe1e7fa,1]]){
      const reach=45;
      for(let j=-w;j<=w;j++)line(col,...p(3,j),...p(reach,j));
      poly(col,...p(0,-w),...p(10,-6-w),...p(8,0),...p(10,6+w),...p(0,w));
      for(const d of sides)for(let k=0;k<3;k++)line(col,...p(reach-5-3*k,0),...p(reach-2-3*k,5*d));
    }
  }
});
// Chimera. Goat dips to nip, snake counters from behind the mane. The
// fixed hindquarters and four contacts support the lion's heavy head.
// Goat offset, serpent offset, lion lean and bow, gape, tail bend.
boss('simpsons-chimera',[
 [0,0,0,0,0,0,0,0],[-1,1,1,-1,0,-1,1,1],[-2,2,2,-2,1,-2,2,2],
 [-1,3,2,-1,2,-1,3,2],[1,2,1,1,1,0,2,1],[1,1,0,1,0,1,0,0],
 [2,3,-2,2,0,2,-1,-1],[4,5,-4,4,1,3,-2,-2],[3,1,-3,0,0,0,2,0],[1,-3,-1,-4,-1,-3,5,2],
 [1,2,-1,-1,1,0,0,0],[-1,5,0,-3,3,-1,1,-1],[-3,11,2,-4,5,-2,3,-2],[-2,16,3,-4,6,-2,4,-3],
 [-1,-1,1,2,-1,1,0,1],[1,-2,3,6,-3,0,1,2],[3,-3,4,12,-5,-1,3,3],[4,-3,3,16,-6,-2,5,4],
 [3,6,-3,5,0,4,-2,0],[0,2,1,1,-1,0,5,2],[-2,-3,4,-4,0,-6,9,4],[-3,-2,4,-2,1,-4,7,3],
 [1,0,1,1,1,-2,3,1],[3,3,-2,2,2,1,1,0],[5,7,-5,6,1,5,-1,-1],
 [7,11,-8,10,0,9,-2,-3],[8,14,-10,13,-1,12,-3,-4],[9,16,-11,15,-1,14,-4,-5]
],({stamp,pen,ball,line,poly,oval},[a,b,c,d,x,y,j,t],i)=>{
  stamp((u,v)=>v>89||v>83&&u<37||v>85&&u>95||v>62&&Math.abs(u-64)<34);
  pen(gold,[34,88,10],[16+t,81,5],[14+t,69,4],[25+a,58,4]);
  pen(bone,[42,74,13],[31+a*.5,56+b*.5,10],[39+a,36+b,11],[29+a,29+b,9]);
  stamp((u,v)=>u<56&&v<53&&(v<23||u<47&&v<39||u<35),a,b);
  const p=pen(jade,[92,89,10],[110+t*.6,72,9],[109+c*.6,53+d*.44,8],[91+c,33+d,6],[97+c,24+d,6],[108+c,23+d,5]);
  for(let k=4;k<p.length-10;k+=6){
    const [u,v]=p[k];line(moss[4],u-3,v-2,u+1,v+1,u+4,v);
  }
  stamp((u,v)=>u>98&&v<=43,c,d);
  if(i>=15&&i<=21)line(wine[4],113+c,37+d,117+c,42+d,115+c,46+d);
  for(const s of sides){
    pen(gold,[64+s*18,78,15],[64+s*26,84,10],[64+s*29,98,8],[64+s*30,106,7]);
    pen(gold,[64+s*13+x,46+y,11],[64+s*31+x,57+y,9],[64+s*39+x,77+y,.5]);
  }
  stamp((u,v)=>v>=23&&v<112&&Math.abs(u-66)<(v<27?8:v<42?18:v<81?28:v<96?21:14),x,y);
  const u=66+x,v=77+y;
  if(j>0){
    oval(wine[0],u,v,7,6+j*.68);
    oval(wine[3],u,v+4+j*.61,4,2);
    for(const s of sides)poly(bone[5],u+s*3,v-6,u+s*6,v-7,u+s*4,v);
    pen(gold,[u-8,v+1,1],[u,v+9+j*.63,3.8],[u+8,v+1,1]);
  }else if(j<0){
    pen(bone,[u-7,v-2,2],[u,v+6+j,4],[u+7,v-2,2]);
    line(wine[0],u-6,v-2,u,v+j*.5,u+6,v-2);
  }
});
