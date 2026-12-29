import {boss,colors,sides,jade,gold,bone,wine,moss,violet,blue} from './bosses-ink.mjs';
// Phantom. Straight lintel fixed. Arms gather a sleeve at opposite
// thresholds, loose ribbons pulling through after the wrists have stopped.
// Wrist centres, veil pull, tip curl, glance beneath the lintel.
const sea=colors('0a081d 042336 01515e 139990 41e9cd cafffc');
boss('flat-prior-phantom',[
 [25,86,103,86,0,0,0],[24,84,102,87,-1,2,-1],[25,82,100,86,-3,3,-2],
 [27,83,100,84,-2,4,-1],[28,85,101,83,1,3,0],[27,86,103,84,2,1,1],
 [23,88,105,88,0,-1,1],[20,90,108,89,-2,-3,2],[25,83,100,82,-4,-1,0],[33,75,94,77,-3,4,-2],
 [24,88,105,86,0,2,0],[30,82,106,84,-2,3,-1],[39,74,108,83,-6,5,-2],[48,70,109,84,-10,6,-3],
 [24,85,104,89,1,0,1],[21,83,96,81,4,-3,2],[20,84,86,74,8,-4,3],[22,86,78,68,12,-7,4],
 [34,88,93,89,2,0,1],[25,76,103,77,-1,4,0],[12,64,115,65,-5,9,-3],[14,69,113,68,-7,8,-2],
 [25,81,102,82,2,4,0],[30,86,97,87,5,0,1],[36,89,90,90,7,-4,2],
 [42,88,84,89,6,-7,3],[49,85,79,86,4,-9,4],[54,82,74,83,2,-10,5]
],({stamp,pen,line},[l,y,r,z,t,c,g])=>{
  for(const s of sides){
    const p=(u,v,w)=>[64+s*u,v,w];
    pen(sea,p(31,35,6),p(34,54,4),p(24,62,3),p(34+t*s,68,2),p(31+t*s,76,.4));
  }
  pen(sea,[42,39,12],[56+t*.4,66,13],[71+t,87,9],[63+c,101,6],[43+c,109,4],[35+c,118,2],[42+c,125,.4]);
  for(const j of [-1,0,1]){
    pen(sea,[46+j*9,39,5],[51+j*7+t*.4,63,4],[70+j*6+t,78,4],[78+j*4+c,92,2.4],[67+c+j*3,105,.3]);
    line(sea[4],42+7*j,44,55+7*j+t*.4,66,68+7*j+t,77);
  }
  for(const s of sides){
    const u=s<0?l:r,v=s<0?y:z,elbow=64+s*(55-Math.max(0,39-Math.abs(64-u))*.48);
    pen(sea,[64+s*49,39,6],[elbow,56+(v-86)*.38,4.7],[u+s*4,v-5,3],[u,v,4]);
    for(const k of [-1.5,-.5,.5,1.5]){
      const a=u+k*5,d=v+14-Math.abs(k)*2;
      pen(sea,[u+k*1.6,v,2.3],[a,v+4,1.65],[a-k*2,d,1.4],[a-s*7,d+4+c*.27,.3]);
    }
  }
  stamp((x,v)=>v<=42||v<=52&&Math.abs(x-64)<(54-v)*1.3);
  for(const s of sides)line(sea[5],64+5*s+g*.4,38,64+6*s+g*.4,39);
});
// Ogre. Remove all airborne pebbles before moving either fist. Rebuild
// sleeves, armpits and the hidden ribs; both planted feet hold their pose.
// Left and right knuckles, shoulders, belly shear, head follow-through.
const cloth=colors('160c22 552e44 946274 c1969b f0c5b7 fff7dc');
boss('overdispersion-ogre',[
 [14,61,113,61,0,0,0],[13,60,112,62,-1,-1,0],[13,58,112,61,-2,-1,-1],
 [14,59,114,59,-2,0,-1],[15,61,114,58,-1,1,0],[15,62,113,60,0,1,1],
 [16,65,112,65,2,0,1],[18,68,109,68,4,-1,2],[17,59,110,60,1,-1,0],[16,49,111,51,-3,1,-2],
 [14,64,112,60,1,0,0],[17,57,114,63,0,2,-1],[26,47,114,67,-2,4,-3],[35,43,112,70,-3,6,-4],
 [15,60,111,65,2,-1,1],[13,63,107,55,0,-3,0],[13,67,98,46,-2,-5,-2],[15,70,88,42,-3,-6,-4],
 [17,69,110,70,5,0,3],[16,57,111,56,1,0,0],[20,35,107,35,-4,1,-3],[19,41,108,42,-3,2,-2],
 [14,55,112,57,-1,1,-1],[15,61,111,62,1,0,0],[17,67,110,68,3,-1,2],
 [20,75,108,76,6,-2,4],[24,81,105,83,8,-2,6],[27,84,102,86,9,-1,8]
],({stamp,pen,ball,line,poly},[l,y,r,z,h,t,f])=>{
  stamp((x,v)=>v>=78);
  pen(cloth,[32,84,7],[63,93,9],[96,84,8]);
  for(const s of sides)pen(cloth,[64+s*18+t,53+h,8],[64+s*27+t,73+h*.4,10],[64+s*34,86,6]);
  ball(gold,65+t,67+h*.6,32);
  stamp((x,v)=>v>=37&&v<96&&Math.abs(x-64)<(v<59?25:33),t,Math.round(h*.65));
  stamp((x,v)=>v>=82&&v<100&&Math.abs(x-64)>29);
  pen(cloth,[41+t,37+h,6],[52+t,47+h,5],[67+t,50+h,4],[91+t,67+h,3]);
  stamp((x,v)=>v>4&&v<46&&Math.abs(x-64)<(v<29?30:23),t,f);
  for(const s of sides){
    const u=s<0?l:r,v=s<0?y:z,a=64+s*30+t,b=41+h;
    const ex=64+s*(43-Math.abs(v-61)*.12),ey=50+(v-61)*.55+h*.4+Math.max(0,55-v)*.86;
    ball(gold,a,b,12);
    pen(gold,[a,b,9],[ex,ey,9],[u,v,7]);
    ball(gold,ex,ey,9);
    const spread=v<50?1.27:1;
    ball(gold,u,v,10*spread);
    for(let i=0;i<4;i++){
      const k=i-1.5;
      pen(gold,[u+s*3,v+k*4,4*spread],[u-s*3,v+k*4+2,3.8*spread],[u-s*6,v+k*4+1,2.2*spread]);
    }
    pen(gold,[u-s*6,v-7,4],[u-s*7,v,3.8],[u-s*3,v+2,2.4]);
  }
});
// Djinn. The taper starts exactly at the spout and feeds into the far hip.
// Hands, counter-twist, smoke eddy and loose ends of the sash.
const olive=colors('0b081b 302725 5b5f16 9fa826 dce35a fffee1');
const silk=colors('130d20 443557 83719d b6a2cc e2d6ef fffefb');
const djinn=[
 [23,45,103,55,0,0,0],[22,43,104,57,-1,2,-1],[22,42,103,58,-2,5,-2],
 [24,43,102,57,-1,6,-3],[25,46,101,55,1,4,-2],[24,47,102,54,1,1,-1],
 [25,49,100,58,1,-2,1],[29,52,97,60,2,-5,2],[24,44,103,51,-1,-7,4],[20,36,106,42,-3,-5,6],
 [25,47,103,54,1,1,0],[22,40,104,57,-1,4,-2],[19,31,104,60,-4,8,-5],[18,26,102,61,-6,9,-7],
 [21,44,100,57,0,-1,1],[22,47,105,50,2,-4,3],[24,51,108,42,5,-8,6],[25,53,108,35,7,-10,8],
 [29,52,95,60,0,2,2],[21,40,105,48,-1,5,0],[16,27,110,31,-2,9,-5],[18,30,108,35,-1,8,-7],
 [21,42,104,50,2,-3,3],[26,47,99,53,3,-7,6],[32,52,93,56,2,-9,7],
 [38,56,87,58,0,-6,5],[45,58,81,59,-2,0,3],[51,60,76,61,-3,4,0]
];
boss('divergence-djinn',djinn,({stamp,pen,ball,line},[l,y,r,z,t,c,f],i)=>{
  stamp((x,v)=>v>=108&&x<65);
  pen(olive,[61,112,1],[65+c*.3,104,1.8],[48+c,99,3],[38+c,92,4.6],[48+c,85,7],[65+c,81,10],[45+t,68,13],[60+t,50,14]);
  for(const s of sides)
    pen(olive,[52+t,64,5],[47+s*22+c,70,4],[46+s*26+c,78,2.4],[48+s*17+c,77,.3]);
  // Restart each gesture from rest. The short eddy follows the sash.
  const previous=[6,10,14,18,22].includes(i)?0:i===0?5:i-1;
  const lag=djinn[previous][6];
  pen(olive,[60+t,76,4],[31+c,84,3.2],[23+c,92,1.9],[29+c,96,1],[33+c,93,.3]);
  pen(olive,[60+t,76,4],[71+c,81+lag*.45,3],[78+c,87+lag,1.5],[74+c,90+lag,.3]);
  stamp((x,v)=>v<=60&&x>34&&x<92,t,0);
  pen(gold,[44+t,54,4],[55+t,58,5],[67+t,56,4]);
  for(const j of [1,0])pen(silk,[64+t,56,4],[75+t,66+j*3,5],[96+j*5,73+f+j*4,4],[85+j*2,85+f+j*4,.3]);
  for(const s of sides){
    const u=s<0?l:r,v=s<0?y:z,ex=64+39*s,ey=v*.55+(s<0?6:9);
    pen(olive,[64+t+s*20,24,9],[ex-s*5,ey-4,9],[ex,ey,9],[u,v,6]);
    ball(olive,64+t+s*20,24,10);
    pen(gold,[ex,ey,10],[ex*.48+u*.52,ey*.48+v*.52,9]);
    ball(olive,u,v,6);
    for(const j of [-1.5,-.5,.5,1.5]){
      const a=u+j*7,b=v+10-Math.abs(j)*2;
      pen(olive,[u+j*2,v,3],[a,v+3,2.7],[a+j,b,2],[a-j,b+5,.8]);
      line(bone[5],a+j,b,a-j,b+5);
    }
  }
});
// Kraken. Two distal hooks, two lateral loops and four grasping arms.
// Wide sweeps start at the shoulder. The inner hooks curl a beat later.
// Left/right lateral reach, outer hook lift, inner curl, mantle sink, gaze.
const coral=colors('130a20 470f30 8b284a cf4052 f87c68 ffd9a2');
boss('overfit-kraken',[
 [0,0,0,0,0,0,0,0],[1,-1,-3,1,2,-1,-1,-1],[3,-2,-5,3,4,-3,-2,-1],
 [4,-1,-4,4,5,-4,-1,0],[2,1,-1,3,3,-4,0,1],[0,2,1,1,1,-2,1,1],
 [-1,-2,2,3,-2,0,2,0],[-3,-4,4,5,-4,-2,3,0],[0,-1,-2,0,1,2,0,-1],[4,3,-9,-6,6,5,-3,-2],
 [-1,1,2,-1,-1,1,1,-1],[2,0,-6,1,3,0,-1,-2],[4,-2,-17,4,10,-3,-3,-3],[5,-3,-23,6,14,-4,-4,-3],
 [1,-1,0,3,1,-2,1,1],[-1,1,2,-5,-1,5,0,2],[-3,4,4,-15,-3,9,-2,3],[-4,5,6,-21,-4,15,-3,3],
 [-3,-4,5,5,-3,-4,3,0],[1,1,-10,-9,6,5,-1,0],[5,5,-26,-24,14,13,-6,0],[4,4,-21,-20,11,12,-5,0],
 [2,3,-5,-7,4,6,-2,1],[0,1,0,-1,0,1,1,1],[-2,-1,3,2,-3,-1,3,0],
 [-5,-4,5,4,-5,-4,6,-1],[-8,-7,7,6,-7,-6,8,-1],[-10,-9,8,7,-8,-7,9,0]
],({stamp,pen,ball,line},[l,r,y,z,a,b,h,g],i)=>{
  for(const s of sides){
    const u=s<0?l:r,v=s<0?y:z,k=s<0?a:b;
    const P=(x,y,w)=>[64+s*x,y,w];
    const tuck=(s<0?[2,6,7]:[0,-2,3])[i-19]??0;
    pen(wine,P(13,73+h,8),P(39+u,51+h*.5,5),P(42+u,33+v*.64,4),P(33+u-tuck*.35,32+v*.64,3),P(34+u-tuck,39+v*.64+tuck*.45,.7));
    pen(wine,P(11,70+h,9),P(35,72+h,8),P(50+u,63+v*.77,6),P(52+u,72+v*.83,4),P(47+u,79+v*.85,1.4));
    pen(wine,P(8,69+h,8),P(24,93+h*.36,6),P(38+u,106+v*.6,5),P(46+u,98+v*.6,3),P(40+u,92+v*.6,.5));
  }
  for(const s of sides){
    const u=s<0?l:r,v=s<0?y:z,k=s<0?a:b;
    const P=(x,y,w)=>[64+s*x,y,w];
    const arm=(...knots)=>{
      const path=pen(coral,...knots);
      for(let j=12;j<path.length-8;j+=8){
        const [x,y,w]=path[j];
        ball(bone,x-s*w*.42,y+w*.25,w*.29);
      }
    };
    arm(P(14,72+h,9),P(29,78+h,9),P(40+u,85+v*.46,8),P(47+u,108+v,5.4),P(52+u,111+v,3),P(50+u,102+v-k*.75,.6));
    arm(P(5,70+h,10),P(12,86+h*.5,9),P(24+k*.42,98-k*.55,8),P(17+k*.74,111-k*.82,6),P(23+k*.8,118-k*.52,3),P(32+k*.56,115-k*.66,.6));
  }
  stamp((x,v)=>v<74&&Math.abs(x-65)<(v<42?27:v<57?25:17),0,h);
  for(const s of sides){
    if(i>=25)pen(wine,[64+s*5,68+h,2],[64+s*11,64+h,4],[64+s*15,59+h,1]);
    else line(gold[5],64+s*10+g,61+h,64+s*9+g,64+h);
  }
});
