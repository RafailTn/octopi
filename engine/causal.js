// Causal effect estimators and discovery helpers. Data are given as columns:
// t = treatment (0/1 unless stated), y = outcome, X = array of covariate columns.

import { ols, olsCols, glm, simpleRegression } from './fit.js';
import { design, dot } from './linalg.js';
import { mean, sd, variance, cor, covariance, standardize, ranks } from './summary.js';
import { pnorm, logistic } from './special.js';
import { RNG } from './rng.js';

const rowsOf = X => (X.length ? X[0].map((_, i) => X.map(c => c[i])) : []);

// ---- regression adjustment -----------------------------------------------------
// Coefficient of t in y ~ t + X (the effect estimate if X is a valid adjustment set and the model is right).
export function regressionAdjust(t, y, X = []) {
  const f = olsCols([t, ...X], y);
  return { effect: f.beta[1], se: f.se[1], fit: f };
}
export const naiveDifference = (t, y) => mean(y.filter((_, i) => t[i] === 1)) - mean(y.filter((_, i) => t[i] === 0));

// ---- propensity scores, matching, weighting ------------------------------------
export function propensity(t, X) {
  const f = glm(design(X, true), t, { family: 'binomial' });
  return { e: f.fitted, fit: f };
}

// Nearest-neighbour matching with replacement on the given columns (standardised)
// or on a single score. estimand: 'ATT' matches each treated unit to a control,
// 'ATC' the reverse, 'ATE' both.
export function matching(t, y, X, { estimand = 'ATT', k = 1 } = {}) {
  const Z = X.map(c => standardize(c)), n = t.length;
  const dist = (i, j) => { let s = 0; for (const c of Z) s += (c[i] - c[j]) ** 2; return s; };
  const treated = [], control = [];
  for (let i = 0; i < n; i++) (t[i] === 1 ? treated : control).push(i);
  const pairs = [];
  const impute = (i, pool) => {
    const near = pool.map(j => [dist(i, j), j]).sort((a, b) => a[0] - b[0]).slice(0, k);
    for (const [d, j] of near) pairs.push({ unit: i, match: j, distance: Math.sqrt(d) });
    return mean(near.map(([, j]) => y[j]));
  };
  const diffs = [];
  if (estimand !== 'ATC') for (const i of treated) diffs.push(y[i] - impute(i, control));
  if (estimand !== 'ATT') for (const i of control) diffs.push(impute(i, treated) - y[i]);
  return { effect: mean(diffs), pairs, n: diffs.length };
}

// Inverse probability weighting (normalised, i.e. the Hajek estimator). e = propensity scores.
export function ipw(t, y, e, { clip = 0 } = {}) {
  let a = 0, wa = 0, b = 0, wb = 0;
  const w = new Array(t.length);
  for (let i = 0; i < t.length; i++) {
    const ei = Math.min(1 - clip, Math.max(clip, e[i]));
    if (t[i] === 1) { w[i] = 1 / ei; a += w[i] * y[i]; wa += w[i]; } else { w[i] = 1 / (1 - ei); b += w[i] * y[i]; wb += w[i]; }
  }
  const sw = w.reduce((s, v) => s + v, 0), sw2 = w.reduce((s, v) => s + v * v, 0);
  return { effect: a / wa - b / wb, weights: w, effectiveN: (sw * sw) / sw2 };
}

// Standardised mean difference of a covariate between groups, optionally weighted (balance check).
export function smd(x, t, w) {
  const stat = g => { let s = 0, sw = 0; for (let i = 0; i < x.length; i++) if (t[i] === g) { const wi = w ? w[i] : 1; s += wi * x[i]; sw += wi; } return s / sw; };
  const v = g => variance(x.filter((_, i) => t[i] === g));
  return (stat(1) - stat(0)) / Math.sqrt((v(1) + v(0)) / 2);
}

// ---- outcome models and meta-learners ------------------------------------------
// Base learners: each returns a function row -> prediction.
export const learners = {
  linear: (rows, y) => { const f = ols(rows.map(r => [1, ...r]), y); return r => dot([1, ...r], f.beta); },
  quadratic: (rows, y) => { const ex = r => [1, ...r, ...r.map(v => v * v)]; const f = ols(rows.map(ex), y, { ridge: 1e-8 }); return r => dot(ex(r), f.beta); },
  knn: (k = 10) => (rows, y) => {
    const p = rows[0].length, mu = Array.from({ length: p }, (_, j) => mean(rows.map(r => r[j]))), s = Array.from({ length: p }, (_, j) => sd(rows.map(r => r[j])) || 1);
    const zr = rows.map(r => r.map((v, j) => (v - mu[j]) / s[j]));
    return r => { const z = r.map((v, j) => (v - mu[j]) / s[j]); const d = zr.map((q, i) => [q.reduce((a, v, j) => a + (v - z[j]) ** 2, 0), i]).sort((a, b) => a[0] - b[0]).slice(0, Math.min(k, rows.length)); return mean(d.map(([, i]) => y[i])); };
  },
  logistic: (rows, y) => { const f = glm(rows.map(r => [1, ...r]), y, { family: 'binomial', prior: { mean: new Array(rows[0].length + 1).fill(0), sd: new Array(rows[0].length + 1).fill(10) } }); return r => logistic(dot([1, ...r], f.beta)); },
};

// S-learner: one model with the treatment as a feature. Returns per-unit effect estimates.
export function sLearner(t, y, X, learner = learners.linear, interactions = true) {
  const rows = rowsOf(X);
  const feat = (r, ti) => (interactions ? [ti, ...r, ...r.map(v => v * ti)] : [ti, ...r]);
  const f = learner(rows.map((r, i) => feat(r, t[i])), y);
  const cate = rows.map(r => f(feat(r, 1)) - f(feat(r, 0)));
  return { cate, ate: mean(cate), predict: r => f(feat(r, 1)) - f(feat(r, 0)) };
}

// T-learner: separate models for treated and control.
export function tLearner(t, y, X, learner = learners.linear) {
  const rows = rowsOf(X);
  const i1 = [], i0 = [];
  t.forEach((v, i) => (v === 1 ? i1 : i0).push(i));
  const m1 = learner(i1.map(i => rows[i]), i1.map(i => y[i])), m0 = learner(i0.map(i => rows[i]), i0.map(i => y[i]));
  const cate = rows.map(r => m1(r) - m0(r));
  return { cate, ate: mean(cate), m1, m0, predict: r => m1(r) - m0(r) };
}

// X-learner: impute individual effects with the T-learner's models, model them, combine with the propensity.
export function xLearner(t, y, X, learner = learners.linear) {
  const rows = rowsOf(X), { m1, m0 } = tLearner(t, y, X, learner);
  const i1 = [], i0 = [];
  t.forEach((v, i) => (v === 1 ? i1 : i0).push(i));
  const d1 = i1.map(i => y[i] - m0(rows[i])), d0 = i0.map(i => m1(rows[i]) - y[i]);
  const tau1 = learner(i1.map(i => rows[i]), d1), tau0 = learner(i0.map(i => rows[i]), d0);
  const e = propensity(t, X).e;
  const cate = rows.map((r, i) => e[i] * tau0(r) + (1 - e[i]) * tau1(r));
  return { cate, ate: mean(cate), tau1, tau0 };
}

// Doubly robust (AIPW) estimate of the ATE. mu1/mu0 = outcome predictions under treatment and control, e = propensity.
export function aipw(t, y, mu1, mu0, e) {
  const phi = t.map((ti, i) => mu1[i] - mu0[i] + (ti * (y[i] - mu1[i])) / e[i] - ((1 - ti) * (y[i] - mu0[i])) / (1 - e[i]));
  return { effect: mean(phi), se: sd(phi) / Math.sqrt(phi.length), scores: phi };
}

// AIPW with the nuisance models fitted here. Pass `wrongOutcome` / `wrongPropensity` to deliberately misspecify one (teaching).
export function doublyRobust(t, y, X, { outcome = learners.linear, wrongOutcome = false, wrongPropensity = false } = {}) {
  const rows = rowsOf(X), n = t.length;
  let mu1, mu0, e;
  if (wrongOutcome) { const a = mean(y.filter((_, i) => t[i] === 1)), b = mean(y.filter((_, i) => t[i] === 0)); mu1 = new Array(n).fill(a); mu0 = new Array(n).fill(b); }
  else { const tl = tLearner(t, y, X, outcome); mu1 = rows.map(tl.m1); mu0 = rows.map(tl.m0); }
  e = wrongPropensity ? new Array(n).fill(mean(t)) : propensity(t, X).e;
  return { ...aipw(t, y, mu1, mu0, e), mu1, mu0, e };
}

// Double machine learning for a (possibly continuous) treatment in a partially linear model:
// residualise y and t on X with cross-fitting, then regress residual on residual.
export function dml(t, y, X, { learner = learners.quadratic, folds = 2, seed = 1, crossFit = true } = {}) {
  const rows = rowsOf(X), n = t.length;
  const assign = new Array(n);
  new RNG(seed).permutation(n).forEach((unit, pos) => { assign[unit] = pos % folds; });
  const ry = new Array(n), rt = new Array(n);
  for (let k = 0; k < folds; k++) {
    const train = [], test = [];
    for (let i = 0; i < n; i++) (assign[i] === k ? test : train).push(i);
    const fitOn = crossFit ? train : [...train, ...test];
    const my = learner(fitOn.map(i => rows[i]), fitOn.map(i => y[i])), mt = learner(fitOn.map(i => rows[i]), fitOn.map(i => t[i]));
    for (const i of test) { ry[i] = y[i] - my(rows[i]); rt[i] = t[i] - mt(rows[i]); }
  }
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += rt[i] * ry[i]; den += rt[i] * rt[i]; }
  const theta = num / den;
  let v = 0;
  for (let i = 0; i < n; i++) v += (rt[i] * (ry[i] - theta * rt[i])) ** 2;
  return { effect: theta, se: Math.sqrt(v) / den, residY: ry, residT: rt };
}

// Instrumental variables with one instrument: the Wald/2SLS estimate cov(z, y) / cov(z, x).
export function iv(z, x, y) {
  const first = simpleRegression(z, x), reduced = simpleRegression(z, y);
  const effect = reduced.slope / first.slope;
  const xhat = first.fitted, second = simpleRegression(xhat, y);
  const resid = y.map((v, i) => v - second.intercept - effect * x[i]);
  const sxx = xhat.reduce((s, v) => s + (v - mean(xhat)) ** 2, 0);
  const fStat = (first.slope / first.seSlope) ** 2;
  return { effect, se: Math.sqrt(variance(resid) / sxx), firstStage: first.slope, reducedForm: reduced.slope, fStat };
}

// Frontdoor estimate in a linear model: (effect of x on m) × (effect of m on y given x).
export function frontdoorLinear(x, m, y) {
  const a = simpleRegression(x, m).slope, b = olsCols([m, x], y).beta[1];
  return { effect: a * b, xToM: a, mToY: b };
}

// Synthetic control: non-negative donor weights summing to 1 that best reproduce the treated unit before treatment.
// donors[j] = time series of donor j, treated = series of the treated unit, pre = number of pre-treatment periods.
export function syntheticControl(treated, donors, pre, { iters = 4000 } = {}) {
  const J = donors.length;
  let w = new Array(J).fill(1 / J);
  const loss = ww => { let s = 0; for (let tt = 0; tt < pre; tt++) { let f = 0; for (let j = 0; j < J; j++) f += ww[j] * donors[j][tt]; s += (treated[tt] - f) ** 2; } return s / pre; };
  const project = v => { // Euclidean projection onto the simplex
    const u = v.slice().sort((a, b) => b - a); let css = 0, rho = 0, theta = 0;
    for (let i = 0; i < u.length; i++) { css += u[i]; const tcand = (css - 1) / (i + 1); if (u[i] - tcand > 0) { rho = i; theta = tcand; } }
    void rho; return v.map(x => Math.max(0, x - theta));
  };
  let scaleSq = 0;
  for (let j = 0; j < J; j++) for (let tt = 0; tt < pre; tt++) scaleSq += donors[j][tt] ** 2;
  const step = pre / (2 * scaleSq || 1);
  for (let it = 0; it < iters; it++) {
    const g = new Array(J).fill(0);
    for (let tt = 0; tt < pre; tt++) { let f = 0; for (let j = 0; j < J; j++) f += w[j] * donors[j][tt]; const r = f - treated[tt]; for (let j = 0; j < J; j++) g[j] += (2 * r * donors[j][tt]) / pre; }
    w = project(w.map((v, j) => v - step * g[j]));
  }
  const synthetic = treated.map((_, tt) => donors.reduce((s, d, j) => s + w[j] * d[tt], 0));
  const gap = treated.map((v, tt) => v - synthetic[tt]);
  return { weights: w, synthetic, gap, preRmse: Math.sqrt(loss(w)), effect: mean(gap.slice(pre)) };
}

// ---- conditional independence tests and discovery helpers -----------------------
// Partial correlation of x and y given the columns in Z (residual method).
export function partialCorrelation(x, y, Z = []) {
  if (!Z.length) return cor(x, y);
  const rx = olsCols(Z, x).residuals, ry = olsCols(Z, y).residuals;
  return cor(rx, ry);
}

// Fisher z test of zero partial correlation. Returns { r, z, p }.
export function fisherZ(x, y, Z = []) {
  const r = Math.max(-0.999999, Math.min(0.999999, partialCorrelation(x, y, Z)));
  const z = 0.5 * Math.log((1 + r) / (1 - r)) * Math.sqrt(x.length - Z.length - 3);
  return { r, z, p: 2 * pnorm(-Math.abs(z)) };
}

// An independence test for engine/dag.js pc(): data is { name: column }.
export const ciTest = (data, alpha = 0.01) => (x, y, Z) => fisherZ(data[x], data[y], Z.map(k => data[k])).p > alpha;

// A simple measure of dependence beyond correlation: distance-free, rank-based
// correlation between residual magnitude and the putative cause (used for
// additive-noise direction: in the true direction the residual is independent of the cause).
export function dependence(a, b) {
  const za = standardize(a), zb = standardize(b);
  const c1 = Math.abs(cor(za.map(v => v * v), zb)), c2 = Math.abs(cor(za, zb.map(v => v * v))), c3 = Math.abs(cor(za.map(v => v * v), zb.map(v => v * v))), c4 = Math.abs(cor(ranks(za), ranks(zb)));
  return Math.max(c1, c2, c3, c4);
}

// Additive noise model direction for a pair: fit y ~ f(x) and x ~ g(y) with a flexible
// polynomial, and prefer the direction whose residual depends less on the input.
export function anmDirection(x, y, degree = 3) {
  const poly = v => Array.from({ length: degree }, (_, d) => v.map(u => u ** (d + 1)));
  const zx = standardize(x), zy = standardize(y);
  const rxy = olsCols(poly(zx), zy).residuals, ryx = olsCols(poly(zy), zx).residuals;
  const forward = dependence(rxy, zx), backward = dependence(ryx, zy);
  return { forward, backward, direction: forward < backward ? 'x->y' : 'y->x' };
}

// Pairwise LiNGAM direction for a linear relation with non-Gaussian noise: regress
// each way and prefer the direction in which the residual is independent of the
// regressor. Dependence is measured with nonlinear (tanh) correlations, which are
// zero under independence and pick up the higher-order dependence that remains
// in the wrong direction. With Gaussian noise both directions look the same.
export function lingamDirection(x, y) {
  const zx = standardize(x), zy = standardize(y);
  const dep = (a, b) => { const r = simpleRegression(a, b).residuals, zr = standardize(r); return Math.abs(cor(a.map(Math.tanh), zr)) + Math.abs(cor(a, zr.map(Math.tanh))); };
  const forward = dep(zx, zy), backward = dep(zy, zx);
  return { forward, backward, direction: forward < backward ? 'x->y' : 'y->x' };
}

export function excessKurtosis(x) {
  const mu = mean(x), sigma = sd(x, 0);
  return mean(x.map(v => ((v - mu) / sigma) ** 4)) - 3;
}

// BIC of a linear-Gaussian DAG on data { name: column } (lower is better).
export function bicDag(g, data) {
  const n = data[g.nodes[0]].length;
  let ll = 0, k = 0;
  for (const node of g.nodes) {
    const ps = g.edges.filter(e => e[1] === node).map(e => e[0]);
    const res = ps.length ? olsCols(ps.map(p => data[p]), data[node]).residuals : data[node].map(v => v - mean(data[node]));
    const s2 = res.reduce((s, v) => s + v * v, 0) / n;
    ll += -0.5 * n * (Math.log(2 * Math.PI * s2) + 1);
    k += ps.length + 2;
  }
  return -2 * ll + k * Math.log(n);
}

// Uplift evaluation: sort units by predicted effect, and accumulate the observed
// treated-minus-control outcome difference (the Qini-style cumulative gain curve).
export function upliftCurve(score, t, y, points = 20) {
  const order = score.map((_, i) => i).sort((a, b) => score[b] - score[a]), n = order.length, out = [{ frac: 0, gain: 0 }];
  for (let k = 1; k <= points; k++) {
    const top = order.slice(0, Math.round((k / points) * n));
    const yt = top.filter(i => t[i] === 1).map(i => y[i]), yc = top.filter(i => t[i] === 0).map(i => y[i]);
    out.push({ frac: k / points, gain: yt.length && yc.length ? (mean(yt) - mean(yc)) * top.length : 0 });
  }
  return out;
}

// A depth-limited regression tree on effect heterogeneity: at each split, choose the
// covariate threshold that maximises the difference in estimated treatment effect
// between the two sides (a simple causal tree). `honest` estimates leaf effects on a held-out half.
export function causalTree(t, y, X, { depth = 2, minLeaf = 30, honest = true, seed = 1, names } = {}) {
  const rows = rowsOf(X), n = t.length;
  const perm = new RNG(seed).permutation(n);
  const build = honest ? perm.slice(0, Math.floor(n / 2)) : perm, est = honest ? perm.slice(Math.floor(n / 2)) : perm;
  const eff = ids => { const a = ids.filter(i => t[i] === 1).map(i => y[i]), b = ids.filter(i => t[i] === 0).map(i => y[i]); return a.length && b.length ? mean(a) - mean(b) : NaN; };
  const ok = ids => ids.filter(i => t[i] === 1).length >= minLeaf / 2 && ids.filter(i => t[i] === 0).length >= minLeaf / 2;
  const grow = (bIds, eIds, d) => {
    const node = { effect: eff(eIds), n: eIds.length };
    if (d === 0) return node;
    let best = null;
    for (let j = 0; j < X.length; j++) {
      const vals = bIds.map(i => rows[i][j]).sort((a, b) => a - b);
      for (let q = 1; q < 10; q++) {
        const cut = vals[Math.floor((q / 10) * vals.length)];
        const L = bIds.filter(i => rows[i][j] <= cut), R = bIds.filter(i => rows[i][j] > cut);
        if (!ok(L) || !ok(R)) continue;
        const score = (L.length * R.length) / bIds.length ** 2 * (eff(L) - eff(R)) ** 2;
        if (!best || score > best.score) best = { score, j, cut };
      }
    }
    if (!best) return node;
    const side = (ids, left) => ids.filter(i => (rows[i][best.j] <= best.cut) === left);
    return { ...node, feature: names ? names[best.j] : best.j, cut: best.cut, left: grow(side(bIds, true), side(eIds, true), d - 1), right: grow(side(bIds, false), side(eIds, false), d - 1) };
  };
  const tree = grow(build, est, depth);
  const predict = r => { let nd = tree; while (nd.left) nd = r[typeof nd.feature === 'number' ? nd.feature : names.indexOf(nd.feature)] <= nd.cut ? nd.left : nd.right; return nd.effect; };
  return { tree, predict, cate: rows.map(predict) };
}

export { covariance };
