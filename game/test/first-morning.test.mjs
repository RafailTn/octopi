import test from 'node:test';
import assert from 'node:assert/strict';
import { morningLine } from '../lib/first-morning.js';
import { residents } from '../lib/remnants.js';
import { beatKey,tales } from '../lib/quests.js';
import { evidenceAt } from '../lib/record-table.js';
import { campaignEvidence } from '../lib/campaign-evidence.js';
import { tracks,unitKey } from '../../content/course.js';

const voices=Object.fromEntries(residents.map(r=>[r.id,{count:1,lines:['Hello']}]));
const morning={sunrise:true,voices};
const done=Object.fromEntries(tales.flatMap(t=>t.steps.map(s=>[beatKey(t,s),s.choices?.[0][0] || true])));

test('all 48 morning replies require an introduction, follow unfinished work and update after a late resolution',()=>{
  const texts=new Set();
  for(const {id} of residents){
    assert.equal(morningLine(id,{voices},done),null);
    assert.equal(morningLine(id,{sunrise:true,voices:{}},done),null);
    const before=morningLine(id,morning);
    const after=morningLine(id,morning,done);
    assert.ok(before?.length>20 && after?.length>20,id);
    assert.notEqual(before,after,id);
    assert.equal(morningLine(id,{...morning,night:true},done),after);
    texts.add(before);texts.add(after);
  }
  assert.equal(texts.size,96);
  assert.equal(morningLine("operator",morning,{"sounder/key":"constructor"}),morningLine("operator",morning));
});

test('each two-way decision has a distinct first-morning consequence',()=>{
  for(const t of tales) for(const step of t.steps.filter(s=>s.choices)){
    const [a,b]=step.choices.map(([choice])=>({...done,[beatKey(t,step)]:choice}));
    assert.ok(residents.some(({id})=>morningLine(id,morning,a)!==morningLine(id,morning,b)),t.id);
  }
});

test('all four island tables respect fragment and final boundaries, including a late or incomplete guardian',()=>{
  for(const t of tracks) for(let monster=0;monster<=5;monster++) for(let n=0;n<=t.units.length;n++) {
    const checkpoints=Object.fromEntries(t.units.map((_,i)=>[unitKey(t,i),{best:i<n?.8:.79}]));
    const state={checkpoints,game:{journal:{seen:{[t.id]:['harbour']}},battle:{foes:{[t.id]:{monster}}}}};
    const c=campaignEvidence(state).islands[0], e=evidenceAt(c,{});
    assert.equal(e.resolved,n===t.units.length && monster>=4);
    if(t.id==='foundations') {
      assert.equal(e.roll,n>=2);assert.equal(e.strip,monster>=4);
      assert.equal(e.copies,false);assert.equal(evidenceAt(c,done).copies,true);
    }
    if(t.id==='maths'){
      assert.equal(e.mount,n>=2&&monster>=1);
      assert.equal(e.leaf,n>=8&&monster>=4);
      assert.equal(e.buoy,n>=9);
    }
    if(t.id==='modelling'){
      assert.equal(e.weighted,monster>=2);
      assert.equal(e.receipt,monster>=4);
    }
    if(t.id==='causal'){
      assert.equal(e.before,n>=1);assert.equal(e.outlets,n>=5);
      assert.equal(e.admissions,n>=3);assert.equal(e.ward,n>=4);
    }
  }
});

import { recipients,dispatches,localNote,fragmentNote } from '../lib/dispatches.js';

test('each of the 143 later appearances has a local recipient and no borrowed testimony',()=>{
  const keys=new Set();
  for(const t of tracks) for(const {record,person} of recipients(t.id)) {
    assert.equal(person.island,t.id);
    const key=t.id+'/'+record.id;
    assert.ok(!keys.has(key),key);
    keys.add(key);
    assert.deepEqual(dispatches(person,()=>false),[]);
    assert.deepEqual(dispatches(person,id=>id===record.id),[record]);
    const bare=localNote(record,{},false);
    assert.equal(bare.guardian,null);
    assert.equal(bare.observation,null);
    const late=localNote(record,done,true);
    assert.ok(late.guardian && late.observation,key);
  }
  assert.equal(keys.size,143);
  assert.ok(keys.has('maths/f02-conditional'));
});

test('a later dispatch updates a defeated Hydra without giving away the catalogue clue',()=>{
  const f={id:'foundations',districts:[{clue:'a'},{clue:null}],fragments:Array(3)};
  assert.equal(fragmentNote(f,3,done),null);
  f.fragments.push('strip');
  const before=fragmentNote(f,3,{});
  const after=fragmentNote(f,3,done);
  assert.equal(before.testimony,false);
  assert.equal(after.testimony,true);
  assert.equal(before.finding,after.finding);
  assert.match(after.finding,/missing/);
  f.districts[1].clue='number';
  assert.match(fragmentNote(f,3,{}).finding,/second catalogue/);
});
