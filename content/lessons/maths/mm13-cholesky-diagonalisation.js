import { md, fmt, num } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const vec = v => `(${v.join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const col = v => `\\begin{pmatrix} ${v.join(' \\\\ ')} \\end{pmatrix}`;
const column = (M, j) => M.map(r => r[j]);

export default {
  id: 'mm13-cholesky-diagonalisation',
  title: 'Cholesky and diagonalisation',
  track: 'maths',
  minutes: 16,
  question: 'How do you rewrite a matrix as a product of simpler matrices, so that taking powers, solving equations and drawing correlated random numbers become easy?',
  summary: 'Split a matrix into eigenvector pieces to write it as PDP⁻¹ and take powers, say when that is possible, and factor a symmetric positive definite matrix as LLᵀ to solve equations and to generate correlated data.',
  prereqs: ['mm06-linear-maps', 'mm10-rotations', 'mm12-eigenvectors'],
  sources: [{ book: 'mml', chapter: 4, section: '4.3' }, { book: 'mml', chapter: 4, section: '4.4' }],
  misconceptions: {
    'matrix-power-entrywise': 'Taking a power of a matrix by raising each entry to that power',
    'singular-not-diagonalisable': 'Thinking a matrix with determinant 0 cannot be diagonalised',
    'repeated-eigenvalue-not-diagonalisable': 'Thinking a repeated eigenvalue always rules out diagonalisation',
    'cholesky-any-symmetric': 'Expecting a Cholesky factor for a symmetric matrix that is not positive definite',
    'power-by-largest-eigenvalue': 'Scaling the whole vector by one eigenvalue when it is not an eigenvector',
  },

  setup({ E }) {
    const L = E.linalg;
    const eig = M => {
      const e = L.eig2(M);
      return { real: e.real, values: e.values.map(z => z.re), vectors: e.vectors };
    };
    const power = (M, x, k) => { let p = x.slice(); for (let i = 0; i < k; i++) p = L.matvec(M, p); return p; };

    // The matrix of the hook, the figure and the worked example.
    const A = [[1, 1], [-2, 4]];
    const eA = eig(A);
    const v1 = [1, 2], v2 = [1, 1];
    const lam = eA.values.map(tidy);
    const P = [[v1[0], v2[0]], [v1[1], v2[1]]];
    const Pinv = L.inverse(P).map(r => r.map(tidy));
    const D = [[lam[0], 0], [0, lam[1]]];
    const PDPinv = L.matmul(L.matmul(P, D), Pinv).map(r => r.map(tidy));
    const coords = w => L.matvec(Pinv, w).map(tidy);

    const x0 = [2, 3];                     // hook and explore target: one of each piece
    const c0 = coords(x0);
    const Ax0 = L.matvec(A, x0);
    const wStart = v1.slice();             // the figure starts on an eigen-line

    const xe = [3, 5], kE = 4;             // worked example
    const ce = coords(xe);
    const powE = lam.map(l => l ** kE);
    const ceK = ce.map((c, i) => c * powE[i]);
    const AkxPieces = [ceK[0] * v1[0] + ceK[1] * v2[0], ceK[0] * v1[1] + ceK[1] * v2[1]];
    const AkxDirect = power(A, xe, kE);
    const entrywise = A.map(r => r.map(a => a ** kE));
    const A4 = [power(A, [1, 0], kE), power(A, [0, 1], kE)];   // columns of A^4

    // Unsupported practice: a power through the pieces.
    const B = [[4, 1], [2, 3]];
    const eB = eig(B);
    const lamB = eB.values.map(tidy);
    const b1 = [1, 1], b2 = [1, -2], xb = [2, -1], kB = 3;
    const Bk = power(B, xb, kB);
    const powB = lamB.map(l => l ** kB);
    const wrongB = xb.map(v => v * powB[0]);

    // Which matrix cannot be diagonalised.
    const shear = [[1, 1], [0, 1]], eShear = L.eig2(shear);
    const sing = [[1, 2], [2, 4]], eSing = eig(sing);
    const scal = [[3, 0], [0, 3]];

    // Symmetric matrices: perpendicular eigen-lines.
    const start = [[2, 1], [0, 3]];
    const eStart = eig(start);
    const sym = [[2, 1], [1, 3]];
    const eSym = L.eigSym(sym);
    const angleOf = vs => (vs.length === 2 ? (Math.acos(Math.min(1, Math.abs(vs[0][0] * vs[1][0] + vs[0][1] * vs[1][1]))) * 180) / Math.PI : NaN);

    // Cholesky: the named example, the supported practice, and solving.
    const S0 = [[9, 3], [3, 5]], L0 = L.cholesky(S0).map(r => r.map(tidy));
    const S1 = [[4, 2], [2, 5]], L1 = L.cholesky(S1).map(r => r.map(tidy));
    const rhs = [10, 9];
    const yS = [rhs[0] / L1[0][0], 0];
    yS[1] = (rhs[1] - L1[1][0] * yS[0]) / L1[1][1];
    const xS = [0, yS[1] / L1[1][1]];
    xS[0] = (yS[0] - L1[1][0] * xS[1]) / L1[0][0];
    const xDirect = L.solve(S1, rhs).map(tidy);

    // Which matrix has a Cholesky factor.
    const pd = [[2, 1], [1, 2]], indef = [[1, 2], [2, 1]], notSym = [[2, 1], [0, 2]], negDiag = [[-4, 0], [0, -1]];
    const ePd = L.eigSym(pd), eIndef = L.eigSym(indef);
    const Lpd = L.cholesky(pd);

    // Transfer: correlated draws from independent ones (simulated).
    const target = [[1, 0.8], [0.8, 1]];
    const Lt = L.cholesky(target).map(r => r.map(tidy));
    const rng = new E.RNG('mm13-cholesky-draws');
    const nZ = 200;
    const Z = Array.from({ length: nZ }, () => [rng.normal(0, 1), rng.normal(0, 1)]);
    const covOf = M => {
      const X = Z.map(z => L.matvec(M, z));
      return E.ml.covariance(X);
    };
    const covZ = covOf([[1, 0], [0, 1]]), covX = covOf(Lt);

    return {
      A, eA, v1, v2, lam, P, Pinv, D, PDPinv, coords, x0, c0, Ax0, wStart, Av1: L.matvec(A, v1), Av2: L.matvec(A, v2),
      xe, kE, ce, powE, ceK, AkxPieces, AkxDirect, entrywise, A4,
      B, eB, lamB, b1, b2, xb, kB, Bk, powB, wrongB, Bb1: L.matvec(B, b1), Bb2: L.matvec(B, b2),
      shear, eShear, sing, eSing, scal, start, eStart, sym, eSym, angleOf, symDot: tidy(L.dot(eSym.vectors[0], eSym.vectors[1])),
      S0, L0, S1, L1, L1t: L.transpose(L1), rhs, yS, xS, xDirect, LLt1: L.matmul(L1, L.transpose(L1)), LLt0: L.matmul(L0, L.transpose(L0)),
      pd, indef, notSym, negDiag, ePd, eIndef, Lpd, cholIndef: L.cholesky(indef), cholNeg: L.cholesky(negDiag),
      target, Lt, Z, nZ, covOf, covZ, covX,
    };
  },

  claims: [
    c => c.eA.real && c.lam[0] === 3 && c.lam[1] === 2,
    c => c.Av1[0] === 3 && c.Av1[1] === 6 && c.Av2[0] === 2 && c.Av2[1] === 2,
    c => c.PDPinv.every((r, i) => r.every((v, j) => v === c.A[i][j])),
    c => c.Pinv.flat().every(Number.isInteger),
    c => c.c0[0] === 1 && c.c0[1] === 1 && c.Ax0[0] === 5 && c.Ax0[1] === 8,
    c => c.coords(c.wStart)[0] === 1 && c.coords(c.wStart)[1] === 0,
    c => c.ce[0] === 2 && c.ce[1] === 1 && c.powE[0] === 81 && c.powE[1] === 16,
    c => c.AkxPieces[0] === c.AkxDirect[0] && c.AkxPieces[1] === c.AkxDirect[1] && c.AkxDirect[0] === 178 && c.AkxDirect[1] === 340,
    c => c.entrywise[0][0] !== c.A4[0][0] || c.entrywise[1][0] !== c.A4[0][1],
    c => c.lamB[0] === 5 && c.lamB[1] === 2 && c.Bb1[0] === 5 && c.Bb1[1] === 5 && c.Bb2[0] === 2 && c.Bb2[1] === -4,
    c => c.xb[0] === c.b1[0] + c.b2[0] && c.xb[1] === c.b1[1] + c.b2[1] && c.Bk[0] === 133 && c.Bk[1] === 109,
    c => c.eShear.real && c.eShear.vectors[1] === null && c.eShear.values[0].re === 1 && c.eShear.values[1].re === 1,
    c => Math.abs(c.eSing.values[0] - 5) < 1e-9 && Math.abs(c.eSing.values[1]) < 1e-9 && c.eSing.vectors[0] && c.eSing.vectors[1],
    c => c.eStart.real && c.angleOf(c.eStart.vectors) < 89 && Math.abs(c.symDot) < 1e-9,
    c => c.L0[0][0] === 3 && c.L0[1][0] === 1 && c.L0[1][1] === 2 && c.L0[0][1] === 0,
    c => c.L1[0][0] === 2 && c.L1[1][0] === 1 && c.L1[1][1] === 2,
    c => c.LLt1.every((r, i) => r.every((v, j) => Math.abs(v - c.S1[i][j]) < 1e-12)) && c.LLt0.every((r, i) => r.every((v, j) => Math.abs(v - c.S0[i][j]) < 1e-12)),
    c => c.yS[0] === 5 && c.yS[1] === 2 && c.xS[0] === 2 && c.xS[1] === 1 && c.xDirect[0] === 2 && c.xDirect[1] === 1,
    c => c.Lpd !== null && c.cholIndef === null && c.cholNeg === null && c.ePd.values[1] > 0 && Math.abs(c.eIndef.values[1] + 1) < 1e-9,
    c => c.Lt[0][0] === 1 && c.Lt[1][0] === 0.8 && c.Lt[1][1] === 0.6,
    c => Math.abs(c.covZ[0][1]) < 0.15 && Math.abs(c.covX[0][1] - 0.8) < 0.15 && Math.abs(c.covX[1][1] - 1) < 0.2,
  ],

  steps: [
    {
      kind: 'predict', phase: 'hook',
      title: 'Four steps from an ordinary start',
      body: c => md`
A process multiplies its state by the same matrix at every step:

$$A = ${mat(c.A)}$$

If the state were an eigenvector, each step would multiply it by its eigenvalue, and four steps would multiply it by the eigenvalue to the fourth power.

The state $x = ${vec(c.x0)}$ is **not** an eigenvector: $Ax = ${vec(c.Ax0)}$ points in a new direction. The eigenvalues of $A$ are ${c.lam[0]} and ${c.lam[1]}.

Can the eigenvalues still give you $A^4x$ without four matrix multiplications?`,
      options: [
        { text: 'Yes: split x into a part along each eigenvector, and let each part grow by its own eigenvalue', correct: true, why: md`Each part is an eigenvector, so each is only scaled, by its own factor. The figure shows this next.` },
        { text: 'No: the shortcut works only when x itself is an eigenvector', why: md`It works for any $x$ that can be written as a sum of eigenvectors, and for this matrix every $x$ can.` },
        { text: 'Yes: multiply x by the larger eigenvalue four times', why: md`That would keep $x$ on its own line, but $A$ turns $x$. One number cannot describe what happens to an arrow that is not an eigenvector.` },
      ],
      reveal: md`An arrow that is not an eigenvector can still be built from eigenvectors. Next you will do the split by hand.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Split, stretch, add',
      body: c => md`
The two dashed lines are the eigen-lines of $A$: along $v_1 = ${vec(c.v1)}$ the factor is ${c.lam[0]}, along $v_2 = ${vec(c.v2)}$ it is ${c.lam[1]}.

The thin path from the origin to $w$ has two legs, one along $v_1$ and one along $v_2$, which are the two **pieces** of $w$. The thick path does the same for $Aw$.

Drag $w$, or press Tab to focus its dot and move it with the arrow keys. Compare the two paths, piece by piece.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 380,
          handles: [{ id: 'w', axis: 'xy', value: c.wStart, snap: 1, clampX: [0, 3], clampY: [0, 4], label: 'the arrow w' }],
          view: s => {
            const w = s.w, [c1, c2] = c.coords(w);
            const p1 = [c1 * c.v1[0], c1 * c.v1[1]];
            const q1 = [c.lam[0] * p1[0], c.lam[0] * p1[1]];
            const Aw = [q1[0] + c.lam[1] * c2 * c.v2[0], q1[1] + c.lam[1] * c2 * c.v2[1]];
            return {
              x: [-1, 7], y: [-3, 10], xLabel: 'first entry', yLabel: 'second entry',
              curves: [
                { fn: x => (c.v1[1] / c.v1[0]) * x, color: 0, dash: true, width: 1.2, opacity: 0.7 },
                { fn: x => (c.v2[1] / c.v2[0]) * x, color: 1, dash: true, width: 1.2, opacity: 0.7 },
              ],
              texts: [
                { x: 4.2, y: 9.2, text: `line of v₁ (factor ${c.lam[0]})`, anchor: 'end' },
                { x: 5.3, y: 4.1, text: `line of v₂ (factor ${c.lam[1]})` },
              ],
              segments: [
                { x1: 0, y1: 0, x2: q1[0], y2: q1[1], color: 0, width: 7, opacity: 0.4 },
                { x1: q1[0], y1: q1[1], x2: Aw[0], y2: Aw[1], color: 1, width: 7, opacity: 0.4 },
                { x1: 0, y1: 0, x2: p1[0], y2: p1[1], color: 0, width: 2.4 },
                { x1: p1[0], y1: p1[1], x2: w[0], y2: w[1], color: 1, width: 2.4 },
              ],
              points: [{ x: Aw[0], y: Aw[1], color: 3, text: `Aw (${num(Aw[0], 2)}, ${num(Aw[1], 2)})` }, { x: w[0], y: w[1], color: 3, r: 3, text: 'w' }],
              readout: `$w = (${w[0]}, ${w[1]})$ = **${num(c1, 2)}** $v_1$ + **${num(c2, 2)}** $v_2$ · $Aw$ = **${num(c.lam[0] * c1, 2)}** $v_1$ + **${num(c.lam[1] * c2, 2)}** $v_2$`,
              out: { c1, c2, Aw },
            };
          },
        },
      }),
      goal: 'Place w so that it is exactly one v₁ plus one v₂.',
      done: (c, w) => Math.abs(w.c1 - 1) < 1e-9 && Math.abs(w.c2 - 1) < 1e-9,
      solution: c => ({ w: c.x0 }),
      feedback: {
        right: c => md`
Here $w = ${vec(c.x0)} = 1\,v_1 + 1\,v_2$, and $Aw = ${c.lam[0]}\,v_1 + ${c.lam[1]}\,v_2 = ${vec(c.Ax0)}$.

Wherever you put $w$, the same thing happens: the amount of $v_1$ is multiplied by ${c.lam[0]} and the amount of $v_2$ by ${c.lam[1]}. Measured along its eigen-lines, $A$ does nothing but two separate stretches.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Diagonalisation',
      body: c => md`
Put the eigenvectors side by side as the columns of a matrix $P$ and the eigenvalues on the diagonal of a matrix $D$:

$$P = ${mat(c.P)}, \qquad D = ${mat(c.D)}$$

What you did in the figure is three moves, read from right to left in

$$A = P\,D\,P^{-1}$$

- $P^{-1}$ finds the amounts of [[a:the piece along v₁]] and [[b:the piece along v₂]]. This is the change of basis you already know: coordinates with respect to the eigenvectors.
- $D$ multiplies each amount by its own eigenvalue.
- $P$ adds the stretched pieces back together.

Writing $A$ this way is called **diagonalisation**, or the **eigendecomposition** of $A$. In the basis of its eigenvectors, the map is the diagonal matrix $D$.`,
    },
    {
      kind: 'predict', phase: 'name',
      title: 'Powers, and when this works',
      body: c => md`
Apply $A$ twice: $A^2 = P D P^{-1} P D P^{-1} = P D^2 P^{-1}$, because the inner $P^{-1}P$ is the identity. The same happens for any number of steps:

$$A^k = P\,D^k\,P^{-1}$$

and $D^k$ only needs each eigenvalue raised to the power $k$.

All of this needs $P^{-1}$, so the eigenvectors must form a **basis**: two independent ones for a 2×2 matrix, $n$ for an $n \times n$ matrix.

Does every matrix have that many? Take the shear $${mat(c.shear)}$, which slides each point sideways by its height. Both its eigenvalues are 1. How many independent eigenvectors does it have?`,
      options: [
        { text: 'One: all its eigenvectors lie on a single line', correct: true, why: md`An eigenvector with eigenvalue 1 must stay where it is, and the shear moves every point that is not on the horizontal axis.` },
        { text: 'Two, like every 2×2 matrix with real eigenvalues', why: md`Two *different* eigenvalues would guarantee two independent eigenvectors. Here the eigenvalue is repeated, and that guarantee is gone.` },
        { text: 'None', why: md`Arrows along the horizontal axis have height 0, so the shear leaves them alone. They are eigenvectors with eigenvalue 1.` },
      ],
      reveal: md`
The shear has a single eigen-line, so there is no invertible $P$: it **cannot be diagonalised**. Diagonalisation is possible exactly when the eigenvectors form a basis.

A **symmetric** matrix (equal to its transpose) always can be diagonalised, and its eigenvectors can be chosen perpendicular to each other and of length 1. Then $P$ is an orthogonal matrix and $P^{-1} = P^\top$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'A square root for matrices: Cholesky',
      body: c => md`
A symmetric matrix whose eigenvalues are all positive is called **symmetric positive definite**. Covariance matrices are the main example (as long as no variable is an exact combination of the others).

Such a matrix has a second useful factorisation, the **Cholesky decomposition**:

$$A = L\,L^\top$$

where $L$ is **lower triangular** (zeros above the diagonal) with a positive diagonal. It plays the part of a square root. For example

$$${mat(c.S0)} = ${mat(c.L0)}${mat(c.L0.map((r, i) => r.map((_, j) => c.L0[j][i])))}$$

For a 2×2 matrix, multiply out $LL^\top$ and match entries, one at a time:

$$l_{11} = \sqrt{a_{11}}, \qquad l_{21} = \frac{a_{21}}{l_{11}}, \qquad l_{22} = \sqrt{a_{22} - l_{21}^2}$$

If the number under a square root turns out negative or zero, the matrix was not positive definite and has no Cholesky factor of this kind.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`For $A = ${mat(c.A)}$ and $x = ${vec(c.xe)}$, find $A^{${c.kE}}x$ without multiplying by $A$ four times.`,
      lines: [
        c => md`Eigenvectors and eigenvalues: $A${col(c.v1)} = ${col(c.Av1)}$, so $v_1 = ${vec(c.v1)}$ has $\lambda_1 = ${c.lam[0]}$. $A${col(c.v2)} = ${col(c.Av2)}$, so $v_2 = ${vec(c.v2)}$ has $\lambda_2 = ${c.lam[1]}$.`,
        c => md`Split $x$: $P^{-1}x = ${mat(c.Pinv)}${col(c.xe)} = ${col(c.ce)}$, so $x = ${c.ce[0]}\,v_1 + ${c.ce[1]}\,v_2$. Check: $${c.ce[0]}${vec(c.v1)} + ${c.ce[1]}${vec(c.v2)} = ${vec(c.xe)}$.`,
        c => md`Stretch each piece ${c.kE} times: $${c.lam[0]}^{${c.kE}} = ${c.powE[0]}$ and $${c.lam[1]}^{${c.kE}} = ${c.powE[1]}$. The amounts become $${c.ce[0]} \times ${c.powE[0]} = ${c.ceK[0]}$ and $${c.ce[1]} \times ${c.powE[1]} = ${c.ceK[1]}$.`,
        c => md`Add the pieces back: $A^{${c.kE}}x = ${c.ceK[0]}${col(c.v1)} + ${c.ceK[1]}${col(c.v2)} = ${col(c.AkxPieces)}$.`,
        c => md`Multiplying $x$ by $A$ four times in a row gives $${vec(c.AkxDirect)}$ as well.`,
      ],
      ask: c => md`Line 3 raised only the two eigenvalues to the power ${c.kE}. Why is that enough?`,
      options: [
        { text: 'In A·A·A·A = PDP⁻¹·PDP⁻¹·PDP⁻¹·PDP⁻¹ every inner P⁻¹P cancels, leaving P D⁴ P⁻¹, and a diagonal matrix is raised to a power entry by entry', correct: true, why: md`Each piece stays on its eigen-line through all four steps, so it just collects four factors of its own eigenvalue.` },
        { text: 'A power of any matrix raises each of its entries to that power', misconception: 'matrix-power-entrywise', why: c => md`That is true only for diagonal matrices. Raising the entries of $A$ to the power ${c.kE} gives $${mat(c.entrywise)}$, but $A^{${c.kE}} = ${mat([[c.A4[0][0], c.A4[1][0]], [c.A4[0][1], c.A4[1][1]]])}$.` },
        { text: 'x is an eigenvector of A', misconception: 'slip', why: md`It is not: it is a sum of two eigenvectors with different eigenvalues, which is why two powers were needed and not one.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'cholesky-two-by-two', support: true,
      title: 'A Cholesky factor by hand',
      body: c => md`
A symmetric positive definite matrix can be written $A = LL^\top$ with $L$ lower triangular. For a 2×2 matrix:

$$l_{11} = \sqrt{a_{11}}, \qquad l_{21} = \frac{a_{21}}{l_{11}}, \qquad l_{22} = \sqrt{a_{22} - l_{21}^2}$$

Fill in $L$ for $A = ${mat(c.S1)}$.`,
      rows: ['row 1 of $L$', 'row 2 of $L$'],
      cols: ['column 1', 'column 2'],
      cells: c => [[{ value: c.L1[0][0], tol: 0.01 }, { value: 0, given: true }], [{ value: c.L1[1][0], tol: 0.01 }, { value: c.L1[1][1], tol: 0.01 }]],
      hints: [c => md`$l_{11} = \sqrt{${c.S1[0][0]}}$, then $l_{21} = ${c.S1[1][0]} / l_{11}$.`, c => md`$l_{22} = \sqrt{${c.S1[1][1]} - l_{21}^2}$.`],
      feedback: {
        right: c => md`$L = ${mat(c.L1)}$. Check by multiplying: $LL^\top = ${mat(c.L1)}${mat(c.L1t)} = ${mat(c.S1)}$.`,
        wrong: c => md`Work in order. $l_{11} = \sqrt{${c.S1[0][0]}} = ${c.L1[0][0]}$. Then $l_{21} = ${c.S1[1][0]}/${c.L1[0][0]}$. Then $l_{22} = \sqrt{${c.S1[1][1]} - l_{21}^2}$: subtract the square of $l_{21}$ before taking the root.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'power-through-eigenvectors',
      title: 'Three steps at once',
      body: c => md`
The matrix $B = ${mat(c.B)}$ has eigenvector $${vec(c.b1)}$ with eigenvalue ${c.lamB[0]} and eigenvector $${vec(c.b2)}$ with eigenvalue ${c.lamB[1]}.

Find $B^{${c.kB}}x$ for $x = ${vec(c.xb)}$.`,
      rows: c => [`$B^{${c.kB}}x$`],
      cols: ['first entry', 'second entry'],
      cells: c => [[{ value: c.Bk[0], tol: 0.01 }, { value: c.Bk[1], tol: 0.01 }]],
      hints: [c => md`Write $x$ as a sum of the two eigenvectors: $${vec(c.xb)} = ${vec(c.b1)} + ${vec(c.b2)}$.`, c => md`After ${c.kB} steps the first piece has been multiplied by $${c.lamB[0]}^{${c.kB}}$ and the second by $${c.lamB[1]}^{${c.kB}}$.`],
      feedback: {
        right: c => md`$x = ${vec(c.b1)} + ${vec(c.b2)}$, so $B^{${c.kB}}x = ${c.powB[0]}${vec(c.b1)} + ${c.powB[1]}${vec(c.b2)} = ${vec(c.Bk)}$. The piece with the larger eigenvalue already dominates.`,
        wrong: c => md`$x$ is not an eigenvector, so one factor will not do (multiplying $x$ by $${c.lamB[0]}^{${c.kB}}$ gives $${vec(c.wrongB)}$, which is wrong). Split first: $x = ${vec(c.b1)} + ${vec(c.b2)}$. Multiply the first piece by $${c.lamB[0]}^{${c.kB}} = ${c.powB[0]}$, the second by $${c.lamB[1]}^{${c.kB}} = ${c.powB[1]}$, and add.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-not-diagonalisable',
      title: 'When there is no eigenbasis',
      body: md`Diagonalising a 2×2 matrix as $PDP^{-1}$ needs two independent eigenvectors for the columns of $P$. Which of these matrices **cannot** be diagonalised?`,
      options: c => [
        { text: md`$${mat(c.shear)}$`, correct: true, why: md`A shear. Both eigenvalues are 1, and the only eigenvectors lie along $(1, 0)$. One line cannot supply two independent columns for $P$.` },
        { text: md`$${mat(c.sing)}$`, misconception: 'singular-not-diagonalisable', why: c => md`Its determinant is 0, so it has no inverse, but that is a different question. It is symmetric, with eigenvalues ${fmt(c.eSing.values[0], 0)} and ${fmt(c.eSing.values[1], 0)} and two perpendicular eigenvectors. A zero on the diagonal of $D$ is allowed.` },
        { text: md`$${mat(c.scal)}$`, misconception: 'repeated-eigenvalue-not-diagonalisable', why: md`The eigenvalue 3 is repeated, but every arrow is an eigenvector of this matrix, so there are plenty of independent ones. It is already diagonal.` },
        { text: md`$${mat(c.A)}$`, why: c => md`It is not symmetric, but it has two different eigenvalues, ${c.lam[0]} and ${c.lam[1]}, with eigenvectors $${vec(c.v1)}$ and $${vec(c.v2)}$ that are independent. They are not perpendicular, and they do not need to be.` },
      ],
      hints: [md`Look for a matrix whose eigenvectors all lie on one line.`, md`A repeated eigenvalue is necessary for trouble but does not guarantee it.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'perpendicular-eigen-lines',
      title: 'Eigen-lines at a right angle',
      body: c => md`
The figure shows the plane under a matrix $S$ whose columns you can drag, with its eigen-lines. At the start $S = ${mat(c.start)}$ and the eigen-lines meet at ${fmt(c.angleOf(c.eStart.vectors), 0)}°.

Change $S$ so that its eigen-lines are **perpendicular**, while both off-diagonal entries stay different from zero.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.start, matrixName: 'S', columnLabels: ['col 1', 'col 2'], editable: true, showEigen: true, showDet: false, animate: false, range: 4, snap: 0.5,
          readout: (s, info) => {
            const M = info.matrix, two = info.eigen.real && info.eigen.vectors.length === 2;
            return `$S = \\begin{pmatrix} ${M[0][0]} & ${M[0][1]} \\\\ ${M[1][0]} & ${M[1][1]} \\end{pmatrix}$ · ${two ? `angle between the eigen-lines: **${num(c.angleOf(info.eigen.vectors), 1)}°**` : 'fewer than two eigen-lines'}`;
          },
          out: (s, info) => ({ two: info.eigen.real && info.eigen.vectors.length === 2, angle: c.angleOf(info.eigen.vectors), b: info.matrix[0][1], cc: info.matrix[1][0] }),
        },
      }),
      check: (c, w) => {
        if (!w.two) return { ok: false, msg: 'This matrix does not have two eigen-lines.' };
        if (Math.abs(w.b) < 1e-9 || Math.abs(w.cc) < 1e-9) return { ok: false, msg: 'Keep both off-diagonal entries different from zero.' };
        return Math.abs(w.angle - 90) < 1e-6 ? true : { ok: false, msg: `The eigen-lines meet at ${num(w.angle, 1)}°, not 90°.` };
      },
      solution: c => ({ matrix: c.sym }),
      hints: [md`Compare the top-right entry of $S$ with the bottom-left one.`, md`Make the two off-diagonal entries equal, so that $S$ equals its transpose.`],
      feedback: {
        right: md`Your matrix is **symmetric**: its two off-diagonal entries are equal. That is the only way to get perpendicular eigen-lines here. Every symmetric matrix has perpendicular eigenvectors, so its $P$ can be made an orthogonal matrix, and $S = PDP^\top$ is a rotation or reflection, a stretch along the axes, and the rotation or reflection undone.`,
        wrong: md`Watch the angle in the readout while you move one column tip.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'solve-with-cholesky',
      title: 'Solving with a triangular factor',
      body: c => md`
To solve $Ax = b$ with $A = LL^\top$, solve two triangular systems, each from one end to the other: first $Ly = b$, then $L^\top x = y$.

Here $A = ${mat(c.S1)}$, $L = ${mat(c.L1)}$ and $b = ${col(c.rhs)}$.`,
      rows: ['$y$ from $Ly = b$', '$x$ from $L^\\top x = y$'],
      cols: ['first entry', 'second entry'],
      cells: c => [[{ value: c.yS[0], tol: 0.01 }, { value: c.yS[1], tol: 0.01 }], [{ value: c.xS[0], tol: 0.01 }, { value: c.xS[1], tol: 0.01 }]],
      hints: [
        c => md`$Ly = b$ reads $${c.L1[0][0]}y_1 = ${c.rhs[0]}$ and $${c.L1[1][0]}y_1 + ${c.L1[1][1]}y_2 = ${c.rhs[1]}$. Start with the first equation.`,
        c => md`$L^\top x = y$ reads $${c.L1[0][0]}x_1 + ${c.L1[1][0]}x_2 = y_1$ and $${c.L1[1][1]}x_2 = y_2$. Start with the second equation.`,
      ],
      feedback: {
        right: c => md`$y = ${vec(c.yS)}$ and $x = ${vec(c.xS)}$. Check: $A${col(c.xS)} = ${col(c.rhs)}$. Each triangular system gives one unknown at a time, with no elimination. This is how software solves systems with a symmetric positive definite matrix, such as the equations of least squares.`,
        wrong: c => md`$Ly = b$: the first row gives $y_1 = ${c.rhs[0]}/${c.L1[0][0]}$, then the second row gives $y_2$. For $L^\top x = y$ go the other way: the second row, $${c.L1[1][1]}x_2 = y_2$, comes first.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-has-cholesky',
      title: 'Which matrix has a Cholesky factor?',
      body: md`A Cholesky factorisation $A = LL^\top$, with $L$ lower triangular and real, exists for exactly one of these matrices. Which one?`,
      options: c => [
        { text: md`$${mat(c.pd)}$`, correct: true, why: c => md`It is symmetric and its eigenvalues, ${fmt(c.ePd.values[0], 0)} and ${fmt(c.ePd.values[1], 0)}, are both positive: symmetric positive definite.` },
        { text: md`$${mat(c.indef)}$`, misconception: 'cholesky-any-symmetric', why: c => md`Symmetric, but its eigenvalues are ${fmt(c.eIndef.values[0], 0)} and ${fmt(c.eIndef.values[1], 0)}. With a negative eigenvalue it is not positive definite. The recipe fails at $l_{22} = \sqrt{${c.indef[1][1]} - ${c.indef[1][0]}^2}$, the root of a negative number.` },
        { text: md`$${mat(c.notSym)}$`, why: md`It is not symmetric, and $LL^\top$ is always symmetric, so no $L$ can produce it.` },
        { text: md`$${mat(c.negDiag)}$`, why: c => md`Symmetric, but both eigenvalues are negative. The first step already needs $\sqrt{${c.negDiag[0][0]}}$.` },
      ],
      hints: [md`Two conditions: the matrix must equal its transpose, and all its eigenvalues must be positive.`],
    },
    {
      kind: 'interact', phase: 'transfer', id: 'cholesky-correlated-draws',
      title: 'Correlated data from independent draws',
      body: c => md`
A random number generator gives pairs $z$ of **independent** values, each with variance 1. You need simulated pairs with variances 1 and 1 and covariance ${c.target[0][1]}, that is, with covariance matrix

$$\Sigma = ${mat(c.target)}$$

The recipe: find the Cholesky factor $L$ of $\Sigma$ and use $x = Lz$, because the covariance matrix of $Lz$ is $LL^\top$ (a later lesson shows why).

The figure applies $L = \begin{pmatrix} 1 & 0 \\ l_{21} & l_{22} \end{pmatrix}$ to ${c.nZ} simulated pairs. Set $l_{21}$ and $l_{22}$ to the Cholesky factor of $\Sigma$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 340,
          controls: [
            { id: 'l21', label: 'l₂₁', min: -1, max: 1, step: 0.1, value: 0 },
            { id: 'l22', label: 'l₂₂', min: 0.1, max: 1.5, step: 0.1, value: 1 },
          ],
          view: s => {
            const M = [[1, 0], [s.l21, s.l22]], cov = c.covOf(M), v22 = s.l21 * s.l21 + s.l22 * s.l22;
            return {
              x: [-3.5, 3.5], y: [-3.5, 3.5], xLabel: 'first value', yLabel: 'second value',
              points: [{ xs: c.Z.map(z => z[0]), ys: c.Z.map(z => s.l21 * z[0] + s.l22 * z[1]), color: 1, r: 3, opacity: 0.7 }],
              readout: `$LL^\\top = \\begin{pmatrix} 1 & ${num(s.l21, 2)} \\\\ ${num(s.l21, 2)} & ${num(v22, 2)} \\end{pmatrix}$ · in these ${c.nZ} simulated pairs: variances **${num(cov[0][0], 2)}** and **${num(cov[1][1], 2)}**, covariance **${num(cov[0][1], 2)}**`,
              out: { v22 },
            };
          },
        },
      }),
      check: (c, w) => (Math.abs(w.l21 - c.Lt[1][0]) < 0.01 && Math.abs(w.l22 - c.Lt[1][1]) < 0.01
        ? true
        : { ok: false, msg: Math.abs(w.l21 - c.Lt[1][0]) < 0.01 ? 'The covariance is right, but the second variance is not 1. Check the bottom-right entry of LLᵀ.' : 'The off-diagonal entry of LLᵀ is not the covariance you need.' }),
      solution: c => ({ l21: c.Lt[1][0], l22: c.Lt[1][1] }),
      hints: [c => md`$l_{11} = \sqrt{1} = 1$, so $l_{21} = ${c.target[1][0]} / 1$.`, c => md`$l_{22} = \sqrt{1 - ${c.target[1][0]}^2}$.`],
      feedback: {
        right: c => md`$L = ${mat(c.Lt)}$, and $LL^\top = \Sigma$ exactly. The round cloud of independent pairs has become a tilted one. In this simulated sample the variances are ${fmt(c.covX[0][0], 2)} and ${fmt(c.covX[1][1], 2)} and the covariance is ${fmt(c.covX[0][1], 2)}: close to the target, not equal to it, because ${c.nZ} draws are a sample. Samplers for correlated Gaussian variables work this way.`,
        wrong: c => md`Use the recipe on $\Sigma$: $l_{21} = a_{21}/l_{11}$ and $l_{22} = \sqrt{a_{22} - l_{21}^2}$, with $l_{11} = 1$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-diagonalisation-cholesky',
      title: 'From memory',
      body: md`Without looking back: what does it mean to diagonalise a matrix, when is it possible, and what is special about symmetric matrices? What is a Cholesky decomposition, and which matrices have one?`,
      model: md`
Diagonalising writes $A = PDP^{-1}$, with eigenvectors as the columns of $P$ and the eigenvalues on the diagonal of $D$: split a vector into eigenvector pieces, scale each by its eigenvalue, add them back. It needs a full set of independent eigenvectors, which a shear does not have. Powers become $A^k = PD^kP^{-1}$.

A symmetric matrix can always be diagonalised, with perpendicular eigenvectors, so $P$ can be orthogonal. If its eigenvalues are also all positive (symmetric positive definite) it has a Cholesky decomposition $A = LL^\top$ with $L$ lower triangular, used to solve systems by two triangular solves and to turn independent random draws into correlated ones.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- **Diagonalisation**: $A = PDP^{-1}$, eigenvectors in $P$, eigenvalues in $D$. In the eigenvector basis the map is a separate stretch along each eigen-line.
- Powers are cheap: $A^k = PD^kP^{-1}$. A power of a matrix is not the power of its entries, unless the matrix is diagonal.
- It works only when the eigenvectors form a basis. A shear cannot be diagonalised. A zero determinant or a repeated eigenvalue does not by itself prevent it.
- A **symmetric** matrix always can be, with perpendicular eigenvectors, so $P^{-1} = P^\top$.
- A **symmetric positive definite** matrix has a **Cholesky decomposition** $A = LL^\top$ with $L$ lower triangular: a matrix square root, for solving systems and for generating correlated data.

Next: a factorisation that exists for every matrix, of any shape, with two rotations and one stretch.`,
    },
  ],
};
