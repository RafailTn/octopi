// Bayesian building blocks: grid approximation, conjugate updates, and
// predictive accuracy measures (lppd, WAIC, importance-sampling LOO).

import { logSumExp } from './special.js';
import { RNG } from './rng.js';
import { mean, variance, quantile, sorted } from './summary.js';

// Grid approximation for one parameter. `prior` and `likelihood` are functions
// of the parameter value (not logs). Returns the normalised posterior on the grid.
export function grid({ lo = 0, hi = 1, n = 200, prior = () => 1, likelihood }) {
  const x = Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
  const pr = x.map(prior), lik = x.map(likelihood);
  const un = x.map((_, i) => pr[i] * lik[i]);
  const total = un.reduce((s, v) => s + v, 0);
  const post = un.map(v => (total > 0 ? v / total : 0));
  const prTotal = pr.reduce((s, v) => s + v, 0);
  const likMax = Math.max(...lik);
  return { x, prior: pr.map(v => v / prTotal), likelihood: lik.map(v => (likMax > 0 ? v / likMax : 0)), posterior: post, step: (hi - lo) / (n - 1) };
}

// Draw parameter values from a grid posterior.
export function sampleGrid(g, n = 10000, seed = 1) {
  const rng = seed instanceof RNG ? seed : new RNG(seed);
  const cdf = [];
  let acc = 0;
  for (const p of g.posterior) { acc += p; cdf.push(acc); }
  return Array.from({ length: n }, () => {
    const u = rng.uniform() * acc;
    let lo = 0, hi = cdf.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < u) lo = mid + 1; else hi = mid; }
    return g.x[lo];
  });
}

export const gridMean = g => g.x.reduce((s, x, i) => s + x * g.posterior[i], 0);
export const gridMode = g => g.x[g.posterior.indexOf(Math.max(...g.posterior))];

// Two-parameter grid: logPost(a, b) evaluated on a mesh; returns normalised probabilities.
export function grid2({ a: [alo, ahi, an = 60], b: [blo, bhi, bn = 60], logPost }) {
  const as = Array.from({ length: an }, (_, i) => alo + ((ahi - alo) * i) / (an - 1));
  const bs = Array.from({ length: bn }, (_, i) => blo + ((bhi - blo) * i) / (bn - 1));
  const lpz = as.map(a => bs.map(b => logPost(a, b)));
  const norm = logSumExp(lpz.flat());
  const p = lpz.map(r => r.map(v => Math.exp(v - norm)));
  return { a: as, b: bs, p, marginalA: p.map(r => r.reduce((s, v) => s + v, 0)), marginalB: bs.map((_, j) => p.reduce((s, r) => s + r[j], 0)) };
}

// Conjugate updates.
export const betaBinomialUpdate = (a, b, successes, failures) => ({ a: a + successes, b: b + failures });
export function normalNormalUpdate(priorMean, priorSd, dataMean, dataSd, n) {
  const pp = 1 / priorSd ** 2, dp = n / dataSd ** 2;
  return { mean: (pp * priorMean + dp * dataMean) / (pp + dp), sd: Math.sqrt(1 / (pp + dp)) };
}
export const gammaPoissonUpdate = (shape, rate, sumCounts, n) => ({ shape: shape + sumCounts, rate: rate + n });

// Predictive accuracy from a matrix of pointwise log-likelihoods:
// ll[s][i] = log p(y_i | draw s).
export function lppd(ll) {
  const S = ll.length, N = ll[0].length;
  const pointwise = [];
  for (let i = 0; i < N; i++) pointwise.push(logSumExp(ll.map(r => r[i])) - Math.log(S));
  return { lppd: pointwise.reduce((s, v) => s + v, 0), pointwise };
}

export function waic(ll) {
  const N = ll[0].length;
  const { pointwise } = lppd(ll);
  const penalty = [];
  for (let i = 0; i < N; i++) penalty.push(variance(ll.map(r => r[i])));
  const elpd = pointwise.map((v, i) => v - penalty[i]);
  const total = elpd.reduce((s, v) => s + v, 0);
  const pw = elpd.map(v => -2 * v);
  return { waic: -2 * total, elpd: total, pWaic: penalty.reduce((s, v) => s + v, 0), se: Math.sqrt(N * variance(pw)), pointwise: pw, penalty };
}

// Leave-one-out by plain importance sampling (weights 1 / p(y_i | draw)), with
// the largest weights truncated at sqrt(S) times the mean weight to tame the
// variance (truncated importance sampling, a simpler relative of PSIS).
export function isLoo(ll) {
  const S = ll.length, N = ll[0].length;
  const pointwise = [];
  for (let i = 0; i < N; i++) {
    const col = ll.map(r => r[i]);
    const lw = col.map(v => -v);
    const m = Math.max(...lw);
    let w = lw.map(v => Math.exp(v - m));
    const cap = Math.sqrt(S) * mean(w);
    w = w.map(v => Math.min(v, cap));
    const sw = w.reduce((s, v) => s + v, 0);
    let num = 0;
    for (let s = 0; s < S; s++) num += w[s] * Math.exp(col[s]);
    pointwise.push(Math.log(num / sw));
  }
  const total = pointwise.reduce((s, v) => s + v, 0);
  return { elpd: total, looic: -2 * total, pointwise };
}

// Compare models by an information criterion: differences from the best and Akaike-style weights.
export function compare(models) {
  const best = Math.min(...models.map(m => m.ic));
  const rel = models.map(m => Math.exp(-0.5 * (m.ic - best)));
  const tot = rel.reduce((s, v) => s + v, 0);
  return models.map((m, i) => ({ ...m, delta: m.ic - best, weight: rel[i] / tot })).sort((a, b) => a.ic - b.ic);
}

// Information-theory helpers (natural logs).
export const entropy = p => -p.reduce((s, v) => s + (v > 0 ? v * Math.log(v) : 0), 0);
export const klDivergence = (p, q) => p.reduce((s, v, i) => s + (v > 0 ? v * (Math.log(v) - Math.log(q[i])) : 0), 0);
export const logScore = (probs, outcomes) => outcomes.reduce((s, o, i) => s + Math.log(o ? probs[i] : 1 - probs[i]), 0);

// Summaries of posterior draws given as an array of objects (one key per parameter).
export function precis(draws, prob = 0.89) {
  const keys = Object.keys(draws[0]);
  return keys.map(k => {
    const xs = sorted(draws.map(d => d[k]));
    const a = (1 - prob) / 2;
    return { name: k, mean: mean(xs), sd: Math.sqrt(variance(xs)), lo: quantile(xs, a, true), hi: quantile(xs, 1 - a, true) };
  });
}
export const column = (draws, key) => draws.map(d => d[key]);
