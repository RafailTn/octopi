import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { tracks, unitEntries, unitKey, findLesson } from '../../content/course.js';
import { configure, loadLesson } from '../../app/runtime/lessons.js';
import { GRADED, grade, solve, val, wrongResponse, stepKey } from '../../app/runtime/steps.js';
import { guardianItem } from '../lib/checkpoints/index.js';
import { lessonNote } from '../lib/flags.js';
import { hintFor } from '../lib/hints.js';
import { byId } from '../lib/companions.js';

function localData() {
  configure({fetchJson: async path => JSON.parse(await readFile(new URL('../../content/'+path, import.meta.url)))});
}

test('every guardian has fresh, solvable variants for every eligible record, including borrowed ones', async () => {
  localData();
  const lessons = new Set();
  for (const track of tracks) for (const [i, unit] of track.units.entries()) {
    const district = unitKey(track, i);
    const draws = Array.from({length: 24}, () => new Set());
    for (const meta of unitEntries(track, unit)) {
      const source = await loadLesson(meta.track, meta.id);
      lessons.add(meta.id);
      let slot = 0;
      for (const [index, original] of source.lesson.steps.entries()) {
        if (!GRADED.has(original.kind) ||
            !(original.phase === 'transfer' || (original.phase === 'practice' && !original.support))) continue;
        const id = stepKey(original, index), key = meta.id + '#' + id;
        const keeper = val(original.body, source.ctx);
        let last;
        for (const [run, used] of draws.entries()) {
          const size = used.size;
          const item = guardianItem(district, run, key, source, slot, used);
          const step = item.lesson.steps[item.index];
          assert.equal(item.key, key);
          assert.equal(item.index, index);
          assert.equal(step.id, id);
          const note = lessonNote({ lesson: meta.id, step: item.index, note: 'Check the wording', checkpoint: item.checkpoint });
          assert.deepEqual(note.checkpoint, { district, run, id, body: step.body,
            ...(step.options ? {options:step.options.map(o => o.text)} : {}) });
          assert.equal(used.size, size + 1, key);
          assert.notEqual(step.body, keeper, key);
          assert.notEqual(step.body, last, key);
          last = step.body;
          assert.ok(step.hints[0] && step.feedback.right && step.feedback.wrong, key);
          assert.doesNotMatch(JSON.stringify(step), /undefined|NaN|Infinity|\[object Object\]/, key);
          assert.ok(grade(step, {}, solve(step, {})).ok, key);
          assert.ok(!grade(step, {}, wrongResponse(step, {})).ok, key);
          if (step.kind === 'choice') {
            assert.equal(step.options.filter(o => o.correct).length, 1, key);
            assert.ok(step.options.length >= 3, key);
            assert.equal(new Set(step.options.map(o => o.text)).size, step.options.length, key);
          } else {
            assert.ok(grade(step, {}, step.answer.value.toFixed(4)).ok, key);
            if (original.kind === 'numeric') {
              assert.ok(!grade(step, {}, solve(original, source.ctx)).ok, key);
              assert.ok(!grade(original, source.ctx, solve(step, {})).ok, key);
            }
          }
        }
        assert.equal(source.lesson.steps[index], original);
        slot++;
      }
      assert.ok(slot, meta.id);
    }
  }
  assert.equal(lessons.size, 140);
});

test('ordinary flags keep their step numbers and trial flags keep the problem ID', () => {
  for (const step of [0, 9, 'trial:all-same']) {
    const data = { lesson: 'f01-randomness', step, note: 'Check this clue' };
    const {at, ...saved} = lessonNote(data);
    assert.deepEqual(saved, data);
  }
});

test('Lantern Point and Saltstone use the facts printed on the new card and scientists address the new problem', async () => {
  localData();
  for (const [name, id, slot] of [['f01-randomness', 'after-streak', 0], ['f02-conditional', 'ppv-from-rates', 0]]) {
    const source = await loadLesson(findLesson(name).track, name), key = name+'#'+id;
    const draw = run => {
      const item = guardianItem('foundations/0', run, key, source, slot);
      return item.lesson.steps[item.index];
    };
    for (let run = 0; run < 15; run++) {
      const step = draw(run);
      assert.deepEqual(draw(run), step);
      const rates = [...step.body.matchAll(/(\d+)%/g)].map(m => Number(m[1])/100);
      if (id === 'after-streak') {
        const [red] = rates;
        const answer = Number(step.options[solve(step, {})].text);
        assert.notEqual(answer, 0.5);
        assert.ok(Math.abs(answer - (step.body.includes('of blue') ? 1-red : red)) < 1e-10);
      } else {
        const [wet, sensitivity, falseAlarm] = rates;
        const wetFlags = wet*sensitivity, dryFlags = (1-wet)*falseAlarm;
        const expected = (step.body.includes('are wet?') ? wetFlags : dryFlags) / (wetFlags + dryFlags);
        assert.ok(grade(step, {}, expected).ok);
      }
      const hint = hintFor(byId('bernoulli'), step, {}, 'chance', key, 'checkpoint');
      assert.ok(hint.useful);
      assert.notEqual(hint.text, step.hints[0]);
      assert.match(hint.text, id === 'after-streak' ? /colour.*watch/ : /flag|crates/);
      assert.doesNotMatch(hint.text, /coin|heads|tosses|defective parts/i);
    }
  }
});

test('the same checkpoint key can ask for two different comparisons', async () => {
  localData();
  for (const [id, stepId, scientist, marker, variants] of [
    ['m21-entropy', 'late-train-apps', 'gauss', /extra bits/i,
      [/entire map/, /correct bay already/]],
    ['c18-x-learner', 'which-tau', 'wright', /with equal weights/i,
      [/how long each wind blew/, /identical brass weight/]],
  ]) {
    const meta = findLesson(id), source = await loadLesson(meta.track, id);
    const key = id + '#' + stepId, companion = byId(scientist);
    const cases = new Set();
    for (let run = 0; run < 6; run++) {
      const item = guardianItem(meta.unitKey, run, key, source, 0);
      const step = item.lesson.steps[item.index];
      const which = Number(marker.test(step.body));
      cases.add(which);
      const hint = hintFor(companion, step, {}, companion.type, key, 'checkpoint');
      assert.match(hint.slate.text, variants[which], step.body);
      assert.match(hint.text, /\?/);
    }
    assert.equal(cases.size, 2, key);
  }
});
