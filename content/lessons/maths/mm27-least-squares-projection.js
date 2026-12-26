import { md, fmt, num } from '../../../app/runtime/md.js';

const nice = x => String(Number(Number(x).toFixed(2)) + 0);
const vec = v => `(${v.map(nice).join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.map(nice).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const col = v => `\\begin{pmatrix} ${v.map(nice).join(' \\\\ ')} \\end{pmatrix}`;

export default {
  id: 'mm27-least-squares-projection',
  title: 'Least squares as projection',
  track: 'maths',
  minutes: 15,
  question: 'A line cannot pass through every data point. In what exact sense is the least-squares line the closest it can get, and how do you compute it for any number of columns?',
  summary: 'Write a regression as a design matrix, see the fitted values as the projection of the data vector onto its column space, and solve the normal equations by hand.',
  prereqs: ['mm09-projections', 'mm26-mle-map', 'f11-correlation'],
  sources: [
    { book: 'mml', chapter: 9, section: '9.1' },
    { book: 'mml', chapter: 9, section: '9.2' },
    { book: 'mml', chapter: 9, section: '9.4' },
  ],
  misconceptions: {
    'linear-means-straight-line': 'Thinking linear regression can only fit straight lines, when "linear" refers to the parameters',
    'residuals-always-sum-zero': 'Assuming least-squares residuals sum to zero even when the model has no column of ones',
  },

  setup({ E }) {
    const L = E.linalg;
    const ones = n => Array.from({ length: n }, () => 1);
    const fit = (x, y) => {
      const Phi = x.map(v => [1, v]), Pt = L.transpose(Phi);
      const G = L.matmul(Pt, Phi), rhs = L.matvec(Pt, y), theta = L.solve(G, rhs);
      const fitted = L.matvec(Phi, theta), r = L.sub(y, fitted);
      return { Phi, G, rhs, theta, fitted, r, r1: L.dot(r, ones(x.length)), rx: L.dot(r, x) };
    };

    // One column: two measurements, a line through the origin.
    const a = [1, 2], b = [0, 5];
    const pr = L.project(b, [a]);
    const theta1 = L.dot(a, b) / L.dot(a, a), p = L.scale(a, theta1), e = L.sub(b, p);
    const bAlt = L.add(p, L.scale(e, -1));        // the mirror image of b in the line
    const badTheta = 1.5, badSse = L.norm(L.sub(b, L.scale(a, badTheta))) ** 2, bestSse = L.norm(e) ** 2;

    // Worked example.
    const ex = { x: [1, 2, 3], y: [2, 3, 7] };
    const exF = fit(ex.x, ex.y);
    const exP = L.matvec(L.projectionMatrix([ones(3), ex.x]), ex.y);
    const exMle = E.ml.mle.linear(exF.Phi, ex.y);

    // Practice: three points.
    const t3 = { x: [0, 1, 2], y: [1, 3, 2] };
    const t3F = fit(t3.x, t3.y);

    // Practice: one column in three dimensions.
    const o3 = { x: [1, 2, 2], y: [2, 5, 3] };
    const o3xy = L.dot(o3.x, o3.y), o3xx = L.dot(o3.x, o3.x), o3Theta = o3xy / o3xx, o3Proj = L.project(o3.y, [o3.x]).coords[0];

    // Interact: four points, two sliders.
    const d4 = { x: [0, 1, 2, 3], y: [1, 1, 4, 4] };
    const d4F = fit(d4.x, d4.y);
    const d4Start = { a: 2, b: 0.5 };
    const d4Res = (ia, sl) => d4.y.map((v, i) => v - ia - sl * d4.x[i]);

    // Transfer: a curve (simulated).
    const rng = new E.RNG('mm27-curve');
    const tt = [0, 1, 2, 3, 4, 5, 6, 7];
    const yy = tt.map(t => E.summary.round(1 + 2 * t - 0.2 * t * t + rng.normal(0, 0.6), 1));
    const PhiQ = E.ml.polyFeatures(tt, 2);
    const q = E.ml.mle.linear(PhiQ, yy);
    const qFit = L.matvec(PhiQ, q.theta), qRes = L.sub(yy, qFit);
    const colSq = tt.map(t => t * t);
    const qDot = L.dot(qRes, colSq), qDot1 = L.dot(qRes, ones(tt.length)), qDotT = L.dot(qRes, tt);
    const lineFit = fit(tt, yy);
    const sseLine = L.dot(lineFit.r, lineFit.r), sseQuad = L.dot(qRes, qRes);

    return {
      a, b, theta1, p, e, bAlt, ab: L.dot(a, b), aa: L.dot(a, a), ea: L.dot(e, a), e1: e[0] + e[1], badTheta, badSse, bestSse,
      ex, exF, exP, exMle, t3, t3F, o3, o3xy, o3xx, o3Theta, o3Proj, prCoef: pr.coords[0], prP: pr.p,
      d4, d4F, d4Start, d4Res, dot: L.dot,
      tt, yy, q, qFit, qRes, colSq, qDot, qDot1, qDotT, sseLine, sseQuad,
      quad: t => q.theta[0] + q.theta[1] * t + q.theta[2] * t * t,
    };
  },

  claims: [
    c => c.theta1 === 2 && c.p[0] === 2 && c.p[1] === 4 && c.e[0] === -2 && c.e[1] === 1,
    c => c.ea === 0 && c.e1 === -1 && c.ab === 10 && c.aa === 5,
    c => c.bAlt[0] === 4 && c.bAlt[1] === 3,
    c => c.badSse > c.bestSse && Math.abs(c.bestSse - 5) < 1e-12,
    c => c.exF.G[0][0] === 3 && c.exF.G[0][1] === 6 && c.exF.G[1][1] === 14 && c.exF.rhs[0] === 12 && c.exF.rhs[1] === 29,
    c => Math.abs(c.exF.theta[0] + 1) < 1e-9 && Math.abs(c.exF.theta[1] - 2.5) < 1e-9,
    c => Math.abs(c.exF.r1) < 1e-9 && Math.abs(c.exF.rx) < 1e-9,
    c => c.exP.every((v, i) => Math.abs(v - c.exF.fitted[i]) < 1e-9),
    c => c.exMle.theta.every((v, i) => Math.abs(v - c.exF.theta[i]) < 1e-9),
    c => c.t3F.G[0][0] === 3 && c.t3F.G[0][1] === 3 && c.t3F.G[1][1] === 5 && c.t3F.rhs[0] === 6 && c.t3F.rhs[1] === 7,
    c => Math.abs(c.t3F.theta[0] - 1.5) < 1e-9 && Math.abs(c.t3F.theta[1] - 0.5) < 1e-9,
    c => c.o3xy === 18 && c.o3xx === 9 && c.o3Theta === 2 && Math.abs(c.o3Proj - 2) < 1e-9,
    c => Math.abs(c.prCoef - 2) < 1e-9 && Math.abs(c.prP[0] - 2) < 1e-9 && Math.abs(c.prP[1] - 4) < 1e-9,
    c => Math.abs(c.d4F.theta[0] - 0.7) < 1e-9 && Math.abs(c.d4F.theta[1] - 1.2) < 1e-9,
    c => Math.abs(c.d4Res(c.d4Start.a, c.d4Start.b).reduce((s, v) => s + v, 0)) > 0.5,
    c => Math.abs(c.qDot) < 1e-8 && Math.abs(c.qDot1) < 1e-8 && Math.abs(c.qDotT) < 1e-8,
    c => c.sseQuad < c.sseLine && c.q.theta[2] < 0,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two points, one parameter',
      body: c => md`
You measure an output at two inputs: at $x = ${c.a[0]}$ you get $y = ${c.b[0]}$, at $x = ${c.a[1]}$ you get $y = ${c.b[1]}$.

The model is a line through the origin, $y = \theta x$, with one parameter. No $\theta$ fits both points: the first would need $\theta = ${c.b[0] / c.a[0]}$, the second $\theta = ${c.b[1] / c.a[1]}$.

Least squares picks the $\theta$ with the smallest sum of squared errors. Collect the two errors in one vector:

$$e = ${col(c.b)} - \theta ${col(c.a)}$$`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What is special about the best error?',
      body: c => md`
Inputs $x = ${vec(c.a)}$, outputs $y = ${vec(c.b)}$, model $y = \theta x$, error vector $e = y - \theta x$.

At the $\theta$ that makes the sum of squared errors smallest, what is true of $e$?`,
      options: c => [
        { text: 'e is perpendicular to the vector of inputs: e · x = 0', correct: true, why: md`The best error vector stands at a right angle to $x$. The figure will show why that has to be so.` },
        { text: 'The two errors cancel: they add up to zero', misconception: 'residuals-always-sum-zero', why: md`That holds only when the model contains a constant term. Here the best errors turn out to be $${vec(c.e)}$, which add to ${c.e1}.` },
        { text: 'The two errors have the same size', why: md`Least squares does not equalise errors. Here the best errors are $${vec(c.e)}$.` },
        { text: 'One of the two errors is zero: the line goes through one point', why: md`Passing through one point exactly would leave a large error at the other. Spreading the error costs less in squares.` },
      ],
      reveal: md`To see it, stop looking at the two points as points, and look at the two **vectors** $x$ and $y$.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The fit is a projection',
      body: c => md`
The figure uses the names from the lesson on projections: $a = ${vec(c.a)}$ is the vector of inputs and $b = ${vec(c.b)}$ is the vector of outputs.

Every choice of $\theta$ gives a vector of fitted values $\theta a$, a point on the line through $a$. The sum of squared errors is the squared distance from $b$ to that point. So the best fit is the point of the line **closest** to $b$: the projection $p$, drawn as the thick arrow. The dotted segment is the error $b - p$.

Other data can lead to the same fit. Drag $b$.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'project', range: 6, snap: 0.5, line: c.a,
          vectors: [{ id: 'b', value: c.b, label: 'b', draggable: true }, { id: 'a', value: c.a, label: 'a', draggable: false }],
          readout: (s, info) => {
            const q = info.projection;
            return `θ = **${num(q.coef, 2)}** · fitted values p = θ a = (${num(q.p[0], 2)}, ${num(q.p[1], 2)}) · error b − p = (${num(q.residual[0], 2)}, ${num(q.residual[1], 2)}) · sum of squared errors = **${num(q.residualNorm ** 2, 2)}**`;
          },
          out: s => ({ moved: Math.hypot(s.b[0] - c.b[0], s.b[1] - c.b[1]) }),
        },
      }),
      goal: c => `Move b to a different vector of outputs, off the line, that still gives θ = ${c.theta1}.`,
      done: (c, w) => Math.abs(w.projection.coef - c.theta1) < 1e-9 && w.projection.residualNorm > 0.4 && w.moved > 0.4,
      solution: c => ({ b: c.bAlt }),
      feedback: {
        right: c => md`
Every $b$ that gives $\theta = ${c.theta1}$ lies on one straight line: the line through $p = ${vec(c.p)}$ at a right angle to $a$. Moving $b$ along it changes the error and leaves the fit alone.

So the error of the best fit is always **orthogonal to $a$**. For the original data, $e = ${vec(c.e)}$ and $e \cdot a = (${c.e[0]})(${c.a[0]}) + (${c.e[1]})(${c.a[1]}) = ${c.ea}$. For comparison, $\theta = ${c.badTheta}$ gives a sum of squared errors of ${fmt(c.badSse, 2)}, against ${fmt(c.bestSse, 2)} at $\theta = ${c.theta1}$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'One column: the normal equation',
      body: c => md`
From here on, write the vector of outputs as $y$ and the vector of inputs as a column $\phi$ (they were $b$ and $a$ in the figure). The fitted values $\theta\phi$ are the [[d:projection]] of $y$ onto the line through $\phi$, and the [[e:residual]] $r = y - \theta\phi$ is orthogonal to $\phi$:

$$\phi^\top (y - \theta\,\phi) = 0 \quad\Longrightarrow\quad \theta = \frac{\phi^\top y}{\phi^\top \phi}$$

The first equation is the **normal equation** ("normal" meaning perpendicular). For the two points: $\phi^\top y = ${c.ab}$, $\phi^\top\phi = ${c.aa}$, so $\theta = ${c.theta1}$.

Nothing here used that there were two measurements. With $n$ measurements, $y$ and $\phi$ are arrows in $n$ dimensions and the same picture holds.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Several columns: the design matrix',
      body: c => md`
A line with an intercept, $y = \theta_0 + \theta_1 x$, has two columns: a column of ones and the column of inputs. Put them side by side in the **design matrix** $\Phi$, one row per measurement. For inputs $${vec(c.ex.x)}$:

$$\Phi\,\theta = ${mat(c.exF.Phi)} \begin{pmatrix} \theta_0 \\ \theta_1 \end{pmatrix}$$

The possible fitted vectors $\Phi\theta$ are all combinations of the columns: the **column space** of $\Phi$, a plane inside 3-dimensional space. The least-squares fit is the orthogonal projection of $y$ onto that plane, so the residual is orthogonal to **every** column:

$$\Phi^\top (y - \Phi\theta) = 0 \quad\Longrightarrow\quad \Phi^\top\Phi\,\theta = \Phi^\top y$$

These are the **normal equations**: as many equations as parameters. They have one solution when the columns of $\Phi$ are linearly independent.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Fit $y = \theta_0 + \theta_1 x$ by least squares to the three points with $x = ${vec(c.ex.x)}$ and $y = ${vec(c.ex.y)}$.`,
      lines: [
        c => md`Design matrix and data: $\Phi = ${mat(c.exF.Phi)}$, $y = ${col(c.ex.y)}$.`,
        c => md`$\Phi^\top\Phi = ${mat(c.exF.G)}$: its entries are the dot products of the columns with each other (ones with ones: ${c.exF.G[0][0]}; ones with $x$: ${c.exF.G[0][1]}; $x$ with $x$: ${c.exF.G[1][1]}).`,
        c => md`$\Phi^\top y = ${col(c.exF.rhs)}$: the dot products of each column with $y$.`,
        c => md`Normal equations: $${c.exF.G[0][0]}\theta_0 + ${c.exF.G[0][1]}\theta_1 = ${c.exF.rhs[0]}$ and $${c.exF.G[1][0]}\theta_0 + ${c.exF.G[1][1]}\theta_1 = ${c.exF.rhs[1]}$. Subtract twice the first from the second: $2\theta_1 = ${c.exF.rhs[1] - 2 * c.exF.rhs[0]}$, so $\theta_1 = ${nice(c.exF.theta[1])}$ and $\theta_0 = ${nice(c.exF.theta[0])}$.`,
        c => md`Fitted values $\Phi\theta = ${vec(c.exF.fitted)}$, residual $r = ${vec(c.exF.r)}$.`,
        c => md`Check: $r$ with the column of ones gives $${c.exF.r.map(nice).join(' + ').replace(/\+ -/g, '- ')} = ${fmt(Math.abs(c.exF.r1) < 1e-9 ? 0 : c.exF.r1, 2)}$; $r$ with the column $x$ gives ${fmt(Math.abs(c.exF.rx) < 1e-9 ? 0 : c.exF.rx, 2)} as well.`,
      ],
      ask: md`Why must the residual of the best fit be orthogonal to each column of $\Phi$?`,
      options: c => [
        { text: 'If the residual had a part along some column, adding a small multiple of that column to the fit would shorten the residual, so the fit would not have been the closest', correct: true, why: md`The fit can move freely within the column space. It is at the closest point only when no such move helps, which is when the residual has no component along any column.` },
        { text: 'Because the columns of Φ are orthogonal to each other', misconception: 'independent-is-orthogonal', why: md`They are not: here the column of ones and the column $x$ have dot product ${c.exF.G[0][1]}. The columns need to be independent, not orthogonal. It is the residual that is orthogonal to them.` },
        { text: 'Because least squares makes each residual as small as possible', misconception: 'slip', why: md`It makes the sum of their squares as small as possible, which is a statement about the length of the whole residual vector.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'form-normal-equations', support: true,
      title: 'Form the normal equations',
      body: c => md`
Three points have $x = ${vec(c.t3.x)}$ and $y = ${vec(c.t3.y)}$. For the line $y = \theta_0 + \theta_1 x$ the design matrix has a column of ones and the column $x$.

Each entry of $\Phi^\top\Phi$ is the dot product of two columns of $\Phi$. Each entry of $\Phi^\top y$ is the dot product of a column with $y$. Fill them in.`,
      rows: ['row for the column of ones', 'row for the column $x$'],
      cols: ['$\\Phi^\\top\\Phi$, first entry', '$\\Phi^\\top\\Phi$, second entry', '$\\Phi^\\top y$'],
      cells: c => c.t3F.G.map((row, i) => [{ value: row[0], tol: 0.01 }, { value: row[1], tol: 0.01 }, { value: c.t3F.rhs[i], tol: 0.01 }]),
      hints: [md`Top left: ones with ones, which counts the points. Off the diagonal: ones with $x$, the sum of the $x$ values.`, c => md`Bottom right is $x \cdot x = ${c.t3.x.map(v => `${v}^2`).join(' + ')}$. The last column is the sum of $y$, then $x \cdot y$.`],
      feedback: {
        right: c => md`$\Phi^\top\Phi = ${mat(c.t3F.G)}$ and $\Phi^\top y = ${col(c.t3F.rhs)}$. The matrix is symmetric, because the dot product of two columns does not depend on their order.`,
        wrong: c => md`The entries are: number of points ${c.t3F.G[0][0]}, sum of $x$ ${c.t3F.G[0][1]} (twice, the matrix is symmetric), sum of $x^2$ ${c.t3F.G[1][1]}; then sum of $y$ ${c.t3F.rhs[0]} and sum of $x\,y$ ${c.t3F.rhs[1]}.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'solve-normal-equations',
      title: 'Solve them',
      body: c => md`Three points have $x = ${vec(c.t3.x)}$ and $y = ${vec(c.t3.y)}$. Find the least-squares line $y = \theta_0 + \theta_1 x$ from the normal equations.`,
      rows: ['value'],
      cols: ['$\\theta_0$ (intercept)', '$\\theta_1$ (slope)'],
      cells: c => [[{ value: c.t3F.theta[0], tol: 0.01 }, { value: c.t3F.theta[1], tol: 0.01 }]],
      hints: [c => md`The normal equations are $${c.t3F.G[0][0]}\theta_0 + ${c.t3F.G[0][1]}\theta_1 = ${c.t3F.rhs[0]}$ and $${c.t3F.G[1][0]}\theta_0 + ${c.t3F.G[1][1]}\theta_1 = ${c.t3F.rhs[1]}$.`, md`Subtract the first equation from the second to remove $\theta_0$.`],
      feedback: {
        right: c => md`Subtracting the equations gives $2\theta_1 = ${c.t3F.rhs[1] - c.t3F.rhs[0]}$, so $\theta_1 = ${nice(c.t3F.theta[1])}$ and $\theta_0 = ${nice(c.t3F.theta[0])}$. The fitted values are $${vec(c.t3F.fitted)}$ and the residual $${vec(c.t3F.r)}$ is orthogonal to both columns.`,
        wrong: c => md`The normal equations are $${c.t3F.G[0][0]}\theta_0 + ${c.t3F.G[0][1]}\theta_1 = ${c.t3F.rhs[0]}$ and $${c.t3F.G[1][0]}\theta_0 + ${c.t3F.G[1][1]}\theta_1 = ${c.t3F.rhs[1]}$. Their difference contains only $\theta_1$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'residual-orthogonal-to-columns',
      title: 'Read the fit off the residuals',
      body: c => md`
Four points, and a line $y = \theta_0 + \theta_1 x$ you set with the sliders. The vertical segments are the residuals. The readout gives the dot product of the residual vector $r$ with each column of the design matrix: with the ones (the plain sum of the residuals) and with $x = ${vec(c.d4.x)}$.

Set the line so that **both** dot products are zero.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [
            { id: 'a', label: 'intercept θ₀', min: -1, max: 3, step: 0.1, value: c.d4Start.a },
            { id: 'b', label: 'slope θ₁', min: -1, max: 2.5, step: 0.1, value: c.d4Start.b },
          ],
          view: s => {
            const r = c.d4Res(s.a, s.b), r1 = r.reduce((t, v) => t + v, 0), rx = c.dot(r, c.d4.x), sse = c.dot(r, r);
            return {
              x: [-0.5, 3.5], y: [-0.5, 6], xLabel: 'x', yLabel: 'y',
              curves: [{ fn: x => s.a + s.b * x, color: 0 }],
              segments: c.d4.x.map((x, i) => ({ x1: x, y1: c.d4.y[i], x2: x, y2: Math.max(-0.5, Math.min(6, s.a + s.b * x)), color: 3, width: 2.5 })),
              points: [{ xs: c.d4.x, ys: c.d4.y, color: 1, r: 5, ring: false }],
              readout: `r · ones = **${num(Math.abs(r1) < 1e-9 ? 0 : r1, 2)}** · r · x = **${num(Math.abs(rx) < 1e-9 ? 0 : rx, 2)}** · sum of squared residuals = ${num(sse, 2)}`,
              out: { r1, rx, sse },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.r1) < 0.01 && Math.abs(w.rx) < 0.01 ? true
        : Math.abs(w.r1) < 0.01 ? { ok: false, msg: 'The residuals now add to zero, but r · x is not zero: the residuals still tilt with x, so changing the slope would shorten r.' }
          : { ok: false, msg: 'The residuals do not add to zero yet: the line sits too high or too low overall.' }),
      solution: c => ({ a: Number(c.d4F.theta[0].toFixed(1)), b: Number(c.d4F.theta[1].toFixed(1)) }),
      hints: [md`A positive sum of residuals means the points lie above the line on balance: raise the intercept. Then use the slope for $r \cdot x$, and readjust.`, c => md`Or solve the normal equations: $${c.d4F.G[0][0]}\theta_0 + ${c.d4F.G[0][1]}\theta_1 = ${c.d4F.rhs[0]}$ and $${c.d4F.G[1][0]}\theta_0 + ${c.d4F.G[1][1]}\theta_1 = ${c.d4F.rhs[1]}$.`],
      feedback: {
        right: (c, w) => md`At $\theta_0 = ${fmt(c.d4F.theta[0], 1)}$, $\theta_1 = ${fmt(c.d4F.theta[1], 1)}$ the residual is orthogonal to both columns, so this is the least-squares line, and the sum of squared residuals ${fmt(w.sse, 2)} is the smallest possible. The two conditions $r \cdot \text{ones} = 0$ and $r \cdot x = 0$ are the two normal equations.`,
        wrong: md`Watch the two dot products in the readout. Each one says in which direction a parameter should still move.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'one-column-three-points',
      title: 'One column, three measurements',
      body: c => md`
Fit a line through the origin, $y = \theta x$, to three points with $x = ${vec(c.o3.x)}$ and $y = ${vec(c.o3.y)}$.

What is the least-squares $\theta$?`,
      answer: c => ({ value: c.o3Theta, tol: 0.01 }),
      hints: [md`With one column the normal equation is $x^\top x\,\theta = x^\top y$.`, c => md`$x^\top y = ${c.o3xy}$ and $x^\top x = ${c.o3xx}$.`],
      feedback: {
        right: c => md`$\theta = x^\top y / x^\top x = ${c.o3xy}/${c.o3xx} = ${c.o3Theta}$. This is the projection of $y$ onto the line through $x$, now in three dimensions.`,
        wrong: c => md`Project $y$ onto $x$: $\theta = x^\top y / x^\top x$ with $x^\top y = ${c.o3xy}$ and $x^\top x = ${c.o3xx}$. Averaging the three ratios $y/x$ is a different estimate and does not minimise the squared error.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'polynomial-still-linear',
      title: 'A curve',
      body: md`
You want to fit the curve $y = \theta_0 + \theta_1 x + \theta_2 x^2$ to data by least squares.

Does the method of this lesson (design matrix, normal equations, projection) still apply?`,
      options: [
        { text: 'Yes. Add a column holding x² to the design matrix. The fitted values are still a combination of fixed columns, weighted by the parameters', correct: true, why: md`"Linear" in linear regression means linear in the parameters. The columns may be any functions of the input that you can compute beforehand: $x^2$, $\log x$, $\sin x$. The fit is still a projection onto the column space.` },
        { text: 'No. A parabola is not linear, so there is no design matrix and you need an iterative optimiser', misconception: 'linear-means-straight-line', why: md`The curve bends as a function of $x$, but the fitted value is a linear function of $\theta_0, \theta_1, \theta_2$, and that is what the method needs.` },
        { text: 'Only if the x values are evenly spaced', misconception: 'slip', why: md`Spacing plays no role. The columns only need to be linearly independent.` },
        { text: 'Yes, but the residual is then orthogonal only to the x² column', misconception: 'slip', why: md`The residual is orthogonal to every column of the design matrix: the ones, $x$ and $x^2$.` },
      ],
      hints: [md`Write the fitted values as a matrix times $(\theta_0, \theta_1, \theta_2)$. What are the columns?`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'curve-residual-orthogonal',
      title: 'A growth curve',
      body: c => md`
A plant's height is recorded on days $t = 0, 1, \dots, ${c.tt[c.tt.length - 1]}$ (simulated data, in the figure). Growth slows, so you fit $y = \theta_0 + \theta_1 t + \theta_2 t^2$ by least squares. The design matrix has three columns: ones, $t$, and $t^2 = ${vec(c.colSq)}$.

The vertical segments are the ${c.tt.length} residuals. What is the dot product of the residual vector with the $t^2$ column?`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 300,
          view: () => ({
            x: [-0.5, 7.5], y: [0, 8], xLabel: 'day t', yLabel: 'height (cm)',
            curves: [{ fn: c.quad, color: 0 }],
            segments: c.tt.map((t, i) => ({ x1: t, y1: c.yy[i], x2: t, y2: c.qFit[i], color: 3, width: 2.5 })),
            points: [{ xs: c.tt, ys: c.yy, color: 1, r: 5, ring: false }],
            readout: `fitted curve: y = ${num(c.q.theta[0], 2)} + ${num(c.q.theta[1], 2)} t − ${num(-c.q.theta[2], 2)} t²`,
          }),
        },
      }),
      answer: () => ({ value: 0, tol: 0.01 }),
      hints: [md`You do not need the residuals themselves. What do the normal equations say about the residual and each column?`],
      feedback: {
        right: c => md`Zero. The fitted values are the projection of the ${c.tt.length} heights onto the 3-dimensional column space, so the residual is orthogonal to all three columns, $t^2$ included. A curved fit is the same projection with one more column.

The larger column space also explains why adding a column never increases the squared error: here it falls from ${fmt(c.sseLine, 2)} for the straight line to ${fmt(c.sseQuad, 2)}. Whether that gain is real or overfitting is a separate question (see the lesson on overfitting).`,
        wrong: md`The normal equations $\Phi^\top(y - \Phi\theta) = 0$ say that the residual has dot product zero with every column of $\Phi$. The $t^2$ column is one of them.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-least-squares-projection',
      title: 'From memory',
      body: md`Without looking back: what is the design matrix, what are the normal equations, and what is the geometric meaning of the least-squares fit and its residual?`,
      model: md`
The design matrix $\Phi$ has one row per measurement and one column per parameter (for a line: a column of ones and the column of inputs). The possible fitted vectors $\Phi\theta$ form the column space of $\Phi$.

The least-squares fit is the orthogonal projection of the data vector $y$ onto that column space, the closest point to $y$. The residual $y - \Phi\theta$ is therefore orthogonal to every column, which gives the normal equations $\Phi^\top\Phi\,\theta = \Phi^\top y$.

Columns can be any fixed functions of the input, such as powers, because the model only has to be linear in the parameters.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The **design matrix** $\Phi$ holds one column per parameter. The fitted values $\Phi\theta$ are a combination of its columns.
- Least squares chooses the point of the column space closest to $y$: the **orthogonal projection** of $y$. In matrix form the fitted values are $\Phi(\Phi^\top\Phi)^{-1}\Phi^\top y$, the projection matrix applied to $y$.
- The residual is orthogonal to **every column**. Written out, that is the **normal equations** $\Phi^\top\Phi\,\theta = \Phi^\top y$.
- With one column, $\theta = \phi^\top y / \phi^\top\phi$. Residuals sum to zero only if there is a column of ones.
- Polynomial or other fixed features add columns. The model stays linear in the parameters and the fit stays a projection.

Next: principal component analysis, which projects the data points themselves onto a well-chosen direction.`,
    },
  ],
};
