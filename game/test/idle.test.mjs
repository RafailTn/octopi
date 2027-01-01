import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rigFor, pose, residentsIdle } from '../lib/idle.js';
import { residents } from '../lib/remnants.js';
import { rosters } from '../lib/keepers.js';
import { MOBS, GUARDIANS } from '../lib/bestiary.js';
import { AVATARS } from '../lib/follower.js';
import { ROSTERS } from '../lib/battle.js';
import { bossSheet } from '../lib/boss-portrait.js';
import { chamberPlayback, detents } from '../lib/chamber-motion.js';

test('the chamber holds each drawing for 100 ms and completes the loop before resting on victory',()=>{
  const play=chamberPlayback('saddle-wyvern',bossSheet);
  for(let i=0;i<72;i++){
    assert.equal(play(i*100),i%36);
    assert.equal(play(i*100+99),i%36);
  }
  assert.equal(play(7200),0);
  assert.equal(play(7200,'warning'),0);
  assert.equal(play(7400,'warning'),4);
  assert.equal(play(7400,'released'),4);
  assert.equal(play(7500,'released'),6);
  assert.equal(play(9100,'released'),0);
  assert.equal(play(16000,'released'),0);
});

test('controls change the pace of the painted frames without snapping on a reversal',()=>{
  for(const [id,controls] of Object.entries(detents)){
    for(const [index,limb] of controls.entries()){
      const play=chamberPlayback(id,bossSheet);
      const forward={index,direction:Math.sign(limb)};
      const reverse={index,direction:-forward.direction};
      play(0,'watch',forward);
      const peak=play(200,'watch',forward);
      assert.ok(peak>2,id);
      assert.equal(play(200,'watch',reverse),peak,id);
      assert.ok(play(400,'watch',reverse)-peak<2,id);
      const reset=play(400);
      assert.equal(play(500),reset+1,id);
    }
  }
});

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
  for(const key of Object.keys(GUARDIANS)) {
    const [island,unit]=key.split('-');
    check('guardian',island,+unit,undefined);
  }
});

test('spirits do not get a second idle rig from the resident renderer',()=>{
  AVATARS.forEach((id,i)=>assert.equal(rigFor('companion','',i,id),null));
});

test('engraved sentries have individual joints and stay within the two-field renderer',async()=>{
  const {layersFor}=await import('../lib/idle-parts.js');
  const shapes=new Set();
  for(const key of Object.keys(GUARDIANS)) {
    const [island,unit]=key.split('-');
    const rig=rigFor('guardian',island,+unit,key);
    const layers=layersFor(rig);
    assert.ok(layers.parts.length>0 && layers.parts.length<=2,key);
    assert.equal(pose(rig,rig.step*.5-rig.phase+1).frame,.5);
    shapes.add(JSON.stringify(layers));
  }
  assert.equal(shapes.size,Object.keys(GUARDIANS).length);
});

test('each chamber control reaches an actual joint and returns to idle without snapping on a drag',async()=>{
  const {chamberMotion,detents}=await import('../lib/chamber-motion.js');
  const {puzzles}=await import('../lib/puzzles.js');
  const {layersFor}=await import('../lib/idle-parts.js');
  const rest={gesture:0,follow:0,lead:0};
  for(const [id,puzzle] of Object.entries(puzzles)) {
    if(id==='noise-gremlin') continue; // Pupil responds in the Beacon renderer.
    const {parts}=layersFor({kind:'boss',id});
    assert.equal(detents[id].length,puzzle.controls.length,id);
    for(const [index,entry] of detents[id].entries()) {
      assert.ok(parts[Math.abs(entry)-1],id);
      const draw=chamberMotion(id);
      const stroke={index,direction:1},reverse={index,direction:-1};
      assert.deepEqual(draw(rest,0,stroke),[0,0,0]);
      const peak=draw(rest,200,stroke);
      assert.equal(peak[Math.abs(entry)-1],entry<0?-.48:1,id);
      assert.deepEqual(draw(rest,201,reverse),peak);
      assert.equal(draw(rest,401,reverse)[Math.abs(entry)-1],entry<0?1:-.48,id);
      assert.deepEqual(draw(rest,800,reverse),[0,0,0]);
    }
  }
});

test('holding a fast dial still reaches the final pose',async()=>{
  const {chamberMotion}=await import('../lib/chamber-motion.js');
  const draw=chamberMotion('singular-shade');
  const rest={gesture:0,follow:0,lead:0};
  for(let t=0;t<=420;t+=35) {
    const pose=draw(rest,t,{index:0,direction:1});
    if(t>=170)assert.equal(pose[0],1);
  }
  assert.deepEqual(draw(rest,421,null),[0,0,0]);
});

test('all 85 encounters have distinct actions even with timing and phase removed',async()=>{
  const {layersFor}=await import('../lib/idle-parts.js');
  const names=new Set(), curves=new Set();
  function check(kind,island,cell,id){
    const rig=rigFor(kind,island,cell,id);
    const {parts}=layersFor(rig);
    const score=rig.score;
    assert.ok(score,id);
    assert.ok(!names.has(score.name),score.name);
    names.add(score.name);
    if(kind!=='boss')assert.equal(score.travel.length,2*parts.length,score.name);
    for(const keys of [score.first,score.second,score.third].slice(0,parts.length)){
      assert.ok(keys,score.name);
      assert.deepEqual(keys.slice(-2),[36,0]);
      for(let i=2;i<keys.length;i+=2)assert.ok(keys[i]>keys[i-2] && Math.abs(keys[i+1])<=1,score.name);
    }
    const sequence=Array.from({length:72},(_,i)=>{
      const p=pose(rig,i*rig.step/2-rig.phase+1);
      return [p.gesture,p.follow,p.lead].slice(0,parts.length);
    });
    const curve=JSON.stringify(sequence);
    assert.ok(!curves.has(curve),score.name);
    curves.add(curve);
  }
  for(const [island,list] of Object.entries(rosters)){
    list.forEach((name,i)=>check('keeper',island,i,name));
    MOBS[island].forEach((name,i)=>check('creature',island,i,name));
    ROSTERS[island].forEach(({id},i)=>check('boss',island,i,id));
  }
  for(const key of Object.keys(GUARDIANS)){
    const [island,cell]=key.split('-');
    check('guardian',island,+cell,key);
  }
  assert.equal(curves.size,85);
});
