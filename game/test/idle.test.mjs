import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rigFor, pose, residentsIdle } from '../lib/idle.js';
import { residents } from '../lib/remnants.js';
import { rosters } from '../lib/keepers.js';
import { MOBS, GUARDIANS } from '../lib/bestiary.js';
import { AVATARS } from '../lib/follower.js';
import { ROSTERS } from '../lib/battle.js';

test('every NPC has a distinct, repeatable idle cycle',()=>{
  const seen=new Set();
  function check(kind,island,cell,id) {
    const rig=rigFor(kind,island,cell,id);
    const frames=Array.from({length:80},(_,i)=>pose(rig,i*100));
    assert.deepEqual(pose(rigFor(kind,island,cell,id),0),frames[0]);
    const angles=frames.map(p=>p.angle);
    assert.ok(Math.max(...angles)-Math.min(...angles)>.045,kind+' '+id);
    assert.ok(frames.every(p=>Math.abs(p.air)<=1 && Math.abs(p.sway)<=1 && Math.abs(p.angle)<.3));
    const signature=JSON.stringify(frames);
    assert.ok(!seen.has(signature),kind+' '+id);
    seen.add(signature);
  }
  assert.equal(Object.keys(residentsIdle).length,residents.length);
  for (const r of residents) check(r.kind,r.island,r.cell,r.id);
  for (const island of Object.keys(rosters)) {
    rosters[island].forEach((name,i)=>check('keeper',island,i,name));
    rosters[island].forEach((name,i)=>check('scout',island,i,name));
    ROSTERS[island].forEach(({id},i)=>check('boss',island,i,id));
    MOBS[island].forEach((name,i)=>check('creature',island,i,name));
  }
  for(const key of Object.keys(GUARDIANS)) {
    const [island,unit]=key.split('-');
    check('guardian',island,+unit,undefined);
  }
  AVATARS.forEach((id,i)=>check('companion','',i,id));
});

test('all sprite layers have valid joints and return to the same pose after 36 ticks',async()=>{
  const {layersFor}=await import('../lib/idle-parts.js');
  function check(kind,island,cell,id) {
    const rig=rigFor(kind,island,cell,id);
    const {head,parts}=layersFor(rig);
    const moving=head?[head,...parts]:parts;
    assert.ok(moving.length>0);
    for(const {x,y,angle,outline} of moving) {
      assert.ok([x,y,angle].every(Number.isFinite));
      assert.ok(outline.length>=6 && outline.length%2===0);
      assert.ok(outline.every(n=>n>=0 && n<=96));
    }
    const at=i=>pose(rig,i*rig.step-rig.phase+1);
    assert.deepEqual(at(0),at(36));
    const poses=Array.from({length:36},(_,i)=>at(i));
    assert.ok(poses.some(p=>p.gesture>=.8));
    assert.ok(poses.some(p=>p.gesture!==p.follow));
    assert.ok(poses.some(p=>p.drop>=3));
    assert.ok(poses.some(p=>p.blink));
  }
  for(const r of residents) check(r.kind,r.island,r.cell,r.id);
  for(const [island,list] of Object.entries(rosters)) {
    list.forEach((name,i)=>check('keeper',island,i,name));
    ROSTERS[island].forEach(({id},i)=>check('boss',island,i,id));
    MOBS[island].forEach((name,i)=>check('creature',island,i,name));
  }
  AVATARS.forEach((id,i)=>check('companion','',i,id));
});
