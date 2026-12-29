import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitKey } from '../../content/course.js';
import { cases } from '../lib/concordance.js';
import { tales, beatKey } from '../lib/quests.js';
import { campaignEvidence } from '../lib/campaign-evidence.js';

function voyage() {
  return {lessons:{},checkpoints:{},game:{battle:{foes:{}},quests:{stories:{done:{}}}}};
}
function resolve(state,t) {
  state.game.battle.foes[t.id]={monster:4};
  t.units.forEach((_,i)=>state.checkpoints[unitKey(t,i)]={best:.8});
}
function orders(ids) {
  return ids.length ? ids.flatMap(t=>orders(ids.filter(x=>x!==t)).map(rest=>[t,...rest])) : [[]];
}
const allNotes=Object.fromEntries(tales.flatMap(t=>t.steps.map(s=>[beatKey(t,s),s.choices?.[0][0]??true])));

test('every pair has the same two earned sources in all 24 orders, including late interviews',()=>{
  const routes=orders(tracks);
  assert.equal(routes.length,24);
  let final;
  for(const order of routes) {
    const state=voyage();
    const seen=new Set();
    for(const t of order) {
      resolve(state,t);
      seen.add(t.id);
      const {comparisons}=campaignEvidence(state);
      const ids=tracks.filter(x=>seen.has(x.id)).map(x=>x.id);
      assert.deepEqual(comparisons.map(c=>c.id),ids.flatMap((id,i)=>ids.slice(i+1).map(b=>id+'+'+b)));
      for(const row of comparisons) for(const s of row.sources) {
        assert.equal(s.note,undefined);
        assert.ok(s.clue && cases[s.id].clues.includes(s.clue));
        assert.equal(s.document,cases[s.id].document);
      }
    }
    state.game.quests.stories.done=allNotes;
    const after=campaignEvidence(state);
    assert.equal(after.testimony.length,75);
    assert.ok(after.comparisons.every(c=>c.sources.every(s=>s.note?.text)));
    final??=after;
    assert.deepEqual(after,final);
  }
});

test('older saves, interrupted finals, won fragments and later laps preserve distinct leads',()=>{
  assert.deepEqual(campaignEvidence(),{islands:[],testimony:[],comparisons:[],pilot:null});
  const state=voyage();
  resolve(state,tracks[0]);
  resolve(state,tracks[3]);
  const key='causal/2';
  for(const best of [undefined,.7999,'1',NaN,2]){
    state.checkpoints[key]={best,pending:{right:10,total:10}};
    const view=campaignEvidence(state);
    assert.equal(view.islands[1].districts[2].clue,null);
    assert.equal(view.comparisons.length,0);
  }
  state.checkpoints[key]={best:.8};
  for(const monster of [0,3,-1,3.8,undefined,'4',9]){
    state.game.battle.foes.foundations.monster=monster;
    const view=campaignEvidence(state);
    assert.equal(view.comparisons.length,monster===9?1:0);
    assert.equal(view.islands[0].fragments.length,monster===9?4:monster===3?3:0);
    if(monster===9) {
      assert.equal(view.pilot.lead,cases.foundations.resolution);
      assert.equal(view.comparisons[0].sources[1].clue,cases.causal.clues[2]);
    }
  }
});

test('linked appearances follow one completion without changing the save or another slot',()=>{
  const state=voyage();
  tracks.forEach(t=>resolve(state,t));
  const records=s=>campaignEvidence(s).islands.flatMap(i=>i.districts.flatMap(d=>d.evidence));
  const before=records(state);
  assert.equal(new Set(before.map(e=>e.appearance)).size,151);
  assert.ok(before.every(e=>!e.done && e.outcome===null));
  const links=before.filter(e=>e.linked);
  assert.equal(links.length,11);
  const other=structuredClone(state);
  for(const {id} of links) state.lessons[id]={done:true,best:.6};
  state.game.quests.harbour={pin:'plate',stance:'defer',deskSeen:true};
  state.game.memories={voices:{orra:{count:1}},portClues:{fenCups:true}};
  const original=structuredClone(state);
  const after=records(state);
  for(const {id} of links) {
    const copies=after.filter(e=>e.id===id);
    assert.ok(copies.some(e=>!e.linked));
    assert.ok(copies.every(e=>e.done && e.outcome));
  }
  assert.deepEqual(campaignEvidence(state).pilot.heard.map(n=>n.id),['cups','route']);
  assert.deepEqual(records(other),before);
  assert.deepEqual(state,original);
});
