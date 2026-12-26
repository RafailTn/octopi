import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const t = x => String(tidy(x));
const fact = n => (n <= 1 ? 1 : n * fact(n - 1));
// Taylor polynomial of exp about 0, up to the given order.
const expPoly = (x, order) => { let s = 0; for (let k = 0; k <= order; k++) s += x ** k / fact(k); return s; };

export default {
  id: 'mm16-derivatives-taylor',
  title: 'Derivatives and Taylor series',
  track: 'maths',
  minutes: 14,
  question: 'If you know a curve only at one point (its height, its slope, how it bends), how well can you predict it nearby, and how far can you trust that prediction?',
  summary: 'Read a derivative as the slope of the best straight-line fit at a point, differentiate with the chain rule, and build Taylor polynomials whose error you can judge from the distance to the expansion point.',
  prereqs: [],
  sources: [{ book: 'mml', chapter: 5, section: '5.1' }],
  misconceptions: {
    'taylor-is-global': 'Trusting a Taylor polynomial far from its expansion point',
    'chain-rule-no-inner': 'Forgetting the derivative of the inner function in the chain rule',
    'more-terms-always-better': 'Assuming a higher-order Taylor polynomial is more accurate everywhere',
  },

  setup() {
    const slopeNum = (f, x) => (f(x + 1e-5) - f(x - 1e-5)) / 2e-5;

    // Hook and first figure: secants of x^2 at 1.
    const sq = x => x * x;
    const a0 = 1;
    const secant = h => (sq(a0 + h) - sq(a0)) / h;
    const hs = [1, 0.5, 0.1];
    const secants = hs.map(secant).map(tidy);
    const limit = 2 * a0;
    const hGoal = 0.05;

    // Second figure: exp about 0.
    const orders = [1, 2, 3, 4];
    const errAt1 = orders.map(n => Math.abs(Math.exp(1) - expPoly(1, n)));
    const farX = 2.5, errGoal = 0.5;
    const errFar4 = Math.abs(Math.exp(farX) - expPoly(farX, 4));

    // Worked example: ln about 1, evaluated at 1.2.
    const lnA = 1, lnX = 1.2, dx = tidy(lnX - lnA);
    const ln0 = Math.log(lnA), ln1 = 1 / lnA, ln2 = -1 / (lnA * lnA);
    const lnT1 = x => ln0 + ln1 * (x - lnA);
    const lnT2 = x => lnT1(x) + (ln2 / 2) * (x - lnA) ** 2;
    const lnT3 = x => lnT2(x) + (2 / 6) * (x - lnA) ** 3;
    const lnTrue = Math.log(lnX);
    const lnQuadTerm = tidy((ln2 / 2) * dx * dx);
    // The same polynomials far away.
    const lnFar = 3;
    const lnFarVals = [lnT1(lnFar), lnT2(lnFar), lnT3(lnFar)].map(tidy);
    const lnFarTrue = Math.log(lnFar);
    const lnFarErrs = lnFarVals.map(v => Math.abs(v - lnFarTrue));

    // Supported practice: chain rule on (2x + 1)^3 at 1.
    const g = x => (2 * x + 1) ** 3;
    const gAt = 1, gInner = 2 * gAt + 1;
    const gOuter = 3 * gInner ** 2;
    const gPrime = gOuter * 2;

    // Practice: tangent line of sqrt at 4.
    const rA = 4, rX = 4.4;
    const r0 = Math.sqrt(rA), r1 = 1 / (2 * Math.sqrt(rA));
    const rLin = tidy(r0 + r1 * (rX - rA));
    const rTrue = Math.sqrt(rX);

    // Practice: order 2 for 1/x about 1, at 1.1.
    const qX = 1.1;
    const q0 = 1, q1 = -1, q2 = 2;
    const qT2 = tidy(q0 + q1 * (qX - 1) + (q2 / 2) * (qX - 1) ** 2);
    const qTrue = 1 / qX;

    // Transfer: the logistic curve near 0.
    const sig = z => 1 / (1 + Math.exp(-z));
    const s0 = sig(0), s1 = s0 * (1 - s0);
    const zNear = 0.4, zFar = 4;
    const sLin = tidy(s0 + s1 * zNear), sTrue = sig(zNear);
    const sLinFar = tidy(s0 + s1 * zFar), sTrueFar = sig(zFar);

    return {
      a0, hs, secants, limit, hGoal, secantAtGoal: tidy(secant(hGoal)), sqSlopeNum: slopeNum(sq, a0),
      orders, errAt1, farX, errGoal, errFar4,
      lnA, lnX, dx, ln0, ln1, ln2, lnT1: tidy(lnT1(lnX)), lnT2: tidy(lnT2(lnX)), lnTrue, lnQuadTerm,
      lnErr1: Math.abs(lnT1(lnX) - lnTrue), lnErr2: Math.abs(lnT2(lnX) - lnTrue),
      ln1Num: slopeNum(Math.log, lnA), ln2Num: slopeNum(x => 1 / x, lnA),
      lnFar, lnFarVals, lnFarTrue, lnFarErrs,
      gAt, gInner, gOuter, gPrime, gPrimeNum: slopeNum(g, gAt),
      rA, rX, r0, r1, rLin, rTrue, r1Num: slopeNum(Math.sqrt, rA),
      qX, q0, q1, q2, qT2, qTrue, q1Num: slopeNum(x => 1 / x, 1), q2Num: slopeNum(x => -1 / (x * x), 1),
      s0, s1, zNear, zFar, sLin, sTrue, sLinFar, sTrueFar, s1Num: slopeNum(sig, 0),
    };
  },

  claims: [
    c => c.secants[0] === 3 && c.secants[1] === 2.5 && c.secants[2] === 2.1 && c.limit === 2,
    c => Math.abs(c.sqSlopeNum - c.limit) < 1e-6 && Math.abs(c.secantAtGoal - 2.05) < 1e-9,
    c => c.errAt1.every((e, i) => i === 0 || e < c.errAt1[i - 1]) && c.errAt1[3] < 0.02 && c.errAt1[0] > 0.7,
    c => c.errFar4 > c.errGoal && c.errFar4 > 50 * c.errAt1[3],
    c => c.ln0 === 0 && c.ln1 === 1 && c.ln2 === -1 && Math.abs(c.ln1Num - 1) < 1e-6 && Math.abs(c.ln2Num + 1) < 1e-6,
    c => c.lnT1 === 0.2 && c.lnT2 === 0.18 && c.lnQuadTerm === -0.02 && c.lnErr2 < c.lnErr1 / 5,
    c => c.lnFarVals[0] === 2 && c.lnFarVals[1] === 0 && c.lnFarErrs[2] > c.lnFarErrs[1] && c.lnFarErrs[1] > c.lnFarErrs[0] && c.lnFarErrs[0] > 0.9,
    c => c.gPrime === 54 && c.gOuter === 27 && Math.abs(c.gPrimeNum - 54) < 1e-5,
    c => c.r0 === 2 && c.r1 === 0.25 && c.rLin === 2.1 && Math.abs(c.r1Num - 0.25) < 1e-6 && Math.abs(c.rLin - c.rTrue) < 0.003,
    c => c.qT2 === 0.91 && Math.abs(c.q1Num + 1) < 1e-6 && Math.abs(c.q2Num - 2) < 1e-6 && Math.abs(c.qT2 - c.qTrue) < 0.001,
    c => c.s0 === 0.5 && c.s1 === 0.25 && Math.abs(c.s1Num - 0.25) < 1e-6 && c.sLin === 0.6 && Math.abs(c.sLin - c.sTrue) < 0.002,
    c => c.sLinFar === 1.5 && c.sTrueFar < 1,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'How steep is a curve at one point?',
      body: c => md`
A straight line has one slope. A curve such as $f(x) = x^2$ gets steeper as you go, so "its slope at $x = ${c.a0}$" needs a definition.

One thing you can always compute is the slope of the straight line through two points of the curve, the point at $x = ${c.a0}$ and a second point a distance $h$ further on:

$$\frac{f(${c.a0} + h) - f(${c.a0})}{h}$$

- $h = ${c.hs[0]}$: slope ${t(c.secants[0])}
- $h = ${c.hs[1]}$: slope ${t(c.secants[1])}
- $h = ${c.hs[2]}$: slope ${t(c.secants[2])}`,
    },
    {
      kind: 'predict', phase: 'hook', input: 'numeric',
      title: 'Where are the slopes heading?',
      body: c => md`
For $f(x) = x^2$, the line through the points at $x = ${c.a0}$ and $x = ${c.a0} + h$ has slope ${t(c.secants[0])} for $h = ${c.hs[0]}$, ${t(c.secants[1])} for $h = ${c.hs[1]}$ and ${t(c.secants[2])} for $h = ${c.hs[2]}$.

Which number do these slopes approach as $h$ shrinks towards zero?`,
      answer: c => ({ value: c.limit, tol: 0.01 }),
      digits: 0,
      reveal: c => md`The slope works out to exactly $${c.limit} + h$, so it closes in on ${c.limit} and never settles anywhere else. Next you will watch the two-point line turn into something new as $h$ shrinks.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'From two points to one',
      body: c => md`
The curve is $f(x) = x^2$. The straight line passes through $P$, at $x = ${c.a0}$, and $Q$, at $x = ${c.a0} + h$.

Move the slider to bring $Q$ towards $P$ and watch the slope of the line.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'h', label: 'gap h', min: 0.01, max: 1, step: 0.01, value: 1 }],
          height: 340,
          view: s => {
            const h = s.h, a = c.a0, slope = ((a + h) ** 2 - a * a) / h, near = h <= c.hGoal + 1e-9;
            return {
              x: [0, 2.5], y: [-1, 5], xLabel: 'x', yLabel: 'f(x)',
              curves: [
                { fn: x => x * x, color: 1, label: 'f(x) = x²' },
                { fn: x => a * a + slope * (x - a), color: 0, label: 'line through P and Q' },
              ],
              points: [{ x: a, y: a * a, color: 0, text: 'P' }, { x: a + h, y: (a + h) ** 2, color: 0, text: near ? '' : 'Q' }],
              readout: `gap $h$ = ${num(h, 2)} · rise = ${num((a + h) ** 2 - a * a, 4)} · slope = rise / $h$ = **${num(slope, 2)}**${near ? ' · the line is now almost the tangent at $P$ and follows the curve closely nearby' : ''}`,
              out: { slope },
            };
          },
        },
      }),
      goal: c => `Shrink the gap h until the slope of the line is within ${c.hGoal} of ${c.limit}.`,
      done: (c, w) => Math.abs(w.slope - c.limit) <= c.hGoal + 1e-9,
      solution: c => ({ h: c.hGoal }),
      feedback: {
        right: (c, w) => md`
With $h = ${num(w.h, 2)}$ the slope is ${num(w.slope, 2)}, and it keeps closing in on **${c.limit}** as $h$ shrinks. In the limit the line through two points becomes the line that touches the curve at $P$ alone: the **tangent**.

Notice also that near $P$ the curve and this line are hard to tell apart. Zoomed in far enough, a smooth curve looks straight.`,
      },
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Matching more than the slope',
      body: md`
A new curve: $f(x) = e^x$. At $x = 0$ its tangent line is $1 + x$, a polynomial of order 1 that matches the height and the slope of the curve there.

The slider adds terms. Order 2 also matches how the curve **bends** at $x = 0$, order 3 matches how that bending changes, and so on.

First leave the vertical marker at $x = 1$ and raise the order from 1 to 4. Then work on the goal.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          controls: [{ id: 'order', label: 'order of the polynomial', min: 1, max: 4, step: 1, value: 1 }],
          handles: [{ id: 'x', axis: 'x', value: 1, snap: 0.05, label: 'point where the two are compared' }],
          height: 340,
          view: s => {
            const n = s.order, x = s.x, f = Math.exp(x), p = expPoly(x, n), err = Math.abs(f - p);
            return {
              x: [-2.5, 2.5], y: [-2, 13], xLabel: 'x', yLabel: '',
              curves: [
                { fn: Math.exp, color: 1, label: 'f(x) = eˣ' },
                { fn: v => expPoly(v, n), color: 0, dash: true, label: `polynomial of order ${n}` },
              ],
              points: [{ x: 0, y: 1, color: 0, text: 'expansion point' }, { x, y: f, color: 1 }, { x, y: p, color: 0 }],
              readout: `at $x$ = ${num(x, 2)}: curve **${num(f, 3)}**, polynomial of order ${n} **${num(p, 3)}**, error **${num(err, 3)}**`,
              out: { err },
            };
          },
        },
      }),
      goal: c => `Set the order to 4, then drag the marker until the polynomial is off by more than ${c.errGoal}.`,
      done: (c, w) => w.order === 4 && w.err > c.errGoal,
      solution: c => ({ order: 4, x: c.farX }),
      feedback: {
        right: (c, w) => md`
At $x = 1$, each extra order cut the error: ${c.errAt1.map(e => num(e, 3)).join(', ')} for orders 1 to 4.

Yet at $x = ${num(w.x, 2)}$ even order 4 is off by ${num(w.err, 2)}. Every one of these polynomials is built from information at $x = 0$ only, and its error grows as you move away from there.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The derivative',
      body: c => md`
The number the two-point slopes approach is the [[a:derivative]] of $f$ at $a$:

$$\qa{f'(a)} = \lim_{h \to 0} \frac{f(a + h) - f(a)}{h}$$

In the first figure, the fraction is the slope of the line through $P$ and $Q$, and the limit is the slope of the tangent at $P$. For $f(x) = x^2$ at $a = ${c.a0}$ it is ${c.limit}.

The tangent line is the **best straight-line fit** to [[b:the curve]] at $a$:

$$\qb{f(x)} \approx f(a) + \qa{f'(a)}\,(x - a)$$

Read it as: start from the known height, then add slope times distance moved. It is accurate for $x$ close to $a$.

Derivatives of standard functions are known: $x^n$ gives $n x^{n-1}$, $e^x$ gives $e^x$, $\ln x$ gives $1/x$. Sums are differentiated term by term.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The Taylor polynomial',
      body: md`
The tangent line uses one derivative. A [[a:Taylor polynomial]] of order $n$ uses the first $n$ derivatives at the **expansion point** $a$, so that it agrees with [[b:the function]] in height, slope, bending and so on at $a$:

$$\qa{T_n(x)} = \sum_{k=0}^{n} \frac{f^{(k)}(a)}{k!}\,(x - a)^k$$

Here $f^{(k)}(a)$ is the $k$-th derivative at $a$ and $k! = 1 \cdot 2 \cdots k$. Written out, the first terms are $f(a) + f'(a)(x - a) + \tfrac{1}{2} f''(a)(x - a)^2$.

In the second figure the dashed curve is $\qa{T_n}$ and the gap you read off is the error $|\qb{f(x)} - \qa{T_n(x)}|$.

Two facts to keep:

- Close to $a$, a higher order gives a smaller error.
- Far from $a$, no fixed order can be trusted. A Taylor polynomial is a **local** approximation.

Letting $n$ grow without end gives the **Taylor series** of $f$ at $a$.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Estimate $\ln ${c.lnX}$ without a calculator, using Taylor polynomials of $f(x) = \ln x$ at the expansion point $a = ${c.lnA}$.`,
      lines: [
        c => md`Height at $a$: $f(${c.lnA}) = \ln ${c.lnA} = ${c.ln0}$.`,
        c => md`First derivative: $f'(x) = 1/x$, so $f'(${c.lnA}) = ${c.ln1}$. Order 1 (the tangent line): $T_1(x) = x - 1$, which gives $T_1(${c.lnX}) = ${t(c.lnT1)}$.`,
        c => md`Second derivative: $1/x = x^{-1}$, and the power rule gives $f''(x) = -x^{-2}$, so $f''(${c.lnA}) = ${c.ln2}$.`,
        c => md`Order 2: $T_2(x) = (x - 1) - \tfrac{1}{2}(x - 1)^2$. The new term is $-\tfrac{1}{2} \cdot ${t(c.dx)}^2 = ${t(c.lnQuadTerm)}$, so $T_2(${c.lnX}) = ${t(c.lnT1)} ${t(c.lnQuadTerm)} = ${t(c.lnT2)}$.`,
        c => md`The true value is $\ln ${c.lnX} = ${fmt(c.lnTrue, 4)}$. The order-1 estimate is off by ${fmt(c.lnErr1, 4)}, the order-2 estimate by ${fmt(c.lnErr2, 4)}.`,
      ],
      ask: md`In $T_2$ the second derivative is divided by 2 (that is, by $2!$). Why?`,
      options: [
        { text: md`Differentiating $(x - a)^2$ twice gives 2, so the factor $\tfrac{1}{2}$ is what makes the second derivative of $T_2$ at $a$ equal $f''(a)$`, correct: true, why: md`The polynomial is designed so that each of its derivatives at $a$ equals the matching derivative of $f$. Differentiating $(x - a)^k$ $k$ times leaves $k!$, and dividing by $k!$ cancels it.` },
        { text: md`Because the estimate is an average of the curve at two points`, why: md`No second point is involved. Everything in a Taylor polynomial comes from the single point $a$.` },
        { text: md`To make sure the later terms are smaller than the earlier ones`, why: md`The division is not a damping device. Whether later terms are small depends on $f$ and on how far $x$ is from $a$.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'chain-rule-cube', support: true,
      title: 'A function inside a function',
      body: c => md`
The **chain rule** differentiates a function of a function: the derivative of $g(u(x))$ is $g'(u(x)) \cdot u'(x)$, the outer derivative (evaluated at the inner value) times the inner derivative.

Take $f(x) = (2x + 1)^3$. The inner function is $u(x) = 2x + 1$ with $u'(x) = 2$. The outer function is $g(u) = u^3$ with $g'(u) = 3u^2$.

What is $f'(${c.gAt})$?`,
      answer: c => ({ value: c.gPrime, tol: 0.01 }),
      hints: [c => md`At $x = ${c.gAt}$ the inner value is $u = ${c.gInner}$, so the outer derivative is $3 \cdot ${c.gInner}^2 = ${c.gOuter}$.`, md`Now multiply by the inner derivative, 2.`],
      feedback: {
        right: c => md`Inner value $u = ${c.gInner}$, outer derivative $3 \cdot ${c.gInner}^2 = ${c.gOuter}$, inner derivative 2, so $f'(${c.gAt}) = ${c.gOuter} \cdot 2 = ${c.gPrime}$. A change in $x$ is first doubled by the inner function, then scaled by the outer slope: the rates multiply.`,
        wrong: c => md`The outer derivative alone is $3 \cdot ${c.gInner}^2 = ${c.gOuter}$. That would be the answer if $u$ moved at the same rate as $x$, but $u = 2x + 1$ moves twice as fast, so multiply by $u'(x) = 2$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'tangent-sqrt',
      title: 'A square root by hand',
      body: c => md`
For $f(x) = \sqrt{x}$ you know $f(${c.rA}) = ${c.r0}$, and the derivative is $f'(x) = \dfrac{1}{2\sqrt{x}}$.

Use the tangent line at $a = ${c.rA}$ to estimate $\sqrt{${c.rX}}$.`,
      answer: c => ({ value: c.rLin, tol: 0.003 }),
      hints: [c => md`The slope at $a = ${c.rA}$ is $1 / (2 \cdot ${c.r0}) = ${t(c.r1)}$.`, c => md`Height plus slope times distance: $${c.r0} + ${t(c.r1)} \cdot (${c.rX} - ${c.rA})$.`],
      feedback: {
        right: c => md`$f(${c.rA}) + f'(${c.rA})(${c.rX} - ${c.rA}) = ${c.r0} + ${t(c.r1)} \cdot ${t(c.rX - c.rA)} = ${t(c.rLin)}$. The true value is ${fmt(c.rTrue, 4)}: the tangent line is off by about ${fmt(Math.abs(c.rLin - c.rTrue), 4)} this close to $a$.`,
        wrong: c => md`Use $f(x) \approx f(a) + f'(a)(x - a)$ with $a = ${c.rA}$: the height is ${c.r0}, the slope is $1/(2 \cdot ${c.r0}) = ${t(c.r1)}$, and the distance moved is ${t(c.rX - c.rA)}.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'taylor-reciprocal',
      title: 'Build an order-2 polynomial',
      body: c => md`
Take $f(x) = \dfrac{1}{x} = x^{-1}$ and the expansion point $a = 1$.

Fill in the three numbers the order-2 Taylor polynomial needs, then its value at $x = ${c.qX}$.`,
      rows: c => [md`$f(1)$`, md`$f'(1)$`, md`$f''(1)$`, md`$T_2(${c.qX})$`],
      cols: ['value'],
      cells: c => [[{ value: c.q0 }], [{ value: c.q1 }], [{ value: c.q2 }], [{ value: c.qT2, tol: 0.0006 }]],
      hints: [
        md`Power rule twice: $f'(x) = -x^{-2}$ and $f''(x) = 2x^{-3}$.`,
        c => md`$T_2(x) = f(1) + f'(1)(x - 1) + \tfrac{1}{2} f''(1)(x - 1)^2$, with $x - 1 = ${t(c.qX - 1)}$.`,
      ],
      feedback: {
        right: c => md`$f(1) = ${c.q0}$, $f'(1) = ${c.q1}$, $f''(1) = ${c.q2}$, so $T_2(x) = 1 - (x - 1) + (x - 1)^2$ and $T_2(${c.qX}) = 1 - ${t(c.qX - 1)} + ${t((c.qX - 1) ** 2)} = ${t(c.qT2)}$. The true value $1/${c.qX}$ is ${fmt(c.qTrue, 4)}.`,
        wrong: c => md`Differentiate $x^{-1}$ with the power rule: $f'(x) = -x^{-2}$, then $f''(x) = 2x^{-3}$. At $x = 1$ these are ${c.q1} and ${c.q2}. Remember the factor $\tfrac{1}{2}$ on the second-order term.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'taylor-far-away',
      title: 'The same polynomial, further out',
      body: c => md`
The order-2 Taylor polynomial of $\ln x$ at $a = ${c.lnA}$ is $T_2(x) = (x - 1) - \tfrac{1}{2}(x - 1)^2$. At $x = ${c.lnX}$ it gives ${t(c.lnT2)}, within ${fmt(c.lnErr2, 3)} of the true $\ln ${c.lnX}$.

What happens if you use the same $T_2$ to estimate $\ln ${c.lnFar}$, which is ${fmt(c.lnFarTrue, 3)}?`,
      options: c => [
        { text: md`It gives ${t(c.lnFarVals[1])}, off by more than 1: the polynomial is only reliable near $a = ${c.lnA}$`, correct: true, why: md`$T_2(${c.lnFar}) = 2 - \tfrac{1}{2} \cdot 4 = ${t(c.lnFarVals[1])}$, an error of ${fmt(c.lnFarErrs[1], 2)}. The polynomial matches $\ln x$ at $a = ${c.lnA}$ and knows nothing about the function two units away.` },
        { text: md`It is about as accurate as at $x = ${c.lnX}$, because the polynomial was built from the true derivatives`, misconception: 'taylor-is-global', why: md`The derivatives are exact, but they describe the function at $a = ${c.lnA}$ only. $T_2(${c.lnFar}) = ${t(c.lnFarVals[1])}$, while $\ln ${c.lnFar} = ${fmt(c.lnFarTrue, 3)}$.` },
        { text: md`It is poor, but adding the order-3 term is certain to repair it`, misconception: 'more-terms-always-better', why: md`For this function, at this distance, more terms make it worse: orders 1, 2, 3 are off by ${c.lnFarErrs.map(e => fmt(e, 2)).join(', ')}. Extra terms help close to $a$; far away there is no such promise.` },
      ],
      hints: [c => md`Put $x - 1 = ${c.lnFar - 1}$ into $T_2$ and compare with ${fmt(c.lnFarTrue, 3)}.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'logistic-divide-by-four',
      title: 'A straight line inside a model',
      body: c => md`
Many models turn a score $z$ into a probability with the logistic curve

$$\sigma(z) = \frac{1}{1 + e^{-z}}$$

Its derivative is $\sigma'(z) = \sigma(z)\,(1 - \sigma(z))$, and $\sigma(0) = ${t(c.s0)}$.

Use the tangent line at $z = 0$ to estimate the probability $\sigma(${c.zNear})$.`,
      answer: c => ({ value: c.sLin, tol: 0.004 }),
      hints: [c => md`The slope at 0 is $\sigma(0)(1 - \sigma(0)) = ${t(c.s0)} \cdot ${t(1 - c.s0)}$.`, c => md`Then add slope times distance to the height ${t(c.s0)}.`],
      feedback: {
        right: c => md`
The slope at 0 is $${t(c.s0)} \cdot ${t(1 - c.s0)} = ${t(c.s1)}$, so $\sigma(${c.zNear}) \approx ${t(c.s0)} + ${t(c.s1)} \cdot ${c.zNear} = ${t(c.sLin)}$. The true value is ${fmt(c.sTrue, 4)}.

So near a probability of one half, one unit of score is worth about a quarter of a unit of probability. The same line at $z = ${c.zFar}$ would give ${t(c.sLinFar)}, which is not a probability at all (the true value is ${fmt(c.sTrueFar, 3)}): the approximation is local.`,
        wrong: c => md`Tangent line at 0: $\sigma(z) \approx \sigma(0) + \sigma'(0)\,z$. The height is ${t(c.s0)} and the slope is $\sigma(0)(1 - \sigma(0)) = ${t(c.s1)}$. Put in $z = ${c.zNear}$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-derivative-taylor',
      title: 'From memory',
      body: md`Without looking back: what is the derivative of a function at a point, what does the tangent line do for you, and what is a Taylor polynomial and where can it be trusted?`,
      model: md`
The derivative $f'(a)$ is the limit of the slopes $(f(a + h) - f(a))/h$ as $h$ shrinks to zero: the slope of the tangent at $a$. The tangent line $f(a) + f'(a)(x - a)$ is the best straight-line approximation of $f$ near $a$.

A Taylor polynomial of order $n$ adds the terms $f^{(k)}(a)(x - a)^k / k!$ up to $k = n$, so that its first $n$ derivatives at $a$ match those of $f$. Near $a$ a higher order is more accurate; far from $a$ the error grows and the polynomial cannot be trusted.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The **derivative** $f'(a)$ is the limit of two-point slopes: the slope of the tangent at $a$.
- The tangent line $f(a) + f'(a)(x - a)$ is the best straight-line fit near $a$: height plus slope times distance.
- The **chain rule**: the derivative of $g(u(x))$ is $g'(u(x)) \cdot u'(x)$. Rates along a chain multiply.
- A **Taylor polynomial** of order $n$ matches the first $n$ derivatives at the expansion point: $\sum_k f^{(k)}(a)(x - a)^k / k!$.
- It is a local approximation. Its error grows with the distance from the expansion point.

Next: functions of several inputs, where the slope depends on the direction you move in.`,
    },
  ],
};
