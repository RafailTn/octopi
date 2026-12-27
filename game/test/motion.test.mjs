import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVE, body, step, collides, facing, steer, tileOf } from '../lib/motion.js';
import { camera, follow, CAM } from '../lib/camera.js';

// a little room: '#' is solid
const room = rows => (x, y) => (rows[y]?.[x] ?? '#') === '#';
const OPEN = room(['##########', '#........#', '#........#', '#........#', '#........#', '##########']);
const run = (b, input, seconds, solid, dt = 1 / 60) => { let d = 0; for (let t = 0; t < seconds - 1e-9; t += dt) d += step(b, input, dt, solid); return d; };

test('walking reaches a steady pace within a tenth of a second', () => {
  const wide = () => false;
  const b = body(0.5, 0.5);
  run(b, { x: 1, y: 0 }, 0.1, wide);
  assert.ok(Math.abs(b.vx - MOVE.walk) < 1e-9, 'at walking speed within a tenth of a second');
  const before = b.x;
  run(b, { x: 1, y: 0 }, 1, wide);
  assert.ok(Math.abs(b.x - before - MOVE.walk) < 0.01);
});

test('a diagonal is no faster than a straight line', () => {
  const b = body(0.5, 0.5);
  run(b, { x: 1, y: 1 }, 1, () => false);
  assert.ok(Math.hypot(b.x - 0.5, b.y - 0.5) <= MOVE.walk + 1e-6);
  assert.ok(Math.abs(b.x - b.y) < 1e-9);
});

test('letting go stops within a tenth of a tile', () => {
  const b = body(0.5, 0.5);
  run(b, { x: 1, y: 0 }, 0.5, () => false);
  const at = b.x;
  run(b, { x: 0, y: 0 }, 0.2, () => false);
  assert.equal(b.vx, 0);
  assert.ok(b.x - at < 0.2, `slid ${b.x - at}`);
});

test('the traveller never ends up inside a wall, even at slow frame rates', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 30, 0.1]) for (const input of [{ x: 1, y: 0 }, { x: -1, y: 1 }, { x: 1, y: -1 }, { x: 0, y: 1 }, { x: -1, y: -1 }]) {
    const b = body(4.5, 2.5);
    for (let k = 0; k < 200; k++) { step(b, input, dt, OPEN); assert.ok(!collides(b.x, b.y, OPEN), `inside a wall at ${b.x},${b.y} (dt ${dt})`); }
    assert.ok(b.x > 1 && b.x < 9 && b.y > 1 && b.y < 5);
  }
});

test('walking into a wall at an angle slides along it', () => {
  const b = body(2.5, 1.4);
  run(b, { x: 1, y: -1 }, 0.6, OPEN);
  assert.ok(b.hitY === -1 || b.vy === 0, 'stopped by the wall above');
  assert.ok(b.x > 4, `slid along to ${b.x}`);
});

test('a corner only just in the way is walked round; a wall square on is not', () => {
  // a post at (4, 2); walking right with the feet overlapping its row a little
  const post = room(['##########', '#........#', '#...#....#', '#........#', '##########']);
  const clip = body(2.5, 1.9);
  run(clip, { x: 1, y: 0 }, 1.2, post);
  assert.ok(clip.x > 5, `was nudged round the post, reached ${clip.x}`);
  assert.equal(tileOf(clip).y, 1);
  const square = body(2.5, 2.5);
  run(square, { x: 1, y: 0 }, 1.2, post);
  assert.ok(square.x < 4, 'stopped by the post');
  assert.ok(Math.abs(square.y - 2.5) < 1e-9, 'and not pushed sideways');
});

test('a gap one tile wide can be walked through without lining up exactly', () => {
  const door = room(['#########', '#...#...#', '#.......#', '#...#...#', '#########']);
  for (const y of [2.15, 2.5, 2.85, 1.95, 3.05]) {
    const b = body(1.5, y);
    run(b, { x: 1, y: 0 }, 1.5, door);
    assert.ok(b.x > 5, `from y=${y} reached only x=${b.x}`);
  }
});

test('facing follows the keys and holds through a diagonal', () => {
  assert.deepEqual(facing([0, 1], { x: 1, y: 0 }), [1, 0]);
  assert.deepEqual(facing([1, 0], { x: 1, y: -1 }), [1, 0]);
  assert.deepEqual(facing([0, -1], { x: 1, y: -1 }), [0, -1]);
  assert.deepEqual(facing([0, 1], { x: 0, y: 0 }), [0, 1]);
});

test('steering along a route arrives on its last tile', () => {
  const b = body(1.5, 1.5), route = [{ x: 2, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 2 }, { x: 3, y: 3 }, { x: 4, y: 3 }];
  for (let k = 0; k < 600 && route.length; k++) { const d = steer(b, route, OPEN); if (!d) break; step(b, d, 1 / 60, OPEN); }
  assert.deepEqual(tileOf(b), { x: 4, y: 3 });
  assert.ok(Math.hypot(b.x - 4.5, b.y - 3.5) < 0.1);
});

test('the camera eases after the traveller, looks ahead, and stays on the map', () => {
  const cam = camera(), view = { w: 15, h: 10 }, map = { w: 60, h: 40 };
  follow(cam, { x: 30, y: 20, vx: 0, vy: 0 }, view, map, 0.016, { snap: true });
  assert.ok(Math.abs(cam.x - 22.5) < 1e-9 && Math.abs(cam.y - 15) < 1e-9);
  // a shuffle inside the still window moves nothing
  follow(cam, { x: 30 + CAM.window * 0.9, y: 20, vx: 0, vy: 0 }, view, map, 0.016);
  assert.ok(Math.abs(cam.x - 22.5) < 1e-9);
  // walking right: the view never jumps, and ends up ahead of the traveller
  let x = 30, last = cam.x, worst = 0;
  for (let k = 0; k < 240; k++) { x += 5 / 60; follow(cam, { x, y: 20, vx: 5, vy: 0 }, view, map, 1 / 60); worst = Math.max(worst, Math.abs(cam.x - last)); last = cam.x; }
  assert.ok(worst < 0.2, `largest move in a frame ${worst}`);
  assert.ok(cam.x + view.w / 2 > x, 'looking ahead');
  follow(cam, { x: 1, y: 1, vx: 0, vy: 0 }, view, map, 0.016, { snap: true });
  assert.equal(cam.x, 0); assert.equal(cam.y, 0);
  follow(cam, { x: 59, y: 39, vx: 0, vy: 0 }, view, map, 0.016, { snap: true });
  assert.equal(cam.x, 45); assert.equal(cam.y, 30);
  // a map smaller than the view is centred
  follow(cam, { x: 3, y: 3, vx: 0, vy: 0 }, view, { w: 9, h: 6 }, 0.016, { snap: true });
  assert.equal(cam.x, -3); assert.equal(cam.y, -2);
});

test('with reduced motion the camera does not scroll: it cuts when the traveller nears the edge', () => {
  const cam = camera(), view = { w: 15, h: 10 }, map = { w: 60, h: 40 }, opt = { reduced: true };
  follow(cam, { x: 30, y: 20, vx: 0, vy: 0 }, view, map, 0.016, opt);
  const x0 = cam.x;
  let cuts = 0, last = cam.x;
  for (let x = 30; x < 45; x += 0.1) { follow(cam, { x, y: 20, vx: 5, vy: 0 }, view, map, 0.016, opt); if (cam.x !== last) { cuts++; last = cam.x; } }
  assert.equal(x0, 22.5);
  assert.ok(cuts >= 1 && cuts <= 4, `${cuts} cuts over fifteen tiles`);
});
