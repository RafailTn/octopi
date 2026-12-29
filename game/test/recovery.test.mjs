import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validSnapshot, readProgress, saveProgress } from '../storage.mjs';
import { correct } from '../lib/riddles.js';
import { fieldProblem } from '../lib/territories.js';
import { grade } from '../../app/runtime/steps.js';

test('incomplete nested saves cannot displace the last usable voyage', t => {
  const dir = mkdtempSync(join(tmpdir(),'octopi-backup-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const file = join(dir,'progress.json');
  const good = {version:2,lessons:{f01:{done:true}},_save:{writer:'earlier',seq:4}};
  const save = {...good,_save:{writer:'current',seq:1}};
  for (const broken of [
    {game:{journal:{seen:{foundations:{}}}}},
    {game:{journal:{found:[]}}}, {game:{journal:{field:[]}}},
    {game:{trials:{f01:null}}}, {game:{trials:{f01:{one:{}}}}},
    {game:{trials:{f01:{one:{n:4,right:2,days:{}}}}}},
    {game:{trials:{f01:{one:{n:1,right:2,days:[]}}}}},
    {game:{assessments:{review:{}}}}, {game:{assessments:'bad'}},
    {game:{assessments:{review:{results:{},attempts:{a:{asked:3}}}}}},
    {game:{assessments:{'checkpoint/maths/0':{results:{},attempts:{},keys:['x#a','x#a']}}}},
    {lessons:{x:{run:{keys:['a']}}}},
    {reviewMigration:{}}, {reviewMigration:['a','a']},
    {game:{quests:{stories:{drafts:[]}}}},
    {game:{finals:[]}}, {game:{finals:'bad'}},
    {checkpoints:{'maths/0':{best:3.5}}},
    ...[[0,0],[7,2],[3,4],[4.5,5],[4,'5']].map(([right,total])=>({game:{finals:{'maths/0':{right,total}}}})),
  ]) {
    const bad = {...save,...broken};
    writeFileSync(file, JSON.stringify(bad));
    writeFileSync(file+'.bak', JSON.stringify(good));
    const meta={};
    assert.deepEqual(readProgress(file,meta),good);
    assert.equal(meta.backup,true);
    assert.equal(saveProgress(file,bad,'earlier/4',writeFileSync),false);
    assert.equal(saveProgress(file,save,'earlier/4',writeFileSync),true);
    assert.deepEqual(JSON.parse(readFileSync(file+'.bak')),good);
    writeFileSync(file,JSON.stringify(bad));
    writeFileSync(file+'.bak',JSON.stringify(bad));
    assert.throws(()=>saveProgress(file,save,'earlier/4',writeFileSync,true), /No readable/);
    for(const suffix of ['','.bak']) assert.deepEqual(JSON.parse(readFileSync(file+suffix)),bad);
  }
});

test('legacy saves and recoverable modern attempts remain valid', () => {
  assert.ok(validSnapshot({version:1,lessons:{f01:{done:true}}}));
  const marks={attempts:{'f01#a':{asked:[],missed:[]}},results:{}};
  assert.ok(validSnapshot({version:2,reviewMigration:['f02'],lessons:{f01:{run:{
    keys:['a','b'],required:['a'],skipped:['b'],attempts:{},results:{a:{firstTry:false}}
  }}},game:{
    finals:{'foundations/0':{right:4,total:5}},
    assessments:{review:marks,'checkpoint/maths/0':{...marks,keys:['f01#a']}},
    journal:{seen:{foundations:['h','0']}},
    trials:{f01:{one:{n:4,right:2,days:['2025-03-19','2025-03-21']}}},
  }}));
});

test('ordering needs exactly one answer in every position', () => {
  const s = {kind:'order',items:()=>['a','b','c']};
  for (const bad of [[],[0],[0,1],[0,1,1],[0,2,1],[0,1,2,3],Array(3),[0,,2],null]) {
    assert.equal(grade(s,{},bad).ok,false);
  }
  assert.ok(grade(s,{},[0,1,2]).ok);
});

test('field feedback accepts its four-place display, without widening the tolerance', () => {
  for (const island of ['foundations','maths','modelling','causal']) {
    for(let i=0;i<16;i++) for(let n=0;n<2000;n++) {
      const problem=fieldProblem(island,i,n);
      assert.ok(correct(problem,problem[1].toFixed(4)),island+' '+i+' '+n);
    }
  }
  for (const target of [0,1.71875,74.21875,-1.71875]) {
    for (const sign of [-1,1]) {
      assert.ok(correct(['',target],String(target+sign*.00005)));
      assert.ok(!correct(['',target],String(target+sign*.000050001)));
    }
  }
});

test('a failed shared data read can be retried without evicting successes', async () => {
  // Isolate injectable dependencies and cache from the other lesson checks.
  const {configure,loadData}=await import('../../app/runtime/lessons.js?retry-test');
  let requests=0;
  configure({fetchJson:async()=>{
    if (++requests===1) throw Error('offline');
    return {columns:['a'],rows:[[3]]};
  }});
  const read=()=>loadData({sample:'fixture'});
  const pair=await Promise.allSettled([read(),read()]);
  assert.deepEqual(pair.map(p=>p.status),['rejected','rejected']);
  assert.equal(requests,1);
  assert.deepEqual(await read(),{sample:[{a:3}]});
  await read();
  assert.equal(requests,2);
});
