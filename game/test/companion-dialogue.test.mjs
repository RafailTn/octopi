import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLesson } from '../../app/runtime/lessons.js';
import { val } from '../../app/runtime/steps.js';
import { allLessons, findLesson } from '../../content/course.js';
import { MOBS, mobFor, mobFlourish, REVIEW_SIZE } from '../lib/bestiary.js';
import { byId, COMPANIONS } from '../lib/companions.js';
import { hintFor } from '../lib/hints.js';
import { typeOfLesson } from '../lib/types.js';

test('the first echo allows further drift and the others avoid promises of proof', () => {
  assert.match(byId('bernoulli').greet, /still wanders/);
  assert.match(byId('snow').greet, /compare neighbours.*different companies/);
  assert.match(byId('legendre').greet, /square each error.*add them up/i);
  assert.match(byId('lagrange').jokes.join(' '), /saddle/);
  for (const c of COMPANIONS) assert.equal(c.jokes.length, 5, c.id);
});

test('a strategy fits the task while stronger help and out-of-subject jokes keep their roles', async () => {
  const cases = [
    ['mm16-derivatives-taylor', 'chain-rule-cube', 'agnesi', /inner and outer/],
    ['mm32-svm-margin', 'margin-from-w', 'agnesi', /quantity.*definition/],
    ['c04-counterfactuals', 'abduct-um', 'alhaytham', /measurements.*person/],
    ['c04-counterfactuals', 'counterfactual-y', 'alhaytham', /person’s circumstances.*fixed/],
    ['c09-d-separation', 'round-1-separate', 'alhaytham', /paths open/],
    ['c30-tmle', 'targeting-by-hand', 'alhaytham', /Move ε.*equation/],
    ['c02-scm', 'ladder-order', 'alhaytham', /information.*each question/],
  ];
  for (const [id, key, companion, match] of cases) {
    const meta = findLesson(id), subject = typeOfLesson(meta);
    const { lesson, ctx } = await loadLesson(meta.track, id);
    const step = lesson.steps.find(s => s.id === key);
    const common = hintFor(byId(companion), step, ctx, subject);
    assert.match(common.text, match, key);
    assert.equal(common.tier, 'common');
    assert.equal(common.useful, true);
    assert.equal(common.effect, null);
    const rare = COMPANIONS.find(c => c.type === subject && c.rarity === 'rare');
    const own = step.hints.map(h => val(h, ctx)).filter(Boolean);
    assert.ok(own.length, key);
    assert.equal(hintFor(rare, step, ctx, subject).text, own.join('\n\n'), key);
    const joke = hintFor(byId('pascal'), step, ctx, subject);
    assert.equal(joke.useful, false);
    assert.ok(byId('pascal').jokes.includes(joke.text));
  }
});

test('every map creature gets its own entrance, separate from the mixed review', () => {
  const lines = new Set();
  for (const { id } of allLessons()) {
    const m = mobFor(id), line = mobFlourish(id);
    assert.ok(line.startsWith('The ' + m.name + ' '), id);
    lines.add(line);
  }
  assert.equal(lines.size, Object.values(MOBS).flat().length);
  assert.equal(mobFlourish('unknown'), '');
  assert.equal(REVIEW_SIZE, 10);
});
