import { md, fmt, num } from '../../../app/runtime/md.js';

const vec = v => `(${v.join(', ')})`;

// The plane is drawn with one scale on both axes, so that distances and right angles look right.
const W = 640, H = 460, YR = [0, 9], XMID = 5.75;
const XSPAN = ((YR[1] - YR[0]) * (W - 58 - 18)) / (H - 14 - 46);
const XR = [XMID - XSPAN / 2, XMID + XSPAN / 2];

const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1];
// The part of the line n.x = off (n a unit vector) that lies inside the plot, as a segment.
const lineIn = (n, off, extra = {}) => {
  const p = [n[0] * off, n[1] * off], d = [-n[1], n[0]];
  let t0 = -Infinity, t1 = Infinity;
  for (const k of [0, 1]) {
    const [lo, hi] = k === 0 ? XR : YR;
    if (Math.abs(d[k]) < 1e-12) { if (p[k] < lo || p[k] > hi) return []; continue; }
    const a = (lo - p[k]) / d[k], b = (hi - p[k]) / d[k];
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  return t0 < t1 ? [{ x1: p[0] + t0 * d[0], y1: p[1] + t0 * d[1], x2: p[0] + t1 * d[0], y2: p[1] + t1 * d[1], ...extra }] : [];
};
// A separating line with its two margin lines at distance m.
const lineWithMargins = (n, off, m) => [
  ...lineIn(n, off, { color: 2, width: 2.5 }),
  ...(m > 0 ? [...lineIn(n, off + m, { color: 2, dash: '6 4' }), ...lineIn(n, off - m, { color: 2, dash: '6 4' })] : []),
];
// The two classes as dots, with a ring behind the points listed in `ringed`.
const classDots = (X, y, ringed = []) => {
  const pick = lab => X.filter((_, i) => y[i] === lab);
  const rx = ringed.map(i => X[i][0]), ry = ringed.map(i => X[i][1]);
  return [
    { xs: rx, ys: ry, color: 'var(--foreground)', r: 9, opacity: 1, ring: false },
    { xs: rx, ys: ry, color: 'var(--background)', r: 7, opacity: 1, ring: false },
    { xs: pick(1).map(p => p[0]), ys: pick(1).map(p => p[1]), color: 0, r: 4.5, opacity: 1 },
    { xs: pick(-1).map(p => p[0]), ys: pick(-1).map(p => p[1]), color: 1, r: 4.5, opacity: 1 },
  ];
};
const LEGEND = [
  { label: 'sound (+1)', color: 0, kind: 'dot' },
  { label: 'faulty (−1)', color: 1, kind: 'dot' },
  { label: 'separating line', color: 2, kind: 'line' },
];
const MARGIN_KEY = { label: 'margin lines', color: 2, kind: 'line', dash: true };
const RING_KEY = { label: 'ringed: support vector', color: 'var(--foreground)', kind: 'dot' };
const frame = { x: XR, y: YR, xLabel: 'measurement x₁', yLabel: 'measurement x₂' };
const base = { width: W, height: H };

// Hook: three lines that all separate the training parts.
const threeLines = c => ({
  type: 'fnplot',
  params: {
    ...base,
    view: () => ({
      ...frame,
      points: classDots(c.X, c.y),
      segments: c.candidates.flatMap(l => lineIn(c.hard.n, l.off, { color: 2, width: 2 })),
      texts: c.candidates.map(l => { const sg = lineIn(c.hard.n, l.off)[0]; return { x: sg.x2, y: sg.y2, text: l.name, dx: -4, dy: 16, anchor: 'end' }; }),
      legend: LEGEND,
    }),
  },
});

// Explore: tilt and shift a line; the margin is the distance to the nearest part.
const tiltFigure = c => ({
  type: 'fnplot',
  params: {
    ...base,
    controls: [
      { id: 'tilt', label: 'tilt of the line (degrees)', min: 0, max: 180, step: 0.5, value: c.start.tilt },
      { id: 'shift', label: 'shift', min: -3, max: 3, step: 0.05, value: c.start.shift },
    ],
    view: s => {
      const g = c.geometry(s.tilt, s.shift), p = c.X[g.nearest];
      const target = c.goalShare * c.hard.margin;
      const status = g.margin >= target ? 'Target reached.' : target - g.margin < 0.01 ? 'Just below target. Adjust the tilt or shift a little.' : 'Below target.';
      const foot = [p[0] - g.signed[g.nearest] * g.n[0], p[1] - g.signed[g.nearest] * g.n[1]];
      return {
        ...frame,
        points: classDots(c.X, c.y, g.margin > 0 ? [g.nearest] : []),
        segments: [...lineWithMargins(g.n, g.off, g.margin), ...(g.margin > 0 ? [{ x1: p[0], y1: p[1], x2: foot[0], y2: foot[1], color: 'var(--foreground)', width: 1.5 }] : [])],
        legend: [...LEGEND, MARGIN_KEY],
        readout: g.margin > 0
          ? md`Every part is on its own side. The nearest part (ringed) is **${g.margin.toFixed(5)}** from the line. The target is **${target.toFixed(5)}**. ${status} The largest possible margin is ${c.hard.margin.toFixed(5)}.`
          : md`**${g.wrong}** part${g.wrong === 1 ? ' is' : 's are'} on the wrong side of the line, so it has no margin. Largest possible margin: ${num(c.hard.margin, 2)}.`,
        out: { margin: g.margin, wrong: g.wrong },
      };
    },
  },
});

// Name: the maximum-margin line, its normal vector and its support vectors.
const solvedFigure = c => ({
  type: 'fnplot',
  params: {
    ...base,
    view: () => {
      const { n, off, margin, support } = c.hard, a = c.arrow;
      return {
        ...frame,
        points: classDots(c.X, c.y, support),
        segments: [...lineWithMargins(n, off, margin), { x1: a.from[0], y1: a.from[1], x2: a.to[0], y2: a.to[1], color: 'var(--foreground)', width: 2 }],
        texts: [{ x: a.to[0], y: a.to[1], text: 'w', dx: 6, dy: 4 }],
        legend: [...LEGEND, MARGIN_KEY, RING_KEY],
        readout: md`Margin **${num(margin, 2)}**: the distance from the separating line to each margin line. ${support.length} support vectors.`,
      };
    },
  },
});

// Practice: one extra sound part to drag; the classifier is refitted at every move.
const dragFigure = c => ({
  type: 'fnplot',
  params: {
    ...base,
    points: [{ x: c.extra.start[0], y: c.extra.start[1], color: 0 }],
    view: s => {
      const q = s.points[0], f = c.refit([q.x, q.y]);
      return {
        ...frame,
        points: classDots(f.X, f.y, f.support),
        segments: [...lineIn(c.hard.n, c.hard.off, { color: 'var(--foreground)', width: 1.5, dash: '2 4' }), ...lineWithMargins(f.n, f.off, f.margin)],
        texts: [{ x: q.x, y: q.y, text: 'new part', dx: 10, dy: -8 }],
        legend: [...LEGEND, MARGIN_KEY, { label: 'line before the new part', color: 'var(--foreground)', kind: 'line', dash: true }, RING_KEY],
        readout: md`Margin before the new part: ${num(c.hard.margin, 2)}. Now: **${num(f.margin, 2)}**. The separating line has **${f.moved ? 'moved' : 'not moved'}**.`,
        out: { moved: f.moved, margin: f.margin, inside: f.inside },
      };
    },
  },
});

// Practice: the soft margin for a short list of values of C, fitted once in setup.
const softFigure = c => ({
  type: 'fnplot',
  params: {
    ...base,
    controls: [{ id: 'k', label: 'C', min: 0, max: c.soft.length - 1, step: 1, value: c.softStart, format: i => String(c.soft[i].C) }],
    view: s => {
      const f = c.soft[s.k];
      return {
        ...frame,
        points: classDots(c.X2, c.y2, f.support),
        segments: [
          ...lineWithMargins(f.n, f.off, f.margin),
          ...f.slackSegments.map(g => ({ ...g, color: 'var(--foreground)', width: 1.5 })),
        ],
        legend: [...LEGEND, MARGIN_KEY, RING_KEY],
        readout: md`C = **${f.C}**: margin **${num(f.margin, 2)}**, ${f.violations} part${f.violations === 1 ? '' : 's'} past their margin line (${f.wrong} on the wrong side of the separating line), total slack ${num(f.slack, 2)}.`,
        out: { C: f.C, margin: f.margin, violations: f.violations },
      };
    },
  },
});

export default {
  id: 'mm32-svm-margin',
  title: 'Separating hyperplanes and the margin',
  track: 'maths',
  minutes: 15,
  question: 'Many straight lines separate two groups of points without a single error. Which one should a classifier use, and which points decide it?',
  summary: 'Classify with the sign of wᵀx + b, measure distances to the hyperplane, find the maximum-margin separator and its support vectors, and trade margin against violations with C.',
  prereqs: ['mm07-norms-inner-products', 'mm08-angles-orthogonality', 'mm09-projections', 'mm25-convexity'],
  sources: [{ book: 'mml', chapter: 12, section: '12.1' }, { book: 'mml', chapter: 12, section: '12.2' }],
  misconceptions: {
    'large-c-more-tolerant': 'Thinking a larger C makes the soft margin more tolerant of violations',
    'score-is-distance': 'Reading wᵀx + b as a distance without dividing by the length of w',
  },

  setup({ E }) {
    const ml = E.ml, r1 = v => Math.round(v * 10) / 10;
    const unit = f => { const nw = Math.hypot(f.w[0], f.w[1]); return { n: [f.w[0] / nw, f.w[1] / nw], off: -f.b / nw, margin: 1 / nw }; };

    // 20 simulated parts, two measurements each: faulty (-1) and sound (+1).
    const rng = new E.RNG('svm-b');
    const X = [], y = [];
    for (let i = 0; i < 10; i++) { X.push([r1(rng.normal(3.2, 1.0)), r1(rng.normal(5.4, 0.9))]); y.push(-1); }
    for (let i = 0; i < 10; i++) { X.push([r1(rng.normal(7.6, 1.0)), r1(rng.normal(2.6, 0.9))]); y.push(1); }

    const hardFit = ml.svmLinear(X, y, { C: Infinity });
    const hard = { ...unit(hardFit), w: hardFit.w, b: hardFit.b, support: hardFit.support };
    hard.tilt = (Math.atan2(hard.n[0], -hard.n[1]) * 180) / Math.PI;

    // A line given by its tilt (degrees) and its shift from a fixed pivot.
    const pivot = [XMID, 4.4];
    const geometry = (tilt, shift) => {
      const phi = (tilt * Math.PI) / 180, n = [Math.sin(phi), -Math.cos(phi)], off = dot2(n, pivot) + shift;
      const signed = X.map((p, i) => y[i] * (dot2(n, p) - off));
      const margin = Math.min(...signed);
      return { n, off, signed, margin, nearest: signed.indexOf(margin), wrong: signed.filter(d => d < 0).length };
    };
    const start = { tilt: 90, shift: 0 };
    const solTilt = Math.round(hard.tilt * 2) / 2;
    const solPhi = (solTilt * Math.PI) / 180;
    const solShift = Math.round((hard.off - dot2([Math.sin(solPhi), -Math.cos(solPhi)], pivot)) / 0.05) * 0.05;
    const goalShare = 0.95;

    // Hook: three parallel lines, all separating the parts.
    const candidates = [
      { name: 'A', off: hard.off - 0.75 * hard.margin },
      { name: 'B', off: hard.off },
      { name: 'C', off: hard.off + 0.75 * hard.margin },
    ].map(l => ({ ...l, margin: Math.min(...X.map((p, i) => y[i] * (dot2(hard.n, p) - l.off))) }));

    // The normal vector, drawn from a point on the separating line.
    const along = [-hard.n[1], hard.n[0]];
    const onLine = (dist, t) => [hard.n[0] * (hard.off + dist) + (dot2(along, pivot) + t) * along[0], hard.n[1] * (hard.off + dist) + (dot2(along, pivot) + t) * along[1]];
    const arrow = { from: onLine(0, -2.2), to: onLine(1.1, -2.2) };

    // One more sound part, to drag. A large finite C reproduces the hard margin while the data stay separable.
    const refit = q => {
      const Xq = X.concat([q]), yq = y.concat([1]);
      const f = ml.svmLinear(Xq, yq, { C: 1000, steps: 30000 }), u = unit(f);
      const moved = Math.abs(u.off - hard.off) > 1e-3 || Math.abs(u.n[0] - hard.n[0]) > 1e-3 || Math.abs(u.n[1] - hard.n[1]) > 1e-3;
      return { ...u, X: Xq, y: yq, support: f.support, moved, inside: dot2(hard.n, q) - hard.off < hard.margin };
    };
    const extra = { start: [10.5, 1.5], sol: onLine(0.4 * hard.margin, -1).map(r1) };
    const extraStartFit = refit(extra.start), extraSolFit = refit(extra.sol);

    // Soft margin: two parts that sit among the other group.
    const X2 = X.concat([[5.9, 3.6], [5.2, 4.6]]), y2 = y.concat([-1, 1]);
    const soft = [0.01, 0.03, 0.1, 0.3, 1, 10].map(C => {
      const f = ml.svmLinear(X2, y2, { C }), u = unit(f);
      const xi = X2.map((p, i) => Math.max(0, 1 - y2[i] * f.decision(p)));
      const slackSegments = [];
      xi.forEach((v, i) => { if (v > 1e-6) slackSegments.push({ x1: X2[i][0], y1: X2[i][1], x2: X2[i][0] + y2[i] * v * u.margin * u.n[0], y2: X2[i][1] + y2[i] * v * u.margin * u.n[1] }); });
      return { C, ...u, support: f.support, slack: E.summary.sum(xi), violations: xi.filter(v => v > 1e-6).length, wrong: xi.filter(v => v > 1 + 1e-9).length, slackSegments };
    });
    const softStart = 4;

    // Worked example and practice: clean numbers.
    const ex = { w: [3, 4], b: -10, p: [4, 2], q: [1, 1] };
    ex.norm = Math.hypot(...ex.w);
    ex.fp = dot2(ex.w, ex.p) + ex.b; ex.fq = dot2(ex.w, ex.q) + ex.b;
    ex.dp = ex.fp / ex.norm; ex.dq = Math.abs(ex.fq) / ex.norm;
    ex.fp2 = dot2(ex.w.map(v => 2 * v), ex.p) + 2 * ex.b;

    const p1 = { w: [4, -3], b: -1, x: [3, -2] };
    p1.norm = Math.hypot(...p1.w); p1.f = dot2(p1.w, p1.x) + p1.b; p1.d = p1.f / p1.norm;

    const p2 = { w: [1.5, 2] };
    p2.norm = Math.hypot(...p2.w); p2.margin = 1 / p2.norm;

    // Hinge loss.
    const hinge = [{ y: 1, f: 2.5 }, { y: 1, f: 0.4 }, { y: -1, f: 0.5 }].map(r => ({ ...r, loss: Math.max(0, 1 - r.y * r.f) }));

    // Transfer: one feature.
    const t = { neg: [1, 2, 3], pos: [7, 9, 10] };
    const tf = ml.svmLinear([...t.neg, ...t.pos].map(v => [v]), [-1, -1, -1, 1, 1, 1], { C: Infinity });
    t.threshold = -tf.b / tf.w[0]; t.margin = tf.margin;
    t.support = tf.support.map(i => [...t.neg, ...t.pos][i]);
    t.meanMid = (E.summary.mean(t.neg) + E.summary.mean(t.pos)) / 2;

    return {
      X, y, hard, pivot, geometry, start, solTilt, solShift, goalShare, candidates, arrow, refit, extra, extraStartFit, extraSolFit,
      X2, y2, soft, softStart, ex, p1, p2, hinge, t,
    };
  },

  claims: [
    c => c.X.every(p => p[0] > XR[0] + 0.3 && p[0] < XR[1] - 0.3 && p[1] > YR[0] + 0.3 && p[1] < YR[1] - 0.3),
    c => c.hard.support.length === 3 && c.hard.margin > 1.5,
    // every training point is at least the margin away, and the support vectors exactly that far
    c => c.X.every((p, i) => c.y[i] * (dot2(c.hard.n, p) - c.hard.off) > c.hard.margin - 1e-6),
    c => c.hard.support.every(i => Math.abs(c.y[i] * (dot2(c.hard.n, c.X[i]) - c.hard.off) - c.hard.margin) < 1e-6),
    c => c.geometry(c.start.tilt, c.start.shift).margin < c.goalShare * c.hard.margin,
    c => c.geometry(c.solTilt, c.solShift).margin >= c.goalShare * c.hard.margin,
    c => c.candidates.every(l => l.margin > 0) && c.candidates[1].margin > 3 * c.candidates[0].margin && c.candidates[1].margin > 3 * c.candidates[2].margin,
    c => !c.extraStartFit.moved && Math.abs(c.extraStartFit.margin - c.hard.margin) < 1e-4,
    c => c.extraSolFit.moved && c.extraSolFit.inside && c.extraSolFit.margin < c.hard.margin - 0.05,
    c => c.extra.sol.every((v, k) => v > (k ? YR : XR)[0] && v < (k ? YR : XR)[1]),
    // larger C: narrower margin, fewer or equally many violations
    c => c.soft.every((f, i) => i === 0 || (f.margin <= c.soft[i - 1].margin + 1e-9 && f.violations <= c.soft[i - 1].violations)),
    c => c.soft[0].margin > 2 * c.soft[c.soft.length - 1].margin && c.soft[0].violations > c.soft[c.soft.length - 1].violations + 5,
    c => c.soft.every(f => f.wrong >= 1),
    c => c.ex.fp === 10 && c.ex.norm === 5 && c.ex.dp === 2 && c.ex.fq === -3 && Math.abs(c.ex.dq - 0.6) < 1e-12 && c.ex.fp2 === 20,
    c => c.p1.f === 17 && c.p1.norm === 5 && Math.abs(c.p1.d - 3.4) < 1e-12,
    c => c.p2.norm === 2.5 && Math.abs(c.p2.margin - 0.4) < 1e-12,
    c => c.hinge[0].loss === 0 && Math.abs(c.hinge[1].loss - 0.6) < 1e-12 && c.hinge[2].loss === 1.5,
    c => Math.abs(c.t.threshold - 5) < 1e-6 && Math.abs(c.t.margin - 2) < 1e-6 && c.t.support.join() === '3,7' && Math.abs(c.t.meanMid - 5) > 0.2,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A rule from twenty parts',
      body: c => md`
A production line measures two quantities, $x_1$ and $x_2$, on every part. For ${c.X.length} parts (simulated here) you also know the outcome of a slow manual inspection: ${c.y.filter(v => v === 1).length} were **sound** and ${c.y.filter(v => v === -1).length} were **faulty**.

You want a rule that takes the two measurements of a new part and says which group it belongs to. The simplest rule is a straight line across the plane of measurements: sound on one side, faulty on the other.

The two groups are well apart, so many different lines put every one of the ${c.X.length} parts on its own side.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Three lines, no errors',
      body: md`
Each of the lines A, B and C classifies all twenty inspected parts correctly.

New parts will come with slightly different measurements. Which line would you trust most with them?`,
      widget: c => threeLines(c),
      options: [
        { text: 'B: it stays as far as it can from both groups', correct: true, why: md`A new sound part will fall near the old sound parts, not exactly on them. A line that keeps its distance from both groups leaves the most room for that scatter.` },
        { text: 'All three equally: each makes zero errors on the inspected parts', why: md`They are equal on the twenty parts you have. They differ in how small a change in a measurement carries a part across the line.` },
        { text: 'A or C: a line close to one group pins that group down best', why: md`A line that passes close to a group is crossed by the first new part of that group that falls a little outside the old ones.` },
      ],
      reveal: md`The distance a line keeps from the nearest point is its margin. Next you will make it as large as it can be.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Make the margin as wide as possible',
      body: md`
Two sliders tilt and shift the solid line. The dashed lines run parallel to it on both sides, as far out as they can go before touching a part. The short stroke joins the line to the nearest part, which is ringed.

The readout gives that smallest distance. If a part is on the wrong side, there is no margin at all.`,
      widget: c => tiltFigure(c),
      goal: c => `Keep every part on its own side and bring the margin to at least ${Math.round(c.goalShare * 100)}% of the largest possible (about ${(c.goalShare * c.hard.margin).toFixed(5)}).`,
      done: (c, w) => w.margin >= c.goalShare * c.hard.margin,
      solution: c => ({ tilt: c.solTilt, shift: c.solShift }),
      feedback: {
        right: (c, w) => md`
Your margin is ${w.margin.toFixed(5)}. The largest possible is ${c.hard.margin.toFixed(5)}. At the best line, parts from **both** groups touch the dashed lines at once. Tilting or shifting from there brings the line closer to one of them.

Only those few touching parts stop you. The other parts could be anywhere behind the dashed lines.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'A classifier from a line',
      body: md`
A line in the plane is the set of points where

$$\qc{w^\top x + b = 0}$$

for a vector $w$ and a number $b$. In more than two dimensions the same equation describes a plane or, in general, a **hyperplane**. The vector $w$ is perpendicular to it: for two points $x$ and $x'$ on the line, $w^\top(x - x') = 0$.

The **linear classifier** computes $f(x) = w^\top x + b$ and answers with its sign: [[a:class $+1$]] where $f(x) > 0$, the side $w$ points to, and [[b:class $-1$]] where $f(x) < 0$.

The size of $f(x)$ carries information as well. Projecting onto the unit vector $w / \|w\|$ gives the **distance** of a point from [[c:the line]], with a sign for the side:

$$\text{distance} = \frac{w^\top x + b}{\|w\|}$$

With labels $y_i = \pm 1$, the number $y_i\,(w^\top x_i + b) / \|w\|$ is positive when point $i$ is on its own side, and says how far.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Margin and support vectors',
      body: c => md`
The **margin** of a separating line is the distance from it to the nearest training point. The **maximum-margin** line is the separating line whose margin is largest: the one you found by hand, shown here as computed.

The training points at exactly that distance, on the dashed **margin lines**, are the **support vectors**. Here there are ${c.hard.support.length}. They alone determine the line: move or delete any other point without crossing a margin line, and nothing changes.

Scaling $w$ and $b$ by a common factor does not move the line, so the scale can be fixed by asking that $y_i\,(w^\top x_i + b) = 1$ at the support vectors. The margin lines are then $w^\top x + b = \pm 1$, the margin is $1 / \|w\|$, and the widest margin is found by solving

$$\min_{w,\,b}\ \tfrac{1}{2}\|w\|^2 \quad \text{subject to} \quad y_i\,(w^\top x_i + b) \ge 1 \ \text{for all } i$$

This is a convex problem, so it has one optimum. A classifier built this way is a **support vector machine** (SVM).`,
      widget: c => solvedFigure(c),
    },
    {
      kind: 'predict', phase: 'name',
      title: 'When no line separates: the soft margin',
      body: md`
Real groups overlap, and then no line satisfies every constraint. The **soft margin** lets point $i$ fall short of its margin line by a **slack** $\xi_i \ge 0$, and charges for it:

$$\min_{w,\,b,\,\xi}\ \tfrac{1}{2}\|w\|^2 + C \sum_i \xi_i$$

$$\text{subject to} \quad y_i\,(w^\top x_i + b) \ge 1 - \xi_i, \quad \xi_i \ge 0$$

A point beyond its margin line has $\xi_i = 0$. A point between its margin line and the separating line has $0 < \xi_i < 1$. A point on the wrong side of the separating line has $\xi_i > 1$.

The constant $C > 0$ is chosen by you. What does a **large** $C$ do?`,
      options: [
        { text: 'It makes slack expensive: few violations, at the cost of a narrower margin', correct: true, why: md`$C$ multiplies the total slack in the quantity being minimised. When it is large, the cheapest solution avoids slack and pays with a longer $w$, which is a narrower margin.` },
        { text: 'It makes the classifier more tolerant: a wider margin with more points inside it', misconception: 'large-c-more-tolerant', why: md`That is what a small $C$ does. $C$ is not an allowance of violations but their price.` },
        { text: 'Nothing, once some slack is allowed: the best line is the best line', why: md`The solution balances two terms, margin width and total slack. $C$ sets the exchange rate between them, and different rates give different lines.` },
      ],
      reveal: md`$C$ is the **price of slack**. Large $C$: violations are expensive, the margin is narrow. Small $C$: violations are cheap, the margin is wide and many points lie inside it. The support vectors are now all the points on the margin line, inside the margin, or misclassified.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
A classifier has $w = ${vec(c.ex.w)}$ and $b = ${c.ex.b}$. Classify the points $p = ${vec(c.ex.p)}$ and $q = ${vec(c.ex.q)}$, and find how far each is from the line.`,
      lines: [
        c => md`$f(p) = ${c.ex.w[0]} \cdot ${c.ex.p[0]} + ${c.ex.w[1]} \cdot ${c.ex.p[1]} - ${-c.ex.b} = ${c.ex.fp}$. Positive, so $p$ is in class $+1$.`,
        c => md`Length of $w$: $\|w\| = \sqrt{${c.ex.w[0] ** 2} + ${c.ex.w[1] ** 2}} = ${c.ex.norm}$.`,
        c => md`Distance of $p$ from the line: $${c.ex.fp} / ${c.ex.norm} = ${c.ex.dp}$.`,
        c => md`$f(q) = ${c.ex.w[0]} + ${c.ex.w[1]} - ${-c.ex.b} = ${c.ex.fq}$. Negative, so $q$ is in class $-1$, at distance $${-c.ex.fq} / ${c.ex.norm} = ${fmt(c.ex.dq, 1)}$ on the other side.`,
        c => md`Check the scale: $w = ${vec(c.ex.w.map(v => 2 * v))}$ and $b = ${2 * c.ex.b}$ describe the same line. Now $f(p) = ${c.ex.fp2}$ and $\|w\| = ${2 * c.ex.norm}$, and the distance is still ${c.ex.dp}.`,
      ],
      ask: md`Why is $f(x)$ divided by $\|w\|$ to get a distance?`,
      options: c => [
        { text: 'The same line can be written with w and b scaled by any factor, which scales f(x); dividing by the length of w removes that factor', correct: true, why: md`$f(p)$ was ${c.ex.fp} with one way of writing the line and ${c.ex.fp2} with another. The distance, a fact about the point and the line, was ${c.ex.dp} both times.` },
        { text: 'f(x) is already the distance; dividing only changes the units', misconception: 'score-is-distance', why: md`$f(p) = ${c.ex.fp}$, but $p$ is ${c.ex.dp} away. $f(x)$ equals the distance only when $w$ happens to have length 1.` },
        { text: 'It makes the result positive', why: md`$\|w\|$ is always positive, so dividing by it keeps the sign of $f(x)$. The sign is useful: it says which side the point is on.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'distance-to-hyperplane', support: true,
      title: 'Distance of a point',
      body: c => md`
The distance of a point $x$ from the line $w^\top x + b = 0$ is $(w^\top x + b) / \|w\|$.

A classifier has $w = ${vec(c.p1.w)}$ and $b = ${c.p1.b}$. How far from its line is the point $x = ${vec(c.p1.x)}$?`,
      answer: c => ({ value: c.p1.d, tol: 0.01 }),
      hints: [c => md`$w^\top x + b = ${c.p1.w[0]} \cdot ${c.p1.x[0]} + (${c.p1.w[1]}) \cdot (${c.p1.x[1]}) + (${c.p1.b})$.`, c => md`$\|w\| = \sqrt{${c.p1.w[0] ** 2} + ${c.p1.w[1] ** 2}}$.`],
      feedback: {
        right: c => md`$w^\top x + b = ${c.p1.w[0] * c.p1.x[0]} + ${c.p1.w[1] * c.p1.x[1]} - ${-c.p1.b} = ${c.p1.f}$ and $\|w\| = ${c.p1.norm}$, so the distance is $${c.p1.f} / ${c.p1.norm} = ${fmt(c.p1.d, 1)}$, on the positive side.`,
        wrong: c => md`Compute $w^\top x + b = ${c.p1.f}$ first (mind the two negative signs: $(${c.p1.w[1]}) \cdot (${c.p1.x[1]}) = ${c.p1.w[1] * c.p1.x[1]}$), then divide by $\|w\| = ${c.p1.norm}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'margin-from-w',
      title: 'Margin from the weights',
      body: c => md`
A maximum-margin classifier is written in the usual scale, with $y_i\,(w^\top x_i + b) = 1$ at its support vectors. Its weight vector is $w = ${vec(c.p2.w)}$.

What is its margin: the distance from the separating line to each margin line?`,
      answer: c => ({ value: c.p2.margin, tol: 0.005 }),
      hints: [md`A support vector has $w^\top x + b = \pm 1$. What is its distance from the line?`, c => md`$\|w\| = \sqrt{${c.p2.w[0] ** 2} + ${c.p2.w[1] ** 2}} = ${c.p2.norm}$.`],
      feedback: {
        right: c => md`A support vector has $|w^\top x + b| = 1$, so its distance is $1 / \|w\| = 1 / ${c.p2.norm} = ${fmt(c.p2.margin, 1)}$. The band between the two margin lines is twice that wide. A short $w$ means a wide margin, which is why the SVM minimises $\|w\|^2$.`,
        wrong: c => md`The margin is $1 / \|w\|$, with $\|w\| = ${c.p2.norm}$. The value of $b$ is not needed.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'only-support-vectors-matter',
      title: 'Which points decide the line?',
      body: md`
One more sound part has been inspected. It is the larger dot labelled "new part", and you can drag it. The maximum-margin line is refitted every time it moves. The dotted line shows where the separating line was before.

Put the new part somewhere that **changes the separating line**.`,
      widget: c => dragFigure(c),
      check: (c, w) => (w.moved ? true : { ok: false, msg: 'The separating line is where it was: the new part is not a support vector there. Where would it have to be to matter?' }),
      solution: c => ({ points: [{ x: c.extra.sol[0], y: c.extra.sol[1], color: 0 }] }),
      hints: [md`Far from the line, on its own side, the new part changes nothing however you move it.`, md`Drag it past the dashed margin line on the sound side, towards the separating line.`],
      feedback: {
        right: (c, w) => md`
The line moved only once the new part came closer to it than the old margin of ${fmt(c.hard.margin, 2)}: it became a support vector, and the margin is now ${num(w.margin, 2)}.

Anywhere beyond its margin line the part has no effect at all. The maximum-margin line is set by the support vectors alone, the few points nearest the other group. A hundred more parts deep inside their own group would not move it.`,
        wrong: md`Look at the dashed margin line on the sound side: the new part has to come inside it.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'c-is-price-of-slack',
      title: 'Setting C',
      body: c => md`
Two more parts have been inspected, and each sits among the other group: no line separates the ${c.X2.length} parts now. The figure shows the soft-margin classifier for the chosen $C$. A short stroke joins every part that is past its margin line to that line: its slack.

A colleague wants the classifier that is **most tolerant** of such violations. Set $C$ to give it.`,
      widget: c => softFigure(c),
      check: (c, w) => {
        if (w.k === 0) return true;
        return { ok: false, msg: w.k > c.softStart ? 'That made violations more expensive: the margin narrowed to avoid them.' : 'More tolerant than before, but there is a setting that tolerates more.' };
      },
      solution: { k: 0 },
      hints: [md`$C$ multiplies the total slack in the quantity being minimised.`, md`Tolerance means violations are cheap. Which end of the slider makes them cheap?`],
      feedback: {
        right: c => md`
The **smallest** $C$, ${c.soft[0].C}: slack is cheap, so the solution takes a wide margin of ${fmt(c.soft[0].margin, 2)} and leaves ${c.soft[0].violations} parts past their margin lines. At $C = ${c.soft[c.soft.length - 1].C}$ slack is expensive: the margin shrinks to ${fmt(c.soft[c.soft.length - 1].margin, 2)} and only ${c.soft[c.soft.length - 1].violations} parts violate it.

A larger $C$ means **less** tolerance. With a wide margin many points are support vectors and the line follows the bulk of both groups. With a narrow one it follows the few parts in the overlap.`,
        wrong: md`Watch the margin as you move the slider: the tolerant classifier is the one with the widest margin and the most parts inside it.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'hinge-loss',
      title: 'Slack as a loss',
      body: c => md`
At the soft-margin solution the slack of each point is as small as its constraint allows:

$$\xi_i = \max\bigl(0,\ 1 - y_i f(x_i)\bigr), \qquad f(x) = w^\top x + b$$

Read as a function of the point's label and score, this is the **hinge loss**. So the soft-margin SVM minimises $\tfrac{1}{2}\|w\|^2$ plus $C$ times the total hinge loss, with no constraints left.

Fill in the hinge loss of these three points.`,
      rows: c => c.hinge.map(r => `$y = ${r.y > 0 ? '+1' : '-1'}$, $f(x) = ${r.f}$`),
      cols: ['$y\\,f(x)$', 'hinge loss'],
      cells: c => c.hinge.map(r => [{ value: r.y * r.f, tol: 0.001 }, { value: r.loss, tol: 0.001 }]),
      hints: [md`Multiply the label by the score, subtract the result from 1, and replace a negative answer by 0.`],
      feedback: {
        right: c => md`
The losses are ${c.hinge.map(r => fmt(r.loss, 1)).join(', ')}. The first point is beyond its margin line and costs nothing. The second is on the correct side but inside the margin, and still costs ${fmt(c.hinge[1].loss, 1)}. The third is on the wrong side and costs more than 1.

The hinge loss is zero only from the margin line outwards, which is why points beyond the margin do not influence the fit.`,
        wrong: c => md`For the second point: $y f(x) = ${c.hinge[1].y * c.hinge[1].f}$, so the loss is $\max(0, 1 - ${c.hinge[1].f}) = ${fmt(c.hinge[1].loss, 1)}$. For the third the label is $-1$, so $y f(x) = ${c.hinge[2].y * c.hinge[2].f}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'one-feature-svm',
      title: 'One feature',
      body: c => md`
A test reports a single number per sample. Samples known to be negative gave ${c.t.neg.join(', ')}; samples known to be positive gave ${c.t.pos.join(', ')}.

With one feature the separating "hyperplane" is a single threshold. Where does the **maximum-margin** classifier put it?`,
      answer: c => ({ value: c.t.threshold, tol: 0.02 }),
      hints: [md`Which negative sample and which positive sample are nearest the other group?`, md`The maximum-margin threshold is equally far from those two samples.`],
      feedback: {
        right: c => md`
The nearest samples of the two groups are ${c.t.support[0]} and ${c.t.support[1]}: the support vectors. The threshold lies midway between them, at ${fmt(c.t.threshold, 0)}, with a margin of ${fmt(c.t.margin, 0)}.

The other four samples play no part. The midpoint of the two group means would be ${fmt(c.t.meanMid, 2)}, a rule that every sample influences. The SVM threshold would stay at ${fmt(c.t.threshold, 0)} if the sample at ${c.t.pos[2]} had read 50.`,
        wrong: c => md`Only the gap between the groups matters: it runs from ${c.t.neg[2]} to ${c.t.pos[0]}. The threshold with the widest margin is in the middle of that gap, not midway between the group means.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-svm-margin',
      title: 'From memory',
      body: md`Without looking back: how does a linear classifier decide, what is the margin, which points determine the maximum-margin separator, and what does the constant $C$ of the soft margin do?`,
      model: md`
A linear classifier computes $f(x) = w^\top x + b$ and answers with its sign; $f(x) / \|w\|$ is the signed distance of $x$ from the hyperplane $f(x) = 0$. The margin is the distance from the hyperplane to the nearest training point, and the maximum-margin separator makes it as large as possible. In the scale where the nearest points have $y f(x) = 1$, the margin is $1 / \|w\|$, so one minimises $\tfrac12\|w\|^2$ subject to $y_i f(x_i) \ge 1$.

Only the support vectors (points on the margin line, inside the margin, or misclassified) determine the solution. When the classes overlap, the soft margin allows slack at a price $C$ per unit: a large $C$ tolerates few violations and gives a narrow margin, a small $C$ tolerates many and gives a wide one. The slack equals the hinge loss $\max(0, 1 - y f(x))$.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **linear classifier** answers with the sign of $f(x) = w^\top x + b$. The vector $w$ is perpendicular to the hyperplane, and $f(x) / \|w\|$ is the signed distance from it.
- The **margin** is the distance to the nearest training point. The SVM chooses the separator with the largest margin, $1 / \|w\|$ in the standard scale, by minimising $\tfrac12\|w\|^2$.
- Only the **support vectors** determine the result. Points beyond the margin lines can move or vanish without effect.
- The **soft margin** allows slack $\xi_i$ at price $C$. Larger $C$: less tolerance, narrower margin.
- Slack is the **hinge loss** $\max(0, 1 - y f(x))$, zero only from the margin line outwards.

Next: the same classifier written in terms of the training points themselves, which opens the way to curved boundaries.`,
    },
  ],
};
