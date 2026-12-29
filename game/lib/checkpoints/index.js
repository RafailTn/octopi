import { RNG } from '../../../engine/rng.js';
import { grade, solve, stepIndex } from '../../../app/runtime/steps.js';
import { question } from './questions.js';
import { foundations } from './foundations.js';
import { maths } from './maths.js';
import { modelling } from './modelling.js';
import { causal } from './causal.js';

const records = { ...foundations, ...maths, ...modelling, ...causal };

// On a multiple-choice card, offer readings from the same calculation with
// different inputs. Compare the displayed values so rounding can't make two
// options indistinguishable. Small answer spaces can use a numeric field.
function otherReadings(make, record, id, turn, rng) {
  const index = turn % record.tasks.length;
  const reading = r => Number(r.tasks[index][1].toFixed(4));
  const correct = reading(record);
  const values = new Set([correct]);
  for (let i = 0; i < 24 && values.size < 4; i++) {
    const other = reading(make(3 + rng.int(7), 2 + rng.int(5), 2 + rng.int(4), id, turn));
    if (Math.abs(other - correct) > 0.00011) values.add(other);
  }
  return [...values].slice(1);
}

// Preserve the source key for marks, reviews and battle credit. Only
// the checkpoint sees the new question. Its seed never depends on today's
// date, party, current progress or the other commissions in the draw.
export function guardianItem(district, run, key, source, slot, used = new Set()) {
  const { lesson, ctx } = source;
  const id = key.slice(key.indexOf('#') + 1);
  const index = stepIndex(lesson, id);
  const original = lesson.steps[index];
  const make = records[lesson.id];
  if (!make || !original) throw Error('Missing guardian record for ' + key);
  const seed = district + '#' + lesson.id;
  const start = new RNG(seed);
  const turn = start.int(12) + slot + run;
  const rng = new RNG(seed + '#' + id + '#' + run);
  // a = 3..9, b = 2..6, c = 2..5. Walk a different starting value
  // for each question from this keeper, including on the next attempt.
  const first = start.int(7) + slot + run;
  for (let retry = 0; retry < 32; retry++) {
    const a = 3 + (first + retry) % 7, b = 2 + rng.int(5), c = 2 + rng.int(4);
    const record = make(a, b, c, id, turn);
    const alternatives = original.kind === 'choice' && record.tasks ? otherReadings(make, record, id, turn, rng) : [];
    const step = { id, phase: original.phase, ...question(record, turn, rng, alternatives) };
    if (original.kind === 'numeric' && step.kind === 'numeric' &&
        (grade(original, ctx, step.answer.value).ok || grade(step, {}, solve(original, ctx)).ok)) continue;
    if (used.has(step.body)) continue;
    used.add(step.body);
    const steps = lesson.steps.slice();
    steps[index] = step;
    // A report must still make sense after another draw or a wording change.
    // Include the choices in display order, never their grading metadata.
    const checkpoint = { district, run, id, body: step.body };
    if (step.options) checkpoint.options = step.options.map(o => o.text);
    return { key, lesson: { ...lesson, steps }, index, ctx: {}, checkpoint };
  }
  throw Error('Could not vary guardian answer for ' + key);
}
