// The numbers behind the fieldwork sites. Pure: a seed in, data out, so every
// figure a site shows can be checked (test/fieldwork.test.mjs). Each site is an
// optional experiment in the world; none of this touches lessons or review.

import { RNG } from '../../../engine/rng.js';

const mean = xs => xs.reduce((s, v) => s + v, 0) / xs.length;

// ---- 1. the long run: shells left by waves, each hollow side up with probability p
export function longRun(seed, p = 0.3, n = 1000) {
  const rng = new RNG(seed), draws = [], running = [];
  let s = 0;
  for (let i = 0; i < n; i++) { const d = rng.bernoulli(p); draws.push(d); s += d; running.push(s / (i + 1)); }
  return { p, draws, running };
}
// the typical gap between the share after n trials and p
export const shareSd = (p, n) => Math.sqrt((p * (1 - p)) / n);

// ---- 2. two nets: a bay of two waters, and two ways to sample it
export const BAY = { shallows: { part: 0.2, striped: 0.7 }, deep: { part: 0.8, striped: 0.2 } };
export const bayShare = () => BAY.shallows.part * BAY.shallows.striped + BAY.deep.part * BAY.deep.striped;
// how: 'stage' nets only the shallows; 'lot' nets spots drawn by lot over the whole bay
export function castNet(seed, how, n) {
  const rng = new RNG(seed);
  let striped = 0;
  for (let i = 0; i < n; i++) {
    const water = how === 'stage' || rng.uniform() < BAY.shallows.part ? BAY.shallows : BAY.deep;
    striped += rng.bernoulli(water.striped);
  }
  return { n, striped, share: striped / n };
}
export const netLaw = (how, n) => { const m = how === 'stage' ? BAY.shallows.striped : bayShare(); return { mean: m, sd: shareSd(m, n) }; };

// ---- 3. the lighthouse log: three explanations, updated one night at a time
export const HYPOTHESES = [
  { id: 'careless', name: 'The keeper forgets to trim it', out: { fog: 0.2, clear: 0.2 } },
  { id: 'damp', name: 'Damp gets into the wick', out: { fog: 0.6, clear: 0.05 } },
  { id: 'draught', name: 'A draught on clear nights', out: { fog: 0.05, clear: 0.4 } },
];
export const likelihood = (h, night) => (night.lamp === 'out' ? h.out[night.weather] : 1 - h.out[night.weather]);
export function logbook(seed, n = 12, truth = 'damp') {
  const rng = new RNG(seed), h = HYPOTHESES.find(q => q.id === truth);
  return Array.from({ length: n }, () => { const weather = rng.uniform() < 0.45 ? 'fog' : 'clear'; return { weather, lamp: rng.uniform() < h.out[weather] ? 'out' : 'lit' }; });
}
export function update(prior, night) {
  const w = HYPOTHESES.map((h, i) => prior[i] * likelihood(h, night)), z = w.reduce((s, v) => s + v, 0);
  return w.map(v => v / z);
}
export function posteriors(nights, prior = HYPOTHESES.map(() => 1 / HYPOTHESES.length)) {
  const out = [prior];
  for (const n of nights) out.push(update(out[out.length - 1], n));
  return out;
}

// ---- 4. the tide gauge: a trend, noise, and two ways to follow twelve readings
export const GAUGE = { level: 2, rise: 0.6, noise: 0.9 };
export function gauge(seed, n = 12) {
  const rng = new RNG(seed);
  const draw = () => Array.from({ length: n }, () => { const x = rng.unif(0.3, 9.7); return { x, y: GAUGE.level + GAUGE.rise * x + rng.normal(0, GAUGE.noise) }; }).sort((a, b) => a.x - b.x);
  return { old: draw(), fresh: draw() };
}
export function leastSquares(pts) {
  const mx = mean(pts.map(p => p.x)), my = mean(pts.map(p => p.y));
  const sxy = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0), sxx = pts.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  const rise = sxy / sxx;
  return { level: my - rise * mx, rise };
}
export const lineAt = (line, x) => line.level + line.rise * x;
// the curve that passes through every old reading: straight from each to the next, level beyond the ends
export function dotsAt(pts, x) {
  if (x <= pts[0].x) return pts[0].y;
  if (x >= pts[pts.length - 1].x) return pts[pts.length - 1].y;
  const i = pts.findIndex(p => p.x >= x), a = pts[i - 1], b = pts[i];
  return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1);
}
export const miss = (predict, pts) => Math.sqrt(mean(pts.map(p => (p.y - predict(p.x)) ** 2)));

// ---- 5. the sluices: a reservoir feeds two channels; seeing A against setting A
export const WORKS = { a: { base: 5, rain: 1.5, noise: 0.5 }, b: { base: 4, rain: 1.2, noise: 0.5 } };
// setA: null to let the weather set A, or the level it is held at by hand
export function channels(seed, n = 40, setA = null) {
  const rng = new RNG(seed);
  return Array.from({ length: n }, () => {
    const rain = rng.normal(0, 1);
    const a = setA === null ? WORKS.a.base + WORKS.a.rain * rain + rng.normal(0, WORKS.a.noise) : setA;
    return { rain, a, b: WORKS.b.base + WORKS.b.rain * rain + rng.normal(0, WORKS.b.noise) };
  });
}
export function corr(rows, p = 'a', q = 'b') {
  const mp = mean(rows.map(r => r[p])), mq = mean(rows.map(r => r[q]));
  let spq = 0, spp = 0, sqq = 0;
  for (const r of rows) { spq += (r[p] - mp) * (r[q] - mq); spp += (r[p] - mp) ** 2; sqq += (r[q] - mq) ** 2; }
  return spq / Math.sqrt(spp * sqq);
}
// the correlation the weather alone produces between A and B
export const worksCorr = () => (WORKS.a.rain * WORKS.b.rain) / Math.sqrt((WORKS.a.rain ** 2 + WORKS.a.noise ** 2) * (WORKS.b.rain ** 2 + WORKS.b.noise ** 2));
export const meanB = rows => mean(rows.map(r => r.b));

// ---- 6. the beam frame: a linear map of the plane, set by where it sends e1 and e2
export const apply = (M, [x, y]) => [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y];
export const det = M => M[0][0] * M[1][1] - M[0][1] * M[1][0];
export const FIGURE = [[0, 0], [1, 0], [1, 0.4], [0.4, 0.4], [0.4, 1], [0, 1]];
export const TARGETS = [
  { M: [[0, -1], [1, 0]], name: 'a quarter turn' },
  { M: [[1, 1], [0, 1]], name: 'a shear' },
  { M: [[2, 0], [0, 1]], name: 'a stretch' },
  { M: [[-1, 0], [0, 1]], name: 'a flip' },
  { M: [[1, -1], [1, 1]], name: 'a turn and a stretch' },
  { M: [[2, 1], [0, -1]], name: 'a stretch, a shear and a flip' },
];
export const targetFor = seed => TARGETS[new RNG(seed).int(TARGETS.length)];
export const sameMap = (A, B) => A.every((r, i) => r.every((v, j) => v === B[i][j]));

// Compare on the same held-out observations. The boundary is in water-level
// units and is shown before the learner chooses a prediction.
export const gaugeTolerance = 0.1;
export function gaugeResult(line, curve) {
  return Math.abs(line - curve) <= gaugeTolerance + Number.EPSILON * Math.max(line,curve) ? 2 : line < curve ? 0 : 1;
}

export function areaReading(matrix) {
  const d = det(matrix);
  if (d === 0) return 'Determinant 0. The figure collapses to a line or point with zero area.';
  return `Determinant ${d}. Areas are multiplied by ${Math.abs(d)}. Orientation is ${d < 0 ? 'reversed' : 'preserved'}.`;
}
