import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { footPose, WALK_FRAMES, walkIndex } from '../lib/profile.js';
import { COMPANIONS } from '../lib/companions.js';
import { AVATARS, makeFollower } from '../lib/follower.js';
import { CELL, COLUMNS, colours, mids, tails, profileTips, rearTips, plates, napes, sockets, folds } from '../lib/spirit-art.js';
import { spiritPose, spiritHeading, expression } from '../lib/spirit-poses.js';
import { body, step } from '../lib/motion.js';

test('every recruit has a registered spirit and a fitted set of expressions', () => {
  assert.deepEqual(AVATARS, COMPANIONS.map(c => c.id));
  const png = readFileSync(new URL('../img/night/spirits.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), COLUMNS * CELL);
  assert.equal(png.readUInt32BE(20), AVATARS.length / COLUMNS * CELL);
  for (const data of [colours, mids, tails, profileTips, rearTips, plates, napes, sockets, folds])
    assert.equal(data.length, AVATARS.length);
  const performances = new Set();
  for (const [i,id] of AVATARS.entries()) {
    const frames = Array.from({length:240},(_,k)=>expression(i,k/240));
    assert.ok(frames.every(s=>Object.values(s).every(Number.isFinite)),id);
    assert.ok(frames.some(s=>s.left===1 || s.right===1),id);
    assert.ok(frames.some(s=>Math.abs(s.bow)>.2 || Math.abs(s.tilt)>.2),id);
    performances.add(JSON.stringify(frames));
  }
  assert.equal(performances.size, AVATARS.length);
});

test('spirits follow the travel heading briefly, then turn toward the traveller', () => {
  const heading = spiritHeading();
  const hero = {b:{x:3,y:4}, face:[0,-1], moving:false, idle:0};
  const west = {x:2,y:4};
  assert.equal(heading(hero, false, west), 'idle-right');
  hero.moving = true;
  for (const [x,y,view] of [[0,-1,'back'],[1,0,'right'],[0,1,'front'],[-1,0,'left']]) {
    hero.face = [x,y];
    assert.equal(heading(hero, false, west), view);
  }
  hero.moving = false;
  hero.idle = 200;
  assert.equal(heading(hero, false, west), 'left');
  hero.idle = 600;
  assert.equal(heading(hero, false, west), 'idle-right');
  hero.idle = 0;
  hero.moving = true;
  assert.equal(heading(hero, true, west), 'left');
  hero.moving = false;
  assert.equal(heading(hero, true, west), 'idle-right');
  hero.moving = true;
  assert.equal(heading(hero, false, west), 'left');
  assert.equal(heading({...hero,moving:false}, false, west), 'idle-right');
});

test('idle views use relative position, including diagonals and overlapping feet', () => {
  const heading = spiritHeading();
  const hero = {b:{x:10,y:15}, face:[1,0], moving:false, idle:2000};
  for (const [x,y,view] of [
    [11,15,'idle-left'],[9,15,'idle-right'],[10,14,'front'],[10,16,'back'],
    [10.01,16,'back'],[9.99,14,'front'],[10.7,14.3,'idle-left'],[9.3,15.7,'idle-right'],
    [10,15,'front'],
  ]) {
    assert.equal(heading(hero, false, {x,y}), view);
  }
});

test('hover runs during travel, gestures wait for a stop and reduced motion freezes both', () => {
  for(const [i,id] of AVATARS.entries()) {
    const pose=(idle,clock=idle)=>spiritPose(i,clock,idle,false);
    assert.notEqual(pose(0,100).hover,pose(0,800).hover,id);
    assert.notEqual(pose(0,100).wave,pose(0,800).wave,id);
    assert.equal(pose(0,3500).wave,pose(3500,3500).wave,id);
    assert.equal(spiritPose(i,2700,2700,true).wave,null,id);
    assert.equal(pose(0,3900).gesture,0,id);
    assert.equal(pose(750).gesture,0,id);
    assert.ok(pose(3500).gesture>.35,id);
    assert.equal(pose(7500).gesture,0,id);
    assert.equal(pose(12000).cycle,1,id);
    assert.deepEqual(spiritPose(i,2700,2700,true),spiritPose(i,13000,13000,true),id);
  }
});

test('Noether holds her left eye closed while the opposite eye stays open', () => {
  const noether=AVATARS.indexOf('noether');
  for(let cycle=0;cycle<3;cycle++) {
    for(let k=134;k<=148;k++) {
      const {left,right}=expression(noether,k/240,cycle);
      assert.deepEqual([left,right],[0,1]);
      const mirrored=expression(noether,k/240,cycle,'idle-right');
      assert.deepEqual([mirrored.left,mirrored.right],[1,0]);
    }
    for (const u of [.52,.68]) assert.equal(expression(noether,u,cycle).right,0);
  }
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

test('all four diagonal walks keep one view with even or uneven frame times', () => {
  const clear = () => false;
  for (const frames of [[1/30], [1/60], [1/120], [.016, .0167, .017, .032, .0166, .0083]]) {
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      // Different coordinate magnitudes make equal displacements round differently.
      const traveller = body(15.5, 50.5);
      const { p, advance } = makeFollower(traveller, clear);
      let face;
      for (let i = 0, t = 0; t < 2; i++) {
        const dt = frames[i % frames.length];
        step(traveller, {x,y}, dt, clear);
        advance(traveller);
        t += dt;
        if (t < .36) continue; // clear the first tile connecting the two walkers
        face ??= p.face;
        assert.deepEqual(p.face, face);
        assert.equal(p.face[0]*x + p.face[1]*y, 1);
        assert.ok(Math.abs(Math.hypot(traveller.x-p.x, traveller.y-p.y)-1) < 1e-8);
      }
    }
  }
});

test('diagonal steering keeps the previous view until a clear turn reaches the follower', () => {
  const { p, advance } = makeFollower({x:0,y:0}, () => false);
  advance({x:0,y:-2});
  assert.deepEqual(p.face, [0,-1]);
  for (let i=1; i<=30; i++) {
    advance({x:i*.1, y:-2-i*.1+(i%2)*.001});
    assert.deepEqual(p.face, [0,-1]);
  }
  advance({x:3.5,y:-5.01});
  assert.deepEqual(p.face, [0,-1]);
  advance({x:4.5,y:-5.03});
  assert.deepEqual(p.face, [1,0]);
});

test('the traveller still visits all 32 walking poses and wraps at the passing pose', () => {
  assert.equal(WALK_FRAMES, 32);
  for (let i=0; i<=64; i++) {
    const phase = i*Math.PI/16;
    assert.equal(walkIndex(phase), i%32);
    const traveller = Math.round((phase+Math.PI/2)*16/Math.PI)%32;
    assert.equal((walkIndex(phase)+8)%32, traveller);
  }
  assert.equal(footPose(Math.PI/2).x, 0);
});
