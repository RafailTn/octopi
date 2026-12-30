import { drawFenTable } from './fen-table.js';
import { drawStructure } from './grounding.js';
import { light } from './night.js';

// The room backdrops stop at the edge of the floor. Freestanding objects
// share the game's depth ordering and can change without repainting a room.
const ink='#160f20',gold='#ecb770',cream='#ffefb5';
function diamond(g,x,y,r){
  g.save();g.translate(x,y);g.rotate(Math.PI/4);
  g.fillStyle=ink;g.fillRect(-r,-r,r*2,r*2);
  g.lineWidth=r*.32;g.strokeStyle=cream;g.strokeRect(-r*.64,-r*.64,1.28*r,1.28*r);
  g.restore();
}

// A warm threshold and a house-shaped sign distinguish civilian entrances
// from boss arches, including when scene lighting is turned down.
export function doorMarker(g,x,y,top,T,active,glow,viewTop){
  glow(g,x,y-.38*T,T*.97);
  const u=Math.max(1,T/34);
  g.save();g.translate(Math.round(x),Math.round(y));
  g.scale(u,u);
  g.fillStyle='#271930';g.fillRect(-10,-2,20,5);
  g.fillStyle=gold;g.fillRect(-8,-1,16,2);
  g.fillStyle=cream;g.fillRect(-6,-1,12,1);
  // The roof may be above the screen when standing close on a small device.
  const h=Math.round((Math.min(y-T,Math.max(top-9*u,viewTop+12*u))-y)/u);
  g.translate(0,h);
  if(active){
    diamond(g,10,0,6);
    g.translate(-8,0);
  }
  g.fillStyle=ink;g.fillRect(-6,-1,12,8);
  for(let i=0;i<7;i++)g.fillRect(-i-1,i-7,2*i+2,2);
  g.fillStyle=gold;g.fillRect(-4,0,8,5);
  for(let i=0;i<5;i++)g.fillRect(-i-1,i-5,2*i+2,1);
  g.fillStyle=ink;g.fillRect(-1,1,3,5);
  g.restore();
  return y+h*u;
}

export function paintThreshold(g,T){
  g.save();g.translate(7.5*T,10*T);g.scale(T/32,T/32);
  g.fillStyle='#1b1225cf';g.fillRect(-34,-6,68,6);
  g.fillStyle='#bd8347';g.fillRect(-32,-5,64,2);
  g.fillStyle=cream;
  for(let i=0;i<5;i++)g.fillRect(-7+i,-15+i,14-2*i,1);
  g.restore();
}

function lantern(g,x,y,t){
  g.save();g.translate(x,y);
  g.rotate(.034*Math.sin(t/1020));
  g.fillStyle=ink;g.fillRect(-1,0,2,31);g.fillRect(-6,28,12,17);
  g.fillRect(-8,29,16,3);g.fillRect(-8,42,16,3);
  g.fillStyle=gold;g.fillRect(-5,31,10,10);
  g.fillStyle=cream;g.fillRect(-3,32,6,8);g.fillRect(-6,28,12,1);
  g.fillStyle='#804832';g.fillRect(-1,31,1,10);
  light(g,0,36,32+Math.sin(t/608)*2);
  g.restore();
}
export function paintRoom(g,T,art,background,t,done){
  g.save();
  g.scale(T/32,T/32);
  g.beginPath();g.rect(0,0,480,320);g.clip();
  if(background.naturalWidth)g.drawImage(background,0,0,480,320);
  else {
    g.fillStyle='#30273a';g.fillRect(0,0,480,320);
    g.fillStyle='#544050';for(let i=0;i<9;i++)g.fillRect(0,155+i*20,480,18);
    g.fillStyle='#713b45';g.fillRect(205,155,70,165);
  }
  if(art.motion==='lantern')lantern(g,art.left?405:75,0,t);
  if(art.motion==='spores')for(let i=0;i<29;i++){
    const u=(i*173+t/45)%270;
    g.globalAlpha=.4+.36*Math.sin(i+u*.026);
    g.fillStyle=i%2?'#80ffdb':'#fff4b1';
    g.fillRect(Math.floor(34+i*67%407+6*Math.sin(i+t/1040)),Math.floor(275-u),2,2);
  }
  if(art.motion==='rain')for(let i=0;i<11;i++){
    const d=(t/36+17*i)%113;
    g.fillStyle='#a1e9ff68';g.fillRect(26+i*41,Math.floor(d),1,5);
  }
  if(art.motion==='fire'){
    const [x,y]={fen:[169,132],mould:[438,125],neris:[439,133],nurse:[291,132]}[art.id];
    light(g,x,y,53+4*Math.sin(t/140)+4*Math.cos(t/220),'255,115,23');
  }
  if(art.motion==='gear'){
    g.translate(art.id==='prism'?57:306,art.id==='prism'?119:60);
    g.rotate(t/6300);
    for(const c of [ink,gold]){
      g.strokeStyle=c;g.lineWidth=c===ink?5:2;
      g.beginPath();g.arc(0,0,12,0,2*Math.PI);g.stroke();
      for(let i=0;i<12;i++){
        g.beginPath();g.moveTo(0,i%3?-11:0);g.lineTo(0,-15);g.stroke();
        g.rotate(Math.PI/6);
      }
    }
  }
  if(art.motion==='dome'){
    g.strokeStyle='#ffdf8060';g.lineWidth=1;
    const phase=t/28000;
    for(let k=0;k<8;k++){
      const a=phase+k*Math.PI/4;
      if(Math.cos(a)<0)continue;
      g.beginPath();g.moveTo(240+181*Math.sin(a),0);
      g.quadraticCurveTo(240+216*Math.sin(a),51,240+220*Math.sin(a),120);g.stroke();
    }
    if(done['window/pane'])light(g,240,73,93,'154,215,255');
  }
  g.restore();
}

// Extract on first use. The island renderer finds the actual feet of each
// sprite and paints its contact shadows, even with uneven atlas padding.
let props;
const furniture=[];
function furnishing(index) {
  if(!props){props=new Image();props.src='/octopi/game/img/interiors/furniture.webp';}
  if(!props.naturalWidth)return null;
  if(!furniture[index]){
    const sprite=document.createElement('canvas'),s=props.naturalWidth/4;
    sprite.width=sprite.height=s;
    sprite.getContext('2d').drawImage(props,index%4*s,Math.floor(index/4)*s,s,s,0,0,s,s);
    furniture[index]=sprite;
  }
  return furniture[index];
}
export function paintWorktable(g,T,art,table,done,t,active){
  const x=(table.x+.5)*T,y=(table.y+.9)*T;
  if(table.tea)return drawFenTable(g,x,y,T*1.35,done['knocking/answer']);
  // The second desk holds either the engineer's plan or a roll and quill.
  const index=table.second ? (done['plans/outside']==='pavement'?1:2) : art.cell;
  const sprite=furnishing(index);
  const size=(table.second?2.16:2.55)*T;
  g.save();
  g.translate(x,y);
  if(sprite){
    const {baseline}=drawStructure(g,sprite,0,0,size,[1,1]);
    g.translate(0,baseline);
  } else {
    g.fillStyle='#342032';g.fillRect(-T,-.9*T,2*T,.9*T);
    g.fillStyle='#b1774c';g.fillRect(-T,-T,2*T,.4*T);
  }
  if(art.id==='window' && done['window/pane']){
    g.save();
    g.translate(.224*size,-.39*size);g.rotate(Math.PI/4);
    g.fillStyle='#986b42';g.fillRect(-.105*size,-.105*size,.21*size,.21*size);
    g.fillStyle='#91dcf4';g.fillRect(-.09*size,-.09*size,.18*size,.18*size);
    g.fillStyle=cream;g.fillRect(-.053*size,-.053*size,.106*size,.106*size);
    light(g,0,0,T,'255,221,150');g.restore();
  }
  if(active && !table.second)diamond(g,0,-size-.12*T+Math.sin(t/420)*T*.035,T*.16);
  g.restore();
}
