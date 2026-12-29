import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../lib/fieldwork/models.js';
import { SITES } from '../lib/fieldwork/index.js';
import { FINDS } from '../lib/discoveries.js';
import { LAYOUTS } from '../lib/islands.js';
import { findLesson } from '../../content/course.js';

const close = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);
const mean = xs => xs.reduce((s, v) => s + v, 0) / xs.length;

test('the long run settles on its probability, and the gap shrinks with the square root of n', () => {
  const gaps = { 10: [], 100: [], 1000: [] };
  for (let s = 0; s < 300; s++) { const r = F.longRun(`t${s}`); for (const n of [10, 100, 1000]) gaps[n].push((r.running[n - 1] - r.p) ** 2); }
  for (const n of [10, 100, 1000]) close(Math.sqrt(mean(gaps[n])), F.shareSd(0.3, n), F.shareSd(0.3, n) * 0.15);
  close(F.shareSd(0.3, 10), 0.145, 0.001); close(F.shareSd(0.3, 100), 0.0458, 0.0005); close(F.shareSd(0.3, 1000), 0.0145, 0.0002);
  close(F.shareSd(0.3, 400) / F.shareSd(0.3, 100), 0.5, 1e-12);          // four times the trials, half the gap
  assert.equal(JSON.stringify(F.longRun('a')), JSON.stringify(F.longRun('a')));
});

test('netting from the stage is biased however many fish; netting by lot is not', () => {
  close(F.bayShare(), 0.3, 1e-12);
  for (const n of [20, 200]) {
    const stage = Array.from({ length: 400 }, (_, s) => F.castNet(`s${n}#${s}`, 'stage', n).share), lot = Array.from({ length: 400 }, (_, s) => F.castNet(`l${n}#${s}`, 'lot', n).share);
    close(mean(stage), 0.7, 0.02); close(mean(lot), 0.3, 0.02);
    close(F.netLaw('stage', n).mean, 0.7, 1e-12); close(F.netLaw('lot', n).mean, 0.3, 1e-12);
  }
  close(F.netLaw('lot', 20).sd, 0.102, 0.001); close(F.netLaw('lot', 200).sd, 0.032, 0.001);
  assert.ok(F.netLaw('stage', 200).sd < F.netLaw('stage', 20).sd);       // steadier, and no nearer
});

test('the lighthouse log updates by Bayes\' rule', () => {
  const p = F.update([1 / 3, 1 / 3, 1 / 3], { weather: 'fog', lamp: 'out' });
  close(p[0], 0.2 / 0.85, 1e-12); close(p[1], 0.6 / 0.85, 1e-12); close(p[2], 0.05 / 0.85, 1e-12);
  // a clear night with the lamp lit counts most against the draught
  const lit = F.HYPOTHESES.map(h => F.likelihood(h, { weather: 'clear', lamp: 'lit' }));
  assert.deepEqual(lit, [0.8, 0.95, 0.6]);
  // order of the nights does not matter, and the posteriors always add to one
  const nights = F.logbook('x', 12), a = F.posteriors(nights).at(-1), b = F.posteriors([...nights].reverse()).at(-1);
  a.forEach((v, i) => close(v, b[i], 1e-12));
  for (const row of F.posteriors(nights)) close(row.reduce((s, v) => s + v, 0), 1, 1e-12);
  // the true explanation usually leads after twelve nights
  let led = 0;
  for (let s = 0; s < 200; s++) { const q = F.posteriors(F.logbook(`n${s}`, 12)).at(-1); if (q[1] === Math.max(...q)) led++; }
  assert.ok(led > 150, `damp led in ${led} of 200`);
  // the apply question: 3 to 1 from even odds
  close((0.5 * 3) / (0.5 * 3 + 0.5 * 1), 0.75, 1e-12);
});

test('the tide gauge: the curve through every old reading misses new ones by more, most days', () => {
  let worse = 0;
  const N = 300;
  for (let s = 0; s < N; s++) {
    const { old, fresh } = F.gauge(`g${s}`), line = F.leastSquares(old);
    close(F.miss(x => F.dotsAt(old, x), old), 0, 1e-9);
    if (F.miss(x => F.dotsAt(old, x), fresh) > F.miss(x => F.lineAt(line, x), fresh)) worse++;
  }
  assert.ok(worse > N * 0.75, `${worse} of ${N}`);
  const exact = [{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 5 }], l = F.leastSquares(exact);
  close(l.level, 1, 1e-12); close(l.rise, 2, 1e-12);
});

test('the sluices: A and B move together when seen, and B ignores A when A is set', () => {
  close(F.worksCorr(), 0.876, 0.001);
  const seen = F.channels('w', 4000);
  close(F.corr(seen), F.worksCorr(), 0.03);
  const low = F.channels('lo', 4000, 3), high = F.channels('hi', 4000, 7);
  close(F.meanB(low), 4, 0.08); close(F.meanB(high), 4, 0.08);
  const hi = seen.filter(r => r.a > 5), lo = seen.filter(r => r.a <= 5);
  assert.ok(F.meanB(hi) - F.meanB(lo) > 1.5, 'seen high A goes with high B');
});

test('the beam frame: columns are the images of the unit arrows', () => {
  for (const { M } of F.TARGETS) {
    assert.deepEqual(F.apply(M, [1, 0]), [M[0][0], M[1][0]]);
    assert.deepEqual(F.apply(M, [0, 1]), [M[0][1], M[1][1]]);
    assert.ok(M.flat().every(v => Number.isInteger(v) && Math.abs(v) <= 2));
    assert.notEqual(F.det(M), 0);
  }
  assert.deepEqual(F.apply([[2, 1], [0, 1]], [1, 2]), [4, 2]);          // the recall question
  assert.equal(F.det([[0, -1], [1, 0]]), 1); assert.equal(F.det([[-1, 0], [0, 1]]), -1); assert.equal(F.det([[1, -1], [1, 1]]), 2);
});

test('every site and find named in a layout exists, and points at a real lesson', () => {
  const rooms = Object.values(LAYOUTS).flatMap(L => [...Object.values(L.rooms || {}), ...(L.extras || [])]);
  const sites = rooms.map(r => r.site).filter(Boolean), finds = rooms.flatMap(r => r.finds || []);
  assert.deepEqual([...sites].sort(), SITES.map(s => s.id).sort());
  assert.deepEqual([...finds].sort(), FINDS.map(f => f.id).sort());
  for (const s of SITES) { assert.ok(findLesson(s.lesson), `${s.id}: ${s.lesson}`); assert.equal(typeof s.run, 'function'); }
  for (const f of FINDS) { assert.ok(f.title && f.where && f.source && f.text.length >= 2); assert.ok(!/!/.test(f.text.join(' ')), 'plain copy, no exclamation marks'); }
});

test('area stays unsigned through reversal, preserving maps and collapse', () => {
  for (const {M} of F.TARGETS) {
    const d = F.det(M);
    const text = F.areaReading(M);
    assert.ok(text.includes('multiplied by '+Math.abs(d)+'.'));
    assert.ok(text.includes(d<0?'reversed':'preserved'));
  }
  assert.match(F.areaReading([[2,1],[4,2]]),/zero area/);
});

test('the gauge scores both winning fits and ties at the stated tolerance', () => {
  assert.equal(F.gaugeResult(.8,1),0);
  assert.equal(F.gaugeResult(1,.8),1);
  assert.equal(F.gaugeResult(1.1,1),2);
  assert.equal(F.gaugeResult(.95,1),2);
  assert.equal(F.gaugeResult(1,1.1001),0);
  const q = SITES.find(s=>s.id==='sluices').apply;
  assert.equal(q.options[q.answer],'The effect cannot be determined');
});
