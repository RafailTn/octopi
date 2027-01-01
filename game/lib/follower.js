import { facing } from './motion.js';

// The spirit atlas uses this order, three scientists per row. Keep the
// original indexes stable when changing the Camp display order.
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
