import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { configure, loadLesson } from '../../app/runtime/lessons.js';
import { GRADED } from '../../app/runtime/steps.js';
import { present } from '../lib/records.js';
import { plates } from '../lib/campaign-plates.js';
import { findLesson } from '../../content/course.js';
import { prepareStudy, studyRecord } from '../lib/campaign-study.js';
import { guides } from '../lib/boss-guides.js';
import { puzzles, admissions, strata } from '../lib/puzzles.js';
import { fieldProblem } from '../lib/territories.js';

async function replay(id) {
  configure({fetchJson:async path=>JSON.parse(await readFile(new URL('../../content/'+path,import.meta.url)))});
  const loaded=await loadLesson(findLesson(id).track,id);
  const rec=studyRecord(id,'causal');
  const {spec,positions}=prepareStudy(rec,loaded);
  return {rec,ctx:loaded.ctx,positions,views:positions.map(pos=>spec.params.view(pos))};
}

test('the placebo refuter passes both a valid estimate and an estimate with an open back door',async()=>{
  const {positions,views,ctx}=await replay('c13-four-steps');
  assert.deepEqual(positions.map(v=>v.refuter),['placebo treatment','placebo treatment']);
  assert.deepEqual(views.map(v=>[v.out.wrong,v.out.passes]),[[false,true],[true,true]]);
  assert.ok(ctx.naive.effect>ctx.truth+.5);
});

test('the causally valid front-door and instrument contrasts vary the hidden cause, keeping identifying paths intact',async()=>{
  const front=await replay('c11-frontdoor');
  assert.equal(front.positions[0].cU,0);
  const fd=front.ctx.grid.find(r=>r.cU===front.positions[1].cU);
  assert.ok(fd.naive<2*fd.truth && fd.truth<0 && Math.abs(fd.fd-fd.truth)<.05);
  const iv=await replay('c12-do-calculus-iv');
  const [a,b]=iv.positions.map(pos=>iv.ctx.grid.find(r=>r.cU===pos.cU));
  assert.ok(b.naive-a.naive>.4 && Math.abs(b.iv-a.iv)<.05);
  assert.match(iv.rec.why,/still predicts schooling/);
});

test('the score tails mean weak overlap and the weight dials complete only two cells',async()=>{
  const support=await replay('c14-assumptions');
  assert.ok(support.ctx.overlap[support.positions[1].k].effN<100);
  assert.match(support.rec.why,/remain possible/);
  const {ctx,positions,views}=await replay('c16-propensity-ipw');
  const {drug}=ctx;
  assert.ok(drug.pseudo[0][1]!==drug.womenT && drug.pseudo[1][0]!==drug.menC);
  assert.deepEqual(positions[0],{wm:1,wu:1});
  assert.deepEqual(views[1].out,{tm:drug.men,uw:drug.women});
});

test('the four Directorate encounters distinguish arithmetic from identification',()=>{
  const {confounder,'collider-golem':gate,'mediator-mimic':relay,'simpsons-chimera':balance}=puzzles;
  assert.match(confounder.read([30,30]),/22%.*38%.*-16 pp/);
  assert.equal(guides['mediator-mimic'].lesson,'c07-assumptions-graph');
  assert.match(relay.read([3,-4,2,0,1]),/All routes -10 · Delivered -12/);
  assert.deepEqual(admissions,[4,1,4,1]);
  assert.match(gate.read([1,2,2,3]),/1 double \/ 6 admitted/);
  assert.match(gate.result,/four without A/);
  assert.deepEqual(strata(10,90),[27,73]);
  assert.deepEqual(strata(50,50),[55,45]);
  assert.match(balance.result,/comparable patients/);
  for(const round of [0,4,100]) {
    const [prompt,answer]=fieldProblem('causal',round*4,0);
    const [low,high]=Array.from(prompt.matchAll(/(\d+)%/g),m=>Number(m[1]));
    assert.ok(low<high);
    assert.equal(answer,(low+high)/200);
  }
});

test('all 35 Keys appearances retain prediction, guided work, fading, transfer and free recall',async()=>{
  configure({fetchJson:async path=>JSON.parse(await readFile(new URL('../../content/'+path,import.meta.url)))});
  const entries=Object.keys(plates).filter(k=>k.startsWith('causal/'));
  assert.equal(entries.length,35);
  for(const key of entries){
    const id=key.split('/')[1];
    const {lesson}=await loadLesson(findLesson(id).track,id);
    const {steps}=present(lesson,'causal');
    const prediction=steps.findIndex(s=>s.kind==='predict');
    const guided=steps.findIndex(s=>s.phase==='explore' && s.widget);
    assert.ok(prediction>=0 && prediction<2 && guided>prediction,id);
    assert.ok(steps.some(s=>s.phase==='example' && s.kind==='example'),id);
    const practice=steps.filter(s=>s.phase==='practice' && GRADED.has(s.kind));
    assert.ok(practice.length>=2 && practice.some(s=>!s.support),id);
    assert.ok(steps.some(s=>s.phase==='transfer' && GRADED.has(s.kind)),id);
    assert.deepEqual(steps.slice(-2).map(s=>s.kind),['recall','recap'],id);
    for(const [i,step] of steps.entries()){
      for(const field of ['answer','widget','solution','check','feedback','model']){
        assert.equal(step[field],lesson.steps[i][field],key+' '+i+' '+field);
      }
    }
  }
});
