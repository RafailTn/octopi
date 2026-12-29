import { loadCels } from './pilot-cels.js';
// The chamber is 18 × 12 tiles. The upper third is the back wall and dais.
// Keep the island's coordinates and follower path intact while inside.
import { h, button } from '../../app/runtime/dom.js';
import { body, facing, step } from './motion.js';
import { STEP_LENGTH } from './profile.js';
import { makeFollower } from './follower.js';
import { ISLAND_IDS } from './battle.js';
import { chamberSheet } from './night.js';
import { idleFrame, rigFor } from './idle.js';
import { paintRestingBoss } from './boss-motion.js';
import { bossSprite } from './boss-portrait.js';
import { reducedMotion } from '../../app/widgets/draw2d.js';
import { prefs } from './preferences.js';
import { bossDuel } from './puzzle-board.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const blocked = (x,y) => x < 2 || x >= 16 || y < 5 || y >= 12;
const near = b => Math.hypot(b.x-9, b.y-4.2) < 2.2;

export function enterChamber(stage, room, party, paint, stop, leave) {
  // A preceding island's victory toast would cover the new sentry's face.
  document.querySelector('.victory')?.remove();
  const b = body(9,10.75);
  const hero = { b, face: [0,-1], phase: 0, moving: false, idle: 0 };
  const helper = party ? makeFollower(b, blocked) : null;
  if (helper) helper.p.face = [0,-1];
  let goal = null, challenge = null, scale = 1, offset = 0;
  // The atlas follows island order down the rows and roster order across.
  const boss = h('div', { class: 'chamber-boss', role: 'img', 'aria-label': room.monster,
    style: { backgroundPosition: `${room.index * 100 / 3}% ${ISLAND_IDS.indexOf(room.island) * 100 / 3}%` } });
  const rig=rigFor('boss',room.island,room.index,room.monsterId);
  let bossFrame=null, elapsed=0, poseClock=0, lastReaction='', reactionStart=0;
  const still=reducedMotion() || prefs.reduced;
  const actorKey='boss/'+room.monsterId;
  const atlas=loadCels(actorKey);
  const authored=atlas?.actor();
  function present(frame){
    if(boss.firstChild!==frame){
      boss.replaceChildren(frame);
      boss.style.backgroundSize='0 0';
    }
  }
  if (!atlas || (!still && room.monsterId!=='noise-gremlin')) {
    const {src,cell,columns}=bossSprite(room.monsterId);
    const sheet=new Image();
    sheet.onload=()=>{
      if (!boss.isConnected || boss.firstChild?.dataset.actor) return;
      const n=sheet.naturalWidth/columns, sx=cell%columns*n, sy=Math.floor(cell/columns)*n;
      let frame;
      if (still) {
        frame=document.createElement('canvas');
        frame.width=frame.height=n;
        paintRestingBoss(frame.getContext('2d'),sheet,sx,sy,n,room.monsterId);
      } else {
        bossFrame=idleFrame(sheet,sx,sy,n,rig);
        frame=bossFrame(poseClock);
      }
      if (!atlas) {
        frame.dataset.actor=actorKey;
        frame.dataset.motion=still?'rest':'rig';
      }
      present(frame);
    };
    sheet.src=src;
  }
  const scene = h('div', { class: 'chamber-art ' + room.island, style: { backgroundImage: `url(${chamberSheet(room.index)})` } }, boss);
  const canvas = h('canvas', { class: 'chamber-floor', tabindex: 0,
    'aria-label': room.hall + '. Walk up to ' + room.monster + ' with arrows or ' + prefs.keys.split('').join(' ') + ', then press Enter. Escape leaves.' });
  const action = button('Face ' + room.monster, begin, 'primary chamber-action');
  const exit = button('Leave room', leave, 'small ghost chamber-exit');
  const label = h('div', { class: 'chamber-label' }, h('small', {}, room.hall), h('strong', {}, room.monster));
  const header = h('header', { class: 'chamber-header' }, label, exit);
  const root = h('section', { class: 'boss-room', 'aria-label': room.hall }, scene, canvas, header, action);
  stage.append(root);
  action.hidden = true;
  canvas.focus({preventScroll:true});
  stage.scrollIntoView({block:'nearest'});

  function pause() {
    stop();
    goal = null;
    b.vx = b.vy = 0;
    hero.moving = false;
    hero.phase = 0;
  }
  function begin() {
    if (challenge || !near(b)) return;
    pause();
    hero.face = [0,-1];
    root.classList.add('answering');
    canvas.inert = true;
    challenge = bossDuel(room, root, won => {
      challenge = null;
      root.classList.remove('answering');
      canvas.inert = false;
      if (won) leave();
      else canvas.focus({preventScroll:true});
    });
  }
  function key(e, direction) {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (challenge) challenge.close();
      else leave();
      return;
    }
    if (challenge || e.target !== canvas) return;
    if (direction) {
      goal = null;
      return true;
    }
    if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      begin();
    }
  }
  canvas.addEventListener('pointerdown', e => {
    if (challenge) return;
    canvas.focus({preventScroll:true});
    stop();
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX-rect.left-offset)/scale, y = (e.clientY-rect.top)/scale;
    const talk = y < 5 && Math.abs(x-9) < 2;
    goal = talk ? {x:9,y:5.6,talk} : {x:clamp(x,2.4,15.6), y:clamp(y,5.3,11.7)};
  });

  function tick(dt, input) {
    elapsed+=dt;
    // The encounter owns no independent timers. Its clock pauses with the
    // world and stops immediately on exit, including during a reaction.
    const reaction=challenge?.reaction() || 'watch';
    if(lastReaction!==reaction) {
      reactionStart=elapsed;
      lastReaction=reaction;
    }
    // A warning interrupts the idle with the actor's own rapid attack.
    // On release the grip slackens and slows to a stop. The eye of the
    // Beacon is painted directly in its scene instead of in the dais.
    const age=elapsed-reactionStart;
    const rate=reaction==='warning' ? (age<530?2:1) :
      reaction==='released' ? Math.max(0,1.8-age/380) : 1;
    poseClock+=dt*rate;
    if (!challenge?.hidesSprite()) {
      const stroke=reaction==='watch' ? challenge?.stroke() : null;
      const cel=authored?.(elapsed,{reaction,stroke,still,challenge:!!challenge || near(b)});
      if(cel){bossFrame=null;present(cel);}
      else bossFrame?.(poseClock,stroke);
    }
    if (challenge?.tick(elapsed)) return;
    if (!challenge) {
      if (goal) {
        const x = goal.x-b.x, y = goal.y-b.y, d = Math.hypot(x,y);
        if (d < .15) {
          const talk = goal.talk;
          pause();
          if (talk) begin();
        } else input = {x:x/d, y:y/d};
      }
      const distance = step(b,input || {x:0,y:0},dt/1000,blocked);
      if (input) hero.face = facing(hero.face,input);
      hero.moving = distance > .0001;
      hero.phase = hero.moving ? hero.phase + distance*Math.PI/(hero.face[0] ? STEP_LENGTH : .8) : 0;
      helper?.advance(b);
      if (b.y > 11.55 && Math.abs(b.x-9)<1.1 && input?.y > 0) return leave();
    }
    action.hidden = !!challenge || !near(b);
    const w = root.clientWidth, height = root.clientHeight;
    if (!w || !height) return;
    scale = height/12;
    offset = clamp(w/2-b.x*scale, Math.min(0,w-18*scale), 0);
    scene.style.transform = 'translateX(' + offset + 'px)';
    const dpr = Math.min(2,window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(height*dpr)) {
      canvas.width = Math.round(w*dpr);
      canvas.height = Math.round(height*dpr);
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr,0,0,dpr,0,0);
    g.clearRect(0,0,w,height);
    g.translate(offset,0);
    paint(g,scale,hero,helper);
  }
  return { tick, key, destroy(){atlas?.dispose();bossFrame=null;root.remove();} };
}
