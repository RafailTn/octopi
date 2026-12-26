// Descriptive summaries of data and of posterior draws.

export const sum = xs => { let s = 0; for (const x of xs) s += x; return s; };
export const mean = xs => sum(xs) / xs.length;

export function variance(xs, ddof = 1) {
  const m = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) * (x - m);
  return s / (xs.length - ddof);
}
export const sd = (xs, ddof = 1) => Math.sqrt(variance(xs, ddof));
export const se = xs => sd(xs) / Math.sqrt(xs.length);

export const sorted = xs => Array.from(xs).sort((a, b) => a - b);

// Linear-interpolation quantile (numpy default, R type 7). Accepts presorted input.
export function quantile(xs, p, isSorted = false) {
  const s = isSorted ? xs : sorted(xs);
  if (s.length === 0) return NaN;
  const h = (s.length - 1) * p;
  const lo = Math.floor(h), hi = Math.ceil(h);
  return s[lo] + (h - lo) * (s[hi] - s[lo]);
}
export const median = xs => quantile(xs, 0.5);

// Percentile (equal-tailed) interval.
export function pi(xs, prob = 0.89) {
  const s = sorted(xs), a = (1 - prob) / 2;
  return [quantile(s, a, true), quantile(s, 1 - a, true)];
}

// Highest posterior density interval: the narrowest window holding `prob` of the draws.
export function hpdi(xs, prob = 0.89) {
  const s = sorted(xs), n = s.length;
  // Both endpoints count, so a window of m draws spans m - 1 indices.
  const k = Math.max(0, Math.ceil(prob * n) - 1);
  let best = 0, width = Infinity;
  for (let i = 0; i + k < n; i++) {
    const w = s[i + k] - s[i];
    if (w < width) { width = w; best = i; }
  }
  return [s[best], s[Math.min(n - 1, best + k)]];
}

export function min(xs) { let m = Infinity; for (const x of xs) if (x < m) m = x; return m; }
export function max(xs) { let m = -Infinity; for (const x of xs) if (x > m) m = x; return m; }
export function argmin(xs) { let j = 0; for (let i = 1; i < xs.length; i++) if (xs[i] < xs[j]) j = i; return j; }
export function argmax(xs) { let j = 0; for (let i = 1; i < xs.length; i++) if (xs[i] > xs[j]) j = i; return j; }

export function covariance(xs, ys) {
  const mx = mean(xs), my = mean(ys);
  let s = 0;
  for (let i = 0; i < xs.length; i++) s += (xs[i] - mx) * (ys[i] - my);
  return s / (xs.length - 1);
}
export const cor = (xs, ys) => covariance(xs, ys) / (sd(xs) * sd(ys));

export function ranks(xs) {
  const idx = xs.map((x, i) => i).sort((a, b) => xs[a] - xs[b]);
  const r = new Array(xs.length);
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && xs[idx[j + 1]] === xs[idx[i]]) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) r[idx[k]] = avg;
    i = j + 1;
  }
  return r;
}
export const spearman = (xs, ys) => cor(ranks(xs), ranks(ys));

export function standardize(xs) {
  const m = mean(xs), s = sd(xs);
  return xs.map(x => (x - m) / s);
}

export function histogram(xs, { bins = 30, lo = min(xs), hi = max(xs) } = {}) {
  const counts = new Array(bins).fill(0);
  const w = (hi - lo) / bins || 1;
  for (const x of xs) {
    if (x < lo || x > hi) continue;
    counts[Math.min(bins - 1, Math.floor((x - lo) / w))]++;
  }
  return { counts, lo, hi, width: w, edges: Array.from({ length: bins + 1 }, (_, i) => lo + i * w) };
}

export function tabulate(xs) {
  const m = new Map();
  for (const x of xs) m.set(x, (m.get(x) || 0) + 1);
  return m;
}

// Gaussian kernel density estimate on a grid (Silverman bandwidth by default).
export function kde(xs, { n = 200, lo, hi, bw } = {}) {
  const s = sd(xs), len = xs.length;
  const iqr = quantile(xs, 0.75) - quantile(xs, 0.25);
  const h = bw || 0.9 * Math.min(s, iqr / 1.34 || s) * Math.pow(len, -0.2) || 1e-3;
  lo = lo ?? min(xs) - 3 * h;
  hi = hi ?? max(xs) + 3 * h;
  const x = Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
  const c = 1 / (len * h * Math.sqrt(2 * Math.PI));
  const y = x.map(g => {
    let t = 0;
    for (const v of xs) { const z = (g - v) / h; t += Math.exp(-0.5 * z * z); }
    return t * c;
  });
  return { x, y, bw: h };
}

export const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => (n === 1 ? a : a + ((b - a) * i) / (n - 1)));
export const range = (n, start = 0) => Array.from({ length: n }, (_, i) => start + i);

export function groupBy(rows, key) {
  const f = typeof key === 'function' ? key : r => r[key];
  const m = new Map();
  for (const r of rows) {
    const k = f(r);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return m;
}

export const round = (x, d = 2) => { const f = 10 ** d; return Math.round(x * f) / f; };
