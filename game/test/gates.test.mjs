import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, unitKey } from '../../content/course.js';
import { barrier, lessonGate, PASS } from '../lib/gates.js';

const t = tracks.find(x => x.id === 'maths');
const scores = obj => key => obj[key];

test('the first district of a track is always open', () => {
  for (const tr of tracks) assert.equal(barrier(tr, 0, scores({}), unitKey), -1);
});

test('a district opens only when every earlier checkpoint of its track is passed', () => {
  assert.equal(barrier(t, 1, scores({}), unitKey), 0);
  assert.equal(barrier(t, 1, scores({ 'maths/0': PASS - 0.01 }), unitKey), 0);
  assert.equal(barrier(t, 1, scores({ 'maths/0': PASS }), unitKey), -1);
  assert.equal(barrier(t, 3, scores({ 'maths/0': 1, 'maths/1': 0.5, 'maths/2': 1 }), unitKey), 1);
  assert.equal(barrier(t, 3, scores({ 'maths/0': 1, 'maths/1': 0.9, 'maths/2': 0.8 }), unitKey), -1);
});

test('a lesson is gated by its own track only, even if it was finished before', () => {
  const second = t.units[1].lessons.find(l => l.id).id;
  const g = lessonGate(tracks, second, scores({}), unitKey);
  assert.deepEqual(g, { track: 'maths', unit: 0, title: t.units[0].title });
  assert.equal(lessonGate(tracks, second, scores({ 'maths/0': 0.85 }), unitKey), null);
  // another track's checkpoints do not open it
  assert.ok(lessonGate(tracks, second, scores({ 'foundations/0': 1, 'causal/0': 1 }), unitKey));
  const first = t.units[0].lessons.find(l => l.id).id;
  assert.equal(lessonGate(tracks, first, scores({}), unitKey), null);
});
