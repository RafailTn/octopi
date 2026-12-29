// Small pieces of business on the 128-unit contact sheet. Draw after the
// moving layers so the light, loose ink and dust never become part of a cutout.
export function gestureDetails(g,rig,p) {
  const {frame:f,gesture:a,follow:b}=p;
  const t=f/36, gold='#ffdf94', ice='#b9eeff', ember='#ff8551', moss='#b7f4b4';
  const scale=g.canvas.width/128;
  function mark(x,y,w,h,alpha=1,colour=gold) {
    if(alpha<=0)return;
    g.globalAlpha=Math.min(1,alpha);
    g.fillStyle=colour;
    g.fillRect(Math.round(x*scale),Math.round(y*scale),Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
  }
  function shine(x,y,strength,colour) {
    if(strength<=0)return;
    const r=Math.round(6*strength);
    mark(x-r,y,2*r+2,2,strength*.76,colour);
    mark(x,y-r,2,2*r+2,strength*.76,colour);
    mark(x,y,2,2,strength,'#fffada');
  }
  function drift(x,y,dx,dy,count,colour,age=t) {
    for(let i=0;i<count;i++){
      const u=(age+i/count)%1,spread=Math.sin(i*8+u*4);
      mark(x+u*dx+spread*u*12,y+u*dy,3,3,Math.sin(Math.PI*u),colour);
    }
  }
  function burst(x,y,start,colour) {
    const u=(f-start)/9;
    if(u<0||u>=1)return;
    for(let j=-2;j<=2;j++)mark(x+10*j*u,y-(34-3*j*j)*u+28*u*u,3,3,1-u,colour);
  }
  const beat=(peak,width)=>Math.max(0,1-Math.abs(f-peak)/width);
  g.save();
  if(rig.kind==='creature') {
    // Surface details inherit both fields. Released coins, droplets and
    // scales follow their own arcs, independent of subsequent limb motion.
    const pin=p.anchor;
    switch(rig.island+'/'+rig.cell) {
      case 'foundations/0':
        shine(...pin(64,17),beat(9,4));shine(...pin(91,25),beat(19,5));break;
      case 'foundations/1': {
        const u=(f-6)/18;
        if(u>=0 && u<=1) {
          const x=24+71*u,y=44-134*u*(1-u),w=2+8*Math.abs(Math.cos(u*Math.PI*4));
          const light=Math.min(1,beat(15,9)*4);
          // Stepped rim reads as a disc even at the four-pixel map size.
          mark(x-w/2-1,y+2,w+2,6,light,'#492731');
          mark(x-w/2,y+2,w,6,light,'#da9135');
          mark(x-w/4,y,w/2,10,light,gold);
          mark(x-w/2,y+2,2,4,light,'#fffada');
        }
        break;
      }
      case 'foundations/2': {
        // Whiskers sweep forward together on both short explorations.
        const [x,y]=pin(14,79),sniff=beat(3,3)+beat(9,3);
        for(let i=1;i<=5;i++){
          mark(x-i*2,y+i*(.7-sniff),2,2,.8,'#d7c6ba');
          mark(x-i*2,y-i*(.5+sniff),2,2,.7,'#d7c6ba');
        }
        break;
      }
      case 'maths/0':shine(...pin(88,113),beat(22,5),ice);break;
      case 'maths/1':
        for(let i=0;i<6;i++)mark(...pin(24+i*12,68+i*7),6,2,beat(7+i*4,5),ice);
        break;
      case 'maths/2':
        shine(...pin(50,96),beat(8,3)+beat(14,3),ice);
        shine(...pin(78,96),beat(20,3)+beat(26,3),ice);break;
      case 'modelling/0':
        for(const [start,side] of [[6,-1],[6,1],[17,-1],[18,1],[26,-1],[26,1]]) {
          const u=(f-start)/10;
          if(u<0 || u>=1)continue;
          mark(64+side*(36+17*u),71+31*u,3,3,Math.sin(Math.PI*u),moss);
          mark(64+side*(28+7*u),80+26*u*u,2,2,Math.sin(Math.PI*u),gold);
        }
        break;
      case 'modelling/1':
        g.beginPath();g.rect(0,0,128*scale,84*scale);g.clip();
        burst(16,83,7,ice);burst(98,83,24,ice);break;
      case 'modelling/2':
        for(let i=0;i<3;i++){
          const u=(f-14-i*4)/11;
          if(u>=0&&u<1)mark(6+i*3+4*Math.sin(u*5),14-13*u,3,3,Math.sin(Math.PI*u),ice);
        }
        break;
      case 'causal/0': {
        const [x,y]=pin(6,104),reach=Math.round(Math.min(x,12)*(beat(16,3)+beat(25,3)));
        if(reach>0){
          mark(x-reach,y,reach+2,2,1,ember);
          mark(x-reach,y-2,2,6,.9,ember);
        }
        break;
      }
      case 'causal/1':
        for(let i=0;i<3;i++){
          const u=(f-14-i*2)/8;
          if(u>=0&&u<1)mark(9+i*4+10*u,105-9*Math.sin(u*Math.PI),2,2,1-u,'#d8b38f');
        }
        break;
      case 'causal/2':
        mark(...pin(15,18),3,2,beat(6,5),gold);
        mark(...pin(111,18),3,2,beat(19,5),moss);break;
    }
  } else if(rig.kind==='keeper') {
    // Glints, eyes and the clock's spindle are attached to the ink. Only
    // detached material (drops, sparks, falling spores) travels in free air.
    const at=p.anchor;
    switch(rig.island+'/'+rig.cell) {
      case 'foundations/0': {
        const [x,y]=at(25,43);
        if(f>=13&&f<20)mark(x,y+17*((f-13)/7)**2,2,4,beat(16,4),ice);
        break;
      }
      case 'foundations/1': {
        // The scrap slides towards the claw and disappears under its edge.
        const [x,y]=at(23,103);
        mark(x+2,y,7,3,beat(10,9));mark(x+4,y-2,3,2,beat(10,9));
        break;
      }
      case 'foundations/2':
        shine(...at(111,55),beat(26,4),ice);
        mark(...at(83,39),7,2,beat(20,6),'#332340');
        break;
      case 'foundations/3':
        for(let i=0;i<3;i++){
          const length=Math.min(15,Math.max(0,3*(f-5-6*i)));
          if(length>0)mark(79-length,90+5*i,length,2,(34-f)/7,'#301d35');
        }
        break;
      case 'foundations/4':shine(...at(5,76),.6+.38*Math.sin(t*6*Math.PI));break;
      case 'foundations/5':
        for(let i=0;i<7;i++)mark(83+i*3,58+i*2+Math.sin(i*2)*2,3,2,Math.min((f-7-i*2)/3,(34-f)/6),'#492b3f');
        break;
      case 'foundations/6':drift(...at(31,63),-10,-24,3,ice);break;
      case 'foundations/7':
        // Page edge lifts behind the fin, shortens and falls back.
        for(let i=0;i<10;i++)mark(61+i*4,99-i*3-5*a,4,2,beat(11,10),'#ffdf9a');
        break;
      case 'maths/0':shine(...at(115,17),beat(18,6),ice);break;
      case 'maths/1':
        for(const [x,y] of [[91,40],[31,84],[90,83]]){
          const [u,v]=at(x,y);
          mark(u+2*a,v-3,2,6,.9,'#231834');
        }
        shine(...at(43,32),beat(19,5),ice);
        break;
      case 'maths/2':
        burst(...at(22,79),10,ice);burst(...at(108,86),13,ice);break;
      case 'maths/3':
        // A brief flash travels along the blindfold with the turn.
        mark(...at(65+4*a,21),5,2,beat(9,7),ice);break;
      case 'maths/4':for(let i=0;i<5;i++)mark(...at(65,40+i*12),3,5,beat(7+i*4,5));break;
      case 'maths/5':shine(...at(64,18),beat(17,8));break;
      case 'maths/6': {
        const [x,y]=at(63,47);
        for(let i=0;i<3;i++)mark(x+Math.sin(t*6.283+i*2.094)*47,y+Math.cos(t*6.283+i*2.094)*31,3,4,.9,[ice,gold,'#dfadff'][i]);
        break;
      }
      case 'maths/7':shine(...at(103,14),a,ice);break;
      case 'modelling/0':shine(...at(103,21),beat(6,5)+beat(14,4),moss);break;
      case 'modelling/1':
        for(let i=0;i<9;i++){
          const age=(f-9-(i*5)%9)/18;
          if(age<0||age>=1)continue;
          mark(38+i*7+Math.sin(age*5+i)*age*13,36+age*(43+(i*7)%17),2,2,Math.sin(age*Math.PI),i%2?moss:gold);
        }
        break;
      case 'modelling/2':shine(...at(99,24),beat(11,6)+beat(22,4),moss);break;
      case 'modelling/3':drift(64,24,28,47,4,moss);break;
      case 'modelling/4':
        for(const [x,y,strength] of [[29,31,a],[99,31,b],[39,52,a],[88,52,b]])
          shine(...at(x,y),Math.max(0,strength),moss);
        break;
      case 'modelling/5':burst(...at(99,30),17,moss);break;
      case 'modelling/6':shine(...at(97,29),beat(12,5)+beat(21,4));break;
      case 'modelling/7':shine(...at(118,51),.6+.25*Math.cos(t*8*Math.PI),moss);break;
      case 'causal/0':shine(...at(100,18),beat(13,4)+beat(20,3));break;
      case 'causal/1': {
        const [x,y]=at(63,51);
        const [hinge,top]=at(64,77), [bob,tip]=at(64,103);
        for(let i=0;i<12;i++)
          mark(hinge+(bob-hinge)*i/12,top+(tip-top)*i/12,2,2,.75,'#bf9872');
        const angle=Math.floor(t*12)*Math.PI/6;
        for(let i=0;i<13;i+=2)mark(x+i*Math.sin(angle),y-i*Math.cos(angle),2,2,1,'#371d2c');
        break;
      }
      case 'causal/2':drift(...at(106,45),7,43,3,'#c4986a');break;
      case 'causal/3':shine(...at(101,54),beat(17,6));break;
      case 'causal/4': {
        const [x,y]=at(114,10);
        for(let i=0;i<4;i++)mark(x-i+a*i,y+2+i*4,1,3,beat(17,11),ice);
        break;
      }
      case 'causal/5':
        burst(...at(103,25),12,ember);burst(...at(99,29),18,gold);break;
      case 'causal/6':drift(...at(51,60),-11,35,3,ember);break;
      case 'causal/7':shine(...at(94,24),beat(18,6));break;
    }
  } else if(rig.kind==='guardian') {
    // All coordinates refer to the resting engraving, including the light
    // at a lens and the place where a bolt leaves the bow.
    const tip=(x,y,v,c)=>shine(...p.anchor(x,y),v,c);
    const rune=(x,y,w,h,v,c)=>mark(...p.anchor(x,y),w,h,v,c);
    switch(rig.island+'/'+rig.cell) {
      case 'foundations/0':
        tip(10,57,beat(7,5));tip(32,57,beat(14,5));break;
      case 'foundations/1': {
        tip(101,58,.28+.36*a);
        for(let i=0;i<4;i++) {
          const u=(f-8-4*i)/9;
          if(u<0||u>=1)continue;
          const [x,y]=p.anchor(30+i*5,78);
          mark(x+u*4,y+u*u*22,2,3,Math.sin(Math.PI*u),gold);
        }
        break;
      }
      case 'maths/0':
        for(let i=0;i<4;i++)rune(56,35+i*6,6,2,beat(7+i*4,4),ice);
        break;
      case 'maths/1':tip(109,20,beat(20,7),ice);break;
      case 'maths/2':
        for(let i=0;i<5;i++)rune(63,26+i*10,2,7,beat(12+i*2,8),ice);
        break;
      case 'maths/3':
        for(let i=0;i<5;i++){
          const u=(t+i/5)%1;
          mark(60+44*Math.cos(4*Math.PI*u),96-69*u,3,2,Math.sin(Math.PI*u),ice);
        }
        break;
      case 'maths/4': {
        const [x,y]=p.anchor(27,52);
        for(let j=0;j<3;j++){
          const u=(f-7-j*6)/9;
          if(u>=0&&u<1)mark(x-5*u,y+24*u*u,3,3,1-u,ice);
        }
        break;
      }
      case 'maths/5':burst(41,104,14,ice);break;
      case 'maths/6':tip(35,27,a);rune(78,52,10,2,b*.7);break;
      case 'maths/7': {
        const [x,y]=p.anchor(66,20);
        for(let j=0;j<7;j++)mark(x+j*5,y-2*a*j,4,2,beat(23,7)*(1-j/8),ice);
        break;
      }
      case 'maths/8':
        for(let j=0;j<3;j++)tip(46+j*21,17,beat(7+j*7,4));
        break;
      case 'maths/9':
        for(const x of [17,110])tip(x,54,beat(18,9),ice);
        break;
      case 'modelling/0':tip(18,45,a);rune(94,39,12,2,b,moss);break;
      case 'modelling/1':tip(7+113*t,118-115*t,beat(18,16),moss);break;
      case 'modelling/2':
        for(let j=0;j<3;j++)rune(88+j*5,80-j*10,3,4,beat(13+j*3,5));
        break;
      case 'modelling/3':
        for(let j=0;j<4;j++)tip(91+6*j,35+11*j,.6*beat(11+j*3,5),moss);
        break;
      case 'modelling/4':
        for(let j=0;j<4;j++)rune(53+j*3,67+j*8,3,3,beat(9+j*5,6));
        break;
      case 'modelling/5':burst(...p.anchor(94,44),10,ember);break;
      case 'modelling/6':
        for(let j=0;j<3;j++)rune(46,45+17*j,35,2,.6*beat(10+j*6,5));
        break;
      case 'modelling/7':tip(29,23,b);rune(94,59,7,2,a,moss);break;
      case 'causal/0':tip(29,45,.35+.6*a);break;
      case 'causal/1':
        for(let j=0;j<3;j++)rune(52+13*j,44+12*j,4,4,beat(8+j*7,6));
        break;
      case 'causal/2':burst(...p.anchor(87,76),17,gold);break;
      case 'causal/3':
        if(f>=20&&f<24)mark(100+7*(f-20),18,11,2,beat(22,2));
        break;
      case 'causal/4':tip(15,9,beat(8,5),ice);break;
    }
  } else if(rig.kind==='boss') {
    // All coordinates here refer to the unposed 128px cell. Project the
    // effect through the same joints as its owner, including puzzle strokes.
    const at=p.anchor;
    switch(rig.id){
      case 'noise-gremlin':shine(...at(27,52),beat(12,6));break;
      case 'outlier':drift(...at(83,49),20,7,3,ice);break;
      case 'base-rate-basilisk': {
        const reach=Math.round(14*beat(17,3));
        if(reach>0) {
          const [x,y]=at(70,46);
          mark(x-1,y,2,reach,1,'#da3147');
          mark(x-3,y+reach,2,3,1,'#ff746d');
          mark(x+1,y+reach,2,3,1,'#ff746d');
        }
        break;
      }
      case 'forking-paths-hydra':
        for(const [x,y,start] of [[11,29,5],[98,12,12],[105,37,19]]) {
          const [u,v]=at(x,y),age=(f-start)/7;
          if(age>=0&&age<1)mark(u,v+age*11,2,3,1-age,moss);
        }
        break;
      case 'commutator-imp':shine(...at(22,31),a,ice);shine(...at(105,31),b,ice);break;
      case 'singular-shade':drift(...at(103,34),10,-24,4,'#ffff94');break;
      case 'saddle-wyvern':burst(...at(64,74),10,ember);break;
      case 'dimension-leviathan':drift(...at(16,44),5,-41,5,ice);break;
      case 'flat-prior-phantom':drift(...at(55,102),12,-52,5,moss);break;
      case 'overdispersion-ogre':burst(...at(13,59),10,ember);burst(...at(112,59),18,ember);break;
      case 'divergence-djinn':drift(43,109,-16,-44,4,gold);drift(43,109,24,-40,4,moss);break;
      case 'overfit-kraken':drift(...at(83,83),28,-62,5,'#ffbca1');break;
      case 'confounder':shine(...at(22,50),a);shine(...at(102,50),b);break;
      case 'mediator-mimic':drift(...at(70,78),-7,31,3,'#fe94b7');break;
      case 'collider-golem':
        for(const side of [-1,1])mark(...at(60+side*42*(1-f/12),46),8,2,beat(7,6),ice);
        burst(...at(64,46),12,ice);
        break;
      case 'simpsons-chimera':shine(...at(30,26),a);shine(...at(109,26),b,moss);break;
    }
  }
  g.restore();
}
