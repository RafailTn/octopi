import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const t = x => String(tidy(x));
const vec = v => `(${v.map(t).join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.map(t).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const col = v => `\\begin{pmatrix} ${v.map(t).join(' \\\\ ')} \\end{pmatrix}`;

const matvec = (A, x) => A.map(r => r.reduce((s, v, j) => s + v * x[j], 0));
const outer = (a, b) => a.map(u => b.map(v => u * v));
const bump = (A, p, q, h) => A.map((r, i) => r.map((v, j) => (i === p && j === q ? v + h : v)));

// Block layout of d f / d A for f = A x, with A of size m x n: row i, column p * n + q.
const dfdA = (x, m) => Array.from({ length: m }, (_, i) =>
  Array.from({ length: m * x.length }, (_, k) => (Math.floor(k / x.length) === i ? x[k % x.length] : 0)));

export default {
  id: 'mm36-matrix-gradients',
  title: 'Gradients of matrices',
  track: 'maths',
  minutes: 14,
  question: 'A model\'s parameters are a whole matrix and its loss is one number. What does the derivative with respect to a matrix look like, and how do you know you have it right?',
  summary: 'Lay out the derivative of a vector with respect to a matrix as a sparse array, contract it into the gradient of a loss that has the shape of the matrix, and check any such gradient against finite differences.',
  prereqs: ['mm17-gradients', 'mm18-jacobians'],
  sources: [{ book: 'mml', chapter: 5, section: '5.4' }],
  misconceptions: {
    'grad-shape-of-output': 'Giving the gradient of a loss with respect to a matrix the shape of the output or the input vector instead of the shape of the matrix',
    'dense-tensor': 'Expecting every entry of the derivative of Ax with respect to A to be non-zero',
    'fd-smaller-better': 'Believing that a smaller finite-difference step is always more accurate',
    'transpose-order': 'Writing a matrix gradient with the factors in an order whose shapes do not fit',
  },

  setup({ E }) {
    const L = E.linalg;

    // Hook and explore: f = A x with A of size 2 x 3.
    const m = 2, n = 3;
    const x0 = [1, 1, 1], xGoal = [2, -1, 1.5];
    const hookCount = m * (m * n);

    // Finite-difference check that d f_i / d A_pq = [i == p] x_q.
    const A0 = [[1, 2, 0], [-1, 0.5, 3]];
    const xA = [2, -1, 1.5];
    const fdTensor = dfdA(xA, m).map((_, i) => {
      const row = [];
      for (let p = 0; p < m; p++) for (let q = 0; q < n; q++) {
        const h = 1e-6;
        row.push((matvec(bump(A0, p, q, h), xA)[i] - matvec(bump(A0, p, q, -h), xA)[i]) / (2 * h));
      }
      return row;
    });
    const tensorErr = Math.max(...dfdA(xA, m).flatMap((r, i) => r.map((v, k) => Math.abs(v - fdTensor[i][k]))));
    // The same array as a Kronecker product (I_m kron x^T).
    const kron = Array.from({ length: m }, (_, i) => Array.from({ length: m * n }, (_, k) => (Math.floor(k / n) === i ? xA[k % n] : 0)));
    const nonzero = dfdA(xA, m).flat().filter(v => v !== 0).length;

    // Worked example: L(W) = ||y - W x||^2.
    const ex = { W: [[1, 0, 2], [0, 1, -1]], x: [1, 2, -1], y: [3, 1] };
    ex.Wx = matvec(ex.W, ex.x);
    ex.r = ex.y.map((v, i) => v - ex.Wx[i]);
    ex.loss = ex.r.reduce((s, v) => s + v * v, 0);
    ex.G = outer(ex.r, ex.x).map(r => r.map(v => -2 * v));
    const lossW = W => { const r = ex.y.map((v, i) => v - matvec(W, ex.x)[i]); return r.reduce((s, v) => s + v * v, 0); };
    const h = 1e-5;
    ex.fd = ex.G.map((r, p) => r.map((_, q) => (lossW(bump(ex.W, p, q, h)) - lossW(bump(ex.W, p, q, -h))) / (2 * h)));
    ex.fdErr = Math.max(...ex.G.flatMap((r, p) => r.map((v, q) => Math.abs(v - ex.fd[p][q]))));

    // Supported practice: one entry of the gradient from the residual and x.
    const pa = { r: [1, -3], x: [2, 0.5, -1], p: 2, q: 3 };
    pa.entry = -2 * pa.r[pa.p - 1] * pa.x[pa.q - 1];

    // Count of non-zero entries of d(Ax)/dA for a 3 x 4 matrix.
    const cz = { m: 3, n: 4 };
    cz.total = cz.m * cz.m * cz.n;
    cz.nonzero = dfdA([1, 2, 3, 4], cz.m).flat().filter(v => v !== 0).length;

    // Shape practice.
    const sh = { m: 4, n: 5 };

    // Transfer: a batch. L(W) = ||W X - Y||_F^2, W is m x n, X is n x N, Y is m x N.
    const bt = { W: [[0.5, -1], [1, 2], [0, 1]], X: [[1, 0, 2, -1], [0.5, 1, -1, 2]], Y: [[1, 0, 1, 2], [0, 1, 1, -1], [2, 0, -1, 1]] };
    const prod = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
    const tr = A => A[0].map((_, j) => A.map(r => r[j]));
    const lossB = W => prod(W, bt.X).reduce((s, r, i) => s + r.reduce((u, v, j) => u + (v - bt.Y[i][j]) ** 2, 0), 0);
    const Res = prod(bt.W, bt.X).map((r, i) => r.map((v, j) => v - bt.Y[i][j]));
    bt.G = prod(Res, tr(bt.X)).map(r => r.map(v => 2 * v));
    bt.fd = bt.W.map((r, p) => r.map((_, q) => (lossB(bump(bt.W, p, q, 1e-5)) - lossB(bump(bt.W, p, q, -1e-5))) / 2e-5));
    bt.err = Math.max(...bt.G.flatMap((r, p) => r.map((v, q) => Math.abs(v - bt.fd[p][q]))));
    bt.shape = [bt.G.length, bt.G[0].length];

    // Finite-difference checking of a tanh layer: L(W) = 1/2 ||y - tanh(W x)||^2.
    const fdW = [[0.3, -0.2, 0.1], [0.5, 0.4, -0.6]], fdx = [1, 2, -1], fdy = [0.5, -0.5];
    const lossT = W => 0.5 * matvec(W, fdx).reduce((s, v, i) => s + (fdy[i] - Math.tanh(v)) ** 2, 0);
    const act = matvec(fdW, fdx).map(Math.tanh);
    const gAn = fdy.map((v, i) => -(v - act[i]) * (1 - act[i] ** 2)).map(d => fdx.map(xj => d * xj));
    const gEntry = gAn[0][1];
    const forward = e => { const hh = 10 ** e; return Math.abs((lossT(bump(fdW, 0, 1, hh)) - lossT(fdW)) / hh - gEntry); };
    const central = e => { const hh = 10 ** e; return Math.abs((lossT(bump(fdW, 0, 1, hh)) - lossT(bump(fdW, 0, 1, -hh))) / (2 * hh) - gEntry); };
    const exps = Array.from({ length: 23 }, (_, i) => -12 + i * 0.5);
    const fwdLog = exps.map(e => Math.log10(Math.max(forward(e), 1e-17)));
    const cenLog = exps.map(e => Math.log10(Math.max(central(e), 1e-17)));
    const cenOkMin = -7, cenOkMax = -5;

    return {
      m, n, x0, xGoal, hookCount, A0, xA, tensorErr, kron, nonzero, tensorAn: dfdA(xA, m),
      ex, pa, cz, sh, bt, dfdA,
      fd: { W: fdW, x: fdx, y: fdy, gEntry, exps, fwdLog, cenLog, cenOkMin, cenOkMax, forward, central },
    };
  },

  claims: [
    c => c.hookCount === 12,
    // the analytic layout of d(Ax)/dA matches finite differences
    c => c.tensorErr < 1e-8,
    c => c.tensorAn.every((r, i) => r.every((v, k) => v === c.kron[i][k])),
    c => c.nonzero === 6 && c.tensorAn.length === 2 && c.tensorAn[0].length === 6,
    // worked example
    c => c.ex.loss === 20 && c.ex.r[0] === 4 && c.ex.r[1] === -2,
    c => c.ex.G[0].join() === '-8,-16,8' && c.ex.G[1].join() === '4,8,-4',
    c => c.ex.fdErr < 1e-6,
    // supported practice
    c => c.pa.entry === -6,
    // counts for the 3 x 4 matrix
    c => c.cz.total === 36 && c.cz.nonzero === 12,
    // batch gradient 2 (WX - Y) X^T has the shape of W and agrees with finite differences
    c => c.bt.shape[0] === 3 && c.bt.shape[1] === 2 && c.bt.err < 1e-5,
    // finite-difference sweet spot: central difference below 1e-9 in the chosen window, and a step that is too small does worse
    c => c.fd.exps.every((e, i) => (e >= c.fd.cenOkMin && e <= c.fd.cenOkMax) ? c.fd.cenLog[i] < -9 : true),
    c => c.fd.cenLog[c.fd.exps.indexOf(-12)] > -6 && c.fd.cenLog[c.fd.exps.indexOf(-1)] > -3,
    c => c.fd.cenLog[c.fd.exps.indexOf(-6)] < -9 && c.fd.fwdLog[c.fd.exps.indexOf(-6)] > -7,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A function of a matrix',
      body: c => md`
A layer of a model computes $f = A x$, where $x$ has ${c.n} entries and $A$ is a $${c.m}\times${c.n}$ matrix of parameters. The output $f$ has ${c.m} entries.

To train $A$ you need to know how each output changes when each **entry of $A$** changes. You already know the gradient of one number with respect to a vector, and the Jacobian of a vector with respect to a vector. Here the thing being varied is a whole matrix.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'How many derivatives?',
      body: c => md`
Take $f = Ax$ with $A$ of size $${c.m}\times${c.n}$. Count every partial derivative $\partial f_i / \partial A_{pq}$: one for each output $f_i$ and each entry $A_{pq}$ of the matrix.

How many are there?`,
      input: 'numeric',
      answer: c => ({ value: c.hookCount, tol: 0.5 }),
      digits: 0,
      reveal: c => md`There are ${c.m} outputs and ${c.m * c.n} entries in $A$, so $${c.m}\times${c.m * c.n} = ${c.hookCount}$ partial derivatives. They fit naturally in an array with three indices ($i$, $p$, $q$): a **tensor**. Most of them turn out to be zero, which you can check next.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The array for f = A x',
      body: c => md`
The table is the derivative of $f = Ax$ with respect to $A$. Each row is one output $f_i$; the columns list the six entries of $A$ row by row: $A_{11}, A_{12}, A_{13}, A_{21}, A_{22}, A_{23}$. Each cell is the partial derivative $\partial f_i/\partial A_{pq}$.

Change $x$ and watch which cells respond. Then set $x$ so that the non-zero cells of the $f_1$ row read $2,\ -1,\ 1.5$.`,
      widget: c => ({
        type: 'heat',
        params: {
          rows: ['f1', 'f2'], cols: ['A11', 'A12', 'A13', 'A21', 'A22', 'A23'], diverging: true, cellText: true, digits: 1, clip: [-3, 3],
          controls: [
            { id: 'x1', label: 'x1', min: -3, max: 3, step: 0.5, value: c.x0[0] },
            { id: 'x2', label: 'x2', min: -3, max: 3, step: 0.5, value: c.x0[1] },
            { id: 'x3', label: 'x3', min: -3, max: 3, step: 0.5, value: c.x0[2] },
          ],
          values: s => c.dfdA([s.x1, s.x2, s.x3], c.m),
          out: s => ({ xs: [s.x1, s.x2, s.x3] }),
        },
      }),
      goal: 'Set x = (2, -1, 1.5): the f1 row should read 2, -1, 1.5 under A11, A12, A13.',
      done: (c, w) => w.xs.every((v, i) => v === c.xGoal[i]),
      solution: c => ({ x1: c.xGoal[0], x2: c.xGoal[1], x3: c.xGoal[2] }),
      feedback: {
        right: md`
The non-zero cells of row $f_1$ are exactly $x$, sitting under the entries $A_{11}, A_{12}, A_{13}$ of the **first row of $A$**. Row $f_2$ has $x$ under the second row of $A$. Everywhere else the derivative is zero: output $f_1$ is built only from the first row of $A$, so changing $A_{21}$ cannot affect it.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The derivative with respect to a matrix',
      body: c => md`
Write $\qa{f_i}= \sum_q A_{iq}\,x_q$. Differentiating by the entry $A_{pq}$ keeps only the term that contains it:

$$\frac{\partial \qa{f_i}}{\partial \qb{A_{pq}}} = \begin{cases} x_q & i = p \\ 0 & i \neq p \end{cases}$$

For $f \in \mathbb{R}^m$ and $A \in \mathbb{R}^{m\times n}$ that is an array of shape $m \times (m \times n)$: for every output $\qa{f_i}$, an $m\times n$ array of derivatives with respect to the [[b:entries of $A$]]. It is sparse: only $mn$ of its $m^2 n$ entries are non-zero.

To use it with ordinary matrix tools, **flatten** $A$ into a vector of length $mn$ (row by row, as in the table). The array becomes an $m \times mn$ matrix with the same pattern as the table: block $i$ holds $x^\top$ and every other block is zero. This reshaping is the practical recipe: compute the partial derivatives, then arrange them in whichever layout the next multiplication needs.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The gradient of a loss has the shape of the matrix',
      body: c => md`
Training needs the derivative of one number, a loss $L$. Take $L(W) = \|y - Wx\|^2$ and let $r = y - Wx$ be the residual. The chain rule contracts the sparse array above with $\partial L/\partial f = -2r^\top$ (a row of length $m$):

$$\frac{\partial L}{\partial W_{pq}} = \sum_i \frac{\partial L}{\partial f_i}\,\frac{\partial f_i}{\partial W_{pq}} = -2\,\qa{r_p}\,\qb{x_q}$$

Only $i = p$ survives, so the entry in row $p$, column $q$ is the product of a residual and an input. Arranged in the shape of $W$ this is an **outer product**:

$$\frac{\partial L}{\partial W} = -2\,\qa{r}\,\qb{x}^\top$$

It has one entry for each entry of $W$, so $m \times n$. This is the convention used here: the gradient of a scalar with respect to a matrix has the **same shape as the matrix**, so a gradient step $W \leftarrow W - \eta\,\partial L/\partial W$ is a sum of two matrices of one size. (Flattened, it is the usual gradient vector of length $mn$.)

Entry $(p,q)$ is large when the residual in output $p$ is large and input $q$ is large: the weight connecting them is blamed.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example, with a check',
      body: c => md`
Let $W = ${mat(c.ex.W)}$, $x = ${col(c.ex.x)}$ and $y = ${col(c.ex.y)}$. Find $\partial L/\partial W$ for $L = \|y - Wx\|^2$, then check one entry numerically.`,
      lines: [
        c => md`Prediction: $Wx = ${col(c.ex.Wx)}$. Residual: $r = y - Wx = ${col(c.ex.r)}$. Loss: $L = ${t(c.ex.loss)}$.`,
        c => md`Outer product: $r\,x^\top = ${mat(outer(c.ex.r, c.ex.x))}$.`,
        c => md`Gradient: $\partial L/\partial W = -2\,r\,x^\top = ${mat(c.ex.G)}$, a $2\times 3$ matrix like $W$.`,
        c => md`Check entry $(1,2)$ by nudging $W_{12}$ by $\pm h$ with $h = 10^{-5}$ and dividing the change in $L$ by $2h$: the central difference gives $${num(c.ex.fd[0][1], 5)}$, against $${t(c.ex.G[0][1])}$ from the formula.`,
        c => md`Over all six entries the largest disagreement is below $10^{-6}$ (here it is ${num(c.ex.fdErr, 1)}). That agreement is what you look for before trusting a hand-derived gradient.`,
      ],
      ask: md`The formula gave a matrix of the same shape as $W$, not a single row. Why?`,
      options: [
        { text: 'Each entry of $W$ has its own partial derivative of the one number $L$, so there are $mn$ of them, laid out like $W$', correct: true, why: md`A scalar loss has one partial derivative per parameter. Arranging them in the shape of $W$ makes the update $W - \eta\,G$ a sum of equal-shaped matrices.` },
        { text: 'Because $r$ and $x$ happen to have lengths matching the rows and columns', misconception: 'grad-shape-of-output', why: md`The shape comes from counting parameters, not from the lengths of $r$ and $x$. The outer product is how those lengths produce the right count.` },
        { text: 'Because $L$ is a vector with one entry for every row of $W$', misconception: 'grad-shape-of-output', why: md`$L$ is a single number. Only the intermediate output $f = Wx$ is a vector.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'gradient-entry', support: true,
      body: c => md`
For $L(W) = \|y - Wx\|^2$ the gradient is $-2\,r\,x^\top$ with $r = y - Wx$.

Suppose $r = ${col(c.pa.r)}$ and $x = ${col(c.pa.x)}$. What is the gradient entry in **row ${c.pa.p}, column ${c.pa.q}**?`,
      answer: c => ({ value: c.pa.entry, tol: 0.01 }),
      hints: [md`Entry $(p,q)$ is $-2\,r_p\,x_q$.`, c => md`Use $r_${c.pa.p} = ${c.pa.r[c.pa.p - 1]}$ and $x_${c.pa.q} = ${c.pa.x[c.pa.q - 1]}$.`],
      feedback: {
        right: c => md`$-2 \times (${c.pa.r[c.pa.p - 1]}) \times (${c.pa.x[c.pa.q - 1]}) = ${t(c.pa.entry)}$. Only residual $r_${c.pa.p}$ and input $x_${c.pa.q}$ enter that entry.`,
        wrong: c => md`Entry $(${c.pa.p},${c.pa.q})$ is $-2\,r_${c.pa.p}\,x_${c.pa.q} = -2\times(${c.pa.r[c.pa.p - 1]})\times(${c.pa.x[c.pa.q - 1]})$. Watch the signs.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'count-nonzero',
      body: c => md`
Now take $f = Ax$ with $A$ of size $${c.cz.m}\times${c.cz.n}$, so $f$ has ${c.cz.m} entries. The derivative of $f$ with respect to $A$ is an array with $${c.cz.m}\times${c.cz.m}\times${c.cz.n} = ${c.cz.total}$ entries.

How many of them can be non-zero (for a generic $x$ with no zero entries)?`,
      answer: c => ({ value: c.cz.nonzero, tol: 0.5 }),
      hints: [md`Output $f_i$ depends only on row $i$ of $A$.`, c => md`Each of the ${c.cz.m} outputs depends on the ${c.cz.n} entries of its own row.`],
      feedback: {
        right: c => md`Each of ${c.cz.m} outputs depends on ${c.cz.n} entries, so $${c.cz.m}\times${c.cz.n} = ${c.cz.nonzero}$ entries are non-zero and the other ${c.cz.total - c.cz.nonzero} are zero. Storing the full array is wasteful, which is why in practice one contracts it with $\partial L/\partial f$ straight away, as in $-2\,r\,x^\top$.`,
        wrong: c => md`Do not count all ${c.cz.total}. Output $f_i = \sum_q A_{iq}x_q$ ignores every other row of $A$, so only $${c.cz.m}\times${c.cz.n}$ entries can be non-zero.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'finite-difference-step',
      title: 'Checking a gradient numerically',
      body: md`
A layer $f = \tanh(Wx)$ has loss $L(W) = \tfrac12\|y - \tanh(Wx)\|^2$. For one entry of $W$, the figure plots the error of two numerical approximations to its derivative, as $\log_{10}$ of the error, against $\log_{10} h$ for the step $h$. The **forward difference** is $\bigl(L(W + h e) - L(W)\bigr)/h$; the **central difference** is $\bigl(L(W + h e) - L(W - h e)\bigr)/(2h)$.

Move the step to a value where the central-difference error is below $10^{-9}$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 320,
          controls: [{ id: 'e', label: 'log10 of the step h', min: -12, max: -1, step: 0.5, value: -2 }],
          view: s => {
            const i = c.fd.exps.indexOf(s.e);
            return {
              x: [-12, -1], y: [-12, 1], xLabel: 'log10 of the step h', yLabel: 'log10 of the error',
              curves: [
                { x: c.fd.exps, y: c.fd.fwdLog, color: 1, label: 'forward difference' },
                { x: c.fd.exps, y: c.fd.cenLog, color: 0, label: 'central difference', dash: true },
              ],
              vlines: [{ x: s.e }],
              hlines: [{ y: -9 }],
              readout: md`h = 10^${num(s.e, 1)}: central error **${num(10 ** c.fd.cenLog[i], 1)}**, forward error **${num(10 ** c.fd.fwdLog[i], 1)}**. The horizontal line is 1e-9.`,
              out: { cen: c.fd.cenLog[i], fwd: c.fd.fwdLog[i] },
            };
          },
        },
      }),
      check: (c, w) => (w.cen < -9 ? true : { ok: false, msg: w.e > -4 ? 'The step is too large: the approximation itself is poor.' : 'The step is too small: the subtraction loses digits to rounding.' }),
      solution: { e: -6 },
      hints: [md`Look for the lowest part of the dashed curve.`, md`Neither a huge nor a tiny step is best.`],
      feedback: {
        right: md`
Around $h = 10^{-6}$ the central difference is accurate to about ten digits. To the right the error grows with $h$ because the difference is only an approximation of the slope. To the left it grows again because $L(W + he) - L(W - he)$ subtracts two nearly equal numbers and rounding error is then divided by a tiny $h$. The central difference reaches a much lower error than the forward one at its best: its approximation error shrinks as $h^2$ instead of $h$.`,
        wrong: md`Look at where the dashed curve dips below the horizontal line. Too large a step is inaccurate, and too small a step is swamped by rounding.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'gradient-shape',
      body: c => md`
For $L(W) = \|y - Wx\|^2$ with $W$ of size $${c.sh.m}\times${c.sh.n}$, $x \in \mathbb{R}^{${c.sh.n}}$ and $y \in \mathbb{R}^{${c.sh.m}}$, the gradient is $-2\,r\,x^\top$ with $r = y - Wx$.

In what shape is the gradient laid out, so that $W - \eta\,\partial L/\partial W$ makes sense?`,
      options: c => [
        { text: `$${c.sh.m}\\times${c.sh.n}$, the shape of $W$`, correct: true, why: md`$r$ has ${c.sh.m} entries and $x^\top$ has ${c.sh.n}; their outer product is $${c.sh.m}\times${c.sh.n}$, one entry per entry of $W$.` },
        { text: `$1\\times${c.sh.n}$, a row like $x^\\top$`, misconception: 'grad-shape-of-output', why: md`That would give only ${c.sh.n} derivatives, but $W$ has ${c.sh.m * c.sh.n} parameters.` },
        { text: `$${c.sh.m}\\times 1$, a column like $y$`, misconception: 'grad-shape-of-output', why: md`That would give only ${c.sh.m} derivatives. The gradient needs one entry per weight.` },
      ],
      hints: [md`Count the parameters: the gradient has one entry for each.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'batch-gradient',
      title: 'A whole batch at once',
      body: c => md`
Now there are $N$ examples stacked as columns: $X$ is $n\times N$, $Y$ is $m\times N$ and $W$ is $m\times n$. The loss is $L(W) = \|WX - Y\|_F^2$, the sum of squared entries of $WX - Y$. Write $R = WX - Y$.

Which expression is $\partial L/\partial W$? (Hint: it must have the shape of $W$.)`,
      options: [
        { text: '$2\\,R\\,X^\\top$', correct: true, why: md`$R$ is $m\times N$ and $X^\top$ is $N\times n$, so the product is $m\times n$. It is the sum over examples of the single-example outer products $2\,r\,x^\top$, and agrees with finite differences.` },
        { text: '$2\\,X^\\top R$', misconception: 'transpose-order', why: md`$X^\top$ is $N\times n$ and $R$ is $m\times N$: the shapes do not even multiply (the inner sizes are $n$ and $m$).` },
        { text: '$2\\,R\\,X$', misconception: 'transpose-order', why: md`$R$ is $m\times N$ and $X$ is $n\times N$: the inner sizes $N$ and $n$ do not match unless $X$ is transposed.` },
      ],
      hints: [md`Write the shape of each factor and keep only the order that gives $m\times n$.`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-matrix-gradients',
      title: 'From memory',
      body: md`Without looking back: what is the shape and pattern of the derivative of $f = Ax$ with respect to $A$, what is the gradient of $L = \|y - Wx\|^2$ with respect to $W$, and how can you check a hand-derived gradient?`,
      model: md`
For $f = Ax$ with $A$ of size $m\times n$, the derivative is an array of shape $m\times(m\times n)$ with $\partial f_i/\partial A_{pq} = x_q$ when $i = p$ and zero otherwise: sparse, with $x^\top$ in block $i$. Flattening $A$ turns it into an ordinary $m \times mn$ matrix.

For $L = \|y - Wx\|^2$ the gradient has the shape of $W$ and equals $-2\,r\,x^\top$ with $r = y - Wx$, an outer product. A hand-derived gradient is checked by comparing each entry with a central finite difference $(L(W + he) - L(W - he))/2h$ with $h$ about $10^{-6}$: not too large (approximation error), not too small (rounding error).`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The derivative of a vector $f$ with respect to a matrix $A$ is an array with one index for the output and two for the entry of $A$. For $f = Ax$ it is sparse: $\partial f_i/\partial A_{pq} = x_q$ if $i = p$, else $0$.
- In practice, compute partial derivatives entry by entry, then reshape (flatten) to the layout the next multiplication needs.
- The gradient of a scalar loss with respect to a matrix has the shape of the matrix. For $L = \|y - Wx\|^2$ it is $-2\,r\,x^\top$; for a batch, $2RX^\top$.
- Check shapes first, then check numbers with central finite differences at a step around $10^{-6}$.

Next: backpropagation, which organises these derivatives through many layers.`,
    },
  ],
};
