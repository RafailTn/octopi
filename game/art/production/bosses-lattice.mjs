import {boss,blue,violet,bone,gold,colors,moss,sides,wine} from './bosses-ink.mjs';
// Forearms supinate as the other palm descends. Held cubes are trapped
// against the fingertips. Left/right palms, elbow delay, face, squeeze.
boss('commutator-imp',[
 [22,56,104,56,0,0,0],[21,54,104,57,-1,0,1],[21,53,105,58,-1,-1,1],
 [22,54,106,57,0,-1,2],[23,57,105,55,1,0,1],[23,58,104,54,1,1,0],
 [24,59,103,59,2,2,1],[26,61,101,60,3,2,3],[24,54,104,55,0,0,3],[20,49,107,48,-3,-1,2],
 [21,57,104,55,1,1,2],[19,51,103,57,-1,0,1],[17,43,101,60,-4,-1,0],[18,39,99,63,-7,-2,-1],
 [22,55,105,59,1,1,2],[24,58,109,52,-1,0,1],[26,62,110,45,-3,-1,0],[29,64,108,38,-5,-1,-1],
 [26,62,101,63,4,3,3],[20,51,108,52,-1,0,2],[15,40,111,42,-7,-2,-1],[17,44,110,47,-5,-1,0],
 [21,48,105,49,-2,0,1],[24,53,102,55,0,1,2],[27,58,99,60,2,3,3],
 [29,65,97,66,5,4,4],[33,71,94,71,8,5,5],[36,74,92,75,10,6,6]
],({stamp,pen,ball,line,poly},[l,y,r,z,t,f,squeeze])=>{
  stamp((x,v)=>v>=80||v>=65&&x>=39&&x<=87);
  stamp((x,v)=>v<69&&x>=(v<20?32:v<43?39:33)&&x<=(v<20?96:v<43?88:93)&&!(v>=58&&Math.abs(x-63)>25),0,f);
  for(const s of sides){
    const u=s<0?l:r,v=s<0?y:z,ex=63+s*(29+Math.max(0,55-v)*.33),ey=70+t+(v-55)*.32;
    pen(violet,[63+s*20,63+f,5],[ex,ey,4.2],[u,v+4,3.8],[u,v,4.7]);
    pen(bone,[63+s*21,64+f,2.4],[ex,ey,2.6],[u,v+4,1.9]);
    ball(gold,63+s*21,63+f,3.8);
    const h=v-15;
    poly(blue[0],u-11,h-6,u,h-13,u+11,h-6,u+11,h+6,u,h+13,u-11,h+6);
    poly(0x2887c8,u-10,h-6,u,h,u,h+11,u-10,h+5);
    poly(0x165290,u+10,h-6,u,h,u,h+11,u+10,h+5);
    poly(0x72d9ff,u-10,h-6,u,h-12,u+10,h-6,u,h);
    for(const d of sides){
      line(0x87edff,u,h,u+d*9,h+5,u+d*9,h-5,u,h+10);
      line(0xe5ffff,u,h,u+d*9,h-6,u,h-11);
    }
    line(0xf7ffff,u,h-9,u,h+10);
    ball([0x459ad7,0x68c8ef,0x84ebff,0xb7f8ff,0xeafaff,0xffffff],u,h-5,5);
    for(const j of [-1,0,1]){
      const a=u+j*(9-squeeze*.45);
      pen(violet,[u+j*2,v+2,2.8],[a,v-2,2.3],[a+j,v-6-squeeze*.45,1.8],[a-j*3,v-10-squeeze*.55,.6]);
      line(bone[5],a+j,v-6-squeeze*.45,a-j*3,v-10-squeeze*.55);
    }
  }
});
// Shade. Two sleeves gather at different points on the vanishing line;
// hidden lattice extends through the shoulders and into the trailing hem.
// High palm, low palm, last fold x/y, hem flare, hood recoil.
const acid=colors('0e0a1a 2a2a27 65672c a9ac47 e6e885 fffccb');
boss('singular-shade',[
 [85,35,20,78,112,13,0,0],[87,34,21,76,110,12,1,0],[89,34,22,74,107,12,2,-1],
 [88,36,23,75,105,14,2,-1],[86,37,22,78,106,16,1,0],[84,36,20,79,110,15,0,1],
 [82,37,22,80,113,17,-2,2],[80,40,25,81,112,20,-3,3],[86,31,20,76,109,17,0,1],[90,25,16,71,103,11,4,-1],
 [87,36,20,80,112,14,1,1],[92,31,22,81,109,10,2,0],[98,23,25,82,103,7,3,-2],[100,20,27,84,96,7,4,-3],
 [84,34,22,76,111,15,1,0],[81,33,27,69,114,19,3,-1],[78,31,36,62,115,22,4,-1],[76,29,44,59,113,24,5,-2],
 [80,41,26,82,111,19,-3,3],[88,30,17,73,109,11,3,0],[98,20,16,60,98,6,7,-4],[95,24,16,65,95,8,6,-3],
 [89,31,17,74,108,11,3,-1],[83,37,22,79,113,16,1,1],[77,43,28,82,116,24,-2,4],
 [72,53,34,87,117,35,-4,7],[66,62,39,90,114,44,-6,10],[61,69,45,92,110,52,-7,12]
],({stamp,pen,line,poly},[x,y,u,v,a,b,h,f])=>{
  pen(acid,[81,76,10],[101,61,5],[120,44,2.7],[117,24+b*.32,1.7],[a,b,.6]);
  stamp((x,y)=>x<107&&y>=54&&(x>44||y>=107&&x>30)&&!(x>84&&y<63));
  pen(acid,[44,47,19],[60,53,21],[79,66,15],[94,69,6]);
  for(let i=0;i<5;i++){
    const t=i*8;
    line(acid[2],38+t,34+f,44+t,54,52+t,71,57+t,78);
    line(acid[4],39+t,34+f,45+t,54,53+t,71);
  }
  stamp((x,y)=>y<55&&(x<68&&x>8&&y<50),0,f);
  pen(acid,[44,57,14],[53,91,16],[42+h,107,9],[24+h,115,4],[22+h,123,.4]);
  for(let n=0;n<4;n++){
    line(acid[2],35+n*6,57,42+n*7,87,40+n*6,98,35+n*4+h,107);
    line(acid[2],41,66+n*10,50,73+n*10,64,76+n*9);
  }
  for(const [px,py,sx,sy,d] of [[x,y,62,42+f,1],[u,v,23,53+f,-1]]){
    const ex=(px+sx)*.5+(d>0?6:-9),ey=(py+sy)*.5-(d>0?8:7);
    pen(acid,[sx,sy,8],[ex,ey,10],[px,py,6]);
    for(const k of [-1,1])line(acid[2],sx+k*3,sy,ex+k*4,ey,px+k*3,py);
    for(const j of [-1.5,-.5,.5,1.5]){
      const dx=d>0?.92:j*.44,dy=d>0?j*.46:1;
      pen(acid,[px+j*2,py+j*2,3.1],[px+dx*10,py+dy*10-3,3.2],
        [px+dx*18+h*.4,py+dy*17-2,2.3],[px+dx*20+h*.32,py+dy*17+4,.4]);
    }
  }
});
// Wyvern, metacarpals follow the high joint into the downstroke.
// Left and right claw height, folded span, haunch drop, helm tilt.
const night=colors('090720 191448 313179 595cb4 999aef e6e6ff');
boss('saddle-wyvern',[
 [14,15,0,0,0],[12,14,0,-1,0],[11,12,1,-1,-1],[13,11,2,0,-1],[16,13,2,1,0],[16,15,1,1,1],
 [18,17,3,2,0],[22,23,6,3,-1],[15,17,2,0,-2],[10,9,0,-2,-1],
 [16,13,1,1,0],[10,17,0,-1,-2],[8,23,0,-2,-3],[9,27,1,-2,-4],
 [14,18,1,1,1],[19,12,1,0,2],[25,8,2,-1,4],[28,9,3,-2,5],
 [23,21,5,4,0],[13,14,1,0,1],[7,7,-1,-4,0],[9,10,0,-3,-1],
 [11,10,1,-2,1],[15,13,3,-1,1],[21,19,6,1,0],[25,27,9,3,-1],[30,33,12,5,-2],[33,36,14,6,-2]
],({stamp,pen,line,poly,ball},[l,r,fold,y,lean],frame)=>{
  for(const s of sides){
    const t=s<0?l:r,p=(u,v,w)=>[64+s*u,v,w],w=59-fold;
    const k=32-fold*.45,root=p(11,58+y,6),wrist=p(k,t,4);
    const tips=[p(16,63+y),p(39-fold*.72,81+(t-15)*.64),p(w,88+(t-15)*.54),p(w+1,46+(t-15)*.74)];
    const slack=s>0?([2,5][frame-12]??0):0;
    const seams=[p(27-fold*.58,55+(t-15)*.7-slack*.6),p(49-fold*.87-slack*.4,63+(t-15)*.8-slack),p(w-3,51+(t-15)*.67)];
    for(let i=0;i<3;i++){
      const [a,b]=tips[i],[c,d]=seams[i],[e,f]=tips[i+1],[h,j]=wrist;
      const edge=(x,y,u,v)=>slack&&i<2
        ? [x,y,(x+c)/2,(y+d)/2-slack*.6,c,d,(u+c)/2,(v+d)/2-slack*.6,u,v]
        : [x,y,c,d,u,v];
      poly(night[0],h,j,...edge(a,b,e,f));
      for(const [color,depth] of [[night[1],1],[night[2],.79],[violet[2],.55],[violet[3],.24]]){
        const x=c+(h-c)*.16,z=d+(j-d)*.13;
        poly(color,h,j,...edge(x+(a-x)*depth,z+(b-z)*depth,x+(e-x)*depth,z+(f-z)*depth));
      }
    }
    for(const [i,[a,b]] of tips.entries())pen(night,wrist,[a*.57+wrist[0]*.43+s*(i===0?-5:5),b*.45+t*.55,2.4],[a,b,.6]);
    pen(night,root,p(23-fold*.42,t+25,5.1),wrist);
    pen(bone,p(k+3,t+2,2.4),p(k,t-3,2.8),p(k-7,t-5,.4));
    ball(night,...wrist);
  }
  stamp((x,v)=>v>=86&&x>15&&x<114||v>65&&Math.abs(x-64)<33);
  for(const s of sides)pen(night,[64+s*11,66+y,9],[64+s*20,78+y*.4,8],[64+s*24,89,6]);
  stamp((x,v)=>v>=14&&v<=81&&Math.abs(x-64)<(v<52?21:18),lean,y);
});
// Leviathan. Cube and submerged return remain fixed. Spine has a row
// of faceted dorsal blocks. The maxilla leads the hinged lower jaw.
// Skull shift, jaw drop, upper bend x/y, crest lag, throat depth.
boss('dimension-leviathan',[
 [0,0,0,0,0,0,0],[1,-1,1,0,0,1,0],[3,-2,3,1,-1,2,-1],[4,-1,4,2,-2,3,-1],[3,1,2,3,-1,2,0],[1,1,0,2,0,1,1],
 [2,3,-2,1,1,1,2],[5,4,-4,2,2,1,3],[8,1,2,5,2,3,2],[9,-3,6,6,0,5,0],
 [1,1,-1,0,0,1,2],[4,-1,3,1,0,2,1],[7,-3,9,3,-1,3,0],[9,-3,14,5,-2,5,-1],
 [2,2,1,1,0,0,1],[5,6,0,3,1,0,3],[8,9,-2,6,4,2,5],[11,12,-5,9,6,3,7],
 [4,3,-4,2,1,0,2],[7,-2,4,4,2,1,1],[-3,-3,15,5,0,3,-1],[-4,-1,11,3,-2,4,-1],
 [1,-2,4,2,-1,2,-1],[4,2,0,4,0,2,0],[7,7,-4,4,2,1,3],[10,13,-8,3,5,0,6],[12,17,-11,0,8,-2,8],[12,19,-13,-2,10,-3,9]
],({stamp,pen,line,poly},[x,y,jaw,b,h,t,q])=>{
  stamp((u,v)=>v>51&&!(u<23&&v<62)||v>49&&u>88);
  const knots=[[38,64,10],[65,55+q,11],[92+b,34+h,13],[84+b,21+h,12],[59+x,28+y,11],[42+x,33+y,10]];
  const path=pen(blue,...knots);
  for(let j=9;j<path.length-9;j+=12){
    const [u,v,r]=path[j],[w,z]=path[j+1],m=Math.hypot(w-u,z-v)||1;
    const a=(z-v)/m,d=(u-w)/m;
    const pt=(o,n)=>[u+a*o-d*n,v+d*o+a*n];
    poly(blue[1],...pt(-r,1),...pt(2,-4),...pt(r+4,0),...pt(1,5));
    poly(blue[4],...pt(1,-4),...pt(r+4,0),...pt(2,2),...pt(-r+1,1));
    line(blue[5],...pt(-2,-3),...pt(r+2,0),...pt(1,1));
    line(blue[3],...pt(-r,1),...pt(1,4),...pt(1,8));
  }
  const u=x+30,v=y+36;
  poly(wine[0],x+13,y+30,u+7,v-4,u,v+7,x+12,y+50+jaw);
  poly(wine[2],x+15,y+35,u,v,u+2,v+3,x+14,y+46+jaw);
  pen(blue,[u+7,v-2,5],[u,v+4,4],[x+13,y+53+jaw,4],[x+10,y+58+jaw,1]);
  for(let i=0;i<7;i++){
    const a=x+12+3*i,b=y+49+jaw-(10+jaw)*i/6;
    poly(bone[4],a,b,a+2,b,a+1,b-4+i%2);
  }
  stamp((u,v)=>u<62&&v<(u<28?34:43)&&v>=3,x,y);
  for(let i=0;i<4;i++)pen(blue,[42+x,34+y+i*2,3],[48+x+t,32+y+i*3,2.7],[58+x+t,27+y+i*6,.3]);
});
