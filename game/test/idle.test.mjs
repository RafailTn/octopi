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
