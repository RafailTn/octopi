import { bossArea } from '../lib/clearance.js';
import { clearTerritory } from './clear-territory.mjs';
import { readFileSync } from "node:fs";
import { GRADED, stepKey } from "../../app/runtime/steps.js";
import { unitKey } from "../../content/course.js";
import { lessonGate } from "../lib/gates.js";
import { canSkipPractice } from "../lib/territories.js";
import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { islandInput } from '../lib/world-data.js';
import { generate, blockedFn, distances, around, settleResidents, roomAt } from '../lib/worldgen.js';
import { residents } from '../lib/remnants.js';
import { fieldKeeper, fieldLimit, fieldBudget, fieldProblem, territories } from '../lib/territories.js';
import { correct } from '../lib/riddles.js';
import * as B from '../lib/battle.js';

const today='2026-12-27';
for (const track of tracks) test(track.id+' has sufficient local riddles even with all lessons spent',()=>{
  const map=generate(...islandInput(track,{tracks,unitEntries,cases}));
  const id=track.id;
  assert.deepEqual(territories[id].flat().sort(),map.rooms.map(r=>r.key).sort());
  let battle=B.fresh(today);
  for(let position=0;position<8;position++) {
    // Exercise the full prompt budget without previously banked post answers.
    battle.foes[id].solved = battle.foes[id].carried = 0;
    const v=B.view(battle,today,id);
    const door=map.objects.find(o=>o.id===v.monsterId);
    assert.equal(door.territory,v.index);
    const last=Math.max(0,door.unit);
    const gates=map.districts.filter(d=>d.unit>last).flatMap(d=>d.gate);
    const locals=settleResidents(map,residents,null,position,i=>i<=last);
    const d=distances(map,blockedFn(map,[...gates,...locals]),[map.spawn]);
    const here=map.objects.filter(o=>fieldKeeper(o) && roomAt(map,o.x,o.y).key===door.key &&
      around(o.x,o.y).some(p=>d[p.y*map.width+p.x]>=0));
    assert.ok(here.length>=2,door.title);
    const budget=fieldBudget(v.required), prompts=new Set();
    for(let i=0;i<budget;i++){
      const keeper=here[Math.floor(i/fieldLimit)%here.length];
      B.visit(battle,id,keeper.kind+':'+keeper.id);
      const problem=fieldProblem(id,position,i);
      assert.ok(correct(problem,problem[1].toFixed(4)));
      prompts.add(problem[0]);
      const right=i>=budget-v.required;
      assert.ok(B.attemptField(battle,id,position,i,keeper.id,right));
      assert.ok(!B.attemptField(battle,id,position,i,keeper.id,true));
      if(i===fieldLimit-1) {
        battle=B.normalise(JSON.parse(JSON.stringify(battle)),today);
        assert.ok(!B.attemptField(battle,id,position,i+1,keeper.id,true));
      }
    }
    assert.equal(prompts.size,budget);
    if (!v.lap) {
      assert.equal(B.view(battle,today,id).pending,false);
      assert.equal(B.defeat(battle,id,position),false);
      clearTerritory(battle,id);
    }
    assert.ok(B.view(battle,today,id).pending);
    assert.ok(B.defeat(battle,id,position));
    assert.equal(B.view(battle,today,id).field.attempt,0);
    assert.ok(!B.attemptField(battle,id,position,0,here[0].id,true));
  }
});

const available=new Set(JSON.parse(readFileSync(new URL('../../content/available.json',import.meta.url))));
for(const track of tracks) test(track.id+' opens each first-lap door with its own lessons in order',async()=>{
  const id=track.id;
  const map=generate(...islandInput(track,{tracks,unitEntries,cases}));
  const route=territories[id].flat();
  const owned=track.units.flatMap(u=>u.lessons.filter(l=>!l.ref).map(l=>
    map.objects.find(k=>k.kind==='keeper' && !k.linked && k.id===l.id)));
  const ranks=owned.map(k=>route.indexOf(roomAt(map,k.x,k.y).key));
  assert.deepEqual(ranks,[...ranks].sort((a,b)=>a-b));
  const battle=B.fresh(today);
  for(let i=0;i<4;i++) {
    const door=map.objects.find(o=>o.kind==='monster' && o.index===i);
    const last=bossArea(id,i).last;
    const best=key=>track.units.slice(0,last).some((_,j)=>unitKey(track,j)===key)?1:0;
    const gates=map.districts.filter(d=>d.unit>last).flatMap(d=>d.gate);
    const people=settleResidents(map,residents,null,i,j=>j<=last);
    const d=distances(map,blockedFn(map,[...gates,...people]),[map.spawn]);
    const reachable=o=>around(o.x,o.y).some(p=>d[p.y*map.width+p.x]>=0);
    assert.ok(reachable(door),door.title);
    battle.foes[id].solved=0; // No carried credit from earlier territories.
    for(const k of owned.filter(k=>k.territory===i && k.unit<=last)) {
      assert.ok(available.has(k.id) && reachable(k),k.id);
      assert.equal(lessonGate(tracks,k.id,best,unitKey),null);
      B.visit(battle,id,'keeper:'+k.id);
      assert.ok(B.creditCommission(battle,id,k.id));
      const lesson=(await import('../../content/lessons/'+id+'/'+k.id+'.js')).default;
      lesson.steps.forEach((s,j)=>{
        if(!GRADED.has(s.kind) || canSkipPractice(lesson.track,s)) return;
        assert.ok(B.payLessonStep(battle,k.id,stepKey(s,j)));
        B.strike(battle,B.TUNING.lessonAnswer,today,null,id);
      });
    }
    for (const post of map.objects.filter(o=>o.kind==='scout' && o.territory===i)) {
      assert.ok(reachable(post),post.title);
      const v=B.view(battle,today,id);
      assert.equal(v.pending,false);
      assert.ok(B.attemptField(battle,id,i,v.field.attempt,post.id,true));
    }
    const v=B.view(battle,today,id);
    assert.ok(v.pending,door.title+' '+v.solved+'/'+v.required);
    assert.ok(B.defeat(battle,id,i));
  }
});
