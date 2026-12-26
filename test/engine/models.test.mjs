import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { E } from '../../engine/index.js';

const G = JSON.parse(readFileSync(new URL('../golden/models.json', import.meta.url)));
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * (1 + Math.abs(b)), `${msg ?? ''} got ${a}, want ${b}`);
const closeAll = (a, b, tol, msg) => a.forEach((v, i) => close(v, b[i], tol, `${msg}[${i}]`));

test('OLS matches statsmodels', () => {
  const g = G.ols, f = E.fit.olsCols([g.x1, g.x2], g.y);
  closeAll(f.beta, g.beta, 1e-8, 'beta'); closeAll(f.se, g.se, 1e-8, 'se');
  close(f.sigma, g.sigma, 1e-8, 'sigma'); close(f.r2, g.r2, 1e-8, 'r2');
});

test('GLMs match statsmodels', () => {
  const X = E.linalg.design([G.ols.x1, G.ols.x2]);
  const a = E.fit.glm(X, G.logit.y, { family: 'binomial' });
  closeAll(a.beta, G.logit.beta, 1e-6, 'logit beta'); closeAll(a.se, G.logit.se, 1e-6, 'logit se'); close(a.loglik, G.logit.llf, 1e-8, 'logit llf');
  const b = E.fit.glm(X, G.binom.y, { family: 'binomial', trials: G.binom.trials });
  closeAll(b.beta, G.binom.beta, 1e-6, 'binom beta'); closeAll(b.se, G.binom.se, 1e-6, 'binom se');
  const c = E.fit.glm(X, G.poisson.y, { family: 'poisson', offset: G.poisson.offset });
  closeAll(c.beta, G.poisson.beta, 1e-6, 'pois beta'); closeAll(c.se, G.poisson.se, 1e-6, 'pois se'); close(c.loglik, G.poisson.llf, 1e-8, 'pois llf');
});

test('quap recovers a conjugate normal posterior and agrees with OLS under flat priors', () => {
  const rng = new E.RNG(3), y = Array.from({ length: 50 }, () => rng.normal(2, 1.5));
  const exact = E.bayes.normalNormalUpdate(0, 10, E.summary.mean(y), 1.5, y.length);
  const q = E.fit.quap(([mu]) => E.fit.lp.normal(mu, 0, 10) + y.reduce((s, v) => s + E.fit.lp.normal(v, mu, 1.5), 0), [0], ['mu']);
  close(q.mode[0], exact.mean, 1e-5, 'mode'); close(q.se[0], exact.sd, 1e-4, 'sd');
  const g = G.ols, f = E.fit.olsCols([g.x1, g.x2], g.y);
  const q2 = E.fit.quap(([a, b1, b2, ls]) => g.y.reduce((s, v, i) => s + E.fit.lp.normal(v, a + b1 * g.x1[i] + b2 * g.x2[i], Math.exp(ls)), 0), [0, 0, 0, 0], ['a', 'b1', 'b2', 'logsigma']);
  closeAll(q2.mode.slice(0, 3), f.beta, 1e-4, 'quap beta');
  closeAll(q2.se.slice(0, 3), f.se.map(s => s * Math.sqrt((g.y.length - 3) / g.y.length)), 1e-3, 'quap se');
  const d = q2.sample(4000, 1);
  close(E.summary.mean(d.map(r => r.b1)), f.beta[1], 0.02, 'draw mean');
});

test('grid approximation matches the beta-binomial posterior', () => {
  const g = E.bayes.grid({ n: 2001, likelihood: p => E.dist.binomial(9, p).pdf(6) });
  const post = E.bayes.betaBinomialUpdate(1, 1, 6, 3);
  close(E.bayes.gridMean(g), post.a / (post.a + post.b), 1e-4, 'mean');
  close(E.bayes.gridMode(g), 6 / 9, 1e-3, 'mode');
  const s = E.bayes.sampleGrid(g, 20000, 2);
  close(E.summary.mean(s), 7 / 11, 0.01, 'sample mean');
});

test('WAIC and LOO match reference', () => {
  const w = E.bayes.waic(G.waic.ll);
  close(w.waic, G.waic.waic, 1e-9, 'waic'); close(w.pWaic, G.waic.p_waic, 1e-9, 'pwaic'); close(w.se, G.waic.se, 1e-9, 'se');
  close(E.bayes.isLoo(G.waic.ll).looic, G.waic.looic, 2e-3, 'loo vs PSIS');
});

test('Metropolis and HMC recover a correlated normal; diagnostics behave', () => {
  const t = E.mcmc.targets.gaussian(0.7);
  for (const run of [
    seed => E.mcmc.metropolis(t.logp, [0, 0], { steps: 20000, scale: 0.9, seed }),
    seed => E.mcmc.hmc(t.logp, [0, 0], { steps: 3000, eps: 0.2, L: 12, seed, grad: t.grad }),
  ]) {
    const chains = [1, 2, 3, 4].map(s => run(s).chain);
    const xs = chains.map(c => c.map(v => v[0])), all = chains.flat();
    close(E.summary.mean(all.map(v => v[0])), 0, 0.08, 'mean');
    close(E.summary.sd(all.map(v => v[0])), 1, 0.06, 'sd');
    close(E.summary.cor(all.map(v => v[0]), all.map(v => v[1])), 0.7, 0.05, 'cor');
    assert.ok(E.mcmc.rhat(xs) < 1.02, 'rhat ' + E.mcmc.rhat(xs));
    const n = E.mcmc.ess(xs);
    assert.ok(n > 400 && n <= all.length, 'ess ' + n);
  }
  // stuck chains at different places give a large R-hat
  const b = E.mcmc.targets.bimodal(4);
  const stuck = [[4, 0], [-4, 0]].map((s, i) => E.mcmc.metropolis(b.logp, s, { steps: 2000, scale: 0.3, seed: i + 1 }).chain.map(v => v[0]));
  assert.ok(E.mcmc.rhat(stuck) > 1.5);
  // numerical gradient agrees with the analytic one
  const f = E.mcmc.targets.funnel(), pt = [0.7, -0.4];
  closeAll(E.fit.gradient(f.logp, pt), f.grad(pt), 1e-6, 'funnel grad');
  const bn = E.mcmc.targets.banana();
  closeAll(E.fit.gradient(bn.logp, pt), bn.grad(pt), 1e-6, 'banana grad');
});

test('d-separation matches networkx on random DAGs', () => {
  let n = 0;
  for (const c of G.dsep) {
    const g = { nodes: c.nodes, edges: c.edges };
    for (const q of c.queries) { assert.equal(E.dag.dSeparated(g, q.x, q.y, q.z), q.sep, JSON.stringify({ e: c.edges, q })); n++; }
  }
  assert.ok(n >= 700);
});

test('DAG tools: parsing, backdoor, frontdoor, instruments, equivalence, PC with an oracle', () => {
  const D = E.dag;
  const g = D.parse('Z -> X -> Y; Z -> Y');
  assert.deepEqual(D.adjustmentSets(g, 'X', 'Y'), [['Z']]);
  assert.equal(D.isBackdoorSet(g, 'X', 'Y', []), false);
  const m = D.parse('X -> M -> Y; X -> C <- Y');                 // collider C, mediator M
  assert.deepEqual(D.adjustmentSets(m, 'X', 'Y'), [[]]);
  assert.equal(D.isBackdoorSet(m, 'X', 'Y', ['C']), false);
  assert.equal(D.isBackdoorSet(m, 'X', 'Y', ['M']), false);
  const fd = D.parse('U -> X -> M -> Y; U -> Y');
  assert.equal(D.isFrontdoorSet(fd, 'X', 'Y', ['M']), true);
  assert.deepEqual(D.adjustmentSets(fd, 'X', 'Y', { observed: ['X', 'M', 'Y'] }), []);
  const ivg = D.parse('Z -> X -> Y; U -> X; U -> Y');
  assert.equal(D.isInstrument(ivg, 'Z', 'X', 'Y'), true);
  assert.equal(D.isInstrument(D.parse('Z -> X -> Y; U -> X; U -> Y; Z -> Y'), 'Z', 'X', 'Y'), false);
  // M-bias: adjusting for the collider opens a path
  const mb = D.parse('A -> X; A -> M; B -> M; B -> Y; X -> Y');
  assert.equal(D.isBackdoorSet(mb, 'X', 'Y', []), true);
  assert.equal(D.isBackdoorSet(mb, 'X', 'Y', ['M']), false);
  // equivalence classes
  assert.equal(D.equivalenceClass(D.parse('A -> B -> C')).length, 3);
  assert.equal(D.equivalenceClass(D.parse('A -> B <- C')).length, 1);
  assert.equal(D.markovEquivalent(D.parse('A -> B -> C'), D.parse('A <- B <- C')), true);
  assert.equal(D.markovEquivalent(D.parse('A -> B -> C'), D.parse('A -> B <- C')), false);
  // PC with a perfect oracle returns the CPDAG, for every golden DAG
  for (const c of G.dsep) {
    const t = { nodes: c.nodes, edges: c.edges }, out = D.pc(c.nodes, D.oracle(t));
    assert.equal(D.shd(out, D.cpdag(t)), 0, JSON.stringify(c.edges));
  }
  close(D.notearsH([[0, 1, 0], [0, 0, 1], [0, 0, 0]]), 0, 1e-12, 'dag h');
  assert.ok(D.notearsH([[0, 1, 0], [0, 0, 1], [1, 0, 0]]) > 0.1);
});

test('SCM: do, total effects and counterfactuals', () => {
  const m = E.scm.linearScm({ X: { Z: 0.8 }, Y: { X: 0.5, Z: 1.2 } }, { order: ['Z', 'X', 'Y'] });
  close(m.totalEffect('X', 'Y'), 0.5, 1e-12); close(m.totalEffect('Z', 'Y'), 1.6, 1e-12);
  close(m.ate('X', 'Y'), 0.5, 1e-9, 'ate with shared noise');
  const d = m.simulate(20000, 5);
  assert.ok(E.causal.naiveDifference(d.X.map(v => (v > 0 ? 1 : 0)), d.Y) > 1.5);     // confounded
  close(E.causal.regressionAdjust(d.X, d.Y, [d.Z]).effect, 0.5, 0.03, 'adjusted');
  assert.ok(Math.abs(E.fit.simpleRegression(d.X, d.Y).slope - 0.5) > 0.3, 'unadjusted is biased');
  const cf = m.counterfactual({ Z: 1, X: 2, Y: 3 }, { X: 0 }, { Z: o => o.Z, X: o => o.X - 0.8 * o.Z, Y: o => o.Y - 0.5 * o.X - 1.2 * o.Z });
  close(cf.world.Y, 3 - 0.5 * 2, 1e-12, 'counterfactual Y');
});

// one confounded binary-treatment dataset with a known effect of 2
function confounded(n, seed, hetero = 0) {
  const rng = new E.RNG(seed), x1 = [], x2 = [], t = [], y = [];
  for (let i = 0; i < n; i++) {
    const a = rng.normal(), b = rng.normal();
    const ti = rng.uniform() < E.special.logistic(0.9 * a - 0.6 * b) ? 1 : 0;
    x1.push(a); x2.push(b); t.push(ti); y.push(1 + (2 + hetero * a) * ti + 1.5 * a + 0.8 * b + rng.normal());
  }
  return { x1, x2, t, y };
}

test('estimators recover a known effect that the naive difference misses', () => {
  const { x1, x2, t, y } = confounded(4000, 11), X = [x1, x2], C = E.causal;
  assert.ok(C.naiveDifference(t, y) > 2.6, 'naive is biased upward');
  close(C.regressionAdjust(t, y, X).effect, 2, 0.05, 'regression');
  const e = C.propensity(t, X).e;
  close(C.ipw(t, y, e).effect, 2, 0.08, 'ipw');
  close(C.matching(t, y, X, { estimand: 'ATE' }).effect, 2, 0.08, 'matching');
  close(C.sLearner(t, y, X).ate, 2, 0.05, 's'); close(C.tLearner(t, y, X).ate, 2, 0.05, 't'); close(C.xLearner(t, y, X).ate, 2, 0.05, 'x');
  close(C.doublyRobust(t, y, X).effect, 2, 0.05, 'aipw');
  close(C.doublyRobust(t, y, X, { wrongOutcome: true }).effect, 2, 0.08, 'aipw, outcome wrong');
  close(C.doublyRobust(t, y, X, { wrongPropensity: true }).effect, 2, 0.05, 'aipw, propensity wrong');
  assert.ok(Math.abs(C.doublyRobust(t, y, X, { wrongOutcome: true, wrongPropensity: true }).effect - 2) > 0.5, 'both wrong fails');
  close(C.dml(t, y, X).effect, 2, 0.05, 'dml');
  assert.ok(Math.abs(C.smd(x1, t)) > 0.3 && Math.abs(C.smd(x1, t, C.ipw(t, y, e).weights)) < 0.08, 'weighting balances');
  // heterogeneity: T-learner tracks the true CATE 2 + x1
  const h = confounded(4000, 12, 1), tl = C.tLearner(h.t, h.y, [h.x1, h.x2]);
  assert.ok(E.summary.cor(tl.cate, h.x1.map(v => 2 + v)) > 0.97);
  const tree = C.causalTree(h.t, h.y, [h.x1, h.x2], { names: ['x1', 'x2'] });
  assert.equal(tree.tree.feature, 'x1');
});

test('IV, frontdoor, synthetic control', () => {
  const rng = new E.RNG(21), n = 20000, z = [], x = [], m = [], y = [], y2 = [];
  for (let i = 0; i < n; i++) {
    const u = rng.normal(), zi = rng.normal(), xi = 0.7 * zi + u + rng.normal(), mi = 0.6 * xi + rng.normal();
    z.push(zi); x.push(xi); m.push(mi); y.push(1.5 * xi + 2 * u + rng.normal()); y2.push(0.9 * mi + 2 * u + rng.normal());
  }
  const r = E.causal.iv(z, x, y);
  close(r.effect, 1.5, 0.04, 'iv'); assert.ok(r.fStat > 100);
  assert.ok(E.fit.simpleRegression(x, y).slope > 2, 'OLS is confounded');
  close(E.causal.frontdoorLinear(x, m, y2).effect, 0.54, 0.04, 'frontdoor');
  const T = 40, pre = 25, donors = [0, 1, 2, 3, 4].map(j => Array.from({ length: T }, (_, t) => 10 + j + 0.1 * (j + 1) * t + Math.sin(t / 3 + j) + 0.1 * rng.normal()));
  const treated = Array.from({ length: T }, (_, t) => 0.6 * donors[1][t] + 0.4 * donors[3][t] + (t >= pre ? 3 : 0));
  const sc = E.causal.syntheticControl(treated, donors, pre, { iters: 20000 });
  close(sc.weights.reduce((s, v) => s + v, 0), 1, 1e-9, 'weights sum'); assert.ok(sc.weights.every(w => w >= 0));
  close(sc.effect, 3, 0.1, 'synthetic control effect');
});

test('discovery from data: CI tests, PC, pairwise direction, BIC', () => {
  const m = E.scm.linearScm({ B: { A: 0.8 }, C: { A: 0.7 }, D: { B: 0.8, C: 0.8 } }, { order: ['A', 'B', 'C', 'D'] });
  const d = m.simulate(5000, 4);
  assert.ok(E.causal.fisherZ(d.B, d.C).p < 1e-6); assert.ok(E.causal.fisherZ(d.B, d.C, [d.A]).p > 0.01);
  const out = E.dag.pc(m.names, E.causal.ciTest(d, 0.01));
  assert.equal(E.dag.shd(out, E.dag.cpdag(m.graph)), 0);
  assert.ok(E.causal.bicDag(m.graph, d) < E.causal.bicDag(E.dag.parse('A -> B; A -> C; B -> D'), d));
  // LiNGAM direction needs non-Gaussian noise
  const rng = new E.RNG(8), x = Array.from({ length: 5000 }, () => rng.uniform() - 0.5), y = x.map(v => 0.8 * v + 0.3 * (rng.uniform() - 0.5));
  assert.equal(E.causal.lingamDirection(x, y).direction, 'x->y'); assert.equal(E.causal.lingamDirection(y, x).direction, 'y->x');
  // additive noise with a nonlinear function
  const xn = Array.from({ length: 3000 }, () => rng.normal()), yn = xn.map(v => v ** 3 + rng.normal());
  assert.equal(E.causal.anmDirection(xn, yn).direction, 'x->y'); assert.equal(E.causal.anmDirection(yn, xn).direction, 'y->x');
});

test('ESS includes lags 0 and 1, then stops at the negative pair (2, 3)', () => {
  // rho(1) = 27/56, so ESS = 8 / (1 + 2 * 27/56).
  close(E.mcmc.ess([[0, 0, 0, 0, 1, 1, 1, 1]]), 224 / 55, 1e-12);
});

test('excess kurtosis uses matching second and fourth moment denominators', () => {
  assert.equal(E.causal.excessKurtosis([-1, 1]), -2);
  assert.equal(E.causal.excessKurtosis([2, 2, 6, 6]), -2);
});
