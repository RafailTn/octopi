// Classical tests and resampling: Fisher's exact test, multiple-testing
// corrections, permutation tests, bootstrap.

import { hypergeometric, normal, studentT } from './dist.js';
import { mean, sd, variance, quantile, sorted } from './summary.js';
import { RNG } from './rng.js';

// 2x2 table [[a, b], [c, d]]. Row 1 = the group of interest, column 1 = "hit".
// alternative: 'greater' (odds ratio > 1), 'less', or 'two-sided' (sum of all
// tables no more probable than the observed one, as scipy and R do).
export function fisherExact([[a, b], [c, d]], alternative = 'two-sided') {
  const N = a + b + c + d, K = a + c, n = a + b;
  const h = hypergeometric(N, K, n);
  const [lo, hi] = h.support();
  const oddsRatio = b * c === 0 ? (a * d === 0 ? NaN : Infinity) : (a * d) / (b * c);
  let p;
  if (alternative === 'greater') p = h.sf(a);
  else if (alternative === 'less') p = h.cdf(a);
  else {
    const pObs = h.pdf(a);
    p = 0;
    for (let k = lo; k <= hi; k++) { const pk = h.pdf(k); if (pk <= pObs * (1 + 1e-7)) p += pk; }
  }
  return { p: Math.min(1, p), oddsRatio, dist: h, support: [lo, hi] };
}

// Benjamini-Hochberg adjusted p-values (q-values), in the input order.
export function bh(pvals) {
  const n = pvals.length;
  if (n === 0) return [];
  const order = pvals.map((_, i) => i).sort((i, j) => pvals[i] - pvals[j]);
  const q = new Array(n);
  let running = Infinity;
  for (let r = n - 1; r >= 0; r--) {
    const v = (pvals[order[r]] * n) / (r + 1);
    running = Math.min(running, v);
    q[order[r]] = Math.min(1, Math.max(0, running));
  }
  return q;
}

export const bonferroni = pvals => pvals.map(p => Math.min(1, p * pvals.length));

export function holm(pvals) {
  const n = pvals.length;
  const order = pvals.map((_, i) => i).sort((i, j) => pvals[i] - pvals[j]);
  const out = new Array(n);
  let running = 0;
  for (let r = 0; r < n; r++) {
    running = Math.max(running, Math.min(1, (n - r) * pvals[order[r]]));
    out[order[r]] = running;
  }
  return out;
}

// Number of BH rejections at level q, and the rank threshold line.
export function bhRejections(pvals, q) {
  const s = sorted(pvals), m = s.length;
  let k = 0;
  for (let i = 0; i < m; i++) if (s[i] <= ((i + 1) / m) * q) k = i + 1;
  return { k, threshold: k ? s[k - 1] : 0 };
}

// Two-sample permutation test on a statistic (default: difference in means, x - y).
export function permutationTest(x, y, { stat = (a, b) => mean(a) - mean(b), reps = 5000, seed = 1, alternative = 'two-sided' } = {}) {
  const rng = new RNG(seed);
  const observed = stat(x, y);
  const pooled = [...x, ...y];
  const null_ = new Array(reps);
  let count = 0;
  for (let r = 0; r < reps; r++) {
    const s = rng.shuffle(pooled);
    const v = stat(s.slice(0, x.length), s.slice(x.length));
    null_[r] = v;
    if (alternative === 'greater' ? v >= observed : alternative === 'less' ? v <= observed : Math.abs(v) >= Math.abs(observed)) count++;
  }
  // add-one so a permutation p-value is never exactly zero
  return { observed, null: null_, p: (count + 1) / (reps + 1) };
}

export function bootstrap(x, { stat = mean, reps = 4000, seed = 1, prob = 0.95 } = {}) {
  const rng = new RNG(seed);
  const draws = new Array(reps);
  for (let r = 0; r < reps; r++) draws[r] = stat(rng.sample(x, x.length, true));
  const s = sorted(draws), a = (1 - prob) / 2;
  return { draws, ci: [quantile(s, a, true), quantile(s, 1 - a, true)], estimate: stat(x), se: sd(draws) };
}

// Welch two-sample t test.
export function tTest(x, y, alternative = 'two-sided') {
  const vx = variance(x) / x.length, vy = variance(y) / y.length;
  const t = (mean(x) - mean(y)) / Math.sqrt(vx + vy);
  const df = (vx + vy) ** 2 / (vx ** 2 / (x.length - 1) + vy ** 2 / (y.length - 1));
  const d = studentT(df);
  const p = alternative === 'greater' ? d.cdf(-t) : alternative === 'less' ? d.cdf(t) : 2 * d.cdf(-Math.abs(t));
  return { t, df, p };
}

// t-based confidence interval for a mean.
export function meanCI(x, prob = 0.95) {
  const m = mean(x), s = sd(x) / Math.sqrt(x.length);
  const q = studentT(x.length - 1).quantile(1 - (1 - prob) / 2);
  return [m - q * s, m + q * s];
}

// Power of a two-sided two-sample z test with n per group and standardised effect d.
export function powerTwoSample(d, n, alpha = 0.05) {
  const z = normal().quantile(1 - alpha / 2);
  const ncp = d * Math.sqrt(n / 2);
  return normal().cdf(ncp - z) + normal().cdf(-z - ncp);
}

export const zToP = (z, alternative = 'two-sided') => {
  const n = normal();
  return alternative === 'greater' ? n.cdf(-z) : alternative === 'less' ? n.cdf(z) : 2 * n.cdf(-Math.abs(z));
};
