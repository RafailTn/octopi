// Seeded random numbers. Every simulation in a lesson takes an explicit seed so
// that what the learner sees is reproducible and testable.

import { lgamma } from './special.js';

export function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export class RNG {
  constructor(seed = 1) {
    this.s = (typeof seed === 'string' ? hashSeed(seed) : seed >>> 0) || 0x9e3779b9;
    this._spare = null;
  }

  // mulberry32
  uniform() {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  unif(a = 0, b = 1) { return a + (b - a) * this.uniform(); }
  int(n) { return Math.floor(this.uniform() * n); }
  bernoulli(p) { return this.uniform() < p ? 1 : 0; }

  normal(mu = 0, sd = 1) {
    if (this._spare !== null) { const z = this._spare; this._spare = null; return mu + sd * z; }
    let u, v, s;
    do {
      u = 2 * this.uniform() - 1;
      v = 2 * this.uniform() - 1;
      s = u * u + v * v;
    } while (s >= 1 || s === 0);
    const f = Math.sqrt((-2 * Math.log(s)) / s);
    this._spare = v * f;
    return mu + sd * u * f;
  }

  exponential(rate = 1) { return -Math.log(1 - this.uniform()) / rate; }

  // Marsaglia & Tsang
  gamma(shape, rate = 1) {
    if (shape < 1) {
      const u = this.uniform();
      return this.gamma(shape + 1, rate) * Math.pow(u, 1 / shape);
    }
    const d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
    for (;;) {
      let x, v;
      do { x = this.normal(); v = 1 + c * x; } while (v <= 0);
      v = v * v * v;
      const u = this.uniform();
      if (u < 1 - 0.0331 * x * x * x * x) return (d * v) / rate;
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return (d * v) / rate;
    }
  }

  beta(a, b) {
    const x = this.gamma(a), y = this.gamma(b);
    return x / (x + y);
  }

  chisq(df) { return this.gamma(df / 2, 0.5); }
  studentT(df) { return this.normal() / Math.sqrt(this.chisq(df) / df); }

  binomial(n, p) {
    if (p <= 0 || n <= 0) return 0;
    if (p >= 1) return n;
    if (n < 64) {
      let k = 0;
      for (let i = 0; i < n; i++) if (this.uniform() < p) k++;
      return k;
    }
    // inversion from the mode outward is exact; use sequential search from 0 on
    // the smaller tail, with the pmf recurrence.
    const flip = p > 0.5;
    const q = flip ? 1 - p : p;
    if (n * q < 30) {
      const s = q / (1 - q);
      let f = Math.pow(1 - q, n), u = this.uniform(), k = 0;
      while (u > f && k < n) {
        u -= f;
        k++;
        f *= (s * (n - k + 1)) / k;
        if (f === 0) break;
      }
      return flip ? n - k : k;
    }
    // large mean: split into halves by a beta draw (exact recursion)
    let k = 0, nn = n, pp = q;
    while (nn >= 64 && nn * pp >= 30) {
      const a = 1 + Math.floor(nn / 2), b = nn + 1 - a;
      const x = this.beta(a, b);
      if (x >= pp) { nn = a - 1; pp = pp / x; }
      else { k += a; nn = b - 1; pp = (pp - x) / (1 - x); }
    }
    for (let i = 0; i < nn; i++) if (this.uniform() < pp) k++;
    return flip ? n - k : k;
  }

  poisson(lam) {
    if (lam <= 0) return 0;
    if (lam < 30) {
      const L = Math.exp(-lam);
      let k = 0, p = 1;
      do { k++; p *= this.uniform(); } while (p > L);
      return k - 1;
    }
    // PTRS (Hörmann 1993)
    const slam = Math.sqrt(lam), loglam = Math.log(lam);
    const b = 0.931 + 2.53 * slam, a = -0.059 + 0.02483 * b;
    const invalpha = 1.1239 + 1.1328 / (b - 3.4), vr = 0.9277 - 3.6224 / (b - 2);
    for (;;) {
      const U = this.uniform() - 0.5, V = this.uniform();
      const us = 0.5 - Math.abs(U);
      const k = Math.floor(((2 * a) / us + b) * U + lam + 0.43);
      if (us >= 0.07 && V <= vr) return k;
      if (k < 0 || (us < 0.013 && V > us)) continue;
      if (Math.log(V) + Math.log(invalpha) - Math.log(a / (us * us) + b) <= -lam + k * loglam - lgamma(k + 1)) return k;
    }
  }

  negBinomial(mu, phi) { return this.poisson(this.gamma(phi, phi / mu)); }
  betaBinomial(n, a, b) { return this.binomial(n, this.beta(a, b)); }

  // draws without replacement: number of "successes" among n draws from an urn
  // with K successes in N items
  hypergeometric(N, K, n) {
    let k = 0, good = K, total = N;
    for (let i = 0; i < n; i++) {
      if (this.uniform() < good / total) { k++; good--; }
      total--;
    }
    return k;
  }

  categorical(probs) {
    let u = this.uniform() * probs.reduce((s, x) => s + x, 0);
    for (let i = 0; i < probs.length; i++) { u -= probs[i]; if (u < 0) return i; }
    return probs.length - 1;
  }

  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  permutation(n) { return this.shuffle(Array.from({ length: n }, (_, i) => i)); }

  sample(arr, n, replace = true) {
    if (!replace) return this.shuffle(arr).slice(0, n);
    return Array.from({ length: n }, () => arr[this.int(arr.length)]);
  }

  // multivariate normal given a lower Cholesky factor L of the covariance
  mvnormal(mu, L) {
    const z = mu.map(() => this.normal());
    return mu.map((m, i) => {
      let s = m;
      for (let j = 0; j <= i; j++) s += L[i][j] * z[j];
      return s;
    });
  }
}

export const rng = seed => new RNG(seed);
