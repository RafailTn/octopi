import { md, fmt, num } from '../../../app/runtime/md.js';

const r = x => String(Math.round(x * 1e4) / 1e4);
const vec = v => `(${v.map(r).join(', ')})`;
// A linear expression such as "4\lambda_1 - 3\lambda_2" from coefficients.
const linExpr = (coef, sym) => {
  const terms = coef.map((a, i) => ({ a, s: `${sym}_${i + 1}` })).filter(t => Math.abs(t.a) > 1e-12);
  return terms.map((t, k) => {
    const mag = Math.abs(t.a) === 1 ? '' : r(Math.abs(t.a));
    const sign = t.a < 0 ? (k === 0 ? '-' : ' - ') : (k === 0 ? '' : ' + ');
    return `${sign}${mag}${t.s}`;
  }).join('') || '0';
};

// Hook problem: minimise (x - 3)^2 subject to x <= 1, i.e. g(x) = x - 1 <= 0.
const F0 = x => (x - 3) ** 2;
const LAG0 = (x, lam) => F0(x) + lam * (x - 1);

// The figure: f, the Lagrangian for a chosen multiplier, and the lowest point of L.
const lagFigure = (c, lam) => ({
  type: 'fnplot',
  params: {
    height: 330,
    controls: [{ id: 'lam', label: 'multiplier λ', min: 0, max: 8, step: 0.1, value: lam }],
    view: s => {
      const xm = c.xOf(s.lam), d = c.D(s.lam);
      return {
        x: [-1, 5], y: [-3, 14], xLabel: 'x', yLabel: 'value',
        bands: [{ x1: -1, x2: 1, color: 4 }],
        curves: [
          { fn: F0, color: 0, width: 2.4, label: 'f' },
          { fn: x => LAG0(x, s.lam), color: 1, width: 2.4, dash: true, label: 'L(x, λ)' },
        ],
        hlines: [{ y: c.pStar, label: `p* = ${num(c.pStar, 0)}`, dash: true }],
        points: [{ xs: [xm], ys: [d], color: 2, r: 6 }],
        texts: [{ x: -0.9, y: 13, text: 'allowed: x ≤ 1' }, { x: xm, y: d, text: 'lowest point of L', dx: 8, dy: 16 }],
        readout: md`λ = **${num(s.lam, 1)}**. Lowest value of L: **${num(d, 3)}** at x = ${num(xm, 2)}. Constrained minimum p* = ${num(c.pStar, 0)}.`,
        out: { D: d, xm },
      };
    },
  },
});

export default {
  id: 'mm41-inequality-duality',
  title: 'Inequality constraints and Lagrangian duality',
  track: 'maths',
  minutes: 15,
  question: 'You must stay inside a region, not on a curve. How do multipliers turn that into a problem without constraints, and how can they prove that no allowed point does better than the one you found?',
  summary: 'Write an inequality-constrained problem with its Lagrangian, compute the dual function, use weak duality to bound the constrained minimum from below, and write linear and quadratic programmes and their duals in standard form.',
  prereqs: ['mm24-lagrange', 'mm25-convexity'],
  sources: [
    { book: 'mml', chapter: 7, section: '7.2' },
    { book: 'mml', chapter: 7, section: '7.3.1' },
    { book: 'mml', chapter: 7, section: '7.3.2' },
  ],
  misconceptions: {
    'inequality-multiplier-any-sign': 'Letting the multiplier of an inequality constraint take either sign, as for an equality constraint',
    'dual-inner-feasible': 'Thinking the minimiser of the Lagrangian for a given multiplier must satisfy the constraints',
    'lambda-sign-for-convexity': 'Thinking the multiplier must be non-negative to keep the Lagrangian convex',
    'dual-equality-copied': 'Reading the equality constraints of the LP dual as the primal constraints held tight',
  },

  setup({ E }) {
    const S = E.summary;
    // Hook: primal minimum by a fine grid over the allowed region x <= 1.
    const gridX = S.linspace(-5, 1, 60001);
    const pStar = S.min(gridX.map(F0));
    const xStar = gridX[S.argmin(gridX.map(F0))];
    // Dual function: L(., lam) is a parabola with minimiser 3 - lam/2.
    const xOf = lam => 3 - lam / 2;
    const D = lam => LAG0(xOf(lam), lam);
    // Check the closed-form minimiser against a grid for one value.
    const wide = S.linspace(-10, 10, 200001);
    const Dgrid2 = S.min(wide.map(x => LAG0(x, 2)));
    const lams = S.linspace(0, 10, 10001);
    const Ds = lams.map(D);
    const lamStar = lams[S.argmax(Ds)], dStar = S.max(Ds);
    const lam0 = 0.5;
    const ex = { D1: D(1), D2: D(2), x2: xOf(2), lamStar, dStar, xAtStar: xOf(lamStar) };

    // Sign of the multiplier: lam = -2 at the allowed point x = 0.
    const neg = { lam: -2, x: 0, f: F0(0), L: LAG0(0, -2) };

    // Supported practice: the looser rule x <= 5 (inactive at the optimum).
    const D5 = lam => { const x = 3 - lam / 2; return F0(x) + lam * (x - 5); };
    const D5s = lams.map(D5);
    const loose = { lamStar: lams[S.argmax(D5s)], dStar: S.max(D5s), pStar: F0(3), unconstrainedMax: (() => { const ls = S.linspace(-10, 10, 20001); return ls[S.argmax(ls.map(D5))]; })() };

    // Unsupported practice: minimise 2x^2 subject to x >= 3, g = 3 - x.
    const f2 = x => 2 * x * x;
    const D3 = lam => { const x = lam / 4; return f2(x) + lam * (3 - x); };
    const lams2 = S.linspace(0, 30, 30001);
    const D3s = lams2.map(D3);
    const quad = { lamStar: lams2[S.argmax(D3s)], dStar: S.max(D3s), pStar: S.min(S.linspace(3, 10, 7001).map(f2)), D4: D3(4) };

    // LP: minimise x1 + 2 x2 subject to x1 + x2 >= 4, x1 <= 3, x2 >= 0.
    const c = [1, 2];
    const A = [[-1, -1], [1, 0], [0, -1]];
    const b = [-4, 3, 0];
    const feasible = x => A.every((row, i) => row[0] * x[0] + row[1] * x[1] <= b[i] + 1e-9);
    // Primal: best vertex (intersections of two constraint lines).
    let pLP = Infinity, xLP = null;
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
      const M = [A[i], A[j]];
      if (Math.abs(E.linalg.det(M)) < 1e-12) continue;
      const x = E.linalg.solve(M, [b[i], b[j]]).map(v => Math.round(v * 1e9) / 1e9);
      if (feasible(x)) { const v = c[0] * x[0] + c[1] * x[1]; if (v < pLP) { pLP = v; xLP = x; } }
    }
    // Dual: max -b'lam s.t. c + A'lam = 0, lam >= 0. Basic solutions: one lam set to zero.
    const At = E.linalg.transpose(A);
    let dLP = -Infinity, lamLP = null;
    for (let k = 0; k < 3; k++) {
      const keep = [0, 1, 2].filter(i => i !== k);
      const M = At.map(row => keep.map(i => row[i]));
      if (Math.abs(E.linalg.det(M)) < 1e-12) continue;
      const sol = E.linalg.solve(M, c.map(v => -v));
      const lam = [0, 0, 0]; keep.forEach((i, t) => { lam[i] = Math.round(sol[t] * 1e9) / 1e9; });
      if (lam.every(v => v >= -1e-9)) { const v = -E.linalg.dot(b, lam); if (v > dLP) { dLP = v; lamLP = lam; } }
    }
    const negB = b.map(v => -v);
    // Spot check on random allowed points: none costs less than the dual value.
    const rng = new E.RNG('mm41-lp-check');
    let minSeen = Infinity;
    for (let t = 0; t < 4000; t++) {
      const x = [rng.unif(-6, 3), rng.unif(0, 12)];
      if (feasible(x)) minSeen = Math.min(minSeen, c[0] * x[0] + c[1] * x[1]);
    }
    // Rows of c + A'lam = 0, written out.
    const dualRows = At.map((row, j) => {
      const t = linExpr(row, '\\lambda');
      return `${r(c[j])}${t.startsWith('-') ? ' ' : ' + '}${t} = 0`;
    });
    const lp = { c, A, b, negB, pLP, xLP, dLP, lamLP, minSeen, dualRows };

    return { pStar, xStar, xOf, D, Dgrid2, lamStar, dStar, lam0, D0: D(lam0), ex, neg, loose, quad, lp };
  },

  claims: [
    c => Math.abs(c.pStar - 4) < 1e-9 && Math.abs(c.xStar - 1) < 1e-9,
    c => Math.abs(c.Dgrid2 - c.ex.D2) < 1e-6 && Math.abs(c.ex.D2 - 3) < 1e-12 && Math.abs(c.ex.D1 - 1.75) < 1e-12 && c.ex.x2 === 2,
    c => Math.abs(c.lamStar - 4) < 1e-9 && Math.abs(c.dStar - 4) < 1e-12 && Math.abs(c.ex.xAtStar - 1) < 1e-12,
    // weak duality on the grid of multipliers
    c => Array.from({ length: 101 }, (_, i) => i / 10).every(l => c.D(l) <= c.pStar + 1e-12),
    c => c.D0 < c.pStar - 2,
    c => c.neg.f === 9 && c.neg.L === 11,
    c => c.loose.lamStar === 0 && Math.abs(c.loose.dStar) < 1e-12 && c.loose.pStar === 0,
    c => Math.abs(c.quad.lamStar - 12) < 1e-9 && Math.abs(c.quad.dStar - 18) < 1e-9 && Math.abs(c.quad.pStar - 18) < 1e-9 && Math.abs(c.quad.D4 - 10) < 1e-12,
    c => c.lp.pLP === 5 && c.lp.xLP[0] === 3 && c.lp.xLP[1] === 1,
    c => Math.abs(c.loose.unconstrainedMax + 4) < 1e-9,
    // the hints and feedback of the LP dual step work with these two rows
    c => c.lp.dualRows[0] === '1 -\\lambda_1 + \\lambda_2 = 0' && c.lp.dualRows[1] === '2 -\\lambda_1 - \\lambda_3 = 0',
    c => c.lp.negB.join() === '4,-3,0',
    c => c.lp.dLP === 5 && c.lp.lamLP[0] === 2 && c.lp.lamLP[1] === 1 && c.lp.lamLP[2] === 0,
    c => c.lp.minSeen >= c.lp.dLP - 1e-9,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Inside a region, not on a curve',
      body: c => md`
Minimise $f(x) = (x - 3)^2$ subject to $x \le 1$.

The unconstrained minimum, $x = 3$, is not allowed. Here you can see the answer: the best allowed point is the edge, $x = ${r(c.xStar)}$, with $f = ${r(c.pStar)}$. Call that constrained minimum $p^*$.

In a problem with many variables and constraints you cannot see the allowed region. You want a way to **prove** that no allowed point beats your candidate, without searching them all.

The idea: drop the rule and instead charge a price. For a number $\lambda \ge 0$, minimise

$$L(x, \lambda) = (x - 3)^2 + \lambda\,(x - 1)$$

over **all** $x$. The added term is negative where $x < 1$ and positive where $x > 1$.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Above or below?',
      body: c => md`
Take $\lambda = 2$, so $L(x, 2) = (x - 3)^2 + 2(x - 1)$, and find its lowest value over all $x$, allowed or not.

The constrained minimum is $p^* = ${r(c.pStar)}$. How does the lowest value of $L(x, 2)$ compare with it?`,
      options: [
        { text: 'Below p* (or equal to it), never above', correct: true, why: md`At the allowed point $x = 1$, $L$ equals $f$, and over the allowed side the added term is at most 0. The lowest value of $L$ over all $x$ can only be lower still.` },
        { text: 'Exactly p*, for any λ', why: md`Only a well-chosen $\lambda$ reaches $p^*$. A small one barely tilts $f$, and the lowest value of $L$ is then near $f$'s unconstrained minimum of 0.` },
        { text: 'Above p*, because the price is added on', why: md`The price is added, but it is negative on the allowed side $x < 1$. That pulls $L$ below $f$ exactly where the allowed points are.` },
      ],
      reveal: c => md`The lowest value of $L(x, 2)$ is ${r(c.ex.D2)}, at $x = ${r(c.ex.x2)}$: below ${r(c.pStar)}. Next you will vary $\lambda$ and see whether any choice gets above $p^*$.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Raise the floor',
      body: md`
The solid curve is $f(x) = (x - 3)^2$; the shaded strip is the allowed region $x \le 1$. The dashed curve is $L(x, \lambda) = f(x) + \lambda(x - 1)$, and the dot marks its lowest point over all $x$.

The horizontal line is the constrained minimum $p^*$.

Move the slider. Watch where the dot is and how high it sits.`,
      widget: c => lagFigure(c, c.lam0),
      goal: c => `Choose λ so that the lowest point of L is as high as you can get it (within 0.01 of the best possible).`,
      done: (c, w) => w.D > c.dStar - 0.01,
      solution: c => ({ lam: c.lamStar }),
      feedback: {
        right: c => md`
At $\lambda = ${r(c.lamStar)}$ the lowest value of $L$ is ${r(c.dStar)}, exactly $p^*$, and it is reached at $x = ${r(c.ex.xAtStar)}$, the constrained minimiser. Raise $\lambda$ further and the dot slides into the allowed strip but drops again.

For no $\lambda$ did the dot rise above the line. Each $\lambda$ gives a **lower bound** on $p^*$, and the best one here is exact.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The Lagrangian with inequality constraints',
      widget: c => lagFigure(c, 2),
      body: md`
The general problem: minimise $f(x)$ subject to $g_i(x) \le 0$ for $i = 1, \dots, m$. Any "stay inside" rule can be written this way: $x \le 1$ becomes $g(x) = x - 1 \le 0$, and $x \ge 3$ becomes $g(x) = 3 - x \le 0$.

Give each constraint a **multiplier** $\lambda_i \ge 0$ and form the **Lagrangian**

$$\qb{L(x, \lambda)} = \qa{f(x)} + \sum_{i=1}^{m} \lambda_i\, g_i(x)$$

In the figure [[a:the solid curve]] is $\qa{f}$ and [[b:the dashed curve]] is $\qb{L}$. On allowed points every $g_i \le 0$, so with $\lambda_i \ge 0$ the added terms are at most 0: there $\qb{L} \le \qa{f}$.

A note on signs. For an equality constraint ($g = 0$) the sign of the multiplier is free, which is why the previous lesson could write $f - \lambda g$. With inequalities the sign matters. This lesson follows MML: constraints as $g_i \le 0$, a plus sign, and $\lambda_i \ge 0$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Primal, dual and weak duality',
      widget: c => lagFigure(c, 2),
      body: md`
The original problem is the **primal** problem, with minimum $p^*$. For each $\lambda \ge 0$ the **dual function** is the greatest lower bound (**infimum**) of $L$ over **all** $x$:

$$\qc{D(\lambda)} = \inf_x L(x, \lambda)$$

Here the dot marks an attained minimum. A bound need not be attained. For example, $e^x$ approaches zero as $x \to -\infty$ but stays positive. For any $\lambda \ge 0$ and any allowed $x$,

$$\qc{D(\lambda)} \le L(x, \lambda) = f(x) + \textstyle\sum_i \lambda_i g_i(x) \le f(x)$$

so $\qc{D(\lambda)} \le p^*$. This is **weak duality**. The **dual problem** asks for the best such bound: maximise $D(\lambda)$ subject to $\lambda \ge 0$.

The **minimax inequality** is $\sup_{\lambda\ge0}\inf_x L \le \inf_x\sup_{\lambda\ge0} L$. Here $\sup$ means least upper bound. The right side enforces feasibility because any violated constraint can be priced arbitrarily high.

When the best bound equals $p^*$, as in the figure, that is **strong duality**. It holds for convex problems under mild conditions and can fail otherwise.`,
    },
    {
      kind: 'choice', phase: 'name', id: 'why-lambda-nonnegative',
      title: 'Why the multiplier must not be negative',
      body: c => md`
Minimise $f(x) = (x - 3)^2$ subject to $x \le 1$, written $g(x) = x - 1 \le 0$, with Lagrangian $L(x, \lambda) = f(x) + \lambda g(x)$.

Weak duality says the lowest value of $L$ over all $x$ is at most the constrained minimum, for every $\lambda \ge 0$. Why does the argument need $\lambda \ge 0$?`,
      options: [
        { text: 'On allowed points g ≤ 0, and λg ≤ 0 there only if λ ≥ 0. That is the step L ≤ f in the bound', correct: true, why: c => md`The bound chains $D(\lambda) \le L(x, \lambda) \le f(x)$ at allowed $x$. With $\lambda = ${c.neg.lam}$ at the allowed point $x = ${c.neg.x}$: $f = ${c.neg.f}$ but $L = ${c.neg.f} + (${c.neg.lam})(${c.neg.x} - 1) = ${c.neg.L}$, above $f$, and the chain breaks.` },
        { text: 'It does not: as with equality constraints, any sign works', misconception: 'inequality-multiplier-any-sign', why: md`For an equality constraint $g = 0$ at every allowed point, so $\lambda g = 0$ whatever the sign. With an inequality $g$ can be negative on allowed points, and a negative $\lambda$ then adds a positive amount.` },
        { text: 'λ ≥ 0 keeps L convex in x, so that its minimum can be found', misconception: 'lambda-sign-for-convexity', why: md`Adding $\lambda (x - 1)$ adds a straight line, which does not change the curvature for any sign of $\lambda$. The sign matters for the bound, not for the shape.` },
        { text: 'λ ≥ 0 guarantees that the minimiser of L is an allowed point', misconception: 'dual-inner-feasible', why: md`It does not: for $\lambda = 2$ the minimiser of $L$ is $x = 2$, outside $x \le 1$. The bound holds anyway, because it never needed the minimiser to be allowed.` },
      ],
      hints: [md`Write out the chain $D(\lambda) \le L(x, \lambda) \le f(x)$ for an allowed $x$. Which link uses the sign of $\lambda$?`],
    },
    {
      kind: 'read', phase: 'name',
      title: 'Linear and quadratic programmes',
      body: md`
A **linear programme** (LP) in standard form: minimise $c^\top x$ subject to $Ax \le b$. Each row $a_i^\top$ of $A$ with entry $b_i$ is one constraint $a_i^\top x \le b_i$; a "$\ge$" constraint is multiplied by $-1$ to fit.

Its Lagrangian is $c^\top x + \lambda^\top (Ax - b) = (c + A^\top \lambda)^\top x - b^\top \lambda$. A linear function of $x$ has a lowest value only if it is flat, so $D(\lambda) = -b^\top \lambda$ when $c + A^\top \lambda = 0$, and $-\infty$ otherwise. The dual is another LP, with one variable per primal constraint:

$$\max_\lambda\; -b^\top \lambda \quad \text{s.t.}\quad c + A^\top \lambda = 0,\; \lambda \ge 0$$

A **quadratic programme** (QP): minimise $\tfrac12 x^\top Q x + c^\top x$ subject to $Ax \le b$, with $Q$ positive definite. Now $L$ is a bowl in $x$ with minimiser $x = -Q^{-1}(c + A^\top \lambda)$ for every $\lambda$, so the dual's only constraint is $\lambda \ge 0$:

$$D(\lambda) = -\tfrac12 (c + A^\top\lambda)^\top Q^{-1} (c + A^\top\lambda) - b^\top \lambda$$`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example: the dual function',
      body: c => md`Find the dual function and solve the dual problem for: minimise $f(x) = (x - 3)^2$ subject to $x \le 1$, with $g(x) = x - 1$.`,
      lines: [
        md`$L(x, \lambda) = (x - 3)^2 + \lambda (x - 1)$. For fixed $\lambda$ this is a parabola in $x$. Set $\partial L / \partial x = 2(x - 3) + \lambda = 0$: the minimiser is $x = 3 - \lambda/2$.`,
        md`Substitute: $D(\lambda) = (\lambda/2)^2 + \lambda\,(2 - \lambda/2) = 2\lambda - \lambda^2/4$.`,
        c => md`Weak duality in action: $D(1) = ${r(c.ex.D1)}$ and $D(2) = ${r(c.ex.D2)}$, both below $p^* = ${r(c.pStar)}$.`,
        c => md`Dual problem: maximise $D(\lambda)$ for $\lambda \ge 0$. $D'(\lambda) = 2 - \lambda/2 = 0$ at $\lambda = ${r(c.lamStar)}$, where $D = ${r(c.dStar)}$, equal to $p^*$.`,
        c => md`At $\lambda = ${r(c.lamStar)}$ the minimiser of $L$ is $x = 3 - ${r(c.lamStar / 2)} = ${r(c.ex.xAtStar)}$: the constrained minimiser. The dual found both the value and the point.`,
      ],
      ask: md`In the first line the derivative was set to zero with no regard to the rule $x \le 1$. Why is that legitimate?`,
      options: [
        { text: 'Here D(λ) is the lowest value of the parabola over all x. The constraint now lives only in the priced term, so this is an ordinary unconstrained minimum of a parabola', correct: true, why: md`That is what makes the dual useful: each $D(\lambda)$ is an easy, unconstrained problem, and weak duality holds whether or not its minimiser is allowed.` },
        { text: 'Because the minimiser 3 − λ/2 is always an allowed point', misconception: 'dual-inner-feasible', why: md`For $\lambda = 2$ it is $x = 2$, which breaks $x \le 1$. It becomes allowed only for $\lambda \ge 4$, and the argument never needed it to be.` },
        { text: 'Because at a constrained minimum the derivative of f is zero', misconception: 'constraint-ignored', why: md`At the constrained minimum $x = 1$ the derivative of $f$ is $2(1 - 3) = -4$, not zero. The derivative set to zero is that of $L$, not of $f$.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'inactive-constraint-multiplier', support: true,
      title: 'A constraint that does not bind',
      body: md`
Minimise $f(x) = (x - 3)^2$ subject to $x \le 5$, written $g(x) = x - 5 \le 0$.

The minimiser of $L(x, \lambda) = (x - 3)^2 + \lambda (x - 5)$ is $x = 3 - \lambda/2$, which gives the dual function

$$D(\lambda) = -\tfrac14 \lambda^2 - 2\lambda$$

Which multiplier $\lambda$ solves the dual problem (maximise $D$ subject to $\lambda \ge 0$)?`,
      answer: c => ({ value: c.loose.lamStar, tol: 0.01 }),
      hints: [md`Where does $D$ have its peak if you ignore $\lambda \ge 0$? Is that allowed?`, md`For $\lambda \ge 0$ both terms of $D$ only fall as $\lambda$ grows.`],
      feedback: {
        right: c => md`$D$ falls for every $\lambda \ge 0$, so the best multiplier is $\lambda = ${r(c.loose.lamStar)}$, with $D = ${r(c.loose.dStar)}$. That equals the constrained minimum: $x = 3$ is allowed and $f(3) = ${r(c.loose.pStar)}$.

A constraint that is not touching at the optimum gets multiplier zero. In general $\lambda_i\, g_i(x^*) = 0$ at the optimum (when strong duality holds): either the constraint binds or its price is zero.`,
        wrong: c => md`The peak of $-\tfrac14\lambda^2 - 2\lambda$ is at $\lambda = ${r(c.loose.unconstrainedMax)}$, which is not allowed. On $\lambda \ge 0$ the function only decreases, so take the smallest allowed $\lambda$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'dual-of-quadratic-bound',
      title: 'Solve a dual by hand',
      body: md`
Minimise $f(x) = 2x^2$ subject to $x \ge 3$.

Write the constraint in the form $g(x) \le 0$, form the Lagrangian $f + \lambda g$, find the dual function $D(\lambda)$, and fill in the table.`,
      rows: ['λ that maximises D (with λ ≥ 0)', 'D at that λ', 'constrained minimum p*', 'D(4)'],
      cols: ['value'],
      cells: c => [[{ value: c.quad.lamStar, tol: 0.01 }], [{ value: c.quad.dStar, tol: 0.01 }], [{ value: c.quad.pStar, tol: 0.01 }], [{ value: c.quad.D4, tol: 0.01 }]],
      hints: [md`$g(x) = 3 - x$, so $L = 2x^2 + \lambda(3 - x)$. Its minimiser over $x$ is $x = \lambda/4$.`, md`Substituting gives $D(\lambda) = 3\lambda - \lambda^2/8$.`],
      feedback: {
        right: c => md`$D(\lambda) = 3\lambda - \lambda^2/8$ peaks at $\lambda = ${r(c.quad.lamStar)}$ with $D = ${r(c.quad.dStar)}$, and the constrained minimum is $f(3) = ${r(c.quad.pStar)}$: no gap. A non-optimal multiplier still gives a valid bound, $D(4) = ${r(c.quad.D4)} \le ${r(c.quad.pStar)}$.`,
        wrong: c => md`With $g = 3 - x$, $\partial L/\partial x = 4x - \lambda = 0$ gives $x = \lambda/4$, and $D(\lambda) = 2(\lambda/4)^2 + \lambda(3 - \lambda/4) = 3\lambda - \lambda^2/8$. Maximise it over $\lambda \ge 0$; $p^*$ is $f$ at the edge $x = 3$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'lp-standard-form',
      title: 'An LP in standard form',
      body: md`
A linear programme: minimise $x_1 + 2x_2$ subject to

$$x_1 + x_2 \ge 4, \qquad x_1 \le 3, \qquad x_2 \ge 0$$

Write it in standard form, minimise $c^\top x$ subject to $Ax \le b$, keeping the constraints in this order. Each row of the table is one constraint $a_{i1} x_1 + a_{i2} x_2 \le b_i$.`,
      rows: ['x₁ + x₂ ≥ 4', 'x₁ ≤ 3', 'x₂ ≥ 0'],
      cols: ['a₁', 'a₂', 'b'],
      cells: c => c.lp.A.map((row, i) => [{ value: row[0], tol: 1e-6 }, { value: row[1], tol: 1e-6 }, { value: c.lp.b[i], tol: 1e-6 }]),
      hints: [md`A "$\ge$" constraint becomes "$\le$" after multiplying both sides by $-1$.`, md`$x_1 + x_2 \ge 4$ is $-x_1 - x_2 \le -4$.`],
      feedback: {
        right: c => md`$A = \begin{pmatrix} ${c.lp.A.map(row => row.join(' & ')).join(' \\\\ ')} \end{pmatrix}$, $b = ${vec(c.lp.b)}$, $c = ${vec(c.lp.c)}$. Both "$\ge$" rows changed sign; the "$\le$" row was already in form.`,
        wrong: md`Only "$\le$" fits the standard form. Multiply each "$\ge$" constraint through by $-1$: the coefficients and the right-hand side all change sign. $x_2 \ge 0$ becomes $0 \cdot x_1 - x_2 \le 0$.`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'lp-dual-certificate',
      title: 'A certificate from the dual',
      body: c => md`
The LP: minimise $x_1 + 2x_2$ subject to $x_1 + x_2 \ge 4$, $x_1 \le 3$, $x_2 \ge 0$. In standard form $c = ${vec(c.lp.c)}$, $A = \begin{pmatrix} ${c.lp.A.map(row => row.join(' & ')).join(' \\\\ ')} \end{pmatrix}$, $b = ${vec(c.lp.b)}$.

Its dual, $\max -b^\top\lambda$ subject to $c + A^\top\lambda = 0$ and $\lambda \ge 0$, reads

$$\max\; ${linExpr(c.lp.negB, '\\lambda')} \quad\text{s.t.}\quad \begin{gathered} ${c.lp.dualRows.join(' \\\\ ')} \end{gathered}, \;\; \lambda \ge 0$$

What is the largest value the dual objective can take?`,
      answer: c => ({ value: c.lp.dLP, tol: 0.01 }),
      hints: [md`Express $\lambda_1$ and $\lambda_3$ through $\lambda_2$ using the two equations. Which values of $\lambda_2$ keep all three non-negative?`, md`$\lambda_1 = 1 + \lambda_2$ and $\lambda_3 = 1 - \lambda_2$, so $0 \le \lambda_2 \le 1$. Write the objective in terms of $\lambda_2$.`],
      feedback: {
        right: c => md`The objective is $4(1 + \lambda_2) - 3\lambda_2 = 4 + \lambda_2$, largest at $\lambda_2 = 1$: $\lambda = ${vec(c.lp.lamLP)}$ and dual value ${r(c.lp.dLP)}.

By weak duality no allowed point costs less than ${r(c.lp.dLP)}. The allowed point $${vec(c.lp.xLP)}$ costs exactly ${r(c.lp.pLP)}, so it is optimal, proved without searching. Note $\lambda_3 = 0$: the constraint $x_2 \ge 0$ is not touching at $x_2 = ${r(c.lp.xLP[1])}$.`,
        wrong: md`From the equations, $\lambda_1 = 1 + \lambda_2$ and $\lambda_3 = 2 - \lambda_1 = 1 - \lambda_2$. Non-negativity forces $0 \le \lambda_2 \le 1$. Substitute into $4\lambda_1 - 3\lambda_2$ and take the best $\lambda_2$ in that range.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'lp-vs-qp-dual',
      title: 'Why the LP dual has an equation',
      body: md`
The dual of a linear programme (minimise $c^\top x$ subject to $Ax \le b$) carries the equality constraint $c + A^\top\lambda = 0$ as well as $\lambda \ge 0$.

The dual of a quadratic programme (minimise $\tfrac12 x^\top Q x + c^\top x$ subject to $Ax \le b$, with $Q$ positive definite) carries only $\lambda \ge 0$.

Why the difference?`,
      options: [
        { text: 'In the LP, L is linear in x, so its infimum over x is −∞ unless the coefficient c + Aᵀλ is zero. In the QP, L is a bowl in x with a finite minimum for every λ', correct: true, why: md`The equality is not a rule anyone imposes: it marks the only multipliers for which $D(\lambda)$ is finite. A $-\infty$ bound says nothing, so the dual keeps just those $\lambda$.` },
        { text: 'The equations are the primal constraints Ax ≤ b, held tight at the optimum', misconception: 'dual-equality-copied', why: md`$c + A^\top\lambda = 0$ has one equation per primal **variable**, not per constraint, and it involves $\lambda$, not $x$. It is the condition $\partial L / \partial x = 0$.` },
        { text: 'The QP dual has no constraints at all, because Q can be inverted', misconception: 'slip', why: md`Inverting $Q$ removes the need for an equation, but $\lambda \ge 0$ stays: it is what makes each $D(\lambda)$ a lower bound.` },
      ],
      hints: [md`Look at $L$ as a function of $x$ for a fixed $\lambda$ in each case. When does it have a lowest value?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-inequality-duality',
      title: 'From memory',
      body: md`Without looking back: how is the Lagrangian formed for constraints $g_i(x) \le 0$, why must the multipliers be non-negative, what is the dual function, and why is the dual value never above the constrained minimum?`,
      model: md`
For constraints $g_i(x) \le 0$ the Lagrangian is $L(x, \lambda) = f(x) + \sum_i \lambda_i g_i(x)$ with every $\lambda_i \ge 0$. On allowed points each $g_i \le 0$, so with non-negative multipliers $L \le f$ there.

The dual function $D(\lambda) = \inf_x L(x, \lambda)$ is the greatest lower bound over all $x$. For any allowed $x$, $D(\lambda) \le L(x, \lambda) \le f(x)$, so $D(\lambda) \le p^*$: weak duality. The dual problem maximises $D$ over $\lambda \ge 0$; when the best bound equals $p^*$ (strong duality, typical for convex problems) the dual certifies the optimum. For an LP the dual is again an LP, with the extra condition $c + A^\top\lambda = 0$ that keeps $D$ finite.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- Inequality constraints are written $g_i(x) \le 0$, and the **Lagrangian** is $f + \sum_i \lambda_i g_i$ with $\lambda_i \ge 0$, so that $L \le f$ on allowed points.
- The **dual function** $D(\lambda) = \inf_x L(x, \lambda)$ is the greatest lower bound over all $x$. **Weak duality**: $D(\lambda) \le p^*$ for every $\lambda \ge 0$. For $(x - 3)^2$ with $x \le 1$, the best bound was $${r(c.dStar)} = p^*$ at $\lambda = ${r(c.lamStar)}$.
- The **dual problem** maximises $D$ over $\lambda \ge 0$. Equal to $p^*$ is **strong duality**, usual for convex problems; a non-binding constraint gets $\lambda = 0$.
- **LP**: $\min c^\top x$, $Ax \le b$; dual $\max -b^\top\lambda$ with $c + A^\top\lambda = 0$, $\lambda \ge 0$. **QP**: $\min \tfrac12 x^\top Q x + c^\top x$, $Ax \le b$; dual constraint $\lambda \ge 0$ only.

Next: maximum likelihood and MAP, where these optimisation tools meet data.`,
    },
  ],
};
