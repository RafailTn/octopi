import test from 'node:test';
import assert from 'node:assert/strict';
import { campaignEvidence } from '../lib/campaign-evidence.js';
import { pilotEvidence,pilotLessons } from '../lib/pilot-evidence.js';
import { taleById,beatKey } from '../lib/quests.js';
import { investigate } from '../lib/concordance.js';
import { tracks } from '../../content/course.js';

const steps=(t,n)=>Object.fromEntries(t.steps.slice(0,n).map(s=>[beatKey(t,s),true]));
const knock=Array.from({length:5},(_,i)=>steps(taleById.knocking,i));
for(const [choice] of taleById.knocking.steps.at(-1).choices)
  knock.push({...knock[4],'knocking/answer':choice});
const voyage=Array.from({length:4},(_,i)=>steps(taleById.voyage,i));
const story=(count,pass)=>investigate(tracks[0],key=>pass&&key==='foundations/0'?.8:0,count,true);

test('pilot register has no discovery or grade dependency on route order',()=>{
  let checked=0;
  for(let mask=0;mask<32;mask++) for(let count=0;count<=2;count++)
    for(const pass of [false,true]) for(const k of knock) for(const v of voyage){
      const done=Object.freeze({...k,...v});
      const ids=pilotLessons.filter((_,i)=>mask&(1<<i));
      const e=pilotEvidence({story:story(count,pass),done,isDone:id=>ids.includes(id)});
      const projected=campaignEvidence({
        lessons:Object.fromEntries(ids.map(id=>[id,{done:true}])),
        checkpoints:pass?{'foundations/0':{best:.8}}:{},
        game:{journal:{seen:{foundations:['strand']}},battle:{foes:{foundations:{monster:count}}},quests:{stories:{done}}}
      });
      assert.deepEqual(projected.pilot,e);
      const found=id=>e.seen.some(x=>x.id===id);
      assert.equal(e.ready,count===2&&pass);
      assert.equal(found('leaves'),pass);
      assert.equal(found('spine'),count>=1);
      assert.equal(found('index'),count>=2);
      assert.equal(found('plate'),!!k['knocking/wreck']);
      assert.equal(e.match,count>=2&&!!v['voyage/pins']);
      assert.equal(e.links.some(x=>x.id==='echo'),count>0&&!!k['knocking/wreck']);
      assert.equal(e.lamp,!!(mask&2));
      assert.deepEqual(e.lessons,ids);
      assert.equal(e.heard.some(x=>x.id==='table'),!!k['knocking/answer']);
      checked++;
    }
  assert.equal(checked,5376);
});

test('quiet migration uses heard voices and stable actions, without inventing interviews',()=>{
  const base={story:story(0,false),isDone:()=>false};
  const empty=pilotEvidence(base);
  assert.deepEqual(empty.heard,[]);
  assert.deepEqual(empty.links,[]);
  const early=pilotEvidence({...base,portClues:{fenCups:true},voices:{orra:{count:1}}});
  assert.deepEqual(early.heard.map(e=>e.id),['cups','route']);
  assert.doesNotMatch(JSON.stringify(early),/Fenner|two keels|watermark|distress bell/i);
  const old=pilotEvidence({...base,story:investigate(tracks[0],()=>1,8,true)});
  assert.equal(old.ready,true);
  assert.equal(old.match,false);
  assert.match(old.lead,/new register/);
  assert.doesNotMatch(old.lead,/Saltstone Customs/);
});

test('a late clue changes the comparison rather than replaying a reward',()=>{
  const base={story:story(2,false),isDone:()=>true};
  const before=pilotEvidence(base);
  const after=pilotEvidence({...base,done:{...knock[5],...voyage[3]}});
  const read=(e,id)=>e.links.find(l=>l.id===id).text;
  assert.match(read(before,'pass'),/Ask Captain/);
  assert.match(read(after,'pass'),/Orra says/);
  assert.match(read(after,'band'),/stamps/);
  assert.match(read(after,'hook'),/Loft/);
  assert.match(read(after,'heading'),/shutters/);
  assert.equal(after.ready,false);
  assert.match(after.lead,/guardian/);
});
