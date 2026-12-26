import { md, fmt } from '../../../app/runtime/md.js';

const r = x => String(Math.round(x * 1e4) / 1e4);
const vec = v => `(${v.map(r).join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(row => row.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;

// Angle between the two gradients, counting opposite directions as lined up.
const offLine = l => Math.min(l.angleDeg, 180 - l.angleDeg);
const TOL_DEG = 4;

// The pen: area x*y with 20 m of fence.
const area = (x, y) => x * y;
const areaGrad = (x, y) => [y, x];
// The circle practice: squared distance from (4, 4) on the circle x^2 + y^2 = 8.
const bowl = (x, y) => (x - 4) ** 2 + (y - 4) ** 2;
const bowlGrad = (x, y) => [2 * (x - 4), 2 * (y - 4)];

export default {
  id: 'mm24-lagrange',
  title: 'Constraints and Lagrange multipliers',
  track: 'maths',
  minutes: 14,
  question: 'The best point overall is not allowed: you must stay on a curve. How do you recognise the best point on the curve, and what would loosening the constraint be worth?',
  summary: 'Find a constrained optimum where the gradient of the objective lines up with the gradient of the constraint, solve the resulting equations, and read the multiplier as the price of the constraint.',
  prereqs: ['mm17-gradients', 'mm20-hessians', 'mm12-eigenvectors'],
  sources: [{ book: 'mml', chapter: 7, section: '7.2' }],
  misconceptions: {
    'lagrange-point-is-optimum': 'Taking every point that satisfies the Lagrange conditions for the constrained optimum that was asked for',
    'constrained-gradient-zero': 'Expecting the gradient of the objective to vanish at a constrained optimum',
  },

  setup({ E }) {
    const O = E.optim;
    // E.optim.lagrange2 uses L = f + lambda g; this lesson writes grad f = lambda grad g, so its lambda has the opposite sign.
    const solve = (f, g, start) => { const s = O.lagrange2(f, g, start); return { x: s.x, lambda: -s.lambda, value: s.value, converged: s.converged }; };

    // Fence: maximise the area x*y with perimeter 2x + 2y = P.
    const P = 20;
    const pen = solve(p => p[0] * p[1], p => 2 * p[0] + 2 * p[1] - P, [3, 6, -1]);
    const pen1 = solve(p => p[0] * p[1], p => 2 * p[0] + 2 * p[1] - (P + 1), [3, 6, -1]);
    const shapes = [[2, 8], [4, 6], [5, 5]].map(([x, y]) => ({ x, y, area: x * y }));
    const penStart = [2, 8];

    // Worked example: f = 3x + 4y on the circle x^2 + y^2 = 25.
    const lin = [3, 4], R2 = 25;
    const fl = p => lin[0] * p[0] + lin[1] * p[1], gc = p => p[0] ** 2 + p[1] ** 2 - R2;
    const exMax = solve(fl, gc, [2, 2, -0.4]), exMin = solve(fl, gc, [-2, -2, 0.4]);

    // Supported practice: nearest point of the line x + 2y = 5 to the origin.
    const lineC = 5;
    const fq = p => p[0] ** 2 + p[1] ** 2;
    const near = solve(fq, p => p[0] + 2 * p[1] - lineC, [0, 0, 0]);
    const lineC2 = 5.5;
    const near2 = solve(fq, p => p[0] + 2 * p[1] - lineC2, [0, 0, 0]);
    const estimate = near.value + near.lambda * (lineC2 - lineC);

    // Circle practice: two points where the gradients line up.
    const fb = p => bowl(p[0], p[1]), gb = p => p[0] ** 2 + p[1] ** 2 - 8;
    const cMin = solve(fb, gb, [1.5, 2.2, 1]), cMax = solve(fb, gb, [-1.5, -2.2, -3]);
    const circleStart = [2.8, -0.4];

    // Transfer: the largest value of w'Sw on the unit circle.
    const S = [[3, 1], [1, 3]];
    const eig = E.linalg.eigSym(S);
    const quad = w => E.linalg.dot(w, E.linalg.matvec(S, w));
    const top = solve(p => quad(p), p => p[0] ** 2 + p[1] ** 2 - 1, [0.6, 0.8, -3]);

    return {
      P, pen, pen1, gain: pen1.value - pen.value, shapes, penStart, lin, R2, exMax, exMin,
      lineC, near, lineC2, near2, estimate, cMin, cMax, circleStart, S, eig, top, quad,
    };
  },

  claims: [
    c => c.pen.converged && Math.abs(c.pen.x[0] - 5) < 1e-6 && Math.abs(c.pen.x[1] - 5) < 1e-6 && Math.abs(c.pen.value - 25) < 1e-6,
    c => Math.abs(c.pen.lambda - 2.5) < 1e-6,
    c => Math.abs(c.pen1.value - 27.5625) < 1e-6 && Math.abs(c.gain - 2.5625) < 1e-6,
    c => c.shapes[0].area === 16 && c.shapes[1].area === 24 && c.shapes[2].area === 25,
    c => c.exMax.converged && Math.abs(c.exMax.x[0] - 3) < 1e-6 && Math.abs(c.exMax.x[1] - 4) < 1e-6 && Math.abs(c.exMax.value - 25) < 1e-6 && Math.abs(c.exMax.lambda - 0.5) < 1e-6,
    c => c.exMin.converged && Math.abs(c.exMin.x[0] + 3) < 1e-6 && Math.abs(c.exMin.x[1] + 4) < 1e-6 && Math.abs(c.exMin.value + 25) < 1e-6 && Math.abs(c.exMin.lambda + 0.5) < 1e-6,
    c => c.near.converged && Math.abs(c.near.x[0] - 1) < 1e-6 && Math.abs(c.near.x[1] - 2) < 1e-6 && Math.abs(c.near.lambda - 2) < 1e-6 && Math.abs(c.near.value - 5) < 1e-6,
    c => Math.abs(c.estimate - 6) < 1e-6 && Math.abs(c.near2.value - 6.05) < 1e-6,
    c => c.cMin.converged && Math.abs(c.cMin.x[0] - 2) < 1e-6 && Math.abs(c.cMin.x[1] - 2) < 1e-6 && Math.abs(c.cMin.value - 8) < 1e-5 && Math.abs(c.cMin.lambda + 1) < 1e-6,
    c => c.cMax.converged && Math.abs(c.cMax.x[0] + 2) < 1e-6 && Math.abs(c.cMax.x[1] + 2) < 1e-6 && Math.abs(c.cMax.value - 72) < 1e-5 && Math.abs(c.cMax.lambda - 3) < 1e-6,
    c => Math.abs(c.eig.values[0] - 4) < 1e-9 && Math.abs(c.eig.values[1] - 2) < 1e-9,
    c => c.top.converged && Math.abs(c.top.value - 4) < 1e-6 && Math.abs(c.top.lambda - 4) < 1e-6,
    c => Math.abs(Math.abs(c.top.x[0]) - Math.SQRT1_2) < 1e-6 && Math.abs(c.top.x[0] - c.top.x[1]) < 1e-6,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Twenty metres of fence',
      body: c => md`
You have **${c.P} m of fence** for a rectangular pen, $x$ metres wide and $y$ metres deep, and you want the largest area.

- Objective: the area $f(x, y) = xy$.
- Constraint: the perimeter, $2x + 2y = ${c.P}$.

Without the constraint there is no best pen: make it bigger. With it, you may only choose among the points of one line. A ${c.shapes[0].x} by ${c.shapes[0].y} pen encloses ${c.shapes[0].area} m², a ${c.shapes[1].x} by ${c.shapes[1].y} pen ${c.shapes[1].area} m².

This is a **constrained optimisation** problem: the best value of one function among the points where another function is held fixed.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What the best point looks like',
      body: md`
Picture the level curves of the area $f(x, y) = xy$ (each curve joins the pens of equal area) and, drawn over them, the straight line of pens that use exactly 20 m of fence.

At the point of the line with the **largest** area, how does the line meet the level curve that passes through that point?`,
      options: [
        { text: 'It crosses the level curve', why: md`If the line crossed it, one side of the crossing would have higher area and you could slide along the line to get there. So a crossing point is never the best.` },
        { text: 'It touches the level curve without crossing it', correct: true, why: md`At the best point the line cannot enter the region of higher area, so it only grazes the curve.` },
        { text: 'It meets the level curve at a right angle', why: md`At a right angle the area would change as fast as possible along the line: the opposite of a best point.` },
      ],
      reveal: md`Next you will slide along the constraint and watch two gradients.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Slide along the fence line',
      body: md`
The thin curves are level curves of the area. The thick line is the constraint $2x + 2y = 20$: every pen that uses 20 m of fence.

The point slides along the constraint. Two arrows are drawn at it: $\nabla f$, the direction in which the area grows fastest, and $\nabla g$ (dashed), which is perpendicular to the constraint line.

Drag the point and watch the area $f$ in the readout and the angle between the arrows.`,
      widget: c => ({
        type: 'contour',
        params: {
          f: area, grad: areaGrad, x: [0, 10], y: [0, 10], xLabel: 'width x (m)', yLabel: 'depth y (m)', levels: [4, 9, 16, 25, 36, 49, 64],
          constraint: { g: (x, y) => 2 * x + 2 * y - c.P, grad: () => [2, 2], label: ' ', start: c.penStart },
          showLagrange: true,
        },
      }),
      goal: 'Slide the point until the two arrows line up (an angle of a few degrees or less).',
      done: (c, w) => offLine(w.lagrange) < TOL_DEG - 1,
      solution: c => ({ c: [c.pen.x[0], c.pen.x[1]] }),
      feedback: {
        right: (c, w) => md`
The arrows line up at the square pen, ${fmt(c.pen.x[0], 0)} by ${fmt(c.pen.x[1], 0)}, and that is also where the area is largest: **${fmt(c.pen.value, 0)} m²**. There the constraint line touches the level curve $xy = ${fmt(c.pen.value, 0)}$ without crossing it.

Anywhere else, $\nabla f$ leans to one side of $\nabla g$. That lean is a component of $\nabla f$ **along** the line, and sliding that way increases the area.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Parallel gradients',
      body: c => md`
Write the constraint as $\qb{g(x, y)} = 0$, here $\qb{g} = 2x + 2y - ${c.P}$. A gradient is perpendicular to its own level curve, so "the constraint touches a level curve of $f$" means the two gradients lie on one line:

$$\qa{\nabla f} = \lambda\,\qb{\nabla g}, \qquad \qb{g(x, y)} = 0$$

The number $\lambda$ is the **Lagrange multiplier**. In the figure, [[a:the solid arrow]] is $\qa{\nabla f}$, [[b:the dashed arrow]] is $\qb{\nabla g}$, and $\lambda$ is the factor between them. (The arrows are drawn at fixed lengths; read $\lambda$ in the readout.)

For the pen: $\qa{\nabla f} = (y, x)$ and $\qb{\nabla g} = (2, 2)$, so $y = 2\lambda$ and $x = 2\lambda$. With $2x + 2y = ${c.P}$ that gives $x = y = ${fmt(c.pen.x[0], 0)}$ and $\lambda = ${r(c.pen.lambda)}$.

The same equations come from one function, the **Lagrangian** $L(x, y, \lambda) = f - \lambda g$, by setting its three partial derivatives to zero. (Some books write $f + \lambda g$, which only flips the sign of $\lambda$.)`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The multiplier is a price',
      body: c => md`
The value $\lambda = ${r(c.pen.lambda)}$ is not a by-product. Give yourself one more metre of fence, ${c.P + 1} m in all. The best pen is then ${r(c.pen1.x[0])} by ${r(c.pen1.x[1])} with area ${r(c.pen1.value)} m²: a gain of **${r(c.gain)} m²**, close to $\lambda$.

That is general. If the constraint is $g(x, y) = c$ and you loosen the level $c$ a little, the best achievable value of $f$ changes at the rate

$$\frac{d f_{\text{best}}}{d c} = \lambda$$

So the multiplier is the **price of the constraint**: how much of the objective one more unit of the constrained quantity buys. Here, ${r(c.pen.lambda)} m² of area per metre of fence. It is a rate, exact for a tiny change and approximate for a whole metre.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Find the largest value of $f(x, y) = ${c.lin[0]}x + ${c.lin[1]}y$ on the circle $x^2 + y^2 = ${c.R2}$.`,
      lines: [
        c => md`Gradients: $\nabla f = (${c.lin[0]}, ${c.lin[1]})$ and, with $g = x^2 + y^2 - ${c.R2}$, $\nabla g = (2x, 2y)$.`,
        c => md`Parallel gradients: $${c.lin[0]} = 2\lambda x$ and $${c.lin[1]} = 2\lambda y$, so $x = \dfrac{${c.lin[0]}}{2\lambda}$ and $y = \dfrac{${c.lin[1]}}{2\lambda}$.`,
        c => md`Put these into the constraint: $\dfrac{${c.lin[0] ** 2} + ${c.lin[1] ** 2}}{4\lambda^2} = ${c.R2}$, so $\lambda^2 = \tfrac{1}{4}$ and $\lambda = ${r(c.exMax.lambda)}$ or $\lambda = ${r(c.exMin.lambda)}$.`,
        c => md`$\lambda = ${r(c.exMax.lambda)}$ gives the point $${vec(c.exMax.x)}$ with $f = ${r(c.exMax.value)}$. $\lambda = ${r(c.exMin.lambda)}$ gives $${vec(c.exMin.x)}$ with $f = ${r(c.exMin.value)}$.`,
        c => md`Compare the candidates: the largest value on the circle is $${r(c.exMax.value)}$, at $${vec(c.exMax.x)}$. The other point is the smallest.`,
      ],
      ask: md`The conditions produced two points, and the last line had to compare them. Why can the conditions not tell the maximum from the minimum by themselves?`,
      options: [
        { text: 'Parallel gradients say only that f stops changing, to first order, as you move along the constraint. That holds at a highest point and at a lowest point alike', correct: true, why: md`The conditions find the stationary points of $f$ **along the curve**. Like a zero derivative in one variable, that picks out candidates. You still have to compare their values, or check the curvature.` },
        { text: 'There was an algebra slip: a correct solution gives one point', misconception: 'lagrange-point-is-optimum', why: md`Both points satisfy every equation. A closed curve always has a highest and a lowest point of $f$, and both must show up.` },
        { text: 'The sign of λ decides: positive means maximum', misconception: 'slip', why: md`The sign of $\lambda$ depends on how $g$ is written. Replace $g$ by $-g$ and every $\lambda$ changes sign while the points stay the same.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'nearest-point-on-line', support: true,
      title: 'Nearest point on a line',
      body: c => md`
Minimise $f(x, y) = x^2 + y^2$ (the squared distance from the origin) on the line $x + 2y = ${c.lineC}$.

With $g = x + 2y - ${c.lineC}$ the conditions $\nabla f = \lambda \nabla g$ and $g = 0$ read

$$\begin{gathered} 2x = \lambda \\ 2y = 2\lambda \\ x + 2y = ${c.lineC} \end{gathered}$$

Solve them.`,
      rows: ['$x$', '$y$', '$\\lambda$'],
      cols: ['value'],
      cells: c => [c.near.x[0], c.near.x[1], c.near.lambda].map(v => [{ value: Math.round(v * 1e6) / 1e6, tol: 0.01 }]),
      hints: [md`The first two equations give $x = \lambda/2$ and $y = \lambda$, so $y = 2x$.`, c => md`Substitute $y = 2x$ into $x + 2y = ${c.lineC}$: $5x = ${c.lineC}$.`],
      feedback: {
        right: c => md`$y = 2x$ and $x + 2y = ${c.lineC}$ give $x = ${r(c.near.x[0])}$, $y = ${r(c.near.x[1])}$, and then $\lambda = 2x = ${r(c.near.lambda)}$. The point $${vec(c.near.x)}$ is where a circle around the origin just touches the line; its squared distance is ${r(c.near.value)}.`,
        wrong: c => md`From the first two equations $x = \lambda/2$ and $y = \lambda$. Put both into $x + 2y = ${c.lineC}$ to get $\lambda/2 + 2\lambda = ${c.lineC}$, and solve for $\lambda$ first.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'circle-constrained-minimum',
      title: 'Two places where the arrows line up',
      body: md`
Now the objective is $f(x, y) = (x - 4)^2 + (y - 4)^2$, the squared distance from the marked point, and the constraint is the circle $x^2 + y^2 = 8$.

Slide the point to the **constrained minimum**: the point of the circle where $f$ is smallest.`,
      widget: c => ({
        type: 'contour',
        params: {
          f: bowl, grad: bowlGrad, x: [-4, 5.5], y: [-4, 5.5], levels: [2, 8, 18, 32, 50, 72, 98],
          constraint: { g: (x, y) => x * x + y * y - 8, grad: (x, y) => [2 * x, 2 * y], label: 'x² + y² = 8', start: c.circleStart },
          showLagrange: true,
          marks: [{ x: 4, y: 4, label: 'f = 0 here' }],
        },
      }),
      check: (c, w) => {
        const l = w.lagrange;
        if (offLine(l) >= TOL_DEG) return { ok: false, msg: `The arrows are ${fmt(offLine(l), 0)}° away from lining up, so sliding along the circle still changes f. Keep going.` };
        if (l.value > (c.cMin.value + c.cMax.value) / 2) return { ok: false, msg: `The arrows do line up here, but f = ${fmt(l.value, 0)} is the largest value on the circle. Lined-up gradients mark candidates. Find the other one and compare.` };
        return true;
      },
      solution: c => ({ c: [c.cMin.x[0], c.cMin.x[1]] }),
      hints: [md`Slide until $\nabla f$ and $\nabla g$ lie on one line. They may point the same way or opposite ways.`, md`There are two such points on this circle. Read $f$ in the readout at each.`],
      feedback: {
        right: c => md`At $${vec(c.cMin.x.map(v => Math.round(v * 1e6) / 1e6))}$ the gradients lie on one line and $f = ${r(Math.round(c.cMin.value * 1e6) / 1e6)}$, the smallest value on the circle. They also line up at the opposite point $${vec(c.cMax.x.map(v => Math.round(v * 1e6) / 1e6))}$, where $f = ${r(Math.round(c.cMax.value * 1e6) / 1e6)}$ is the largest. Here $\nabla f$ points opposite to $\nabla g$, so $\lambda = ${r(Math.round(c.cMin.lambda * 1e6) / 1e6)}$ is negative. Note that $\nabla f$ is not zero at the constrained minimum: the unconstrained minimum, at the marked point, is off the circle.`,
        wrong: md`Watch the angle in the readout while you drag.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'price-estimate',
      title: 'Use the price',
      body: c => md`
On the line $x + 2y = ${c.lineC}$ the smallest value of $f(x, y) = x^2 + y^2$ is ${r(c.near.value)}, and the Lagrange multiplier there is $\lambda = ${r(c.near.lambda)}$ (with the constraint written as $g = x + 2y$ held at the level ${c.lineC}).

The line is moved to $x + 2y = ${c.lineC2}$. Without solving again, estimate the new smallest value of $f$.`,
      answer: c => ({ value: c.estimate, tol: 0.08 }),
      hints: [md`The multiplier is the rate at which the best value changes as the level of the constraint changes.`, c => md`The level went up by ${r(c.lineC2 - c.lineC)}. Multiply by $\lambda$ and add to ${r(c.near.value)}.`],
      feedback: {
        right: c => md`The level rises by ${r(c.lineC2 - c.lineC)} and each unit costs $\lambda = ${r(c.near.lambda)}$, so the estimate is $${r(c.near.value)} + ${r(c.near.lambda)} \times ${r(c.lineC2 - c.lineC)} = ${r(c.estimate)}$. Solving again gives exactly ${r(Math.round(c.near2.value * 1e6) / 1e6)}: the multiplier is a rate, so the estimate is slightly off for a change this large.`,
        wrong: c => md`Change in the best value ≈ $\lambda$ × change in the level: $${r(c.near.lambda)} \times ${r(c.lineC2 - c.lineC)}$. Add that to ${r(c.near.value)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'gradient-not-zero',
      title: 'A tempting shortcut',
      body: md`
The task: minimise $f(x, y) = (x - 4)^2 + (y - 4)^2$ subject to $x^2 + y^2 = 8$.

A colleague sets $\nabla f = 0$, gets the point $(4, 4)$ with $f = 0$, and reports it as the answer. What is wrong?`,
      options: [
        { text: 'The point (4, 4) is not on the circle. At a constrained minimum the gradient of f is usually not zero: it only has no component along the constraint', correct: true, why: md`$4^2 + 4^2 = 32$, not 8. On the circle the best point is $(2, 2)$, where $\nabla f = (-4, -4)$ is far from zero but lies along $\nabla g$.` },
        { text: 'Nothing: a point with zero gradient and f = 0 cannot be beaten', misconception: 'constraint-ignored', why: md`It cannot be beaten among all points, but it is not among the allowed ones. The constraint decides which points compete.` },
        { text: 'They should have set the gradient of the constraint to zero instead', misconception: 'constrained-gradient-zero', why: md`Neither gradient is set to zero. The condition links them: $\nabla f = \lambda \nabla g$, together with the constraint itself.` },
      ],
      hints: [md`Check whether the reported point satisfies the constraint.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'quadratic-on-unit-circle',
      title: 'The same condition, a familiar equation',
      body: c => md`
For a direction $w = (w_1, w_2)$ of length 1 and the symmetric matrix

$$S = ${mat(c.S)}$$

consider $f(w) = w^\top S w$. When $S$ is a covariance matrix, $f(w)$ is the variance of the data along the direction $w$.

Maximise $f$ subject to $g(w) = w^\top w = 1$. The gradients are $\nabla f = 2Sw$ and $\nabla g = 2w$.

What is the largest value of $f$ on the unit circle?`,
      answer: c => ({ value: c.top.value, tol: 0.02 }),
      hints: [md`Write out $\nabla f = \lambda \nabla g$ and cancel the 2. You have met that equation before.`, md`It says $Sw = \lambda w$: $w$ is an eigenvector. Then $f(w) = w^\top (\lambda w) = \lambda$ because $w^\top w = 1$.`, md`So the candidates' values are the eigenvalues of $S$: they add up to the trace and multiply to the determinant.`],
      feedback: {
        right: c => md`$\nabla f = \lambda \nabla g$ reads $Sw = \lambda w$: every candidate is a unit **eigenvector** of $S$, and its value is $f(w) = \lambda w^\top w = \lambda$, its eigenvalue. The eigenvalues of $S$ are ${fmt(c.eig.values[0], 0)} and ${fmt(c.eig.values[1], 0)}, so the maximum is **${fmt(c.eig.values[0], 0)}**, reached along $(1, 1)/\sqrt{2}$, and ${fmt(c.eig.values[1], 0)} is the minimum. The direction of largest variance is the top eigenvector of the covariance matrix: the starting point of principal component analysis, later in this track.`,
        wrong: c => md`Cancel the 2 in $2Sw = \lambda\, 2w$ to get $Sw = \lambda w$. At such a $w$, $f = w^\top S w = \lambda\, w^\top w = \lambda$. So you need the larger eigenvalue of $S$: trace ${c.S[0][0] + c.S[1][1]}, determinant ${c.S[0][0] * c.S[1][1] - c.S[0][1] * c.S[1][0]}.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-lagrange',
      title: 'From memory',
      body: md`Without looking back: what condition holds at the best point of $f$ on a constraint curve $g = 0$, why, and what does the Lagrange multiplier tell you?`,
      model: md`
At a constrained optimum the constraint curve touches a level curve of $f$, so the gradients are parallel: $\nabla f = \lambda \nabla g$, together with $g = 0$. If $\nabla f$ had a component along the curve, sliding along the curve would still change $f$. These are the stationarity conditions of the Lagrangian $L = f - \lambda g$.

The conditions give candidates (maxima, minima or neither along the curve), which must be compared. The multiplier $\lambda$ is the rate at which the best value of $f$ changes when the constraint level is loosened: the price of the constraint.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: c => md`
- **Constrained optimisation**: the best value of $f$ among the points with $g = 0$. The gradient of $f$ need not vanish there.
- At the optimum the constraint touches a level curve of $f$, so $\nabla f = \lambda \nabla g$. Together with $g = 0$ these are the conditions to solve; they are the zero-derivative conditions of the **Lagrangian** $L = f - \lambda g$.
- Solutions are **candidates**. Compare their values: the pen gave one, the circle two.
- The **multiplier** $\lambda$ is the price of the constraint: ${r(c.pen.lambda)} m² of area per extra metre of fence.

A pointer ahead: with an inequality constraint such as $g \le 0$ the same picture holds, except that the multiplier has a fixed sign and is zero whenever the constraint is not touching. Choosing the multipliers instead of the point leads to the **dual problem**, in the next lesson and in the support vector machine.`,
    },
  ],
};
