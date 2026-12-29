import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../runtime/progress.js';

async function voyage(t, initial) {
  let disk = initial;
  t.mock.method(globalThis, 'fetch', async (_, opts) => {
    if (opts?.method === 'PUT') disk = JSON.parse(opts.body);
    return { ok:true, json:async () => structuredClone(disk) };
  });
  await P.initProgress();
  t.after(() => P.flushProgress());
  return async () => {
    await P.saveNow();
    await P.initProgress();
    return disk;
  };
}

test('migration retries missing lessons across early saves and preserves review already earned', async t => {
  const reload = await voyage(t, {version:1, lessons:{
    'f01-randomness':{done:true}, 'f02-conditional':{done:true}, retired:{done:true}, started:{step:4},
  }});
  // A tab can be hidden before boot even loads the course list.
  assert.deepEqual((await reload()).reviewMigration, ['f01-randomness','f02-conditional','retired','started']);
  await P.requeue(async id => {
    if (id === 'retired') return null;
    if (id === 'f02-conditional') throw Error('offline');
    return ['a','b'];
  });
  assert.equal(P.progress().lessons.retired, undefined);
  assert.equal(P.lessonState('started').step,4);
  const review = P.recordReview('f01-randomness#a',{graded:true,firstTry:true});
  assert.deepEqual((await reload()).reviewMigration,['f02-conditional']);
  await P.requeue(async () => undefined);
  assert.deepEqual((await reload()).reviewMigration,['f02-conditional']);
  await P.requeue(async id => {
    assert.equal(id,'f02-conditional');
    return ['a','c'];
  });
  const result = await reload();
  assert.equal(result.reviewMigration,undefined);
  assert.deepEqual(result.review['f01-randomness#a'],review);
  assert.deepEqual(Object.keys(result.review),['f01-randomness#a','f01-randomness#b','f02-conditional#a','f02-conditional#c']);
  await P.requeue(async () => assert.fail('migration already complete'));
});

const district = 'foundations/0';
const scope = 'checkpoint/' + district;
const sample = ['a#x','b#x','a#y','b#y'];
const expanded = ['b#y','a#y','c#x','b#x','c#z'];
const pool = [...sample,'c#x','c#z'];
const answer = {id:'x',kind:'choice',graded:true,firstTry:false};
test('checkpoint draw and marks survive reload and an expanded pool until closure', async t => {
  const reload = await voyage(t, {version:2});
  assert.deepEqual(P.checkpointKeys(district,sample,sample),sample);
  const marks = P.assessmentRun(scope,true);
  marks.answer('a#x',answer);
  marks.onAttempt('b#x',{tries:1,hintsShown:1});
  await reload();
  assert.deepEqual(P.checkpointKeys(district,expanded,pool),sample);
  const resumed = P.assessmentRun(scope,true);
  resumed.answer('a#x',{...answer,firstTry:true});
  assert.equal(resumed.run.results['a#x'].firstTry,false);
  assert.equal(resumed.run.attempts['b#x'].hintsShown,1);
  assert.equal(P.checkpointKeys(district,expanded,expanded),null);
  resumed.finish();
  assert.deepEqual(P.checkpointKeys(district,expanded,pool),expanded);
});

test('old checkpoints preserve known keys even when the new sample excludes them',async t=>{
  const reload = await voyage(t,{version:2,game:{assessments:{[scope]:{
    results:{'a#x':answer},attempts:{'b#x':{tries:2}}
  }}}});
  const restored = P.checkpointKeys(district,expanded,pool);
  assert.ok(restored.includes('a#x') && restored.includes('b#x'));
  assert.equal(restored.length,expanded.length);
  assert.equal(new Set(restored).size,restored.length);
  await reload();
  assert.deepEqual(P.checkpointKeys(district,expanded,pool),restored);
  assert.deepEqual(P.assessmentRun(scope,true).run.results['a#x'],answer);
});

test('an incomplete draw cannot silently shorten a checkpoint',async()=>{
  for (const keys of [['a#x'], ['a#x','a#y','b#x'], ['a#x','a#x','b#x','b#y'], ['unknown#key','b#x']]) {
    await P.initProgress({ephemeral:true});
    P.progress().game.assessments = {[scope]:{keys,results:{},attempts:{}}};
    assert.equal(P.checkpointKeys(district,sample,sample),null);
    assert.equal(P.pendingCheckpoint(district),undefined);
  }
});
