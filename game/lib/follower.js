import { footPose } from './profile.js';
import { facing } from './motion.js';

// Each row contains an idle pose and a stride for front, back and profile.
export const AVATARS = [
  'laplace', 'bernoulli', 'pascal', 'bayes', 'gosset', 'wald',
  'noether', 'cayley', 'grassmann', 'euler', 'lagrange', 'agnesi',
  'gauss', 'legendre', 'nightingale', 'wright', 'snow', 'alhaytham',
];

// Keep one tile of the traveller's path. Trim the oldest segment by the
// exact distance walked so the companion follows corners at any frame rate.
export function makeFollower(body, blocked) {
  const { x, y } = body;
  const [dx, dy] = [[-1,0],[1,0],[0,-1],[0,1]].find(([a,b]) =>
    !blocked(Math.floor(x+a), Math.floor(y+b))) || [0,0];
  const p = { x: x+dx, y: y+dy, face: [0,1] };
  const path = [{ x, y }];
  let length = Math.hypot(dx,dy);
  function advance(body) {
    const last = path.at(-1);
    const step = Math.hypot(body.x-last.x, body.y-last.y);
    if (!step) return;
    path.push({ x: body.x, y: body.y });
    length += step;
    while (length > 1 && path.length) {
      const a = path[0], vx = a.x-p.x, vy = a.y-p.y;
      const d = Math.hypot(vx,vy);
      if (!d) { path.shift(); continue; }
      const move = Math.min(d, length-1);
      // On a near-diagonal, treat both directions as held. Keep the
      // matching view through rounding noise, but turn at actual corners.
      if (move > 1e-8) {
        const threshold = .9*Math.max(Math.abs(vx), Math.abs(vy));
        p.face = facing(p.face, {
          x: Math.abs(vx) >= threshold ? Math.sign(vx) : 0,
          y: Math.abs(vy) >= threshold ? Math.sign(vy) : 0,
        });
      }
      length -= move;
      if (move === d) { p.x = a.x; p.y = a.y; path.shift(); }
      else { p.x += vx*move/d; p.y += vy*move/d; }
    }
  }
  return { p, advance };
}

export const WALK_FRAMES = 32;

// Profile coat and skirt lengths in AVATARS order, in source pixels.
const HEMS = [58,60,56,61,55,55,65,56,57,58,58,68,60,60,66,55,56,67];

// Phase zero is the passing pose for both walkers.
export function walkIndex(phase) {
  return Math.round(phase * WALK_FRAMES / (2*Math.PI)) % WALK_FRAMES;
}

// Cache one strip per direction for the active scientist. Keep the head
// intact, including asymmetric details like hair parts and spectacles.
export function companionCycle(sheet, row, column) {
  const strip = document.createElement('canvas');
  strip.width = 72 * WALK_FRAMES;
  strip.height = 72;
  const g = strip.getContext('2d');
  for (let i = 0; i < WALK_FRAMES; i++) {
    const phase = i * 2*Math.PI / WALK_FRAMES;
    g.save();
    g.translate(i*72, 0);
    g.beginPath();
    g.rect(0,0,72,72);
    g.clip();
    function part(x,y,w,h,tx,ty,tw=w,th=h,pose=column) {
      g.drawImage(sheet, pose*72+x, row*72+y, w,h, tx,ty,tw,th);
    }
    const swing = Math.sin(phase);
    if (column === 4) {
      const hem = HEMS[row];
      // Long robes hide the resting shoe. Use Wald’s plain dark boot
      // beneath them so a strip of skirt never rotates with the foot.
      const bootRow = hem > 60 ? AVATARS.indexOf('wald') : row;
      // The stride drawing already has a sharply upturned toe. Start
      // with the flat resting shoe and rotate it just once at the ankle.
      for (const far of [true,false]) {
        const foot = footPose(phase + Math.PI/2 + (far ? Math.PI : 0));
        const ankle = 36 + foot.x*.68;
        const lift = foot.lift*.52;
        const knee = 36 + foot.x*.35 + lift*.55;
        g.save();
        if (far) g.filter = 'brightness(75%)';
        g.translate(ankle,66-lift);
        // Keep the shin connected under the coat as the foot lifts.
        g.save();
        g.transform(1,0,(ankle-knee)/(15-lift),1,0,0);
        g.drawImage(sheet, column*72+29, bootRow*72+60,11,6,-5,-(15-lift),11,16-lift);
        g.restore();
        g.rotate(foot.pitch*.72);
        g.drawImage(sheet, column*72+28, bootRow*72+63,20,9,-6,-3,20,9);
        g.restore();
      }
      const drop = Math.sin(2*phase);
      // The coat swings opposite the near leg and trails at the hem.
      g.translate(36,26+drop);
      g.rotate(-.045*swing);
      part(0,0,72,27,-36,-26);
      g.transform(1,0,.105*swing,1,0,0);
      part(0,26,72,hem-26,-36,0);
    } else {
      // Front and rear views alternate weight between the two boots.
      // Stretch from the waist so long skirts move with the knees.
      const sway = 1.4*Math.cos(phase);
      const rise = 1.5*swing*swing;
      part(0,0,72,41,sway,-rise);
      for (const side of [-1,1]) {
        const x = side < 0 ? 0 : 36;
        const lift = 5*Math.max(0,side*swing*(column === 2 ? -1 : 1));
        part(x,40,36,32,x+sway,40-rise,36,32+rise-lift);
      }
    }
    g.restore();
  }
  return strip;
}
