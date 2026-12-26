import { md, fmt, num } from '../../../app/runtime/md.js';

const r = x => String(Math.round(x * 1e4) / 1e4);
const MUTED = 'var(--muted)';
const N_DOTS = 20, HALF = 0.5, CUT = 0.1;

export default {
  id: 'mm22-conjugacy-change-of-variables',
  title: 'Conjugacy, the exponential family and change of variables',
  track: 'maths',
  minutes: 15,
  question: 'When does Bayesian updating reduce to adding counts, and what happens to a density when you transform the variable it describes?',
  summary: 'Update a Beta prior with binomial data by adding counts, say what makes that possible, and transform a density correctly with the factor that a change of variable requires.',
  prereqs: ['f02-conditional', 'f04-continuous', 'mm16-derivatives-taylor'],
  sources: [{ book: 'mml', chapter: 6, section: '6.6' }, { book: 'mml', chapter: 6, section: '6.7' }],
  misconceptions: {
    'jacobian-inverted': 'Multiplying a transformed density by dy/dx instead of dx/dy',
    'density-no-jacobian': 'Transforming a density by substituting the variable, with no stretch factor',
    'jacobian-on-probability': 'Applying the stretch factor to a probability as well as to a density',
    'posterior-needs-integral': 'Assuming every posterior has to be worked out numerically',
  },

  setup({ E }) {
    const betaPdf = (x, a, b) => E.dist.beta(a, b).pdf(x);
    const update = (a, b, s, f) => E.bayes.betaBinomialUpdate(a, b, s, f);
    const betaMean = (a, b) => a / (a + b);

    // Hook: germination of seeds.
    const hook = { a: 2, b: 2, s: 7, f: 3 };
    hook.post = update(hook.a, hook.b, hook.s, hook.f);
    // Check the conjugate answer against brute-force multiplication on a grid.
    const grid = E.bayes.grid({ lo: 0, hi: 1, n: 2001, prior: p => betaPdf(p, hook.a, hook.b), likelihood: p => p ** hook.s * (1 - p) ** hook.f });
    hook.gridMean = E.bayes.gridMean(grid);
    hook.mean = betaMean(hook.post.a, hook.post.b);

    // Explore A: fixed data, choose the prior.
    const exA = { a: 2, b: 2, s: 6, f: 2, target: { a: 9, b: 7 } };
    exA.sol = { a: exA.target.a - exA.s, b: exA.target.b - exA.f };

    // Explore B: twenty equally spaced values of x and their images x^p.
    const qs = Array.from({ length: N_DOTS }, (_, i) => (i + 0.5) / N_DOTS);
    const below = p => qs.filter(x => x ** p < CUT).length;
    const lowerHalf = qs.filter(x => x < HALF).length;
    const pGoal = 3.5;
    const squeeze = HALF / HALF ** pGoal;

    // Name: y = x^2 for x uniform on (0, 1).
    const sq = { y: 0.01, yProb: 0.25 };
    sq.dens = 1 / (2 * Math.sqrt(sq.y));
    sq.prob = Math.sqrt(sq.yProb);
    const h = 1e-6;
    sq.densCheck = (Math.sqrt(sq.y + h) - Math.sqrt(sq.y - h)) / (2 * h);   // derivative of P(Y <= y) = sqrt(y)

    // Worked example: y = x^3 for x uniform on (0, 1), at y = 1/8.
    const cu = { y: 1 / 8 };
    cu.x = Math.cbrt(cu.y);
    cu.dxdy = (1 / 3) * cu.y ** (-2 / 3);
    cu.dydx = 3 * cu.x ** 2;
    cu.dens = 1 * cu.dxdy;
    cu.densCheck = (Math.cbrt(cu.y + h) - Math.cbrt(cu.y - h)) / (2 * h);
    cu.prob = cu.x;

    // Practice.
    const p1 = { a: 3, b: 2, s: 5, f: 3 };
    p1.post = update(p1.a, p1.b, p1.s, p1.f);
    p1.mean = betaMean(p1.post.a, p1.post.b);
    const p2 = { a: 9, b: 5, s: 3, f: 1 };
    p2.post = update(p2.a, p2.b, p2.s, p2.f);
    p2.mean = betaMean(p2.post.a, p2.post.b);
    const p3 = { px: 0.8, x: 1.5, factor: 100 };
    p3.y = p3.x * p3.factor; p3.py = p3.px / p3.factor;
    const p4 = { y: 0.01 };
    p4.dens = 1 / (2 * Math.sqrt(p4.y)); p4.prob = Math.sqrt(p4.y);

    // Transfer: a flat prior on sigma, seen on the log scale.
    const tr = { top: 10, sigma: 5 };
    tr.flat = 1 / tr.top;
    tr.dens = tr.flat * tr.sigma;                    // d sigma / d tau = sigma
    tr.dens1 = tr.flat * 1;
    const t0 = Math.log(tr.sigma);
    tr.densCheck = (Math.exp(t0 + h) - Math.exp(t0 - h)) / (2 * h) / tr.top;   // derivative of P(tau <= t) = e^t / 10

    return { betaPdf, update, betaMean, hook, exA, qs, below, lowerHalf, pGoal, squeeze, sq, cu, p1, p2, p3, p4, tr };
  },

  claims: [
    c => c.hook.post.a === 9 && c.hook.post.b === 5,
    c => Math.abs(c.hook.gridMean - c.hook.mean) < 1e-4,
    c => c.exA.sol.a === 3 && c.exA.sol.b === 5,
    c => c.lowerHalf === 10 && c.below(1) === 2 && c.below(3) === 9 && c.below(c.pGoal) === 10,
    c => Math.abs(c.squeeze - 5.657) < 0.001,
    c => Math.abs(c.sq.dens - 5) < 1e-9 && Math.abs(c.sq.densCheck - 5) < 1e-3 && c.sq.prob === 0.5,
    c => c.cu.x === 0.5 && Math.abs(c.cu.dxdy - 4 / 3) < 1e-9 && Math.abs(c.cu.dydx - 0.75) < 1e-12,
    c => Math.abs(c.cu.densCheck - c.cu.dens) < 1e-5 && c.cu.dens > 1 && c.cu.prob === 0.5,
    c => c.p1.post.a === 8 && c.p1.post.b === 5 && Math.abs(c.p1.mean - 8 / 13) < 1e-12,
    c => c.p2.post.a === 12 && c.p2.post.b === 6 && Math.abs(c.p2.mean - 2 / 3) < 1e-12,
    c => c.p3.y === 150 && Math.abs(c.p3.py - 0.008) < 1e-12,
    c => Math.abs(c.p4.dens - 5) < 1e-9 && Math.abs(c.p4.prob - 0.1) < 1e-12,
    c => Math.abs(c.tr.dens - 0.5) < 1e-12 && Math.abs(c.tr.densCheck - 0.5) < 1e-5 && c.tr.dens1 === 0.1,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'Seeds',
      body: c => md`
You want the probability $\theta$ that a seed of a new variety germinates. Before any data, your belief about $\theta$ is a curve on the interval from 0 to 1 with height proportional to

$$\theta^{\,a-1}(1-\theta)^{\,b-1}$$

a **Beta**$(a, b)$ density, here with $a = ${c.hook.a}$, $b = ${c.hook.b}$: a gentle hump around one half.

You sow ${c.hook.s + c.hook.f} seeds: **${c.hook.s} germinate, ${c.hook.f} do not**. The probability of that outcome, as a function of $\theta$ (the likelihood), is proportional to $\theta^{${c.hook.s}}(1-\theta)^{${c.hook.f}}$.

Bayes' rule says: posterior ∝ prior × likelihood. What kind of curve is the posterior?`,
      options: [
        { text: 'Another Beta curve, with the counts added to a and b', correct: true, why: md`Multiplying two expressions of the form $\theta^{\ldots}(1-\theta)^{\ldots}$ gives a third of the same form, with the exponents added.` },
        { text: 'A normal curve centred on the observed share, 0.7', why: md`A normal curve extends below 0 and above 1, where $\theta$ cannot be. The exact posterior stays on the interval and is not symmetric.` },
        { text: 'A new shape with no formula: it has to be computed numerically each time', misconception: 'posterior-needs-integral', why: md`That is the general situation in Bayesian work. This prior and this likelihood are a special pair for which it is not needed.` },
      ],
      reveal: c => md`The posterior is Beta$(${c.hook.a} + ${c.hook.s},\ ${c.hook.b} + ${c.hook.f})$ = Beta$(${c.hook.post.a}, ${c.hook.post.b})$. Its mean, ${fmt(c.hook.mean, 3)}, agrees with a brute-force multiplication of the two curves on a fine grid (${fmt(c.hook.gridMean, 3)}). Next you will see the three curves.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Prior, likelihood, posterior',
      body: md`
Three curves over the germination probability $\theta$: the **prior** Beta$(a, b)$, the **likelihood** of the data (rescaled to enclose area 1, so that it can share the axis), and the **posterior**.

The first two sliders set the prior's $a$ and $b$; the other two set the data. The readout names the posterior.

Move each slider and see which curve responds.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [
            { id: 'a', label: 'prior a', min: 1, max: 10, step: 1, value: c.exA.a },
            { id: 'b', label: 'prior b', min: 1, max: 10, step: 1, value: c.exA.b },
            { id: 's', label: 'successes', min: 0, max: 20, step: 1, value: c.exA.s },
            { id: 'f', label: 'failures', min: 0, max: 20, step: 1, value: c.exA.f },
          ],
          view: s => {
            const post = c.update(s.a, s.b, s.s, s.f);
            const xs = Array.from({ length: 201 }, (_, i) => i / 200);
            const pr = xs.map(x => c.betaPdf(x, s.a, s.b)), li = xs.map(x => c.betaPdf(x, s.s + 1, s.f + 1)), po = xs.map(x => c.betaPdf(x, post.a, post.b));
            const top = Math.max(3, 1.12 * Math.max(...pr, ...li, ...po));
            return {
              x: [0, 1], y: [0, top], xLabel: 'germination probability θ', yLabel: 'density',
              curves: [
                { x: xs, y: pr, color: 0, label: 'prior' },
                { x: xs, y: li, color: 1, dash: true, label: 'likelihood (rescaled)' },
                { x: xs, y: po, color: 2, width: 2.8, label: 'posterior' },
              ],
              readout: md`prior Beta(**${s.a}**, **${s.b}**) and data (**${s.s}** successes, **${s.f}** failures) give posterior Beta(**${post.a}**, **${post.b}**), with mean ${num(c.betaMean(post.a, post.b), 3)}`,
              out: { postA: post.a, postB: post.b },
            };
          },
        },
      }),
      goal: c => `Keep the data at ${c.exA.s} successes and ${c.exA.f} failures. Choose the prior so that the posterior is Beta(${c.exA.target.a}, ${c.exA.target.b}).`,
      done: (c, w) => w.s === c.exA.s && w.f === c.exA.f && w.postA === c.exA.target.a && w.postB === c.exA.target.b,
      solution: c => ({ a: c.exA.sol.a, b: c.exA.sol.b, s: c.exA.s, f: c.exA.f }),
      feedback: {
        right: c => md`
The posterior's parameters are the prior's plus the counts, so you needed $a = ${c.exA.target.a} - ${c.exA.s} = ${c.exA.sol.a}$ and $b = ${c.exA.target.b} - ${c.exA.f} = ${c.exA.sol.b}$.

That makes the prior easy to read. Its $a$ and $b$ enter exactly as successes and failures do: they act as **pseudo-counts**, observations you behave as if you had already made. A prior with large $a$ and $b$ is hard for the data to move.`,
      },
    },
    {
      kind: 'read', phase: 'explore',
      title: 'Why the family is kept',
      body: md`
Multiply [[a:the prior]] by [[b:the likelihood]] and collect the exponents:

$$\qa{\theta^{\,a-1}(1-\theta)^{\,b-1}} \times \qb{\theta^{\,s}(1-\theta)^{\,f}} = \qc{\theta^{\,a+s-1}(1-\theta)^{\,b+f-1}}$$

[[c:The posterior]] is Beta$(a + s,\ b + f)$. A prior that, for a given likelihood, returns a posterior of its own family is a **conjugate prior**. Updating is then arithmetic on the parameters, with no integral to compute.

Notice how little of the data was used: two counts, however many seeds there were. Distributions whose likelihood depends on the data only through a summary of fixed size (a **sufficient statistic**) are, loosely speaking, the **exponential family**. The binomial, the Poisson and the Gaussian (through the sum and the sum of squares of the data) belong to it, and every member has a conjugate prior. This is the idea, not the formal definition.`,
    },
    {
      kind: 'predict', phase: 'explore',
      title: 'Transforming a variable',
      body: md`
A separate question about densities. Let $x$ be spread **evenly** between 0 and 1: its density is 1 everywhere on that interval.

Define a new variable $y = x^2$. It also lies between 0 and 1.

How is $y$ spread?`,
      options: [
        { text: 'Unevenly: crowded near 0', correct: true, why: md`Squaring pulls numbers below 1 towards 0. For instance every $x$ below 0.5, half of them, lands below 0.25.` },
        { text: 'Evenly, like x', misconception: 'density-no-jacobian', why: md`The values of $y$ cover the same interval, but the map does not move them all by the same amount.` },
        { text: 'Unevenly: crowded near 1', why: md`Squaring a number between 0 and 1 makes it smaller, so values move away from 1.` },
      ],
      reveal: md`Next you will watch twenty evenly spaced values go through the map.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Evenly spaced in, unevenly spaced out',
      body: c => md`
The top row shows ${N_DOTS} evenly spaced values of $x$: each dot stands for one twentieth of the probability. The bottom row shows where each lands under $y = x^p$, stacked where several fall close together. Lines join each $x$ to its $y$.

The ${c.lowerHalf} dots with $x$ below ${HALF} are marked in both rows.

At $p = 1$ nothing moves. Raise the power and watch the bottom row.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 360,
          controls: [{ id: 'p', label: 'power p', min: 1, max: 5, step: 0.5, value: 1 }],
          view: s => {
            const ys = c.qs.map(x => x ** s.p), edge = HALF ** s.p, n = c.below(s.p);
            return {
              x: [0, 1], y: [0, 2.5], xLabel: 'value', yCats: ['y = xᵖ', '', 'x'],
              dotplots: [
                { values: c.qs, base: 2, height: 0.5, bins: N_DOTS, color: 1, mark: v => v < HALF },
                { values: ys, base: 0, height: 1.2, bins: N_DOTS, color: 2, mark: v => v < edge },
              ],
              segments: [
                ...c.qs.map((x, i) => ({ x1: x, y1: 1.95, x2: ys[i], y2: 1.3, color: MUTED, width: 1, opacity: 0.8 })),
                { x1: CUT, y1: 0, x2: CUT, y2: 1.25, color: 'var(--foreground)', width: 1.5, dash: '5 4' },
              ],
              texts: [{ x: CUT, y: 1.25, text: `y = ${CUT}`, dx: 5, dy: 10 }],
              readout: md`**${c.lowerHalf}** of ${N_DOTS} dots have $x < ${HALF}$. They land below $y = ${num(edge, 3)}$. Dots with $y < ${CUT}$: **${n}** of ${N_DOTS}.`,
              out: { below: n, edge },
            };
          },
        },
      }),
      goal: c => `Choose the power so that all ${c.lowerHalf} marked dots land below y = ${CUT}.`,
      done: (c, w) => w.below >= c.lowerHalf,
      solution: c => ({ p: c.pGoal }),
      feedback: {
        right: (c, w) => md`
With $p = ${r(w.p)}$ the ${c.lowerHalf} dots that were spread over the interval from 0 to ${HALF} are packed into the interval from 0 to ${fmt(w.edge, 3)}.

They are the same dots, so they still hold half of the probability: **probability travels with the values**. But half the probability in an interval ${fmt(HALF / w.edge, 1)} times shorter means a density ${fmt(HALF / w.edge, 1)} times higher on average there. At the other end the dots are pulled apart and the density drops below 1.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The change-of-variables formula',
      body: c => md`
Let $y = g(x)$ with $g$ steadily increasing or decreasing, so that each $y$ comes from one $x$. Then

$$\qc{p_Y(y)} = \qb{p_X(x)}\;\left|\frac{dx}{dy}\right| \qquad \text{at the } x \text{ that maps to } y$$

[[b:The density of x]] is the spacing of the top row and [[c:the density of y]] that of the bottom row. The factor $|dx/dy|$ is the length of $x$ that feeds one unit of length of $y$: where the lines converge, a long stretch of $x$ is squeezed into a short stretch of $y$, and the density rises by that factor.

For $y = x^2$: $x = \sqrt{y}$ and $dx/dy = 1/(2\sqrt{y})$, so $p_Y(y) = 1/(2\sqrt{y})$. At $y = ${c.sq.y}$ that is ${r(c.sq.dens)}. A density may exceed 1: it is probability per unit length, and only areas under it are probabilities.

Probabilities need no factor: $P(Y \le ${c.sq.yProb}) = P(X \le ${r(c.sq.prob)}) = ${r(c.sq.prob)}$. In several dimensions the factor is the absolute determinant of the Jacobian of the inverse map.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: md`Let $x$ be uniform between 0 and 1 (density 1) and $y = x^3$. Find the density of $y$ at $y = \tfrac{1}{8}$, and the probability that $y \le \tfrac{1}{8}$.`,
      lines: [
        c => md`Invert the map: $x = y^{1/3}$. At $y = \tfrac{1}{8}$ that is $x = ${r(c.cu.x)}$.`,
        c => md`Differentiate the inverse: $\dfrac{dx}{dy} = \tfrac{1}{3}\,y^{-2/3}$. At $y = \tfrac{1}{8}$, $y^{2/3} = \tfrac{1}{4}$, so $\dfrac{dx}{dy} = \tfrac{4}{3} \approx ${fmt(c.cu.dxdy, 3)}$.`,
        c => md`Multiply: $p_Y(\tfrac{1}{8}) = p_X(${r(c.cu.x)}) \times \tfrac{4}{3} = 1 \times \tfrac{4}{3} \approx ${fmt(c.cu.dens, 3)}$. Larger than 1, which is allowed for a density.`,
        c => md`The probability needs no factor: $y \le \tfrac{1}{8}$ exactly when $x \le ${r(c.cu.x)}$, so $P(Y \le \tfrac{1}{8}) = P(X \le ${r(c.cu.x)}) = ${r(c.cu.prob)}$.`,
      ],
      ask: md`In line 3 the density of $x$ was multiplied by $dx/dy$. Why that derivative, and not $dy/dx$?`,
      options: [
        { text: 'A short interval of y of width dy collects the probability of an x interval of width (dx/dy)·dy. Equal probabilities, p_Y dy = p_X dx, give the factor dx/dy', correct: true, why: md`The two intervals hold the same dots. Where the map stretches ($dy/dx$ large), the same probability is spread over more length of $y$, so the density must go **down**: the factor is the reciprocal of the stretch.` },
        { text: 'It should be dy/dx, because y is the function of x', misconception: 'jacobian-inverted', why: md`At this point $dy/dx = 3x^2 = \tfrac{3}{4}$, which would give a density of 0.75. But the lower half of the $x$ values is packed into one eighth of the $y$ range: the density there averages 4, so a value below 1 at its edge cannot be right.` },
        { text: 'No factor is needed: substituting x = y^(1/3) into the density of x is enough', misconception: 'density-no-jacobian', why: md`Substituting into a density that is constant gives a constant: $y$ would be evenly spread. The dots show it is not.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'beta-update', support: true,
      title: 'Add the counts',
      body: c => md`
A Beta$(a, b)$ prior and data with $s$ successes and $f$ failures give the posterior Beta$(a + s,\ b + f)$. The mean of a Beta$(a, b)$ is $a/(a + b)$.

The prior is Beta$(${c.p1.a}, ${c.p1.b})$. The data: **${c.p1.s} successes and ${c.p1.f} failures**.`,
      rows: ['posterior $a$', 'posterior $b$', 'posterior mean'],
      cols: ['value'],
      cells: c => [[{ value: c.p1.post.a }], [{ value: c.p1.post.b }], [{ value: c.p1.mean, tol: 0.006 }]],
      hints: [c => md`$a$: ${c.p1.a} plus the successes. $b$: ${c.p1.b} plus the failures.`, md`Mean: the new $a$ divided by the sum of the new $a$ and $b$.`],
      feedback: {
        right: c => md`Beta$(${c.p1.a} + ${c.p1.s},\ ${c.p1.b} + ${c.p1.f})$ = Beta$(${c.p1.post.a}, ${c.p1.post.b})$, with mean $${c.p1.post.a}/${c.p1.post.a + c.p1.post.b} = ${fmt(c.p1.mean, 3)}$. The observed share was $${c.p1.s}/${c.p1.s + c.p1.f} = ${fmt(c.p1.s / (c.p1.s + c.p1.f), 3)}$; the posterior mean sits between that and the prior mean, ${fmt(c.betaMean(c.p1.a, c.p1.b), 1)}.`,
        wrong: c => md`Add successes to $a$ and failures to $b$: $${c.p1.a} + ${c.p1.s}$ and $${c.p1.b} + ${c.p1.f}$. The mean is the first divided by their sum.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'beta-second-batch',
      title: 'A second batch',
      body: c => md`
After a first experiment the belief about a success probability $\theta$ is Beta$(${c.p2.a}, ${c.p2.b})$. A second batch of trials gives **${c.p2.s} successes and ${c.p2.f} failure**.

What is the posterior mean of $\theta$ now?`,
      answer: c => ({ value: c.p2.mean, tol: 0.005 }),
      digits: 3,
      hints: [md`Yesterday's posterior is today's prior. Update it the same way.`, md`The mean of Beta$(a, b)$ is $a/(a + b)$.`],
      feedback: {
        right: c => md`Beta$(${c.p2.a} + ${c.p2.s},\ ${c.p2.b} + ${c.p2.f})$ = Beta$(${c.p2.post.a}, ${c.p2.post.b})$, mean $${c.p2.post.a}/${c.p2.post.a + c.p2.post.b} = ${fmt(c.p2.mean, 3)}$. The first experiment's raw data were not needed: two numbers carried everything it had to say. That is the fixed-size summary at work.`,
        wrong: c => md`Treat Beta$(${c.p2.a}, ${c.p2.b})$ as the prior: add ${c.p2.s} to the first parameter and ${c.p2.f} to the second, then take $a/(a + b)$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'density-change-of-units',
      title: 'Metres to centimetres',
      body: c => md`
A length $X$ is measured in metres, and its density at $x = ${c.p3.x}$ is $p_X(${c.p3.x}) = ${c.p3.px}$ (per metre).

The same length in centimetres is $Y = ${c.p3.factor}X$. What is the density of $Y$ at $y = ${c.p3.y}$?`,
      answer: c => ({ value: c.p3.py, tol: 0.0002 }),
      digits: 3,
      hints: [md`$p_Y(y) = p_X(x)\,|dx/dy|$. Here $x = y/100$.`, md`$dx/dy = 1/100$.`],
      feedback: {
        right: c => md`$x = y/${c.p3.factor}$, so $dx/dy = 1/${c.p3.factor}$ and $p_Y(${c.p3.y}) = ${c.p3.px} \times \tfrac{1}{${c.p3.factor}} = ${r(c.p3.py)}$ per centimetre. The same probability is spread over 100 times as many units, so the density per unit is 100 times smaller. A density has units: per unit of whatever it is a density over.`,
        wrong: c => md`Each metre becomes ${c.p3.factor} centimetres, so the probability that sat in one unit of $x$ is spread over ${c.p3.factor} units of $y$: divide ${c.p3.px} by ${c.p3.factor}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'density-above-one',
      title: 'Two objections',
      body: c => md`
For $x$ uniform between 0 and 1 and $y = x^2$, someone reports

- the density $p_Y(${c.p4.y}) = ${r(c.p4.dens)}$, and
- the probability $P(Y \le ${c.p4.y}) = P(X \le ${r(c.p4.prob)}) = ${r(c.p4.prob)}$.

A reviewer objects to both: "a value of ${r(c.p4.dens)} cannot be right, since probabilities never exceed 1", and "the probability is missing the factor $|dx/dy|$". Who is right?`,
      options: [
        { text: 'The report: both numbers are correct', correct: true, why: md`A density is probability per unit length and may exceed 1 on a short interval; the area under it is what cannot. And the event $Y \le 0.01$ is the same event as $X \le 0.1$, so its probability carries over unchanged. The factor belongs to densities only.` },
        { text: 'The reviewer on the first point: a density cannot exceed 1', misconception: 'density-is-probability', why: md`The height of a density is not a probability. Here the density is above 1 only for $y$ below 0.25, and the area under the whole curve is still 1.` },
        { text: 'The reviewer on the second point: the probability needs the factor too', misconception: 'jacobian-on-probability', why: md`The factor converts probability per unit of $x$ into probability per unit of $y$. A probability of an event is not "per unit" of anything, and the event is the same in both variables.` },
        { text: 'The reviewer on both points', misconception: 'density-is-probability', why: md`Neither objection holds: densities may exceed 1, and probabilities of the same event do not change with the variable used to describe it.` },
      ],
      hints: [md`Which of the two quantities is "per unit length", and which is the probability of an event?`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'flat-prior-log-scale',
      title: 'A flat prior on another scale',
      body: c => md`
A model has a standard deviation $\sigma$, and its prior is flat: every value between 0 and ${c.tr.top} equally dense, so $p(\sigma) = ${c.tr.flat}$.

The fitting software works with $\tau = \ln \sigma$ instead, so $\sigma = e^{\tau}$.

What is the prior density of $\tau$ at the point where $\sigma = ${c.tr.sigma}$?`,
      answer: c => ({ value: c.tr.dens, tol: 0.01 }),
      hints: [md`$p(\tau) = p(\sigma)\,|d\sigma/d\tau|$.`, md`The derivative of $e^{\tau}$ is $e^{\tau}$, which is $\sigma$ itself.`],
      feedback: {
        right: c => md`$d\sigma/d\tau = e^{\tau} = \sigma$, so $p(\tau) = ${c.tr.flat} \times ${c.tr.sigma} = ${r(c.tr.dens)}$. Where $\sigma = 1$ the same prior has density ${r(c.tr.dens1)} on the $\tau$ scale, five times lower. A prior that is flat in $\sigma$ is not flat in $\ln\sigma$: "flat" describes a prior in one parameterisation only, so it is not a neutral statement of ignorance.`,
        wrong: c => md`Use $p(\tau) = p(\sigma)\,|d\sigma/d\tau|$ with $p(\sigma) = ${c.tr.flat}$ and $d\sigma/d\tau = e^{\tau} = \sigma = ${c.tr.sigma}$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-conjugacy-cov',
      title: 'From memory',
      body: md`Without looking back: what is a conjugate prior, and what is the Beta update for binomial data? How does a density change when the variable is transformed, and what does not need that correction?`,
      model: md`
A conjugate prior is one that, for a given likelihood, gives a posterior in the same family. A Beta$(a, b)$ prior with $s$ successes and $f$ failures gives Beta$(a + s, b + f)$: the data enter only through two counts, a fixed-size summary, which is the hallmark of the exponential family.

Under $y = g(x)$ with $g$ one-to-one, $p_Y(y) = p_X(x)\,|dx/dy|$: the density is rescaled by how much $x$-length feeds each unit of $y$-length. Densities can exceed 1. Probabilities of events need no factor, because the event is the same whichever variable describes it.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- A **conjugate prior** keeps the posterior in the prior's family. Beta prior, binomial data: Beta$(a, b)$ becomes Beta$(a + s,\ b + f)$, and $a$, $b$ act as pseudo-counts.
- The update used only two counts. Distributions whose data enter through a **fixed-size summary** form, loosely, the **exponential family**, and they have conjugate priors.
- **Change of variables**: $p_Y(y) = p_X(x)\,|dx/dy|$. Where the map squeezes values together the density rises; where it stretches them apart the density falls.
- A density is probability per unit length: it has units and can exceed 1. Probabilities of events carry over with **no** factor.
- A prior that is flat on one scale is not flat on another.

Next, the optimisation unit: gradient descent.`,
    },
  ],
};
