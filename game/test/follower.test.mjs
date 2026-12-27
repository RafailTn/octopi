import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { footPose } from '../lib/profile.js';
import { COMPANIONS } from '../lib/companions.js';
import { AVATARS, makeFollower, WALK_FRAMES, walkIndex } from '../lib/follower.js';

test('each gacha companion has a row of six poses', () => {
  assert.deepEqual([...AVATARS].sort(), COMPANIONS.map(c => c.id).sort());
  const png = readFileSync(new URL('../img/night/companions.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), 6 * 72);
  assert.equal(png.readUInt32BE(20), AVATARS.length * 72);
});

test('the follower rounds corners one tile behind at different frame rates', () => {
  for (const n of [4, 17, 100]) {
    const { p, advance } = makeFollower({x:0,y:0}, () => false);
    for (let i=1; i<=n; i++) advance({ x: i*2/n, y: 0 });
    assert.ok(Math.abs(p.x-1) < 1e-8);
    advance({ x:2, y:.5 });
    assert.ok(Math.abs(p.x-1.5) < 1e-8 && p.y === 0);
    advance({ x:2, y:1.5 });
    assert.ok(p.x === 2 && Math.abs(p.y-.5) < 1e-8);
    assert.deepEqual(p.face, [0,1]);
  }
});

test('the scientist cycle visits all 32 traveller poses and wraps at the passing pose', () => {
  assert.equal(WALK_FRAMES, 32);
  for (let i=0; i<=64; i++) {
    const phase = i*Math.PI/16;
    assert.equal(walkIndex(phase), i%32);
    const traveller = Math.round((phase+Math.PI/2)*16/Math.PI)%32;
    assert.equal((walkIndex(phase)+8)%32, traveller);
  }
  assert.equal(footPose(Math.PI/2).x, 0);
});
