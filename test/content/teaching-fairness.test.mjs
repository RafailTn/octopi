import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import E from '../../engine/index.js';
import { toRows } from '../../app/runtime/lessons.js';
import { grade, val, widgetSpec, fullWidgetState, exploreReading, solve } from '../../app/runtime/steps.js';
import { findLesson } from '../../content/course.js';
import { present } from '../../game/lib/records.js';

async function exercise(id, key) {
  const { track } = findLesson(id);
  const { default: original } = await import('../../content/lessons/' + track + '/' + id + '.js');
  const data = {};
  for (const [k, name] of Object.entries(original.data || {})) {
    const file = (name.startsWith('precomputed/') ? '' : 'data/') + name + '.json';
    data[k] = toRows(JSON.parse(await readFile(new URL('../../content/' + file, import.meta.url))));
  }
  const ctx = await original.setup({ data, E });
  const lesson = present(original);
  const step = lesson.steps.find(s => s.id === key || s.title === key);
  assert.ok(step, key);
  return { ctx, step, state: patch => fullWidgetState(step, ctx, patch) };
}

test('the three solver cards supply all six inputs independently of the answer grid', async () => {
  const { ctx, step } = await exercise('mm39-svm-numerical', 'effect-of-c');
  const { points, fits } = step.fitReport(ctx);
  assert.deepEqual(fits.map(f => f.C), [0.1, 1, 10]);
  assert.equal(points.length, 60);
  const answer = fits.map(f => {
    assert.deepEqual(Object.keys(f).sort(), ['C', 'support', 'w']);
    const fit = E.ml.svmLinear(points, ctx.y, { C: f.C });
    assert.deepEqual(f.w, fit.w);
    const flags = points.map((_, i) => f.support.includes(i));
    assert.deepEqual(flags, fit.alphas.map(a => a > 0));
    const length = Math.hypot(...f.w.map(x => Number(x.toFixed(6))));
    assert.equal((1 / length).toFixed(2), fit.margin.toFixed(2));
    return [(1 / length).toFixed(2), flags.filter(Boolean).length];
  });
  assert.equal(grade(step, ctx, answer).ok, true);
  answer[0][1]--;
  assert.equal(grade(step, ctx, answer).ok, false);
});

test('the logit comparison comes after Check, with the original strict cutoff', async () => {
  const { ctx, step, state } = await exercise('m30-maxent-links', 'link-step');
  assert.match(val(step.body, ctx), /Check with logit selected.*Then try the log link/);
  assert.equal(grade(step, ctx, state({ at: -6, link: 'logit' })).ok, true);
  assert.equal(grade(step, ctx, state({ at: 0, link: 'logit' })).ok, false);
  assert.equal(grade(step, ctx, state({ at: -6, link: 'log' })).ok, false);
  assert.equal(grade(step, ctx, { isLogit: true, diff: 0.01 }).ok, false);
});

test('the 95% margin target and the near miss are distinguishable on the dials', async () => {
  const { ctx, step, state } = await exercise('mm32-svm-margin', 'Make the margin as wide as possible');
  const near = state({ tilt: 48, shift: -0.3 });
  assert.equal(grade(step, ctx, near).ok, false);
  const text = widgetSpec(step, ctx).params.view(near).readout;
  assert.match(text, /Just below target/);
  assert.ok(text.includes(near.margin.toFixed(5)));
  assert.ok(text.includes((0.95 * ctx.hard.margin).toFixed(5)));
  assert.ok(grade(step, ctx, solve(step, ctx)).ok);
});

test('recalibrating, resampling, and adjusting a knot update earned explanations', async () => {
  const coin = await exercise('f01-randomness', 'Three sequences');
  for (const again of [0, 3]) {
    const state = coin.state({ again, n: 5000 });
    const text = exploreReading(coin.step, coin.ctx, state);
    assert.ok(text.includes(state.maxDev.toFixed(3)));
  }
  const lamp = await exercise('f02-conditional', 'Recalibrate the lamp');
  for (const prev of [6, 10, 1]) {
    const state = lamp.state({ prev, spec: 95 });
    assert.ok(exploreReading(lamp.step, lamp.ctx, state).includes((100 * state.ppv).toFixed(0) + '%'));
  }
  const rod = await exercise('m12-splines', 'Set the weights by hand');
  const settings = solve(rod.step, rod.ctx);
  for (const offset of [0, 0.1]) {
    const state = rod.state({ ...settings, w0: [settings.w0[0], settings.w0[1] + offset] });
    const reading = state.rmse.toFixed(5);
    assert.ok(exploreReading(rod.step, rod.ctx, state).includes(reading));
    assert.ok(widgetSpec(rod.step, rod.ctx).params.view(state).readout.includes(reading));
  }
});

test('worked examples reproduce their rounded results from the printed terms', async () => {
  const brain = await exercise('m20-overfitting', 'Worked example: one species, scored twice');
  const printed = brain.step.lines.map(line => val(line, brain.ctx));
  assert.match(printed[2], /613\.43 - 470\.77 = 142\.66.*143 cc/);
  const nuts = await exercise('m50-nut-cracking', 'Worked example: a bout at age 8');
  assert.ok(val(nuts.step.lines[3], nuts.ctx).includes((Number(nuts.ctx.ex.rate.toFixed(4)) * 40).toFixed(1)));
  const tulips = await exercise('m26-continuous-interactions', 'negative-interaction-reading');
  const option = val(tulips.step.options, tulips.ctx).find(o => o.correct);
  const [a, b, sum] = option.text.match(/-?\d+\.\d+/g).map(Number);
  assert.equal((a + b).toFixed(2), sum.toFixed(2));
});

test('zero bootstrap replicates have labelled reference lines and full-rank zeros display cleanly', async () => {
  const boot = await exercise('f10-intervals', 'Build the bootstrap distribution');
  assert.equal(boot.state().n, 0);
  assert.ok(widgetSpec(boot.step, boot.ctx).params.marks().every(m => /Reference/.test(m.label)));
  const sales = await exercise('mm15-low-rank', 'denoise-sales-table');
  const rows = widgetSpec(sales.step, sales.ctx).params.values(sales.state());
  assert.equal(rows.flat().some(v => Math.abs(v) > 0 && Math.abs(v) < 1e-12), false);
  assert.ok(rows.some(row => row.at(-1) === 0));
});
