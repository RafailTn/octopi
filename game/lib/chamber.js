import { audio } from './audio.js';
// The chamber is 18 × 12 tiles. The upper third is the back wall and dais.
// Keep the island's coordinates and follower path intact while inside.
import { h, button } from '../../app/runtime/dom.js';
import { body, facing, step } from './motion.js';
import { STEP_LENGTH } from './profile.js';
import { makeFollower } from './follower.js';
import { chamberSheet } from './night.js';
import { chamberPlayback } from './chamber-motion.js';
import { paintCel } from './pilot-cels.js';
import { bossPortrait, bossSheet, bossSprite, validBossSheet } from './boss-portrait.js';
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
  // Keep the correct portrait visible until this room's sheet is ready,
  // including when a request fails or returns a malformed image.
  const {cell,columns}=bossPortrait(room.monsterId);
  const pos=i=>i*100/(columns-1)+'%';
  const boss = h('div', { class: 'chamber-boss', role: 'img', 'aria-label': room.monster,
    style: { backgroundPosition: pos(cell%columns)+' '+pos(Math.floor(cell/columns)) } });
  const still=reducedMotion() || prefs.reduced;
  const playback=chamberPlayback(room.monsterId,bossSheet);
  let elapsed=0, cel=0, ink=null;
  const sheet=new Image();
  function drawBoss() {
    paintCel(ink,sheet,bossSheet,cel);
    ink.canvas.dataset.cel=String(cel);
  }
  sheet.onload=()=>{
    if (!boss.isConnected || !validBossSheet(sheet)) return;
    const frame=h('canvas',{width:bossSheet.size,height:bossSheet.size});
    frame.dataset.actor='boss/'+room.monsterId;
    frame.dataset.motion=still?'rest':'sheet';
    ink=frame.getContext('2d');
    drawBoss();
    boss.replaceChildren(frame);
    boss.style.backgroundSize='0 0';
  };
  sheet.src=bossSprite(room.monsterId).src;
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
    if (!still && !challenge?.hidesSprite()) {
      const next=playback(elapsed,challenge?.reaction(),challenge?.stroke());
      if (cel!==next) {
        cel=next;
        if (ink) drawBoss();
      }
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
      hero.idle = hero.moving ? 0 : hero.idle + dt;
      const stride=Math.floor(hero.phase/Math.PI);
      hero.phase = hero.moving ? hero.phase + distance*Math.PI/(hero.face[0] ? STEP_LENGTH : .8) : 0;
      if (hero.moving && Math.floor(hero.phase/Math.PI)!==stride) audio.step();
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
  return { tick, key, destroy(){sheet.onload=null;sheet.removeAttribute('src');ink=null;root.remove();} };
}
