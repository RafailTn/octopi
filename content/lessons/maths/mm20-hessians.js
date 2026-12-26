import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const t = x => String(tidy(x));
const vec = v => `(${v.map(t).join(', ')})`;
const par = x => (x < 0 ? `(${t(x)})` : t(x));
const mat = M => `\\begin{pmatrix} ${M.map(r => r.map(t).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const signed = x => `${x > 0 ? '+' : ''}${num(Math.abs(x) < 1e-12 ? 0 : x, 2)}`;

// The surface used in the hook and the figure.
const surf = (x, y) => x ** 3 - 3 * x + y ** 3 - 3 * y;
const surfGrad = (x, y) => [3 * x * x - 3, 3 * y * y - 3];
const surfHess = (x, y) => [[6 * x, 0], [0, 6 * y]];
const probe = 0.25;
// How the height changes for a short step east, west, north and south.
const around = (x, y) => [surf(x + probe, y), surf(x - probe, y), surf(x, y + probe), surf(x, y - probe)].map(v => v - surf(x, y));

export default {
  id: 'mm20-hessians',
  title: 'Hessians and second-order approximation',
  track: 'maths',
  minutes: 15,
  question: 'At a point where the gradient is zero the surface is level. How do you tell whether you are at the bottom of a valley, on top of a hill, or on a pass between two hills?',
  summary: 'Compute the Hessian matrix of second partial derivatives, use it in the quadratic approximation of a function of several variables, and classify a stationary point as a minimum, maximum or saddle from the signs of the Hessian\'s eigenvalues.',
  prereqs: ['mm16-derivatives-taylor', 'mm17-gradients', 'mm11-determinant-trace', 'mm12-eigenvectors'],
  sources: [
    { book: 'mml', chapter: 5, section: '5.7' },
    { book: 'mml', chapter: 5, section: '5.8' },
  ],
  misconceptions: {
    'diagonal-decides-curvature': 'Judging a stationary point from the diagonal entries of the Hessian alone',
    'hessian-sign-flipped': 'Reading positive curvature as a maximum and negative curvature as a minimum',
  },

  setup({ E }) {
    const L = E.linalg;
    const hessNum = (f, p, e = 1e-4) => {
      const fx = (a, b) => f(p[0] + a * e, p[1] + b * e);
      const xx = (fx(1, 0) - 2 * fx(0, 0) + fx(-1, 0)) / (e * e), yy = (fx(0, 1) - 2 * fx(0, 0) + fx(0, -1)) / (e * e);
      const xy = (fx(1, 1) - fx(1, -1) - fx(-1, 1) + fx(-1, -1)) / (4 * e * e);
      return [[xx, xy], [xy, yy]];
    };
    const gradNum = (f, p, e = 1e-6) => [(f(p[0] + e, p[1]) - f(p[0] - e, p[1])) / (2 * e), (f(p[0], p[1] + e) - f(p[0], p[1] - e)) / (2 * e)];
    const close = (A, B, tol = 1e-4) => A.every((r, i) => r.every((v, j) => Math.abs(v - B[i][j]) < tol));
    const eig = H => L.eigSym(H).values.map(tidy);
    const kind = H => { const [a, b] = eig(H); return b > 0 ? 'minimum' : a < 0 ? 'maximum' : a > 0 && b < 0 ? 'saddle' : 'undecided'; };
    const quadTerm = (H, h) => L.dot(h, L.matvec(H, h)) / 2;

    // The four stationary points of the surface.
    const pts = [[1, 1], [-1, -1], [1, -1], [-1, 1]].map(p => ({ p, value: surf(...p), grad: surfGrad(...p), H: surfHess(...p), eig: eig(surfHess(...p)), kind: kind(surfHess(...p)), around: around(...p) }));
    const saddle = pts[2];
    const start = [0.25, -0.25];
    const surfHessOk = close(surfHess(0.5, -1.5), hessNum(surf, [0.5, -1.5]), 1e-3);

    // Worked example: x^2 + 4xy + y^2 at the origin.
    const ex = (x, y) => x * x + 4 * x * y + y * y;
    const exH = [[2, 4], [4, 2]];
    const exEig = eig(exH);
    const exAlong = tidy(ex(1, 1)), exAcross = tidy(ex(1, -1));

    // Supported practice: the Hessian of x^3 + x y^2 at (1, 2).
    const s1 = (x, y) => x ** 3 + x * y * y, s1P = [1, 2];
    const s1H = [[6 * s1P[0], 2 * s1P[1]], [2 * s1P[1], 2 * s1P[0]]];

    // Practice: eigenvalues decide.
    const s2H = [[3, 2], [2, 3]], s2Eig = eig(s2H);
    const s3H = [[-3, 1], [1, -3]], s3Eig = eig(s3H);

    // Practice: a quadratic approximation, from x^2 y + y^2 at (1, 1).
    const s4 = (x, y) => x * x * y + y * y, s4P = [1, 1], s4h = [0.1, 0.2];
    const s4f = s4(...s4P), s4g = [2 * s4P[0] * s4P[1], s4P[0] ** 2 + 2 * s4P[1]], s4H = [[2 * s4P[1], 2 * s4P[0]], [2 * s4P[0], 2]];
    const s4lin = tidy(L.dot(s4g, s4h)), s4quad = tidy(quadTerm(s4H, s4h));
    const s4approx1 = tidy(s4f + s4lin), s4approx2 = tidy(s4f + s4lin + s4quad);
    const s4true = s4(s4P[0] + s4h[0], s4P[1] + s4h[1]);

    // Transfer: a fitting routine stopped at a saddle.
    const trH = [[2, 3], [3, 2]], trh = [0.1, -0.1];
    const trChange = tidy(quadTerm(trH, trh)), trEig = eig(trH);
    const trOther = tidy(quadTerm(trH, [0.1, 0.1]));

    return {
      pts, saddle, start, startGrad: surfGrad(...start), surfHessOk,
      exH, exEig, exTr: L.trace(exH), exDet: tidy(L.det(exH)), exAlong, exAcross, exGrad0: gradNum(ex, [0, 0]), exHok: close(exH, hessNum(ex, [0, 0])),
      s1P, s1H, s1ok: close(s1H, hessNum(s1, s1P), 1e-3),
      s2H, s2Eig, s2Tr: L.trace(s2H), s2Det: tidy(L.det(s2H)), s2Kind: kind(s2H),
      s3H, s3Eig, s3Tr: L.trace(s3H), s3Det: tidy(L.det(s3H)), s3Kind: kind(s3H),
      s4P, s4h, s4f, s4g, s4H, s4lin, s4quad, s4approx1, s4approx2, s4true,
      s4gOk: gradNum(s4, s4P).every((v, i) => Math.abs(v - s4g[i]) < 1e-5), s4Hok: close(s4H, hessNum(s4, s4P), 1e-3),
      trH, trh, trChange, trEig, trOther, trKind: kind(trH), trHh: L.matvec(trH, trh).map(tidy), s4Hh: L.matvec(s4H, s4h).map(tidy),
    };
  },

  claims: [
    c => c.pts.every(q => q.grad[0] === 0 && q.grad[1] === 0) && c.surfHessOk,
    c => c.pts[0].value === -4 && c.pts[1].value === 4 && c.pts[2].value === 0 && c.pts[3].value === 0,
    c => c.pts[0].kind === 'minimum' && c.pts[1].kind === 'maximum' && c.pts[2].kind === 'saddle' && c.pts[3].kind === 'saddle',
    c => c.pts[0].around.every(v => v > 0) && c.pts[1].around.every(v => v < 0),
    c => c.saddle.around[0] > 0 && c.saddle.around[1] > 0 && c.saddle.around[2] < 0 && c.saddle.around[3] < 0 && c.saddle.eig[0] === 6 && c.saddle.eig[1] === -6,
    c => Math.hypot(...c.startGrad) > 1,
    c => c.exEig[0] === 6 && c.exEig[1] === -2 && c.exTr === 4 && c.exDet === -12 && c.exAlong === 6 && c.exAcross === -2,
    c => c.exHok && Math.abs(c.exGrad0[0]) < 1e-9 && Math.abs(c.exGrad0[1]) < 1e-9,
    c => c.s1ok && c.s1H[0][0] === 6 && c.s1H[0][1] === 4 && c.s1H[1][0] === 4 && c.s1H[1][1] === 2,
    c => c.s2Eig[0] === 5 && c.s2Eig[1] === 1 && c.s2Tr === 6 && c.s2Det === 5 && c.s2Kind === 'minimum',
    c => c.s3Eig[0] === -2 && c.s3Eig[1] === -4 && c.s3Tr === -6 && c.s3Det === 8 && c.s3Kind === 'maximum',
    c => c.s4gOk && c.s4Hok && c.s4f === 2 && c.s4lin === 0.8 && c.s4quad === 0.09 && c.s4approx1 === 2.8 && c.s4approx2 === 2.89,
    c => Math.abs(c.s4approx2 - c.s4true) < 0.003 && Math.abs(c.s4approx1 - c.s4true) > 0.09,
    c => c.trChange === -0.01 && c.trEig[0] === 5 && c.trEig[1] === -1 && c.trKind === 'saddle' && c.trOther === 0.05,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Four level spots',
      body: c => md`
Take the surface

$$f(x, y) = x^3 - 3x + y^3 - 3y$$

Its gradient is $\nabla f = (3x^2 - 3,\ 3y^2 - 3)$, which is zero exactly when $x = \pm 1$ and $y = \pm 1$. So there are four points where the surface is level:

- $${vec(c.pts[0].p)}$, where $f = ${c.pts[0].value}$
- $${vec(c.pts[1].p)}$, where $f = ${c.pts[1].value}$
- $${vec(c.pts[2].p)}$ and $${vec(c.pts[3].p)}$, where $f = ${c.pts[2].value}$

A point with zero gradient is called a **stationary point**. To first order, nothing changes when you step away from it in any direction.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What kind of level spot?',
      body: c => md`
The surface $f(x, y) = x^3 - 3x + y^3 - 3y$ has zero gradient at $${vec(c.saddle.p)}$, where $f = ${c.saddle.value}$.

What do you expect that point to be?`,
      options: [
        { text: 'Neither a lowest nor a highest point: the surface rises in some directions and falls in others', correct: true, why: md`A level spot can be a pass between two hills: up along one line, down along another. The gradient cannot tell these cases apart, because it is zero in all of them.` },
        { text: 'A lowest point nearby (a minimum): that is what zero gradient means', misconception: 'stationary-is-minimum', why: md`Zero gradient says the surface is level there, nothing more. The top of a hill is level too, and so is a pass.` },
        { text: 'Either a minimum or a maximum; there is no third possibility', misconception: 'stationary-is-minimum', why: md`There is a third: the surface can curve up along one direction and down along another.` },
      ],
      reveal: md`In the figure next you can probe the surface around each of the four level spots.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Probe the level spots',
      body: md`
Contour lines of $f(x, y) = x^3 - 3x + y^3 - 3y$. The dashed arrow is the gradient at the movable point; it disappears where the gradient is zero.

The readout reports how $f$ changes for a short step east, west, north and south of the point. Visit the level spots and compare them.`,
      widget: c => ({
        type: 'contour',
        params: { probe: true,
          f: surf, grad: surfGrad, x: [-2, 2], y: [-2, 2],
          levels: [-3.5, -3, -2, -1, 0, 1, 2, 3, 3.5], start: c.start, lr: 0, steps: 0, snap: 0.25,
          showGradient: true, showLoss: false,
          readout: (s, d) => {
            const a = around(d.x, d.y), flat = d.gradNorm < 1e-9;
            return `at (${num(d.x, 2)}, ${num(d.y, 2)}): $f$ = **${num(d.value, 2)}** · ${flat ? '**gradient zero**' : `gradient (${num(3 * d.x * d.x - 3, 2)}, ${num(3 * d.y * d.y - 3, 2)})`} · a step of ${probe} changes $f$ by: east **${signed(a[0])}**, west **${signed(a[1])}**, north **${signed(a[2])}**, south **${signed(a[3])}**`;
          },
          out: (s, d) => { const a = around(d.x, d.y); return { up: a.filter(v => v > 1e-12).length, down: a.filter(v => v < -1e-12).length }; },
        },
      }),
      goal: 'Find a point where the gradient is zero and yet f rises in some directions and falls in others.',
      done: (c, w) => w.gradNorm < 1e-9 && w.up > 0 && w.down > 0,
      solution: c => ({ start: c.saddle.p }),
      feedback: {
        right: (c, w) => md`
At $(${num(w.x, 0)}, ${num(w.y, 0)})$ the gradient is zero, but $f$ goes up along one axis and down along the other. Such a point is a **saddle**. The contour line through it crosses itself.

The other level spots behave differently: at $${vec(c.pts[0].p)}$ every step raises $f$ (a minimum, ringed by closed contours), and at $${vec(c.pts[1].p)}$ every step lowers it (a maximum). The gradient is the same, zero, at all four. The difference lies in how the surface **curves**.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Second partial derivatives and the Hessian',
      body: c => md`
Curvature is measured by differentiating twice. For two inputs there are four **second partial derivatives**, collected in the **Hessian** matrix:

$$H = \begin{pmatrix} \frac{\partial^2 f}{\partial x^2} & \frac{\partial^2 f}{\partial x\,\partial y} \\[0.6em] \frac{\partial^2 f}{\partial y\,\partial x} & \frac{\partial^2 f}{\partial y^2} \end{pmatrix}$$

- The diagonal entries are the curvature along each axis: positive means the surface bends upwards along that axis, negative downwards.
- The off-diagonal entries say how the slope along one axis changes as you move along the other. For smooth functions the two are equal, so $H$ is **symmetric**.

For $f = x^3 - 3x + y^3 - 3y$ the first partial derivatives are $3x^2 - 3$ and $3y^2 - 3$, so $H = \begin{pmatrix} 6x & 0 \\ 0 & 6y \end{pmatrix}$. At the saddle $${vec(c.saddle.p)}$ this is $${mat(c.saddle.H)}$: bending up along $x$, down along $y$, as the readout showed.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The quadratic approximation',
      body: md`
With the Hessian, the tangent approximation gains a second-order term, just as a Taylor polynomial of order 2 does in one dimension:

$$f(p + h) \approx f(p) + \qa{\nabla f(p) \cdot h} + \qb{\tfrac{1}{2}\, h^\top H\, h}$$

The [[a:gradient term]] is the slope times the step. The [[b:Hessian term]] is the correction for curvature.

At a stationary point the [[a:gradient term]] vanishes, so the sign of $\qb{h^\top H h}$ decides whether $f$ goes up or down. For a step of length $s$ along an eigenvector of $H$ with eigenvalue $\lambda$, that term is $\lambda s^2$. Hence, at a stationary point:

- all eigenvalues **positive**: $f$ rises in every direction, a local **minimum**
- all eigenvalues **negative**: a local **maximum**
- eigenvalues of **both signs**: a **saddle**
- a zero eigenvalue and no mixed signs: this test cannot decide

For a 2×2 Hessian the eigenvalues multiply to the determinant and add up to the trace.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: md`Classify the stationary point of $g(x, y) = x^2 + 4xy + y^2$ at $(0, 0)$.`,
      lines: [
        md`Gradient: $\nabla g = (2x + 4y,\ 4x + 2y)$, which is $(0, 0)$ at the origin. So the origin is a stationary point.`,
        c => md`Second partial derivatives: differentiating $2x + 4y$ gives 2 (by $x$) and 4 (by $y$); differentiating $4x + 2y$ gives 4 and 2. So $H = ${mat(c.exH)}$.`,
        c => md`Trace ${c.exTr}, determinant $2 \cdot 2 - 4 \cdot 4 = ${c.exDet}$. The eigenvalues solve $\lambda^2 - ${c.exTr}\lambda - ${-c.exDet} = 0$: $\lambda = ${c.exEig[0]}$ and $\lambda = ${c.exEig[1]}$.`,
        md`One positive, one negative: the origin is a **saddle**.`,
        c => md`Check along the eigenvectors: $g(s, s) = ${c.exAlong}s^2$ rises along $(1, 1)$, while $g(s, -s) = ${c.exAcross}s^2$ falls along $(1, -1)$.`,
      ],
      ask: md`Both diagonal entries of $H$ are positive, so $g$ bends upwards along the $x$ axis and along the $y$ axis. Why is the origin still not a minimum?`,
      options: c => [
        { text: md`The diagonal describes only the two axis directions. The off-diagonal entries make $g$ bend downwards along $(1, -1)$, and the eigenvalues account for every direction`, correct: true, why: md`A minimum needs $h^\top H h > 0$ for every step $h$, not just for steps along the axes. Here $h = (1, -1)$ gives $2 - 8 + 2 = -4$. The eigenvalues ${c.exEig[0]} and ${c.exEig[1]} are the largest and smallest curvature over all directions.` },
        { text: md`It is a minimum: positive curvature along both axes is enough`, misconception: 'diagonal-decides-curvature', why: md`$g(1, -1) = 1 - 4 + 1 = -2$, which is below $g(0, 0) = 0$, so the origin cannot be a minimum. The axes are only two of infinitely many directions.` },
        { text: md`Because a positive second derivative means the surface bends downwards`, misconception: 'hessian-sign-flipped', why: md`Positive curvature bends upwards, like $x^2$. The surface does rise along both axes; the fall happens along the diagonal $(1, -1)$.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'hessian-entries', support: true,
      title: 'Fill in a Hessian',
      body: c => md`
For $f(x, y) = x^3 + x y^2$ the first partial derivatives are

$$\frac{\partial f}{\partial x} = 3x^2 + y^2, \qquad \frac{\partial f}{\partial y} = 2xy$$

Differentiate each of them once more, with respect to $x$ and with respect to $y$, and fill in the Hessian at the point $${vec(c.s1P)}$.`,
      rows: [md`from $\partial f/\partial x = 3x^2 + y^2$`, md`from $\partial f/\partial y = 2xy$`],
      cols: [md`differentiate by $x$`, md`differentiate by $y$`],
      cells: c => c.s1H.map(r => r.map(v => ({ value: v }))),
      hints: [md`Top row: $6x$ and $2y$. Bottom row: $2y$ and $2x$.`, c => md`Evaluate at $x = ${c.s1P[0]}$, $y = ${c.s1P[1]}$.`],
      feedback: {
        right: c => md`$H = \begin{pmatrix} 6x & 2y \\ 2y & 2x \end{pmatrix} = ${mat(c.s1H)}$ at $${vec(c.s1P)}$. The two off-diagonal entries agree, as they must for a smooth function: the order of differentiation does not matter.`,
        wrong: c => md`Differentiate $3x^2 + y^2$ by $x$ to get $6x$ and by $y$ to get $2y$. Differentiate $2xy$ by $x$ to get $2y$ and by $y$ to get $2x$. Then put in $x = ${c.s1P[0]}$, $y = ${c.s1P[1]}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'smaller-eigenvalue-hessian',
      title: 'The eigenvalue that decides',
      body: c => md`
At a stationary point of some function, the Hessian is

$$H = ${mat(c.s2H)}$$

What is its **smaller** eigenvalue?`,
      answer: c => ({ value: c.s2Eig[1], tol: 0.01 }),
      hints: [md`For a 2×2 matrix the eigenvalues add up to the trace and multiply to the determinant.`, c => md`Trace ${c.s2Tr}, determinant ${c.s2Det}: solve $\lambda^2 - ${c.s2Tr}\lambda + ${c.s2Det} = 0$.`],
      feedback: {
        right: c => md`Trace ${c.s2Tr} and determinant ${c.s2Det} give $(\lambda - ${c.s2Eig[0]})(\lambda - ${c.s2Eig[1]}) = 0$, so the eigenvalues are ${c.s2Eig[0]} and ${c.s2Eig[1]}. Even the smaller one is positive, so the function curves upwards in every direction: the stationary point is a local **${c.s2Kind}**.`,
        wrong: c => md`Use $\lambda^2 - \operatorname{tr}(H)\lambda + \det(H) = 0$ with trace ${c.s2Tr} and determinant $3 \cdot 3 - 2 \cdot 2 = ${c.s2Det}$, and take the smaller of the two solutions.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'classify-negative-definite',
      title: 'Classify',
      body: c => md`
A function has gradient $(0, 0)$ at a point, and its Hessian there is

$$H = ${mat(c.s3H)}$$

What kind of point is it?`,
      options: c => [
        { text: 'A local maximum', correct: true, why: md`Trace ${c.s3Tr} and determinant ${c.s3Det} give eigenvalues ${c.s3Eig[0]} and ${c.s3Eig[1]}. Both are negative, so the function curves downwards in every direction.` },
        { text: 'A local minimum', misconception: 'stationary-is-minimum', why: md`A minimum needs both eigenvalues positive. Here they are ${c.s3Eig[0]} and ${c.s3Eig[1]}: the function falls away in every direction.` },
        { text: 'A saddle, because the off-diagonal entries are positive while the diagonal is negative', misconception: 'diagonal-decides-curvature', why: md`The signs of individual entries do not decide. A saddle needs eigenvalues of both signs, which shows as a negative determinant. Here the determinant is ${c.s3Det}, positive, and the eigenvalues are ${c.s3Eig[0]} and ${c.s3Eig[1]}.` },
        { text: 'It cannot be decided from the Hessian', why: md`The test fails only when an eigenvalue is zero. Here both are non-zero and of the same sign.` },
      ],
      hints: [md`A positive determinant means the two eigenvalues share a sign. The trace then tells you which sign.`],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'quadratic-approximation-value',
      title: 'Second-order estimate',
      body: c => md`
At the point $p = ${vec(c.s4P)}$ a function has the value $f(p) = ${c.s4f}$, the gradient $\nabla f = ${vec(c.s4g)}$ and the Hessian

$$H = ${mat(c.s4H)}$$

Use the quadratic approximation to estimate $f(p + h)$ for the step $h = ${vec(c.s4h)}$.`,
      answer: c => ({ value: c.s4approx2, tol: 0.003 }),
      hints: [
        c => md`Gradient term: $${c.s4g[0]} \cdot ${c.s4h[0]} + ${c.s4g[1]} \cdot ${c.s4h[1]} = ${t(c.s4lin)}$.`,
        c => md`Hessian term: $Hh = ${vec(c.s4Hh)}$, then $h \cdot Hh = ${t(2 * c.s4quad)}$, and half of that is ${t(c.s4quad)}.`,
      ],
      feedback: {
        right: c => md`$f(p) + \nabla f \cdot h + \tfrac{1}{2} h^\top H h = ${c.s4f} + ${t(c.s4lin)} + ${t(c.s4quad)} = ${t(c.s4approx2)}$. This function is $x^2 y + y^2$, whose true value at $p + h$ is ${fmt(c.s4true, 3)}. The first-order estimate alone, ${t(c.s4approx1)}, misses by ${fmt(Math.abs(c.s4approx1 - c.s4true), 3)}; the curvature term removes almost all of that.`,
        wrong: c => md`Three terms: the value ${c.s4f}, the gradient term $\nabla f \cdot h = ${t(c.s4lin)}$, and the Hessian term $\tfrac{1}{2} h^\top H h$. For the last, compute $Hh$ first, dot it with $h$, and halve.`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'stopped-at-saddle',
      title: 'Has the fit finished?',
      body: c => md`
A routine that fits a model by lowering a loss $L(\theta_1, \theta_2)$ stops and reports: the gradient of the loss is $(0, 0)$ here. The Hessian of the loss at that point is

$$H = ${mat(c.trH)}$$

Use the quadratic approximation to predict the **change in the loss** if the parameters are moved by the small step $h = ${vec(c.trh)}$.`,
      answer: c => ({ value: c.trChange, tol: 0.001 }),
      hints: [
        md`The gradient is zero, so the change is $\tfrac{1}{2} h^\top H h$.`,
        c => md`$Hh = ${vec(c.trHh)}$. Dot that with $h$ and halve.`,
      ],
      feedback: {
        right: c => md`
$\tfrac{1}{2} h^\top H h = ${t(c.trChange)}$: the loss goes **down**. So this is not a minimum, even though the gradient is zero and both diagonal entries of $H$ are positive.

The eigenvalues of $H$ are ${c.trEig[0]} and ${c.trEig[1]}: a saddle. A step of the same size along $(0.1, 0.1)$ would raise the loss by ${t(c.trOther)}. A zero gradient is necessary for a minimum but does not certify one. The Hessian has to be checked as well.`,
        wrong: c => md`With zero gradient the predicted change is $\tfrac{1}{2} h^\top H h$. Compute $Hh$ for $h = ${vec(c.trh)}$, take the dot product with $h$, and halve. Mind the sign of the second component.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-hessian',
      title: 'From memory',
      body: md`Without looking back: what is the Hessian, what is the quadratic approximation of a function of several variables, and how do the Hessian's eigenvalues classify a point with zero gradient?`,
      model: md`
The Hessian $H$ is the symmetric matrix of second partial derivatives; it describes how the surface curves. The quadratic approximation is $f(p + h) \approx f(p) + \nabla f(p) \cdot h + \tfrac{1}{2} h^\top H h$.

At a stationary point the gradient term is zero, so the Hessian term decides. If all eigenvalues of $H$ are positive the point is a local minimum, if all are negative a local maximum, and if they have both signs it is a saddle. With a zero eigenvalue the test is inconclusive. A zero gradient alone never shows that a point is a minimum.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **stationary point** has zero gradient. It can be a minimum, a maximum or a saddle.
- The **Hessian** $H$ is the symmetric matrix of second partial derivatives. It measures curvature.
- Quadratic approximation: $f(p + h) \approx f(p) + \nabla f(p) \cdot h + \tfrac{1}{2} h^\top H h$.
- At a stationary point: all eigenvalues of $H$ positive means a local minimum, all negative a local maximum, mixed signs a saddle.
- The diagonal of $H$ covers only the axis directions. The eigenvalues cover all of them.

Next: the multivariate Gaussian. Later, the optimisation unit uses the gradient to search for minima and the Hessian to recognise them.`,
    },
  ],
};
