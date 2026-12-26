import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, investigation } from '../../content/investigations.js';
import { grade, solve } from '../../app/runtime/steps.js';
import { renderMd, mathErrors } from '../../app/runtime/md.js';
import * as P from '../../app/runtime/progress.js';

for (const id of Object.keys(cases)) test(id + ' has reproducible, gradable variants', () => {
  const values = new Set();
  for (let run = 0; run < 20; run++) {
    const lesson = investigation(id, run);
    assert.deepEqual(lesson, investigation(id, run));
    assert.ok(lesson.steps[0].plan);
    assert.ok(lesson.steps.at(-1).model);
    for (const step of lesson.steps) {
      for (const text of [step.body, step.model, step.feedback?.right].filter(Boolean)) renderMd(text);
      if (step.kind !== 'numeric') continue;
      const x = solve(step, {});
      values.add(x);
      assert.ok(grade(step, {}, x).ok);
      assert.ok(!grade(step, {}, x + 1).ok);
    }
  }
  assert.deepEqual(mathErrors, []);
  assert.ok(values.size > 1);
});

test('case evidence separates self-rating from unaided calculations', async () => {
  await P.initProgress({ephemeral:true});
  const result = P.recordCase('tutoring', [
    { graded:true, firstTry:true }, { graded:true, firstTry:false },
    { kind:'recall', rating:'got', response:'private text' },
  ]);
  assert.equal(result.independent, false);
  assert.equal(result.rating, 'got');
  assert.equal(JSON.stringify(P.progress()).includes('private text'), false);
  assert.deepEqual(P.progress().review, {});
});

test('only an unaided follow-up on or after the scheduled day earns delayed evidence', async () => {
  await P.initProgress({ephemeral:true});
  const first = [{graded:true, firstTry:true}, {kind:'recall', rating:'partly'}];
  assert.equal(P.recordCase('f08-pvalue', first).delayed, false);
  assert.equal(P.recordCase('f08-pvalue', first).delayed, false);
  P.caseState('f08-pvalue').due = P.today();
  assert.equal(P.recordCase('f08-pvalue', [{graded:true, firstTry:false}]).delayed, false);
  P.caseState('f08-pvalue').due = P.today();
  assert.equal(P.recordCase('f08-pvalue', first).delayed, true);
});
