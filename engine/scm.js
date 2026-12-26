// Structural causal models: each variable is a function of its parents and its
// own noise. Supports simulation, interventions (do) and unit-level counterfactuals.
//
//   const m = scm({
//     Z: { f: (_, u) => u },                       // exogenous: noise only
//     X: { parents: ['Z'], f: (p, u) => 0.8 * p.Z + u },
//     Y: { parents: ['X', 'Z'], f: (p, u) => 0.5 * p.X + 1.2 * p.Z + u, noise: rng => rng.normal(0, 0.5) },
//   });
//   m.simulate(500, 'seed')                        // { Z: [...], X: [...], Y: [...] }
//   m.simulate(500, 'seed', { do: { X: 1 } })      // intervention
//
// Nodes must be listed in causal order. Default noise is standard normal.

import { RNG } from './rng.js';
import { mean } from './summary.js';

export function scm(spec) {
  const names = Object.keys(spec);
  const noiseOf = (name, rng) => (spec[name].noise ? spec[name].noise(rng) : rng.normal());
  const graph = { nodes: names, edges: names.flatMap(n => (spec[n].parents || []).map(p => [p, n])) };

  function runUnit(u, doSet = {}) {
    const v = {};
    for (const n of names) {
      if (n in doSet) v[n] = typeof doSet[n] === 'function' ? doSet[n](v, u[n]) : doSet[n];
      else v[n] = spec[n].f(v, u[n]);
    }
    return v;
  }

  return {
    names, graph, spec,
    // Simulate n units. opts.do = { X: value | (values, noise) => value }.
    simulate(n, seed = 1, opts = {}) {
      const rng = seed instanceof RNG ? seed : new RNG(seed);
      const out = Object.fromEntries(names.map(k => [k, new Array(n)]));
      const noise = opts.keepNoise ? Object.fromEntries(names.map(k => [k, new Array(n)])) : null;
      for (let i = 0; i < n; i++) {
        const u = {};
        for (const k of names) u[k] = noiseOf(k, rng);       // draw all noise first so do() does not shift the stream
        const v = runUnit(u, opts.do);
        for (const k of names) { out[k][i] = v[k]; if (noise) noise[k][i] = u[k]; }
      }
      return noise ? { ...out, _noise: noise } : out;
    },
    // Average effect on `y` of setting `x` to x1 rather than x0, by simulation with shared noise.
    ate(x, y, x1 = 1, x0 = 0, n = 20000, seed = 1) {
      const a = this.simulate(n, seed, { do: { [x]: x1 } }), b = this.simulate(n, seed, { do: { [x]: x0 } });
      return mean(a[y]) - mean(b[y]);
    },
    // Counterfactual for one unit, in three steps. `observed` gives the unit's values;
    // `invert[name](values)` recovers that node's noise from the observed values (abduction).
    counterfactual(observed, doSet, invert) {
      const u = {};
      for (const k of names) u[k] = invert[k] ? invert[k](observed) : 0;     // abduction
      return { noise: u, world: runUnit(u, doSet) };                         // action + prediction
    },
    runUnit,
  };
}

// A linear-Gaussian SCM from coefficients: linearScm({ X: { Z: 0.8 }, Y: { X: 0.5, Z: 1.2 } }, { order: ['Z','X','Y'], sd: { Y: 0.5 } })
export function linearScm(coefs, { order, sd = {}, intercept = {} } = {}) {
  const names = order || [...new Set([...Object.values(coefs).flatMap(o => Object.keys(o)), ...Object.keys(coefs)])];
  const spec = {};
  for (const n of names) {
    const c = coefs[n] || {};
    const ps = Object.keys(c);
    spec[n] = { parents: ps, f: (v, u) => (intercept[n] || 0) + ps.reduce((s, p) => s + c[p] * v[p], 0) + u, noise: rng => rng.normal(0, sd[n] ?? 1) };
  }
  const m = scm(spec);
  m.coefs = coefs;
  // Total causal effect of x on y: sum over directed paths of the product of coefficients.
  m.totalEffect = (x, y) => {
    const go = node => (node === y ? 1 : names.filter(k => coefs[k] && coefs[k][node] !== undefined).reduce((s, k) => s + coefs[k][node] * go(k), 0));
    return go(x);
  };
  return m;
}

// Rows view of a simulated dataset: [{ X: .., Y: .. }, ...]
export function toRows(data) {
  const keys = Object.keys(data).filter(k => !k.startsWith('_'));
  return data[keys[0]].map((_, i) => Object.fromEntries(keys.map(k => [k, data[k][i]])));
}
