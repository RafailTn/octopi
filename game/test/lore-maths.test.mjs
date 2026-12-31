import test from 'node:test';
import assert from 'node:assert/strict';
import {findTrack,unitEntries} from '../../content/course.js';
import {territories} from '../lib/territories.js';
import {cases,investigate} from '../lib/concordance.js';
import {ROSTERS} from '../lib/battle.js';
import {recipients,localNote} from '../lib/dispatches.js';
import {comments} from '../lib/quest-voices.js';
import {residents,conversation} from '../lib/remnants.js';
import {tales,taleById,solveAction,storyState,beatKey} from '../lib/quests.js';
import {letterFrom,leads,destination} from '../lib/quest-scenes.js';
import {chamberRecord,readFragment} from '../lib/chamber-records.js';
import {districtLandmark} from '../lib/landmarks.js';
import {evidenceAt} from '../lib/record-table.js';

const resident=id=>residents.find(p=>p.id===id);
const local=tales.filter(t=>t.island==='maths');
const talk=(id,done,count=0,passed=[])=>conversation(resident(id),{count,passed},{voices:{}},[],{done}).join(' ');

test('all 48 Academy records reach a named witness or the correct local station',()=>{
  const t=findTrack('maths');
  const records=recipients('maths');
  assert.equal(records.length,48);
  for (const [i,u] of t.units.entries()) for(const l of unitEntries(t,u)){
    const {record,person}=records.find(r=>r.record.id===l.id);
    assert.equal(record.index,i);
    assert.equal(person.island,'maths');
    assert.equal(person.index,record.tale.index);
    if(comments[person.id]?.[0]!==l.id) {
      assert.ok(person.station,l.id);
      assert.ok(territories.maths[person.index].includes(String(i)),l.id);
    }
    assert.deepEqual(localNote(record,{},false),{guardian:null,observation:null});
    assert.equal(localNote(record,{},true).guardian,cases.maths.clues[i]);
  }
});

test('each Lattice story can finish in its own territory before the next gate',()=>{
  for (const t of local) {
    const rooms=territories.maths[t.index];
    const q=storyState({});
    const id=ROSTERS.maths[t.index].id;
    const source=chamberRecord(id).source;
    for (const s of t.steps) {
      const room=resident(s.at)?.room ?? s.at.split('/')[1];
      assert.ok(rooms.includes(room),s.at);
      assert.equal(leads(q,t,0).length,1);
      assert.equal(readFragment(id,q.done).testimony,!!q.done[source]);
      assert.ok(solveAction(q,t,s,s.order??s.choices?.[0][0],0));
    }
    assert.ok(readFragment(id,q.done).testimony);
    assert.deepEqual(leads(q,t,0),[]);
  }
  assert.match(destination('brother3'),/Windward Calculators/);
  assert.match(destination('window'),/Frost Observatory/);
});

test('the Apprentice corrects the failed order and the Prism Vault cannot repair a scarf',()=>{
  assert.match(resident('apprentice').first,/set the angle, then wound/);
  const {steps}=taleById.colour;
  const device=steps.at(-1);
  assert.deepEqual(device.order.map(i=>device.pieces[i]),['Wind frame','Set angle','Open shutter']);
  assert.match(steps.at(-2).result,/Wind the frame before/);
  assert.doesNotMatch(talk('prism',{'colour/thread':true},1),/still need a piece of thread|sleeve is finished/);
  assert.match(talk('prism',{'colour/light':true}),/sleeve is finished/);
  assert.doesNotMatch(districtLandmark('maths','5').look,/taut/);
});

test('the Great Orrery keeps its name and only runs smoothly after the Academy case closes',()=>{
  const t=findTrack('maths');
  for(const [bosses,passed] of [[4,9],[3,10],[4,10]]) {
    const story=investigate(t,key=>Number(key.split('/')[1])<passed?1:0,bosses,true);
    const {name,look}=districtLandmark(t.id,'3',story.complete);
    assert.equal(name,'The Great Orrery');
    assert.ok(destination('maths/3').startsWith(name));
    if(bosses===4 && passed===10) {
      assert.match(look,/keep pace with the sky/);
      assert.doesNotMatch(look,/catches|new hairline fracture/);
    } else assert.match(look,/bent tooth catches/);
  }
});

test('the stair letter recalls the chosen inscription and the chart keeps two omissions distinct',()=>{
  const final=taleById.brothers.steps.at(-1);
  for (const [branch,phrase] of [['shared',/one nick/],['separate',/Three columns/]]) {
    assert.match(letterFrom(taleById.brothers,{done:{[beatKey(taleById.brothers,final)]:branch}}).text,phrase);
  }
  assert.match(readFragment('dimension-leviathan',{'window/plate':true}).note,/glue.*different process/);
  const districts=Array.from({length:10},()=>({}));
  const r={id:'maths',districts,fragments:[1,2,3,4],complete:false};
  for(const [i,index] of [1,3,6,8].entries()) {
    const id=ROSTERS.maths[i].id;
    const prior=readFragment(id,{},districts.map(d=>!!d.clue));
    assert.ok(prior.finding);
    assert.equal(evidenceAt(r,{}).buoy,false);
    districts[index].clue=cases.maths.clues[index];
    const current=readFragment(id,{},districts.map(d=>!!d.clue));
    assert.notEqual(current.finding,prior.finding);
    assert.equal(current.testimony,false);
  }
  assert.equal(evidenceAt(r,{}).buoy,true);
  assert.equal(evidenceAt(r,{}).leaf,false);
  districts[7].clue=cases.maths.clues[7];
  assert.equal(evidenceAt(r,{}).leaf,true);
  r.fragments.pop();
  assert.equal(evidenceAt(r,{}).leaf,false);
});
