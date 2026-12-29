import test from 'node:test';
import assert from 'node:assert/strict';
import {findLesson} from '../../content/course.js';
import { devices, inspectDesk, recoverDesk } from '../lib/quest-devices.js';
import { drawAftermath } from '../lib/quest-traces.js';
import { plates } from '../lib/quest-plates.js';
import { letterFrom,leads } from '../lib/quest-scenes.js';
import { conversation,residents } from '../lib/remnants.js';
import { comments } from '../lib/quest-voices.js';
import { beatKey,tales,taleById,storyState,validEvidence } from '../lib/quests.js';

function entry(key) {
  const t=taleById[key.split('/')[0]];
  return t.steps.find(s=>beatKey(t,s)===key);
}
function possibilities(available,length) {
  if(!length) return [[]];
  return available.flatMap(i=>possibilities(available.filter(v=>v!==i),length-1).map(rest=>[i,...rest]));
}

test('17 new instruments can resume every arrangement and leave personal choices to the player',()=>{
  assert.equal(Object.keys(devices).length,17);
  assert.deepEqual(Object.keys(plates).sort(),Object.keys(devices).sort());
  assert.equal(new Set(Object.values(plates)).size,17);
  for(const [key,d] of Object.entries(devices)){
    const step=entry(key);
    assert.ok(step);
    const empty=recoverDesk(key,step,undefined);
    assert.equal(inspectDesk(key,step,empty).ready,false);
    for(const bad of [{},'yes',null,-1,42,false,[999,'1']]) assert.deepEqual(recoverDesk(key,step,bad),empty);
    if(d.kind==='slide') {
      for(let i=0;i<=d.max;i++) {
        const {ready,text}=inspectDesk(key,step,recoverDesk(key,step,i));
        assert.equal(ready,i===d.max);
        assert.ok(text);
      }
      continue;
    }
    const ids=(d.pieces||step.pieces).map((_,i)=>i);
    for(let n=0;n<=(step.order?.length||ids.length);n++) {
      for(const path of possibilities(ids,n)){
        const draft=recoverDesk(key,step,JSON.parse(JSON.stringify(path)));
        assert.deepEqual(draft,path);
        const {ready,text}=inspectDesk(key,step,draft);
        assert.equal(ready,d.pieces?n===ids.length:validEvidence(step,path),key);
        assert.ok(text?.length,key);
        if(step.choices) assert.equal(validEvidence(step,path),false);
      }
    }
  }
});

test('each branched letter retains the selected ending, without writing any new events',()=>{
  const q=storyState({});
  for(const t of tales) {
    const s=t.steps.at(-1);
    if(!s.choices) continue;
    const texts=s.choices.map(([choice])=>{
      q.done[beatKey(t,s)]=choice;
      const before=structuredClone(q);
      const letter=letterFrom(t,q);
      assert.deepEqual(q,before);
      assert.ok(letter.name && letter.text);
      return letter.text;
    });
    assert.equal(new Set(texts).size,texts.length,t.id);
  }
});

test('every earned keeper connection names a live record and never appears before completion',()=>{
  for(const [id,[lesson,line]] of Object.entries(comments)){
    assert.ok(findLesson(lesson),lesson);
    const speak=ids=>conversation(residents.find(p=>p.id===id),{count:0},{voices:{}},[],{done:{}},l=>ids.includes(l));
    assert.ok(!speak([]).includes(line));
    assert.ok(speak([lesson]).includes(line));
  }
});

test('a late visit preserves the introduction and distinguishes repaired stories from solved bosses',()=>{
  const talk=(id,done={},passed=[])=>conversation(residents.find(p=>p.id===id),{count:4,passed},{voices:{},council:1},[],{done});
  assert.equal(talk('operator')[0],residents.find(p=>p.id==='operator').first);
  assert.doesNotMatch(talk('widow').join(' '),/single dispatch|bound the envelope|tenth page/);
  assert.match(talk('widow',{'nine/carbon':true,'nine/page':'source'}).join(' '),/bound the envelope/);
  assert.doesNotMatch(talk('cartographer').join(' '),/buoy/);
  assert.match(talk('cartographer',{},Array(9).fill(true)).join(' '),/buoy/);
  assert.match(talk('clerk').join(' '),/still waiting/);
  const q=storyState({});
  assert.match(leads(q,taleById.sounder,0)[0],/Nameless Passenger/);
  q.done['sounder/ink']=true;
  assert.match(leads(q,taleById.sounder,1)[0],/Former Window Keeper/);
});


test('all twenty landmarks keep distinct traces and every personal ending changes the silhouette or carving',()=>{
  function paint(id,done,time=0) {
    const marks=[];
    const g={save(){},restore(){},translate(){},scale(){},beginPath(){},stroke(){},
      fillRect(...p){marks.push([this.fillStyle,...p]);},lineTo(...p){marks.push([this.strokeStyle,...p]);}};
    drawAftermath(g,id,false,0,0,32,2,time,done);
    return marks;
  }
  assert.deepEqual(paint(null,{}),[]);
  const prints=new Set();
  for(const t of tales) {
    const last=t.steps.at(-1),key=beatKey(t,last);
    for(const [choice] of last.choices||[[true]]){
      const done={[key]:choice};
      const marks=paint(t.id,done);
      assert.ok(marks.length>=4,t.id);
      assert.deepEqual(marks,paint(t.id,done));
      assert.ok(marks.flat().every(v=>typeof v==='string'||Number.isFinite(v)));
      // Ignore colour to catch shape duplicates.
      const shape=JSON.stringify(marks.map(([, ...p])=>p));
      assert.ok(!prints.has(shape),key+' '+choice);
      prints.add(shape);
    }
  }
  assert.equal(prints.size,28);
  assert.notDeepEqual(paint('window',{},0),paint('window',{},1800));
  assert.notDeepEqual(paint('window',{}),paint('window',{'envelope/open':true}));
});
