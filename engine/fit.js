// Model fitting: least squares, GLMs by iteratively reweighted least squares,
// general optimisation, and the quadratic approximation of a posterior (quap),
// the workhorse of Statistical Rethinking chapters 4 to 8.

import { crossprod, cholesky, cholSolve, inverse, matvec, zeros, design, dot } from './linalg.js';
import { logistic, log1pexp, lgamma } from './special.js';
import { RNG } from './rng.js';

// Ordinary least squares. X is a design matrix (rows of predictors, include the
// intercept column yourself, or use olsCols). Optional weights and ridge penalty.
export function ols(X, y, { weights, ridge = 0 } = {}) {
  const n = X.length, p = X[0].length;
  const { A, b } = crossprod(X, y, weights);
  if (ridge) for (let j = 0; j < p; j++) A[j][j] += ridge;
  const L = cholesky(A) || cholesky(A, 1e-10);
  if (!L) throw new Error('design matrix is rank deficient');
  const beta = cholSolve(L, b);
  const fitted = matvec(X, beta);
  const residuals = y.map((v, i) => v - fitted[i]);
  let rss = 0, tss = 0, my = 0, sw = 0;
  for (let i = 0; i < n; i++) { const w = weights ? weights[i] : 1; my += w * y[i]; sw += w; }
  my /= sw;
  for (let i = 0; i < n; i++) { const w = weights ? weights[i] : 1; rss += w * residuals[i] ** 2; tss += w * (y[i] - my) ** 2; }
  const sigma2 = rss / Math.max(1, n - p);
  const XtXinv = inverse(A);
  const cov = XtXinv.map(r => r.map(v => v * sigma2));
  return { beta, se: cov.map((r, i) => Math.sqrt(r[i])), cov, sigma: Math.sqrt(sigma2), r2: 1 - rss / tss, fitted, residuals, rss, n, p, predict: row => dot(row, beta) };
}

// Convenience: predictors given as columns; an intercept is added as beta[0].
export const olsCols = (cols, y, opts) => ols(design(cols, true), y, opts);

// Simple regression y = a + b x.
export function simpleRegression(x, y) {
  const f = olsCols([x], y);
  return { intercept: f.beta[0], slope: f.beta[1], seSlope: f.se[1], seIntercept: f.se[0], sigma: f.sigma, r2: f.r2, residuals: f.residuals, fitted: f.fitted };
}

// GLM by IRLS. family: 'binomial' (logit link; y in [0,1] or counts with `trials`)
// or 'poisson' (log link; optional `offset` on the log scale).
// `prior` = { mean: [...], sd: [...] } puts independent normal priors on the
// coefficients (a MAP fit); omit for maximum likelihood.
export function glm(X, y, { family = 'binomial', trials, offset, prior, maxIter = 60, tol = 1e-10 } = {}) {
  const n = X.length, p = X[0].length;
  let beta = new Array(p).fill(0);
  if (family === 'poisson') { const m = y.reduce((s, v) => s + v, 0) / n; beta[0] = Math.log(Math.max(m, 1e-8)) - (offset ? offset.reduce((s, v) => s + v, 0) / n : 0); }
  let cov = null, converged = false, iter = 0;
  for (; iter < maxIter; iter++) {
    const w = new Array(n), z = new Array(n);
    for (let i = 0; i < n; i++) {
      const eta = dot(X[i], beta) + (offset ? offset[i] : 0);
      if (family === 'binomial') {
        const m = trials ? trials[i] : 1, mu = logistic(eta);
        const v = Math.max(m * mu * (1 - mu), 1e-12);
        w[i] = v; z[i] = eta - (offset ? offset[i] : 0) + (y[i] - m * mu) / v;
      } else {
        const mu = Math.exp(Math.min(eta, 700));
        w[i] = Math.max(mu, 1e-12); z[i] = eta - (offset ? offset[i] : 0) + (y[i] - mu) / w[i];
      }
    }
    const { A, b } = crossprod(X, z, w);
    if (prior) for (let j = 0; j < p; j++) { const pr = 1 / prior.sd[j] ** 2; A[j][j] += pr; b[j] += pr * prior.mean[j]; }
    const L = cholesky(A) || cholesky(A, 1e-8);
    if (!L) throw new Error('GLM information matrix is singular (perfect separation or collinear predictors)');
    const next = cholSolve(L, b);
    let d = 0;
    for (let j = 0; j < p; j++) d = Math.max(d, Math.abs(next[j] - beta[j]));
    beta = next;
    cov = inverse(A);
    if (d < tol) { converged = true; iter++; break; }
  }
  const linear = X.map((r, i) => dot(r, beta) + (offset ? offset[i] : 0));
  const fitted = linear.map(e => (family === 'binomial' ? logistic(e) : Math.exp(e)));
  let loglik = 0;
  for (let i = 0; i < n; i++) {
    if (family === 'binomial') { const m = trials ? trials[i] : 1; loglik += y[i] * linear[i] - m * log1pexp(linear[i]) + (trials ? lgamma(m + 1) - lgamma(y[i] + 1) - lgamma(m - y[i] + 1) : 0); }
    else loglik += y[i] * linear[i] - fitted[i] - lgamma(y[i] + 1);
  }
  return { beta, se: cov.map((r, i) => Math.sqrt(r[i])), cov, fitted, linear, loglik, converged, iterations: iter, predict: row => { const e = dot(row, beta); return family === 'binomial' ? logistic(e) : Math.exp(e); } };
}
export const logisticRegression = (cols, y, opts = {}) => glm(design(cols, true), y, { ...opts, family: 'binomial' });
export const poissonRegression = (cols, y, opts = {}) => glm(design(cols, true), y, { ...opts, family: 'poisson' });

// ---- general optimisation ---------------------------------------------------
export function gradient(f, x, h = 1e-5) {
  const g = new Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const step = h * Math.max(1, Math.abs(x[i]));
    const a = x.slice(), b = x.slice();
    a[i] += step; b[i] -= step;
    g[i] = (f(a) - f(b)) / (2 * step);
  }
  return g;
}

export function hessian(f, x, h = 1e-4) {
  const n = x.length, H = zeros(n, n), f0 = f(x);
  const st = x.map(v => h * Math.max(1, Math.abs(v)));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let v;
      if (i === j) {
        const a = x.slice(), b = x.slice();
        a[i] += st[i]; b[i] -= st[i];
        v = (f(a) - 2 * f0 + f(b)) / (st[i] * st[i]);
      } else {
        const pp = x.slice(), pm = x.slice(), mp = x.slice(), mm = x.slice();
        pp[i] += st[i]; pp[j] += st[j]; pm[i] += st[i]; pm[j] -= st[j]; mp[i] -= st[i]; mp[j] += st[j]; mm[i] -= st[i]; mm[j] -= st[j];
        v = (f(pp) - f(pm) - f(mp) + f(mm)) / (4 * st[i] * st[j]);
      }
      H[i][j] = H[j][i] = v;
    }
  }
  return H;
}

// Minimise f by BFGS with a backtracking line search and numerical gradients.
export function minimize(f, x0, { maxIter = 500, tol = 1e-9, grad } = {}) {
  const n = x0.length, g = grad || (x => gradient(f, x));
  let x = x0.slice(), fx = f(x), gx = g(x);
  let H = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  let iter = 0;
  for (; iter < maxIter; iter++) {
    const d = matvec(H, gx).map(v => -v);
    let slope = dot(d, gx);
    if (!(slope < 0)) { H = H.map((r, i) => r.map((_, j) => (i === j ? 1 : 0))); for (let i = 0; i < n; i++) d[i] = -gx[i]; slope = -dot(gx, gx); }
    let t = 1, xn, fn;
    for (let ls = 0; ls < 60; ls++) {
      xn = x.map((v, i) => v + t * d[i]);
      fn = f(xn);
      if (Number.isFinite(fn) && fn <= fx + 1e-4 * t * slope) break;
      t *= 0.5;
    }
    if (!Number.isFinite(fn) || fn > fx) break;
    const gn = g(xn);
    const s = xn.map((v, i) => v - x[i]), yv = gn.map((v, i) => v - gx[i]);
    const sy = dot(s, yv);
    const done = Math.abs(fx - fn) < tol * (1 + Math.abs(fx)) && Math.max(...s.map(Math.abs)) < 1e-7 * (1 + Math.max(...x.map(Math.abs)));
    x = xn; fx = fn; gx = gn;
    if (done) { iter++; break; }
    if (sy > 1e-12) {
      const Hy = matvec(H, yv), yHy = dot(yv, Hy);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) H[i][j] += ((sy + yHy) * s[i] * s[j]) / (sy * sy) - (Hy[i] * s[j] + s[i] * Hy[j]) / sy;
    }
  }
  return { x, value: fx, iterations: iter, gradient: gx };
}

// Quadratic approximation: find the posterior mode and use the curvature there
// as a multivariate normal. logPost(theta) returns the log posterior (up to a constant).
export function quap(logPost, start, names) {
  const neg = t => { const v = -logPost(t); return Number.isFinite(v) ? v : 1e300; };
  let best = minimize(neg, start);
  const again = minimize(neg, best.x);          // a restart from the optimum sharpens it
  if (again.value < best.value) best = again;
  const mode = best.x;
  const H = hessian(neg, mode);
  let cov;
  try { cov = inverse(H); } catch { cov = H.map((r, i) => r.map((_, j) => (i === j ? NaN : 0))); }
  const se = cov.map((r, i) => Math.sqrt(Math.max(r[i], 0)));
  const L = cholesky(cov) || cholesky(cov, 1e-10);
  const nm = names || mode.map((_, i) => `theta${i}`);
  return {
    mode, cov, se, names: nm, logPost: -best.value,
    coef: Object.fromEntries(nm.map((k, i) => [k, mode[i]])),
    // draws as an array of objects keyed by parameter name
    sample(n = 4000, seed = 1) {
      const rng = seed instanceof RNG ? seed : new RNG(seed);
      return Array.from({ length: n }, () => { const v = rng.mvnormal(mode, L); return Object.fromEntries(nm.map((k, i) => [k, v[i]])); });
    },
    // 89% (by default) percentile interval of each marginal, from the normal approximation
    interval(prob = 0.89) {
      const z = { 0.89: 1.5982, 0.95: 1.96, 0.5: 0.6745, 0.97: 2.1701 }[prob] ?? 1.5982;
      return Object.fromEntries(nm.map((k, i) => [k, [mode[i] - z * se[i], mode[i] + z * se[i]]]));
    },
  };
}

// Common log densities for writing log posteriors by hand.
export const lp = {
  normal: (x, mu, sd) => (sd > 0 ? -0.5 * Math.log(2 * Math.PI) - Math.log(sd) - 0.5 * ((x - mu) / sd) ** 2 : -Infinity),
  exponential: (x, rate) => (x >= 0 ? Math.log(rate) - rate * x : -Infinity),
  uniform: (x, a, b) => (x >= a && x <= b ? -Math.log(b - a) : -Infinity),
  halfNormal: (x, sd) => (x >= 0 ? Math.log(2) - 0.5 * Math.log(2 * Math.PI) - Math.log(sd) - 0.5 * (x / sd) ** 2 : -Infinity),
  lognormal: (x, mu, sd) => (x > 0 ? -Math.log(x) - 0.5 * Math.log(2 * Math.PI) - Math.log(sd) - 0.5 * ((Math.log(x) - mu) / sd) ** 2 : -Infinity),
  beta: (x, a, b) => (x > 0 && x < 1 ? (a - 1) * Math.log(x) + (b - 1) * Math.log1p(-x) - (lgamma(a) + lgamma(b) - lgamma(a + b)) : -Infinity),
  binomial: (k, n, p) => (p > 0 && p < 1 ? lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log1p(-p) : p === 0 ? (k === 0 ? 0 : -Infinity) : k === n ? 0 : -Infinity),
  binomialLogit: (k, n, eta) => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + k * eta - n * log1pexp(eta),
  poisson: (k, lam) => (lam > 0 ? k * Math.log(lam) - lam - lgamma(k + 1) : -Infinity),
  poissonLog: (k, eta) => k * eta - Math.exp(eta) - lgamma(k + 1),
  studentT: (x, df, mu, s) => lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI) - Math.log(s) - ((df + 1) / 2) * Math.log1p(((x - mu) / s) ** 2 / df),
  gammaPoisson: (k, mu, phi) => lgamma(k + phi) - lgamma(k + 1) - lgamma(phi) + phi * Math.log(phi / (phi + mu)) + k * Math.log(mu / (phi + mu)),
  betaBinomial: (k, n, a, b) => lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1) + (lgamma(k + a) + lgamma(n - k + b) - lgamma(n + a + b)) - (lgamma(a) + lgamma(b) - lgamma(a + b)),
};
