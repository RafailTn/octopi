import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {tracks,unitEntries,findLesson} from '../../content/course.js';
import {configure,loadLesson} from '../../app/runtime/lessons.js';
import {val} from '../../app/runtime/steps.js';
import {present} from '../lib/records.js';

const load = async id => {
  configure({fetchJson:async path=>JSON.parse(await readFile(new URL('../../content/'+path,import.meta.url)))});
  const {lesson,ctx} = await loadLesson(findLesson(id).track,id);
  return {lesson,ctx,steps:present(lesson).steps};
};

test('the source review covers every placement, including each borrowed record on its host island',async()=>{
  let count=0;
  for (const track of tracks) {
    const report=await readFile(new URL('../docs/review-'+track.id+'.md',import.meta.url),'utf8');
    const actual=Array.from(report.matchAll(/^\| ((?:mm|m|c|f)\d\d-[\w-]+) \|/gm),match=>match[1]);
    const expected=track.units.flatMap(u=>unitEntries(track,u).map(l=>l.id));
    assert.deepEqual(actual.sort(),expected.sort(),track.id);
    count+=actual.length;
  }
  assert.equal(count,151);
});

test('the scatterplot selector cannot reveal fits or correlations until after prediction',async()=>{
  const {steps,ctx}=await load('f11-correlation');
  const predict=val(steps.find(s=>s.kind==='predict').widget,ctx).params;
  const explore=val(steps.find(s=>s.kind==='explore').widget,ctx).params;
  assert.deepEqual(predict.controls.map(c=>c.id),['set']);
  for (const set of ['A','B','C']) {
    const hidden=predict.view({set,show:true});
    assert.deepEqual(hidden.curves,[]);
    assert.deepEqual(hidden.out,{});
    assert.doesNotMatch(hidden.readout,/r\s*=/);
    assert.match(explore.view({set,show:true}).readout,/r\s*=/);
  }
});

test('the front-door prediction withholds the verdict and the negative threshold is strict',async()=>{
  const {steps,ctx}=await load('c11-frontdoor');
  const diagram=val(steps.find(s=>s.kind==='predict').widget,ctx).params;
  assert.equal(diagram.mode,'view');
  assert.equal(diagram.showVerdict,false);
  const task=steps.find(s=>s.kind==='explore');
  assert.equal(task.done(ctx,{naive:2*ctx.main.truth}),false);
  assert.equal(task.done(ctx,{naive:2*ctx.main.truth-0.01}),true);
});

test('explanations preserve the sign of descent and distinguish a prior fit from maximum likelihood',async()=>{
  const descent=await load('mm23-gradient-descent');
  assert.match(val(descent.steps.find(s=>s.kind==='predict').body,descent.ctx),/negative gradient/);
  const nuts=await load('m50-nut-cracking');
  assert.ok(nuts.ctx.shortSol<0);
  assert.match(val(nuts.steps.find(s=>s.kind==='explore').body,nuts.ctx),/negative gap/i);
});

test('four long explanations include an optional check outside all scored sessions',async()=>{
  for (const id of ['mm18-jacobians','c07-assumptions-graph','c14-assumptions','c16-propensity-ipw']) {
    const {lesson,steps}=await load(id);
    assert.equal(steps[4].kind,'read');
    assert.ok(steps[4].reflection?.reason,id);
    assert.equal(present(lesson,lesson.track,true).steps[4].reflection,undefined);
    assert.equal(lesson.steps[4].reflection,undefined);
  }
});

test('the 48 field prompts beyond Driftwood have the expected first-cycle answers',async()=>{
  const {fieldProblem}=await import('../lib/territories.js');
  const keys={
    maths:[[-2,1,9,13],[4,8,8,16],[4,2.5,8,7],[1,3/4,8,2]],
    modelling:[[2/3,3/7,2/5,6],[4,6,6,8],[40,2/7,4,2/7],[6,6,36,1/4]],
    causal:[[.3,2/5,40,5],[8,4,4,1/3],[2/7,.052,6/7,5/2],[5,8/20,43,169/400]],
  };
  for (const [island,rooms] of Object.entries(keys)) {
    rooms.forEach((room,i)=>room.forEach((expected,j)=>{
      const [question,value]=fieldProblem(island,i,j);
      assert.ok(Math.abs(value-expected)<1e-10,question);
    }));
  }
});
