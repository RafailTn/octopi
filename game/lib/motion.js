// How the traveller moves. Pure: no DOM, no clock; the world calls step() once
// a frame. Positions are in tiles (tile (i, j) covers i..i+1 by j..j+1) and
// (x, y) is the middle of the traveller's feet, a small box that collides with
// solid tiles.
//
// The model, after free-moving top-down adventure games rather than tile
// steppers: eight directions at an even speed, a very short run-up and stop,
// sliding along whatever is hit, and a nudge round a corner that is only just
// in the way, so a doorway never has to be lined up exactly.

export const MOVE = {
  walk: 4.4,        // tiles a second
  rise: 0.07,       // seconds to reach full speed
  fall: 0.05,       // seconds to stop
  hw: 0.3,          // half the width of the feet
  hh: 0.22,         // half their depth
  nudge: 0.42,      // how much of a corner (in tiles) is walked round without asking
  maxStep: 0.2,     // the longest move made in one piece, so nothing is stepped over
};
const EPS = 1e-4;

export const body = (x, y) => ({ x, y, vx: 0, vy: 0, hitX: 0, hitY: 0 });
export const tileOf = b => ({ x: Math.floor(b.x), y: Math.floor(b.y) });
export const speedOf = b => Math.hypot(b.vx, b.vy);

// Is any tile under the feet solid, were they at (x, y)?
export function collides(x, y, solid, m = MOVE) {
  const x0 = Math.floor(x - m.hw), x1 = Math.floor(x + m.hw), y0 = Math.floor(y - m.hh), y1 = Math.floor(y + m.hh);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (solid(i, j)) return true;
  return false;
}

// input: { x, y } each -1, 0 or 1 (or any vector, as when walking to a click).
// solid(i, j): true where the traveller cannot stand.
// Returns the distance moved, in tiles.
export function step(b, input, dt, solid, m = MOVE) {
  const len = Math.hypot(input.x, input.y);
  const top = m.walk;
  const tx = len ? (input.x / len) * top * Math.min(1, len) : 0, ty = len ? (input.y / len) * top * Math.min(1, len) : 0;
  // approach the wanted velocity: quickly up, more quickly down
  const rate = top * dt / (len ? m.rise : m.fall);
  const dvx = tx - b.vx, dvy = ty - b.vy, dv = Math.hypot(dvx, dvy);
  if (dv <= rate) { b.vx = tx; b.vy = ty; } else { b.vx += (dvx / dv) * rate; b.vy += (dvy / dv) * rate; }
  b.hitX = b.hitY = 0;
  let left = dt, moved = 0;
  const sx = b.x, sy = b.y;
  while (left > 1e-6) {
    const v = Math.max(Math.abs(b.vx), Math.abs(b.vy));
    if (v < 1e-5) break;
    const h = Math.min(left, m.maxStep / v);
    left -= h;
    if (b.vx) moveAxis(b, 'x', b.vx * h, solid, m, h, input);
    if (b.vy) moveAxis(b, 'y', b.vy * h, solid, m, h, input);
  }
  moved = Math.hypot(b.x - sx, b.y - sy);
  return moved;
}

function moveAxis(b, axis, d, solid, m, h, input) {
  const other = axis === 'x' ? 'y' : 'x', half = axis === 'x' ? m.hw : m.hh, halfO = axis === 'x' ? m.hh : m.hw;
  const at = (p, q) => (axis === 'x' ? collides(p, q, solid, m) : collides(q, p, solid, m));
  const next = b[axis] + d;
  if (!at(next, b[other])) { b[axis] = next; return; }
  // against something: stand flush with it
  const flush = d > 0 ? Math.floor(next + half) - half - EPS : Math.floor(next - half) + 1 + half + EPS;
  if (!at(flush, b[other]) && (d > 0 ? flush >= b[axis] : flush <= b[axis])) b[axis] = flush;
  if (axis === 'x') { b.hitX = Math.sign(d); b.vx = 0; } else { b.hitY = Math.sign(d); b.vy = 0; }
  // a corner only just in the way: if nothing is being asked on the other
  // axis, step round it at walking pace
  if (input[other]) return;
  const probe = b[axis] + Math.sign(d) * 0.08, o = b[other];
  const up = (o + halfO) - Math.floor(o + halfO) + EPS;          // shift needed to clear the tile below or right
  const down = Math.ceil(o - halfO) - (o - halfO) + EPS;         // shift needed to clear the tile above or left
  const pace = m.walk * h;
  const tryShift = s => {
    if (Math.abs(s) > m.nudge || at(probe, o + s)) return false;
    const move = Math.sign(s) * Math.min(Math.abs(s), pace);
    if (!at(b[axis], o + move)) b[other] = o + move;
    return true;
  };
  if (up <= down) { if (!tryShift(-up)) tryShift(down); } else if (!tryShift(down)) tryShift(-up);
}

// Which of the four ways the traveller faces, given what is being asked. A
// diagonal keeps the current facing while it is one of the two held, so
// rounding a corner does not flick the figure about.
export function facing(face, input) {
  const ix = Math.sign(input.x), iy = Math.sign(input.y);
  if (!ix && !iy) return face;
  if (ix && iy) {
    if ((face[0] === ix && !face[1]) || (face[1] === iy && !face[0])) return face;
    return Math.abs(input.x) >= Math.abs(input.y) ? [ix, 0] : [0, iy];
  }
  return ix ? [ix, 0] : [0, iy];
}

// Steering along a route of tiles (as from a click): head for the furthest
// tile of the route that can be walked to in a straight line.
export function steer(b, route, solid, m = MOVE) {
  while (route.length > 1 && clear(b, centre(route[1]), solid, m)) route.shift();
  if (!route.length) return null;
  const c = centre(route[0]), dx = c.x - b.x, dy = c.y - b.y, d = Math.hypot(dx, dy);
  if (d < 0.06) { route.shift(); return route.length ? steer(b, route, solid, m) : null; }
  // slow into the last tile so the stop is not overshot
  const k = route.length === 1 ? Math.min(1, Math.max(0.25, d / 0.5)) : 1;
  return { x: (dx / d) * k, y: (dy / d) * k };
}
const centre = t => ({ x: t.x + 0.5, y: t.y + 0.5 });
function clear(b, to, solid, m) {
  const dx = to.x - b.x, dy = to.y - b.y, n = Math.ceil(Math.hypot(dx, dy) / 0.2);
  for (let k = 1; k <= n; k++) if (collides(b.x + (dx * k) / n, b.y + (dy * k) / n, solid, m)) return false;
  return true;
}
