import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitEntries } from '../../content/course.js';
import { cases } from '../../content/investigations.js';
import { islandInput } from '../lib/world-data.js';
import { generate, roomAt } from '../lib/worldgen.js';
import { campaignEvidence } from '../lib/campaign-evidence.js';
import { residents,conversation } from '../lib/remnants.js';
import { saltKeeper } from '../lib/salt-lesson.js';
import { saltLessons } from '../lib/salt-evidence.js';
import { taleById, readySteps, storyState, solveAction } from '../lib/quests.js';
import { pilotLessons } from '../lib/pilot-evidence.js';

function voyage(count, lessons=[],done={},passed=[true,false]) {
  const state={
    lessons:Object.fromEntries(lessons.map(id=>[id,{done:true}])),
    checkpoints:Object.fromEntries(passed.map((p,i)=>['foundations/'+i,{best:p?.8:0}])),
    game:{journal:{seen:{foundations:['h']}},battle:{foes:{foundations:{monster:count}}},quests:{stories:{done}}}
  };
  return campaignEvidence(state);
}
const speak=(id,count,done={},lessons=[],complete=false)=>conversation(
  residents.find(p=>p.id===id),{count,complete},{voices:{}},[],{done},id=>lessons.includes(id)).join(' ');

test('the register directs each Saltstone route to the physical desks and the Wrecklight lead accounts for older guardian victories',()=>{
  const map=generate(...islandInput(tracks[0],{tracks,unitEntries,cases}));
  const room=id=>{
    const o=map.objects.find(o=>o.id===id);
    return roomAt(map,o.x,o.y);
  };
  const weather=room('base-rate-basilisk');
  assert.equal(weather.title,'The Weather Station');
  for(const id of saltLessons) assert.equal(room(id).key,weather.key);
  for(let n=0;n<4;n++){
    const {salt}=voyage(2,saltLessons.slice(0,n));
    assert.match(salt.lead,/Weather Station/);
    assert.doesNotMatch(salt.lead,/in the Court|door for its field/);
  }
  assert.equal(room('forking-paths-hydra').key,'1');
  for(const passed of [false,true]) {
    const {pilot}=voyage(3,[],{},[true,passed]);
    assert.match(pilot.lead,/Wrecklight Keep/);
    assert.equal(pilot.lead.includes('then ask the guardian'),!passed);
    assert.equal(pilot.links.find(l=>l.id==='binding').text.includes('found the matching'),passed);
  }
  assert.match(voyage(4).pilot.lead,/guardian/);
  assert.match(voyage(4,[],{},[true,true]).pilot.lead,/new register/);
});

test('each Wrecklight comparison needs both its lesson and the relevant independent source',()=>{
  const checks=[
    ['silent-watch','f09-power',1,{},false],
    ['missing-trips','f10-intervals',0,{'voyage/pins':true},false],
    ['last-mark','f11-correlation',0,{},true],
    ['copies','f12-many-tests',0,{'nine/carbon':true},false]
  ];
  for(const [key,lesson,count,done,pass] of checks){
    const has=e=>e.pilot.links.some(note=>note.id===key);
    assert.ok(!has(voyage(0,[lesson])));
    assert.ok(!has(voyage(count,[],done,[true,pass])));
    assert.ok(has(voyage(count,[lesson],done,[true,pass])));
  }
  assert.doesNotMatch(speak('widow',4,{},['f12-many-tests']),/one pen|dispatch slip|nine copies/);
  assert.match(speak('widow',4,{'nine/carbon':true}),/nine copies of one voice/);
  assert.doesNotMatch(speak('passenger',4,{},pilotLessons,true),/other column/);
});

test('Pip, the Passenger, the mender and the Widow follow the physical evidence before any boss',()=>{
  const q=storyState({});
  function next(id){
    const t=taleById[id], [action]=readySteps(q,t);
    assert.ok(solveAction(q,t,action,action.order||action.choices?.[0][0],0));
  }
  const talk=id=>speak(id,0,q.done);
  for(const expected of [/Fen knows/,/Passenger/,/lighthouse well/,/line’s still dripping/,/brass tube/]){
    next('knocking');
    assert.match(talk('pip'),expected);
  }
  assert.match(talk('passenger'),/I kept my promise/);
  assert.match(voyage(0,[],q.done).pilot.heard.find(h=>h.id==='crossing').text,/Passenger promised/);
  next('voyage');next('voyage');
  assert.doesNotMatch(talk('net'),/skiff/);
  next('voyage');
  assert.match(talk('net'),/skiff runs both ways/);
  next('nine');
  assert.match(talk('widow'),/Postman at the Weather Station/);
  assert.doesNotMatch(talk('widow'),/One dispatch/);
  next('nine');
  assert.match(talk('widow'),/well here in the Court/);
  assert.equal(q.done['envelope/take'],undefined);
  next('nine');
  assert.doesNotMatch(talk('widow'),/pen at the well/);
});

test('cleaned leather never becomes a recovered tool or wet cloth again',()=>{
  const done={'boots/cloth':true,'boots/glass':true,'boots/clean':true};
  const {salt}=voyage(2,[],done);
  assert.match(salt.witness,/both rubbings/);
  assert.doesNotMatch(salt.witness,/awl/);
  const cue=saltKeeper('f08-pvalue',{quests:{stories:{done}}});
  assert.match(cue,/two rubbings/);
  assert.doesNotMatch(cue,/cloth wrapped/);
});
