import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as sp from '../../engine/special.js';
import * as D from '../../engine/dist.js';
import * as T from '../../engine/tests.js';
import * as S from '../../engine/summary.js';
import { RNG } from '../../engine/rng.js';

const G = JSON.parse(fs.readFileSync(new URL('../golden/core.json', import.meta.url)));
const close = (a, b, rel = 1e-9, abs = 1e-12, msg = '') =>
  assert.ok(Math.abs(a - b) <= abs + rel * Math.abs(b), `${msg} got ${a}, want ${b}`);

test('special functions match scipy', () => {
  for (const [x, v] of G.pnorm) close(sp.pnorm(x), v, 1e-12, 1e-300, `pnorm(${x})`);
  for (const [p, v] of G.qnorm) close(sp.qnorm(p), v, 1e-9, 1e-9, `qnorm(${p})`);
  for (const [x, v] of G.lgamma) close(sp.lgamma(x), v, 1e-12, 1e-12, `lgamma(${x})`);
  for (const [x, a, b, v] of G.ibeta) close(sp.ibeta(x, a, b), v, 1e-10, 1e-14, `ibeta(${x},${a},${b})`);
  for (const [a, x, v] of G.igamma) close(sp.igamma(a, x), v, 1e-10, 1e-14, `igamma(${a},${x})`);
});

test('distributions match scipy', () => {
  for (const [key, g] of Object.entries(G)) {
    const m = key.match(/^(\w+)\((.*)\)$/);
    if (!m || !D.families[m[1]]) continue;
    const d = D.families[m[1]](...m[2].split(',').map(Number));
    for (const [x, v] of g.pdf) close(d.pdf(x), v, 1e-9, 1e-13, `${key} pdf(${x})`);
    for (const [x, v] of g.cdf) close(d.cdf(x), v, 1e-9, 1e-12, `${key} cdf(${x})`);
    for (const [p, v] of g.q) close(d.quantile(p), v, 1e-7, 1e-7, `${key} q(${p})`);
    close(d.mean, g.mean, 1e-10, 1e-12, `${key} mean`);
    close(d.variance, g.var, 1e-10, 1e-12, `${key} var`);
  }
});

test('Fisher exact matches scipy', () => {
  for (const f of G.fisher) for (const alt of ['greater', 'less', 'two-sided'])
    close(T.fisherExact(f.table, alt).p, f[alt], 1e-9, 1e-14, `fisher ${JSON.stringify(f.table)} ${alt}`);
});

test('BH and Holm match statsmodels', () => {
  for (const g of G.bh) {
    T.bh(g.p).forEach((q, i) => close(q, g.q[i], 1e-12, 1e-15, 'bh'));
    T.holm(g.p).forEach((q, i) => close(q, g.holm[i], 1e-12, 1e-15, 'holm'));
  }
});

test('Welch t, CI, quantiles, correlations', () => {
  const w = G.welch, r = T.tTest(w.x, w.y);
  close(r.t, w.t, 1e-10); close(r.df, w.df, 1e-10); close(r.p, w.p, 1e-8);
  const ci = T.meanCI(w.x); close(ci[0], w.ci[0], 1e-7); close(ci[1], w.ci[1], 1e-7);
  for (const [p, v] of w.quantiles) close(S.quantile(w.x, p), v, 1e-12);
  close(S.sd(w.x), w.sd, 1e-12);
  close(S.cor(w.x, w.y.slice(0, 17)), w.pearson, 1e-10);
  close(S.spearman(w.x, w.y.slice(0, 17)), w.spearman, 1e-10);
});

test('samplers have the right moments', () => {
  const r = new RNG(11), N = 60000;
  const check = (name, draw, mean, variance) => {
    const xs = Array.from({ length: N }, draw);
    const se = Math.sqrt(variance / N);
    assert.ok(Math.abs(S.mean(xs) - mean) < 5 * se, `${name} mean ${S.mean(xs)} vs ${mean}`);
    assert.ok(Math.abs(S.variance(xs) - variance) < 0.06 * variance + 1e-9, `${name} var ${S.variance(xs)} vs ${variance}`);
  };
  check('normal', () => r.normal(2, 3), 2, 9);
  check('gamma', () => r.gamma(2.5, 1.5), 2.5 / 1.5, 2.5 / 2.25);
  check('gamma<1', () => r.gamma(0.4, 2), 0.2, 0.1);
  check('beta', () => r.beta(2, 5), 2 / 7, D.beta(2, 5).variance);
  check('binomial small', () => r.binomial(20, 0.3), 6, 4.2);
  check('binomial rare', () => r.binomial(400, 0.02), 8, 7.84);
  check('binomial large', () => r.binomial(5000, 0.4), 2000, 1200);
  check('binomial flip', () => r.binomial(900, 0.97), 873, 900 * 0.97 * 0.03);
  check('poisson small', () => r.poisson(4.2), 4.2, 4.2);
  check('poisson large', () => r.poisson(120), 120, 120);
  check('hypergeometric', () => r.hypergeometric(50, 20, 12), D.hypergeometric(50, 20, 12).mean, D.hypergeometric(50, 20, 12).variance);
  check('negBinomial', () => r.negBinomial(5, 2), 5, 5 + 25 / 2);
  check('studentT', () => r.studentT(8), 0, 8 / 6);
});

test('resampling behaves', () => {
  const r = new RNG(3);
  const x = Array.from({ length: 30 }, () => r.normal(1, 1)), y = Array.from({ length: 30 }, () => r.normal(0, 1));
  const perm = T.permutationTest(x, y, { reps: 4000, seed: 5 });
  assert.ok(Math.abs(perm.p - T.tTest(x, y).p) < 0.02);
  const b = T.bootstrap(x, { reps: 4000, seed: 5 });
  const ci = T.meanCI(x);
  assert.ok(Math.abs(b.ci[0] - ci[0]) < 0.12 && Math.abs(b.ci[1] - ci[1]) < 0.12);
  assert.deepEqual(new RNG(9).shuffle([1, 2, 3, 4, 5]), new RNG(9).shuffle([1, 2, 3, 4, 5]));
  const h = S.hpdi(Array.from({ length: 20000 }, () => r.normal()), 0.89);
  close(h[0], -1.598, 0.05); close(h[1], 1.598, 0.05);
});

test('HPDI counts both endpoints and rounds fractional draw counts up', () => {
  const x = [0, 1, 100, 200];
  assert.deepEqual(S.hpdi(x, 0.5), [0, 1]);
  assert.deepEqual(S.hpdi(x, 0.51), [0, 100]);
  assert.deepEqual(S.hpdi(x, 0.25), [0, 0]);
});

test('density boundaries have their limiting values', () => {
  for (const x of [0, 1]) assert.equal(D.beta(1, 1).logpdf(x), 0);
  close(D.beta(1, 3).logpdf(0), Math.log(3));
  close(D.beta(3, 1).logpdf(1), Math.log(3));
  for (const d of [D.poisson(0), D.negBinomial(0, 2)]) {
    assert.equal(d.pdf(0), 1);
    assert.equal(d.pdf(1), 0);
    assert.equal(d.cdf(0), 1);
    assert.equal(d.quantile(1), 0);
  }
});

test('count quantiles resolve small tails and extend beyond the plotting range', () => {
  const b = D.binomial(100, 0.5);
  assert.equal(b.quantile(1e-13), 15);
  assert.equal(b.quantile(1 - 1e-13), 85);
  assert.equal(D.binomial(19, 0.5).quantile(0.5), 9);
  close(b.cdf(0), 2 ** -100, 1e-12, 0);
  close(D.poisson(100).cdf(0), Math.exp(-100), 1e-12, 0);
  const nb = D.negBinomial(1, 0.01);
  assert.equal(nb.quantile(0.9999), 324);
  assert.ok(nb.cdf(323) < 0.9999 && nb.cdf(324) >= 0.9999);
  assert.equal(nb.quantile(1), Infinity);
});

test('extreme z scores retain nonzero tail probabilities', () => {
  const p = 2.257176811907685e-19;
  close(T.zToP(9), p, 1e-12, 0);
  close(T.zToP(9, 'greater'), p / 2, 1e-12, 0);
  close(T.zToP(-9, 'less'), p / 2, 1e-12, 0);
});
