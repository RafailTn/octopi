import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const r2 = x => Math.round(x * 100) / 100 + 0;
const vec = v => `(${v.join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const mat2 = M => mat(M.map(r => r.map(r2)));

export default {
  id: 'mm14-svd',
  title: 'The singular value decomposition',
  track: 'maths',
  minutes: 15,
  question: 'Some matrices have too few eigenvectors, and matrices that are not square have none. Is there a way to describe what any matrix does using only turns and stretches?',
  summary: 'Read any matrix as a turn, a stretch along the axes and another turn, find its singular values from AᵀA, and tell them apart from eigenvalues.',
  prereqs: ['mm10-rotations', 'mm12-eigenvectors', 'mm13-cholesky-diagonalisation'],
  sources: [{ book: 'mml', chapter: 4, section: '4.5' }],
  misconceptions: {
    'singular-value-negative': 'Allowing a singular value to be negative, as an eigenvalue can be',
    'svd-needs-square': 'Thinking only square or diagonalisable matrices have a singular value decomposition',
    'circle-to-parallelogram': 'Expecting a linear map to turn a circle into a shape with corners',
    'singular-vector-sign-fixed': 'Treating the sign of a singular vector as determined by the matrix',
  },

  setup({ E }) {
    const L = E.linalg;
    const h = Math.SQRT1_2;
    const stretch = (M, w) => L.norm(L.matvec(M, w)) / L.norm(w);
    const svals = M => L.svd(M).S.map(tidy);

    // The matrix of the hook and the figures: a turn of 45 degrees, a stretch (3, 1), another turn of 45 degrees.
    const A = [[1, -2], [2, -1]];
    const eA = L.eig2(A);
    const U = L.rotation2(Math.PI / 4), V = L.rotation2(-Math.PI / 4), Vt = L.transpose(V);
    const Sig = [[3, 0], [0, 1]];
    const SVt = L.matmul(Sig, Vt);
    const USVt = L.matmul(U, SVt);
    const sA = svals(A);
    const v1 = [h, -h], v2 = [h, h];
    const u1 = [h, h], u2 = [-h, h];
    const wStart = [1.5, 0.5], wBest = [1, -1], wLeast = [1, 1];
    const AwBest = L.matvec(A, wBest), AwLeast = L.matvec(A, wLeast);

    // Worked example.
    const G = [[2, 2], [-1, 2]];
    const GtG = L.matmul(L.transpose(G), G);
    const eG = L.eig2(G), eGtG = L.eigSym(GtG);
    const sG = svals(G);

    // Supported practice.
    const H = [[3, -1], [1, -3]];
    const HtH = L.matmul(L.transpose(H), H);
    const sH = svals(H);

    // Symmetric with a negative eigenvalue.
    const S = [[1, 2], [2, 1]];
    const eS = L.eigSym(S), sS = svals(S);
    const sFlip = [1, -1], SsFlip = L.matvec(S, sFlip);

    // A shear: eigenvalues both 1, yet it stretches.
    const shear0 = [[1, 0.5], [0, 1]], shear2 = [[1, 2], [0, 1]];
    const sShear0 = L.svd(shear0).S, sShear2 = L.svd(shear2).S;
    const eShear2 = L.eig2(shear2);

    // Signs of singular vectors.
    const neg = M => M.map(r => r.map(x => -x));
    const flipBoth = L.matmul(L.matmul(neg(U).map((r, i) => [r[0], U[i][1]]), Sig), L.transpose(neg(V).map((r, i) => [r[0], V[i][1]])));
    const flipOne = L.matmul(L.matmul(neg(U).map((r, i) => [r[0], U[i][1]]), Sig), Vt);

    // Transfer: a layer that is not square.
    const W = [[2, 2], [1, 0], [0, 1]];
    const WtW = L.matmul(L.transpose(W), W);
    const sW = svals(W);
    const eps = 0.1;
    const dWorst = [h * eps, h * eps], dBest = [h * eps, -h * eps];
    const changeWorst = L.norm(L.matvec(W, dWorst)), changeBest = L.norm(L.matvec(W, dBest));

    return {
      A, eA, trA: L.trace(A), detA: L.det(A), U, V, Vt, Sig, SVt, USVt, sA, v1, v2, u1, u2, stretch,
      wStart, wBest, wLeast, AwBest, AwLeast, stretchStart: stretch(A, wStart), stretchBest: stretch(A, wBest), stretchLeast: stretch(A, wLeast),
      Av1: L.matvec(A, v1), Av2: L.matvec(A, v2), Vtv1: L.matvec(Vt, v1), Vtv2: L.matvec(Vt, v2), SVtv1: L.matvec(SVt, v1),
      G, GtG, eG, eGtG, sG, trGtG: L.trace(GtG), detGtG: L.det(GtG), trG: L.trace(G), detG: L.det(G),
      H, HtH, sH, trHtH: L.trace(HtH), detHtH: L.det(HtH),
      S, eS, sS, sFlip, SsFlip,
      shear0, shear2, sShear0, sShear2, eShear2,
      flipBoth, flipOne,
      W, WtW, sW, trWtW: L.trace(WtW), detWtW: L.det(WtW), eps, changeWorst, changeBest,
    };
  },

  claims: [
    c => c.eA.real === false && c.trA === 0 && Math.abs(c.detA - 3) < 1e-9,
    c => c.sA[0] === 3 && c.sA[1] === 1,
    c => c.USVt.every((r, i) => r.every((v, j) => Math.abs(v - c.A[i][j]) < 1e-12)),
    c => Math.abs(c.stretchBest - 3) < 1e-12 && Math.abs(c.stretchLeast - 1) < 1e-12 && c.stretchStart < 2.9,
    c => c.AwBest[0] === 3 && c.AwBest[1] === 3 && c.AwLeast[0] === -1 && c.AwLeast[1] === 1,
    c => c.wBest[0] * c.wLeast[0] + c.wBest[1] * c.wLeast[1] === 0 && c.AwBest[0] * c.AwLeast[0] + c.AwBest[1] * c.AwLeast[1] === 0,
    c => [0, 1].every(i => Math.abs(c.Av1[i] - 3 * c.u1[i]) < 1e-12 && Math.abs(c.Av2[i] - c.u2[i]) < 1e-12),
    c => Math.abs(c.Vtv1[0] - 1) < 1e-12 && Math.abs(c.Vtv1[1]) < 1e-12 && Math.abs(c.Vtv2[0]) < 1e-12 && Math.abs(c.Vtv2[1] - 1) < 1e-12,
    c => Math.abs(c.SVtv1[0] - 3) < 1e-12 && Math.abs(c.SVtv1[1]) < 1e-12,
    c => c.GtG[0][0] === 5 && c.GtG[0][1] === 2 && c.GtG[1][1] === 8 && c.trGtG === 13 && Math.abs(c.detGtG - 36) < 1e-9,
    c => Math.abs(c.eGtG.values[0] - 9) < 1e-9 && Math.abs(c.eGtG.values[1] - 4) < 1e-9 && c.sG[0] === 3 && c.sG[1] === 2,
    c => c.eG.real === false && c.trG === 4 && Math.abs(c.detG - 6) < 1e-9,
    c => c.HtH[0][0] === 10 && c.HtH[0][1] === -6 && c.HtH[1][1] === 10 && c.trHtH === 20 && Math.abs(c.detHtH - 64) < 1e-9 && c.sH[0] === 4 && c.sH[1] === 2,
    c => Math.abs(c.eS.values[0] - 3) < 1e-9 && Math.abs(c.eS.values[1] + 1) < 1e-9 && c.sS[0] === 3 && c.sS[1] === 1,
    c => c.SsFlip[0] === -1 && c.SsFlip[1] === 1,
    c => c.sShear0[0] < 2 && c.sShear2[0] > 2 && c.eShear2.values[0].re === 1 && c.eShear2.values[1].re === 1 && c.eShear2.vectors[1] === null,
    c => Math.abs(c.sShear2[0] * c.sShear2[1] - 1) < 1e-9,
    c => c.flipBoth.every((r, i) => r.every((v, j) => Math.abs(v - c.A[i][j]) < 1e-12)) && Math.abs(c.flipOne[0][0] - c.A[0][0]) > 0.5,
    c => c.WtW[0][0] === 5 && c.WtW[0][1] === 4 && c.WtW[1][1] === 5 && c.trWtW === 10 && Math.abs(c.detWtW - 9) < 1e-9 && c.sW[0] === 3 && c.sW[1] === 1,
    c => Math.abs(c.changeWorst - 0.3) < 1e-12 && Math.abs(c.changeBest - 0.1) < 1e-12,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'A matrix with no eigenvectors',
      body: c => md`
The matrix

$$A = ${mat(c.A)}$$

has trace ${c.trA} and determinant ${fmt(c.detA, 0)}, so $\lambda^2 + ${fmt(c.detA, 0)} = 0$ has no real solution: $A$ turns **every** arrow, and eigenvectors cannot describe it.

Take all the arrows of length 1. Their tips form the unit circle. Apply $A$ to each of them. What shape do the tips of the results form?`,
      options: [
        { text: 'An ellipse', correct: true, why: md`Every 2×2 matrix with a non-zero determinant sends the unit circle to an ellipse centred at the origin (a circle is the special case of equal axes).` },
        { text: 'A circle again, because A acts like a rotation', why: md`A rotation would keep all lengths. This matrix changes lengths, and by different amounts in different directions.` },
        { text: 'A parallelogram, like the image of the unit square', misconception: 'circle-to-parallelogram', why: md`The unit square goes to a parallelogram because straight edges stay straight. A circle has no straight edges or corners, and a linear map cannot create any.` },
      ],
      reveal: md`The image is an ellipse. That means some arrows of length 1 come out longer than others. Next you will look for the one that is stretched most.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Which direction is stretched most?',
      body: c => md`
The dashed circle holds the tips of all arrows of length 1, and the solid curve holds the tips of their images under $A$.

The dotted arrow is $w$ and the solid arrow with the same colour is $Aw$. The **stretch** of $w$ is the length of $Aw$ divided by the length of $w$, a number that depends on the direction of $w$ and not on how long it is.

Drag the tip of $w$ around and watch the stretch.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.A, matrixName: 'A', columnLabels: ['Ae₁', 'Ae₂'], editable: false, animate: false, showDet: false, showUnitCircle: true, range: 4, snap: 0.25,
          vectors: [{ id: 'w', value: c.wStart, label: 'w', color: 2, draggable: true }],
          readout: (s, info) => {
            const n = Math.hypot(s.w[0], s.w[1]);
            if (!(n > 0)) return 'w is the zero arrow: it has no direction.';
            const m = info.images.w, st = Math.hypot(m[0], m[1]) / n;
            return `length of w = ${num(n, 2)} · length of Aw = ${num(Math.hypot(m[0], m[1]), 2)} · stretch = **${num(st, 2)}**`;
          },
          out: (s, info) => ({ len: Math.hypot(s.w[0], s.w[1]), stretch: Math.hypot(info.images.w[0], info.images.w[1]) / (Math.hypot(s.w[0], s.w[1]) || 1) }),
        },
      }),
      goal: 'Find a direction for w in which the stretch is as large as it can be.',
      done: (c, w) => w.len > 0 && w.stretch > c.sA[0] - 1e-6,
      solution: c => ({ w: c.wBest }),
      feedback: {
        right: c => md`
Along $${vec(c.wBest)}$ the stretch is **${c.sA[0]}**, and no direction does better: $A${vec(c.wBest)} = ${vec(c.AwBest)}$. That image points along the long axis of the ellipse.

The smallest stretch, **${c.sA[1]}**, is in the perpendicular direction: $A${vec(c.wLeast)} = ${vec(c.AwLeast)}$, along the short axis.

Notice that the two inputs are perpendicular, and their two images are perpendicular as well.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Move 1: a turn',
      body: c => md`
What $A$ does can be done in three simple moves. Call the most-stretched and least-stretched input directions, at length 1, $v_1 = ${vec(c.v1.map(r2))}$ and $v_2 = ${vec(c.v2.map(r2))}$.

The first move turns the plane so that $v_1$ lands on the horizontal axis and $v_2$ on the vertical axis. Here that is a turn by 45°. The matrix doing it has $v_1$ and $v_2$ as its **rows**: it is $V^\top$, where $V$ has them as columns.

A turn changes no lengths, so the circle is still the same circle.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.Vt, editable: false, animate: false, showDet: false, showUnitCircle: true, range: 4, columnLabels: ['e₁ now', 'e₂ now'],
          vectors: [{ id: 'v', value: c.v1, label: 'v₁', color: 2 }],
          matrixName: 'turned ',
          readout: () => `after move 1 (the turn $V^\\top$): $v_1$ sits at $(1, 0)$`,
        },
      }),
    },
    {
      kind: 'read', phase: 'name',
      title: 'Move 2: a stretch along the axes',
      body: c => md`
The second move stretches along the coordinate axes: by ${c.sA[0]} horizontally and by ${c.sA[1]} vertically. Its matrix is diagonal:

$$\Sigma = ${mat(c.Sig)}$$

Now $v_1$ has been carried to $(${c.sA[0]}, 0)$ and $v_2$ to $(0, ${c.sA[1]})$. The circle has become an ellipse with the right lengths, ${c.sA[0]} and ${c.sA[1]}, but its axes still lie along the coordinate axes.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.SVt, editable: false, animate: false, showDet: false, showUnitCircle: true, range: 4, columnLabels: ['e₁ now', 'e₂ now'],
          vectors: [{ id: 'v', value: c.v1, label: 'v₁', color: 2 }],
          matrixName: 'stretched ',
          readout: () => `after moves 1 and 2 (the turn $V^\\top$, then the stretch $\\Sigma$): $v_1$ sits at $(${c.sA[0]}, 0)$`,
        },
      }),
    },
    {
      kind: 'predict', phase: 'name',
      title: 'Move 3',
      body: c => md`
After the turn and the stretch, $v_1$ sits at $(${c.sA[0]}, 0)$ and $v_2$ at $(0, ${c.sA[1]})$.

The matrix $A$ itself sends $v_1$ to $${vec(c.Av1.map(r2))}$ and $v_2$ to $${vec(c.Av2.map(r2))}$.

What kind of third move finishes the job?`,
      options: [
        { text: 'Another turn', correct: true, why: md`The lengths, 3 and 1, are already right, and the two arrows are perpendicular both before and after. Only their direction is off, and a turn fixes direction without touching lengths or angles.` },
        { text: 'A second stretch along the axes', why: md`A stretch along the axes keeps $(3, 0)$ on the horizontal axis. It cannot move it onto the diagonal.` },
        { text: 'A shear', why: md`A shear would change the angle between the two arrows, but they are perpendicular now and must stay perpendicular.` },
      ],
      reveal: c => md`
The third move is a turn, here by another 45°, with matrix $U$. Altogether

$$A = U\,\Sigma\,V^\top$$

read from right to left: turn, stretch along the axes, turn. This is the **singular value decomposition** (SVD) of $A$. $U$ and $V$ are orthogonal matrices (turns, possibly combined with a mirror flip) and $\Sigma$ is diagonal with entries that are never negative.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'The names',
      body: c => md`
The figure shows $A$ itself, with the two semi-axes of the ellipse marked.

- The [[d:singular values]] $\qd{\sigma_1} \ge \qd{\sigma_2} \ge 0$ are the diagonal entries of $\Sigma$: the lengths of the semi-axes, the largest and smallest stretch.
- The **right singular vectors** $v_1, v_2$ (columns of $V$) are perpendicular inputs of length 1.
- The **left singular vectors** $u_1, u_2$ (columns of $U$) are the perpendicular directions of the semi-axes.

They are tied together by

$$A\,v_i = \qd{\sigma_i}\,u_i$$

Unlike $A = PDP^{-1}$, which uses one basis that need not be perpendicular and may not exist, the SVD uses **two** orthonormal bases, one for inputs and one for outputs. In return it exists for **every** matrix, of any shape: for an $m \times n$ matrix, $U$ is $m \times m$, $V$ is $n \times n$ and $\Sigma$ is $m \times n$.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.A, matrixName: 'A', columnLabels: ['Ae₁', 'Ae₂'], editable: false, animate: false, showDet: false, showUnitCircle: true, showSvd: true, range: 4,
          readout: () => `$A = U\\Sigma V^\\top$: the semi-axes have lengths $\\sigma_1 = ${c.sA[0]}$ and $\\sigma_2 = ${c.sA[1]}$`,
        },
      }),
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Find the singular values of $G = ${mat(c.G)}$.`,
      lines: [
        c => md`Multiply the SVD by its own transpose: $G^\top G = V\Sigma^\top U^\top U \Sigma V^\top = V\,\Sigma^\top\Sigma\,V^\top$. This is a diagonalisation of the symmetric matrix $G^\top G$: its eigenvalues are $\sigma_1^2, \sigma_2^2$ and its eigenvectors are the right singular vectors.`,
        c => md`Compute it: $G^\top G = ${mat(c.G[0].map((_, j) => c.G.map(r => r[j])))}${mat(c.G)} = ${mat(c.GtG)}$.`,
        c => md`Its trace is ${c.trGtG} and its determinant is ${fmt(c.detGtG, 0)}, so its eigenvalues solve $\lambda^2 - ${c.trGtG}\lambda + ${fmt(c.detGtG, 0)} = 0$: $\lambda = ${fmt(c.eGtG.values[0], 0)}$ or $\lambda = ${fmt(c.eGtG.values[1], 0)}$.`,
        c => md`Take square roots: $\sigma_1 = ${c.sG[0]}$ and $\sigma_2 = ${c.sG[1]}$. No arrow is stretched by more than ${c.sG[0]} or by less than ${c.sG[1]}.`,
        c => md`Compare with eigenvalues: $G$ has trace ${c.trG} and determinant ${fmt(c.detG, 0)}, and $\lambda^2 - ${c.trG}\lambda + ${fmt(c.detG, 0)} = 0$ has no real solution. $G$ has no real eigenvalues at all, but it has singular values. Their product, ${c.sG[0] * c.sG[1]}, is the size of the determinant.`,
      ],
      ask: md`In line 1, why do $U$ and $U^\top$ drop out of $G^\top G$?`,
      options: [
        { text: 'U is an orthogonal matrix, so UᵀU is the identity', correct: true, why: md`$G^\top G$ compares lengths of outputs, and the final turn $U$ changes no lengths. Only the first turn and the stretch are left, with the stretch applied twice.` },
        { text: 'G is symmetric, so U and V are the same matrix', misconception: 'slip', why: md`$G$ is not symmetric. $G^\top G$ is symmetric whatever $G$ is, which is why it can always be diagonalised.` },
        { text: 'The singular values of G are its eigenvalues, so no turn is involved', misconception: 'eigen-is-singular', why: md`$G$ has no real eigenvalues. The singular values come from the eigenvalues of $G^\top G$, a different matrix.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'singular-values-from-ata', support: true,
      title: 'Singular values by hand',
      body: c => md`
The singular values of a matrix $H$ are the square roots of the eigenvalues of $H^\top H$, and the eigenvalues of a 2×2 matrix add up to its trace and multiply to its determinant.

For $H = ${mat(c.H)}$, the product is $H^\top H = ${mat(c.HtH)}$. Fill in the steps.`,
      rows: ['trace of $H^\\top H$', 'determinant of $H^\\top H$', 'larger singular value $\\sigma_1$', 'smaller singular value $\\sigma_2$'],
      cols: ['value'],
      cells: c => [[{ value: c.trHtH, tol: 0.01 }], [{ value: c.detHtH, tol: 0.01 }], [{ value: c.sH[0], tol: 0.01 }], [{ value: c.sH[1], tol: 0.01 }]],
      hints: [c => md`Trace: $${c.HtH[0][0]} + ${c.HtH[1][1]}$. Determinant: $${c.HtH[0][0]} \cdot ${c.HtH[1][1]} - (${c.HtH[0][1]})(${c.HtH[1][0]})$.`, c => md`Two numbers that add up to ${c.trHtH} and multiply to ${fmt(c.detHtH, 0)} are the eigenvalues of $H^\top H$. Take their square roots.`],
      feedback: {
        right: c => md`Trace ${c.trHtH}, determinant ${fmt(c.detHtH, 0)}: the eigenvalues of $H^\top H$ are ${c.sH[0] ** 2} and ${c.sH[1] ** 2}, so $\sigma_1 = ${c.sH[0]}$ and $\sigma_2 = ${c.sH[1]}$. $H$ sends the unit circle to an ellipse with semi-axes ${c.sH[0]} and ${c.sH[1]}.`,
        wrong: c => md`The eigenvalues of $H^\top H$ solve $\lambda^2 - ${c.trHtH}\lambda + ${fmt(c.detHtH, 0)} = 0$, which gives ${c.sH[0] ** 2} and ${c.sH[1] ** 2}. The singular values are the square roots of those, not the numbers themselves.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'singular-value-of-symmetric',
      title: 'A negative eigenvalue',
      body: c => md`
The symmetric matrix $S = ${mat(c.S)}$ has eigenvalues ${fmt(c.eS.values[0], 0)} and ${fmt(c.eS.values[1], 0)}.

What is its **smaller singular value** $\sigma_2$?`,
      answer: c => ({ value: c.sS[1], tol: 0.01 }),
      hints: [md`A singular value is a stretch: a length divided by a length.`, c => md`$S${vec(c.sFlip)} = ${vec(c.SsFlip)}$. How long is the result compared with the input?`],
      feedback: {
        right: c => md`$\sigma_2 = ${c.sS[1]}$. The eigenvalue ${fmt(c.eS.values[1], 0)} says that $${vec(c.sFlip)}$ is sent to $${vec(c.SsFlip)}$: flipped, with its length unchanged. A stretch cannot be negative, so the flip is carried by the singular vectors ($u_2 = -v_2$) and the singular value is ${c.sS[1]}. For a symmetric matrix the singular values are the eigenvalues without their signs. The two lists are equal only when the matrix is symmetric and has no negative eigenvalue.`,
        wrong: c => md`Singular values are never negative. $S${vec(c.sFlip)} = ${vec(c.SsFlip)}$: the arrow is flipped but keeps its length, so the stretch in that direction is 1, not ${fmt(c.eS.values[1], 0)}.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'shear-stretches',
      title: 'Eigenvalues 1, stretch above 2',
      body: c => md`
The figure shows a shear, $M = ${mat(c.shear0)}$. Both its eigenvalues are 1 and it has a single eigen-line, so it cannot be diagonalised. It still has an SVD: the ellipse and its semi-axes $\sigma_1$, $\sigma_2$ are drawn.

Drag the column tips to make a matrix whose eigenvalues are **both still 1** but whose largest singular value $\sigma_1$ is **above 2**.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.shear0, matrixName: 'M', columnLabels: ['col 1', 'col 2'], editable: true, animate: false, showDet: false, showEigen: true, showUnitCircle: true, showSvd: true, range: 4, snap: 0.5,
          readout: (s, info) => {
            const M = info.matrix, e = info.eigen;
            const ev = e.real ? `eigenvalues ${num(e.values[0], 2)} and ${num(e.values[1], 2)}` : 'no real eigenvalues';
            return `$M = \\begin{pmatrix} ${M[0][0]} & ${M[0][1]} \\\\ ${M[1][0]} & ${M[1][1]} \\end{pmatrix}$ · ${ev} · singular values **${num(info.singular[0], 2)}** and **${num(info.singular[1], 2)}**`;
          },
          out: (s, info) => ({ bothOne: info.eigen.real && Math.abs(info.eigen.values[0] - 1) < 1e-9 && Math.abs(info.eigen.values[1] - 1) < 1e-9, s1: info.singular[0] }),
        },
      }),
      check: (c, w) => {
        if (!w.bothOne) return { ok: false, msg: 'The eigenvalues are no longer both 1. Keep the trace at 2 and the determinant at 1.' };
        return w.s1 > 2 ? true : { ok: false, msg: `The largest singular value is ${num(w.s1, 2)}, not above 2.` };
      },
      solution: c => ({ matrix: c.shear2 }),
      hints: [md`A stronger shear keeps both eigenvalues at 1.`, md`Leave the first column at $(1, 0)$ and slide the tip of the second column sideways at height 1.`],
      feedback: {
        right: c => md`For example $${mat(c.shear2)}$ has eigenvalues 1 and 1 but singular values ${fmt(c.sShear2[0], 2)} and ${fmt(c.sShear2[1], 2)}: some arrows more than double in length and others shrink. Eigenvalues describe only the arrows that keep their direction. Singular values describe the largest and smallest stretch over **all** arrows. They are different numbers, and here only their product agrees (it is the size of the determinant, 1).`,
        wrong: md`Watch the readout: you need eigenvalues 1 and 1, and a first singular value above 2.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'singular-vector-signs',
      title: 'Two programs, two answers',
      body: c => md`
Two programs compute the SVD of the same matrix $A = ${mat(c.A)}$. Both report singular values ${c.sA[0]} and ${c.sA[1]}.

Program 1 reports $v_1 = ${vec(c.v1.map(r2))}$ and $u_1 = ${vec(c.u1.map(r2))}$. Program 2 reports $v_1 = ${vec(c.v1.map(x => r2(-x)))}$ and $u_1 = ${vec(c.u1.map(x => r2(-x)))}$.

Which program is right?`,
      options: [
        { text: 'Both: flipping the sign of v₁ and u₁ together gives another valid SVD of the same matrix', correct: true, why: md`$A(-v_1) = \sigma_1(-u_1)$ holds exactly when $Av_1 = \sigma_1 u_1$ does, so the product $U\Sigma V^\top$ is unchanged. Singular vectors are fixed only up to such paired sign flips. The singular values are fixed.` },
        { text: 'Only one of them: the SVD of a matrix is unique', misconception: 'singular-vector-sign-fixed', why: md`The singular values are unique. The vectors are not: each pair $(u_i, v_i)$ can change sign together. Do not read meaning into the sign of a singular vector.` },
        { text: 'Neither: with a minus sign in the vectors, a singular value would have to be negative', misconception: 'singular-value-negative', why: md`The signs live in the vectors precisely so that the singular values can stay non-negative.` },
        { text: 'Both, and flipping only v₁ while keeping u₁ would also be fine', why: md`That breaks $Av_1 = \sigma_1 u_1$: the left side changes sign and the right side does not. The product $U\Sigma V^\top$ would no longer be $A$.` },
      ],
      hints: [md`Check the relation $Av_1 = \sigma_1 u_1$ for each program.`],
    },
    {
      kind: 'table', phase: 'transfer', id: 'layer-worst-case-change',
      title: 'How much can a small change in the input do?',
      body: c => md`
A linear layer of a model turns 2 inputs into 3 outputs by multiplying with

$$W = ${mat(c.W)}, \qquad W^\top W = ${mat(c.WtW)}$$

$W$ is not square, so it has no eigenvalues. It does have singular values.

Someone changes the input by a small vector $\delta$ of length ${c.eps}, in a direction you do not know. The output then changes by $W\delta$. Fill in the singular values of $W$, and the largest and smallest possible length of the change in the output.`,
      rows: ['larger singular value $\\sigma_1$', 'smaller singular value $\\sigma_2$', 'largest possible change in the output', 'smallest possible change in the output'],
      cols: ['value'],
      cells: c => [[{ value: c.sW[0], tol: 0.01 }], [{ value: c.sW[1], tol: 0.01 }], [{ value: c.changeWorst, tol: 0.005 }], [{ value: c.changeBest, tol: 0.005 }]],
      hints: [c => md`$W^\top W$ has trace ${c.trWtW} and determinant ${fmt(c.detWtW, 0)}. Its eigenvalues are the squares of the singular values.`, md`The singular values are the largest and the smallest stretch that $W$ applies to any input direction.`],
      feedback: {
        right: c => md`The eigenvalues of $W^\top W$ are ${c.sW[0] ** 2} and ${c.sW[1] ** 2}, so $\sigma_1 = ${c.sW[0]}$ and $\sigma_2 = ${c.sW[1]}$. A change of length ${c.eps} in the input becomes a change of length between ${fmt(c.changeBest, 1)} and ${fmt(c.changeWorst, 1)} in the output, depending on its direction. The largest singular value is the worst case. That is why it is used to measure how sensitive a layer is to noise or to deliberately chosen perturbations of its input.`,
        wrong: c => md`The eigenvalues of $W^\top W$ add up to ${c.trWtW} and multiply to ${fmt(c.detWtW, 0)}: they are ${c.sW[0] ** 2} and ${c.sW[1] ** 2}. The singular values are their square roots. The change in the output is $W\delta$, whose length is the length of $\delta$ times a stretch between $\sigma_2$ and $\sigma_1$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-svd',
      title: 'From memory',
      body: md`Without looking back: what are the three factors of a singular value decomposition, what do the singular values mean in the picture of the unit circle, and how do they differ from eigenvalues?`,
      model: md`
The SVD writes any matrix as $A = U\Sigma V^\top$: a turn ($V^\top$), a stretch along the axes ($\Sigma$, diagonal), and another turn ($U$), where $U$ and $V$ are orthogonal. The unit circle is sent to an ellipse, and the singular values are the lengths of its semi-axes: the largest and smallest stretch of any arrow. They are the square roots of the eigenvalues of $A^\top A$.

Singular values are never negative and exist for every matrix, including ones that are not square or cannot be diagonalised. Eigenvalues describe only arrows that keep their direction, and may be negative, complex or too few. The two agree only for symmetric matrices with no negative eigenvalues. Singular vectors are fixed only up to sign.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- **SVD**: every matrix is $A = U\Sigma V^\top$, a turn, a stretch along the axes, and a turn. $U$ and $V$ are orthogonal and $\Sigma$ is diagonal with non-negative entries.
- The **singular values** are the semi-axes of the ellipse that the unit circle becomes: the largest and the smallest stretch. $Av_i = \sigma_i u_i$.
- Compute them as the square roots of the eigenvalues of $A^\top A$.
- Singular values are **not** eigenvalues. A shear has eigenvalues 1 and 1 but stretches some arrows. The two lists agree only for a symmetric matrix with no negative eigenvalue.
- Every matrix has an SVD, whatever its shape, and its singular vectors are fixed only up to sign.

Next: keeping only the largest singular values to approximate a matrix with a simpler one. Later, the same decomposition applied to data gives principal component analysis.`,
    },
  ],
};
