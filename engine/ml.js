// Machine-learning building blocks for the Mathematics for Machine Learning track:
// PCA, multivariate Gaussians, Gaussian mixtures by EM, support vector machines,
// Bayesian linear regression and a tiny reverse-mode autodiff. Rows of X are
// observations throughout.

import { zeros, dot, matvec, matmul, transpose, sub, norm, cholesky, cholSolve, solve, eigSym, pinv } from './linalg.js';
import { RNG } from './rng.js';

const colMeans = X => X[0].map((_, j) => X.reduce((s, r) => s + r[j], 0) / X.length);
const pick = (M, rows, cols) => rows.map(i => cols.map(j => M[i][j]));

// Sample covariance matrix (n - 1 denominator).
export function covariance(X) {
  const n = X.length, d = X[0].length, mu = colMeans(X), C = zeros(d, d);
  for (const r of X) for (let i = 0; i < d; i++) { const a = r[i] - mu[i]; for (let j = i; j < d; j++) C[i][j] += a * (r[j] - mu[j]); }
  for (let i = 0; i < d; i++) for (let j = i; j < d; j++) C[j][i] = C[i][j] = C[i][j] / Math.max(1, n - 1);
  return C;
}

// Centre each column and divide by its standard deviation (n - 1 denominator).
// A constant column is centred and left unscaled (its sd is reported as 0).
export function standardise(X) {
  const n = X.length, mean = colMeans(X);
  const sd = mean.map((m, j) => Math.sqrt(X.reduce((s, r) => s + (r[j] - m) ** 2, 0) / Math.max(1, n - 1)));
  return { Z: X.map(r => r.map((v, j) => (v - mean[j]) / (sd[j] > 0 ? sd[j] : 1))), mean, sd };
}

// Principal component analysis through the eigendecomposition of the covariance.
// components[j] is the j-th unit direction (largest-magnitude entry positive),
// variances[j] its eigenvalue, explained[j] its share of the total variance, and
// scores[i][j] the coordinate of observation i on component j. reconstruct(q)
// maps the first q <= k scores back to the original space (an n x d matrix).
export function pca(X, k) {
  const d = X[0].length, mean = colMeans(X), kk = Math.min(k ?? d, d);
  const { values, vectors } = eigSym(covariance(X));
  const all = values.map(v => Math.max(v, 0)), total = all.reduce((s, v) => s + v, 0);
  const components = vectors.slice(0, kk), variances = all.slice(0, kk);
  const centred = X.map(r => sub(r, mean)), scores = centred.map(r => components.map(c => dot(r, c)));
  return {
    mean, components, variances, explained: variances.map(v => (total > 0 ? v / total : 0)), totalVariance: total, scores,
    reconstruct(q = kk) {
      const m = Math.min(q, kk);
      return scores.map(s => mean.map((mu, j) => { let v = mu; for (let c = 0; c < m; c++) v += s[c] * components[c][j]; return v; }));
    },
  };
}

// ---- multivariate normal ----------------------------------------------------
// Log density; -Infinity when Sigma is not positive definite.
export function mvnLogPdf(x, mu, Sigma) {
  const L = cholesky(Sigma), d = mu.length;
  if (!L) return -Infinity;
  let q = 0, ld = 0;
  const y = new Array(d);
  for (let i = 0; i < d; i++) { let s = x[i] - mu[i]; for (let k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; q += y[i] * y[i]; ld += Math.log(L[i][i]); }
  return -0.5 * d * Math.log(2 * Math.PI) - ld - 0.5 * q;
}
export const mvnPdf = (x, mu, Sigma) => Math.exp(mvnLogPdf(x, mu, Sigma));

export function gaussianMarginal(mu, Sigma, idx) {
  return { mu: idx.map(i => mu[i]), Sigma: pick(Sigma, idx, idx) };
}

// Distribution of the remaining coordinates (in their original order, listed in
// `idx`) given that coordinates idxGiven take valuesGiven.
export function gaussianConditional(mu, Sigma, idxGiven, valuesGiven) {
  const b = idxGiven, a = mu.map((_, i) => i).filter(i => !b.includes(i));
  const Sab = pick(Sigma, a, b), Sbb = pick(Sigma, b, b);
  const W = transpose(solve(Sbb, transpose(Sab)));                 // Sab inverse(Sbb)
  const diff = b.map((i, k) => valuesGiven[k] - mu[i]), shift = matvec(W, diff), corr = matmul(W, transpose(Sab));
  return { mu: a.map((i, k) => mu[i] + shift[k]), Sigma: pick(Sigma, a, a).map((r, i) => r.map((v, j) => v - corr[i][j])), idx: a };
}

// ---- Gaussian mixtures by EM --------------------------------------------------
// Data may be 1-D (an array of numbers) or d-D (an array of rows). Parameters come
// back in the matching shape: for 1-D data means are numbers and covs are variances;
// otherwise means are vectors and covs are d x d matrices.
const rows = X => (Array.isArray(X[0]) ? X : X.map(v => [v]));
const inP = p => ({ weights: p.weights, means: p.means.map(m => (Array.isArray(m) ? m : [m])), covs: p.covs.map(c => (Array.isArray(c) ? c : [[c]])) });
const outP = (p, flat) => (flat ? { weights: p.weights, means: p.means.map(m => m[0]), covs: p.covs.map(c => c[0][0]) } : p);

function eStep(R, p) {
  const K = p.weights.length, resp = [];
  let logLik = 0;
  for (const x of R) {
    const lp = p.weights.map((w, k) => Math.log(w) + mvnLogPdf(x, p.means[k], p.covs[k])), mx = Math.max(...lp);
    let s = 0;
    for (let k = 0; k < K; k++) s += Math.exp(lp[k] - mx);
    logLik += mx + Math.log(s);
    resp.push(lp.map(v => Math.exp(v - mx) / s));
  }
  return { resp, logLik };
}
function mStep(R, resp, reg) {
  const n = R.length, d = R[0].length, K = resp[0].length, weights = [], means = [], covs = [];
  for (let k = 0; k < K; k++) {
    let nk = 0;
    const mu = new Array(d).fill(0), C = zeros(d, d);
    for (let i = 0; i < n; i++) { nk += resp[i][k]; for (let j = 0; j < d; j++) mu[j] += resp[i][k] * R[i][j]; }
    nk = Math.max(nk, 1e-300);
    for (let j = 0; j < d; j++) mu[j] /= nk;
    for (let i = 0; i < n; i++) for (let a = 0; a < d; a++) { const ra = resp[i][k] * (R[i][a] - mu[a]); for (let b = a; b < d; b++) C[a][b] += ra * (R[i][b] - mu[b]); }
    for (let a = 0; a < d; a++) for (let b = a; b < d; b++) C[b][a] = C[a][b] = C[a][b] / nk + (a === b ? reg : 0);
    weights.push(nk / n); means.push(mu); covs.push(C);
  }
  return { weights, means, covs };
}

// E step: responsibilities resp[i][k] and the log-likelihood of the data under `params`.
export const gmmEStep = (X, params) => eStep(rows(X), inP(params));
// M step: new parameters from responsibilities. `reg` is added to the diagonal of
// every covariance (as in scikit-learn) so that a collapsing component stays valid.
export const gmmMStep = (X, resp, { reg = 1e-6 } = {}) => outP(mStep(rows(X), resp, reg), !Array.isArray(X[0]));

// EM for a K-component mixture. history[t] holds the parameters after t M steps
// (history[0] is the start) and logLik[t] their log-likelihood, so both have
// steps + 1 entries and logLik never decreases. Without `init` ({ weights, means,
// covs }) the start is seeded: K distinct data points as means, the overall
// covariance for every component and equal weights. With tol > 0 the loop stops
// early once the log-likelihood gain falls below tol.
export function gmmEM(X, K, { init, steps = 50, seed = 1, tol = 0, reg = 1e-6 } = {}) {
  const R = rows(X), flat = !Array.isArray(X[0]), n = R.length;
  let p;
  if (init) p = inP(init);
  else {
    const rng = seed instanceof RNG ? seed : new RNG(seed), perm = rng.permutation(n), C = covariance(R);
    C.forEach((r, i) => { r[i] += reg; });
    p = { weights: new Array(K).fill(1 / K), means: perm.slice(0, K).map(i => R[i].slice()), covs: Array.from({ length: K }, () => C.map(r => r.slice())) };
  }
  const history = [outP(p, flat)], logLik = [];
  let e = eStep(R, p);
  logLik.push(e.logLik);
  for (let t = 0; t < steps; t++) {
    p = mStep(R, e.resp, reg);
    e = eStep(R, p);
    history.push(outP(p, flat)); logLik.push(e.logLik);
    if (tol > 0 && logLik[t + 1] - logLik[t] < tol) break;
  }
  return { ...outP(p, flat), resp: e.resp, logLik, history };
}

// ---- support vector machines ---------------------------------------------------
export const kernels = {
  linear: (a, b) => dot(a, b),
  poly: (d = 2, c = 1) => (a, b) => Math.pow(dot(a, b) + c, d),
  rbf: (gamma = 1) => (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.exp(-gamma * s); },
};

// Soft-margin dual by SMO with the maximal violating pair (the working-set rule of
// LIBSVM), which is deterministic: maximise sum(alpha) - alpha'Q alpha / 2 subject
// to 0 <= alpha <= C and sum(alpha y) = 0, with Q_ij = y_i y_j K_ij.
function smo(K, y, C, steps, tol) {
  const n = y.length, alpha = new Array(n).fill(0), G = new Array(n).fill(-1);
  let iterations = 0, converged = false, hi = 0, lo = 0;
  for (; iterations < steps; iterations++) {
    let i = -1, j = -1;
    hi = -Infinity; lo = Infinity;
    for (let t = 0; t < n; t++) {
      const v = -y[t] * G[t];
      if ((y[t] > 0 ? alpha[t] < C : alpha[t] > 0) && v > hi) { hi = v; i = t; }
      if ((y[t] > 0 ? alpha[t] > 0 : alpha[t] < C) && v < lo) { lo = v; j = t; }
    }
    if (i < 0 || j < 0 || hi - lo < tol) { converged = true; break; }
    const curv = Math.max(K[i][i] + K[j][j] - 2 * K[i][j], 1e-12);
    const d = Math.min((hi - lo) / curv, y[i] > 0 ? C - alpha[i] : alpha[i], y[j] > 0 ? alpha[j] : C - alpha[j]);
    alpha[i] += y[i] * d; alpha[j] -= y[j] * d;
    for (let t = 0; t < n; t++) G[t] += y[t] * d * (K[t][i] - K[t][j]);
  }
  const eps = 1e-8 * (Number.isFinite(C) ? C : Math.max(...alpha, 1));
  let sb = 0, nb = 0;
  for (let t = 0; t < n; t++) {
    if (alpha[t] < eps) alpha[t] = 0;
    else if (Number.isFinite(C) && alpha[t] > C - eps) alpha[t] = C;
    else { sb += -y[t] * G[t]; nb++; }
  }
  const support = [];
  alpha.forEach((a, t) => { if (a > 0) support.push(t); });
  return { alphas: alpha, b: nb ? sb / nb : (hi + lo) / 2, support, iterations, converged };
}
const gram = (X, kernel) => { const n = X.length, K = zeros(n, n); for (let i = 0; i < n; i++) for (let j = i; j < n; j++) K[i][j] = K[j][i] = kernel(X[i], X[j]); return K; };

// Linear soft-margin SVM, y in {-1, +1}: minimise |w|^2 / 2 + C sum(hinge), with an
// unpenalised intercept b; the decision function is w.x + b. `margin` is 1 / |w|,
// the distance from the separating hyperplane to the margin lines. C: Infinity
// gives the hard margin on separable data. `seed` is accepted for symmetry but
// unused: the solver has no randomness. `steps` caps the SMO iterations.
export function svmLinear(X, y, { C = 1, steps = 100000, tol = 1e-8, seed } = {}) {
  const r = smo(gram(X, kernels.linear), y, C, steps, tol), w = X[0].map(() => 0);
  for (const i of r.support) for (let j = 0; j < w.length; j++) w[j] += r.alphas[i] * y[i] * X[i][j];
  const nw = norm(w);
  return { w, b: r.b, margin: nw > 0 ? 1 / nw : Infinity, support: r.support, alphas: r.alphas, decision: x => dot(w, x) + r.b, iterations: r.iterations, converged: r.converged };
}

// Kernel SVM. decision(x) = sum_i alphas[i] y[i] kernel(X[i], x) + b; classify by its sign.
export function svmKernel(X, y, { C = 1, kernel = kernels.rbf(1), steps = 100000, tol = 1e-8 } = {}) {
  const r = smo(gram(X, kernel), y, C, steps, tol);
  const decision = x => { let s = r.b; for (const i of r.support) s += r.alphas[i] * y[i] * kernel(X[i], x); return s; };
  return { alphas: r.alphas, b: r.b, support: r.support, decision, iterations: r.iterations, converged: r.converged };
}

// ---- linear regression: maximum likelihood, MAP and the full posterior ---------
// Polynomial features 1, x, ..., x^degree: a row for a number, a matrix for an array.
export function polyFeatures(x, degree) {
  const row = v => Array.from({ length: degree + 1 }, (_, j) => Math.pow(v, j));
  return Array.isArray(x) ? x.map(row) : row(x);
}

const normalEq = (Phi, y, ridge) => {
  const Pt = transpose(Phi), A = matmul(Pt, Phi), b = matvec(Pt, y);
  for (let j = 0; j < A.length; j++) A[j][j] += ridge;
  return { A, b };
};

export const mle = {
  // Maximum-likelihood mean and standard deviation (n denominator).
  gaussian(xs) {
    const n = xs.length, mu = xs.reduce((s, v) => s + v, 0) / n;
    return { mu, sigma: Math.sqrt(xs.reduce((s, v) => s + (v - mu) ** 2, 0) / n) };
  },
  // Least squares theta and the ML noise variance RSS / n. A rank-deficient Phi
  // gives the minimum-norm solution.
  linear(Phi, y) {
    const { A, b } = normalEq(Phi, y, 0), L = cholesky(A);
    const theta = L ? cholSolve(L, b) : matvec(pinv(Phi), y);
    const fit = matvec(Phi, theta);
    return { theta, sigma2: y.reduce((s, v, i) => s + (v - fit[i]) ** 2, 0) / y.length };
  },
};

// MAP estimate under a zero-mean Gaussian prior, i.e. ridge regression:
// theta = inverse(Phi'Phi + lambda I) Phi'y (every coefficient is penalised).
export function mapLinear(Phi, y, lambda) {
  const { A, b } = normalEq(Phi, y, lambda);
  return solve(A, b);
}

// Bayesian linear regression with prior theta ~ N(0, I / alpha) and noise precision
// beta. Posterior N(mean, cov); predict(phi) gives the predictive mean and variance
// of a new observation (noise 1 / beta plus `epistemic`, the parameter uncertainty).
export function bayesLinReg(Phi, y, { alpha = 1, beta = 1 } = {}) {
  const n = Phi.length, m = Phi[0].length, { A: G, b: Pty } = normalEq(Phi, y, 0);
  const A = G.map((r, i) => r.map((v, j) => beta * v + (i === j ? alpha : 0))), L = cholesky(A);
  const mean = cholSolve(L, Pty.map(v => beta * v));
  const cov = Array.from({ length: m }, (_, j) => cholSolve(L, Array.from({ length: m }, (_, i) => (i === j ? 1 : 0))));
  const fit = matvec(Phi, mean);
  let rss = 0, ld = 0;
  for (let i = 0; i < n; i++) rss += (y[i] - fit[i]) ** 2;
  for (let i = 0; i < m; i++) ld += 2 * Math.log(L[i][i]);
  const logEvidence = 0.5 * (m * Math.log(alpha) + n * Math.log(beta) - beta * rss - alpha * dot(mean, mean) - ld - n * Math.log(2 * Math.PI));
  return {
    mean, cov, logEvidence,
    predict(phi) { const e = dot(phi, matvec(cov, phi)); return { mean: dot(phi, mean), variance: 1 / beta + e, epistemic: e }; },
  };
}

// ---- reverse-mode automatic differentiation ---------------------------------------
// Build a scalar expression from ad.value leaves and the operations below (plain
// numbers are wrapped as constants), then ad.backward(out) fills .grad on every
// node with d out / d node. Each node is { op, value, grad, inputs, local } where
// local[i] is the partial derivative with respect to inputs[i].
const node = (op, value, inputs = [], local = [], extra) => ({ op, value, grad: 0, inputs, local, ...extra });
const lift = x => (typeof x === 'number' ? node('const', x) : x);
const un = (op, f, df) => a => { a = lift(a); const v = f(a.value); return node(op, v, [a], [df(a.value, v)]); };
const topo = out => {
  const seen = new Set(), order = [];
  const visit = nd => { if (seen.has(nd)) return; seen.add(nd); nd.inputs.forEach(visit); order.push(nd); };
  visit(out);
  return order;
};

export const ad = {
  value: (x, name) => node('value', x, [], [], name === undefined ? undefined : { name }),
  add: (a, b) => { a = lift(a); b = lift(b); return node('add', a.value + b.value, [a, b], [1, 1]); },
  sub: (a, b) => { a = lift(a); b = lift(b); return node('sub', a.value - b.value, [a, b], [1, -1]); },
  mul: (a, b) => { a = lift(a); b = lift(b); return node('mul', a.value * b.value, [a, b], [b.value, a.value]); },
  div: (a, b) => { a = lift(a); b = lift(b); return node('div', a.value / b.value, [a, b], [1 / b.value, -a.value / (b.value * b.value)]); },
  // a^p. A numeric exponent is kept as a parameter of the node (`param`) rather than
  // as an input; a node exponent is differentiated too (which needs a > 0).
  pow: (a, p) => {
    a = lift(a);
    if (typeof p === 'number') return node('pow', Math.pow(a.value, p), [a], [p === 0 ? 0 : p * Math.pow(a.value, p - 1)], { param: p });
    const v = Math.pow(a.value, p.value);
    return node('pow', v, [a, p], [p.value * Math.pow(a.value, p.value - 1), v * Math.log(a.value)]);
  },
  neg: un('neg', x => -x, () => -1),
  exp: un('exp', Math.exp, (x, v) => v),
  log: un('log', Math.log, x => 1 / x),
  sin: un('sin', Math.sin, x => Math.cos(x)),
  cos: un('cos', Math.cos, x => -Math.sin(x)),
  tanh: un('tanh', Math.tanh, (x, v) => 1 - v * v),
  sigmoid: un('sigmoid', x => 1 / (1 + Math.exp(-x)), (x, v) => v * (1 - v)),
  // Reverse sweep. Resets every grad in the graph of `out` first, so it can be called again.
  backward(out) {
    const order = topo(out);
    for (const nd of order) nd.grad = 0;
    out.grad = 1;
    for (let i = order.length - 1; i >= 0; i--) { const nd = order[i]; nd.inputs.forEach((inp, k) => { inp.grad += nd.grad * nd.local[k]; }); }
    return out;
  },
  // The computation graph as plain records in topological order (inputs before the
  // nodes that use them; the output is last). `inputs` are ids, i.e. positions in the list.
  trace(out) {
    const order = topo(out), id = new Map(order.map((nd, i) => [nd, i]));
    return order.map((nd, i) => ({ id: i, op: nd.op, value: nd.value, grad: nd.grad, inputs: nd.inputs.map(x => id.get(x)), ...(nd.name !== undefined ? { name: nd.name } : {}), ...(nd.param !== undefined ? { param: nd.param } : {}) }));
  },
  // Convenience: gradient of fn at the point x, where fn maps an array of nodes to a node.
  grad(fn, x) {
    const xs = x.map((v, i) => ad.value(v, `x${i}`));
    ad.backward(fn(xs));
    return xs.map(v => v.grad);
  },
};
