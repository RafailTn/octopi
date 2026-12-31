import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../runtime/progress.js';
import { buildings, buildingFor } from '../lib/buildings.js';
import { residents } from '../lib/remnants.js';
import { tales, beatKey, solveAction, readySteps } from '../lib/quests.js';
import { furnitureBeat, furnitureName, furnitureTarget, questTarget } from '../lib/indoor-quests.js';
import { destination, leads, storyScenes } from '../lib/quest-scenes.js';

test('resident directions name the right workplace without revealing an unmet witness',()=>{
  for(const person of residents) {
    const b=buildingFor(person.id);
    const where=destination(person.id,{});
    assert.ok(where.startsWith(person.name+' · '),person.id);
    if(b) {
      assert.equal(where.split(' · ').filter(part=>part.replace(/^The /,'')===b.name).length,1,where);
      assert.ok(!destination(person.id,{},{placeOnly:true}).includes(person.name),person.name);
    }
  }
  assert.match(destination('bottle'),/Bottle Merchant’s Glasshouse · Harbour · Driftwood Isle/);
  assert.match(destination(furnitureTarget('net'),{}),/Chart table · Net Mender’s Shed · Strand of Lost Ledgers/);
  assert.match(destination('foundations/x1'),/drying stage · The Flats/);
  assert.match(destination('causal/0'),/warning wheel/);
  assert.match(destination(furnitureTarget('window'),{}),/Observatory window · Frost Lookout · Frost Observatory.*First pass/);
  assert.match(destination('counter'),/Spore Counter · The Gauge House · Golem Reef/);
});

test('each relocated beat has a single indoor prompt and keeps the original progress key',async()=>{
  await P.initProgress({ephemeral:true});
  const moved=[];
  for(const b of buildings) {
    const key=furnitureBeat(b.id);
    if(!key) continue;
    moved.push(key);
    const t=tales.find(t=>t.id===key.split('/')[0]);
    const s=t.steps.find(s=>beatKey(t,s)===key);
    const furniture={kind:'furniture',id:b.id};
    const occupant=residents.find(p=>p.id===b.id);
    const landmark={kind:'landmark',room:0};
    const map={rooms:[{key:b.key}]};
    const story=storyScenes({island:b.island,map,landmarks:[landmark]});
    const {q}=story;
    q.done={};
    for(const step of t.steps) {
      if(step===s) break;
      assert.ok(solveAction(q,t,step,step.order || step.choices?.[0][0],0));
    }
    story.refresh();
    assert.deepEqual(readySteps(q,t),[s]);
    assert.equal(questTarget(t,s),furnitureTarget(b.id));
    assert.ok(story.offersHere(furniture));
    assert.ok(story.prompt(furniture).includes(s.verb),key);
    assert.ok(!story.prompt(landmark).includes(s.verb),key);
    assert.ok(!story.prompt(occupant).includes(s.verb),key);
    assert.ok(leads(q,t,0)[0].includes(furnitureName(b.id)+' · '+b.name),key);
    assert.ok(solveAction(q,t,s,s.order || s.choices?.[0][0],0));
    story.refresh();
    assert.ok(q.done[key]);
    assert.equal(story.offersHere(furniture),false);
    if(t.landmark===b.island+'/'+b.key && t.steps.at(-1)===s) assert.equal(story.repair(landmark),t);
  }
  assert.deepEqual(moved.sort(),['bell/timeline','blanket/return','cathedral/roof','knocking/wreck',
    'nine/bundle','plans/outside','voyage/pins','window/pane']);
});
