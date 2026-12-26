import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const t = x => String(tidy(x));
const vec = v => `(${v.map(t).join(', ')})`;
const par = x => (x < 0 ? `(${t(x)})` : t(x));

// The hill used in the hook and the first figure.
const hill = (x, y) => 30 - x * x - 4 * y * y;
const hillGrad = (x, y) => [-2 * x, -8 * y];

export default {
  id: 'mm17-gradients',
  title: 'Partial derivatives and gradients',
  track: 'maths',
  minutes: 14,
  question: 'A function of two inputs has a different slope in every direction. How do you summarise all of those slopes at a point, and which way is steepest?',
  summary: 'Compute partial derivatives, collect them into the gradient, read the gradient as the steepest uphill direction at right angles to the level curve, and get the slope in any direction from a dot product.',
  prereqs: ['mm16-derivatives-taylor', 'mm07-norms-inner-products', 'mm08-angles-orthogonality'],
  sources: [{ book: 'mml', chapter: 5, section: '5.2' }],
  misconceptions: {
    'gradient-points-at-optimum': 'Thinking the gradient points straight at the highest (or lowest) point',
    'partial-other-varies': 'Letting the other variable change while taking a partial derivative',
  },

  setup({ E }) {
    const L = E.linalg;
    const gradNum = (f, p) => [(f(p[0] + 1e-5, p[1]) - f(p[0] - 1e-5, p[1])) / 2e-5, (f(p[0], p[1] + 1e-5) - f(p[0], p[1] - 1e-5)) / 2e-5];
    const unit = v => L.scale(v, 1 / L.norm(v));

    // Hook: the hill at one point.
    const p0 = [2, 1], step = 0.1;
    const h0 = hill(...p0);
    const dEast = tidy(hill(p0[0] + step, p0[1]) - h0), dNorth = tidy(hill(p0[0], p0[1] + step) - h0);
    const g0 = hillGrad(...p0);
    const toSummit = [-p0[0], -p0[1]];
    const angleToSummit = (L.angle(g0, toSummit) * 180) / Math.PI;
    const eastPoint = [-2, 0];

    // Worked example: f(x, y) = x y^2 - x at (1, 2).
    const ex = (x, y) => x * y * y - x;
    const exP = [1, 2];
    const exG = [exP[1] ** 2 - 1, 2 * exP[0] * exP[1]];
    const exNorm = L.norm(exG);
    const dirs = { east: [1, 0], along: [0.6, 0.8], across: [0.8, -0.6], against: [-0.6, -0.8] };
    const exSlopes = Object.fromEntries(Object.entries(dirs).map(([k, u]) => [k, tidy(L.dot(exG, u))]));

    // Supported practice: one partial derivative of 3x^2 + xy at (1, 2).
    const s1 = (x, y) => 3 * x * x + x * y, s1P = [1, 2];
    const s1dx = 6 * s1P[0] + s1P[1];
    const s1dy = s1P[0];

    // Practice: the gradient of x^2 + 3xy at (2, 1).
    const s2 = (x, y) => x * x + 3 * x * y, s2P = [2, 1];
    const s2G = [2 * s2P[0] + 3 * s2P[1], 3 * s2P[0]];

    // Practice: a slope in a given direction.
    const s3G = [2, -1], s3U = [0.6, 0.8];
    const s3Slope = tidy(L.dot(s3G, s3U));

    // Practice figure: slope against direction for the gradient (2, 2).
    const s4G = [2, 2];
    const s4Norm = L.norm(s4G);
    const s4Angle = (Math.atan2(s4G[1], s4G[0]) * 180) / Math.PI;
    const s4Flat = [tidy(s4Angle + 90), tidy(s4Angle + 270)];
    const slopeAt = deg => s4G[0] * Math.cos((deg * Math.PI) / 180) + s4G[1] * Math.sin((deg * Math.PI) / 180);

    // Transfer: which change of two weights lowers a loss fastest.
    const lossG = [4, -2];
    const cands = { up: [4, -2], down: [-4, 2], across: [2, 4], other: [-4, -2] };
    const lossSlopes = Object.fromEntries(Object.entries(cands).map(([k, v]) => [k, tidy(L.dot(lossG, unit(v)))]));
    const lossNorm = L.norm(lossG);

    return {
      p0, step, h0, dEast, dNorth, g0, g0Num: gradNum(hill, p0), toSummit, angleToSummit, eastPoint, eastGrad: hillGrad(...eastPoint),
      exP, exG, exGNum: gradNum(ex, exP), exNorm, dirs, exSlopes, exVal: ex(...exP),
      s1P, s1dx, s1dy, s1Num: gradNum(s1, s1P), s2P, s2G, s2Num: gradNum(s2, s2P),
      s3G, s3U, s3Slope, s3UNorm: L.norm(s3U),
      s4G, s4Norm, s4Angle, s4Flat, slopeAt,
      lossG, cands, lossSlopes, lossNorm,
    };
  },

  claims: [
    c => c.h0 === 22 && c.g0[0] === -4 && c.g0[1] === -8,
    c => Math.abs(c.g0Num[0] + 4) < 1e-6 && Math.abs(c.g0Num[1] + 8) < 1e-6,
    c => Math.abs(c.dEast + 0.41) < 1e-9 && Math.abs(c.dNorth + 0.84) < 1e-9,
    c => c.angleToSummit > 30 && c.angleToSummit < 45,
    c => c.eastGrad[0] === 4 && c.eastGrad[1] === 0,
    c => c.exG[0] === 3 && c.exG[1] === 4 && c.exNorm === 5 && c.exVal === 3,
    c => Math.abs(c.exGNum[0] - 3) < 1e-6 && Math.abs(c.exGNum[1] - 4) < 1e-6,
    c => c.exSlopes.east === 3 && c.exSlopes.along === 5 && c.exSlopes.across === 0 && c.exSlopes.against === -5,
    c => c.s1dx === 8 && c.s1dy === 1 && Math.abs(c.s1Num[0] - 8) < 1e-6 && Math.abs(c.s1Num[1] - 1) < 1e-6,
    c => c.s2G[0] === 7 && c.s2G[1] === 6 && Math.abs(c.s2Num[0] - 7) < 1e-6 && Math.abs(c.s2Num[1] - 6) < 1e-6,
    c => c.s3Slope === 0.4 && Math.abs(c.s3UNorm - 1) < 1e-12,
    c => Math.abs(c.s4Angle - 45) < 1e-9 && c.s4Flat[0] === 135 && c.s4Flat[1] === 315 && Math.abs(c.slopeAt(135)) < 1e-9 && Math.abs(c.slopeAt(45) - c.s4Norm) < 1e-9,
    c => Math.abs(c.lossSlopes.up - c.lossNorm) < 1e-9 && Math.abs(c.lossSlopes.down + c.lossNorm) < 1e-9 && c.lossSlopes.across === 0 && c.lossSlopes.other < 0 && c.lossSlopes.other > c.lossSlopes.down,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A slope for every direction',
      body: c => md`
A hill has height $h(x, y) = 30 - x^2 - 4y^2$ at the map position $(x, y)$, where $x$ runs east and $y$ runs north. Its summit is at $(0, 0)$.

You stand at $${vec(c.p0)}$, at height ${c.h0}.

- A step of ${c.step} to the **east** changes your height by ${t(c.dEast)}.
- A step of ${c.step} to the **north** changes it by ${t(c.dNorth)}.

So the ground slopes differently depending on which way you face. On a curve there was one slope at each point. Here there is one for every direction.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Which way is steepest?',
      body: c => md`
On the hill $h(x, y) = 30 - x^2 - 4y^2$, with its summit at $(0, 0)$, you stand at $${vec(c.p0)}$.

In which direction does the ground rise **most steeply** from where you stand?`,
      options: [
        { text: 'At right angles to the contour line through your position, which is not straight towards the summit', correct: true, why: md`The steepest way up crosses the contour line squarely. On this hill, which is stretched along the east-west axis, that is not the direction of the summit.` },
        { text: 'Straight towards the summit', misconception: 'gradient-points-at-optimum', why: md`That holds on a perfectly round hill. This one is stretched, and the steepest climb from here turns away from the straight line to the top.` },
        { text: 'Along the contour line through your position', why: md`Along a contour line the height does not change at all, so that is the one direction with no slope.` },
      ],
      reveal: md`The figure next draws the steepest uphill direction at any point you choose.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The uphill arrow',
      body: c => md`
The curves are contour lines of the hill: each joins positions of equal height. The cross marks the summit.

The dashed arrow at the movable point shows the direction in which the ground rises most steeply. At $${vec(c.p0)}$, check it against your prediction: does it point at the summit? How does it meet the contour line?

Drag the point around and keep watching both.`,
      widget: c => ({
        type: 'contour',
        params: { probe: true,
          f: hill, grad: hillGrad, x: [-3, 3], y: [-2, 2], xLabel: 'x (east)', yLabel: 'y (north)',
          levels: [6, 10, 14, 18, 22, 26, 29], start: c.p0, lr: 0, steps: 0, snap: 0.25,
          showGradient: true, showLoss: false, marks: [{ x: 0, y: 0, label: 'summit' }],
          readout: (s, d) => `at (${num(d.x, 2)}, ${num(d.y, 2)}): height **${num(d.value, 2)}** · slope going east **${num(-2 * d.x, 2)}** · slope going north **${num(-8 * d.y, 2)}**`,
          out: (s, d) => ({ gx: d.grad[0], gy: d.grad[1] }),
        },
      }),
      goal: 'Find a position where the steepest way up is due east: the arrow points along the x axis, to the right.',
      done: (c, w) => Math.abs(w.gy) < 1e-9 && w.gx > 1e-9,
      solution: c => ({ start: c.eastPoint }),
      feedback: {
        right: (c, w) => md`
Here the slope going north is 0 and the slope going east is ${num(w.gx, 2)}, so all of the climb is eastward. That happens only on the east-west axis, west of the summit.

Everywhere else the arrow has both an east and a north part. It always crosses the contour line at a right angle, and at $${vec(c.p0)}$ it points about ${fmt(c.angleToSummit, 0)}° away from the straight line to the summit.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Partial derivatives',
      body: c => md`
The two slopes in the readout are **partial derivatives**. To get one, hold every input fixed except one and differentiate as in one dimension:

$$\frac{\partial h}{\partial x} = \lim_{t \to 0} \frac{h(x + t,\, y) - h(x, y)}{t}$$

and likewise for $y$. For the hill $h(x, y) = 30 - x^2 - 4y^2$:

- $\dfrac{\partial h}{\partial x} = -2x$, treating $y$ as a constant: the slope going east
- $\dfrac{\partial h}{\partial y} = -8y$, treating $x$ as a constant: the slope going north

At $${vec(c.p0)}$ these are ${t(c.g0[0])} and ${t(c.g0[1])}, which is why steps of ${c.step} east and north changed the height by about ${t(c.g0[0] * c.step)} and ${t(c.g0[1] * c.step)}.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The gradient',
      body: c => md`
The [[a:gradient]] collects the partial derivatives into one vector:

$$\qa{\nabla f} = \left( \frac{\partial f}{\partial x},\ \frac{\partial f}{\partial y} \right)$$

Convention: following the book, the gradient is a **row** vector ($1 \times n$), which is what lets the next lesson stack gradients into a Jacobian. Many other texts write it as a column, which is its transpose; the numbers are identical, and below we write it as a plain list of components.

It is the dashed arrow in the figure. For the hill at $${vec(c.p0)}$ it is $${vec(c.g0)}$.

The slope of $f$ in any direction, given by a unit vector $\qb{u}$, is the **directional derivative**, a dot product:

$$\qa{\nabla f} \cdot \qb{u} = |\qa{\nabla f}| \cos\theta$$

where $\theta$ is the angle between $\qb{u}$ and the gradient. Three consequences:

- The slope is largest when $\theta = 0$: the gradient points in the direction of steepest **increase**, and its length is that steepest slope.
- The slope is zero when $\qb{u}$ is at right angles to the gradient. That direction runs along the level curve, where $f$ does not change.
- Directly against the gradient the slope is $-|\qa{\nabla f}|$: the steepest way down.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`For $f(x, y) = x y^2 - x$, find the gradient at $${vec(c.exP)}$ and the slope of $f$ there in four directions.`,
      lines: [
        c => md`Hold $y$ fixed: $\dfrac{\partial f}{\partial x} = y^2 - 1$. At $${vec(c.exP)}$ this is $${c.exP[1]}^2 - 1 = ${c.exG[0]}$.`,
        c => md`Hold $x$ fixed: $\dfrac{\partial f}{\partial y} = 2xy$. At $${vec(c.exP)}$ this is $2 \cdot ${c.exP[0]} \cdot ${c.exP[1]} = ${c.exG[1]}$.`,
        c => md`So $\nabla f = ${vec(c.exG)}$, with length $\sqrt{${c.exG[0]}^2 + ${c.exG[1]}^2} = ${c.exNorm}$.`,
        c => md`Along $u = ${vec(c.dirs.east)}$: slope $${vec(c.exG)} \cdot ${vec(c.dirs.east)} = ${t(c.exSlopes.east)}$. Along $u = ${vec(c.dirs.along)}$, the direction of the gradient itself: $${c.exG[0]} \cdot ${c.dirs.along[0]} + ${c.exG[1]} \cdot ${c.dirs.along[1]} = ${t(c.exSlopes.along)}$, the largest slope there is.`,
        c => md`Along $u = ${vec(c.dirs.across)}$: $${c.exG[0]} \cdot ${c.dirs.across[0]} + ${c.exG[1]} \cdot ${par(c.dirs.across[1])} = ${t(c.exSlopes.across)}$. Along $u = ${vec(c.dirs.against)}$: $${t(c.exSlopes.against)}$.`,
      ],
      ask: c => md`Why is the slope along $${vec(c.dirs.across)}$ exactly zero?`,
      options: c => [
        { text: md`That direction is at right angles to the gradient, so it runs along the level curve through the point, where $f$ keeps the value ${c.exVal}`, correct: true, why: md`$${vec(c.exG)} \cdot ${vec(c.dirs.across)} = 0$ means the two are orthogonal. Moving along a level curve does not change $f$, so the slope in that direction has to vanish.` },
        { text: md`Because the point $${vec(c.exP)}$ is a flat spot of $f$`, why: md`A flat spot would have gradient $(0, 0)$ and zero slope in every direction. Here the slope is ${t(c.exSlopes.along)} along the gradient.` },
        { text: md`Because the direction has a negative component, which cancels the slope`, why: md`The sign of one component decides nothing by itself. $${vec(c.dirs.against)}$ has two negative components and a slope of ${t(c.exSlopes.against)}. What matters is the angle to the gradient.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'partial-x', support: true,
      title: 'One partial derivative',
      body: c => md`
A partial derivative with respect to $x$ treats $y$ as a constant number.

For $g(x, y) = 3x^2 + xy$, the term $3x^2$ gives $6x$, and the term $xy$ is "a constant times $x$".

What is $\dfrac{\partial g}{\partial x}$ at the point $${vec(c.s1P)}$?`,
      answer: c => ({ value: c.s1dx, tol: 0.01 }),
      hints: [md`The derivative of (a constant) $\cdot\, x$ with respect to $x$ is that constant. Here the constant is $y$.`, c => md`$\dfrac{\partial g}{\partial x} = 6x + y$. Put in $x = ${c.s1P[0]}$, $y = ${c.s1P[1]}$.`],
      feedback: {
        right: c => md`$\dfrac{\partial g}{\partial x} = 6x + y = 6 \cdot ${c.s1P[0]} + ${c.s1P[1]} = ${c.s1dx}$. The other partial derivative treats $x$ as the constant: $\dfrac{\partial g}{\partial y} = x = ${c.s1dy}$ here.`,
        wrong: c => md`With $y$ held fixed, $3x^2$ gives $6x$ and $xy$ gives $y$. So $\dfrac{\partial g}{\partial x} = 6x + y$, evaluated at $x = ${c.s1P[0]}$, $y = ${c.s1P[1]}$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'gradient-at-point',
      title: 'A gradient',
      body: c => md`Find the gradient of $f(x, y) = x^2 + 3xy$ at the point $${vec(c.s2P)}$.`,
      rows: [md`$\partial f / \partial x$`, md`$\partial f / \partial y$`],
      cols: c => [`at ${vec(c.s2P)}`],
      cells: c => c.s2G.map(v => [{ value: v }]),
      hints: [md`Differentiate with respect to one variable while treating the other as a constant.`, md`$\dfrac{\partial f}{\partial x} = 2x + 3y$ and $\dfrac{\partial f}{\partial y} = 3x$.`],
      feedback: {
        right: c => md`$\nabla f = (2x + 3y,\ 3x)$, which at $${vec(c.s2P)}$ is $${vec(c.s2G)}$. The gradient is a vector with one entry per input, and it changes from point to point.`,
        wrong: c => md`$\dfrac{\partial f}{\partial x} = 2x + 3y$ (the term $3xy$ is $3y$ times $x$) and $\dfrac{\partial f}{\partial y} = 3x$ (the term $x^2$ is a constant here). Evaluate both at $x = ${c.s2P[0]}$, $y = ${c.s2P[1]}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'directional-derivative',
      title: 'A slope in a chosen direction',
      body: c => md`
At some point the gradient of a function $f$ is $\nabla f = ${vec(c.s3G)}$.

What is the slope of $f$ at that point in the direction of the unit vector $u = ${vec(c.s3U)}$?`,
      answer: c => ({ value: c.s3Slope, tol: 0.005 }),
      hints: [md`The slope in the direction of a unit vector $u$ is the dot product $\nabla f \cdot u$.`, c => md`$${c.s3G[0]} \cdot ${c.s3U[0]} + ${par(c.s3G[1])} \cdot ${c.s3U[1]}$.`],
      feedback: {
        right: c => md`$\nabla f \cdot u = ${c.s3G[0]} \cdot ${c.s3U[0]} + ${par(c.s3G[1])} \cdot ${c.s3U[1]} = ${t(c.s3Slope)}$. The function rises in this direction, but slowly: the steepest slope available is $|\nabla f| = ${fmt(Math.hypot(...c.s3G), 2)}$.`,
        wrong: c => md`Take the dot product of the gradient with the direction: $${c.s3G[0]} \cdot ${c.s3U[0]} + ${par(c.s3G[1])} \cdot ${c.s3U[1]}$. No further scaling is needed because $u$ has length 1.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'flat-direction',
      title: 'Every direction at once',
      body: c => md`
At a point, the gradient of $f$ is $\nabla f = ${vec(c.s4G)}$. Picture standing at that point on a contour map and turning on the spot.

The figure plots the slope of $f$ against the direction you face, given as the angle from the $x$ axis. Each position along this curve is one direction on the map.

Drag the marker to a direction in which $f$ is momentarily **not changing**.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          handles: [{ id: 'theta', axis: 'x', value: 0, snap: 5, label: 'direction, as an angle from the x axis' }],
          height: 320, xTicks: [0, 45, 90, 135, 180, 225, 270, 315, 360], xTickFormat: v => `${v}°`,
          view: s => {
            const sl = c.slopeAt(s.theta), rad = (s.theta * Math.PI) / 180;
            return {
              x: [0, 360], y: [-3.5, 3.5], xLabel: 'direction you face (angle from the x axis)', yLabel: 'slope of f in that direction',
              curves: [{ fn: c.slopeAt, color: 1 }],
              hlines: [{ y: 0 }],
              vlines: [{ x: c.s4Angle, label: 'direction of ∇f', dash: true }],
              points: [{ x: s.theta, y: sl, color: 0 }],
              readout: `facing ${num(s.theta, 0)}°: $u$ = (${num(Math.cos(rad), 2)}, ${num(Math.sin(rad), 2)}) · slope $\\nabla f \\cdot u$ = **${num(Math.abs(sl) < 1e-9 ? 0 : sl, 2)}**`,
              out: { slope: sl },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.slope) < 1e-9 ? true : { ok: false, msg: `Facing ${w.theta}° the slope is ${num(w.slope, 2)}, not zero.` }),
      solution: c => ({ theta: c.s4Flat[0] }),
      hints: [md`The slope is $|\nabla f| \cos\theta$, where $\theta$ is the angle between your direction and the gradient. When is a cosine zero?`, c => md`The gradient $${vec(c.s4G)}$ points at ${t(c.s4Angle)}°. Turn a quarter turn from there.`],
      feedback: {
        right: (c, w) => md`
At ${w.theta}° you face at right angles to the gradient, which points at ${t(c.s4Angle)}°. That is the direction of the level curve, so $f$ does not change. The other flat direction is the opposite one (${c.s4Flat.join('° and ')}° are both a quarter turn from the gradient).

The curve is a cosine wave: it peaks at $|\nabla f| = ${fmt(c.s4Norm, 2)}$ facing along the gradient and reaches $-${fmt(c.s4Norm, 2)}$ facing against it.`,
        wrong: md`Look for where the curve crosses the horizontal line at zero.`,
      },
    },
    {
      kind: 'choice', phase: 'transfer', id: 'loss-fastest-decrease',
      title: 'Lowering a loss',
      body: c => md`
A model has two weights, $w_1$ and $w_2$. Its **loss** $L(w_1, w_2)$ measures how badly it fits the data, so smaller is better.

At the current weights the gradient of the loss is $\nabla L = ${vec(c.lossG)}$.

You may change the weights by one small step. In which direction should the step $(\Delta w_1, \Delta w_2)$ point to lower the loss as fast as possible?`,
      options: c => [
        { text: vec(c.cands.down), correct: true, why: md`This is $-\nabla L$. The slope of $L$ in this direction is $-|\nabla L| = ${fmt(c.lossSlopes.down, 2)}$ per unit of distance, the most negative slope available.` },
        { text: vec(c.cands.up), misconception: 'gradient-points-downhill', why: md`This is the gradient itself, which points **uphill**: the slope of $L$ in this direction is $+${fmt(c.lossSlopes.up, 2)}$, the fastest possible increase of the loss.` },
        { text: vec(c.cands.across), why: md`$${vec(c.lossG)} \cdot ${vec(c.cands.across)} = 0$: this direction is at right angles to the gradient, along a level curve of the loss. To first order the loss does not change.` },
        { text: vec(c.cands.other), why: md`The loss does go down this way, with slope ${fmt(c.lossSlopes.other, 2)} per unit of distance, but not as fast as directly against the gradient (${fmt(c.lossSlopes.down, 2)}). Flipping the sign of only one component is not the same as reversing the vector.` },
      ],
      hints: [md`The slope in a unit direction $u$ is $|\nabla L| \cos\theta$. Which angle $\theta$ makes it most negative?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-gradient',
      title: 'From memory',
      body: md`Without looking back: what is a partial derivative, what is the gradient, which way does it point relative to the level curves, and how do you get the slope in an arbitrary direction?`,
      model: md`
A partial derivative is the ordinary derivative with respect to one input while the others are held fixed. The gradient $\nabla f$ is the vector of all partial derivatives.

The gradient points in the direction of steepest increase (uphill), its length is the slope in that direction, and it is at right angles to the level curve through the point. The slope in the direction of a unit vector $u$ is the dot product $\nabla f \cdot u = |\nabla f| \cos\theta$, which is zero along the level curve and most negative directly against the gradient.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **partial derivative** is the slope along one input with the others held fixed.
- The **gradient** $\nabla f$ is the vector of partial derivatives. It has one entry per input and depends on the point.
- It points **uphill**, in the direction of steepest increase, and its length is that steepest slope. It need not point at the highest point.
- It is at right angles to the level curve through the point.
- The slope in a unit direction $u$ is $\nabla f \cdot u$. Against the gradient it is $-|\nabla f|$, the steepest descent.

Next: functions with several outputs, whose derivative is a matrix. Later, gradient descent uses $-\nabla f$ to minimise a loss step by step.`,
    },
  ],
};
