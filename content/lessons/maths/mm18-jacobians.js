import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const t = x => String(tidy(x));
const vec = v => `(${v.map(t).join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.map(t).join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const col = v => `\\begin{pmatrix} ${v.map(t).join(' \\\\ ')} \\end{pmatrix}`;
const column = (M, j) => M.map(r => r[j]);
const same = (A, B) => A.every((r, i) => r.every((v, j) => Math.abs(v - B[i][j]) < 1e-9));

// The map used in the hook and the first figure.
const F = (x, y) => [x * x - y, x * y];

export default {
  id: 'mm18-jacobians',
  title: 'Jacobians and the chain rule',
  track: 'maths',
  minutes: 15,
  question: 'A function with several inputs and several outputs has many partial derivatives. How do they fit together, and what happens to them when one function feeds into another?',
  summary: 'Arrange the partial derivatives of a vector-valued function into its Jacobian, read it as the best local linear map, get its shape right, and differentiate a composition by multiplying Jacobians.',
  prereqs: ['mm17-gradients', 'mm02-matrices', 'mm06-linear-maps', 'mm11-determinant-trace'],
  sources: [
    { book: 'mml', chapter: 5, section: '5.3' },
    { book: 'mml', chapter: 5, section: '5.2' },
    { book: 'mml', chapter: 5, section: '5.5' },
  ],
  misconceptions: {
    'chain-rule-wrong-point': 'Evaluating the outer derivative at the original input instead of at the inner function\'s output',
    'jacobian-is-global': 'Treating the linear approximation given by a Jacobian as valid far from the point',
  },

  setup({ E }) {
    const L = E.linalg;
    const jacNum = (f, p) => {
      const base = f(...p);
      return base.map((_, i) => p.map((_, j) => { const a = p.slice(), b = p.slice(); a[j] += 1e-5; b[j] -= 1e-5; return (f(...a)[i] - f(...b)[i]) / 2e-5; }));
    };
    const close = (A, B, tol = 1e-6) => A.every((r, i) => r.every((v, j) => Math.abs(v - B[i][j]) < tol));

    // Hook: nudging the inputs of F at p.
    const p = [1, 2], d = 0.1;
    const Fp = F(...p);
    const dX = L.sub(F(p[0] + d, p[1]), Fp).map(tidy);
    const dY = L.sub(F(p[0], p[1] + d), Fp).map(tidy);
    const dBoth = L.sub(F(p[0] + d, p[1] + d), Fp).map(tidy);
    const dSum = L.add(dX, dY).map(tidy);
    const J = [[2 * p[0], -1], [p[1], p[0]]];
    const Jd = L.matvec(J, [d, d]).map(tidy);
    // The explore figure: the gap between the true change and J h.
    const gapOf = h => { const tr = L.sub(F(p[0] + h[0], p[1] + h[1]), Fp), lin = L.matvec(J, h); return { tr, lin, gap: L.norm(L.sub(tr, lin)) }; };
    const h0 = [0.25, 0.25], hFar = [1.5, 0.5], gapGoal = 2;

    // Worked example: a chain R -> R^2 -> R.
    const exT = 1;
    const inner = s => [s * s, 3 * s];
    const outer = (u, v) => u * v + v;
    const exMid = inner(exT);
    const exJf = [[2 * exT], [3]];
    const exJg = [[exMid[1], exMid[0] + 1]];
    const exProd = L.matmul(exJg, exJf)[0][0];
    const exDirect = (outer(...inner(exT + 1e-5)) - outer(...inner(exT - 1e-5))) / 2e-5;
    const exWrongJg = [[exT, exT + 1]];

    // Supported practice: a Jacobian entry by entry.
    const A1 = (x, y) => [x + 2 * y, x * y], a1P = [3, 1];
    const a1J = [[1, 2], [a1P[1], a1P[0]]];

    // Interact: build a Jacobian from its columns.
    const B1 = (x, y) => [x * x + y, 3 * x - y * y], b1P = [1, 1];
    const b1J = [[2 * b1P[0], 1], [3, -2 * b1P[1]]];

    // Chain rule as a matrix product.
    const Jg = [[1, 2], [0, 1]], Jf = [[3, 0], [1, 2]];
    const chain = L.matmul(Jg, Jf), chainWrong = L.matmul(Jf, Jg);

    // A linear map is its own Jacobian.
    const Alin = [[1, 0, 2], [-1, 3, 0]], xLin = [5, 7, 1];
    const linNum = jacNum((x, y, z) => L.matvec(Alin, [x, y, z]), xLin);

    // Transfer: the gradient of a quadratic form.
    const Q = [[2, 1], [1, 3]], w = [1, -1];
    const quad = (a, b) => L.dot([a, b], L.matvec(Q, [a, b]));
    const qGrad = L.scale(L.matvec(Q, w), 2);
    const qGradGeneral = L.matvec(Q.map((r, i) => L.add(r, L.transpose(Q)[i])), w);
    const qNum = [(quad(w[0] + 1e-5, w[1]) - quad(w[0] - 1e-5, w[1])) / 2e-5, (quad(w[0], w[1] + 1e-5) - quad(w[0], w[1] - 1e-5)) / 2e-5];
    const Qw = L.matvec(Q, w);

    // Jacobian determinant: polar coordinates and a small map.
    const polarR = 2, polarTh = Math.PI / 6, polarA = 0.01;
    const polarJ = [[Math.cos(polarTh), -polarR * Math.sin(polarTh)], [Math.sin(polarTh), polarR * Math.cos(polarTh)]];
    const polarDet = polarJ[0][0] * polarJ[1][1] - polarJ[0][1] * polarJ[1][0];
    const polarNum = jacNum((r, th) => [r * Math.cos(th), r * Math.sin(th)], [polarR, polarTh]);
    const polarNumDet = polarNum[0][0] * polarNum[1][1] - polarNum[0][1] * polarNum[1][0];
    const polarImage = polarA * polarDet;
    const areaP = [3, 1], areaA = 0.05;
    const areaJ = [[2 * areaP[0], 0], [1, 1]];
    const areaDet = areaJ[0][0] * areaJ[1][1] - areaJ[0][1] * areaJ[1][0];
    const areaImage = areaA * areaDet;
    const areaClose = close(areaJ, jacNum((x, y) => [x * x, x + y], areaP));

    return {
      polarR, polarA, polarDet, polarImage, polarNumDet, areaP, areaA, areaDet, areaImage, areaClose,
      p, d, Fp, dX, dY, dBoth, dSum, J, Jd, Jclose: close(J, jacNum(F, p)), gapOf, h0, hFar, gapGoal, gap0: gapOf(h0).gap, gapFar: gapOf(hFar).gap,
      exT, exMid, exJf, exJg, exProd, exDirect, exWrongJg,
      a1P, a1J, a1close: close(a1J, jacNum(A1, a1P)),
      b1P, b1J, b1T: L.transpose(b1J), b1close: close(b1J, jacNum(B1, b1P)),
      Jg, Jf, chain, chainWrong,
      Alin, xLin, linClose: close(Alin, linNum),
      Q, w, Qw, qGrad, qGradGeneral, qNum,
    };
  },

  claims: [
    c => c.Fp[0] === -1 && c.Fp[1] === 2,
    c => c.dX[0] === 0.21 && c.dX[1] === 0.2 && c.dY[0] === -0.1 && c.dY[1] === 0.1,
    c => c.dBoth[0] === 0.11 && c.dBoth[1] === 0.31 && c.dSum[0] === 0.11 && c.dSum[1] === 0.3,
    c => c.Jclose && same(c.J, [[2, -1], [2, 1]]) && c.Jd[0] === 0.1 && c.Jd[1] === 0.3,
    c => c.gap0 < 0.1 && c.gapFar > c.gapGoal,
    c => c.exMid[0] === 1 && c.exMid[1] === 3 && c.exProd === 12 && Math.abs(c.exDirect - 12) < 1e-5,
    c => c.a1close && same(c.a1J, [[1, 2], [1, 3]]),
    c => c.b1close && same(c.b1J, [[2, 1], [3, -2]]) && !same(c.b1J, c.b1T),
    c => same(c.chain, [[5, 4], [1, 2]]) && !same(c.chain, c.chainWrong),
    c => c.linClose,
    c => Math.abs(c.polarDet - c.polarR) < 1e-9 && Math.abs(c.polarNumDet - c.polarR) < 1e-5 && Math.abs(c.polarImage - 0.02) < 1e-9,
    c => c.areaClose && c.areaDet === 6 && Math.abs(c.areaImage - 0.3) < 1e-9,
    c => c.qGrad[0] === 2 && c.qGrad[1] === -4 && c.qGradGeneral[0] === 2 && c.qGradGeneral[1] === -4,
    c => Math.abs(c.qNum[0] - 2) < 1e-5 && Math.abs(c.qNum[1] + 4) < 1e-5,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two inputs, two outputs',
      body: c => md`
Take a function that turns a pair of numbers into another pair:

$$f(x, y) = (x^2 - y,\ \ x y)$$

At the point $p = ${vec(c.p)}$ it gives $f(p) = ${vec(c.Fp)}$. Now nudge the inputs one at a time by ${c.d} and record how the output moves:

- nudge $x$ only: the output changes by $${vec(c.dX)}$
- nudge $y$ only: the output changes by $${vec(c.dY)}$

Each nudge moves **both** outputs, so each change is itself a vector.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Both nudges together',
      body: c => md`
For $f(x, y) = (x^2 - y,\ x y)$ at $p = ${vec(c.p)}$: nudging $x$ alone by ${c.d} changes the output by $${vec(c.dX)}$, and nudging $y$ alone by ${c.d} changes it by $${vec(c.dY)}$.

The function is not linear. What do you expect when **both** inputs are nudged by ${c.d} at once?`,
      options: c => [
        { text: `Very nearly the sum of the two separate changes, ${vec(c.dSum)}`, correct: true, why: md`The actual change is $${vec(c.dBoth)}$, against a sum of $${vec(c.dSum)}$. For small nudges a smooth function behaves almost like a linear map, and linear maps add.` },
        { text: 'Nothing can be said without recomputing f, because f is not linear', why: md`Recomputing gives $${vec(c.dBoth)}$, which is almost exactly the sum $${vec(c.dSum)}$. Close to a point, a smooth non-linear function is well approximated by a linear one.` },
        { text: 'Something much larger than the sum, because the two nudges reinforce each other', why: md`The interaction between the nudges exists but is tiny: the actual change $${vec(c.dBoth)}$ differs from the sum $${vec(c.dSum)}$ only in the second decimal place.` },
      ],
      reveal: md`Next you will see the linear map that $f$ imitates near $p$, and find out how far from $p$ the imitation holds.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The linear map hiding in f',
      body: c => md`
This figure is a close-up around $p = ${vec(c.p)}$. The dotted arrow $h$ is a nudge away from $p$. The solid arrow $Jh$ is the output change predicted by a **linear** map $J$, whose two columns are the output changes per unit nudge of $x$ and of $y$.

The readout compares $Jh$ with the true change $f(p + h) - f(p)$.

Start with small nudges, then drag $h$ further out.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.J, matrixName: 'J', columnLabels: ['∂f/∂x', '∂f/∂y'], editable: false, animate: false, showDet: false, range: 4, snap: 0.25,
          vectors: [{ id: 'h', value: c.h0, label: 'h', color: 2, draggable: true }],
          readout: (s, info) => {
            const g = c.gapOf(s.h);
            return `nudge $h$ = ${vec(s.h)} · linear prediction $Jh$ = **${vec(g.lin)}** · true change = **(${g.tr.map(v => num(v, 2)).join(', ')})** · gap = **${num(g.gap, 2)}**`;
          },
          out: (s, info) => ({ gap: c.gapOf(s.h).gap }),
        },
      }),
      goal: c => `Find a nudge h for which the linear prediction Jh misses the true change by more than ${c.gapGoal}.`,
      done: (c, w) => w.gap > c.gapGoal,
      solution: c => ({ h: c.hFar }),
      feedback: {
        right: (c, w) => md`
For the small nudge $${vec(c.h0)}$ the gap was only ${fmt(c.gap0, 2)}. At $h = ${vec(w.h)}$ it is ${fmt(w.gap, 2)}.

The linear map $J$ describes $f$ well **near** $p$ and progressively worse further away, just as a tangent line describes a curve near the point where it touches.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The Jacobian',
      body: c => md`
The matrix $J$ in the figure is the **Jacobian** of $f$ at $p$. It holds every partial derivative of every output:

$$J = \begin{pmatrix} \qa{\frac{\partial f_1}{\partial x}} & \qe{\frac{\partial f_1}{\partial y}} \\[0.6em] \qa{\frac{\partial f_2}{\partial x}} & \qe{\frac{\partial f_2}{\partial y}} \end{pmatrix} = \begin{pmatrix} \qa{2x} & \qe{-1} \\ \qa{y} & \qe{x} \end{pmatrix}$$

At $p = ${vec(c.p)}$ this is $\begin{pmatrix} \qa{${c.J[0][0]}} & \qe{${c.J[0][1]}} \\ \qa{${c.J[1][0]}} & \qe{${c.J[1][1]}} \end{pmatrix}$.

- [[a:Column 1]] is how the output moves per unit change of $x$; [[e:column 2]] does the same for $y$. They are the two column arrows.
- Row $i$ is the gradient of output $f_i$. Convention: as in the book this lesson follows, a gradient is a **row** vector ($1 \times n$), so that stacking gradients gives $J$. Many other texts write the gradient as a column, which is the transpose; the numbers are the same.
- For $f$ from $n$ inputs to $m$ outputs, $J$ has **$m$ rows and $n$ columns**. With a single output it is a $1 \times n$ row: the gradient.

The Jacobian is the best linear approximation of $f$ near $p$:

$$f(p + h) \approx f(p) + J\,h$$

For a function that is already linear, $f(x) = Ax$, output $f_i$ is row $i$ of $A$ dotted with $x$, so $\partial f_i/\partial x_j = A_{ij}$: the Jacobian of $Ax$ is $A$ itself, at every point.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The chain rule',
      body: md`
Suppose the output of $f$ is fed into a second function $g$. Near the point, $f$ acts like its Jacobian $J_f$, and $g$ acts like its Jacobian $J_g$. Applying one linear map after another is a matrix product, so the Jacobian of the composition $g(f(x))$ is

$$J_{g \circ f}(x) = J_g\big(f(x)\big)\; J_f(x)$$

Three things to read off:

- $J_g$ is evaluated at $f(x)$, the point that $g$ actually receives.
- The order matters, as for any matrix product: the function applied first stands on the right.
- The shapes must fit. If $f$ maps $n$ numbers to $k$ and $g$ maps $k$ to $m$, the product is $(m \times k)(k \times n) = m \times n$.

For functions of one variable every Jacobian is $1 \times 1$ and this is the familiar rule $g'(f(x))\,f'(x)$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The Jacobian determinant: how areas scale',
      body: c => md`
When $f$ has as many outputs as inputs, $J$ is square, and near $p$ the map acts like $J$. A linear map scales areas by $|\det J|$ (see the determinant lesson), so a tiny patch of area $A$ around $p$ is sent to a patch of area about $|\det J|\,A$. This **Jacobian determinant** is the factor that rescales a density when variables change.

Example: polar coordinates, $f(r, \theta) = (r\cos\theta,\ r\sin\theta)$. Then

$$J = \begin{pmatrix} \cos\theta & -r\sin\theta \\ \sin\theta & r\cos\theta \end{pmatrix}, \qquad \det J = r\cos^2\theta + r\sin^2\theta = r = ${t(c.polarDet)}\ \text{at}\ r = ${c.polarR}.$$

So a small patch of the $(r, \theta)$ plane with area ${c.polarA} lands on a patch of area about ${t(c.polarImage)}: the further from the origin, the more a step in $\theta$ stretches.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
A single number $t$ is turned into a pair by $f(t) = (t^2,\ 3t)$, and the pair $(u, v)$ into a single number by $g(u, v) = uv + v$.

Find the derivative of $g(f(t))$ at $t = ${c.exT}$.`,
      lines: [
        c => md`$f$ maps 1 number to 2, so $J_f$ is $2 \times 1$: $J_f = ${col(['2t', '3'])}$, which at $t = ${c.exT}$ is $${col(column(c.exJf, 0))}$.`,
        c => md`$g$ receives the point $f(${c.exT}) = ${vec(c.exMid)}$, so $u = ${c.exMid[0]}$ and $v = ${c.exMid[1]}$.`,
        c => md`$g$ maps 2 numbers to 1, so $J_g$ is $1 \times 2$: $J_g = \begin{pmatrix} v & u + 1 \end{pmatrix}$, which at $${vec(c.exMid)}$ is $${mat(c.exJg)}$.`,
        c => md`Multiply, $(1 \times 2)(2 \times 1) = 1 \times 1$: $${mat(c.exJg)} ${col(column(c.exJf, 0))} = ${c.exJg[0][0]} \cdot ${c.exJf[0][0]} + ${c.exJg[0][1]} \cdot ${c.exJf[1][0]} = ${c.exProd}$.`,
        c => md`Check by substituting first: $g(f(t)) = t^2 \cdot 3t + 3t = 3t^3 + 3t$, with derivative $9t^2 + 3 = ${c.exProd}$ at $t = ${c.exT}$.`,
      ],
      ask: c => md`In line 3, $J_g$ was evaluated at $${vec(c.exMid)}$ and not at $(u, v) = ${vec([c.exT, c.exT])}$ or at $t = ${c.exT}$. Why?`,
      options: c => [
        { text: md`Because $g$ never sees $t$: its inputs are the outputs of $f$, and its slopes must be taken at the point it actually receives`, correct: true, why: md`The chain rule multiplies the local behaviour of each function at the point where that function operates. For $g$ that point is $f(${c.exT}) = ${vec(c.exMid)}$.` },
        { text: md`It makes no difference where $J_g$ is evaluated`, misconception: 'chain-rule-wrong-point', why: md`It does. At $${vec([c.exT, c.exT])}$ the row would be $${mat(c.exWrongJg)}$ and the product would be ${c.exWrongJg[0][0] * c.exJf[0][0] + c.exWrongJg[0][1] * c.exJf[1][0]}, not ${c.exProd}.` },
        { text: md`Because the Jacobians have to be added along the chain, and that needs a common point`, misconception: 'chain-rule-add', why: md`Jacobians along a chain are multiplied, not added: each stage rescales the change handed to it by the stage before.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'jacobian-entries', support: true,
      title: 'Fill in a Jacobian',
      body: c => md`
The Jacobian has one **row per output** and one **column per input**; the entry in row $i$, column $j$ is $\partial f_i / \partial x_j$.

For $f(x, y) = (x + 2y,\ \ x y)$, the first output has partial derivatives $1$ and $2$; the second has $y$ and $x$.

Fill in the Jacobian at the point $${vec(c.a1P)}$.`,
      rows: [md`output 1: $x + 2y$`, md`output 2: $xy$`],
      cols: [md`$\partial / \partial x$`, md`$\partial / \partial y$`],
      cells: c => c.a1J.map(r => r.map(v => ({ value: v }))),
      hints: [c => md`The second row is $(y,\ x)$ evaluated at $x = ${c.a1P[0]}$, $y = ${c.a1P[1]}$.`],
      feedback: {
        right: c => md`$J = \begin{pmatrix} 1 & 2 \\ y & x \end{pmatrix} = ${mat(c.a1J)}$ at $${vec(c.a1P)}$. The first row is constant because the first output is linear; the second row depends on the point.`,
        wrong: c => md`Row 1 holds the partial derivatives of $x + 2y$, which are $1$ and $2$. Row 2 holds those of $xy$, which are $y$ and $x$: at $${vec(c.a1P)}$ that is ${c.a1P[1]} and ${c.a1P[0]}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'jacobian-shape-3-to-2',
      title: 'The shape',
      body: md`A function $f$ takes **3** inputs and returns **2** outputs. What is the shape of its Jacobian?`,
      options: [
        { text: '2 × 3 (two rows, three columns)', correct: true, why: md`One row per output, one column per input. Only then does $J h$ make sense: a nudge $h$ with 3 entries goes in, a change with 2 entries comes out.` },
        { text: '3 × 2 (three rows, two columns)', misconception: 'jacobian-shape', why: md`That is the wrong way round. The Jacobian multiplies an input nudge with 3 entries, so it needs 3 columns, and the result has one entry per output, so it needs 2 rows.` },
        { text: '3 × 3', why: md`A square matrix would return 3 numbers, but $f$ has only 2 outputs to change.` },
        { text: '2 × 2', why: md`A matrix with 2 columns cannot multiply a nudge of 3 inputs.` },
      ],
      hints: [md`$J$ multiplies a small change of the inputs and returns the change of the outputs. How many entries does each have?`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'build-jacobian',
      title: 'Build one from its columns',
      body: c => md`
Take $f(x, y) = (x^2 + y,\ \ 3x - y^2)$ and the point $${vec(c.b1P)}$.

Drag the tips of the two column arrows so that the matrix $J$ in the figure is the Jacobian of $f$ at that point. The grid then shows how $f$ distorts a small neighbourhood of the point.`,
      widget: c => ({
        type: 'linmap',
        params: { mode: 'transform', matrix: [[1, 0], [0, 1]], matrixName: 'J', columnLabels: ['∂f/∂x', '∂f/∂y'], editable: true, animate: false, showDet: false, range: 4, snap: 0.5 },
      }),
      check: (c, w) => (same(w.matrix, c.b1J) ? true
        : same(w.matrix, c.b1T) ? { ok: false, msg: 'Rows and columns are swapped. Each column holds the partial derivatives with respect to one input; each row belongs to one output.' }
        : { ok: false, msg: 'Not yet. The first column is the pair of partial derivatives with respect to x, the second with respect to y, both evaluated at the point.' }),
      solution: c => ({ matrix: c.b1J }),
      hints: [
        md`Column 1 is $(\partial f_1/\partial x,\ \partial f_2/\partial x) = (2x,\ 3)$. Column 2 is $(\partial f_1/\partial y,\ \partial f_2/\partial y) = (1,\ -2y)$.`,
        c => md`At $${vec(c.b1P)}$ the columns are $${vec(column(c.b1J, 0))}$ and $${vec(column(c.b1J, 1))}$.`,
      ],
      feedback: {
        right: c => md`$J = \begin{pmatrix} 2x & 1 \\ 3 & -2y \end{pmatrix} = ${mat(c.b1J)}$ at $${vec(c.b1P)}$. The first column, $${vec(column(c.b1J, 0))}$, is where a unit nudge of $x$ sends the output; the second, $${vec(column(c.b1J, 1))}$, does the same for $y$.`,
        wrong: md`Work out the four partial derivatives, evaluate them at the point, and place them column by column.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'chain-product',
      title: 'Two stages',
      body: c => md`
A first function $f$ maps $(x, y)$ to $(u, v)$. A second function $g$ maps $(u, v)$ to $(r, s)$.

At the point of interest, $J_f = ${mat(c.Jf)}$. At the point that $f$ hands on to $g$, $J_g = ${mat(c.Jg)}$.

Fill in the Jacobian of the composition $g(f(x, y))$.`,
      rows: ['output r', 'output s'],
      cols: [md`$\partial / \partial x$`, md`$\partial / \partial y$`],
      cells: c => c.chain.map(r => r.map(v => ({ value: v }))),
      hints: [md`The chain rule is the matrix product $J_g\,J_f$, with the function applied first on the right.`, c => md`Top left entry: row 1 of $J_g$ times column 1 of $J_f$, $${c.Jg[0][0]} \cdot ${c.Jf[0][0]} + ${c.Jg[0][1]} \cdot ${c.Jf[1][0]}$.`],
      feedback: {
        right: c => md`$J_g J_f = ${mat(c.Jg)}${mat(c.Jf)} = ${mat(c.chain)}$. For instance, a unit nudge of $x$ changes $(u, v)$ by $${vec(column(c.Jf, 0))}$, and $J_g$ turns that into a change of $${vec(column(c.chain, 0))}$ in $(r, s)$.`,
        wrong: c => md`Multiply $J_g J_f$ in that order. The other order, $J_f J_g = ${mat(c.chainWrong)}$, answers a different question (applying $g$ first).`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'jacobian-area-factor',
      title: 'Area scale factor',
      body: c => md`
Take the map $g(x, y) = (x^2,\ x + y)$. Find its Jacobian at $${vec(c.areaP)}$ and use its determinant. A tiny patch around that point has area ${c.areaA}. What is the area of its image, approximately?`,
      answer: c => ({ value: c.areaImage, tol: 0.001 }),
      hints: [c => md`$J = \begin{pmatrix} 2x & 0 \\ 1 & 1 \end{pmatrix}$, which at $x = ${c.areaP[0]}$ has determinant $2x \cdot 1 - 0 \cdot 1$.`],
      feedback: {
        right: c => md`$\det J = ${c.areaDet}$, so the area becomes $${c.areaA} \cdot ${c.areaDet} = ${t(c.areaImage)}$. It is only approximate: the factor changes from point to point, and the patch must be small.`,
        wrong: c => md`Area scales by $|\det J|$, not by the entries. $\det J = ${c.areaDet}$ here; multiply it by ${c.areaA}.`,
      },
    },
    {
      kind: 'table', phase: 'transfer', id: 'quadratic-form-gradient',
      title: 'A matrix expression inside a loss',
      body: c => md`
Losses built from squared errors contain expressions of the form $L(w) = w^\top A w$ with a symmetric matrix $A$. For

$$A = ${mat(c.Q)}$$

this is $L(w) = 2w_1^2 + 2w_1 w_2 + 3w_2^2$.

There is an identity for its gradient: $\nabla L = 2Aw$ when $A$ is symmetric (in general, $(A + A^\top)w$). With the row convention the gradient is the transpose of this column, $2w^\top A$; the entries are the same. It is the matrix version of "the derivative of $a w^2$ is $2aw$".

Use it to find the gradient at $w = ${vec(c.w)}$.`,
      rows: [md`$\partial L / \partial w_1$`, md`$\partial L / \partial w_2$`],
      cols: c => [`at w = ${vec(c.w)}`],
      cells: c => c.qGrad.map(v => [{ value: v }]),
      hints: [c => md`First compute $Aw = ${mat(c.Q)}${col(c.w)}$, then double it.`, md`You can check with the written-out form: $\partial L/\partial w_1 = 4w_1 + 2w_2$ and $\partial L/\partial w_2 = 2w_1 + 6w_2$.`],
      feedback: {
        right: c => md`$Aw = ${col(c.Qw)}$, so $\nabla L = 2Aw = ${col(c.qGrad)}$. Differentiating the written-out form gives the same: $(4w_1 + 2w_2,\ 2w_1 + 6w_2) = ${vec(c.qGrad)}$. With this identity and "the Jacobian of $Ax$ is $A$", whole matrix expressions can be differentiated without writing out a single component.`,
        wrong: c => md`$Aw = ${mat(c.Q)}${col(c.w)} = ${col(c.Qw)}$. The gradient is twice that. Check against $\partial L/\partial w_1 = 4w_1 + 2w_2$ at $w = ${vec(c.w)}$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-jacobian',
      title: 'From memory',
      body: md`Without looking back: what is the Jacobian of a function from $n$ inputs to $m$ outputs, what shape does it have, what does it approximate, and what is the chain rule for a composition?`,
      model: md`
The Jacobian is the matrix of all partial derivatives, with entry $\partial f_i / \partial x_j$ in row $i$, column $j$. It has $m$ rows (one per output) and $n$ columns (one per input). It is the best linear approximation of $f$ near a point: $f(p + h) \approx f(p) + Jh$, good for small $h$ only.

For a composition, the Jacobians multiply: $J_{g \circ f}(x) = J_g(f(x))\,J_f(x)$, with $J_g$ evaluated at the output of $f$ and the function applied first on the right.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The **Jacobian** of $f$ collects all partial derivatives: row $i$, column $j$ holds $\partial f_i / \partial x_j$.
- Its shape is **outputs × inputs**: $m \times n$ for a function from $n$ inputs to $m$ outputs. A single output gives a row, the gradient (a row vector, the convention used here).
- For a square Jacobian, $|\det J|$ is the factor by which a small patch of area (or volume) is scaled.
- It is the best local linear map: $f(p + h) \approx f(p) + Jh$ for small $h$.
- **Chain rule**: $J_{g \circ f}(x) = J_g(f(x))\,J_f(x)$. Jacobians along a chain multiply, each evaluated where its function operates.
- Two identities: the Jacobian of $Ax$ is $A$, and the gradient of $x^\top A x$ is $(A + A^\top)x$, which is $2Ax$ for symmetric $A$.

Next: gradients of whole matrices, then applying the chain rule through a long computation efficiently, which is what backpropagation does.`,
    },
  ],
};
