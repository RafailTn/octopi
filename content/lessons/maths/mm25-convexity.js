import { md, fmt, num } from '../../../app/runtime/md.js';

const r = x => String(Math.round(x * 1e4) / 1e4);

// One-variable curves for the chord figure.
const oneValley = x => (x * x) / 2;
const twoValleys = x => x ** 4 / 4 - x * x + 0.3 * x;
const twoValleysSlope = x => x ** 3 - 2 * x + 0.3;
const CURVES = { 'one valley': oneValley, 'two valleys': twoValleys };

// Two-variable surface with two minima of different depth.
const surface = (x, y) => (x * x - 1) ** 2 + 0.3 * x + 2 * y * y;
const surfaceGrad = (x, y) => [4 * x * (x * x - 1) + 0.3, 4 * y];

export default {
  id: 'mm25-convexity',
  title: 'Convexity and duality',
  track: 'maths',
  minutes: 15,
  question: 'If you reach the bottom of a valley, when can you be sure there is no deeper one?',
  summary: 'Test a function for convexity with a chord, explain why a convex function has no misleading valleys, tell a convex set from a convex function, and bound a minimum from below with a dual.',
  prereqs: ['mm20-hessians', 'mm23-gradient-descent', 'mm24-lagrange'],
  sources: [{ book: 'mml', chapter: 7, section: '7.3' }],
  misconceptions: {
    'convex-set-vs-function': 'Confusing a convex function with a convex set',
    'one-chord-proves-convex': 'Taking one chord that passes the test as proof of convexity',
    'nonconvex-means-failure': 'Thinking gradient descent fails or does not converge on a non-convex function',
  },

  setup({ E }) {
    const O = E.optim;
    const seg = (f, a, b) => O.isConvexOnSegment(f, a, b, 200);

    // Hook: descent on the two curves from two starts.
    const starts = [-2, 2];
    const run1 = (f, g, x0) => O.gradientDescent(p => f(p[0]), [x0], { grad: p => [g(p[0])], lr: 0.1, steps: 2000 }).x[0];
    const endsTwo = starts.map(x0 => run1(twoValleys, twoValleysSlope, x0));
    const endsOne = starts.map(x0 => run1(oneValley, x => x, x0));
    const valuesTwo = endsTwo.map(twoValleys);

    // Chord figure: initial chord and a chord that fails.
    const chord0 = { a: 1, b: 2.2 }, chordFail = { a: -1.5, b: 1.3 };
    const fail = seg(twoValleys, chordFail.a, chordFail.b);

    // Worked example: midpoint chord test on x^2 and on x^4 - 2x^2.
    const p = x => x * x, q = x => x ** 4 - 2 * x * x;
    const ex = {
      pa: -1, pb: 3, qa: -1, qb: 1,
      pMid: p(1), pChord: (p(-1) + p(3)) / 2, pEnds: [p(-1), p(3)],
      qMid: q(0), qChord: (q(-1) + q(1)) / 2, qEnds: [q(-1), q(1)],
    };

    // Supported practice: x^3 between -2 and 0.
    const h = x => x ** 3;
    const cube = { a: -2, b: 0, mid: -1, ends: [h(-2), h(0)], curve: h(-1), chord: (h(-2) + h(0)) / 2 };

    // Second-derivative practice: x^4 - 6x^2 has f'' = 12x^2 - 12.
    const f4 = x => x ** 4 - 6 * x * x;
    const flex = 1;
    const convexRight = seg(f4, flex, 4), notConvexLeft = seg(f4, flex - 0.5, 4);

    // Contour practice: two minima.
    const sf = v => surface(v[0], v[1]), sg = v => surfaceGrad(v[0], v[1]);
    const lr2 = 0.05;
    const descend = s => O.gradientDescent(sf, s, { grad: sg, lr: lr2, steps: 400, tol: 1e-6 });
    const startRight = [1.2, 1], startLeft = [-1.5, 1];
    const right = descend(startRight), left = descend(startLeft);
    const minRight = { x: right.x, value: sf(right.x) }, minLeft = { x: left.x, value: sf(left.x) };

    // Transfer 1: the squared-error loss of a line fit is convex; two starts agree.
    const xs = [0, 1, 2, 3], ys = [1, 3, 2, 5];
    const X = xs.map(x => [1, x]);
    const loss = b => E.summary.mean(xs.map((x, i) => (ys[i] - b[0] - b[1] * x) ** 2));
    const lossGrad = b => { const g = [0, 0]; xs.forEach((x, i) => { const e = b[0] + b[1] * x - ys[i]; g[0] += (2 * e) / xs.length; g[1] += (2 * e * x) / xs.length; }); return g; };
    const hess = E.linalg.matmul(E.linalg.transpose(X), X).map(row => row.map(v => (2 * v) / xs.length));
    const hessEig = E.linalg.eigSym(hess).values;
    const fits = [[-5, 5], [6, -4]].map(s => O.gradientDescent(loss, s, { grad: lossGrad, lr: 0.1, steps: 5000, tol: 1e-10 }).x);

    // Transfer 2: a small linear programme and its lower bounds.
    const lp = { cost: [3, 5], need: 6 };
    let lpMin = Infinity, lpAt = null;
    for (let i = 0; i <= 120; i++) for (let j = 0; j <= 120; j++) {
      const x = i / 10, y = j / 10;
      if (x + y < lp.need - 1e-12) continue;
      const cst = lp.cost[0] * x + lp.cost[1] * y;
      if (cst < lpMin - 1e-12) { lpMin = cst; lpAt = [x, y]; }
    }
    const lamMax = Math.min(...lp.cost);
    lp.min = lpMin; lp.at = lpAt; lp.lamMax = lamMax; lp.bound = lamMax * lp.need; lp.bound1 = 1 * lp.need;

    return {
      twice: eta => (1 - 2 * eta) ** 2,
      seg, starts, endsTwo, endsOne, valuesTwo, chord0, chordFail, fail, ex, cube, flex, convexRight, notConvexLeft,
      lr2, startRight, startLeft, minRight, minLeft, right, left, hessEig, fits, lp,
    };
  },

  claims: [
    c => c.twice(1) === 1 && Math.abs(c.twice(1.1) - 1.44) < 1e-10,
    c => c.endsTwo[0] < -1 && c.endsTwo[1] > 1 && c.valuesTwo[0] < c.valuesTwo[1] - 0.5,
    c => Math.abs(c.endsOne[0]) < 1e-6 && Math.abs(c.endsOne[1]) < 1e-6,
    c => c.seg(x => (x * x) / 2, c.chord0.a, c.chord0.b).chord && c.seg(x => x ** 4 / 4 - x * x + 0.3 * x, c.chord0.a, c.chord0.b).chord,
    c => !c.fail.chord && c.fail.maxGap > 0.5,
    c => c.ex.pMid === 1 && c.ex.pChord === 5 && c.ex.qMid === 0 && c.ex.qChord === -1,
    c => c.cube.curve === -1 && c.cube.chord === -4,
    c => c.convexRight.convex && !c.notConvexLeft.convex,
    c => c.right.converged && c.left.converged && c.minRight.x[0] > 0.9 && c.minLeft.x[0] < -1,
    c => c.minLeft.value < c.minRight.value - 0.5,
    c => c.hessEig.every(v => v > 0),
    c => Math.abs(c.fits[0][0] - c.fits[1][0]) < 1e-6 && Math.abs(c.fits[0][1] - c.fits[1][1]) < 1e-6,
    c => Math.abs(c.lp.min - 18) < 1e-9 && c.lp.at[0] === 6 && c.lp.at[1] === 0,
    c => c.lp.bound === 18 && c.lp.bound1 === 6 && c.lp.lamMax === 3,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Same method, two answers',
      body: c => md`
Gradient descent is run on a function of one variable, $f(x) = \tfrac{1}{4}x^4 - x^2 + 0.3x$, from two starting points.

- From $x = ${c.starts[0]}$ it settles at $x = ${fmt(c.endsTwo[0], 2)}$, where $f = ${fmt(c.valuesTwo[0], 2)}$.
- From $x = ${c.starts[1]}$ it settles at $x = ${fmt(c.endsTwo[1], 2)}$, where $f = ${fmt(c.valuesTwo[1], 2)}$.

Both runs converged. Each found the bottom of a valley, but the second valley is not the deepest, and nothing in that run says so.

On $f(x) = \tfrac{1}{2}x^2$ the same two starts both end at $x = 0$. The question is what separates the two functions, and whether you can tell **before** running anything.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'A test with a ruler',
      body: md`
Take any two points on the graph of a function and join them with a straight line, a **chord**.

Suppose a function passes this test: for **every** pair of points, the graph between them stays on or below the chord.

How many separate valleys can such a function have?`,
      options: [
        { text: 'At most one', correct: true, why: md`Between two valleys there is a hump. A chord laid from one valley floor to the other passes under the hump, so the graph rises above it and the test fails.` },
        { text: 'Any number, as long as they are equally deep', why: md`Even equally deep valleys have a hump between them, and the chord joining the two floors runs below it.` },
        { text: 'Any number: the test says nothing about valleys', why: md`It says a great deal. A hump between two valleys is exactly a stretch of graph above a chord.` },
      ],
      reveal: md`Next you will lay chords on both curves.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Lay a chord on the curve',
      body: md`
The dashed line is the chord between the two points on the curve. Drag the two vertical handles to move its ends, and switch between the two curves.

The readout says whether the curve rises above the chord anywhere between the ends.

Try hard to make the one-valley curve fail. Then turn to the other curve.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 340,
          controls: [{ id: 'curve', label: 'curve', options: ['one valley', 'two valleys'], value: 'one valley' }],
          handles: [
            { id: 'a', axis: 'x', value: c.chord0.a, label: 'one end of the chord', color: 1 },
            { id: 'b', axis: 'x', value: c.chord0.b, label: 'other end of the chord', color: 1 },
          ],
          view: s => {
            const f = CURVES[s.curve], res = c.seg(f, s.a, s.b);
            const fa = f(s.a), fb = f(s.b), xg = s.a + res.t * (s.b - s.a), chordAt = fa + res.t * (fb - fa);
            const above = !res.chord;
            return {
              x: [-2.6, 2.6], y: [-2, 4.5], xLabel: 'x', yLabel: 'f(x)',
              curves: [{ fn: f, color: 0, width: 2.4 }],
              segments: [
                { x1: s.a, y1: fa, x2: s.b, y2: fb, color: 1, width: 2.4, dash: '6 4' },
                ...(above ? [{ x1: xg, y1: chordAt, x2: xg, y2: f(xg), color: 3, width: 3 }] : []),
              ],
              points: [{ xs: [s.a, s.b], ys: [fa, fb], color: 1, r: 5 }],
              texts: above ? [{ x: xg, y: f(xg), text: 'curve above chord', dx: 8, dy: -8 }] : [],
              legend: [{ label: 'curve f', color: 0 }, { label: 'chord', color: 1, dash: true }],
              readout: above
                ? md`Between the ends the curve rises above the chord, by up to **${num(res.maxGap, 2)}**. The chord test **fails** for this pair.`
                : md`Between the ends the curve stays on or below the chord. The chord test passes for this pair.`,
              out: { above, gap: res.maxGap, two: s.curve === 'two valleys' },
            };
          },
        },
      }),
      goal: 'On the two-valley curve, place the chord so that the curve rises above it.',
      done: (c, w) => w.two && w.above,
      solution: c => ({ curve: 'two valleys', a: c.chordFail.a, b: c.chordFail.b }),
      feedback: {
        right: (c, w) => md`
With one end in each valley the chord runs under the hump, and the curve stands above it by up to ${fmt(w.gap, 2)}. One failing chord is enough: this function does not pass the test.

On the one-valley curve no chord fails, wherever you put the ends. Notice also that a chord placed inside a single valley of the two-valley curve passes: one passing chord proves nothing.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Convex functions and convex sets',
      body: md`
A function is **convex** if every chord lies on or above its graph. In symbols, for any two inputs $a$, $b$ and any $t$ between 0 and 1:

$$\qa{f\big((1-t)\,a + t\,b\big)} \;\le\; \qb{(1-t)\,f(a) + t\,f(b)}$$

The point $(1-t)a + tb$ slides from $a$ to $b$ as $t$ goes from 0 to 1. [[a:The left side]] is the curve above that point; [[b:the right side]] is the dashed chord above the same point.

A **convex set** is a different kind of object: a region that contains the whole straight segment between any two of its points. A disc is convex; a ring is not. The link between the two: $f$ is a convex function exactly when the region on and above its graph is a convex set.

A practical test: a twice-differentiable $f(x)$ is convex exactly when $f''(x) \ge 0$ everywhere. In several variables, the Hessian must have no negative eigenvalue anywhere.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Why convex means no misleading valley',
      body: md`
Suppose a convex function has a local minimum at $x^*$, and suppose some other point $y$ were lower: $f(y) < f(x^*)$.

Lay the chord from $x^*$ to $y$. It slopes downward all the way, starting at height $f(x^*)$. The graph lies on or below the chord, so points on the way to $y$, however close to $x^*$, have $f$ **below** $f(x^*)$. Then $x^*$ was not a local minimum after all.

So no such $y$ exists: **every local minimum of a convex function is a global minimum.** Wherever descent settles, it has found the lowest value.

Two cautions. A convex function need not have a minimum at all ($e^x$ keeps falling). And a function that is not convex does not break gradient descent: it still converges to the bottom of a valley. Which valley depends on the start.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: md`Apply the chord test at the midpoint ($t = \tfrac{1}{2}$) to $p(x) = x^2$ between $a = -1$ and $b = 3$, and to $q(x) = x^4 - 2x^2$ between $a = -1$ and $b = 1$.`,
      lines: [
        c => md`$p$: the midpoint of $${c.ex.pa}$ and $${c.ex.pb}$ is 1. Curve there: $p(1) = ${c.ex.pMid}$.`,
        c => md`$p$: chord at the midpoint is the average of the end heights: $\tfrac{1}{2}(${c.ex.pEnds[0]} + ${c.ex.pEnds[1]}) = ${c.ex.pChord}$. Since $${c.ex.pMid} \le ${c.ex.pChord}$, this chord passes.`,
        c => md`$q$: the midpoint of $${c.ex.qa}$ and $${c.ex.qb}$ is 0. Curve there: $q(0) = ${c.ex.qMid}$.`,
        c => md`$q$: chord at the midpoint: $\tfrac{1}{2}(${c.ex.qEnds[0]} + (${c.ex.qEnds[1]})) = ${c.ex.qChord}$. Since $${c.ex.qMid} > ${c.ex.qChord}$, the curve is above the chord: $q$ is **not convex**.`,
        md`For $p$ one passing chord settles nothing. But $p''(x) = 2 \ge 0$ everywhere, so $p$ **is** convex.`,
      ],
      ask: md`One failed chord was enough to call $q$ not convex, yet one passed chord was not enough to call $p$ convex. Why the asymmetry?`,
      options: [
        { text: 'Convexity is a claim about every chord. One counterexample refutes it; confirming it needs an argument that covers all chords, such as the second derivative', correct: true, why: md`"For every pair of points" can be disproved by a single pair and cannot be proved by checking a few. The same holds for a numerical check on a grid of points.` },
        { text: 'A passing chord would have been enough if it had been longer', misconception: 'one-chord-proves-convex', why: md`A long chord can pass while a shorter one inside it fails. Only "all of them" counts.` },
        { text: 'The midpoint is the wrong place to test p', misconception: 'slip', why: md`The midpoint is a legitimate place to test. The inequality must hold at every $t$ between 0 and 1, the midpoint included.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'chord-test-cubic', support: true,
      title: 'Test a cubic',
      body: c => md`
The chord test at the midpoint compares

$$f\!\left(\tfrac{a + b}{2}\right) \quad\text{with}\quad \tfrac{1}{2}\big(f(a) + f(b)\big)$$

Do it for $f(x) = x^3$ with $a = ${c.cube.a}$ and $b = ${c.cube.b}$.`,
      rows: ['curve at the midpoint', 'chord at the midpoint'],
      cols: ['value'],
      cells: c => [[{ value: c.cube.curve }], [{ value: c.cube.chord }]],
      hints: [c => md`The midpoint of $${c.cube.a}$ and ${c.cube.b} is $${c.cube.mid}$.`, c => md`The end heights are $f(${c.cube.a}) = ${c.cube.ends[0]}$ and $f(${c.cube.b}) = ${c.cube.ends[1]}$. Average them.`],
      feedback: {
        right: c => md`Curve: $(${c.cube.mid})^3 = ${c.cube.curve}$. Chord: $\tfrac{1}{2}(${c.cube.ends[0]} + ${c.cube.ends[1]}) = ${c.cube.chord}$. The curve is **above** the chord ($${c.cube.curve} > ${c.cube.chord}$), so $x^3$ is not convex. That matches the second derivative: $6x$ is negative for $x < 0$.`,
        wrong: c => md`The midpoint is $${c.cube.mid}$, so the curve value is $(${c.cube.mid})^3$. The chord value is the average of $f(${c.cube.a}) = ${c.cube.ends[0]}$ and $f(${c.cube.b}) = ${c.cube.ends[1]}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'convex-set-or-function',
      title: 'Set or function',
      body: md`
The parabola $y = x^2$ is the graph of a convex **function**.

Which of these is a convex **set** (a region containing the whole segment between any two of its points)?`,
      options: [
        { text: 'The region on and above the parabola', correct: true, why: md`Take two points on or above the curve. The segment between them stays on or above the chord joining the points directly beneath, which is itself on or above the parabola. This is the sense in which a convex function has a convex set attached to it.` },
        { text: 'The parabola itself, the set of points with y = x²', misconception: 'convex-set-vs-function', why: md`A chord between two points of the parabola leaves the curve, so the curve is not a convex set. "Convex function" does not mean its graph is a convex set.` },
        { text: 'The region on and below the parabola', misconception: 'convex-set-vs-function', why: md`The points $(-1, 1)$ and $(1, 1)$ are in it, but the midpoint $(0, 1)$ of the segment between them lies above the curve, outside the region.` },
      ],
      hints: [md`Pick two points of each candidate and ask whether the whole segment between them stays inside.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'second-derivative-convex',
      title: 'Where the curvature turns',
      body: md`
For $f(x) = x^4 - 6x^2$ the second derivative is $f''(x) = 12x^2 - 12$.

The function is not convex overall, but on the stretch $x \ge c$ every chord passes the test. What is the smallest such $c$?`,
      answer: c => ({ value: c.flex, tol: 0.01 }),
      hints: [md`A stretch is convex when $f''(x) \ge 0$ at every point of it.`, md`Solve $12x^2 - 12 \ge 0$ for positive $x$.`],
      feedback: {
        right: md`$12x^2 - 12 \ge 0$ exactly when $x^2 \ge 1$. On the right that is $x \ge 1$. Between $-1$ and 1 the second derivative is negative: that stretch is the hump separating the two valleys.`,
        wrong: md`Set $12x^2 - 12 \ge 0$. That is $x^2 \ge 1$, so for positive $x$ the convex stretch starts at $x = 1$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'two-minima-start',
      title: 'It depends on the start',
      body: md`
These are level curves of a function of two variables that is **not** convex: it has two valleys. Gradient descent runs from the draggable start point with a fixed small step.

Press **Run** from where the start is and note the value of $f$ it settles at. Then find a start from which descent converges to the **lowest** value of $f$, run it, and check.`,
      widget: c => ({
        type: 'contour',
        params: {
          f: surface, grad: surfaceGrad, x: [-2, 2], y: [-1.5, 1.5], levels: [-0.2, 0.1, 0.4, 0.7, 1, 1.5, 2.5, 4, 7],
          start: c.startRight, lr: c.lr2, maxSteps: 150,
        },
      }),
      check: (c, w) => {
        if (!w.converged) return { ok: false, msg: `Not converged yet after ${w.stepsTaken} steps. Press Run and let it settle.` };
        if (w.x > 0) return { ok: false, msg: `Converged, at f = ${num(w.value, 2)}. Descent did its job: this is the bottom of a valley. It is not the deepest one. Drag the start elsewhere, reset and run again.` };
        return true;
      },
      solution: c => ({ start: c.startLeft, steps: 100 }),
      hints: [md`Descent cannot climb over the ridge between the valleys. Where must it start to end in the other one?`, md`Drag the start to the left half of the plot.`],
      feedback: {
        right: c => md`From a start on the left the run converges to $f = ${fmt(c.minLeft.value, 2)}$; from the right it converges to $f = ${fmt(c.minRight.value, 2)}$. Both runs converged properly. On a non-convex function gradient descent still works, but its answer depends on the start, and a converged run does not tell you whether a deeper valley exists. That is why such problems are run from several starts.`,
        wrong: md`Let a run converge, read $f$, then try a start on the other side of the ridge.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'convex-step-size',
      title: 'Can the step miss the bottom?',
      body: md`Minimise $f(x)=x^2$ from $x=1$ by repeatedly subtracting $\eta$ times the gradient. What happens for fixed step sizes 1 and 1.1?`,
      options: c => [
        { text: 'At 1 the sign alternates at fixed magnitude. At 1.1 the magnitude grows.', correct: true, why: md`Each update multiplies $x$ by $1-2\eta$. After two steps the positions are $${c.twice(1)}$ and $${num(c.twice(1.1), 2)}$.` },
        { text: 'Both converge because the function is strictly convex', why: md`Strict convexity rules out competing minima. It does not choose a safe step size.` },
        { text: 'At 1 the first step reaches zero', why: md`The derivative is $2x$, so at this step size you subtract twice the current position.` },
      ],
      hints: [md`Write the new position as a multiple of the old one. Compare the absolute multiplier with one.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'least-squares-vs-network',
      title: 'Two fitting problems',
      body: md`
Two people fit a straight line to the same data with at least two distinct predictor values by minimising the mean squared error with gradient descent. As a function of intercept and slope that loss is a convex bowl. They start from different guesses and both run to convergence.

Two other people train the same neural network on the same data from different random starts. That loss is not convex. Both runs converge.

What should you expect?`,
      options: [
        { text: 'The two line fits agree. The two networks may end at different losses, and neither run shows whether a better one exists', correct: true, why: md`A convex loss has no misleading valley, so every converged run reaches the same minimum value (and here the same line). A non-convex loss can have many valleys; which one a run reaches depends on its start.` },
        { text: 'Both pairs agree: converged gradient descent has found the minimum', misconception: 'local-is-global', why: md`Converged means the gradient is zero there. Only for a convex function does that make it the lowest point overall.` },
        { text: 'The line fits agree, and the networks cannot be trained by gradient descent at all', misconception: 'nonconvex-means-failure', why: md`Descent can converge on non-convex functions too. What is lost is the guarantee that the valley it finds is the deepest.` },
        { text: 'Neither pair agrees: the result of gradient descent always depends on the start', misconception: 'slip', why: md`Both runs here converge to the unique minimum. Step size still matters. For $f(x)=x^2$, the update is $x \gets (1-2\eta)x$. From a nonzero start, $\eta=1$ flips the sign forever and $\eta>1$ makes the magnitude grow.` },
      ],
      hints: [md`What does convexity guarantee about a local minimum?`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'lp-lower-bound',
      title: 'A bound from below',
      body: c => md`
A **linear programme**: minimise the cost $${c.lp.cost[0]}x + ${c.lp.cost[1]}y$ subject to $x + y \ge ${c.lp.need}$, $x \ge 0$, $y \ge 0$. The allowed region is a convex set and the cost is a convex function.

Multiply the constraint by a number $\lambda \ge 0$: every allowed point has $\lambda x + \lambda y \ge ${c.lp.need}\lambda$. If $\lambda$ is no larger than either cost coefficient, then $${c.lp.cost[0]}x + ${c.lp.cost[1]}y \ge \lambda x + \lambda y$ as well. So

$$\text{cost} \;\ge\; ${c.lp.need}\lambda$$

a **lower bound** on the cost, found without searching for the best point. With $\lambda = 1$ it says the cost is at least ${c.lp.bound1}.

What is the largest lower bound you can get this way?`,
      answer: c => ({ value: c.lp.bound, tol: 0.01 }),
      hints: [c => md`The bound $${c.lp.need}\lambda$ grows with $\lambda$. How large may $\lambda$ be?`, c => md`$\lambda$ must not exceed the smaller cost coefficient, ${c.lp.lamMax}.`],
      feedback: {
        right: c => md`
The largest allowed multiplier is $\lambda = ${c.lp.lamMax}$, giving cost $\ge ${c.lp.bound}$. And the point $(${c.lp.at[0]}, ${c.lp.at[1]})$ is allowed and costs exactly ${c.lp.min}, so the bound is met: ${c.lp.min} is the minimum.

Choosing the multiplier to make the lower bound as large as possible is the **dual problem**. Its answer never exceeds the minimum of the original problem. For convex problems such as this one the two usually coincide, as here; without convexity there can be a gap. The multiplier is a Lagrange multiplier for the constraint.`,
        wrong: c => md`The bound is $${c.lp.need}\lambda$, and the argument needs $\lambda \le ${c.lp.cost[0]}$ and $\lambda \le ${c.lp.cost[1]}$. Take the largest $\lambda$ that satisfies both.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-convexity',
      title: 'From memory',
      body: md`Without looking back: what is a convex function, what is a convex set, why does convexity matter for minimisation, and what does a dual problem give you?`,
      model: md`
A function is convex if every chord lies on or above its graph: $f((1-t)a + tb) \le (1-t)f(a) + tf(b)$. A convex set is a region that contains the segment between any two of its points; a function is convex exactly when the region on and above its graph is a convex set. With two derivatives, convex means $f'' \ge 0$ (Hessian with no negative eigenvalue) everywhere.

Every local minimum of a convex function is a global minimum, so a converged descent has found the lowest value. On a non-convex function descent still converges, but the result depends on the start. A dual problem chooses multipliers for the constraints to give the best lower bound on the minimum; for convex problems the bound is usually exact.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **convex function** has every chord on or above its graph. One failing chord refutes convexity; proving it needs all chords, for example through $f'' \ge 0$ everywhere.
- A **convex set** contains the segment between any two of its points. It is a property of regions, not of functions; the region on and above a convex function's graph is one.
- **Every local minimum of a convex function is global.** Least squares is convex, so every start gives the same fit.
- Without convexity gradient descent still converges, but to a valley that depends on the start: here $f = ${fmt(c.minRight.value, 2)}$ from one side and $${fmt(c.minLeft.value, 2)}$ from the other.
- A **dual problem** turns constraint multipliers into a lower bound on the minimum, tight for well-behaved convex problems.

Next: inequality constraints and Lagrangian duality.`,
    },
  ],
};
