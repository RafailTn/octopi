// Probability distributions: logpdf/pdf (or pmf), cdf, quantile, mean, variance.
// Discrete distributions expose `discrete: true` and `support()`.

import { lgamma, lchoose, lbeta, lfactorial, ibeta, igamma, pnorm, qnorm, bisect } from './special.js';

function discreteQuantile(d, p, lo, hi) {
  // Sum the smaller tail to keep rounding error relative to its probability.
  let acc = 0;
  if (p > 0.5) {
    for (let k = hi; k > lo; k--) {
      acc += d.pdf(k);
      if (acc > (1 - p) * (1 + 32 * Number.EPSILON)) return k;
    }
    return lo;
  }
  for (let k = lo; k <= hi; k++) {
    acc += d.pdf(k);
    if (acc >= p * (1 - 32 * Number.EPSILON)) return k;
  }
  return hi;
}

// The plotting range is only an initial bracket for unbounded counts.
function countQuantile(d, q) {
  if (q <= 0 || d.mean === 0) return 0;
  if (q >= 1) return Infinity;
  let lo = 0, hi = d.range()[1];
  while (Number.isSafeInteger(hi) && d.cdf(hi) < q) hi *= 2;
  if (!Number.isSafeInteger(hi)) throw new RangeError('Count quantile exceeds safe integer range');
  while (lo < hi) {
    const mid = Math.floor(lo + (hi - lo) / 2);
    if (d.cdf(mid) < q) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function normal(mu = 0, sd = 1) {
  return {
    name: 'normal', params: { mu, sd },
    logpdf: x => -0.5 * Math.log(2 * Math.PI) - Math.log(sd) - 0.5 * ((x - mu) / sd) ** 2,
    pdf(x) { return Math.exp(this.logpdf(x)); },
    cdf: x => pnorm((x - mu) / sd),
    quantile: p => mu + sd * qnorm(p),
    mean: mu, variance: sd * sd,
    range: () => [mu - 4 * sd, mu + 4 * sd],
  };
}

export function studentT(df, mu = 0, scale = 1) {
  const c = lgamma((df + 1) / 2) - lgamma(df / 2) - 0.5 * Math.log(df * Math.PI) - Math.log(scale);
  const cdf0 = t => {
    const x = df / (df + t * t);
    const tail = 0.5 * ibeta(x, df / 2, 0.5);
    return t > 0 ? 1 - tail : tail;
  };
  return {
    name: 'studentT', params: { df, mu, scale },
    logpdf: x => c - ((df + 1) / 2) * Math.log1p(((x - mu) / scale) ** 2 / df),
    pdf(x) { return Math.exp(this.logpdf(x)); },
    cdf: x => cdf0((x - mu) / scale),
    quantile: p => mu + scale * bisect(cdf0, -1e6, 1e6, p),
    mean: df > 1 ? mu : NaN,
    variance: df > 2 ? (scale * scale * df) / (df - 2) : Infinity,
    range: () => [mu - 6 * scale, mu + 6 * scale],
  };
}

export function uniform(a = 0, b = 1) {
  return {
    name: 'uniform', params: { a, b },
    logpdf: x => (x >= a && x <= b ? -Math.log(b - a) : -Infinity),
    pdf: x => (x >= a && x <= b ? 1 / (b - a) : 0),
    cdf: x => Math.min(1, Math.max(0, (x - a) / (b - a))),
    quantile: p => a + p * (b - a),
    mean: (a + b) / 2, variance: (b - a) ** 2 / 12,
    range: () => [a, b],
  };
}

export function exponential(rate = 1) {
  return {
    name: 'exponential', params: { rate },
    logpdf: x => (x < 0 ? -Infinity : Math.log(rate) - rate * x),
    pdf: x => (x < 0 ? 0 : rate * Math.exp(-rate * x)),
    cdf: x => (x < 0 ? 0 : 1 - Math.exp(-rate * x)),
    quantile: p => -Math.log1p(-p) / rate,
    mean: 1 / rate, variance: 1 / (rate * rate),
    range: () => [0, 6 / rate],
  };
}

export function gamma(shape, rate = 1) {
  const d = {
    name: 'gamma', params: { shape, rate },
    logpdf: x => (x <= 0 ? -Infinity : shape * Math.log(rate) - lgamma(shape) + (shape - 1) * Math.log(x) - rate * x),
    pdf(x) { return Math.exp(this.logpdf(x)); },
    cdf: x => (x <= 0 ? 0 : igamma(shape, rate * x)),
    mean: shape / rate, variance: shape / (rate * rate),
  };
  d.quantile = p => bisect(d.cdf, 0, d.mean + 40 * Math.sqrt(d.variance) + 10 / rate, p);
  d.range = () => [0, d.quantile(0.999)];
  return d;
}

export function beta(a, b) {
  const lb = a === 1 ? -Math.log(b) : b === 1 ? -Math.log(a) : lbeta(a, b);
  const d = {
    name: 'beta', params: { a, b },
    logpdf: x => (x < 0 || x > 1 ? -Infinity : (a === 1 ? 0 : (a - 1) * Math.log(x)) + (b === 1 ? 0 : (b - 1) * Math.log1p(-x)) - lb),
    pdf(x) {
      if (x < 0 || x > 1) return 0;
      if (x === 0) return a < 1 ? Infinity : a === 1 ? Math.exp(-lb) : 0;
      if (x === 1) return b < 1 ? Infinity : b === 1 ? Math.exp(-lb) : 0;
      return Math.exp(this.logpdf(x));
    },
    cdf: x => ibeta(x, a, b),
    mean: a / (a + b), variance: (a * b) / ((a + b) ** 2 * (a + b + 1)),
    range: () => [0, 1],
  };
  d.quantile = p => bisect(d.cdf, 0, 1, p);
  return d;
}

export function binomial(n, p) {
  const d = {
    name: 'binomial', discrete: true, params: { n, p },
    logpdf(k) {
      if (k < 0 || k > n || !Number.isInteger(k)) return -Infinity;
      if (p === 0) return k === 0 ? 0 : -Infinity;
      if (p === 1) return k === n ? 0 : -Infinity;
      return lchoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p);
    },
    pdf(k) { return Math.exp(this.logpdf(k)); },
    cdf(k) {
      k = Math.floor(k);
      if (k < 0) return 0;
      if (k >= n) return 1;
      return ibeta(1 - p, n - k, k + 1);
    },
    support: () => [0, n],
    mean: n * p, variance: n * p * (1 - p),
  };
  d.quantile = q => discreteQuantile(d, q, 0, n);
  d.range = () => [0, n];
  return d;
}

export function poisson(lam) {
  const d = {
    name: 'poisson', discrete: true, params: { lam },
    logpdf: k => (k < 0 || !Number.isInteger(k) ? -Infinity : (k === 0 ? 0 : k * Math.log(lam)) - lam - lfactorial(k)),
    pdf(k) { return Math.exp(this.logpdf(k)); },
    cdf(k) { k = Math.floor(k); return k < 0 ? 0 : igamma(k + 1, lam, true); },
    mean: lam, variance: lam,
  };
  d.support = () => [0, Math.max(10, Math.ceil(lam + 6 * Math.sqrt(lam) + 4))];
  d.quantile = q => countQuantile(d, q);
  d.range = d.support;
  return d;
}

// Urn with N items, K successes, n drawn without replacement; X = successes drawn.
export function hypergeometric(N, K, n) {
  const lo = Math.max(0, n - (N - K)), hi = Math.min(n, K);
  const d = {
    name: 'hypergeometric', discrete: true, params: { N, K, n },
    logpdf(k) {
      if (k < lo || k > hi || !Number.isInteger(k)) return -Infinity;
      return lchoose(K, k) + lchoose(N - K, n - k) - lchoose(N, n);
    },
    pdf(k) { return Math.exp(this.logpdf(k)); },
    cdf(k) {
      k = Math.floor(k);
      let s = 0;
      for (let i = lo; i <= Math.min(k, hi); i++) s += this.pdf(i);
      return Math.min(1, s);
    },
    sf(k) { // P(X >= k)
      let s = 0;
      for (let i = Math.max(lo, Math.ceil(k)); i <= hi; i++) s += this.pdf(i);
      return Math.min(1, s);
    },
    support: () => [lo, hi],
    mean: (n * K) / N,
    variance: N > 1 ? (n * (K / N) * (1 - K / N) * (N - n)) / (N - 1) : 0,
  };
  d.quantile = q => discreteQuantile(d, q, lo, hi);
  d.range = d.support;
  return d;
}

export function betaBinomial(n, a, b) {
  const d = {
    name: 'betaBinomial', discrete: true, params: { n, a, b },
    logpdf(k) {
      if (k < 0 || k > n || !Number.isInteger(k)) return -Infinity;
      return lchoose(n, k) + lbeta(k + a, n - k + b) - lbeta(a, b);
    },
    pdf(k) { return Math.exp(this.logpdf(k)); },
    cdf(k) { let s = 0; for (let i = 0; i <= Math.min(Math.floor(k), n); i++) s += this.pdf(i); return Math.min(1, s); },
    support: () => [0, n],
    mean: (n * a) / (a + b),
    variance: (n * a * b * (a + b + n)) / ((a + b) ** 2 * (a + b + 1)),
  };
  d.quantile = q => discreteQuantile(d, q, 0, n);
  d.range = d.support;
  return d;
}

// Gamma-Poisson with mean mu and dispersion phi: variance = mu + mu^2 / phi.
export function negBinomial(mu, phi) {
  const d = {
    name: 'negBinomial', discrete: true, params: { mu, phi },
    logpdf(k) {
      if (k < 0 || !Number.isInteger(k)) return -Infinity;
      if (mu === 0) return k === 0 ? 0 : -Infinity;
      return lgamma(k + phi) - lfactorial(k) - lgamma(phi) + phi * Math.log(phi / (phi + mu)) + k * Math.log(mu / (phi + mu));
    },
    pdf(k) { return Math.exp(this.logpdf(k)); },
    cdf(k) { return k < 0 ? 0 : ibeta(phi / (phi + mu), phi, Math.floor(k) + 1); },
    mean: mu, variance: mu + (mu * mu) / phi,
  };
  d.support = () => [0, Math.max(10, Math.ceil(mu + 6 * Math.sqrt(d.variance) + 4))];
  d.quantile = q => countQuantile(d, q);
  d.range = d.support;
  return d;
}

export function bernoulli(p) { return binomial(1, p); }

export const families = { normal, studentT, uniform, exponential, gamma, beta, binomial, poisson, hypergeometric, betaBinomial, negBinomial };
