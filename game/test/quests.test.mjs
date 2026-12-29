import test from 'node:test';
import assert from 'node:assert/strict';
import { tales,taleById,beatKey,progressOf,finished,offers,readySteps,solveAction,storyState,description } from '../lib/quests.js';
import { residents,conversation } from '../lib/remnants.js';
import { hearings,adviceResult } from '../lib/council-evidence.js';
import { LAYOUTS } from '../lib/islands.js';
import { tracks,unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { islandInput } from '../lib/world-data.js';
import { generate,blockedFn,distances,around,settleResidents } from '../lib/worldgen.js';

test('one local story per territory and four independent threads have stable, reachable targets',()=>{
  const keys=new Set();
  assert.equal(tales.length,20);
  assert.equal(new Set(tales.map(t=>t.id)).size,20);
  const places=new Set(residents.map(p=>p.id));
  assert.deepEqual(new Set(tales.flatMap(t=>t.steps.map(s=>s.at).filter(at=>!at.includes('/')))),places);
  for(const track of tracks) {
    const id=track.id;
    assert.deepEqual(tales.filter(t=>t.island===id).map(t=>t.index),[0,1,2,3]);
    const map=generate(...islandInput(track,{tracks,unitEntries,cases}));
    const locals=settleResidents(map,residents,null);
    for(const landmark of map.props.filter(p=>p.landmark)) {
      const room=map.rooms[landmark.room];
      places.add(id+'/'+room.key);
      const gates=map.districts.filter(d=>d.unit>Math.max(0,room.unit)).flatMap(d=>d.gate);
      const d=distances(map,blockedFn(map,[...gates,...locals]),[map.spawn]);
      assert.ok(around(landmark.x,landmark.y).some(p=>d[p.y*map.width+p.x]>=0),id+'/'+room.key);
    }
  }
  for(const t of tales) {
    if(t.landmark) assert.ok(places.has(t.landmark));
    if(t.shortcut) {
      const [a,b]=t.shortcut;
      assert.ok(places.has(t.island+'/'+a)&&places.has(t.island+'/'+b));
      assert.notEqual(a,b);
    }
    for(const s of t.steps) {
      const key=beatKey(t,s);
      assert.ok(places.has(s.at),key);
      assert.ok(!keys.has(key));
      keys.add(key);
      if(s.order) assert.ok(s.order.every(i=>s.pieces[i])&&new Set(s.order).size===s.order.length);
    }
  }
  assert.equal(tales.filter(t=>t.shortcut).length, Object.keys(LAYOUTS).length);
});

test('each story resumes at every step, permits retries and records a single personal ending',()=>{
  for(const t of tales) for(const branch of [0,1]) {
    let q=storyState({});
    const sequence=t.unordered?[...t.steps.slice(0,t.unordered).reverse(),...t.steps.slice(t.unordered)]:t.steps;
    for(const [i,s] of sequence.entries()) {
      assert.equal(progressOf(q,t),i);
      assert.ok(offers(q,s.at,4).some(o=>o.t===t&&o.s===s));
      if(s.order||s.choices) assert.equal(solveAction(q,t,s,[],4),false);
      if(s.order) {
        q.drafts[beatKey(t,s)]=[0];
        q=JSON.parse(JSON.stringify(q));
        assert.deepEqual(q.drafts[beatKey(t,s)],[0]);
        if(!s.set) assert.equal(solveAction(q,t,s,s.order.slice().reverse(),4),false);
      }
      const answer=s.choices?s.choices[branch][0]:s.set?s.order.slice().reverse():s.order;
      assert.ok(solveAction(q,t,s,answer,4),beatKey(t,s));
      assert.ok(description(q,t,s));
      q=JSON.parse(JSON.stringify(q));
      assert.equal(solveAction(q,t,s,answer,4),false);
      assert.equal(q.drafts[beatKey(t,s)],undefined);
    }
    assert.ok(finished(q,t));
    assert.deepEqual(readySteps(q,t),[]);
    assert.equal(tales.filter(other=>finished(q,other)).length,1);
  }
});

test('the Sounder follows total resolved cases, and Fen distinguishes a discovery from a victory',()=>{
  const q=storyState({}), t=taleById.sounder;
  for(let i=0;i<3;i++) {
    assert.equal(readySteps(q,t,i).length,0);
    assert.ok(solveAction(q,t,t.steps[i],null,i+1));
  }
  const fen=residents.find(p=>p.id==='fen');
  const speak=count=>conversation(fen,{count},{voices:{}},[],q).join(' ');
  assert.doesNotMatch(speak(0),/stuttering/);
  assert.match(speak(1),/Ask Pip/);
  q.done['knocking/wreck']=true;
  assert.match(speak(1),/hatch/);
  q.done['knocking/answer']='name';
  assert.match(speak(4),/read his name/);
});

test('legacy side quests migrate once, without searching future dialogue for state',()=>{
  const quests={}, log={
    post:{lines:['Delivered. I can finally take that street off my round.']},
    name:{lines:['Ember reporting for breakfast.']}, orra:{lines:['The Thimble expedition?']}
  };
  const q=storyState(quests,log);
  assert.ok(finished(q,taleById.envelope)&&finished(q,taleById.ember));
  assert.equal(progressOf(q,taleById.thimble),1);
  log.ferry={lines:['The Thimble expedition?']};
  assert.equal(progressOf(storyState(quests,log),taleById.thimble),1);
  assert.deepEqual(storyState({},{}).done,{});
});

test('all six hearings require a supporting record and sound advice independently of side quests',()=>{
  assert.equal(hearings.length,6);
  assert.deepEqual(new Set(hearings.flatMap(h=>h.witnesses)), new Set(tales.map(t=>t.id)));
  for(const [i,h] of hearings.entries()) {
    assert.match(adviceResult(i,undefined,1,1,'Reason'),/Choose a record/);
    for(const [key] of h.evidence) {
      if(key===h.key) {
        assert.match(adviceResult(i,key,0,1,'Reason'),/Reconsider your advice/);
        assert.equal(adviceResult(i,key,1,1,'Reason'),null);
      } else assert.match(adviceResult(i,key,1,1,'Reason'),/Reconsider your evidence/);
    }
  }
});
