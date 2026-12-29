import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { tracks,unitEntries,findLesson } from '../../content/course.js';
import { configure, loadLesson } from '../../app/runtime/lessons.js';
import { plates } from '../lib/campaign-plates.js';
import { studyRecord,studyContext,prepareStudy } from '../lib/campaign-study.js';
import { beatKey,tales } from '../lib/quests.js';
import { comments } from '../lib/quest-voices.js';
import { cases } from '../lib/concordance.js';

test('each of 143 new placements has a local action, earned witness and guardian source',async()=>{
  const text=await readFile(new URL('../docs/campaign-commission-ledger.md',import.meta.url),'utf8');
  const actions=text.split('\n').filter(l=>/^\| [a-z]/.test(l)).map(l=>l.split('|')[4].trim()).slice(8);
  const seen=new Set();
  for(const t of tracks) for(const [i,unit] of t.units.entries()) for(const {id} of unitEntries(t,unit)){
    const record=studyRecord(id,t.id);
    if(t.id==='foundations'&&i===0 || t.id==='foundations'&&/^f0[678]/.test(id)) {
      assert.equal(record,null);
      continue;
    }
    const key=t.id+'/'+id;
    assert.equal(record.action,actions[seen.size],key);
    assert.equal(record.district,t.id+'/'+i,key);
    assert.equal(record.tale.island,t.id,key);
    assert.notEqual(record.left,record.right);
    assert.ok(record.why.length>45);
    const step=record.tale.steps.at(-1),event=beatKey(record.tale,step);
    const save={checkpoints:{[record.district]:{best:.79}},game:{quests:{stories:{done:{}}}}};
    assert.deepEqual(studyContext(record,save),{clue:null,testimony:null});
    save.game.quests.stories.done[event]=step.choices?.[0][0]??true;
    assert.deepEqual(studyContext(record,save),{clue:null,testimony:record.tale.change});
    save.checkpoints[record.district].best=.8;
    assert.equal(studyContext(record,save).clue,cases[t.id].clues[i]);
    seen.add(key);
  }
  assert.equal(seen.size,143);
  assert.deepEqual(seen,new Set(Object.keys(plates)));
});

test('both positions of every plate use the original widget and remain reproducible',async()=>{
  configure({fetchJson:async path=>JSON.parse(await readFile(new URL('../../content/'+path,import.meta.url)))});
  const failed=[];
  for(const key of Object.keys(plates)) {
    const [island,id]=key.split('/');
    try {
      const record=studyRecord(id,island);
      const loaded=await loadLesson(findLesson(id).track,id);
      const {spec,positions}=prepareStudy(record,loaded);
      assert.notDeepEqual(positions[0],positions[1],key);
      const raw=spec.def.defaults(spec.params);
      for(const pos of positions) {
        assert.deepEqual(Object.keys(pos).sort(),Object.keys(raw).sort(),key);
        for(const c of spec.params.controls||[]){
          if(c.min!==undefined) assert.ok(pos[c.id]>=c.min && pos[c.id]<=c.max,c.id);
          if(c.options) assert.ok(c.options.map(o=>o.value??o).includes(pos[c.id]),c.id);
        }
        const read=()=>spec.def.derive(spec.params,structuredClone(pos));
        assert.deepEqual(read(),read(),key);
      }
    } catch(e) {failed.push(key+' '+e.message.slice(0,200));}
  }
  assert.deepEqual(failed,[]);
});

test('comments and comparison testimony point to the same local investigation',()=>{
  for(const tale of tales) if(tale.island) for(const step of tale.steps) {
    const id=comments[step.at]?.[0];
    if(id) assert.equal(studyRecord(id,tale.island).tale.id,tale.id,step.at);
  }
  assert.equal(studyRecord('c08-chains-forks-colliders','causal').tale.id,'plans');
  assert.equal(studyRecord('f11-correlation','foundations').tale.id,'nine');
});
