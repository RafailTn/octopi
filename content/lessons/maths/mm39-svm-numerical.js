import { md, fmt, pct, num } from '../../../app/runtime/md.js';

const vec = v => `(${v.map(x => fmt(x, 3)).join(', ')})`;
const hinge = t => Math.max(0, 1 - t);
const LRS = [0.002, 0.01, 0.05];
const EPOCHS = 40;

export default {
  id: 'mm39-svm-numerical',
  title: 'Fitting an SVM numerically: hinge loss and stochastic gradient descent',
  track: 'maths',
  minutes: 14,
  question: 'The soft-margin SVM was set up as a constrained optimisation problem. Can an ordinary gradient method fit it, and would it reach the same answer as a quadratic-program solver?',
  summary: 'Write the soft-margin SVM as regularised hinge loss, take a subgradient step on one example at a time, and check that stochastic gradient descent approaches the optimum a solver finds.',
  prereqs: ['mm23-gradient-descent', 'mm32-svm-margin', 'mm33-svm-kernels'],
  sources: [{ book: 'mml', chapter: 12, section: '12.5' }, { book: 'mml', chapter: 12, section: '12.2.5' }],
  misconceptions: {
    'kink-no-descent': 'Believing gradient descent cannot be used on a loss with a corner, because the derivative is undefined there',
    'sgd-exact': 'Expecting stochastic gradient descent with a fixed step size to stop exactly at the optimum',
    'inside-margin-free': 'Thinking a correctly classified point inside the margin contributes no gradient',
    'solvers-differ': 'Thinking the solver and gradient descent minimise different objectives, so their answers need not agree',
  },

  setup({ E }) {
    const ml = E.ml, sum = E.summary.sum;

    // Simulated data: two overlapping groups of 30 points with two measurements.
    const rng = new E.RNG('svm-sgd');
    const N = 60, C = 1;
    const X = [], y = [];
    for (let i = 0; i < N; i++) {
      const pos = i % 2 === 0;
      X.push([Math.round(rng.normal(pos ? 1 : -1, 1.1) * 10) / 10, Math.round(rng.normal(pos ? 0.8 : -0.8, 1.1) * 10) / 10]);
      y.push(pos ? 1 : -1);
    }
    const score = (w, b, x) => w[0] * x[0] + w[1] * x[1] + b;
    const objective = (w, b, Cc = C) => 0.5 * (w[0] ** 2 + w[1] ** 2) + Cc * sum(X.map((x, i) => hinge(y[i] * score(w, b, x))));
    // Gradient (a subgradient at a corner) of term i of the mean objective; parameters p = [w1, w2, b].
    const termGrad = (p, i, Cc = C, n = N) => {
      const t = y[i] * score([p[0], p[1]], p[2], X[i]);
      const a = t < 1 ? -Cc * y[i] : 0;
      return [p[0] / n + a * X[i][0], p[1] / n + a * X[i][1], a];
    };

    // Exact solution by the engine's SMO solver, for several C.
    const exact = ml.svmLinear(X, y, { C });
    const Jstar = objective(exact.w, exact.b);
    const byC = [0.1, 1, 10].map(Cc => {
      const f = ml.svmLinear(X, y, { C: Cc });
      return { C: Cc, w: f.w, support: f.support, margin: f.margin, nSupport: f.support.length };
    });

    // The exact solution satisfies the regularised-risk identity: J_C = C N J_lambda, lambda = 1/(C N).
    const lambda = 1 / (C * N);
    const Jlam = (w, b) => 0.5 * lambda * (w[0] ** 2 + w[1] ** 2) + sum(X.map((x, i) => hinge(y[i] * score(w, b, x)))) / N;
    const probes = [[[0.3, -0.2], 0.1], [[1.2, 0.4], -0.3], [exact.w, exact.b]];
    const lamIdentity = probes.every(([w, b]) => Math.abs(objective(w, b) - C * N * Jlam(w, b)) < 1e-9);

    // SGD runs at three step sizes; snapshot = parameters at the end of each epoch.
    const runs = LRS.map(lr => {
      const r = E.optim.sgd((p, i) => termGrad(p, i), N, [0, 0, 0], { lr, epochs: EPOCHS, seed: 3 });
      const snaps = Array.from({ length: EPOCHS + 1 }, (_, e) => r.path[e * N]);
      const gap = snaps.map(p => (objective([p[0], p[1]], p[2]) - Jstar) / Jstar);
      return { lr, snaps, gap };
    });
    const best = runs[1], fast = runs[2], slow = runs[0];
    const fastEarly = Math.min(...fast.gap.slice(0, 11));

    // Worked example: one update on a small problem.
    const ex = { Cc: 2, n: 4, w: [1, 0], b: 0, x: [0.5, 1], y: 1, lr: 0.1 };
    ex.f = score(ex.w, ex.b, ex.x);
    ex.t = ex.y * ex.f;
    ex.loss = hinge(ex.t);
    {
      const a = ex.t < 1 ? -ex.Cc * ex.y : 0;
      ex.g = [ex.w[0] / ex.n + a * ex.x[0], ex.w[1] / ex.n + a * ex.x[1], a];
    }
    ex.wNew = [ex.w[0] - ex.lr * ex.g[0], ex.w[1] - ex.lr * ex.g[1]];
    ex.bNew = ex.b - ex.lr * ex.g[2];
    ex.fNew = score(ex.wNew, ex.bNew, ex.x);

    // Practice (supported): a point beyond its margin line.
    const pa = { n: 4, Cc: 2, w: [-1, 0.5], b: 0, x: [2, 1], y: -1 };
    pa.t = pa.y * score(pa.w, pa.b, pa.x);
    pa.g1 = pa.w[0] / pa.n + (pa.t < 1 ? -pa.Cc * pa.y * pa.x[0] : 0);

    // Practice: a point inside the wrong side.
    const pb = { n: 4, Cc: 2, w: [0.5, 0.5], b: 0.25, x: [1, 2], y: -1, lr: 0.05 };
    pb.t = pb.y * score(pb.w, pb.b, pb.x);
    pb.a = pb.t < 1 ? -pb.Cc * pb.y : 0;
    pb.w1New = pb.w[0] - pb.lr * (pb.w[0] / pb.n + pb.a * pb.x[0]);
    pb.bNew = pb.b - pb.lr * pb.a;

    // Transfer: a correctly classified point far from the boundary.
    const far = { t: 3 };
    far.hinge = hinge(far.t);
    far.sq = (far.t - 1) ** 2;

    // Figure data: the line of each snapshot is solved for x2.
    const xs = X.map(p => p[0]), ys = X.map(p => p[1]);

    return {
      N, C, X, y, exact, Jstar, byC, lambda, lamIdentity, runs, best, fast, slow, fastEarly, ex, pa, pb, far, xs, ys,
      objective, nSupportExact: exact.support.length,
    };
  },

  claims: [
    c => c.exact.converged && c.Jstar > 0,
    // the exact solution is no worse than a grid of nearby parameter values (a convex objective: this is a sanity check)
    c => {
      let ok = true;
      for (const dw of [-0.1, 0, 0.1]) for (const dv of [-0.1, 0, 0.1]) for (const db of [-0.1, 0, 0.1]) {
        if (c.objective([c.exact.w[0] + dw, c.exact.w[1] + dv], c.exact.b + db) < c.Jstar - 1e-6) ok = false;
      }
      return ok;
    },
    c => c.lamIdentity && Math.abs(c.lambda - 1 / 60) < 1e-12,
    // SGD at the middle step size ends within 1% of the exact objective, never below it
    c => c.best.gap[EPOCHS] < 0.01 && c.best.gap[EPOCHS] > -1e-6,
    // SGD at the largest step reaches 2% within 10 epochs, at the smallest it does not
    c => c.fastEarly < 0.02 && c.slow.gap[10] > 0.2,
    // a fixed large step keeps jittering: the gap at epoch 20 is above its best gap by epoch 10
    c => c.fast.gap[20] > c.fast.gap[10] && c.fast.gap.slice(10).every(g => g < 0.03),
    // worked example
    c => c.ex.t === 0.5 && c.ex.loss === 0.5 && c.ex.g[0] === -0.75 && c.ex.g[1] === -2 && c.ex.g[2] === -2,
    c => Math.abs(c.ex.wNew[0] - 1.075) < 1e-9 && Math.abs(c.ex.wNew[1] - 0.2) < 1e-9 && Math.abs(c.ex.bNew - 0.2) < 1e-9 && c.ex.fNew > c.ex.f,
    c => c.pa.t === 1.5 && c.pa.g1 === -0.25,
    c => c.pb.t < 1 && Math.abs(c.pb.w1New - 0.39375) < 1e-9 && Math.abs(c.pb.bNew - 0.15) < 1e-9,
    c => c.far.hinge === 0 && c.far.sq === 4,
    // larger C: narrower margin, fewer support vectors
    c => c.byC[0].margin > c.byC[1].margin && c.byC[1].margin > c.byC[2].margin && c.byC[0].nSupport > c.byC[2].nSupport,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'An SVM without a solver',
      body: c => md`
You met the soft-margin SVM as a constrained problem: find $w$, $b$ and slacks $\xi_i$ that minimise $\tfrac12\|w\|^2 + C\sum_i \xi_i$ under inequality constraints. Solving it needs a quadratic-programming (QP) solver.

Because the slack at the optimum is exactly the hinge loss, the constraints can be removed:

$$J(w, b) = \tfrac12\|w\|^2 + C \sum_{i=1}^{N} \max\bigl(0,\ 1 - y_i (w^\top x_i + b)\bigr)$$

Here is a simulated set of $N = ${c.N}$ points in two overlapping groups, with $C = ${c.C}$. A QP-style solver reaches $J = ${fmt(c.Jstar, 2)}$. The question for this lesson: can plain gradient steps, one example at a time, get there too?`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Which points push?',
      body: md`
Gradient descent changes $w$ using the gradient of $J$. The hinge term of one point is $\max(0, 1 - t)$ with $t = y\,(w^\top x + b)$.

For a point with $t = 2$ (correct side, beyond the margin line), how much does that point's hinge term contribute to the gradient with respect to $w$?`,
      options: [
        { text: 'Nothing: the term is exactly zero there, and stays zero for small changes of $w$', correct: true, why: md`For $t > 1$ the term is the constant 0, so its derivative is 0. Only the regulariser $\tfrac12\|w\|^2$ has a gradient at such a point.` },
        { text: 'A small push, because it is correctly classified but could be more confident', misconception: 'inside-margin-free', why: md`The hinge loss does not reward extra confidence beyond the margin line: it is flat at 0 from $t = 1$ onwards.` },
        { text: 'The same push as a misclassified point, because the loss has a corner and so has no gradient', misconception: 'kink-no-descent', why: md`The corner is at $t = 1$, not $t = 2$. Away from it each piece is a straight line with a perfectly good slope.` },
      ],
      reveal: md`Away from $t = 1$ the hinge is a straight piece with slope 0 (for $t > 1$) or $-1$ (for $t < 1$). That is all a gradient step needs, except exactly at the corner.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The corner of the hinge',
      body: md`
The curve is the hinge loss of one point as a function of $t = y\,f(x)$. The dot marks the loss at the current $t$, and the readout gives the slope to use there.

Drag the vertical handle until the dot sits at the **corner**, where the slope changes.`,
      widget: {
        type: 'fnplot',
        params: {
          height: 300,
          handles: [{ id: 't', axis: 'x', value: -0.5, label: 'score t = y f(x)' }],
          view: s => {
            const t = s.t;
            // Drag tolerance is for reaching the goal. The hinge itself
            // has a set of subgradients only at exactly t = 1.
            const slope = t < 1 ? '-1' : t > 1 ? '0' : 'any value from -1 to 0';
            const side = t < 1 ? 'below 1' : t > 1 ? 'above 1' : 'at the corner';
            return {
              x: [-2, 3], y: [-0.4, 3.4], xLabel: 't = y f(x)', yLabel: 'hinge loss',
              curves: [{ fn: x => hinge(x), color: 0, label: 'hinge loss' }],
              points: [{ x: t, y: hinge(t), text: '', r: 6 }],
              readout: md`At t ≈ **${num(t, 3)}** (${side}) the loss is approximately **${num(hinge(t), 3)}**. Subgradient: **${slope}**.`,
              out: { t, atCorner: Math.abs(t - 1) < 0.05 },
            };
          },
        },
      },
      goal: 'Drag the handle to the corner of the hinge (t = 1). A gap smaller than 0.05 is close enough for the handle.',
      done: (c, w) => w.atCorner,
      solution: { t: 1 },
      feedback: {
        right: md`
At $t = 1$ the curve has a left slope of $-1$ and a right slope of $0$. Any number between them is a valid **subgradient** there. In practice one picks a side, usually $0$ (no push) when $t \ge 1$, and the method still works.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Subgradient of the objective',
      body: c => md`
At a corner a function has no single slope, but any line that touches it from below is a **subgradient**. The hinge term has a subgradient $0$ for $t \ge 1$ and $-1$ for $t < 1$. By the chain rule through $t_i = y_i(w^\top x_i + b)$, the objective's subgradient has one piece per point:

$$\nabla_w J = \qb{w} + \sum_i \qa{g_i}\, x_i, \qquad \partial_b J = \sum_i \qa{g_i}, \qquad \qa{g_i} = \begin{cases} -C\,y_i & t_i < 1 \\ 0 & t_i \ge 1 \end{cases}$$

The [[b:regulariser]] $\tfrac12\|w\|^2$ shrinks $w$ at every step. The [[a:hinge terms]] act only for points inside their margin line or on the wrong side, and push $w$ towards $y_i x_i$: the points that would be support vectors. A point beyond its margin line contributes nothing, which is the same fact as "only support vectors matter".`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Stochastic gradient descent and the regularised-risk form',
      body: c => md`
The objective is a sum over $N$ points, so a **stochastic gradient descent** (SGD) step uses one point $i$, picked in a random order, instead of all of them. Writing $J/N$ as an average of $N$ terms, term $i$ is $\tfrac{1}{2N}\|w\|^2 + C\max(0, 1 - t_i)$ and the update is

$$w \leftarrow w - \eta\,\bigl(\tfrac{1}{N} w + \qa{g_i} x_i\bigr), \qquad b \leftarrow b - \eta\,\qa{g_i}$$

with step size $\eta$. One pass through all points is an **epoch**.

The same objective is often written as **regularised empirical risk**: divide $J$ by $CN$ to get

$$\frac{1}{N}\sum_i \max(0, 1 - t_i) + \lambda\,\tfrac12\|w\|^2, \qquad \lambda = \frac{1}{CN}$$

Dividing by a positive constant does not move the minimiser, so a large $C$ is a small regularisation strength $\lambda$. Here $\lambda = ${fmt(c.lambda, 4)}$ for $C = ${c.C}$ and $N = ${c.N}$. The QP route (or the SMO algorithm that is used for the dual) and SGD attack this same function.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: one SGD step',
      body: c => md`
Take $N = ${c.ex.n}$, $C = ${c.ex.Cc}$, current $w = ${vec(c.ex.w)}$, $b = ${c.ex.b}$, step size $\eta = ${c.ex.lr}$. The chosen point is $x = ${vec(c.ex.x)}$ with $y = +1$. Do one update.`,
      lines: [
        c => md`Score: $f = w^\top x + b = ${fmt(c.ex.f, 3)}$, so $t = y f = ${fmt(c.ex.t, 3)}$. That is below 1, so the point is inside its margin line and the hinge is active (loss ${fmt(c.ex.loss, 2)}).`,
        c => md`Hinge piece: $g = -C y = ${fmt(c.ex.g[2], 3)}$.`,
        c => md`Gradient in $w$: $\tfrac{1}{N}w + g\,x = ${vec([c.ex.w[0] / c.ex.n, c.ex.w[1] / c.ex.n])} + ${fmt(c.ex.g[2], 3)}\cdot${vec(c.ex.x)} = ${vec(c.ex.g.slice(0, 2))}$. Gradient in $b$: $g = ${fmt(c.ex.g[2], 3)}$.`,
        c => md`Update: $w \leftarrow ${vec(c.ex.w)} - ${c.ex.lr}\cdot${vec(c.ex.g.slice(0, 2))} = ${vec(c.ex.wNew)}$ and $b \leftarrow ${fmt(c.ex.bNew, 3)}$.`,
        c => md`Check: the new score of this point is $${fmt(c.ex.fNew, 3)}$, up from $${fmt(c.ex.f, 3)}$. The step moved the line to give this point a larger $t$.`,
      ],
      ask: md`Why does the update move the line in the direction $+y\,x$ for this point?`,
      options: [
        { text: 'The gradient is $-C\\,y\\,x$ plus a shrinking term, and descent moves against the gradient', correct: true, why: md`The hinge term falls when $t = y(w^\top x + b)$ rises, and $t$ rises fastest along $y\,x$. Moving against the gradient is moving along $+y\,x$.` },
        { text: 'The step is always along the label, whatever the score', misconception: 'inside-margin-free', why: md`Only points with $t < 1$ push. A point with $t \ge 1$ gives $g = 0$ and only the shrinking term acts.` },
        { text: 'The regulariser $\\tfrac1N w$ pulls $w$ towards the point', why: md`The regulariser pulls $w$ towards zero, not towards a data point. It is the hinge piece that moves $w$ along $y\,x$.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'grad-beyond-margin', support: true,
      body: c => md`
With $N = ${c.pa.n}$, $C = ${c.pa.Cc}$, $w = ${vec(c.pa.w)}$, $b = ${c.pa.b}$, the point $x = ${vec(c.pa.x)}$ has label $y = ${c.pa.y}$.

Its score is $t = y(w^\top x + b) = ${fmt(c.pa.t, 2)}$. What is the **first component of this point's gradient** $\tfrac{1}{N}w + g\,x$?`,
      answer: c => ({ value: c.pa.g1, tol: 0.005 }),
      hints: [md`Is $t$ below 1? If not, $g = 0$.`, c => md`With $g = 0$ only $\tfrac1N w$ is left; its first component is ${c.pa.w[0]} divided by ${c.pa.n}.`],
      feedback: {
        right: c => md`$t = ${fmt(c.pa.t, 2)} \ge 1$, so the hinge piece is $0$ and the gradient is just $\tfrac1N w$: first component $${fmt(c.pa.g1, 2)}$. A point beyond its margin line only feeds the regulariser.`,
        wrong: c => md`$t = ${fmt(c.pa.t, 2)}$ is at least 1, so $g = 0$. The gradient reduces to $\tfrac1N w = ${vec(c.pa.w.map(v => v / c.pa.n))}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'sgd-step-w1',
      body: c => md`
With $N = ${c.pb.n}$, $C = ${c.pb.Cc}$, $\eta = ${c.pb.lr}$, $w = ${vec(c.pb.w)}$, $b = ${c.pb.b}$, one SGD step uses the point $x = ${vec(c.pb.x)}$ with $y = ${c.pb.y}$.

What is the first component of $w$ after the step?`,
      answer: c => ({ value: c.pb.w1New, tol: 0.003 }),
      hints: [md`Compute $t = y(w^\top x + b)$ first, to decide whether the hinge is active.`, c => md`Here $t = ${fmt(c.pb.t, 3)}$, so $g = -C y = ${c.pb.a}$. The update is $w_1 - \eta(\tfrac1N w_1 + g\,x_1)$.`],
      feedback: {
        right: c => md`$t = ${fmt(c.pb.t, 3)} < 1$, so $g = ${c.pb.a}$. The first gradient component is $${fmt(c.pb.w[0] / c.pb.n, 3)} + ${c.pb.a}\cdot${c.pb.x[0]}$, and the step gives $w_1 = ${fmt(c.pb.w1New, 4)}$. The bias becomes $${fmt(c.pb.bNew, 2)}$.`,
        wrong: c => md`This point has label $${c.pb.y}$, so $t = -(w^\top x + b) = ${fmt(c.pb.t, 3)}$, well below 1. Then $g = -C y = ${c.pb.a}$, and $w_1 \leftarrow w_1 - \eta(\tfrac1N w_1 + g\,x_1)$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'sgd-step-size',
      title: 'Step size and epochs',
      body: c => md`
The figure shows a line fitted by SGD on the simulated data after a number of epochs, with the exact solution dashed. The readout gives the objective $J$ relative to the exact value $${fmt(c.Jstar, 2)}$.

Choose the step size $\eta$ and an epoch so that, within **10 epochs**, $J$ is within **2%** of the exact optimum.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 340,
          controls: [
            { id: 'lr', label: 'step size', options: LRS, value: LRS[0] },
            { id: 'epoch', label: 'epoch', type: 'stepper', min: 0, max: EPOCHS, value: 0, interval: 150 },
          ],
          view: s => {
            const run = c.runs.find(r => r.lr === Number(s.lr)) || c.runs[0];
            const p = run.snaps[s.epoch], gap = run.gap[s.epoch];
            const line = (w1, w2, b) => x => -(w1 * x + b) / w2;
            const pos = c.X.filter((_, i) => c.y[i] === 1), neg = c.X.filter((_, i) => c.y[i] === -1);
            return {
              x: [-4, 4], y: [-4, 4], xLabel: 'measurement 1', yLabel: 'measurement 2',
              points: [
                { xs: pos.map(q => q[0]), ys: pos.map(q => q[1]), color: 0, r: 3.5, opacity: 1 },
                { xs: neg.map(q => q[0]), ys: neg.map(q => q[1]), color: 1, r: 3.5, opacity: 1 },
              ],
              curves: [
                { fn: line(c.exact.w[0], c.exact.w[1], c.exact.b), color: 'var(--muted)', dash: true },
                ...(Math.abs(p[1]) > 1e-9 ? [{ fn: line(p[0], p[1], p[2]), color: 2, label: 'SGD line' }] : []),
              ],
              legend: [
                { label: 'class +1', color: 0, kind: 'dot' }, { label: 'class -1', color: 1, kind: 'dot' },
                { label: 'exact solution', color: 'var(--muted)', kind: 'line', dash: true }, { label: 'SGD line', color: 2, kind: 'line' },
              ],
              readout: md`Step size ${num(run.lr, 3)}, epoch ${s.epoch}: J is **${pct(gap, 1)}** above the exact optimum.`,
              out: { gap },
            };
          },
        },
      }),
      check: (c, w) => (w.epoch <= 10 && w.gap < 0.02
        ? true
        : { ok: false, msg: w.epoch > 10 ? 'Stay within 10 epochs.' : 'Still more than 2% above the optimum: try a different step size, then step through the epochs.' }),
      solution: { lr: LRS[2], epoch: 10 },
      hints: [md`Compare how fast each step size closes the gap in the first epochs.`, md`The smallest step size moves so little per update that 10 epochs are not enough.`],
      feedback: {
        right: c => md`
With the largest step size $J$ gets within 2% of the optimum by epoch 10. With the smallest it is still ${pct(c.slow.gap[10], 0)} above the optimum there.

A larger step is faster early but never settles: the gap at epoch 20 is ${pct(c.fast.gap[20], 1)}, above its epoch-10 value of ${pct(c.fast.gap[10], 1)}, because each single-point step still jolts the line.`,
        wrong: md`Step through the epochs for each step size and watch the percentage in the readout. A very small step size barely moves in 10 epochs.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'why-agree',
      title: 'Same answer, two routes',
      body: c => md`
The SMO solver gives $J = ${fmt(c.Jstar, 2)}$ for the simulated data. SGD with step size ${c.best.lr} ends ${pct(c.best.gap[EPOCHS], 1)} above that after ${EPOCHS} epochs, and the line is almost the same.

Which statement best explains why the two methods end up at nearly the same line?`,
      options: [
        { text: 'Both minimise the same convex objective; SGD reaches only a neighbourhood of the minimum with a fixed step size', correct: true, why: md`The regularised hinge objective is convex, so there is one optimal value and a descent method can approach it. SGD uses noisy single-point steps, so a fixed step leaves it jittering near the minimum.` },
        { text: 'SGD minimises a different loss that happens to have a similar minimiser', misconception: 'solvers-differ', why: md`SGD here uses the subgradient of exactly the same $J$. Only the way of searching differs.` },
        { text: 'SGD with a fixed step size reaches the minimum exactly after enough epochs', misconception: 'sgd-exact', why: md`Each step uses one point, so the iterate keeps being pushed around. A fixed step leaves it near, not at, the minimum. Shrinking the step size over time brings it closer.` },
        { text: 'The corner of the hinge makes the objective non-convex, so both can land anywhere', misconception: 'kink-no-descent', why: md`The hinge is a maximum of two straight lines, which is convex, and the sum with $\tfrac12\|w\|^2$ stays convex. The corner does not create local minima.` },
      ],
      hints: [md`Is it the objective or the search that differs between the two methods?`],
    },
    {
      kind: 'table', phase: 'practice', id: 'effect-of-c',
      title: 'C and the fitted solution',
      body: c => md`
The exact solver was run on the same ${c.N} points with three values of $C$. In the regularised form the regularisation strength is $\lambda = 1/(CN)$, so these runs go from strong regularisation to weak.

For each fit, calculate the margin $1/\|w\| = 1/\sqrt{w_1^2+w_2^2}$ and round it to **two decimals**. Count the support point IDs for that fit. The same point can support several fits.`,
      fitReport: c => ({ points: c.X, fits: c.byC.map(({ C, w, support }) => ({ C, w, support })) }),
      rows: c => c.byC.map(r => `$C = ${r.C}$`),
      cols: ['margin', 'support vectors'],
      cells: c => c.byC.map(r => [{ value: r.margin, tol: 0.02, digits: 2 }, { value: r.nSupport, tol: 0.5 }]),
      hints: [md`Square each coefficient, add the squares and take the square root. Divide 1 by that length. For the count, follow one $C$ column in the point table and tally each Yes.`, md`A larger $C$ means weaker regularisation: expect a narrower margin and fewer points held inside it.`],
      feedback: {
        right: c => md`As $C$ grows from ${c.byC[0].C} to ${c.byC[2].C}, the margin falls from ${fmt(c.byC[0].margin, 2)} to ${fmt(c.byC[2].margin, 2)} and the support vectors from ${c.byC[0].nSupport} to ${c.byC[2].nSupport}. Strong regularisation (small $C$, large $\lambda$) keeps $w$ short, which gives a wide margin with many points inside it. Weak regularisation lets $w$ grow to reduce hinge losses.`,
        wrong: c => md`Use both entries of $w$ from the same fit. Take the reciprocal of its length and round only at the end. Count each support point once in that fit.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'hinge-vs-squared',
      title: 'Hinge loss against squared error',
      body: c => md`
A least-squares classifier with targets $\pm 1$ would charge each point $(t - 1)^2$ with $t = y f(x)$. A point has $t = ${c.far.t}$: it is correctly classified, beyond its margin line.

How do the two losses treat this point?`,
      options: c => [
        { text: `Hinge charges ${c.far.hinge}; squared error charges ${c.far.sq} and pulls the line to make $t$ smaller`, correct: true, why: md`$\max(0, 1 - ${c.far.t}) = ${c.far.hinge}$, but $(${c.far.t} - 1)^2 = ${c.far.sq}$. Squared error penalises being too confident on the correct side, which is not what a classifier wants.` },
        { text: 'Both charge 0, since the point is correctly classified', misconception: 'inside-margin-free', why: md`Squared error is 0 only at $t = 1$ exactly. Away from it, in either direction, it charges.` },
        { text: `Hinge charges ${c.far.sq} and squared error charges ${c.far.hinge}`, misconception: 'slip', why: md`The labels are the wrong way round: hinge is flat beyond the margin line, squared error is not.` },
      ],
      hints: [md`Evaluate $\max(0, 1 - t)$ and $(t - 1)^2$ at $t = 3$.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-svm-numerical',
      title: 'From memory',
      body: md`Without looking back: write the soft-margin SVM as an unconstrained problem, say what one SGD step does and which points move the line, and how $C$ relates to regularisation.`,
      model: md`
The SVM minimises $\tfrac12\|w\|^2 + C\sum_i \max(0, 1 - y_i(w^\top x_i + b))$: a regulariser plus the hinge loss. A point's subgradient is $-C y_i x_i$ if $y_i f(x_i) < 1$ and zero otherwise, so only points inside their margin line or misclassified move the line (the regulariser shrinks $w$ every step). An SGD step takes one point, in random order, and moves $w$ and $b$ against its subgradient.

The same objective written as average hinge loss plus $\lambda\tfrac12\|w\|^2$ has $\lambda = 1/(CN)$, so a large $C$ means weak regularisation. A QP/SMO solver and SGD minimise the same convex objective; SGD with a fixed step size gets near the optimum and jitters around it.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The soft-margin SVM is regularised hinge loss: $\tfrac12\|w\|^2 + C\sum_i\max(0, 1 - y_i f(x_i))$. The hinge has a corner at $t = 1$, handled with a **subgradient**.
- A point with $y_i f(x_i) \ge 1$ has zero hinge gradient. Only points inside or beyond the wrong side of their margin line push $w$ along $y_i x_i$.
- **SGD** updates on one point at a time. With a fixed step size it approaches, but jitters around, the optimum.
- Dividing by $CN$ gives average hinge loss plus $\lambda\,\tfrac12\|w\|^2$ with $\lambda = 1/(CN)$: large $C$ is weak regularisation, a narrower margin.
- The QP/SMO route and SGD minimise the same convex objective, so they agree up to SGD's noise.

This closes the chapter on support vector machines.`,
    },
  ],
};
