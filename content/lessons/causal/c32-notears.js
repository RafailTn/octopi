import { md, fmt, num, renderMd } from '../../../app/runtime/md.js';

const NAMES = ['P', 'Q', 'R', 'S'];
const DATASETS = ['raw units', 'standardised'];

export default {
  id: 'c32-notears',
  title: 'Continuous optimisation: NOTEARS',
  track: 'causal',
  minutes: 14,
  question: 'There are far too many graphs to try one by one. Can the search for a graph be turned into the kind of problem gradient descent solves, and what does the answer then depend on?',
  summary: 'Explain how NOTEARS replaces the search over graphs with a smooth acyclicity measure on a weight matrix, compute that measure for a small cycle, and show why the least-squares score makes the answer depend on the units of the data.',
  prereqs: ['c26-ges', 'c27-lingam', 'c24-discovery-assumptions'],
  sources: [
    { book: 'molak', chapter: 13 },
    { note: '13 - Causal Discovery - From Assumptions to Applications' },
    { note: '14 - Causal Discovery - Advanced Deep Learning and Beyond' },
  ],
  misconceptions: {
    'acyclicity-all-or-nothing': 'Expecting a measure of cycles to jump between "cyclic" and "acyclic" with nothing in between',
    'h-measures-weight-size': 'Reading the acyclicity measure as the size of the weights, not as the weight of closed walks',
    'fit-rewards-true-graph': 'Expecting the best-fitting weight matrix to be the true causal graph',
    'optimiser-output-is-truth': 'Taking the graph an optimiser returns for the true causal graph',
    'units-do-not-matter': 'Assuming a discovery method returns the same graph whatever the units of the variables',
    'standardising-restores-truth': 'Expecting standardised data to make a least-squares score find the true directions',
  },

  setup({ E }) {
    // Number of DAGs on n labelled nodes (Robinson's recurrence), exact with BigInt.
    const choose = (n, k) => { let r = 1n; for (let i = 0n; i < BigInt(k); i++) r = (r * (BigInt(n) - i)) / (i + 1n); return r; };
    const a = [1n];
    for (let n = 1; n <= 10; n++) { let s = 0n; for (let k = 1; k <= n; k++) s += (k % 2 ? 1n : -1n) * choose(n, k) * 2n ** BigInt(k * (n - k)) * a[n - k]; a.push(s); }
    const nDags = a.map(Number);

    const H = E.dag.notearsH;
    // Three nodes, four editable weights. W[i][j] is the weight of i -> j.
    const Wof = s => [[0, s.ab, 0], [s.ba, 0, s.bc], [s.ca, 0, 0]];
    const hOf = s => Math.max(0, H(Wof(s)));
    const cyc = w => hOf({ ab: 1, ba: 0, bc: 1, ca: w });
    const start = { ab: 1, ba: 0, bc: 1, ca: 0.5 };
    const sol = { ab: 0, ba: 1, bc: 1, ca: 0.5 };
    // The cyclic example from the chapter notes: 0 -> 1, 1 -> 0, 2 -> 1.
    const hDcg = H([[0, 1, 0], [1, 0, 0], [0, 1, 0]]);
    const hPc = H([[0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 0, 1], [0, 0, 0, 0]]);
    // A two-cycle with weights p and q: h = 2 cosh(pq) - 2.
    const two = (p, q) => H([[0, p], [q, 0]]);
    const ex = { p: 1, q: 1 }, pr = { p: 1, q: 0.5 };
    ex.h = two(ex.p, ex.q); ex.trE = ex.h + 2;
    pr.h = two(pr.p, pr.q); pr.first = (pr.p * pr.q) ** 2;

    // ---- A small NOTEARS: least squares + L1 penalty, with the acyclicity term raised step by step
    // (augmented Lagrangian, proximal gradient steps with backtracking). Cov is the covariance matrix of the data.
    const notears = (Cov, { lambda = 0.05, inner = 24, outer = 12, every = 6 } = {}) => {
      const d = Cov.length, sq = W => W.map(r => r.map(v => v * v));
      const hW = W => Math.max(0, E.linalg.trace(E.linalg.expm(sq(W))) - d);
      const lossW = W => {
        let s = 0;
        for (let j = 0; j < d; j++) {
          const r = Array.from({ length: d }, (_, i) => (i === j ? 1 : 0) - W[i][j]);
          for (let p = 0; p < d; p++) for (let q = 0; q < d; q++) s += r[p] * Cov[p][q] * r[q];
        }
        return s / 2;
      };
      const l1 = W => W.flat().reduce((s, v) => s + Math.abs(v), 0);
      let W = E.linalg.zeros(d, d), alpha = 0, rho = 1, t = 0.1;
      const F = M => { const h = hW(M); return lossW(M) + alpha * h + 0.5 * rho * h * h + lambda * l1(M); };
      const frames = [{ W: W.map(r => r.slice()), h: 0, loss: lossW(W) }];
      for (let o = 0; o < outer; o++) {
        for (let k = 0; k < inner; k++) {
          const M = E.linalg.expm(sq(W)), h = Math.max(0, E.linalg.trace(M) - d), G = E.linalg.zeros(d, d);
          for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) {
            if (i === j) continue;
            let g = 0;
            for (let p = 0; p < d; p++) g -= Cov[i][p] * ((p === j ? 1 : 0) - W[p][j]);
            G[i][j] = g + (alpha + rho * h) * M[j][i] * 2 * W[i][j];
          }
          const f0 = F(W);
          let next = null;
          for (let tries = 0; tries < 30 && !next; tries++) {
            const C = W.map((r, i) => r.map((v, j) => { if (i === j) return 0; const u = v - t * G[i][j], th = t * lambda; return u > th ? u - th : u < -th ? u + th : 0; }));
            const f = C.flat().every(v => Math.abs(v) < 50) ? F(C) : Infinity;
            if (Number.isFinite(f) && f <= f0) next = C; else t /= 2;
          }
          if (next) { W = next; t *= 1.5; }
          if ((k + 1) % every === 0) frames.push({ W: W.map(r => r.slice()), h: hW(W), loss: lossW(W) });
        }
        alpha += rho * hW(W); rho = Math.min(1e4, rho * 4);
      }
      return frames;
    };
    // Simulated linear-Gaussian world: P -> R <- Q, R -> S (the four-node example of the PC lesson).
    const truth = [['P', 'R'], ['Q', 'R'], ['R', 'S']];
    const nRows = 1000;
    const d4 = E.scm.linearScm({ R: { P: 1, Q: 1 }, S: { R: 0.7 } }, { order: NAMES }).simulate(nRows, 'c32-four');
    const cov = cols => cols.map(u => cols.map(v => E.summary.covariance(u, v)));
    const variances = NAMES.map(k => E.summary.variance(d4[k]));
    const thr = 0.3;
    const edgesOf = W => { const out = []; W.forEach((row, i) => row.forEach((v, j) => { if (Math.abs(v) >= thr) out.push([NAMES[i], NAMES[j]]); })); return out; };
    const runOn = cols => {
      const frames = notears(cov(cols)), last = frames[frames.length - 1], edges = edgesOf(last.W);
      const hs = frames.map(f => f.h), peak = hs.indexOf(Math.max(...hs));
      return { frames, last, edges, shd: E.dag.shd({ edges }, { edges: truth }), peak, hPeak: hs[peak], text: edges.map(e => e.join(' → ')).join(', ') };
    };
    const runs = { [DATASETS[0]]: runOn(NAMES.map(k => d4[k])), [DATASETS[1]]: runOn(NAMES.map(k => E.summary.standardize(d4[k]))) };
    const raw4 = runs[DATASETS[0]], std4 = runs[DATASETS[1]];
    const reversed = std4.edges.filter(([u, v]) => truth.some(([p, q]) => p === v && q === u)).length;

    // Least squares on a two-variable world X -> Y, with X measured in different units.
    const slope = 1.5, n = 1000;
    const d = E.scm.linearScm({ Y: { X: slope } }, { order: ['X', 'Y'] }).simulate(n, 'c32-pair');
    const vX = E.summary.variance(d.X), vY = E.summary.variance(d.Y), rho = E.summary.cor(d.X, d.Y);
    // Loss (1/2n)||X - XW||^2 with the best weights for each graph; k rescales X.
    const loss = k => {
      const a2 = k * k * vX, u = 1 - rho * rho;
      return { fwd: (a2 + vY * u) / 2, bwd: (vY + a2 * u) / 2, both: (a2 * u + vY * u) / 2 };
    };
    const kFlip = Math.sqrt(vY / vX);
    const std = (() => { const u = 1 - rho * rho; return { fwd: (1 + u) / 2, bwd: (1 + u) / 2 }; })();
    return {
      nDags, Wof, hOf, cyc, start, sol, hStart: hOf(start), hSol: hOf(sol), hDcg, hPc, ex, pr,
      h1: cyc(1), h05: cyc(0.5), h01: cyc(0.1), h0: cyc(0), hNeg: cyc(-0.5),
      runs, raw4, std4, nFrames: raw4.frames.length, truth, truthText: truth.map(e => e.join(' → ')).join(', '), nRows, variances, thr, reversed,
      slope, n, vX, vY, rho, loss, raw: loss(1), kFlip, std, big: loss(3),
    };
  },

  claims: [
    c => c.nDags[2] === 3 && c.nDags[3] === 25 && c.nDags[4] === 543 && c.nDags[5] === 29281,
    c => Math.abs(c.nDags[10] / 4.175098976430598e18 - 1) < 1e-12,
    c => Math.abs(c.hDcg - (Math.E + 1 / Math.E - 2)) < 1e-10 && c.hPc === 0,
    c => Math.abs(c.ex.h - (2 * Math.cosh(1) - 2)) < 1e-10 && Math.abs(c.ex.h - c.hDcg) < 1e-10,
    c => Math.abs(c.pr.h - (2 * Math.cosh(0.5) - 2)) < 1e-10 && c.pr.first === 0.25 && Math.abs(c.pr.h - c.pr.first) < 0.006,
    c => c.h0 === 0 && c.h01 > 0 && c.h01 < c.h05 && c.h05 < c.h1,
    c => c.h01 < 0.01 && c.h1 > 0.5,
    c => Math.abs(c.hNeg - c.h05) < 1e-12,                       // the sign of a weight does not matter
    c => c.hStart > 0.1 && c.hSol < 1e-12,
    // The optimiser: starts at the empty matrix (h = 0), passes through cyclic matrices, ends close to a DAG.
    c => c.raw4.frames[0].h === 0 && c.raw4.hPeak > 0.1 && c.raw4.peak > 0 && c.raw4.peak < 12 && c.raw4.last.h < 0.002,
    c => c.std4.hPeak > 0.1 && c.std4.last.h < 0.002,
    c => c.raw4.frames.every((f, i) => i <= c.raw4.peak || f.h <= c.raw4.frames[i - 1].h + 0.02),   // after the peak h falls
    c => c.raw4.shd === 0 && c.raw4.text === c.truthText,        // raw units: the true graph
    c => c.std4.shd >= 3 && c.reversed === 3,                    // standardised: every true arrow reversed
    c => c.variances[2] > 2 * c.variances[0] && c.variances[2] > 2 * c.variances[1] && c.variances[3] > c.variances[0],   // variance grows downstream
    c => c.nFrames === c.std4.frames.length && c.nFrames > 30 && c.nFrames < 70,
    c => c.vY > c.vX && c.raw.fwd < c.raw.bwd,                   // raw units happen to favour the true direction
    c => c.raw.both < c.raw.fwd && c.raw.both < c.raw.bwd,       // without the constraint, both arrows win
    c => c.kFlip > 1.5 && c.kFlip < 2.1 && c.big.bwd < c.big.fwd,
    c => c.loss(c.kFlip - 0.05).fwd < c.loss(c.kFlip - 0.05).bwd && c.loss(c.kFlip + 0.05).fwd > c.loss(c.kFlip + 0.05).bwd,
    c => c.std.fwd === c.std.bwd,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Too many graphs to walk through',
      body: c => md`
PC removes edges one test at a time. GES adds and removes edges one greedy move at a time. Both walk through a discrete set: all DAGs on your variables.

That set is huge. There are 25 DAGs on 3 variables, **${c.nDags[4]}** on 4, ${c.nDags[5].toLocaleString('en-GB')} on 5, and about $${fmt(c.nDags[10], 2)}$ on 10.

**NOTEARS** (Zheng and colleagues, 2018) tries something else. Describe a linear model on $d$ variables by a $d \times d$ **weight matrix** $W$: the entry $W_{ij}$ is the coefficient of the arrow $i \rightarrow j$, and zero means no arrow. Any real numbers are allowed, so $W$ can be nudged smoothly, the way gradient descent nudges parameters.

The price: most matrices contain cycles. "Is acyclic" is a yes-or-no property, and a yes-or-no property gives a gradient nothing to follow. NOTEARS needs a number $h(W)$ that says *how far* a matrix is from being acyclic.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'A weak cycle',
      body: c => md`
A three-node cycle $A \rightarrow B \rightarrow C \rightarrow A$. The first two arrows have weight 1. With weight 1 on the closing arrow $C \rightarrow A$ too, the NOTEARS acyclicity measure is $h = ${fmt(c.h1, 3)}$. For any DAG it is exactly 0.

You shrink the weight of $C \rightarrow A$ from 1 to 0.1. The arrow is still there, so the graph still has a cycle. What happens to $h$?`,
      options: [
        { text: 'It shrinks smoothly towards zero', correct: true, why: md`$h$ weighs each cycle by the product of its squared weights, so a weak cycle counts for little.` },
        { text: 'It stays the same: a cycle is a cycle', misconception: 'acyclicity-all-or-nothing', why: md`That would be a yes-or-no indicator. $h$ was designed to be graded, so that weakening a cycle is rewarded before the cycle is gone.` },
        { text: 'It stays large, then jumps to zero when the weight is exactly 0', misconception: 'acyclicity-all-or-nothing', why: md`It does reach zero only at exactly 0, but there is no jump: $h$ is already tiny at 0.1.` },
      ],
      reveal: c => md`
With the closing arrow $C \rightarrow A$ at:

- weight 1: $h = ${fmt(c.h1, 3)}$
- weight 0.5: $h = ${fmt(c.h05, 3)}$
- weight 0.1: $h = ${fmt(c.h01, 4)}$
- weight 0: $h = ${fmt(c.h0, 0)}$

$h$ slides down to zero as the cycle weakens. Next, move the weights yourself.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Edit the matrix',
      body: md`
Four entries of a three-node weight matrix are on sliders. The picture shows the graph (thicker arrow, larger weight) and the matrix, with rows as "from" and columns as "to". The readout gives $h(W)$.

The starting matrix has a cycle. Watch how $h$ responds as you move each slider, in both directions past zero.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [
            { id: 'ab', label: 'A → B', min: -2, max: 2, step: 0.1, value: c.start.ab },
            { id: 'ba', label: 'B → A', min: -2, max: 2, step: 0.1, value: c.start.ba },
            { id: 'bc', label: 'B → C', min: -2, max: 2, step: 0.1, value: c.start.bc },
            { id: 'ca', label: 'C → A', min: -2, max: 2, step: 0.1, value: c.start.ca },
          ],
          height: 280, xTicks: [], yTicks: [], grid: false,
          view: s => {
            const P = { A: [1.2, 1.2], B: [3.2, 5], C: [5.2, 1.2] };
            const nz = v => Math.abs(v) > 1e-9;
            const segs = [];
            const arrow = (from, to, w, off) => {
              if (!nz(w)) return;
              const [x1, y1] = P[from], [x2, y2] = P[to], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, px = -uy * off, py = ux * off;
              const sx = x1 + ux * 0.55 + px, sy = y1 + uy * 0.55 + py, ex = x2 - ux * 0.55 + px, ey = y2 - uy * 0.55 + py;
              const width = 1 + 2 * Math.abs(w), col = 'var(--foreground)';
              segs.push({ x1: sx, y1: sy, x2: ex, y2: ey, width, color: col });
              for (const sgn of [1, -1]) segs.push({ x1: ex, y1: ey, x2: ex - ux * 0.38 + sgn * -uy * 0.2, y2: ey - uy * 0.38 + sgn * ux * 0.2, width, color: col });
            };
            arrow('A', 'B', s.ab, 0.16); arrow('B', 'A', s.ba, 0.16); arrow('B', 'C', s.bc, 0); arrow('C', 'A', s.ca, 0);
            const W = c.Wof(s), h = c.hOf(s), names = ['A', 'B', 'C'];
            const cx = [7.5, 8.5, 9.5], ry = [3.6, 2.6, 1.6];
            const texts = [{ x: 6.4, y: 4.6, text: 'from \\ to', anchor: 'middle' }];
            names.forEach((nm, j) => { texts.push({ x: cx[j], y: 4.6, text: nm, anchor: 'middle' }); texts.push({ x: 6.4, y: ry[j], text: nm, anchor: 'middle' }); });
            W.forEach((row, i) => row.forEach((v, j) => texts.push({ x: cx[j], y: ry[i], text: nz(v) ? v.toFixed(1) : '0', anchor: 'middle' })));
            for (const nm of names) texts.push({ x: P[nm][0], y: P[nm][1], text: nm, anchor: 'middle', dy: 5 });
            const count = [s.ab, s.ba, s.bc, s.ca].filter(nz).length;
            const two = nz(s.ab) && nz(s.ba), three = nz(s.ab) && nz(s.bc) && nz(s.ca);
            return {
              x: [0, 10.2], y: [0.3, 5.9],
              points: [{ xs: names.map(nm => P[nm][0]), ys: names.map(nm => P[nm][1]), r: 19, color: 1, opacity: 0.25, ring: false, tip: i => names[i] }],
              segments: segs, texts,
              readout: md`$h(W) =$ **${h < 1e-12 ? '0' : fmt(h, 4)}** with ${count} arrow${count === 1 ? '' : 's'}. ${two && three ? 'Two cycles: A → B → A and A → B → C → A.' : two ? 'Cycle: A → B → A.' : three ? 'Cycle: A → B → C → A.' : 'No cycle: this is a DAG.'}`,
              out: { h, count, two, three },
            };
          },
        },
      }),
      goal: 'Make h exactly zero while keeping three arrows.',
      done: (c, w) => w.h < 1e-9 && w.count >= 3,
      solution: c => ({ ...c.sol }),
      feedback: {
        right: c => md`
$B \rightarrow A$, $B \rightarrow C$, $C \rightarrow A$ has no directed cycle, so $h = 0$ whatever the three weights are. You started at $h = ${fmt(c.hStart, 3)}$ and moved through continuous values to a DAG.

Two things to keep: a small weight makes $h$ small, but only a weight of exactly 0 removes the cycle. And the sign of a weight does not matter: $-0.5$ on the closing arrow gives the same $h$ as $0.5$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The acyclicity measure',
      body: md`
The number you were watching is

$$h(W) = \operatorname{tr}\!\left(e^{W \circ W}\right) - d$$

- $W \circ W$ squares every entry of the weight matrix (so signs drop out);
- $e^{(\cdot)}$ is the **matrix exponential**, $I + S + \frac{S^2}{2!} + \frac{S^3}{3!} + \dots$ for $S = W \circ W$;
- $\operatorname{tr}$ is the **trace**, the sum of the diagonal;
- $d$ is the number of variables.

The diagonal of $S^k$ adds up the weight of every walk of $k$ steps that returns to where it started. The identity contributes $d$ to the trace, which is subtracted. Everything left over comes from closed walks, that is, from cycles. So $h(W) = 0$ exactly when $W$ is a DAG, and $h(W) > 0$ otherwise.`,
      widget: { type: 'code', params: { file: 'c32-notears-h.py', start: 1, highlight: [8], caption: 'The acyclicity measure (in the style of the chapter notes)' } },
    },
    {
      kind: 'read', phase: 'name',
      title: 'What is minimised',
      body: md`
$h$ only says whether $W$ is a legal DAG. Which DAG to prefer comes from a score. NOTEARS solves

$$\min_W\ \frac{1}{2n}\lVert X - XW \rVert^2 + \lambda \lVert W \rVert_1 \quad \text{subject to } h(W) = 0$$

- The first term is **least squares**: predict every variable from its parents and add up the squared errors.
- The second is a **sparsity penalty** (the sum of absolute weights, scaled by $\lambda$) that pushes unneeded weights to zero.
- The constraint is enforced gradually: a penalty on $h$ is raised step by step until the cycles are squeezed out. At the end, weights below a small threshold are set to zero.

It is a score-based method, like GES, with a continuous search in place of greedy moves. It was designed for **linear** relations, and its authors did not claim that the result is causal.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: h of the smallest cycle',
      body: md`
Compute $h(W)$ by hand for two nodes with an arrow each way, $A \rightarrow B$ and $B \rightarrow A$, both of weight 1:

$$W = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}, \qquad d = 2$$`,
      lines: [
        md`**Square every entry.** $S = W \circ W$ has the same entries as $W$ here, because $0^2 = 0$ and $1^2 = 1$.`,
        md`**Take powers of $S$.** $S^2 = I$: in two steps each node goes to the other and comes back. So every even power of $S$ is $I$ (trace 2) and every odd power is $S$ (trace 0: one step never returns).`,
        c => md`**Sum the traces of the series** $I + S + \frac{S^2}{2!} + \frac{S^3}{3!} + \dots$: only even terms count, giving $2\,(1 + \frac{1}{2!} + \frac{1}{4!} + \dots) = 2\cosh(1) = ${fmt(c.ex.trE, 3)}$.`,
        c => md`**Subtract $d$.** $h = ${fmt(c.ex.trE, 3)} - 2 = ${fmt(c.ex.h, 3)}$. With weights $p$ and $q$ on the two arrows the same steps give $h = 2\cosh(pq) - 2$, which is about $(pq)^2$ when the weights are small.`,
      ],
      ask: md`Why does every DAG give exactly $h = 0$?`,
      options: [
        { text: 'In a DAG no walk ever returns to its starting node, so every power of S has a zero diagonal and only the trace of I, which is d, is left', correct: true, why: md`The trace of $S^k$ collects the closed walks of length $k$. A DAG has none of any length, so the series contributes $\operatorname{tr}(I) = d$ and nothing else.` },
        { text: 'Because the weights of a DAG are small', misconception: 'h-measures-weight-size', why: md`Weight size is irrelevant without a cycle. A DAG with weights of 100 still has $h = 0$, and a cycle with weights of 0.1 has $h > 0$.` },
        { text: 'Because squaring the entries makes the positive and negative weights cancel', misconception: 'slip', why: md`Squaring does the opposite: every entry of $S$ is zero or positive, so nothing can cancel. That is why $h$ is never negative.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'h-two-cycle', support: true,
      title: 'Your turn: a weaker cycle',
      body: c => md`
Two nodes with an arrow each way: $A \rightarrow B$ has weight $p = ${c.pr.p}$ and $B \rightarrow A$ has weight $q = ${c.pr.q}$.

For such a two-node cycle the NOTEARS acyclicity measure $h(W) = \operatorname{tr}(e^{W \circ W}) - d$ works out to

$$h = 2\cosh(pq) - 2 = (pq)^2 + \frac{(pq)^4}{12} + \dots$$

What is $h$? (The first term of the series is close enough.)`,
      answer: c => ({ value: c.pr.h, tol: 0.012 }),
      digits: 3,
      hints: [c => md`The product of the two weights is $${c.pr.p} \times ${c.pr.q} = ${fmt(c.pr.p * c.pr.q, 1)}$.`, c => md`Square it: $${fmt(c.pr.p * c.pr.q, 1)}^2 = ${fmt(c.pr.first, 2)}$. The next term adds about ${fmt(c.pr.h - c.pr.first, 3)}.`],
      feedback: {
        right: c => md`$(pq)^2 = ${fmt(c.pr.first, 2)}$, and the exact value is ${fmt(c.pr.h, 4)}. With both weights at 1 it was ${fmt(c.ex.h, 3)}: halving one arrow of the cycle cut $h$ to about a quarter. The cycle is still there, and $h$ says so by staying above zero.`,
        wrong: c => md`Multiply the two weights (${fmt(c.pr.p * c.pr.q, 1)}), then square: ${fmt(c.pr.first, 2)}. The exact value is ${fmt(c.pr.h, 4)}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'optimiser-peak',
      title: 'Watch the optimiser',
      body: c => md`
A small NOTEARS was run on ${c.nRows.toLocaleString('en-GB')} simulated rows from the linear model ${c.truthText} (Gaussian noise). Each cell of the map is one weight $W_{ij}$, from the row variable to the column variable. Each step of the stepper is a few gradient steps, and the readout gives the acyclicity measure $h(W)$.

The optimiser starts from the empty matrix, which is a DAG ($h = 0$). **Step forward and stop at the frame where $h(W)$ is largest.** Then play to the end.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: NAMES.map(k => `from ${k}`), cols: NAMES.map(k => `to ${k}`), diverging: true, clip: [-1.2, 1.2], cellText: true, cellHeight: 34,
          controls: [{ id: 'k', label: 'optimisation step', type: 'stepper', min: 0, max: c.nFrames - 1, value: 0, interval: 220 }],
          values: s => c.raw4.frames[s.k].W,
          readout: s => { const f = c.raw4.frames[s.k]; return renderMd(md`Step ${s.k} of ${c.nFrames - 1}: $h(W) =$ **${num(f.h, 4)}**, least-squares term **${num(f.loss, 2)}**.`); },
          out: s => ({ h: c.raw4.frames[s.k].h }),
        },
      }),
      check: (c, w) => (Math.abs(w.k - c.raw4.peak) <= 1 ? true : { ok: false, msg: w.k < c.raw4.peak ? md`At step ${w.k}, $h = ${fmt(w.h, 4)}$ and it is still rising. Step further.` : md`At step ${w.k}, $h = ${fmt(w.h, 4)}$. It was larger earlier (it reaches ${fmt(c.raw4.hPeak, 3)}). Step back.` }),
      solution: c => ({ k: c.raw4.peak }),
      hints: [md`Use the single-step arrows and read $h(W)$ under the map after each press.`, c => md`The peak comes early, within the first ${c.raw4.peak + 2} steps.`],
      feedback: {
        right: c => md`
$h$ peaks at ${fmt(c.raw4.hPeak, 3)} on step ${c.raw4.peak}. Early on, least squares switches on weights in **both** directions between related variables, because each variable helps predict the other: the matrix is cyclic. Then the penalty on $h$ grows and squeezes the cycles out, and $h$ ends at ${fmt(c.raw4.last.h, 4)}.

Keeping the weights of at least ${c.thr} leaves ${c.raw4.text}: the graph that generated the data. Hold that result loosely until the last two steps of this lesson.`,
        wrong: md`Read $h(W)$ in the line under the map as you step.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'both-arrows-fit-best',
      title: 'What least squares wants',
      body: c => md`
The least-squares term of NOTEARS, $\frac{1}{2n}\lVert X - XW \rVert^2$, predicts every variable from its parents in $W$ and adds up the squared errors.

A simulated world has $X \rightarrow Y$ with $Y = ${c.slope}X + $ noise (${c.n} rows). With the best weights, the term is ${fmt(c.raw.fwd, 2)} for the graph $X \rightarrow Y$ and ${fmt(c.raw.bwd, 2)} for $Y \rightarrow X$. What would it be if you dropped the acyclicity constraint and allowed **both arrows at once**?`,
      options: [
        { text: c => `Lower than either: ${fmt(c.raw.both, 2)}`, correct: true, why: md`With both arrows each variable is predicted from the other, so both errors shrink. Least squares alone always wants more arrows, cycles included. The constraint $h(W) = 0$ is what forces a choice of direction, and the penalty is what keeps the graph sparse.` },
        { text: 'The same as the better of the two', misconception: 'slip', why: md`The better graph leaves one variable unexplained (it has no parent). Adding the reverse arrow explains that one too.` },
        { text: 'Higher, because the cyclic graph is not the true one', misconception: 'fit-rewards-true-graph', why: md`The squared error does not know which graph is true. Prediction error only goes down when predictors are added.` },
      ],
      hints: [md`In the graph $X \rightarrow Y$, the variable $X$ has no parents, so its whole variance counts as error. What changes if $Y$ may predict it?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'units-flip-arrow',
      title: 'Change the units',
      body: c => md`
${c.n} simulated rows with true graph $X \rightarrow Y$, linear with Gaussian noise: a case in which the data carry no information about direction. Yet the least-squares term of NOTEARS prefers one. The bars show its value for each graph, and the lower bar wins.

The slider changes the **units of $X$** (multiply the column by a constant, as in converting metres to feet). That cannot change what causes what.

**Find units in which least squares prefers the wrong graph.**`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'k', label: 'X multiplied by', min: 0.25, max: 4, step: 0.05, value: 1 }],
          height: 280, yLabel: 'least-squares term',
          view: s => {
            const L = c.loss(s.k), top = Math.max(L.fwd, L.bwd) * 1.25, pick = L.fwd < L.bwd ? 'X → Y' : 'Y → X';
            return {
              x: [-0.6, 2.6], y: [0, top], xCats: ['X → Y (true)', 'Y → X (reversed)', 'both arrows (cyclic)'],
              bars: [{ xs: [0], hs: [L.fwd], width: 0.6, color: 0 }, { xs: [1], hs: [L.bwd], width: 0.6, color: 1 }, { xs: [2], hs: [L.both], width: 0.6, color: 'var(--muted)' }],
              texts: [{ x: 0, y: L.fwd, text: fmt(L.fwd, 2), anchor: 'middle', dy: -6 }, { x: 1, y: L.bwd, text: fmt(L.bwd, 2), anchor: 'middle', dy: -6 }, { x: 2, y: L.both, text: fmt(L.both, 2), anchor: 'middle', dy: -6 }],
              readout: md`Variance of $X$: **${fmt(s.k * s.k * c.vX, 2)}**. Variance of $Y$: **${fmt(c.vY, 2)}**. Among DAGs, least squares prefers **${pick}**.`,
              out: { fwd: L.fwd, bwd: L.bwd, wrong: L.bwd < L.fwd },
            };
          },
        },
      }),
      check: (c, w) => (w.wrong ? true : { ok: false, msg: md`Least squares still prefers $X \rightarrow Y$ (${fmt(w.fwd, 2)} against ${fmt(w.bwd, 2)}). Compare the two variances in the readout as you move the slider.` }),
      solution: () => ({ k: 3 }),
      hints: [md`The graph $X \rightarrow Y$ pays the full variance of $X$ as error, because $X$ has no parent. Make that expensive.`, c => md`The preference flips when the variance of $X$ passes the variance of $Y$, at a multiplier of about ${fmt(c.kFlip, 2)}.`],
      feedback: {
        right: c => md`
The preference flips at a multiplier of about ${fmt(c.kFlip, 2)}, exactly where the variance of $X$ overtakes that of $Y$. In this two-variable case the least-squares term points the arrow from the lower-variance variable to the higher-variance one. After standardising both columns the two graphs tie (${fmt(c.std.fwd, 3)} each), as they should for linear-Gaussian data.

In simulated benchmarks, variance tends to grow along the causal order, since each variable adds its own noise to what it inherits. Reisach and colleagues (2021) named this **varsortability** and showed that scores like this one can exploit it. Kaiser and Sipos (2021) reported the same sensitivity of NOTEARS to rescaling.`,
        wrong: md`Not yet.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'standardised-rerun',
      title: 'The same rows, standardised',
      body: c => md`
A small NOTEARS run on ${c.nRows.toLocaleString('en-GB')} simulated rows in their raw units returned ${c.raw4.text}, which is the graph that generated them. In those rows the variances of $P, Q, R, S$ are ${c.variances.map(v => fmt(v, 1)).join(', ')}.

The same rows were then **standardised** (each column rescaled to variance 1) and the same optimiser was run again. Switch the data in the figure and play it to the end.

What is the right conclusion?`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: NAMES.map(k => `from ${k}`), cols: NAMES.map(k => `to ${k}`), diverging: true, clip: [-1.2, 1.2], cellText: true, cellHeight: 34,
          controls: [
            { id: 'data', label: 'data', options: DATASETS, value: DATASETS[0] },
            { id: 'k', label: 'optimisation step', type: 'stepper', min: 0, max: c.nFrames - 1, value: c.nFrames - 1, interval: 220 },
          ],
          values: s => c.runs[s.data].frames[s.k].W,
          readout: s => { const r = c.runs[s.data], f = r.frames[s.k]; return renderMd(md`**${s.data}**, step ${s.k} of ${c.nFrames - 1}: $h(W) =$ **${num(f.h, 4)}**. Final graph (weights of at least ${c.thr}): ${r.text}.`); },
        },
      }),
      options: [
        { text: 'The first result owed its arrows to the variances, not to causal information: the output of this method is a hypothesis that depends on the units', correct: true, why: c => md`On the standardised rows the optimiser returns ${c.std4.text}: all ${c.reversed} true arrows reversed (structural Hamming distance ${c.std4.shd} from the truth). In the raw rows, variance grew downstream, and least squares follows variance. Real data come in arbitrary units, so neither run is a guarantee of the true graph.` },
        { text: 'The raw-unit result is the true graph, so NOTEARS should always be run on raw data', misconception: 'optimiser-output-is-truth', why: md`It matched here only because simulated variances grew along the causal order. Measure $P$ in different units and the raw-unit answer changes too.` },
        { text: 'Standardising removes the artefact, so the standardised result is the true graph', misconception: 'standardising-restores-truth', why: c => md`The standardised run is the one that got every direction wrong here (${c.std4.text}). Once the variances are equalised, the least-squares score has lost what it was steering by, and it is not a reliable guide to direction.` },
        { text: 'Rescaling a column cannot change which graph is found, so one of the two runs must contain a bug', misconception: 'units-do-not-matter', why: md`It can, and it did. The least-squares term charges a parentless variable its full variance, so the cheapest graph depends on which variables have large variances.` },
      ],
      hints: [md`Which variables have the largest variances in the raw rows, and where do they sit in the true graph?`, md`A causal graph cannot depend on the units of measurement. A score can.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-notears',
      title: 'From memory',
      body: md`Without looking back: what does NOTEARS optimise, what does $h(W)$ measure and why does a gradient need it, and why is the returned graph not a guarantee of the true one?`,
      model: md`
NOTEARS writes the graph as a real-valued weight matrix $W$ and minimises least squares plus a sparsity penalty, subject to $h(W) = 0$.

$h(W) = \operatorname{tr}(e^{W \circ W}) - d$ adds up the weight of all closed walks: it is zero exactly for DAGs and grows smoothly with the strength of any cycle, so an optimiser can tell in which direction a matrix becomes more acyclic.

The least-squares score depends on the variances of the variables, so rescaling a column can flip arrows (varsortability). The method assumes linear relations, and its output is a hypothesis, not the true graph.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- The set of DAGs is discrete and huge (${c.nDags[4]} graphs on 4 nodes, about $${fmt(c.nDags[10], 2)}$ on 10), so classical methods search it by local moves.
- NOTEARS represents the graph as a weight matrix $W$ and measures cycles with $h(W) = \operatorname{tr}(e^{W \circ W}) - d$: zero exactly for DAGs, positive and smoothly graded otherwise (${fmt(c.ex.h, 3)} for a two-cycle of weight 1).
- It minimises least squares plus a sparsity penalty subject to $h(W) = 0$. Least squares alone prefers cycles. The constraint forces a direction.
- The least-squares score depends on the **units**. On the same simulated rows the optimiser returned the true graph in raw units and every arrow reversed after standardising.
- Good benchmark results can come from variance patterns (**varsortability**), not causal information. Treat the output as a hypothesis to check.

Next: learning a distribution over graphs, with prior knowledge, in DECI.`,
    },
  ],
};
