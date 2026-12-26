import { md, fmt } from '../../../app/runtime/md.js';

const vec = v => `(${v.join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const col = v => `\\begin{pmatrix} ${v.join(' \\\\ ')} \\end{pmatrix}`;

export default {
  id: 'mm12-eigenvectors',
  title: 'Eigenvalues and eigenvectors',
  track: 'maths',
  minutes: 14,
  question: 'A matrix turns and stretches almost every arrow it is applied to. Which arrows does it only stretch, and by how much?',
  summary: 'Find the directions a matrix leaves unturned, compute their stretch factors from the trace and determinant, and use them to predict repeated multiplication.',
  prereqs: ['mm06-linear-maps', 'mm11-determinant-trace'],
  sources: [{ book: 'mml', chapter: 4, section: '4.2' }],
  misconceptions: {
    'every-matrix-real-eigen': 'Assuming every real matrix has a real direction it leaves unturned',
    'eigenvalue-is-entry': 'Reading eigenvalues off the entries of a matrix that is not triangular',
  },

  setup({ E }) {
    const L = E.linalg;
    const eig = M => {
      const e = L.eig2(M);
      return { real: e.real, values: e.values.map(z => z.re), vectors: e.vectors };
    };
    const cross = (a, b) => a[0] * b[1] - a[1] * b[0];

    // The matrix explored in the figure.
    const A = [[2, 1], [2, 3]];
    const eA = eig(A);
    const w0 = [1, 0.5];
    const v1 = [1, 2], v2 = [1, -1];

    // Worked example.
    const B = [[4, 1], [2, 3]];
    const eB = eig(B);
    const b1 = [1, 1], b2 = [1, -2];

    // Supported practice: read the factor off a product.
    const C = [[1, 2], [3, 2]];
    const cv = [2, 3];
    const Ccv = L.matvec(C, cv);
    const eC = eig(C);

    // Unsupported practice: both eigenvalues from trace and determinant.
    const D = [[5, 2], [2, 2]];
    const eD = eig(D);

    // Other multiples of an eigenvector.
    const neg = [-2, -4];

    // A quarter turn: no real direction is kept.
    const R = [[0, -1], [1, 0]];
    const eR = L.eig2(R);

    // Transfer: repeated multiplication along an eigenvector.
    const years = 4;
    let p = v1.slice();
    for (let i = 0; i < years; i++) p = L.matvec(A, p);
    const growth = p[0] / v1[0];

    return {
      A, eA, w0, Aw0: L.matvec(A, w0), v1, v2, Av1: L.matvec(A, v1), Av2: L.matvec(A, v2), cross,
      trA: L.trace(A), detA: L.det(A),
      B, eB, b1, b2, Bb1: L.matvec(B, b1), Bb2: L.matvec(B, b2), trB: L.trace(B), detB: L.det(B),
      C, cv, Ccv, eC, D, eD, trD: L.trace(D), detD: L.det(D),
      neg, Aneg: L.matvec(A, neg), R, eR, years, grown: p, growth,
    };
  },

  claims: [
    c => c.eA.real && Math.abs(c.eA.values[0] - 4) < 1e-9 && Math.abs(c.eA.values[1] - 1) < 1e-9,
    c => c.Av1[0] === 4 && c.Av1[1] === 8 && c.Av2[0] === 1 && c.Av2[1] === -1,
    c => Math.abs(c.cross(c.w0, c.Aw0)) > 0.5,
    c => c.trA === 5 && Math.abs(c.detA - 4) < 1e-9,
    c => Math.abs(c.eB.values[0] - 5) < 1e-9 && Math.abs(c.eB.values[1] - 2) < 1e-9,
    c => c.Bb1[0] === 5 && c.Bb1[1] === 5 && c.Bb2[0] === 2 && c.Bb2[1] === -4,
    c => c.trB === 7 && Math.abs(c.detB - 10) < 1e-9,
    c => c.Ccv[0] === 8 && c.Ccv[1] === 12 && Math.abs(c.eC.values[0] - 4) < 1e-9 && Math.abs(c.eC.values[1] + 1) < 1e-9,
    c => c.trD === 7 && Math.abs(c.detD - 6) < 1e-9 && Math.abs(c.eD.values[0] - 6) < 1e-9 && Math.abs(c.eD.values[1] - 1) < 1e-9,
    c => c.Aneg[0] === -8 && c.Aneg[1] === -16,
    c => c.eR.real === false,
    c => c.growth === 256 && c.grown[1] === 512,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Most arrows get turned',
      body: c => md`
Take the matrix

$$A = ${mat(c.A)}$$

and apply it to the arrow $w = ${vec(c.w0)}$. The result is $Aw = ${vec(c.Aw0)}$: longer, and pointing in a **different direction**.

That is what a matrix does to a typical arrow: it stretches it *and* turns it. Two effects at once are hard to reason about.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Is any arrow spared?',
      body: md`
Try many different arrows $w$ with this same matrix $A$.

Is there any arrow (other than the zero arrow) that $A$ only stretches, so that $Aw$ lies on the **same line** through the origin as $w$?`,
      options: [
        { text: 'Yes, along a couple of special lines', correct: true, why: md`This matrix has exactly two such lines. Finding them is the subject of this lesson.` },
        { text: 'No: a matrix that turns one arrow turns them all', why: md`A rotation behaves like that, but most matrices turn different arrows by different amounts, and some arrows by nothing.` },
        { text: 'Yes, every arrow, if it is long enough', why: md`Length does not matter here. Doubling $w$ doubles $Aw$, so the angle between them stays the same.` },
      ],
      reveal: md`Next you will hunt for such an arrow by hand.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Hunt for an unturned arrow',
      body: md`
The dotted arrow is $w$; the solid arrow is $Aw$. The grid shows what $A$ does to the whole plane.

Drag the tip of $w$ around. Watch the gap in direction between the two arrows open and close.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.A, matrixName: 'A', editable: false, animate: false, showDet: false, range: 5, snap: 0.25,
          vectors: [{ id: 'w', value: c.w0, label: 'w', color: 1, draggable: true }],
          readout: (s, info) => {
            const m = info.images.w, x = c.cross(s.w, m);
            const same = Math.abs(x) < 1e-9 && (s.w[0] || s.w[1]);
            return `w = (${s.w.join(', ')}),  Aw = (${m.join(', ')}): ${same ? '**same line**' : 'different directions'}`;
          },
          out: (s, info) => ({ turn: c.cross(s.w, info.images.w), len: Math.hypot(s.w[0], s.w[1]), factor: s.w[0] ? info.images.w[0] / s.w[0] : info.images.w[1] / (s.w[1] || 1) }),
        },
      }),
      goal: 'Place w so that Aw lies on the same line as w.',
      done: (c, w) => Math.abs(w.turn) < 1e-9 && w.len > 0,
      solution: c => ({ w: c.v1.map(x => x / 2) }),
      feedback: {
        right: (c, w) => md`
Found one. Here $Aw$ is exactly **${fmt(w.factor, 2)}** times $w$: no turning, only scaling.

There are two such lines for this matrix. Along $${vec(c.v1)}$ the factor is ${c.eA.values[0]}; along $${vec(c.v2)}$ it is ${c.eA.values[1]}, so those arrows are not changed at all.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'When is the image a scaled copy?',
      widget: c => ({ type: 'linmap', params: {
        mode: 'transform', matrix: c.A, matrixName: 'A', editable: false, animate: false, showDet: false, range: 5, snap: 0.25,
        vectors: [{ id: 'v', value: [0.5, 1], label: 'v', color: 1, draggable: true }],
        readout: (s, info) => {
          const v = s.v, image = info.images.v, i = v[0] ? 0 : 1;
          if (!v[i]) return 'The zero vector cannot define a direction.';
          return 'Av = (' + image.join(', ') + '). ' + (Math.abs(c.cross(v, image)) < 1e-9
            ? '**Av = ' + (image[i] / v[i]) + 'v**' : 'No single scale factor works for both coordinates.');
        },
      } }),
      body: c => md`
A non-zero arrow that a matrix only scales is an [[b:eigenvector]] of that matrix. The scaling factor is its [[a:eigenvalue]].

$$A\,\qb{v} = \qa{\lambda}\,\qb{v}, \qquad \qb{v} \neq 0$$

Drag the dotted tip. Compare the live equation on these two lines:

- $\qb{v} = ${vec(c.v1)}$ gives $A\qb{v} = ${vec(c.Av1)}$, so $\qa{\lambda} = ${c.eA.values[0]}$
- $\qb{v} = ${vec(c.v2)}$ gives $A\qb{v} = ${vec(c.Av2)}$, so $\qa{\lambda} = ${c.eA.values[1]}$

In the figure, an eigenvector is a place where the dotted and the solid arrow share a line, and the eigenvalue is how many times longer the solid one is. A negative eigenvalue means the arrow is flipped to point the other way along the same line.

Any non-zero multiple of an eigenvector is again an eigenvector with the same eigenvalue. What is fixed is the **line**, not one particular arrow.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Finding them without hunting',
      body: c => md`
Rewrite $A\qb{v} = \qa{\lambda}\qb{v}$ as $(A - \qa{\lambda} I)\,\qb{v} = 0$. A non-zero $\qb{v}$ can be sent to zero only by a matrix that flattens the plane, which means its determinant is zero:

$$\det(A - \qa{\lambda} I) = 0$$

For a 2×2 matrix this works out to a quadratic in $\qa{\lambda}$ built from two numbers you already know, the trace and the determinant:

$$\qa{\lambda}^2 - \operatorname{tr}(A)\,\qa{\lambda} + \det(A) = 0$$

So the two eigenvalues **add up to the trace** and **multiply to the determinant**. Check: for $A$ the trace is ${c.trA} and the determinant is ${fmt(c.detA, 0)}, and indeed ${c.eA.values[0]} + ${c.eA.values[1]} = ${c.trA}, ${c.eA.values[0]} × ${c.eA.values[1]} = ${fmt(c.detA, 0)}.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Recover the two invariant directions',
      body: c => md`Find the eigenvalues and eigenvectors of $B = ${mat(c.B)}$.`,
      lines: [
        c => md`Trace: $${c.B[0][0]} + ${c.B[1][1]} = ${c.trB}$. Determinant: $${c.B[0][0]}\cdot${c.B[1][1]} - ${c.B[0][1]}\cdot${c.B[1][0]} = ${fmt(c.detB, 0)}$.`,
        c => md`The eigenvalues solve $\lambda^2 - ${c.trB}\lambda + ${fmt(c.detB, 0)} = 0$, which factors as $(\lambda - ${c.eB.values[0]})(\lambda - ${c.eB.values[1]}) = 0$. So $\lambda = ${c.eB.values[0]}$ or $\lambda = ${c.eB.values[1]}$.`,
        c => md`For $\lambda = ${c.eB.values[0]}$: $B - ${c.eB.values[0]}I = ${mat([[c.B[0][0] - 5, c.B[0][1]], [c.B[1][0], c.B[1][1] - 5]])}$. It sends $(x, y)$ to zero when $-x + y = 0$, so $v = ${vec(c.b1)}$ (or any multiple).`,
        c => md`For $\lambda = ${c.eB.values[1]}$: $B - ${c.eB.values[1]}I = ${mat([[c.B[0][0] - 2, c.B[0][1]], [c.B[1][0], c.B[1][1] - 2]])}$. It sends $(x, y)$ to zero when $2x + y = 0$, so $v = ${vec(c.b2)}$.`,
        c => md`Check by multiplying: $B${col(c.b1)} = ${col(c.Bb1)} = ${c.eB.values[0]}${col(c.b1)}$ and $B${col(c.b2)} = ${col(c.Bb2)} = ${c.eB.values[1]}${col(c.b2)}$.`,
      ],
      ask: md`In lines 3 and 4, both rows of $B - \lambda I$ gave the *same* condition on $(x, y)$. Why did that have to happen?`,
      options: [
        { text: 'λ was chosen to make det(B − λI) zero, so B − λI flattens the plane and its rows are multiples of each other', correct: true, why: md`A zero determinant means the two rows carry only one independent equation. That leaves a whole line of solutions: the eigenvector and all its multiples.` },
        { text: 'It is a coincidence of this particular matrix', misconception: 'slip', why: md`It happens for every eigenvalue of every 2×2 matrix. If the rows gave two independent equations, the only solution would be $v = 0$, which is not allowed.` },
        { text: 'Because an eigenvector has exactly one correct length', misconception: 'eigenvector-unique', why: md`The opposite: one equation for two unknowns leaves the length free. Any non-zero multiple works.` },
      ],
    },
    {
      kind: 'numeric', phase: 'practice', id: 'factor-from-product', support: true,
      body: c => md`
An eigenvector satisfies $Cv = \lambda v$: the matrix only scales it.

For $C = ${mat(c.C)}$ and $v = ${col(c.cv)}$, multiplying gives $Cv = ${col(c.Ccv)}$.

That result is a multiple of $v$, so $v$ is an eigenvector. What is its eigenvalue $\lambda$?`,
      answer: c => ({ value: c.eC.values[0], tol: 0.01 }),
      hints: [c => md`By what number do you multiply ${c.cv[0]} to get ${c.Ccv[0]}? Check that the same number takes ${c.cv[1]} to ${c.Ccv[1]}.`],
      feedback: {
        right: c => md`$${vec(c.Ccv)} = ${c.eC.values[0]} \times ${vec(c.cv)}$, so $\lambda = ${c.eC.values[0]}$. Both components must be scaled by the same number, or the arrow would have turned.`,
        wrong: c => md`Compare $Cv = ${vec(c.Ccv)}$ with $v = ${vec(c.cv)}$ component by component: each is multiplied by the same factor.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'complete-polynomial', support: true,
      title: 'Complete the characteristic polynomial',
      body: md`For $M = \begin{pmatrix}3&1\\1&3\end{pmatrix}$ the trace gives the middle term. Fill in the constant $k$ in $\lambda^2 - 6\lambda + k = 0$.`,
      answer: 8,
      hints: [md`The constant is the determinant. Subtract the product of the off-diagonal entries.`],
      feedback: { right: md`$k=3 \times 3 - 1 \times 1=8$. The roots 2 and 4 multiply to 8 and add to 6.`, wrong: md`Use both diagonals. The product of the main diagonal alone is 9.` },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'larger-eigenvalue',
      body: c => md`What is the **larger** eigenvalue of $D = ${mat(c.D)}$?`,
      answer: c => ({ value: c.eD.values[0], tol: 0.01 }),
      hints: [
        md`The two eigenvalues add up to the trace and multiply to the determinant.`,
        c => md`Trace ${c.trD}, determinant ${fmt(c.detD, 0)}: solve $\lambda^2 - ${c.trD}\lambda + ${fmt(c.detD, 0)} = 0$.`,
      ],
      feedback: {
        right: c => md`Trace ${c.trD} and determinant ${fmt(c.detD, 0)} give $\lambda^2 - ${c.trD}\lambda + ${fmt(c.detD, 0)} = (\lambda - ${c.eD.values[0]})(\lambda - ${c.eD.values[1]})$, so the eigenvalues are ${c.eD.values[0]} and ${c.eD.values[1]}.`,
        wrong: c => md`The eigenvalues are not the diagonal entries here, because the off-diagonal entries are not zero. Use $\lambda^2 - \operatorname{tr}(D)\lambda + \det(D) = 0$ with trace ${c.trD} and determinant ${fmt(c.detD, 0)}.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-is-eigenvector',
      body: c => md`
For $A = ${mat(c.A)}$, the arrow $${vec(c.v1)}$ is an eigenvector with eigenvalue ${c.eA.values[0]}.

Which of these is **also** an eigenvector of $A$ with eigenvalue ${c.eA.values[0]}?`,
      options: c => [
        { text: vec(c.neg), correct: true, why: md`$A${vec(c.neg)} = ${vec(c.Aneg)} = ${c.eA.values[0]} \times ${vec(c.neg)}$. It lies on the same line as $${vec(c.v1)}$, and every non-zero arrow on that line is scaled by the same factor.` },
        { text: vec(c.v2), why: md`This one is an eigenvector, but of the *other* eigenvalue: $A${vec(c.v2)} = ${vec(c.Av2)}$, a factor of ${c.eA.values[1]}.` },
        { text: '(1, 0)', why: md`$A(1, 0) = (${c.A[0][0]}, ${c.A[1][0]})$, the first column of $A$, which does not lie on the line through $(1, 0)$.` },
        { text: 'None: a matrix has only one eigenvector per eigenvalue', misconception: 'eigenvector-unique', why: md`It has one *line* per eigenvalue here, and every non-zero arrow on that line qualifies, whatever its length or sign.` },
      ],
      hints: [md`Multiply each candidate by $A$ and see whether the result is 4 times the candidate.`],
    },
    {
      kind: 'interact', phase: 'practice', id: 'no-real-direction',
      title: 'A matrix that spares nothing',
      body: md`
The figure draws a line along each real eigen-direction of the matrix, labelled with its eigenvalue.

Drag the tips of the two column arrows to build a matrix that has **no** real eigen-direction: one that turns every arrow.`,
      widget: c => ({ type: 'linmap', params: { mode: 'transform', matrix: c.A, matrixName: 'A', editable: true, showEigen: true, showDet: false, animate: false, range: 4, snap: 0.5 } }),
      check: (c, w) => (!w.eigen.real ? true : { ok: false, msg: 'This matrix still leaves at least one line in place: an eigen-line is drawn.' }),
      solution: c => ({ matrix: c.R }),
      hints: [md`Which kind of movement of the plane leaves no direction where it was?`, md`A quarter turn sends (1, 0) to (0, 1) and (0, 1) to (−1, 0).`],
      feedback: {
        right: md`A matrix that rotates the plane (by anything other than a half or full turn) moves every line through the origin onto a different one, so no real arrow is merely scaled. The quadratic for $\lambda$ then has no real solution; its solutions are complex numbers.`,
        wrong: md`Look for the labelled eigen-lines. While any is drawn, some arrow is only scaled.`,
      },
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'repeated-multiplication',
      title: 'Do both age groups grow at the same rate?',
      body: c => md`
A model tracks two age groups of an animal population. Each year the pair of counts is multiplied by

$$A = ${mat(c.A)}$$

The population starts at $${vec(c.v1)}$ (in thousands). Work out one update and decide whether the proportions change.

After **${c.years} years**, by what factor has each group grown?`,
      answer: c => ({ value: c.growth, tol: 0.5 }),
      hints: [md`One year multiplies an eigenvector by its eigenvalue and leaves it an eigenvector.`, c => md`So each further year multiplies by ${c.eA.values[0]} again.`],
      feedback: {
        right: c => md`Each year multiplies the vector by ${c.eA.values[0]} and leaves it on the same line, so after ${c.years} years the factor is $${c.eA.values[0]}^{${c.years}} = ${c.growth}$ and the population is $${vec(c.grown)}$. Along an eigenvector, applying a matrix many times is just raising a number to a power. That is why eigenvalues decide whether a repeated process grows, shrinks or settles.`,
        wrong: c => md`$A${vec(c.v1)} = ${vec(c.Av1)}$, which is again on the same line. Apply $A$ again to that, and count how many factors of ${c.eA.values[0]} you collect in ${c.years} years.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-eigen',
      title: 'From memory',
      body: md`Without looking back: what is an eigenvector of a matrix, what is its eigenvalue, and how do you find the eigenvalues of a 2×2 matrix?`,
      model: md`
An eigenvector is a non-zero vector that the matrix only scales: $Av = \lambda v$. The scale factor $\lambda$ is its eigenvalue. Any non-zero multiple of an eigenvector is also one, so what is determined is a line.

The eigenvalues solve $\det(A - \lambda I) = 0$. For a 2×2 matrix that is $\lambda^2 - \operatorname{tr}(A)\lambda + \det(A) = 0$: they add up to the trace and multiply to the determinant. Some matrices, such as rotations, have no real eigenvalues.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- An **eigenvector** of $A$ is a non-zero $v$ with $Av = \lambda v$: the matrix scales it and does not turn it. The factor $\lambda$ is the **eigenvalue**.
- An eigenvector is fixed only up to a non-zero multiple. The line matters, not the length or sign.
- Eigenvalues solve $\det(A - \lambda I) = 0$. For 2×2: they sum to the trace and multiply to the determinant.
- Not every real matrix has real eigenvalues: a rotation turns every arrow.
- Along an eigenvector, applying $A$ $k$ times multiplies by $\lambda^k$.

Next: using a full set of eigenvectors as a basis, in which the matrix becomes diagonal.`,
    },
  ],
};
