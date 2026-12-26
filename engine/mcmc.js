// Markov chain Monte Carlo: Metropolis and Hamiltonian Monte Carlo, written to
// be watched (each step records what was proposed and what happened), plus the
// standard convergence diagnostics.

import { RNG } from './rng.js';
import { gradient } from './fit.js';
import { mean, variance } from './summary.js';

// Random-walk Metropolis. logp(theta) is the log target density.
// Returns the chain and, for teaching, every proposal with its fate.
export function metropolis(logp, start, { steps = 1000, scale = 0.5, seed = 1, record = false } = {}) {
  const rng = seed instanceof RNG ? seed : new RNG(seed);
  const d = start.length, sc = Array.isArray(scale) ? scale : new Array(d).fill(scale);
  let x = start.slice(), lx = logp(x), accepted = 0;
  const chain = [], proposals = [];
  for (let s = 0; s < steps; s++) {
    const prop = x.map((v, i) => v + sc[i] * rng.normal());
    const lpv = logp(prop);
    const ok = Math.log(rng.uniform()) < lpv - lx;
    if (record) proposals.push({ from: x.slice(), to: prop, accepted: ok });
    if (ok) { x = prop; lx = lpv; accepted++; }
    chain.push(x.slice());
  }
  return { chain, acceptRate: accepted / steps, proposals, last: x };
}

// One leapfrog trajectory from position q with momentum p. Returns the path.
export function leapfrog(grad, q0, p0, eps, L) {
  let q = q0.slice(), p = p0.slice();
  const path = [q.slice()];
  let g = grad(q);
  p = p.map((v, i) => v + 0.5 * eps * g[i]);
  for (let l = 0; l < L; l++) {
    q = q.map((v, i) => v + eps * p[i]);
    path.push(q.slice());
    g = grad(q);
    if (l < L - 1) p = p.map((v, i) => v + eps * g[i]);
  }
  p = p.map((v, i) => v + 0.5 * eps * g[i]);
  return { q, p, path };
}

// Hamiltonian Monte Carlo with a fixed step size and path length. grad is the
// gradient of logp (numerical if omitted). A trajectory whose energy error
// exceeds `divergenceThreshold` is flagged as a divergence.
export function hmc(logp, start, { steps = 500, eps = 0.1, L = 15, seed = 1, grad, record = false, divergenceThreshold = 1000 } = {}) {
  const rng = seed instanceof RNG ? seed : new RNG(seed);
  const g = grad || (q => gradient(logp, q));
  let x = start.slice(), lx = logp(x), accepted = 0, divergences = 0;
  const chain = [], trajectories = [];
  for (let s = 0; s < steps; s++) {
    const p0 = x.map(() => rng.normal());
    const { q, p, path } = leapfrog(g, x, p0, eps, L);
    const lq = logp(q);
    const h0 = -lx + 0.5 * p0.reduce((a, v) => a + v * v, 0);
    const h1 = -lq + 0.5 * p.reduce((a, v) => a + v * v, 0);
    const dH = h1 - h0;
    const divergent = !Number.isFinite(dH) || dH > divergenceThreshold;
    const ok = !divergent && Math.log(rng.uniform()) < -dH;
    if (divergent) divergences++;
    if (record) trajectories.push({ path, accepted: ok, divergent, dH });
    if (ok) { x = q; lx = lq; accepted++; }
    chain.push(x.slice());
  }
  return { chain, acceptRate: accepted / steps, divergences, trajectories, last: x };
}

// Split-R-hat for one parameter: `chains` is an array of arrays of draws.
export function rhat(chains) {
  const halves = [];
  for (const c of chains) { const h = Math.floor(c.length / 2); halves.push(c.slice(0, h), c.slice(h, 2 * h)); }
  const n = halves[0].length, m = halves.length;
  const means = halves.map(mean), vars = halves.map(c => variance(c));
  const W = mean(vars), B = n * variance(means);
  return Math.sqrt(((n - 1) / n * W + B / n) / W);
}

// Effective sample size from the autocorrelations (Geyer's initial positive sequence).
export function ess(chains) {
  const m = chains.length, n = Math.min(...chains.map(c => c.length));
  const means = chains.map(c => mean(c.slice(0, n))), vars = chains.map(c => variance(c.slice(0, n)));
  const W = mean(vars), B = m > 1 ? n * variance(means) : 0;
  const varPlus = ((n - 1) / n) * W + B / n;
  const acov = lag => {
    let s = 0;
    for (let j = 0; j < m; j++) { const c = chains[j], mu = means[j]; let a = 0; for (let t = 0; t + lag < n; t++) a += (c[t] - mu) * (c[t + lag] - mu); s += a / n; }
    return s / m;
  };
  const rho = lag => lag === 0 ? 1 : 1 - (W - acov(lag)) / varPlus;
  let sumPairs = 0;
  for (let t = 0; t + 1 < n; t += 2) {
    const pair = rho(t) + rho(t + 1);
    if (pair <= 0) break;
    sumPairs += pair;
  }
  // The first pair includes rho(0). Keep the existing cap at the draw count.
  return (m * n) / Math.max(1, 2 * sumPairs - 1);
}

export function autocorrelation(xs, maxLag = 40) {
  const mu = mean(xs), n = xs.length;
  let c0 = 0;
  for (const x of xs) c0 += (x - mu) ** 2;
  return Array.from({ length: maxLag + 1 }, (_, lag) => { let s = 0; for (let t = 0; t + lag < n; t++) s += (xs[t] - mu) * (xs[t + lag] - mu); return s / c0; });
}

// Target densities used in lessons. Each has logp, grad and a plotting range.
export const targets = {
  gaussian: (rho = 0) => ({
    name: 'correlated normal',
    logp: ([x, y]) => -0.5 * (x * x - 2 * rho * x * y + y * y) / (1 - rho * rho),
    grad: ([x, y]) => [-(x - rho * y) / (1 - rho * rho), -(y - rho * x) / (1 - rho * rho)],
    range: [[-3.5, 3.5], [-3.5, 3.5]], mean: [0, 0], sd: [1, 1],
  }),
  banana: (b = 0.6) => ({
    name: 'banana',
    logp: ([x, y]) => -0.5 * (x * x / 4 + (y - b * x * x + 2 * b) ** 2),
    grad: ([x, y]) => { const t = y - b * x * x + 2 * b; return [-x / 4 + 2 * b * x * t, -t]; },
    range: [[-6, 6], [-4, 9]],
  }),
  // Neal's funnel: v ~ Normal(0, 3), x ~ Normal(0, exp(v / 2)). First coordinate is x, second is v.
  funnel: () => ({
    name: 'funnel',
    logp: ([x, v]) => -0.5 * (v / 3) ** 2 - 0.5 * v - 0.5 * x * x * Math.exp(-v),
    grad: ([x, v]) => [-x * Math.exp(-v), -v / 9 - 0.5 + 0.5 * x * x * Math.exp(-v)],
    range: [[-12, 12], [-7, 7]],
  }),
  bimodal: (sep = 2.5) => ({
    name: 'two modes',
    logp: ([x, y]) => Math.log(Math.exp(-0.5 * ((x - sep) ** 2 + y * y)) + Math.exp(-0.5 * ((x + sep) ** 2 + y * y)) + 1e-300),
    grad: ([x, y]) => { const a = Math.exp(-0.5 * ((x - sep) ** 2 + y * y)), b = Math.exp(-0.5 * ((x + sep) ** 2 + y * y)); const s = a + b + 1e-300; return [(-(x - sep) * a - (x + sep) * b) / s, -y]; },
    range: [[-6, 6], [-4, 4]],
  }),
  // A flat ridge: only the sum of the two parameters is identified.
  ridge: (priorSd = 100) => ({
    name: 'non-identified sum',
    logp: ([a, b]) => -0.5 * ((a + b) / 0.3) ** 2 - 0.5 * (a / priorSd) ** 2 - 0.5 * (b / priorSd) ** 2,
    grad: ([a, b]) => [-(a + b) / 0.09 - a / priorSd ** 2, -(a + b) / 0.09 - b / priorSd ** 2],
    range: [[-12, 12], [-12, 12]],
  }),
};
