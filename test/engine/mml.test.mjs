import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { E } from '../../engine/index.js';

const G = JSON.parse(readFileSync(new URL('../golden/mml.json', import.meta.url)));
const LA = E.linalg, O = E.optim, ML = E.ml;
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), `${msg ?? ''} got ${a}, want ${b}`);
const closeAll = (a, b, tol, msg) => { assert.equal(a.length, b.length, `${msg} length`); a.forEach((v, i) => close(v, b[i], tol, `${msg}[${i}]`)); };
const closeMat = (A, B, tol, msg) => { assert.equal(A.length, B.length, `${msg} rows`); A.forEach((r, i) => closeAll(r, B[i], tol, `${msg}[${i}]`)); };
const T = LA.transpose;
const isOrthonormalCols = (Q, msg) => closeMat(LA.matmul(T(Q), Q), LA.eye(Q[0].length), 1e-11, `${msg} Q'Q`);
const upToSign = (v, w, tol, msg) => { const s = LA.dot(v, w) < 0 ? -1 : 1; closeAll(v, w.map(x => x * s), tol, msg); };
const recon = ({ U, S, V }) => LA.matmul(U.map(r => r.map((v, j) => v * S[j])), T(V));

test('det, rank, norms, null space and pseudo-inverse match numpy', () => {
  for (const [name, g] of Object.entries(G.mats)) {
    if (g.det !== null) close(LA.det(g.A), g.det, 1e-10, `${name} det`);
    assert.equal(LA.rank(g.A), g.rank, `${name} rank`);
    assert.equal(LA.rref(g.A).pivots.length, g.rank, `${name} rref rank`);
    close(LA.frobenius(g.A), g.fro, 1e-12, `${name} fro`); close(LA.spectralNorm(g.A), g.spec, 1e-11, `${name} spec`);
    const N = LA.nullSpace(g.A);
    assert.equal(N.length, g.nullity, `${name} nullity`);
    for (const v of N) assert.ok(LA.norm(LA.matvec(g.A, v)) < 1e-9 * (1 + LA.norm(v)), `${name} A n = 0`);
    assert.equal(LA.rank(T(LA.columnSpace(g.A))), g.rank, `${name} column space`);
    closeMat(LA.pinv(g.A), g.pinv, 1e-8, `${name} pinv`);
  }
});

test('SVD: singular values match numpy, U and V orthonormal, A = U S V\', deterministic signs', () => {
  for (const [name, g] of Object.entries(G.mats)) {
    const s = LA.svd(g.A), k = Math.min(g.A.length, g.A[0].length);
    assert.equal(s.S.length, k); assert.equal(s.U.length, g.A.length); assert.equal(s.U[0].length, k); assert.equal(s.V.length, g.A[0].length); assert.equal(s.V[0].length, k);
    s.S.forEach((v, i) => assert.ok(Math.abs(v - g.S[i]) <= 1e-11 * g.S[0], `${name} S[${i}] got ${v}, want ${g.S[i]}`));
    for (let i = 1; i < k; i++) assert.ok(s.S[i] <= s.S[i - 1], `${name} descending`);
    isOrthonormalCols(s.U, `${name} U`); isOrthonormalCols(s.V, `${name} V`);
    closeMat(recon(s), g.A, 1e-11, `${name} USV'`);
    for (let j = 0; j < k; j++) { const col = s.V.map(r => r[j]), m = Math.max(...col.map(Math.abs)); assert.ok(col.find(x => Math.abs(x) >= m * (1 - 1e-9)) > 0, `${name} sign of V[:, ${j}]`); }
    assert.deepEqual(LA.svd(g.A), s, `${name} repeatable`);
  }
  // Eckart-Young: the rank-k error is the root sum of squares of the dropped singular values
  const g = G.mats.big12, err = LA.frobenius(g.A.map((r, i) => LA.sub(r, LA.lowRank(g.A, 4)[i])));
  close(err, Math.sqrt(g.S.slice(4).reduce((a, v) => a + v * v, 0)), 1e-10, 'low-rank error');
  assert.equal(LA.rank(LA.lowRank(g.A, 4)), 4);
});

test('eigSym matches numpy eigh; A v = lambda v; repeated eigenvalues', () => {
  for (const [name, g] of Object.entries(G.sym)) {
    const e = LA.eigSym(g.A);
    closeAll(e.values, g.values, 1e-11, `${name} values`);
    isOrthonormalCols(T(e.vectors), `${name} vectors`);
    e.vectors.forEach((v, k) => {
      closeAll(LA.matvec(g.A, v), v.map(x => x * e.values[k]), 1e-10, `${name} Av = lv [${k}]`);
      const m = Math.max(...v.map(Math.abs));
      assert.ok(v.find(x => Math.abs(x) >= m * (1 - 1e-9)) > 0, `${name} sign`);
    });
    if (name !== 'repeated4') e.vectors.forEach((v, k) => upToSign(v, g.vectors[k], 1e-8, `${name} vector ${k}`));
  }
  // the eigenspace of the repeated value is the same plane as numpy's
  const g = G.sym.repeated4, e = LA.eigSym(g.A), P = LA.projectionMatrix(e.vectors.slice(0, 2));
  closeMat(P, LA.projectionMatrix(g.vectors.slice(0, 2)), 1e-9, 'repeated eigenspace');
  const I3 = LA.eigSym([[2, 0, 0], [0, 2, 0], [0, 0, 2]]);
  assert.deepEqual(I3.values, [2, 2, 2]); assert.deepEqual(I3.vectors, LA.eye(3));
});

test('eig2 matches numpy on real, complex, defective and scalar matrices', () => {
  for (const g of G.eig2) {
    const e = LA.eig2(g.A);
    closeAll(e.values.map(v => v.re), g.re, 1e-12, 're'); closeAll(e.values.map(v => v.im), g.im, 1e-12, 'im');
    assert.equal(e.real, g.im.every(v => v === 0));
    if (e.real) e.vectors.forEach((v, k) => { close(LA.norm(v), 1, 1e-12, 'unit'); closeAll(LA.matvec(g.A, v), v.map(x => x * e.values[k].re), 1e-11, 'Av = lv'); });
    else assert.deepEqual(e.vectors, [null, null]);
  }
  const shear = LA.eig2([[2, 1], [0, 2]]);
  assert.deepEqual(shear.values, [{ re: 2, im: 0 }, { re: 2, im: 0 }]); assert.deepEqual(shear.vectors, [[1, 0], null]);
  assert.deepEqual(LA.eig2([[3, 0], [0, 3]]).vectors, [[1, 0], [0, 1]]);
  const rot = LA.eig2(LA.rotation2(Math.PI / 3));
  assert.equal(rot.real, false); close(rot.values[0].re, 0.5, 1e-12); close(rot.values[0].im, Math.sqrt(3) / 2, 1e-12); close(rot.values[1].im, -Math.sqrt(3) / 2, 1e-12);
});

test('QR matches numpy (diag R >= 0), Q orthonormal, also wide and rank-deficient', () => {
  const g = G.qr, f = LA.qr(g.A);
  closeMat(f.Q, g.Q, 1e-11, 'Q'); closeMat(f.R, g.R, 1e-11, 'R');
  for (const [name, m] of Object.entries(G.mats)) {
    const { Q, R } = LA.qr(m.A), k = Math.min(m.A.length, m.A[0].length);
    assert.equal(Q[0].length, k); assert.equal(R.length, k);
    isOrthonormalCols(Q, `${name} Q`);
    closeMat(LA.matmul(Q, R), m.A, 1e-11, `${name} QR`);
    for (let i = 0; i < k; i++) { assert.ok(R[i][i] >= 0, `${name} diag`); for (let j = 0; j < i; j++) assert.equal(R[i][j], 0, `${name} upper`); }
  }
});

test('rref, Gram-Schmidt, projections, change of basis and small helpers', () => {
  const r = LA.rref([[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
  closeMat(r.R, [[1, 0, -1], [0, 1, 2], [0, 0, 0]], 1e-12, 'rref'); assert.deepEqual(r.pivots, [0, 1]);
  closeAll(LA.nullSpace([[1, 2, 3], [4, 5, 6], [7, 8, 9]])[0], [1, -2, 1], 1e-12, 'null vector');
  assert.deepEqual(LA.rref([[0, 0, 2], [0, 0, 4]]), { R: [[0, 0, 1], [0, 0, 0]], pivots: [2] });
  assert.deepEqual(LA.columnSpace([[1, 2, 0], [2, 4, 1]]), [[1, 2], [0, 1]]);
  assert.deepEqual(LA.nullSpace(LA.eye(3)), []);

  const Q = LA.gramSchmidt([[1, 1, 0], [2, 2, 0], [1, 0, 1], [0, 0, 0], [0, 1, -1], [3, 1, 4]]);
  assert.equal(Q.length, 3); isOrthonormalCols(T(Q), 'gram-schmidt');
  closeAll(Q[0], [Math.SQRT1_2, Math.SQRT1_2, 0], 1e-12, 'first direction kept');

  const g = G.project, p = LA.project(g.b, g.basis);
  closeAll(p.p, g.p, 1e-10, 'p'); closeAll(p.coords, g.coords, 1e-10, 'coords');
  for (const v of g.basis) close(LA.dot(p.residual, v), 0, 1e-10, 'residual orthogonal');
  const P = LA.projectionMatrix(g.basis);
  closeMat(P, g.P, 1e-10, 'P'); closeMat(LA.matmul(P, P), P, 1e-10, 'idempotent');
  // a dependent basis still projects onto the same span
  closeAll(LA.project(g.b, [...g.basis, LA.add(g.basis[0], g.basis[1])]).p, g.p, 1e-9, 'dependent basis');
  closeAll(LA.project([3, 4], [[1, 0]]).p, [3, 0], 1e-12, 'onto axis');

  const A = [[2, 1], [1, 2]], e = LA.eigSym(A);
  closeMat(LA.changeOfBasis(A, T(e.vectors)), [[3, 0], [0, 1]], 1e-12, 'diagonalised');
  closeMat(LA.matmul(LA.rotation2(0.3), LA.rotation2(-0.3)), LA.eye(2), 1e-12, 'rotation');
  close(LA.angle([1, 0], [0, 2]), Math.PI / 2, 1e-12); close(LA.angle([1, 1], [2, 2]), 0, 1e-7); close(LA.angle([1, 0], [-3, 0]), Math.PI, 1e-12);
  assert.deepEqual(LA.outer([1, 2], [3, 4, 5]), [[3, 4, 5], [6, 8, 10]]);
  assert.equal(LA.pnorm([3, -4], 1), 7); assert.equal(LA.pnorm([3, -4], 2), 5); assert.equal(LA.pnorm([3, -4], Infinity), 4); close(LA.pnorm([1, 1], 3), 2 ** (1 / 3), 1e-12);
  assert.equal(LA.isPosDef([[2, 1], [1, 2]]), true); assert.equal(LA.isPosDef([[1, 2], [2, 1]]), false);
  assert.equal(LA.isPosDef([[1, 0], [0, 0]]), false); assert.equal(LA.isPosDef([[2, 1], [0, 2]]), false);
});

test('edge cases: zero matrix, 1 x 1, singular', () => {
  const Z = LA.zeros(3, 2), s = LA.svd(Z);
  assert.deepEqual(s.S, [0, 0]); isOrthonormalCols(s.U, 'zero U'); isOrthonormalCols(s.V, 'zero V');
  assert.equal(LA.rank(Z), 0); assert.equal(LA.det(LA.zeros(3, 3)), 0); assert.equal(LA.nullSpace(Z).length, 2); assert.deepEqual(LA.columnSpace(Z), []);
  assert.deepEqual(LA.eigSym(LA.zeros(2, 2)), { values: [0, 0], vectors: [[1, 0], [0, 1]] });
  assert.deepEqual(LA.pinv(Z), LA.zeros(2, 3)); assert.equal(LA.spectralNorm(Z), 0);
  const zq = LA.qr(Z); isOrthonormalCols(zq.Q, 'zero Q'); assert.deepEqual(zq.R, LA.zeros(2, 2));
  assert.deepEqual(LA.svd([[-3]]), { U: [[-1]], S: [3], V: [[1]] });
  assert.deepEqual(LA.eigSym([[-3]]), { values: [-3], vectors: [[1]] });
  assert.deepEqual(LA.qr([[-3]]), { Q: [[-1]], R: [[3]] });
  assert.equal(LA.det([[-3]]), -3); assert.equal(LA.rank([[5]]), 1); assert.deepEqual(LA.rref([[5]]), { R: [[1]], pivots: [0] });
  assert.equal(LA.det([[1, 2], [2, 4]]), 0); assert.equal(LA.rank([[1, 2], [2, 4]]), 1);
  const sing = LA.svd([[1, 2], [2, 4]]);
  close(sing.S[0], 5, 1e-12); assert.ok(sing.S[1] < 1e-14); isOrthonormalCols(sing.U, 'singular U'); closeMat(recon(sing), [[1, 2], [2, 4]], 1e-12, 'singular recon');
  // existing exports unchanged in behaviour
  assert.throws(() => LA.solve([[1, 2], [2, 4]].map(r => r.map(() => 0)), [1, 1]), /singular/);
});

test('gradient descent, momentum, divergence, SGD', () => {
  const A = [[3, 1], [1, 2]], b = [1, -1], q = O.quadratic(A, b, 0.5);
  closeAll(q.min, LA.solve(A, b), 1e-12, 'min'); close(q.f(q.min), q.minValue, 1e-12);
  closeAll(q.grad([0.3, -0.2]), E.fit.gradient(q.f, [0.3, -0.2]), 1e-7, 'grad'); assert.deepEqual(q.hess(), A);
  assert.equal(O.quadratic([[1, 0], [0, -1]], [0, 0]).min, null);
  const gd = O.gradientDescent(q.f, [4, 4], { grad: q.grad, lr: 0.3, steps: 500 });
  assert.ok(gd.converged); closeAll(gd.x, q.min, 1e-7, 'gd'); assert.equal(gd.path.length, gd.values.length); assert.deepEqual(gd.path[0], [4, 4]);
  for (let i = 1; i < gd.values.length; i++) assert.ok(gd.values[i] <= gd.values[i - 1] + 1e-12, 'monotone');
  const num = O.gradientDescent(q.f, [4, 4], { lr: 0.3, steps: 500, tol: 1e-6 });
  assert.ok(num.converged); closeAll(num.x, q.min, 1e-5, 'gd numerical gradient');
  const mom = O.gradientDescent(q.f, [4, 4], { grad: q.grad, lr: 0.1, momentum: 0.8, steps: 2000 });
  assert.ok(mom.converged); closeAll(mom.x, q.min, 1e-7, 'momentum');
  const fixed = O.gradientDescent(q.f, [4, 4], { grad: q.grad, lr: 0.3, steps: 7, tol: 0 });
  assert.equal(fixed.path.length, 8);
  let div;
  assert.doesNotThrow(() => { div = O.gradientDescent(x => x[0] ** 4, [3], { lr: 5, steps: 200 }); });
  assert.equal(div.converged, false); assert.equal(div.diverged, true); assert.ok(div.path.length < 200); assert.ok(!Number.isFinite(div.values.at(-1)));
  assert.doesNotThrow(() => O.gradientDescent(q.f, [1, 1], { grad: q.grad, lr: 10, steps: 5000 }));

  // least squares as a sum of n terms
  const rng = new E.RNG(5), xs = Array.from({ length: 80 }, () => rng.normal()), ys = xs.map(x => 1 + 2 * x + rng.normal(0, 0.1));
  const gi = (t, i) => { const r = t[0] + t[1] * xs[i] - ys[i]; return [r, r * xs[i]]; };
  const s1 = O.sgd(gi, 80, [0, 0], { lr: 0.05, epochs: 40, batch: 8, seed: 3 }), s2 = O.sgd(gi, 80, [0, 0], { lr: 0.05, epochs: 40, batch: 8, seed: 3 });
  assert.deepEqual(s1, s2); assert.equal(s1.path.length, 1 + 40 * 10);
  const ols = E.fit.simpleRegression(xs, ys);
  close(s1.x[0], ols.intercept, 0.02, 'sgd intercept'); close(s1.x[1], ols.slope, 0.02, 'sgd slope');
  assert.notDeepEqual(O.sgd(gi, 80, [0, 0], { lr: 0.05, epochs: 1, seed: 4 }).path[1], O.sgd(gi, 80, [0, 0], { lr: 0.05, epochs: 1, seed: 3 }).path[1]);
  assert.doesNotThrow(() => O.sgd(gi, 80, [0, 0], { lr: 50, epochs: 200 }));
});

test('line search, Newton, Lagrange multipliers, convexity check', () => {
  const rosen = ([x, y]) => (1 - x) ** 2 + 100 * (y - x * x) ** 2;
  const g = E.fit.gradient(rosen, [-1, 1]), ls = O.lineSearch(rosen, [-1, 1], g.map(v => -v));
  assert.ok(ls.ok && ls.t > 0 && ls.t < 1 && ls.value < rosen([-1, 1]));
  assert.ok(ls.value <= rosen([-1, 1]) - 1e-4 * ls.t * LA.dot(g, g) + 1e-12, 'Armijo');
  assert.equal(O.lineSearch(rosen, [1, 1], [1, 0]).ok, false); assert.equal(O.lineSearch(rosen, [-1, 1], g).ok, false);
  const nw = O.newton(rosen, [-1.2, 1], { damped: true, steps: 100 });
  assert.ok(nw.converged); closeAll(nw.x, [1, 1], 1e-5, 'newton rosenbrock');
  const q = O.quadratic([[3, 1], [1, 2]], [1, -1]), one = O.newton(q.f, [5, -7], { grad: q.grad, hess: q.hess });
  assert.equal(one.path.length, 2); closeAll(one.x, q.min, 1e-12, 'one Newton step on a quadratic');
  assert.doesNotThrow(() => O.newton(x => x[0], [0]));
  assert.equal(O.newton(x => x[0], [0]).converged, false);

  // closest point of the line x + y = 1 to the origin, with L = f + lambda g
  const l1 = O.lagrange2(([x, y]) => x * x + y * y, ([x, y]) => x + y - 1, [0, 0]);
  assert.ok(l1.converged); closeAll(l1.x, [0.5, 0.5], 1e-6, 'x'); close(l1.lambda, -1, 1e-6, 'lambda'); close(l1.value, 0.5, 1e-6);
  // maximise x + y on the unit circle
  const l2 = O.lagrange2(([x, y]) => x + y, ([x, y]) => x * x + y * y - 1, [1, 0.5, -1]);
  assert.ok(l2.converged); closeAll(l2.x, [Math.SQRT1_2, Math.SQRT1_2], 1e-6, 'circle'); close(l2.lambda, -Math.SQRT1_2, 1e-6, 'circle lambda');

  assert.equal(O.isConvexOnSegment(x => x * x, -2, 3).convex, true);
  assert.equal(O.isConvexOnSegment(Math.exp, -2, 3).chord, true);
  const s = O.isConvexOnSegment(Math.sin, 0, Math.PI);
  assert.equal(s.convex, false); assert.equal(s.chord, false); close(s.maxGap, 1, 1e-9); close(s.t, 0.5, 1e-12);
  assert.equal(O.isConvexOnSegment(([x, y]) => x * x + y * y, [-1, 2], [3, -1]).convex, true);
  assert.equal(O.isConvexOnSegment(([x, y]) => x * y, [-1, 1], [1, -1]).convex, false);
  // below the endpoint chord and still not convex
  const w = O.isConvexOnSegment(x => x * x + 0.5 * Math.sin(8 * x), -2, 2, 200);
  assert.equal(w.convex, false);
});

test('PCA matches scikit-learn; covariance and standardise', () => {
  const g = G.pca, p = ML.pca(g.X, 3);
  closeMat(ML.covariance(g.X), g.cov, 1e-11, 'cov');
  closeAll(p.mean, g.mean, 1e-12, 'mean'); closeAll(p.variances, g.variances, 1e-10, 'variances'); closeAll(p.explained, g.explained, 1e-10, 'explained');
  p.components.forEach((c, k) => { upToSign(c, g.components[k], 1e-8, `component ${k}`); const m = Math.max(...c.map(Math.abs)); assert.ok(c.find(x => Math.abs(x) >= m * (1 - 1e-9)) > 0, 'sign'); });
  assert.equal(p.scores.length, 60); assert.equal(p.scores[0].length, 3);
  closeAll(ML.covariance(p.scores).map((r, i) => r[i]), g.variances, 1e-10, 'score variances');
  closeMat(p.reconstruct(2), g.recon2, 1e-9, 'rank-2 reconstruction');
  const full = ML.pca(g.X);
  closeMat(full.reconstruct(), g.X, 1e-10, 'full reconstruction'); close(full.explained.reduce((a, b) => a + b, 0), 1, 1e-12);
  // the SVD of the centred data gives the same directions with the same signs
  const sv = LA.svd(g.X.map(r => LA.sub(r, g.mean)));
  full.components.forEach((c, k) => { closeAll(c, sv.V.map(r => r[k]), 1e-8, `svd direction ${k}`); close(sv.S[k] ** 2 / 59, full.variances[k], 1e-10); });
  const z = ML.standardise(g.X);
  closeAll(ML.covariance(z.Z).map((r, i) => r[i]), [1, 1, 1, 1], 1e-12, 'unit variance'); closeAll(z.mean, g.mean, 1e-12); closeAll(z.sd, g.cov.map((r, i) => Math.sqrt(r[i])), 1e-12);
  assert.deepEqual(ML.standardise([[1, 5], [3, 5]]).Z.map(r => r[1]), [0, 0]);
});

test('multivariate normal density, marginal and conditional match scipy', () => {
  const g = G.mvn;
  g.x.forEach((x, i) => { close(ML.mvnLogPdf(x, g.mu, g.Sigma), g.logpdf[i], 1e-11, 'logpdf'); close(ML.mvnPdf(x, g.mu, g.Sigma), Math.exp(g.logpdf[i]), 1e-10, 'pdf'); });
  close(ML.mvnPdf([0.3], [0], [[4]]), E.dist.normal(0, 2).pdf(0.3), 1e-13, '1-D');
  assert.equal(ML.mvnLogPdf([0, 0], [0, 0], [[1, 2], [2, 1]]), -Infinity);
  const c = ML.gaussianConditional(g.mu, g.Sigma, g.given, g.vals);
  closeAll(c.mu, g.cond_mu, 1e-10, 'cond mu'); closeMat(c.Sigma, g.cond_Sigma, 1e-10, 'cond Sigma'); assert.deepEqual(c.idx, [0, 2]);
  const m = ML.gaussianMarginal(g.mu, g.Sigma, [2, 0]);
  assert.deepEqual(m.mu, [g.mu[2], g.mu[0]]); assert.deepEqual(m.Sigma, [[g.Sigma[2][2], g.Sigma[2][0]], [g.Sigma[0][2], g.Sigma[0][0]]]);
  // bivariate textbook formula
  const b = ML.gaussianConditional([1, 2], [[4, 1.2], [1.2, 1]], [1], [3]);
  close(b.mu[0], 1 + 1.2 * (3 - 2), 1e-12); close(b.Sigma[0][0], 4 - 1.44, 1e-12);
});

test('Gaussian mixture EM matches scikit-learn from the same start; log-likelihood never decreases', () => {
  for (const name of ['gmm2', 'gmm1']) {
    const g = G[name], K = g.init.weights.length, f = ML.gmmEM(g.X, K, { init: g.init, steps: g.iters });
    assert.equal(f.logLik.length, g.iters + 1); assert.equal(f.history.length, g.iters + 1);
    close(f.logLik.at(-1), g.loglik, 1e-9, `${name} loglik`);
    closeAll(f.weights, g.weights, 1e-8, `${name} weights`);
    closeAll(f.means.flat(), g.means.flat(), 1e-8, `${name} means`); closeAll(f.covs.flat(2), g.covs.flat(2), 1e-7, `${name} covs`);
    for (let i = 1; i < f.logLik.length; i++) assert.ok(f.logLik[i] >= f.logLik[i - 1] - 1e-9, `${name} monotone at ${i}`);
    for (const r of f.resp) close(r.reduce((a, b) => a + b, 0), 1, 1e-12, 'resp sums to 1');
    assert.deepEqual(f.history[0], g.init); assert.deepEqual(f.history.at(-1), { weights: f.weights, means: f.means, covs: f.covs });
    // one explicit E step then M step is one iteration
    const e = ML.gmmEStep(g.X, g.init), m = ML.gmmMStep(g.X, e.resp);
    assert.equal(e.logLik, f.logLik[0]); assert.deepEqual(m, f.history[1]);
  }
  assert.equal(typeof ML.gmmEM(G.gmm1.X, 2, { steps: 3 }).means[0], 'number');
  // seeded start: reproducible, monotone, and finds the three well-separated clusters
  const a = ML.gmmEM(G.gmm2.X, 3, { seed: 11, steps: 60 }), b = ML.gmmEM(G.gmm2.X, 3, { seed: 11, steps: 60 });
  assert.deepEqual(a, b);
  for (let i = 1; i < a.logLik.length; i++) assert.ok(a.logLik[i] >= a.logLik[i - 1] - 1e-9, 'seeded monotone');
  for (const seed of [1, 2, 3]) { const f = ML.gmmEM(G.gmm1.X, 2, { seed, steps: 100 }); for (let i = 1; i < f.logLik.length; i++) assert.ok(f.logLik[i] >= f.logLik[i - 1] - 1e-9, 'monotone 1-D'); close(f.logLik.at(-1), G.gmm1.loglik, 1e-6, '1-D optimum'); }
  const early = ML.gmmEM(G.gmm1.X, 2, { init: G.gmm1.init, steps: 500, tol: 1e-8 });
  assert.ok(early.logLik.length < 200);
});

test('linear SVM matches scikit-learn SVC (and LinearSVC loosely); support vectors sit on or inside the margin', () => {
  const g = G.svm.sep, f = ML.svmLinear(g.X, g.y, { C: 1 });
  assert.ok(f.converged);
  closeAll(f.w, g.w, 1e-6, 'w'); close(f.b, g.b, 1e-6, 'b'); close(f.margin, 1 / LA.norm(g.w), 1e-6, 'margin');
  g.Xt.forEach((x, i) => { close(f.decision(x), g.dec[i], 1e-6, 'decision'); close(f.decision(x), g.linearsvc_dec[i], 1e-3, 'LinearSVC decision'); });
  assert.deepEqual(f.support, g.support); closeAll(f.alphas, g.alphas, 1e-5, 'alphas');
  close(f.alphas.reduce((s, a, i) => s + a * g.y[i], 0), 0, 1e-10, 'sum alpha y');
  for (const i of f.support) assert.ok(g.y[i] * f.decision(g.X[i]) <= 1 + 1e-6, 'support vector margin');
  g.X.forEach((x, i) => { if (!f.support.includes(i)) assert.ok(g.y[i] * f.decision(x) >= 1 - 1e-6, 'others outside the margin'); });
  const again = ML.svmLinear(g.X, g.y, { C: 1, seed: 9 });
  assert.deepEqual([again.w, again.b, again.alphas, again.support], [f.w, f.b, f.alphas, f.support], 'no dependence on the seed');
  const hard = ML.svmLinear(g.X, g.y, { C: Infinity });
  assert.ok(hard.converged); closeAll(hard.w, g.hard_w, 1e-5, 'hard w'); close(hard.b, g.hard_b, 1e-5, 'hard b');
  g.X.forEach((x, i) => assert.ok(g.y[i] * hard.decision(x) >= 1 - 1e-6, 'hard margin separates'));

  const o = G.svm.overlap, fo = ML.svmLinear(o.X, o.y, { C: o.C });
  assert.ok(fo.converged); closeAll(fo.w, o.w, 1e-6, 'overlap w'); close(fo.b, o.b, 1e-6, 'overlap b'); assert.deepEqual(fo.support, o.support);
  assert.ok(fo.alphas.some(a => a === o.C), 'some alphas at the bound'); assert.ok(fo.alphas.every(a => a >= 0 && a <= o.C));
  for (const i of fo.support) assert.ok(o.y[i] * fo.decision(o.X[i]) <= 1 + 1e-6, 'overlap support margin');
});

test('kernel SVM matches scikit-learn SVC for RBF and polynomial kernels', () => {
  const g = G.svm.ring;
  const r = ML.svmKernel(g.X, g.y, { C: 1, kernel: ML.kernels.rbf(0.5) });
  assert.ok(r.converged); close(r.b, g.rbf_b, 1e-6, 'rbf b'); assert.deepEqual(r.support, g.rbf_support);
  g.Xt.forEach((x, i) => close(r.decision(x), g.rbf_dec[i], 1e-6, 'rbf decision'));
  for (const i of r.support) assert.ok(g.y[i] * r.decision(g.X[i]) <= 1 + 1e-6, 'rbf support margin');
  assert.ok(g.X.every((x, i) => Math.sign(r.decision(x)) === g.y[i]), 'ring separated');
  const p = ML.svmKernel(g.X, g.y, { C: 1, kernel: ML.kernels.poly(2, 1) });
  assert.ok(p.converged); close(p.b, g.poly_b, 1e-5, 'poly b');
  g.Xt.forEach((x, i) => close(p.decision(x), g.poly_dec[i], 1e-5, 'poly decision'));
  const lin = ML.svmKernel(G.svm.sep.X, G.svm.sep.y, { C: 1, kernel: ML.kernels.linear });
  close(lin.b, G.svm.sep.b, 1e-6, 'linear kernel b');
  assert.equal(ML.kernels.linear([1, 2], [3, 4]), 11); assert.equal(ML.kernels.poly(2, 1)([1, 2], [3, 4]), 144); close(ML.kernels.rbf(0.5)([1, 2], [3, 4]), Math.exp(-4), 1e-14);
  // a capped iteration budget returns a usable, flagged result instead of throwing
  const cut = ML.svmKernel(g.X, g.y, { C: 1, kernel: ML.kernels.rbf(0.5), steps: 3 });
  assert.equal(cut.converged, false); assert.equal(cut.iterations, 3);
});

test('Bayesian linear regression, ridge and maximum likelihood match closed forms', () => {
  const g = G.blr, Phi = ML.polyFeatures(g.x, 3);
  assert.deepEqual(ML.polyFeatures(2, 3), [1, 2, 4, 8]);
  const f = ML.bayesLinReg(Phi, g.y, { alpha: g.alpha, beta: g.beta });
  closeAll(f.mean, g.mean, 1e-10, 'mean'); closeMat(f.cov, g.cov, 1e-10, 'cov'); close(f.logEvidence, g.log_evidence, 1e-10, 'evidence');
  g.xq.forEach((x, i) => { const p = f.predict(ML.polyFeatures(x, 3)); close(p.mean, g.pred_mean[i], 1e-10, 'pred mean'); close(p.variance, g.pred_var[i], 1e-10, 'pred var'); close(p.variance - p.epistemic, 1 / g.beta, 1e-12); });
  closeAll(ML.mapLinear(Phi, g.y, 0.7), g.ridge, 1e-9, 'ridge');
  closeAll(ML.mapLinear(Phi, g.y, g.alpha / g.beta), g.mean, 1e-9, 'MAP is the posterior mean');
  const m = ML.mle.linear(Phi, g.y);
  closeAll(m.theta, g.mle_theta, 1e-9, 'mle theta'); close(m.sigma2, g.mle_sigma2, 1e-10, 'mle sigma2');
  const dup = ML.mle.linear(Phi.map(r => [...r, r[1]]), g.y);
  close(dup.sigma2, g.mle_sigma2, 1e-8, 'rank-deficient features'); close(dup.theta[1], dup.theta[4], 1e-8, 'minimum norm splits evenly');
  const ga = ML.mle.gaussian(g.y);
  close(ga.mu, g.gauss_mu, 1e-12); close(ga.sigma, g.gauss_sigma, 1e-12);
});

test('reverse-mode autodiff equals numerical gradients and exposes the graph', () => {
  const { ad } = ML;
  const fn = v => ad.add(ad.mul(ad.sin(v[0]), ad.exp(ad.neg(v[1]))), ad.div(ad.pow(v[2], 3), ad.add(1, ad.sigmoid(ad.mul(v[0], v[2])))));
  const num = x => Math.sin(x[0]) * Math.exp(-x[1]) + x[2] ** 3 / (1 + 1 / (1 + Math.exp(-x[0] * x[2])));
  const x = [0.7, -0.3, 1.9];
  closeAll(ad.grad(fn, x), E.fit.gradient(num, x), 1e-7, 'grad');
  const fn2 = v => ad.sub(ad.tanh(ad.mul(v[0], v[1])), ad.mul(ad.log(v[0]), ad.cos(ad.pow(v[1], v[0]))));
  const num2 = z => Math.tanh(z[0] * z[1]) - Math.log(z[0]) * Math.cos(z[1] ** z[0]);
  closeAll(ad.grad(fn2, [1.3, 0.8]), E.fit.gradient(num2, [1.3, 0.8]), 1e-7, 'grad 2');
  // a node used twice accumulates both paths; backward can be repeated
  const a = ad.value(3, 'a'), y = ad.mul(a, a);
  ad.backward(y); ad.backward(y);
  assert.equal(y.value, 9); assert.equal(a.grad, 6); assert.equal(y.grad, 1);
  // MML example 5.14-style graph
  const xv = ad.value(2, 'x'), out = ad.add(ad.pow(xv, 2), ad.exp(ad.pow(xv, 2)));
  ad.backward(out);
  close(xv.grad, 4 + 4 * Math.exp(4), 1e-12);
  const tr = ad.trace(out);
  assert.equal(tr.at(-1).op, 'add'); assert.equal(tr.at(-1).grad, 1); assert.equal(tr[0].op, 'value'); assert.equal(tr[0].name, 'x'); assert.equal(tr[0].grad, xv.grad);
  tr.forEach((n, i) => { assert.equal(n.id, i); for (const j of n.inputs) assert.ok(j < i, 'inputs come first'); assert.ok('value' in n && 'grad' in n && 'op' in n); });
  assert.deepEqual(tr.map(n => n.op), ['value', 'pow', 'pow', 'exp', 'add']); assert.equal(tr[1].param, 2);
  // logistic loss of a tiny linear model
  const w = [0.5, -1.2], xi = [1.5, 0.4], loss = ww => Math.log(1 + Math.exp(-(ww[0] * xi[0] + ww[1] * xi[1])));
  closeAll(ad.grad(v => ad.neg(ad.log(ad.sigmoid(ad.add(ad.mul(v[0], xi[0]), ad.mul(v[1], xi[1]))))), w), E.fit.gradient(loss, w), 1e-8, 'logistic');
});

test('the namespace exposes the new modules', () => {
  assert.equal(E.optim, O); assert.equal(E.ml, ML);
  for (const k of ['det', 'rank', 'rref', 'nullSpace', 'columnSpace', 'gramSchmidt', 'qr', 'eigSym', 'eig2', 'svd', 'lowRank', 'project', 'projectionMatrix', 'rotation2', 'angle', 'outer', 'frobenius', 'spectralNorm', 'isPosDef', 'changeOfBasis', 'pnorm']) assert.equal(typeof LA[k], 'function', k);
  for (const k of ['gradientDescent', 'sgd', 'lineSearch', 'newton', 'lagrange2', 'isConvexOnSegment', 'quadratic']) assert.equal(typeof O[k], 'function', k);
  for (const k of ['pca', 'covariance', 'standardise', 'mvnPdf', 'mvnLogPdf', 'gaussianConditional', 'gaussianMarginal', 'gmmEM', 'gmmEStep', 'gmmMStep', 'svmLinear', 'svmKernel', 'bayesLinReg', 'polyFeatures', 'mapLinear']) assert.equal(typeof ML[k], 'function', k);
});
