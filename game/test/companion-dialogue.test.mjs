import test from 'node:test';
import assert from 'node:assert/strict';
import { loadLesson } from '../../app/runtime/lessons.js';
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
    ['mm16-derivatives-taylor', 'chain-rule-cube', 'agnesi', /intermediate|outer stage/i],
    ['mm32-svm-margin', 'margin-from-w', 'agnesi', /perpendicular|normal vector/i],
    ['c04-counterfactuals', 'abduct-um', 'alhaytham', /disturbance|particular|observed|measurement/i],
    ['c04-counterfactuals', 'counterfactual-y', 'alhaytham', /circumstances|background/i],
    ['c09-d-separation', 'round-1-separate', 'alhaytham', /arrowheads|routes|association/i],
    ['c30-tmle', 'targeting-by-hand', 'alhaytham', /ε.*(targeting|reading|equation)/i],
    ['c02-scm', 'ladder-order', 'alhaytham', /facts.*request|information/i],
  ];
  for (const [id, key, companion, match] of cases) {
    const meta = findLesson(id), subject = typeOfLesson(meta);
    const { lesson, ctx } = await loadLesson(meta.track, id);
    const step = lesson.steps.find(s => s.id === key);
    const label = id + '#' + key;
    const common = hintFor(byId(companion), step, ctx, subject, label);
    assert.match(common.text, match, key);
    assert.equal(common.tier, 'common');
    assert.equal(common.useful, true);
    assert.equal(common.effect, null);
    const rare = COMPANIONS.find(c => c.type === subject && c.rarity === 'rare');
    const detail = hintFor(rare, step, ctx, subject, label);
    const legend = COMPANIONS.find(c => c.type === subject && c.rarity === 'legendary');
    const full = hintFor(legend, step, ctx, subject, label);
    assert.ok(detail.text.length > common.text.length, key);
    assert.ok(full.slate.text.length > 50 && !detail.slate && !common.slate, key);
    for (const h of [common, detail, full]) assert.match(h.text, /\?/);
    const joke = hintFor(byId('pascal'), step, ctx, subject, label);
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

test('the six disciplines give a concrete, separate comparison on the slate', () => {
  const cases = [
    ['f01-randomness#five-heads', 'laplace', /equally likely/, /lamps/],
    ['mm06-linear-maps#kernel-dimension', 'noether', /zero output/, /shutters/],
    ['mm18-jacobians#build-jacobian', 'euler', /holding the others fixed/, /boat/],
    ['m30-maxent-links#logit-coef-probability', 'gauss', /steepness/, /gauge/],
    ['f12-many-tests#mixture-false-share', 'bayes', /false alarms/, /letters/],
    ['c10-backdoor#two-roads', 'wright', /collider/, /delay/],
  ];
  for (const [key, id, idea, setting] of cases) {
    const [lesson, step] = key.split('#');
    const subject = typeOfLesson(findLesson(lesson));
    const h = hintFor(byId(id), { id: step }, {}, subject, key);
    assert.match(h.text, idea);
    assert.match(h.slate.caption, setting);
    assert.ok(h.slate.rows.every(row => row.length === h.slate.columns.length));
    assert.deepEqual(hintFor(byId(id), { id: step }, {}, subject, key, 'review'), h);
  }
});

test('the second school needs a new population and a new illustration', () => {
  const ask = key => hintFor(byId('wright'), { kind: 'numeric' }, {}, 'causes', 'case-tutoring-17#' + key);
  assert.match(ask('s0').text, /target population/);
  assert.match(ask('s1').text, /second school/);
  assert.notEqual(ask('s0').slate.text, ask('s1').slate.text);
});
