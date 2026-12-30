// Exercise the real hint router in every game context. Run from any directory.
// --sample prints the learner-facing prompts and exchanges for editorial review.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { allLessons, tracks, unitEntries, unitKey, findLesson } from '../../content/course.js';
import { configure, loadLesson } from '../../app/runtime/lessons.js';
import { GRADED, stepKey, val } from '../../app/runtime/steps.js';
import { cases, investigation } from '../../content/investigations.js';
import { fieldCase, present } from '../lib/records.js';
import { guardianItem } from '../lib/checkpoints/index.js';
import { instantiate, seedFor } from '../lib/problems.js';
import { COMPANIONS } from '../lib/companions.js';
import { typeOfLesson } from '../lib/types.js';
import { hintFor, topicFor } from '../lib/hints.js';
import { scenes } from '../lib/hint-voices.js';
import { foundations } from '../lib/hint-foundations.js';
import { maths } from '../lib/hint-maths.js';
import { modelling } from '../lib/hint-modelling.js';
import { causal } from '../lib/hint-causal.js';

configure({ fetchJson: async path => JSON.parse(await readFile(new URL('../../content/' + path, import.meta.url))) });
const loaded = new Map(), books = { ...foundations, ...maths, ...modelling, ...causal };
const counts = {}, lengths = { common: [], rare: [], legendary: [] };
let replies = 0, helpful = 0, slates = 0;
const seen = new Set(), examples = new Set();
const sample = process.argv.includes('--sample');
function check(lesson, ctx, index, mode, group = mode) {
  const subject = typeOfLesson(findLesson(lesson.sourceId || lesson.id));
  const step = lesson.steps[index], key = lesson.id + '#' + stepKey(step, index);
  const label = mode + ' ' + key;
  counts[group] = (counts[group] || 0) + 1;
  const topic = topicFor(step, key, mode);
  assert.ok(topic && topic.length === 5 && topic.every(t => typeof t === 'string' && t.trim()), label);
  assert.notEqual(topic[2], topic[4], 'Duplicate direction ' + label);
  const record = {}, directions = new Map();
  // No authored solution, hints, options, feedback, controls, or context can
  // be necessary to compose a reply. Include only public question data.
  const prompt = Object.freeze({ id: step.id, kind: step.kind, body: step.body });
  for (const c of COMPANIONS) {
    const h = hintFor(c, prompt, null, subject, key, mode);
    replies++;
    assert.equal(h.effect, null, label);
    assert.equal(h.useful, c.type === subject, label);
    if (!h.useful) {
      assert.equal(h.tier, 'joke', label);
      assert.ok(c.jokes.includes(h.text) && !h.slate, label);
      continue;
    }
    helpful++;
    assert.equal(h.tier, c.rarity, label);
    assert.equal(h.text.split('\n\n').length, 3, label);
    assert.match(h.text.split('\n\n')[2], /\?/, label + ' ' + h.text);
    assert.doesNotMatch(h.text, /undefined|\[object Object\]|crosses out|answer lies between|fills in one cell|this one comes first/i, label);
    directions.set(h.tier, h.text.split('\n\n')[2]);
    lengths[h.tier].push(h.text.trim().split(/\s+/).length);
    assert.equal(!!h.slate, h.tier === 'legendary', label);
    if (h.slate) {
      slates++;
      assert.ok(h.slate.text.trim() && !h.text.includes(h.slate.text), label);
      if (h.slate.rows) for (const row of h.slate.rows) assert.equal(row.length, h.slate.columns.length, label);
    }
    if (mode === 'lesson' && scenes[key]?.[c.id]) seen.add(key + '/' + c.id);
    record[c.short] = h.text + (h.slate ? '\n\nSlate · ' + (h.slate.caption || '') + ' ' + (h.slate.rows ? JSON.stringify(h.slate.rows) : '') + ' ' + h.slate.text : '');
  }
  assert.equal(Object.keys(record).length, 3, label);
  assert.notEqual(directions.get('rare'), directions.get('legendary'), 'Repeated question ' + label);
  if (sample && !examples.has(label + topic[2] + topic[4])) {
    examples.add(label + topic[2] + topic[4]);
    console.log(JSON.stringify({ label, question: val(step.body, ctx), ...record }));
  }
}
function checkAll(lesson, ctx, mode, group) {
  lesson.steps.forEach((s, i) => { if (GRADED.has(s.kind)) check(lesson, ctx, i, mode, group); });
}
for (const meta of allLessons()) {
  const source = await loadLesson(meta.track, meta.id);
  loaded.set(meta.id, source);
  const { lesson, ctx } = source;
  const used = new Set();
  for (const group of Object.keys(books[meta.id].steps || {})) {
    for (const id of group.split(/\s+/)) {
      assert.ok(!used.has(id), 'Duplicate hint ' + meta.id + '#' + id);
      used.add(id);
      assert.ok(lesson.steps.some((s, i) => stepKey(s, i) === id && GRADED.has(s.kind)), 'Stale hint ' + meta.id + '#' + id);
    }
  }
  checkAll(present(lesson), ctx, 'lesson');
  checkAll(present(lesson, lesson.track, true), ctx, 'review');
}
for (const [key, cast] of Object.entries(scenes)) {
  for (const id of Object.keys(cast)) assert.ok(seen.has(key + '/' + id), 'Unreachable scene ' + key + '/' + id);
}
for (const track of tracks) for (const [i, unit] of track.units.entries()) {
  const district = unitKey(track, i), draws = Array.from({ length: 24 }, () => new Set());
  for (const meta of unitEntries(track, unit)) {
    const source = loaded.get(meta.id);
    if (meta.track !== track.id) checkAll(present(source.lesson, track.id), source.ctx, 'lesson', 'borrowed');
    let slot = 0;
    for (const [index, original] of source.lesson.steps.entries()) {
      if (!GRADED.has(original.kind) || !(original.phase === 'transfer' || (original.phase === 'practice' && !original.support))) continue;
      const key = meta.id + '#' + stepKey(original, index);
      for (const [run, used] of draws.entries()) {
        const it = guardianItem(district, run, key, source, slot, used);
        check(it.lesson, it.ctx, it.index, 'checkpoint');
      }
      slot++;
    }
  }
}
const { lessons } = JSON.parse(await readFile(new URL('../problems/index.json', import.meta.url)));
for (const [id, info] of Object.entries(lessons)) {
  const { default: bank } = await import('../problems/' + info.track + '/' + id + '.js');
  for (const p of bank.problems) for (let j = 0; j < (p.make ? 12 : 1); j++) {
    checkAll({ id, steps: [instantiate(p, seedFor(id, p.id, j))] }, {}, 'trial');
  }
}
for (const id of Object.keys(cases)) for (let j = 0; j < 24; j++) {
  checkAll(fieldCase(investigation(id, j), id), {}, 'lesson', 'investigation');
}
assert.equal(loaded.size, 140);
assert.equal(counts.lesson, 792);
assert.equal(replies, 328446, JSON.stringify(counts));
assert.equal(slates * 3, helpful);
console.error({ counts, replies, helpful, slates });
for (const [tier, words] of Object.entries(lengths)) {
  words.sort((a, b) => a - b);
  console.error(tier, 'words (min / median / max)', words[0], words[Math.floor(words.length / 2)], words.at(-1));
}
