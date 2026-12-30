import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chamberRecord, readFragment, bossOpening } from '../lib/chamber-records.js';
import { flashMass, relayGain, sporeExample } from '../lib/chamber-optics.js';
import { puzzles } from '../lib/puzzles.js';
import { tales, beatKey } from '../lib/quests.js';
import { ROSTERS } from '../lib/battle.js';

const answers=JSON.parse(readFileSync(new URL('./boards.json',import.meta.url)));
test('every post-Saltstone recovery supports an institutional route and one earned account',()=>{
  const keys=new Set(tales.flatMap(t=>t.steps.map(s=>beatKey(t,s))));
  const ids=Object.values(ROSTERS).flat().map(x=>x.id).slice(3);
  assert.equal(ids.length,13);
  assert.equal(new Set(ids.map(id=>chamberRecord(id).source)).size,13);
  for(const id of ids) {
    const {source,title,turn,earlySource}=chamberRecord(id);
    assert.ok(keys.has(source),source);
    if(earlySource) {
      assert.ok(keys.has(earlySource),earlySource);
      assert.equal(readFragment(id,{[earlySource]:true}).testimony,true);
    }
    assert.ok(title && turn && puzzles[id].solved(answers[id]),id);
    const other=Object.freeze(Object.fromEntries([...keys].filter(k=>k!==source && k!==earlySource).map(k=>[k,true])));
    const plain=readFragment(id);
    assert.equal(plain.testimony,false);
    assert.deepEqual(readFragment(id,other),plain);
    const heard=readFragment(id,{[source]:true});
    assert.equal(heard.testimony,true);
    assert.equal(plain.record,heard.record);
    assert.notEqual(plain.note,heard.note);
  }
});

test('the Hydra, Leviathan and Chimera cannot grant unearned guardian clues',()=>{
  for(const [id,index,clue] of [
    ['forking-paths-hydra',1,/second catalogue number/],
    ['dimension-leviathan',8,/buoy log/],
    ['simpsons-chimera',4,/levels on both sides/]
  ]) {
    const passed=Array(10).fill(true);
    passed[index]=false;
    assert.doesNotMatch(readFragment(id,{},passed).finding,clue);
    passed[index]=true;
    assert.match(readFragment(id,{},passed).finding,clue);
  }
});

test('the Ogre demonstration uses population variance and equal weights',()=>{
  assert.deepEqual(sporeExample(1),{rates:[3],within:3,between:0,ratio:1});
  assert.equal(sporeExample(2).between,4);
  assert.deepEqual(sporeExample(4),{rates:[3,7,7,7],within:6,between:3,ratio:1.5});
});

test('the Phantom normalises every fitted density, including the logarithmic integral',()=>{
  assert.equal(flashMass([0,2,1,16]),null);
  assert.equal(flashMass([1,1,7,2]),null);
  assert.equal(flashMass([1,2,1,4]),.5);
  assert.equal(flashMass(answers['flat-prior-phantom']),.4);
  for(let a=1;a<=3;a++)for(let b=1;b<=3;b++) {
    assert.equal(flashMass([a,b,1,16]),1);
    assert.ok(Math.abs(flashMass([a,b,1,5])+flashMass([a,b,5,16])-1)<1e-12);
  }
});

test('holding the courier fixed blocks just the indirect route',()=>{
  assert.deepEqual(relayGain(answers['mediator-mimic']),{via:-12,direct:0});
  assert.deepEqual(relayGain([3,-4,2,1,1]),{via:-12,direct:2});
});

test('the Djinn follows the rubbing through every stage of the pilgrim’s route',()=>{
  const done={};
  const read=()=>readFragment('divergence-djinn',done);
  assert.match(read().note,/Look for .*heel/);
  for(const [step,lead] of [['boot',/Empty Village Crier/],['echo',/Trail Tender/],['broom',/Which prints are bare/],['trail',/account for their dependence/]]) {
    done['footprints/'+step]=true;
    assert.match(read().note,/Lay your rubbing/);
    assert.match(read().note,lead);
    assert.doesNotMatch(read().note,/Look for .*heel/);
  }
  assert.match(readFragment('divergence-djinn',{'footprints/trail':true}).note,/new path/);
});

test('the same specimen recognises a repair without borrowing another witness’s evidence',()=>{
  const examples=[
    ['commutator-imp',{'colour/marks':true,'colour/light':true},/frame you repaired/],
    ['overdispersion-ogre',{'cathedral/roof':true},/Shepherd ties/],
    ['mediator-mimic',{'hands/ledger':true,'hands/relay':true},/seal beside the courier’s name/],
    ['collider-golem',{'plans/rule':true,'plans/outside':'pavement'},/your copy of the pavement/],
    ['collider-golem',{'plans/rule':true,'plans/outside':'refused'},/thumbprint/],
  ];
  for (const [id,done,reply] of examples) {
    const initial=readFragment(id);
    const later=readFragment(id,done);
    assert.match(later.note,reply);
    assert.doesNotMatch(initial.note,reply);
    assert.equal(initial.record,later.record);
    assert.equal(initial.finding,later.finding);
  }
});

test('the Confounder checks the verdict without assuming who caused the flood',()=>{
  const charge=bossOpening('confounder',{'bell/rain':true});
  assert.match(charge,/judge the bellman/);
  const closed=bossOpening('confounder',{'bell/timeline':true});
  assert.match(closed,/Maro has his bell back/);
  assert.doesNotMatch(closed,/judge the bellman/);
  assert.equal(bossOpening('confounder'),charge);
});
