import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { configure, loadLesson } from '../../app/runtime/lessons.js';
import { findLesson, tracks, unitEntries } from '../../content/course.js';
import { studyRecord, prepareStudy } from '../lib/campaign-study.js';
import { present } from '../lib/records.js';
import { guardians } from '../lib/riddles.js';
import { puzzles } from '../lib/puzzles.js';

test('Reef review covers each appearance and keeps retrieval ahead of the summary',async()=>{
  const text=await readFile(new URL('../docs/review-modelling.md',import.meta.url),'utf8');
  const ids=[...text.matchAll(/^\| ([mc]\d\d-[a-z0-9-]+) \| \d+/gm)].map(m=>m[1]);
  const reef=tracks.find(t=>t.id==='modelling');
  assert.equal(ids.length,56);
  assert.deepEqual(ids,reef.units.flatMap(u=>unitEntries(reef,u).map(x=>x.id)));
  for(const id of ids){
    const home=findLesson(id).track;
    const lesson=(await import('../../content/lessons/'+home+'/'+id+'.js')).default;
    const steps=present(lesson,'modelling').steps;
    assert.deepEqual([...new Set(steps.map(s=>s.phase))],['hook','explore','name','example','practice','transfer','recap'],id);
    assert.ok(steps.findIndex(s=>s.kind==='predict')>=0 && steps.findIndex(s=>s.kind==='predict')<steps.findIndex(s=>s.phase==='explore'),id);
    assert.deepEqual(steps.slice(-2).map(s=>s.kind),['recall','recap'],id);
    for(const [i,s] of steps.entries()){
      for(const field of ['id','check','solution','answer','hints','feedback','options','widget']){
        assert.equal(s[field],lesson.steps[i][field],id+' '+i+' '+field);
      }
    }
  }
});

test('the Reef contrasts isolate their stated comparisons and reproduce their interpretations',async()=>{
  configure({fetchJson:async path=>JSON.parse(await readFile(new URL('../../content/'+path,import.meta.url)))});
  const checks=[
    ['m08-ppc','stat',(a,b)=>a.n===3000 && b.n===a.n && b.tailFrac<a.tailFrac],
    ['m25-interactions','model',(a,b)=>a.slopeGap===0 && b.slopeGap>0],
    ['m26-continuous-interactions','level',(a,b)=>a.slope>b.slope],
    ['m36-zero-inflation','p',(a,b)=>b.zeroModel>a.zeroModel],
    ['m44-social-relations','rho_d',(a,b)=>a.shareD===1 && b.shareD===1 && a.theory===0 && b.theory>0],
    ['m48-discrete-absences','y',(a,b)=>a.post<.5 && b.post>.5],
    ['m43-science-selection','size',(a,b)=>a.power<b.power && a.ratio>b.ratio],
    ['c08-chains-forks-colliders','share',(a,b)=>b.k<a.k && b.cor<a.cor],
    ['c09-d-separation','conditioned',(a,b)=>a.dSeparated && !b.dSeparated && b.nOpenCausal===0],
    ['c10-backdoor','conditioned',(a,b)=>!a.validBackdoor && b.validBackdoor && b.nOpenCausal===1]
  ];
  for(const [id,key,check] of checks){
    const loaded=await loadLesson(findLesson(id).track,id);
    const {spec,positions}=prepareStudy(studyRecord(id,'modelling'),loaded);
    const [a,b]=positions;
    assert.deepEqual({...a,[key]:b[key]},b,id);
    const values=positions.map(p=>spec.def.derive(spec.params,structuredClone(p)));
    assert.ok(check(...values),id);
  }
});

test('all eight Reef guardian answers follow their stated models',()=>{
  const answers=[
    (2+3)/(2+3+5)*(2+3+1)/(2+3+5+1),
    8-3*(0-10)/2,
    3/(1+1),
    (2+5*2)-(2+5*(-1)),
    4*500/(1+2*1.5),
    (.2*3)/(.8+.2*3),
    (10/4+2)/(1/4+1),
    2/(2+5+3)
  ];
  assert.equal(guardians.modelling.length,answers.length);
  guardians.modelling.forEach(([prompt,value],i)=>assert.ok(Math.abs(value-answers[i])<1e-10,prompt));
});

test('the Kraken only reports a joint log score gap for products of selected probabilities',()=>{
  const board=puzzles['overfit-kraken'];
  assert.doesNotMatch(board.read([0,0,0,0,0,1,1]),/bits/);
  assert.doesNotMatch(board.read([0,1,1,0,1,0,1]),/bits/);
  const gap=Math.log2(.8)+Math.log2(.5)+Math.log2(.25)-3*Math.log2(.4);
  assert.ok(board.read([0,1,1,0,1,1,1]).includes(gap.toFixed(4)+' bits'));
});
