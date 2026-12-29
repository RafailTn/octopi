import { md, fmt } from '../../../app/runtime/md.js';

const r = x => String(Math.round(x * 1e6) / 1e6);
const vec = v => `(${v.map(r).join(', ')})`;

// The valley used in every figure: curvature 1 along x, 10 along y.
const valley = (x, y) => 0.5 * (x * x + 10 * y * y);
const valleyGrad = (x, y) => [x, 10 * y];

export default {
  id: 'mm23-gradient-descent',
  title: 'Gradient descent, step size and momentum',
  track: 'maths',
  minutes: 14,
  question: 'You can compute which way is downhill, but not where the bottom is. How far should each step go, and what goes wrong when it goes too far?',
  summary: 'Take gradient steps by hand, find the step size beyond which descent blows up, and use momentum to cross a narrow valley in fewer steps.',
  prereqs: ['mm17-gradients', 'mm20-hessians'],
  sources: [{ book: 'mml', chapter: 7, section: '7.1' }],

  setup({ E }) {
    const f = p => valley(p[0], p[1]), grad = p => valleyGrad(p[0], p[1]);
    const start = [-4, 2], curv = [1, 10], limit = 2 / Math.max(...curv);
    const gd = (lr, momentum = 0, steps = 400) => E.optim.gradientDescent(f, start, { grad, lr, momentum, steps, tol: 0 });
    const target = 0.01;
    const stepsBelow = lr => gd(lr).values.findIndex(v => v < target);
    // first iteration at which the gradient is shorter than 0.001 (the widget's "converged")
    const firstHit = path => { const k = path.findIndex(p => Math.hypot(...grad(p)) < 1e-3); return k < 0 ? null : k; };

    const slow = 0.05, fast = 0.25;
    const nSlow = stepsBelow(slow), nMid = stepsBelow(0.18);
    const blow = gd(fast, 0, 12);

    // Worked example: two steps by hand.
    const exLr = 0.15;
    const ex = gd(exLr, 0, 2).path;
    const exGrad = [grad(ex[0]), grad(ex[1])];
    const factors = curv.map(c => 1 - exLr * c);

    // Supported practice: one step in one variable.
    const one = { w0: 7, lr: 0.25, centre: 3 };
    one.slope = 2 * (one.w0 - one.centre);
    one.w1 = one.w0 - one.lr * one.slope;

    // Unsupported practice: the stability limit of another bowl, x^2 + 4 y^2.
    const bowl2 = { curv: [2, 8] };
    bowl2.limit = 2 / Math.max(...bowl2.curv);
    const g2 = lr => E.optim.gradientDescent(p => p[0] ** 2 + 4 * p[1] ** 2, [1, 1], { grad: p => [2 * p[0], 8 * p[1]], lr, steps: 200, tol: 0 }).values;
    const below2 = g2(bowl2.limit - 0.01), above2 = g2(bowl2.limit + 0.01);

    // Momentum: what plain descent cannot do in 30 steps.
    const budget = 30;
    const lrGrid = Array.from({ length: 30 }, (_, i) => (i + 1) / 100);
    const plainBest = Math.min(...lrGrid.map(lr => firstHit(gd(lr, 0, 200).path) ?? Infinity));
    const mom = { lr: 0.18, momentum: 0.35 };
    mom.hit = firstHit(gd(mom.lr, mom.momentum, 200).path);

    // Transfer: stochastic gradients for the mean of four numbers.
    const xs = [2, 4, 6, 12], m0 = 0, sgLr = 0.5;
    const mean = E.summary.mean(xs);
    const gFull = m0 - mean, gEach = xs.map(x => m0 - x);
    const sg = { xs, m0, lr: sgLr, mean, gFull, gEach, mFull: m0 - sgLr * gFull, mEach: gEach.map(g => m0 - sgLr * g), avgEach: E.summary.mean(gEach) };

    return {
      start, curv, limit, target, slow, fast, nSlow, nMid, blowValues: blow.values, firstHit,
      exLr, ex, exGrad, factors, one, bowl2, below2, above2, budget, plainBest, mom, sg,
    };
  },

  claims: [
    c => c.limit === 0.2,
    c => c.nSlow > 50 && c.nMid > 0 && c.nMid < c.nSlow / 3,
    c => c.blowValues[12] > 1000 * c.blowValues[0],
    c => Math.abs(c.ex[1][0] + 3.4) < 1e-12 && Math.abs(c.ex[1][1] + 1) < 1e-12,
    c => Math.abs(c.ex[2][0] + 2.89) < 1e-12 && Math.abs(c.ex[2][1] - 0.5) < 1e-12,
    c => Math.abs(c.factors[0] - 0.85) < 1e-12 && Math.abs(c.factors[1] + 0.5) < 1e-12,
    c => c.one.w1 === 5,
    c => c.bowl2.limit === 0.25,
    c => c.below2[200] < 1e-6 && c.above2[200] > 1e6,
    c => c.plainBest > c.budget,
    c => c.mom.hit !== null && c.mom.hit <= c.budget,
    c => c.sg.gFull === -6 && c.sg.mFull === 3 && c.sg.mEach[0] === 1 && c.sg.mEach[3] === 6,
    c => c.sg.avgEach === c.sg.gFull,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Downhill, one step at a time',
      body: c => md`
A function of two variables has a single lowest point, at the bottom of a long narrow valley:

$$f(x, y) = \tfrac{1}{2}\left(x^2 + 10\,y^2\right)$$

Suppose you cannot solve for the bottom directly. You can only stand at a point, compute the gradient there, and move a little **against** it, because the gradient points uphill. Then repeat.

Starting from $${vec(c.start)}$ and moving by ${c.slow} times the negative gradient each time, it takes **${c.nSlow} steps** to bring $f$ below ${c.target}. That feels slow.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Five times bolder',
      body: c => md`
Each step moved by ${c.slow} times the negative gradient and it took ${c.nSlow} steps. You raise the multiplier to **${c.fast}**, five times larger, and start again from the same point.

What happens?`,
      options: [
        { text: 'It reaches the bottom in about a fifth of the steps', why: md`That would be true if larger steps only covered more ground. They also overshoot.` },
        { text: 'It never arrives: the steps overshoot the valley floor by more each time', correct: true, why: md`Across the narrow direction each step lands further up the opposite wall than where it started, and $f$ grows without limit.` },
        { text: 'It arrives, but no faster than before', why: md`Up to a point a larger multiplier does help. Past that point it does not merely stop helping.` },
      ],
      reveal: md`Next you will find where "bolder" turns into "broken".`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Find the breaking point',
      body: md`
The curves are level curves of $f$: the valley is narrow in $y$ and long in $x$. The dashed arrow is the gradient (uphill); the solid arrow is the step that will be taken.

Set the **learning rate** (the multiplier), press **Run**, and watch the path and the plot of $f$ underneath. Press Reset before trying another value.

Try a few values on the way up. Notice how the path starts to zigzag across the valley before it breaks.`,
      widget: c => ({
        type: 'contour',
        params: {
          f: valley, grad: valleyGrad, x: [-6, 6], y: [-3.5, 3.5], levels: [0.5, 2, 5, 10, 17, 36], start: c.start, lr: c.slow, maxSteps: 120,
          controls: [{ id: 'lr', label: 'learning rate η', min: 0.01, max: 0.3, step: 0.01, value: c.slow }],
        },
      }),
      goal: 'Find a learning rate at which the descent diverges, and run it until it does.',
      done: (c, w) => w.diverged,
      solution: c => ({ lr: c.fast, steps: 60 }),
      feedback: {
        right: (c, w) => md`
With a learning rate of ${r(w.lr)} every step multiplies the $y$ coordinate by $1 - 10 \times ${r(w.lr)} = ${r(1 - 10 * w.lr)}$. That number is larger than 1 in size, so each step lands further from the valley floor than the one before.

Anything above **${c.limit}** does this here. Just below it, for example at 0.18, the path zigzags but shrinks, and $f$ drops below ${c.target} in ${c.nMid} steps instead of ${c.nSlow}.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The update rule and its limit',
      body: c => md`
**Gradient descent** repeats one update:

$$\mathbf{x}_{t+1} = \mathbf{x}_t - \qb{\eta}\,\qa{\nabla f(\mathbf{x}_t)}$$

In the figure, [[a:the gradient]] is the dashed uphill arrow and [[b:the learning rate]] $\qb{\eta}$ (also called the step size) sets how long the solid step against it is.

For this valley the gradient is $(x, 10y)$, so one step multiplies $x$ by $1 - \qb{\eta}$ and $y$ by $1 - 10\qb{\eta}$. The numbers 1 and 10 are the **curvatures** along the two axes (the eigenvalues of the Hessian). A coordinate shrinks only if its multiplier is smaller than 1 in size, which gives

$$\qb{\eta} < \frac{2}{\text{largest curvature}} = ${c.limit}$$

The steep direction sets the limit, and the flat direction then crawls: that is the zigzag. The rule is exact for a quadratic bowl and a good guide near any minimum.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Momentum',
      body: md`
A zigzag wastes effort: successive steps across the valley point in opposite directions and mostly cancel, while the parts along the valley all agree.

**Momentum** uses that. Each move is the gradient step plus a fraction $\qc{\beta}$ of the previous move:

$$\Delta_{t+1} = \qc{\beta}\,\Delta_t - \qb{\eta}\,\qa{\nabla f(\mathbf{x}_t)}, \qquad \mathbf{x}_{t+1} = \mathbf{x}_t + \Delta_{t+1}$$

Opposite moves across the valley partly cancel, and agreeing moves along it add up, so the path is straighter and faster along the floor. With $\qc{\beta} = 0$ this is plain gradient descent. Typical values are between 0.5 and 0.9; too much makes the path swing past the minimum and circle back.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Take two steps of gradient descent on $f(x, y) = \tfrac{1}{2}(x^2 + 10y^2)$ from $${vec(c.start)}$ with learning rate $\eta = ${c.exLr}$. The gradient is $\nabla f = (x, 10y)$.`,
      lines: [
        c => md`Gradient at the start: $(${r(c.start[0])},\ 10 \times ${r(c.start[1])}) = ${vec(c.exGrad[0])}$.`,
        c => md`Step against it: $${vec(c.start)} - ${c.exLr} \times ${vec(c.exGrad[0])} = ${vec(c.ex[1])}$.`,
        c => md`Gradient at the new point: $${vec(c.exGrad[1])}$.`,
        c => md`Second step: $${vec(c.ex[1])} - ${c.exLr} \times ${vec(c.exGrad[1])} = ${vec(c.ex[2])}$.`,
        c => md`Pattern: each step multiplies $x$ by $1 - ${c.exLr} = ${r(c.factors[0])}$ and $y$ by $1 - 10 \times ${c.exLr} = ${r(c.factors[1])}$.`,
      ],
      ask: md`The $y$ coordinate changed sign at every step, while $x$ kept its sign. Why?`,
      options: [
        { text: 'Along y the step is 1.5 times the distance to the valley floor, so it lands on the other side; along x it covers only 0.15 of the distance', correct: true, why: md`The step along each axis is $\eta$ times the curvature times the distance to the floor. More than 1 times the distance means crossing over. More than 2 times would mean landing further away than before.` },
        { text: 'The gradient points downhill in y and uphill in x', misconception: 'gradient-points-downhill', why: md`The gradient points uphill in every coordinate. Both coordinates moved towards zero; $y$ simply went past it.` },
        { text: 'A sign change means the method is diverging', misconception: 'slip', why: md`The size of $y$ halved at each step: 2, then 1, then 0.5. Crossing the floor is overshoot, and it still converges as long as each landing is closer than the last.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'one-step-1d', support: true,
      title: 'One step',
      body: c => md`
Gradient descent updates $w_{\text{new}} = w - \eta\, f'(w)$.

For $f(w) = (w - ${c.one.centre})^2$ the derivative is $f'(w) = 2(w - ${c.one.centre})$. You stand at $w = ${c.one.w0}$ and use learning rate $\eta = ${c.one.lr}$.

Where does one step take you?`,
      answer: c => ({ value: c.one.w1, tol: 0.01 }),
      hints: [c => md`The derivative at $w = ${c.one.w0}$ is $2 \times (${c.one.w0} - ${c.one.centre}) = ${c.one.slope}$.`, c => md`Subtract ${c.one.lr} times that from ${c.one.w0}.`],
      feedback: {
        right: c => md`$f'(${c.one.w0}) = ${c.one.slope}$, so $w_{\text{new}} = ${c.one.w0} - ${c.one.lr} \times ${c.one.slope} = ${c.one.w1}$. The slope is positive (uphill to the right), so the step goes left, towards the minimum at ${c.one.centre}.`,
        wrong: c => md`Compute the slope at ${c.one.w0} first: $2 \times (${c.one.w0} - ${c.one.centre}) = ${c.one.slope}$. Then move against it: $${c.one.w0} - ${c.one.lr} \times ${c.one.slope}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'stability-limit',
      title: 'How bold can you be?',
      body: md`
Gradient descent is run on

$$f(x, y) = x^2 + 4y^2, \qquad \nabla f = (2x,\ 8y)$$

Below what learning rate $\eta$ does it converge from every start?`,
      answer: c => ({ value: c.bowl2.limit, tol: 0.005 }),
      hints: [md`One step multiplies $x$ by $1 - 2\eta$ and $y$ by $1 - 8\eta$. Which of the two leaves the range between $-1$ and 1 first as $\eta$ grows?`, md`$1 - 8\eta > -1$ means $8\eta < 2$.`],
      feedback: {
        right: c => md`The curvatures are ${c.bowl2.curv[0]} and ${c.bowl2.curv[1]}. The steeper one decides: $|1 - 8\eta| < 1$ needs $\eta < 2/8 = ${c.bowl2.limit}$. At exactly ${c.bowl2.limit} the $y$ coordinate would bounce between two walls for ever; above it, it grows.`,
        wrong: c => md`The limit is 2 divided by the **largest** curvature. Here one step multiplies $y$ by $1 - 8\eta$, and that stays between $-1$ and 1 only while $\eta < ${c.bowl2.limit}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'momentum-under-30',
      title: 'Thirty steps',
      body: c => md`
Same valley, same start. Without momentum, no learning rate on this slider gets the gradient below 0.001 (the figure then reports **converged**) in fewer than ${c.plainBest} steps.

**Use momentum to converge in ${c.budget} steps or fewer.** Set both sliders, press Run, and read the step count. Reset between attempts.`,
      widget: c => ({
        type: 'contour',
        params: {
          f: valley, grad: valleyGrad, x: [-6, 6], y: [-3.5, 3.5], levels: [0.5, 2, 5, 10, 17, 36], start: c.start, lr: 0.1, maxSteps: 120,
          controls: [
            { id: 'lr', label: 'learning rate η', min: 0.01, max: 0.3, step: 0.01, value: 0.1 },
            { id: 'momentum', label: 'momentum β', min: 0, max: 0.9, step: 0.05, value: 0 },
          ],
          out: (s, d) => ({ hit: c.firstHit(d.path) }),
        },
      }),
      check: (c, w) => {
        if (w.diverged) return { ok: false, msg: 'This setting diverges. Lower the learning rate or the momentum.' };
        if (w.hit === null) return { ok: false, msg: `Not converged yet after ${w.stepsTaken} steps. Press Run, or change the settings.` };
        if (!(w.momentum > 0)) return { ok: false, msg: 'Converged, but without momentum. Turn the momentum up from zero.' };
        if (w.hit > c.budget) return { ok: false, msg: `Converged after ${w.hit} steps. Aim for ${c.budget} or fewer: if the path swings round the minimum, there is too much momentum; if it zigzags slowly, too little.` };
        return true;
      },
      solution: c => ({ lr: c.mom.lr, momentum: c.mom.momentum, steps: c.mom.hit }),
      hints: [md`Start from a learning rate a little below the limit of 0.2, where plain descent zigzags.`, md`Then add a moderate amount of momentum, between 0.3 and 0.5.`],
      feedback: {
        right: (c, w) => md`Converged in ${w.hit} steps, against ${c.plainBest} at best without momentum. The remembered part of each move cancels the back-and-forth across the valley and builds up speed along it. Momentum is not a larger step in disguise: no plain step size on this slider does as well.`,
        wrong: md`Press Run and read the step count at which the figure reports that it has converged.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'loss-going-up',
      title: 'A training run goes wrong',
      body: md`
A colleague minimises a loss by gradient descent. The printed loss goes 4.1, 6.3, 11.8, 27.5, 80.2: up at every step, by more each time.

What is the first thing to change?`,
      options: [
        { text: 'Make the learning rate smaller', correct: true, why: md`A loss that grows faster and faster is the signature of steps that overshoot by more each time: the learning rate is above the limit set by the steepest direction.` },
        { text: 'Make the learning rate larger, to get through the bad region faster', misconception: 'bigger-step-faster', why: md`Past the stability limit a larger step makes each overshoot worse. The bad region is being created by the step size.` },
        { text: 'Flip the sign of the update, because it is clearly moving uphill', misconception: 'gradient-points-downhill', why: md`Each step does point downhill at its starting point. It is too long, and lands higher up on the other side.` },
        { text: 'Run more iterations so it has time to settle', misconception: 'slip', why: md`The growth compounds. More iterations of a diverging run give larger numbers, then overflow.` },
      ],
      hints: [md`Compare with the path you produced when asked to make the descent diverge.`],
    },
    {
      kind: 'table', phase: 'transfer', id: 'sgd-mean',
      title: 'A gradient from one data point',
      body: c => md`
A loss in machine learning is usually an average over data points. Here the data are ${c.sg.xs.join(', ')} and

$$L(m) = \text{average over the points of } \tfrac{1}{2}(m - x_i)^2$$

One point contributes the gradient $m - x_i$, and the full gradient is the average of those. **Stochastic gradient descent** takes each step with the gradient of one randomly chosen point (or a small batch) in place of the full average.

Start at $m = ${c.sg.m0}$ with learning rate ${c.sg.lr}. Fill in the gradient and the new value of $m$ for each choice.`,
      rows: c => ['all four points', `only the point ${c.sg.xs[0]}`, `only the point ${c.sg.xs[3]}`],
      cols: ['gradient at m = 0', 'm after one step'],
      cells: c => [
        [{ value: c.sg.gFull }, { value: c.sg.mFull }],
        [{ value: c.sg.gEach[0] }, { value: c.sg.mEach[0] }],
        [{ value: c.sg.gEach[3] }, { value: c.sg.mEach[3] }],
      ],
      hints: [c => md`The gradient from one point at $m = 0$ is $0 - x_i$. For all four points, average these: the mean of the data is ${c.sg.mean}.`, c => md`New value: $m - ${c.sg.lr} \times \text{gradient}$.`],
      feedback: {
        right: c => md`
The full gradient is $${c.sg.gFull}$ and the step lands on ${c.sg.mFull}. Single points give $${c.sg.gEach[0]}$ and $${c.sg.gEach[3]}$, landing on ${c.sg.mEach[0]} and ${c.sg.mEach[3]}: each is off, in different directions.

Averaged over the four possible choices the single-point gradient is exactly $${c.sg.avgEach}$, the full gradient. So a stochastic step is a noisy but unbiased version of the true step, at a fraction of the cost. With millions of data points that trade is what makes training feasible, and a small or shrinking learning rate averages the noise out.`,
        wrong: c => md`At $m = 0$ one point $x_i$ gives the gradient $0 - x_i$. The full gradient is the average over the four points, $0 - ${c.sg.mean}$. Each new value is $0 - ${c.sg.lr} \times \text{gradient}$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-gradient-descent',
      title: 'From memory',
      body: md`Without looking back: write the gradient descent update, say what limits the learning rate, why descent zigzags in a narrow valley, and what momentum and stochastic gradients each change.`,
      model: md`
Gradient descent repeats $\mathbf{x}_{t+1} = \mathbf{x}_t - \eta \nabla f(\mathbf{x}_t)$: a step against the gradient, scaled by the learning rate $\eta$. On a quadratic bowl it converges only if $\eta$ is below 2 divided by the largest curvature; above that each step overshoots by more and the iterates diverge.

In a narrow valley the steep direction forces a small $\eta$, so progress along the flat direction is slow and the path zigzags. Momentum adds a fraction of the previous move, which cancels the zigzag and speeds up travel along the valley. Stochastic gradient descent replaces the full gradient by that of one point or a small batch: noisy, right on average, and far cheaper.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Gradient descent**: $\mathbf{x}_{t+1} = \mathbf{x}_t - \eta \nabla f(\mathbf{x}_t)$. The gradient points uphill, so the step goes against it.
- The **learning rate** $\eta$ has a stability limit: 2 divided by the largest curvature for a quadratic bowl. Past it, larger is not faster; the run diverges.
- In a **narrow valley** the steep direction caps $\eta$ and the flat direction crawls, which shows as a zigzag.
- **Momentum** keeps a fraction $\beta$ of the previous move: the zigzag cancels, motion along the valley builds up. Here it cut the best run from ${c.plainBest} steps to under ${c.budget}.
- **Stochastic gradient descent** steps along the gradient of a few data points: a noisy, unbiased, cheap estimate of the full gradient.

Next: what to do when the minimum must also satisfy a constraint.`,
    },
  ],
};
