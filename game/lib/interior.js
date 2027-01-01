import { audio } from './audio.js';
// A room owns its own feet, path and follower. The island body and camera
// stay at the door, including when a conversation opens another overlay.
import { h, button } from '../../app/runtime/dom.js';
import { body, facing, MOVE, step, steer, tileOf } from './motion.js';
import { findPath } from './worldgen.js';
import { makeFollower } from './follower.js';
import { STEP_LENGTH } from './profile.js';
import { buildingFor } from './buildings.js';
import { markConversation, residentName } from './resident-view.js';
import { paintRoom, paintWorktable, paintThreshold } from './interior-art.js';

export const floor = {width:15,height:10};
const entry = {x:7,y:9};
function near(b,point) {
  const dx=Math.abs(b.x-point.x-.5);
  const edge=point.kind==='furniture'?Math.max(0,dx-1):dx;
  return Math.hypot(edge,b.y-point.y-.5)<1.45;
}

// Feet use the same one-tile grid as an island. Work surfaces occupy three
// tiles, with the tall artwork sorted by the bottom edge of that footprint.
export function roomLayout(id,done,occupied=!buildingFor(id).exhibit) {
  const {left,row}=buildingFor(id).interior;
  const person=occupied ? {x:left?5:9,y:row} : null;
  const station={x:left?10:4,y:row===6?7:6};
  const tables=[station];
  if(id==='fen') tables.push({x:3,y:7,tea:true});
  if(id==='clerk' && done['plans/outside']) tables.push({x:10,y:8,second:true});
  const blocked=(x,y)=>x<2 || x>12 || y<6 || y>9 ||
    (person && x===person.x && y===person.y) ||
    tables.some(t=>t.y===y && Math.abs(t.x-x)<(t.tea?1:2));
  return {person,station,tables,blocked};
}

export function enterInterior(stage,building,resident,options) {
  const {id,name,interior:art}=building;
  const {done,party,paint,stop,leave,talk,inspect,offers}=options;
  const layout=roomLayout(id,done,!!resident);
  const {station,blocked}=layout;
  const person=layout.person && {...resident,...layout.person,indoors:true};
  const furniture={kind:'furniture',id,...station};
  const b=body(7.5,8.65);
  const hero={b,face:[0,-1],phase:0,moving:false,idle:0};
  const helper=party?makeFollower(b,blocked):null;
  if(helper)helper.p.face=[0,-1];
  const canvas=h('canvas',{class:'interior-floor',tabindex:0,role:'img',
    'aria-label':name+'. Walk with your movement keys. Enter or Space interacts. Walk down the centre to leave.'});
  const title=h('strong',{},name);
  const exit=button('Leave building',leave,'ghost small interior-exit');
  const greeting=()=> 'Talk to '+residentName(person,done).replace(/^(The|An|A) /,word=>word.toLowerCase());
  const greet=person && button(greeting(),()=>approach(person),'ghost small interior-person');
  function updateGreeting() {
    if(!greet)return;
    greet.textContent=greeting();
    markConversation(greet,options.hasConversation(person));
  }
  updateGreeting();
  const desk=art.station || building.exhibit;
  const use=desk && button(desk.name,()=>approach(furniture),'ghost small interior-furniture');
  const controls=h('div',{class:'interior-actions'},greet,use);
  const root=h('section',{class:'interior-room','aria-label':name,'data-resident':id},
    h('header',{},title,exit),canvas,controls);
  stage.insertBefore(root,stage.querySelector('.world-dialog'));
  let route=null,pending=null,time=0,scale=1,ox=0,oy=0;
  const backdrop=new Image();
  backdrop.src='/octopi/game/img/interiors/'+id+'.webp';
  const focus=()=>canvas.focus({preventScroll:true});
  focus();
  stage.scrollIntoView({block:'nearest'});

  function halt(){
    stop();route=null;pending=null;b.vx=b.vy=0;hero.moving=false;hero.phase=0;
  }
  function interact(target) {
    halt();
    const dx=target.x+.5-b.x,dy=target.y+.5-b.y;
    hero.face=Math.abs(dx)>Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)||-1];
    if(target===person)talk(person);
    else if(target===furniture)inspect(furniture);
    else leave();
  }
  function approach(target){
    if(root.inert)return;
    halt();focus();
    if(near(b,target))return interact(target);
    // Approach a desk from its front so the table doesn't cover the player.
    const path=findPath(floor,tileOf(b),(x,y)=>target===furniture ?
      x===target.x && y===target.y+1 : Math.abs(x-target.x)+Math.abs(y-target.y)===1,blocked);
    if(path){route=path;pending=target;}
  }
  function nearest(){
    if(person && near(b,person))return person;
    if(use && near(b,furniture))return furniture;
    if(b.y>9 && Math.abs(b.x-7.5)<1.15)return entry;
  }
  function key(e,direction){
    if(e.key==='Escape'){
      e.preventDefault();if(!e.repeat)leave();
      return;
    }
    if(e.target!==canvas && e.target!==document.body)return;
    if(direction){route=null;pending=null;return true;}
    if(e.key==='Enter'||e.key===' '){
      e.preventDefault();
      const target=nearest();
      if(!e.repeat && target)interact(target);
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    if(root.inert || !e.isPrimary || e.button!==0)return;
    const rect=canvas.getBoundingClientRect();
    const x=(e.clientX-rect.left-ox)/scale,y=(e.clientY-rect.top-oy)/scale;
    if(person && Math.abs(x-person.x-.5)<.84 && y>person.y-1 && y<person.y+1)return approach(person);
    if(use && Math.abs(x-station.x-.5)<1.5 && y>station.y-1.6 && y<station.y+1)return approach(furniture);
    if(y>9.2 && Math.abs(x-7.5)<1.1)return approach(entry);
    halt();focus();
    const tx=Math.floor(x),ty=Math.floor(y);
    route=findPath(floor,tileOf(b),(i,j)=>i===tx && j===ty,blocked);
  });
  function tick(dt,input){
    if(root.inert)return;
    const {reduced}=options;
    if(!reduced)time+=dt;
    if(route){
      input=steer(b,route,blocked);
      if(!input){
        route=null;
        if(pending)return interact(pending);
      }
    }
    const distance=step(b,input||{x:0,y:0},dt/1000,blocked);
    if(input)hero.face=facing(hero.face,input);
    hero.moving=distance>.0001;
    hero.idle=hero.moving ? 0 : hero.idle+dt;
    const stride=Math.floor(hero.phase/Math.PI);
    hero.phase=hero.moving?hero.phase+distance*Math.PI/(hero.face[0]?STEP_LENGTH:.8):0;
    if (hero.moving && Math.floor(hero.phase/Math.PI)!==stride) audio.step();
    helper?.advance(b);
    if(b.y>9.55 && Math.abs(b.x-7.5)<1.05 && input?.y>0)return leave();
    const target=nearest();
    for(const [button,object] of [[greet,person],[use,furniture],[exit,entry]])if(button){
      button.classList.toggle('nearby',target===object);
      button.classList.toggle('available',object!==entry && offers(object));
    }
    const w=canvas.clientWidth,height=canvas.clientHeight;
    if(!w||!height)return;
    const dpr=Math.min(2,window.devicePixelRatio || 1);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(height*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(height*dpr);
    }
    // Keep both workstations visible on a phone. Narrow screens crop only
    // the side walls, then pan with the player at the edges of the floor.
    scale=Math.min(height/10,w/(reduced?12:10));
    const centre=(w-15*scale)/2;
    ox=centre>=0 || reduced ? centre : Math.max(w-15*scale,Math.min(0,w/2-b.x*scale));
    oy=(height-10*scale)/2;
    const g=canvas.getContext('2d');
    g.setTransform(dpr,0,0,dpr,0,0);g.imageSmoothingEnabled=false;
    g.fillStyle='#0c0c1a';g.fillRect(0,0,w,height);g.translate(ox,oy);
    paintRoom(g,scale,art,backdrop,time,done);
    paintThreshold(g,scale);
    const layers=layout.tables.map(table=>({y:table.y+.9,draw:()=>{
      const behind=p=>p && p.y<table.y+.68 && p.y>table.y-1.8 &&
        Math.abs(p.x-table.x-.5)<(table.tea ? .72 : 1.55);
      g.save();
      if(behind(b) || behind(helper?.p))g.globalAlpha=.38;
      paintWorktable(g,scale,art,table,done,time,!!use && offers(furniture));
      g.restore();
    }}));
    if(person)layers.push({y:person.y+.86,draw:()=>paint.resident(g,scale,person)});
    layers.push({y:b.y+MOVE.hh,draw:()=>paint.hero(g,scale,hero)});
    if(helper)layers.push({y:helper.p.y+MOVE.hh,draw:()=>paint.follower(g,scale,hero,helper)});
    for(const layer of layers.sort((a,b)=>a.y-b.y))layer.draw();
  }
  return {tick,key,focus,
    setModal(value){
      root.inert=value;
      if(value)halt();
      else {
        updateGreeting();
        // The new desk is on the other side of the aisle from the hearing.
        if(id==='clerk' && done['plans/outside'] && layout.tables.length===1){
          const next=roomLayout(id,done);
          layout.tables.push(next.tables[1]);
        }
        focus();
      }
    },
    state:()=>({id,x:b.x,y:b.y,helper:helper?.p,person:person && {id:person.id,...layout.person},station,scale,ox,oy}),
    destroy(){root.remove();}
  };
}
