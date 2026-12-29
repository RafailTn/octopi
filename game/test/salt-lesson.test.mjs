import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLesson } from '../../app/runtime/lessons.js';
import { GRADED, stepKey, val } from '../../app/runtime/steps.js';
import { present, fieldText } from '../lib/records.js';
import { saltKeeper } from '../lib/salt-lesson.js';

const ids=['f06-sampling-variation','f07-clt','f08-pvalue'];
test('Saltstone keeps the original prediction, guided tasks, five grades and recall in each commission', async()=>{
  for(const [j,id] of ids.entries()) {
    const {lesson,ctx}=await loadLesson('foundations',id);
    const local=present(lesson);
    assert.deepEqual(local.sources,lesson.sources);
    assert.equal(local.steps.length,[13,12,13][j]);
    assert.equal(local.steps.filter(s=>s.widget).length,[3,4,2][j]);
    assert.equal(local.steps.filter(s=>GRADED.has(s.kind)).length,5);
    assert.deepEqual(local.steps.slice(0,3).map(s=>s.kind),['read','predict','explore']);
    assert.deepEqual(local.steps.slice(-2).map(s=>s.kind),['recall','recap']);
    assert.match(val(local.steps[0].body,ctx),/simulated/);
    for(const [i,s] of local.steps.entries()) {
      const original=lesson.steps[i];
      assert.equal(stepKey(s,i),stepKey(original,i));
      const {body,title,...rest}=s;
      const {body:source,title:heading,...baseline}=original;
      assert.deepEqual(rest,baseline);
      if(i>=2) assert.equal(val(body,ctx),fieldText(val(source,ctx)));
    }
  }
});

test('keeper testimony follows earned steps, with no invented field visit or appeal',()=>{
  const [nets,bell,press]=ids;
  const heard={quests:{stories:{done:{'boots/cloth':true,'voyage/pins':true,'nine/bundle':true}}}};
  assert.doesNotMatch(saltKeeper(nets),/four rigs/);
  assert.match(saltKeeper(nets,{journal:{field:{'two-nets':{runs:1}}}}),/five casts.*four rigs/);
  assert.doesNotMatch(saltKeeper(nets,{},true),/three vessels/);
  assert.match(saltKeeper(nets,heard,true),/three vessels/);
  assert.doesNotMatch(saltKeeper(bell,{},true),/has her reports/);
  assert.match(saltKeeper(bell,heard,true),/has her reports/);
  assert.doesNotMatch(saltKeeper(press),/Sella/);
  assert.match(saltKeeper(press,heard),/cloth/);
  assert.doesNotMatch(saltKeeper(press,heard,true),/appeal/);
  heard.quests.stories.done['boots/appeal']=true;
  assert.match(saltKeeper(press,heard,true),/appeal.*cannot judge/);
  assert.equal(saltKeeper('f09-power',heard,true),null);
});
