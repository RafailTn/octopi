// Continuous optimisation for teaching: gradient descent with its whole path,
// stochastic gradient descent, line search, Newton's method, a two-variable
// Lagrangian solver and helpers for quadratics and convexity.

import { dot, norm, solve, matvec, cholesky } from './linalg.js';
import { gradient, hessian } from './fit.js';
import { RNG } from './rng.js';

const finite = v => v.every(Number.isFinite);

// Plain or momentum gradient descent. Never throws on divergence: the non-finite
// point is recorded, `diverged` is set and the loop stops. `tol` is on the norm of
// the gradient; pass tol: 0 to always take `steps` steps.
export function gradientDescent(f, x0, { grad, lr = 0.1, steps = 100, momentum = 0, tol = 1e-8 } = {}) {
  const g = grad || (x => gradient(f, x));
  let x = x0.slice(), v = x.map(() => 0), converged = false, diverged = false;
  const path = [x.slice()], values = [f(x)];
  for (let t = 0; t < steps; t++) {
    const gx = g(x);
    if (!finite(gx)) { diverged = true; break; }
    if (norm(gx) <= tol) { converged = true; break; }
    v = v.map((vi, i) => momentum * vi - lr * gx[i]);
    x = x.map((xi, i) => xi + v[i]);
    const fx = f(x);
    path.push(x.slice()); values.push(fx);
    if (!finite(x) || !Number.isFinite(fx)) { diverged = true; break; }
  }
  if (!converged && !diverged) { const gx = g(x); converged = finite(gx) && norm(gx) <= tol; }
  return { x, path, values, converged, diverged };
}

// Minibatch stochastic gradient descent on a sum of n terms. gradI(x, i) is the
// gradient of term i; each epoch visits a seeded random permutation in batches and
// steps along the batch average. `path` holds x0 and the point after every update.
export function sgd(gradI, n, x0, { lr = 0.01, epochs = 10, batch = 1, seed = 1 } = {}) {
  const rng = seed instanceof RNG ? seed : new RNG(seed);
  let x = x0.slice();
  const path = [x.slice()];
  outer: for (let e = 0; e < epochs; e++) {
    const perm = rng.permutation(n);
    for (let s = 0; s < n; s += batch) {
      const idx = perm.slice(s, s + batch), g = x.map(() => 0);
      for (const i of idx) { const gi = gradI(x, i); for (let j = 0; j < g.length; j++) g[j] += gi[j] / idx.length; }
      x = x.map((xi, j) => xi - lr * g[j]);
      path.push(x.slice());
      if (!finite(x)) break outer;
    }
  }
  return { x, path };
}

// Backtracking (Armijo) line search from x along direction d: shrink t until
// f(x + t d) <= f(x) + c t grad.d. `ok` is false (and t is 0) if d is not a descent
// direction or no such t was found.
export function lineSearch(f, x, d, { grad, t0 = 1, c = 1e-4, shrink = 0.5, maxIter = 60 } = {}) {
  const fx = f(x), slope = dot(grad ? grad(x) : gradient(f, x), d);
  if (!(slope < 0)) return { t: 0, x: x.slice(), value: fx, iterations: 0, ok: false };
  let t = t0, xn = x, fn = fx;
  for (let i = 0; i < maxIter; i++) {
    xn = x.map((v, j) => v + t * d[j]);
    fn = f(xn);
    if (Number.isFinite(fn) && fn <= fx + c * t * slope) return { t, x: xn, value: fn, iterations: i + 1, ok: true };
    t *= shrink;
  }
  return { t: 0, x: x.slice(), value: fx, iterations: maxIter, ok: false };
}

// Newton's method for a stationary point: x <- x - inverse(H) g. With damped: true
// each step is shortened by a backtracking line search (and falls back to the
// negative gradient when the Newton direction is not a descent direction).
// Gradient and Hessian are numerical unless supplied. Never throws.
export function newton(f, x0, { grad, hess, steps = 50, tol = 1e-10, damped = false } = {}) {
  const g = grad || (x => gradient(f, x)), H = hess || (x => hessian(f, x));
  let x = x0.slice(), converged = false;
  const path = [x.slice()], values = [f(x)];
  for (let t = 0; t < steps; t++) {
    const gx = g(x);
    if (!finite(gx)) break;
    if (norm(gx) <= tol) { converged = true; break; }
    let d;
    try { d = solve(H(x), gx).map(v => -v); } catch { break; }
    if (!finite(d)) break;
    if (damped) {
      if (!(dot(d, gx) < 0)) d = gx.map(v => -v);
      const ls = lineSearch(f, x, d, { grad: g });
      if (!ls.ok) break;
      x = ls.x;
    } else x = x.map((v, i) => v + d[i]);
    const fx = f(x);
    path.push(x.slice()); values.push(fx);
    if (!finite(x) || !Number.isFinite(fx)) break;
    if (norm(d) <= tol * (1 + norm(x))) { converged = true; break; }
  }
  return { x, path, values, converged };
}

// Minimise (or maximise) f(x, y) subject to g(x, y) = 0: Newton's method on the
// stationarity conditions of L = f + lambda g, i.e. grad f + lambda grad g = 0 and g = 0.
// f and g take one array [x, y]. start is [x, y] or [x, y, lambda]. Derivatives are
// numerical, so the answer is good to about 1e-6. Finds the stationary point nearest
// the start, which may be a constrained maximum.
export function lagrange2(f, g, start = [0, 0], { steps = 60, tol = 1e-9 } = {}) {
  const L = z => f([z[0], z[1]]) + z[2] * g([z[0], z[1]]);
  let z = [start[0], start[1], start[2] ?? 0], converged = false;
  for (let t = 0; t < steps; t++) {
    const F = gradient(L, z, 1e-6);
    if (!finite(F)) break;
    let d;
    try { d = solve(hessian(L, z), F); } catch { break; }
    if (!finite(d)) break;
    z = z.map((v, i) => v - d[i]);
    if (norm(d) <= tol * (1 + norm(z))) { converged = true; break; }
  }
  return { x: [z[0], z[1]], lambda: z[2], value: f([z[0], z[1]]), converged };
}

// Numeric check of convexity along the segment from a to b (points as arrays, or
// plain numbers for a one-variable f). On a grid of n + 1 points: `convex` says every
// second difference is non-negative (the chord inequality for all neighbouring
// triples); `chord` says the curve never rises above the straight line joining the
// endpoints; `maxGap` is the largest f - chord and `t` where it happens. A finite
// grid can only refute convexity, never prove it.
export function isConvexOnSegment(f, a, b, n = 50, tol = 1e-9) {
  const at = t => (Array.isArray(a) ? a.map((v, i) => v + t * (b[i] - v)) : a + t * (b - a));
  const ys = Array.from({ length: n + 1 }, (_, i) => f(at(i / n)));
  const sc = tol * (1 + Math.max(...ys.map(Math.abs)));
  let convex = true, maxGap = -Infinity, t = 0;
  for (let i = 0; i <= n; i++) {
    if (i > 0 && i < n && !(ys[i - 1] - 2 * ys[i] + ys[i + 1] >= -sc)) convex = false;
    const gap = ys[i] - ((1 - i / n) * ys[0] + (i / n) * ys[n]);
    if (gap > maxGap) { maxGap = gap; t = i / n; }
  }
  return { convex, chord: maxGap <= sc, maxGap, t };
}

// The quadratic f(x) = x'Ax / 2 - b'x + c. `min` is the minimiser (solution of
// A x = b) when A is symmetric positive definite and null otherwise; `minValue` likewise.
export function quadratic(A, b, c = 0) {
  const S = A.map((r, i) => r.map((v, j) => (v + A[j][i]) / 2));
  const f = x => 0.5 * dot(x, matvec(A, x)) - dot(b, x) + c;
  const sym = A.every((r, i) => r.every((v, j) => Math.abs(v - A[j][i]) <= 1e-12 * (1 + Math.abs(v))));
  const min = sym && cholesky(A) ? solve(A, b) : null;
  return { f, grad: x => matvec(S, x).map((v, i) => v - b[i]), hess: () => S.map(r => r.slice()), min, minValue: min ? f(min) : null };
}
