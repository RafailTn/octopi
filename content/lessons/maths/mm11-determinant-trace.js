import { md, fmt } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const vec = v => `(${v.join(', ')})`;
const par = x => (x < 0 ? `(${x})` : `${x}`);
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const adbc = M => `${par(M[0][0])} \\cdot ${par(M[1][1])} - ${par(M[0][1])} \\cdot ${par(M[1][0])}`;

export default {
  id: 'mm11-determinant-trace',
  title: 'Determinant and trace',
  track: 'maths',
  minutes: 13,
  question: 'Can a single number tell you how much a matrix enlarges the plane, and whether what it does can be undone?',
  summary: 'Compute the determinant of a 2×2 matrix as ad − bc, read it as the signed factor by which areas scale, use a zero determinant to detect a matrix with no inverse, and compute the trace.',
  prereqs: ['mm05-basis-rank', 'mm06-linear-maps'],
  sources: [{ book: 'mml', chapter: 4, section: '4.1' }],
  misconceptions: {
    'det-scales-linearly': 'Thinking det(kA) = k det(A) for a matrix larger than 1×1',
    'det-of-sum': 'Treating the determinant as additive, or computing it as ad + bc',
  },

  setup({ E }) {
    const L = E.linalg;
    const det = M => tidy(L.det(M));

    // Hook: a stretch, then the same stretch slanted.
    const D = [[3, 0], [0, 2]], Sh = [[3, 2], [0, 2]];
    const slantSide = L.norm([Sh[0][1], Sh[1][1]]);

    // Explore: a matrix that flattens the plane.
    const flat = [[2, 1], [1, 0.5]];

    // A parameter that makes a matrix singular: [[2, 6], [1, k]].
    const kRow = [2, 6], kLeft = 1;
    const kAns = (kRow[1] * kLeft) / kRow[0];
    const Kmat = [[kRow[0], kRow[1]], [kLeft, kAns]];

    // Worked example.
    const A = [[2, 3], [1, 4]], B = [[1, -1], [2, 1]];
    const AB = L.matmul(A, B), BA = L.matmul(B, A);
    const At = L.changeOfBasis(A, B);

    // Supported practice.
    const P = [[5, 2], [3, 2]];
    const wrongPlus = P[0][0] * P[1][1] + P[0][1] * P[1][0];

    // Interact target, and a flipped matrix that reaches it.
    const target = -2, flip = [[0, 2], [1, 0]];

    // Rules for products, inverses and multiples.
    const A3 = [[1, 1], [-1, 2]], B3 = [[1, 2], [1, 0]];

    // Large entries, no area.
    const M = [[10, 20], [5, 10]];
    const m1 = [2, 0], m2 = [0, 1];

    // Transfer: a volume in three dimensions.
    const T = [[2, 1, 5], [0, 3, 1], [0, 0, 0.5]];
    const vol0 = 2;

    return {
      D, Sh, detD: det(D), detSh: det(Sh), slantSide,
      flat, detFlat: det(flat), rankFlat: L.rank(flat),
      kRow, kLeft, kAns, Kmat, detK: det(Kmat),
      A, B, AB, BA, detA: det(A), detB: det(B), detAB: det(AB), detBA: det(BA),
      trA: L.trace(A), trB: L.trace(B), trAB: L.trace(AB), trBA: L.trace(BA), sameProduct: JSON.stringify(AB) === JSON.stringify(BA),
      detAt: det(At), trAt: tidy(L.trace(At)),
      P, detP: det(P), trP: L.trace(P), wrongPlus,
      target, flip, detFlip: det(flip),
      d3A: det(A3), d3B: det(B3), d3AB: det(L.matmul(A3, B3)), d3Inv: det(L.inverse(A3)), d3Twice: det(A3.map(r => r.map(x => 2 * x))),
      M, detM: det(M), rankM: L.rank(M), m1, m2, Mm1: L.matvec(M, m1), Mm2: L.matvec(M, m2), sumM: M.flat().reduce((s, x) => s + x, 0), prodDiagM: M[0][0] * M[1][1],
      T, detT: det(T), diagT: L.diag(T), vol0, vol1: tidy(vol0 * L.det(T)),
    };
  },

  claims: [
    c => c.detD === 6 && c.detSh === 6 && c.slantSide > 2,
    c => c.detFlat === 0 && c.rankFlat === 1,
    c => c.kAns === 3 && c.detK === 0,
    c => c.detA === 5 && c.detB === 3 && c.detAB === 15 && c.detBA === 15 && c.detAB === c.detA * c.detB,
    c => JSON.stringify(c.AB) === '[[8,1],[9,3]]' && JSON.stringify(c.BA) === '[[1,-1],[5,10]]' && c.sameProduct === false,
    c => c.trA === 6 && c.trB === 2 && c.trAB === 11 && c.trBA === 11,
    c => c.detAt === 5 && c.trAt === 6,
    c => c.detP === 4 && c.trP === 7 && c.wrongPlus === 16,
    c => c.detFlip === c.target,
    c => c.d3A === 3 && c.d3B === -2 && c.d3AB === -6 && Math.abs(c.d3Inv - 1 / 3) < 1e-9 && c.d3Twice === 12,
    c => c.detM === 0 && c.rankM === 1 && JSON.stringify(c.Mm1) === JSON.stringify(c.Mm2),
    c => c.detT === 3 && c.diagT.reduce((s, x) => s * x, 1) === 3 && c.vol1 === 6,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'What a matrix does to area',
      body: c => md`
The unit square has corners at $(0, 0)$, $(1, 0)$, $(1, 1)$, $(0, 1)$ and area 1. A matrix sends $(1, 0)$ to its first column and $(0, 1)$ to its second, so it turns the square into the parallelogram spanned by its two columns.

The matrix $${mat(c.D)}$ stretches the square into a rectangle ${c.D[0][0]} wide and ${c.D[1][1]} high: area ${c.detD}.

The matrix $${mat(c.Sh)}$ has the same first column, but its second column is $${vec([c.Sh[0][1], c.Sh[1][1]])}$: the rectangle is pushed sideways into a slanted parallelogram of the same height.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Slanted, so larger?',
      body: c => md`
The matrix $${mat(c.D)}$ turns the unit square into a ${c.D[0][0]} by ${c.D[1][1]} rectangle of area ${c.detD}. The matrix $${mat(c.Sh)}$ slants that rectangle sideways: same base, same height, but its slanted sides have length ${fmt(c.slantSide, 2)} instead of ${c.D[1][1]}.

What is the area of the slanted parallelogram?`,
      options: c => [
        { text: `Still ${c.detD}`, correct: true, why: md`Area of a parallelogram is base times height, and neither changed. Sliding the top edge sideways moves area around without adding any.` },
        { text: `More than ${c.detD}, because its sides are longer`, misconception: 'det-is-size', why: md`Longer sides do not mean more area. A very slanted parallelogram can have long sides and almost no area at all.` },
        { text: `Less than ${c.detD}, because it is squashed`, why: md`It is slanted, not squashed: its height is still ${c.D[1][1]}. Area would shrink only if the top edge came closer to the base.` },
      ],
      reveal: md`Next you will change the two columns yourself and watch the area of the image of the unit square.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Make the area vanish',
      body: md`
The shaded parallelogram is the image of the unit square under the matrix $A$ whose columns are the two arrows $a_1$ and $a_2$. Its area is printed in the figure. The slanted grid shows what happens to the rest of the plane.

Drag the tips of the two arrows.`,
      widget: c => ({ type: 'linmap', params: { mode: 'transform', matrix: c.Sh, matrixName: 'A', columnLabels: ['a₁', 'a₂'], editable: true, snap: 0.5, range: 4, showDet: true, animate: false } }),
      goal: 'Make the shaded area exactly 0 while both arrows stay non-zero.',
      done: (c, w) => Math.abs(w.det) < 1e-9 && Math.hypot(...w.columns[0]) > 0 && Math.hypot(...w.columns[1]) > 0,
      solution: c => ({ matrix: c.flat }),
      feedback: {
        right: md`
The area is 0 exactly when the two arrows lie on one line through the origin. Then the parallelogram has no height, and more than the unit square is lost: the whole grid collapses onto that line. The matrix **flattens the plane**.

On the way you may have seen the area turn negative. That happens when the second arrow crosses to the other side of the first: the image of the square is then a mirror image.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'The determinant',
      body: c => md`
The **determinant** of a square matrix $A$, written $\det(A)$, is the signed factor by which $A$ scales areas. Every region, not only the unit square, has its area multiplied by $|\det(A)|$. For a 2×2 matrix with first column [[a:a₁ = (a, c)]] and second column [[e:a₂ = (b, d)]]:

$$\det\begin{pmatrix} \qa{a} & \qe{b} \\ \qa{c} & \qe{d} \end{pmatrix} = \qa{a}\qe{d} - \qe{b}\qa{c}$$

It is the signed area of the shaded parallelogram spanned by the two columns. For $${mat(c.Sh)}$: $${adbc(c.Sh)} = ${c.detSh}$.

- A **negative** determinant means the map also flips the plane over, like a mirror.
- When all entries below the diagonal are zero (a triangular matrix), the determinant is the product of the diagonal entries.
- For 3×3 matrices the determinant plays the same role for volumes.`,
    },
    {
      kind: 'numeric', phase: 'name', id: 'singular-parameter',
      title: 'Determinant zero',
      body: c => md`
A determinant of **zero** means the columns lie on one line: they are linearly dependent, and the matrix flattens the plane onto a line (or a point). Many different inputs then land on the same output, so the map cannot be undone:

$$\det(A) = 0 \quad\Longleftrightarrow\quad A \text{ has no inverse}$$

If $\det(A) \neq 0$ the columns are independent, the matrix has full rank, and $A^{-1}$ exists.

For which value of $k$ does the matrix $\begin{pmatrix} ${c.kRow[0]} & ${c.kRow[1]} \\ ${c.kLeft} & k \end{pmatrix}$ have no inverse?`,
      answer: c => ({ value: c.kAns, tol: 0.01 }),
      hints: [md`Set the determinant $ad - bc$ equal to zero.`, c => md`$${c.kRow[0]}k - ${c.kRow[1]} \cdot ${c.kLeft} = 0$.`],
      feedback: {
        right: c => md`$\det = ${c.kRow[0]}k - ${c.kRow[1] * c.kLeft}$, which is zero for $k = ${c.kAns}$. Then the second column $(${c.kRow[1]}, ${c.kAns})$ is ${c.kRow[1] / c.kRow[0]} times the first column $(${c.kRow[0]}, ${c.kLeft})$: both on one line. For every other $k$ the matrix has an inverse.`,
        wrong: c => md`The matrix has no inverse exactly when its determinant is zero: solve $${c.kRow[0]} \cdot k - ${c.kRow[1]} \cdot ${c.kLeft} = 0$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Products, and the trace',
      body: md`
Applying $B$ and then $A$ scales areas by one factor and then by the other, so

$$\det(AB) = \det(A)\,\det(B)$$

Two consequences: $\det(A^{-1}) = 1/\det(A)$, because $A^{-1}A = I$ and $\det(I) = 1$. And $\det(B^{-1}AB) = \det(A)$: the determinant is the same in every basis. It belongs to the map, not to one table of numbers.

A second number with that property is the **trace**, the sum of the diagonal entries:

$$\operatorname{tr}\begin{pmatrix} a & b \\ c & d \end{pmatrix} = a + d$$

It satisfies $\operatorname{tr}(AB) = \operatorname{tr}(BA)$, and therefore $\operatorname{tr}(B^{-1}AB) = \operatorname{tr}(A)$. Unlike the determinant, the trace is additive, $\operatorname{tr}(A + B) = \operatorname{tr}(A) + \operatorname{tr}(B)$, and it has no simple picture. Its use will show in the next lesson.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`For $A = ${mat(c.A)}$ and $B = ${mat(c.B)}$, compute the determinants and traces, and check the rules for products.`,
      lines: [
        c => md`$\det(A) = ${adbc(c.A)} = ${c.detA}$ and $\det(B) = ${adbc(c.B)} = ${c.detB}$.`,
        c => md`The product is $AB = ${mat(c.AB)}$, with $\det(AB) = ${adbc(c.AB)} = ${c.detAB}$. That equals $${c.detA} \cdot ${c.detB}$.`,
        c => md`Traces: $\operatorname{tr}(A) = ${c.A[0][0]} + ${c.A[1][1]} = ${c.trA}$ and $\operatorname{tr}(B) = ${c.B[0][0]} + ${c.B[1][1]} = ${c.trB}$.`,
        c => md`In the other order $BA = ${mat(c.BA)}$, a different matrix. Yet $\operatorname{tr}(AB) = ${c.AB[0][0]} + ${c.AB[1][1]} = ${c.trAB}$ and $\operatorname{tr}(BA) = ${c.BA[0][0]} + ${c.BA[1][1]} = ${c.trBA}$, and $\det(BA) = ${c.detBA}$ as well.`,
        c => md`Describing the map $A$ in the basis formed by the columns of $B$ gives the matrix $B^{-1}AB$, with different entries. Its determinant is still ${c.detAt} and its trace still ${c.trAt}.`,
      ],
      ask: md`Why must $\det(AB)$ equal $\det(A)\det(B)$?`,
      options: c => [
        { text: `AB means "first B, then A": B multiplies every area by ${c.detB}, and A multiplies the result by ${c.detA}`, correct: true, why: md`Scaling factors applied one after the other multiply. This argument does not care about the order, which is why $\det(BA)$ is the same number even though $BA \neq AB$.` },
        { text: 'Because the entries of AB are the products of the matching entries of A and B', misconception: 'matmul-elementwise', why: md`A matrix product is not formed entry by entry. The rule comes from what the maps do to areas, not from a pattern in the entries.` },
        { text: 'Only because these two particular matrices happen to give AB = BA', misconception: 'matmul-commutes', why: md`They do not: $AB = ${mat(c.AB)}$ and $BA = ${mat(c.BA)}$. The rule holds for every pair of square matrices of the same size.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'det-and-trace-2x2', support: true,
      title: 'Two numbers from one matrix',
      body: c => md`
For a 2×2 matrix, $\det\begin{pmatrix} a & b \\ c & d \end{pmatrix} = ad - bc$ and $\operatorname{tr}\begin{pmatrix} a & b \\ c & d \end{pmatrix} = a + d$.

Compute both for $${mat(c.P)}$.`,
      rows: c => [`$${mat(c.P)}$`],
      cols: ['determinant', 'trace'],
      cells: c => [[{ value: c.detP, tol: 0.01 }, { value: c.trP, tol: 0.01 }]],
      hints: [c => md`Determinant: $${adbc(c.P)}$. Trace: $${c.P[0][0]} + ${c.P[1][1]}$.`],
      feedback: {
        right: c => md`$\det = ${adbc(c.P)} = ${c.detP}$ and $\operatorname{tr} = ${c.P[0][0]} + ${c.P[1][1]} = ${c.trP}$. This matrix multiplies areas by ${c.detP} and keeps orientation.`,
        wrong: c => md`The determinant subtracts the product of the off-diagonal entries: $${adbc(c.P)}$ (adding them instead gives ${c.wrongPlus}, which is not the determinant). The trace uses only the diagonal: $${c.P[0][0]} + ${c.P[1][1]}$.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'build-negative-determinant',
      title: 'Flip and double',
      body: c => md`
The shaded region is the image of the unit square under the matrix $A$ with columns $a_1$ and $a_2$.

Drag the tips of the two arrows to build a matrix with determinant exactly $${c.target}$: one that doubles areas and flips the plane over.`,
      widget: c => ({ type: 'linmap', params: { mode: 'transform', matrix: [[1, 0], [0, 1]], matrixName: 'A', columnLabels: ['a₁', 'a₂'], editable: true, snap: 0.5, range: 4, showDet: true, animate: false } }),
      check: (c, w) => (Math.abs(w.det - c.target) < 1e-9 ? true
        : Math.abs(w.det + c.target) < 1e-9 ? { ok: false, msg: 'This doubles areas but keeps the orientation: the determinant is +2.' }
          : { ok: false, msg: `The determinant is ${Number(w.det.toFixed(2))}, not ${c.target}.` }),
      solution: c => ({ matrix: c.flip }),
      hints: [md`Start from a matrix with determinant $+2$, such as a stretch. What changes the sign?`, md`Swapping the two columns, or reversing one of them, flips the orientation.`],
      feedback: {
        right: (c, w) => md`$\det = ${adbc(w.matrix)} = ${c.target}$. The sign records which side of $a_1$ the arrow $a_2$ lies on: if the shorter turn from $a_1$ to $a_2$ is anticlockwise (as from $(1, 0)$ to $(0, 1)$) the determinant is positive, if it is clockwise the determinant is negative. The size, 2, is the area.`,
        wrong: md`Use $ad - bc$ on the two columns, and watch the sign of the area printed in the figure.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'determinant-rules',
      title: 'Using the rules',
      body: c => md`
$A$ and $B$ are 2×2 matrices with $\det(A) = ${c.d3A}$ and $\det(B) = ${c.d3B}$. The matrix $2A$ is $A$ with every entry doubled.

Give the three determinants.`,
      rows: ['$\\det(AB)$', '$\\det(A^{-1})$', '$\\det(2A)$'],
      cols: ['value'],
      cells: c => [[{ value: c.d3AB, tol: 0.01 }], [{ value: c.d3Inv, tol: 0.006 }], [{ value: c.d3Twice, tol: 0.01 }]],
      hints: [md`$\det(AB) = \det(A)\det(B)$, and $\det(A^{-1}) = 1/\det(A)$.`, md`Doubling every entry doubles both columns. What happens to the area of a parallelogram when both of its sides double?`],
      feedback: {
        right: c => md`$\det(AB) = ${c.d3A} \cdot (${c.d3B}) = ${c.d3AB}$. $\det(A^{-1}) = 1/${c.d3A}$: the inverse must undo the scaling. $\det(2A) = 2^2 \cdot ${c.d3A} = ${c.d3Twice}$: doubling both columns of a 2×2 matrix multiplies the area by 4, not by 2.`,
        wrong: c => md`Products multiply: $${c.d3A} \cdot (${c.d3B})$. The inverse has the reciprocal determinant. For $2A$, each of the two columns is doubled, and each doubling doubles the area, so the factor is $2 \cdot 2$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'large-entries-zero-determinant',
      title: 'Large entries',
      body: c => md`The matrix $M = ${mat(c.M)}$ has entries much larger than 1. What does it do to areas?`,
      options: c => [
        { text: 'It sends every region to something of area 0', correct: true, why: md`$\det(M) = ${adbc(c.M)} = ${c.detM}$. The second column is twice the first, so $M$ flattens the plane onto one line, however large its entries are. It has no inverse: for example $${vec(c.m1)}$ and $${vec(c.m2)}$ are both sent to $${vec(c.Mm1)}$.` },
        { text: `It enlarges areas about ${c.prodDiagM}-fold, since its entries are around 10`, misconception: 'det-is-size', why: md`${c.prodDiagM} is only the first half of $ad - bc$. The determinant measures the area spanned by the columns, and columns that are long but parallel span none.` },
        { text: `It multiplies areas by ${c.sumM}, the sum of its entries`, misconception: 'det-of-sum', why: md`The determinant is not a sum of entries. It is $ad - bc$, and here the two products cancel exactly.` },
        { text: 'It cannot be said without knowing the region', why: md`The factor is the same for every region: that is what makes the determinant a property of the matrix.` },
      ],
      hints: [md`Compute $ad - bc$, or compare the two columns.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'volume-under-triangular-map',
      title: 'From area to volume',
      body: c => md`
In three dimensions the determinant of a 3×3 matrix is the factor by which **volumes** scale. For a triangular matrix (all entries below the diagonal are zero) it is the product of the diagonal entries.

A model transforms three features with the matrix

$$T = ${mat(c.T)}$$

A region of feature space with volume ${c.vol0} is sent through $T$. What is the volume of its image?`,
      answer: c => ({ value: c.vol1, tol: 0.01 }),
      hints: [md`First find $\det(T)$ from the diagonal.`, c => md`$\det(T) = ${c.diagT.join(' \\cdot ')}$. Multiply the original volume by it.`],
      feedback: {
        right: c => md`
$\det(T) = ${c.diagT.join(' \\cdot ')} = ${c.detT}$, so the volume becomes $${c.vol0} \cdot ${c.detT} = ${c.vol1}$. The entries above the diagonal slant the region without changing its volume, as the sideways push did for the parallelogram.

Because $\det(T) \neq 0$, the transformation loses no information and can be undone. This volume factor is also what rescales a probability density when its variables are transformed, which the Jacobian lesson (area scaling of a nonlinear map) and the change-of-variables lesson use.`,
        wrong: c => md`For a triangular matrix the determinant is the product of the diagonal entries, $${c.diagT.join(' \\cdot ')} = ${c.detT}$. The off-diagonal entries do not enter. Then multiply the volume ${c.vol0} by that factor.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-determinant-trace',
      title: 'From memory',
      body: md`Without looking back: what does the determinant of a matrix measure, how is it computed for a 2×2 matrix, what does a determinant of zero mean, and what is the trace?`,
      model: md`
The determinant is the signed factor by which a matrix scales areas (volumes in three dimensions); a negative sign means the orientation is flipped. For a 2×2 matrix with rows $(a, b)$ and $(c, d)$ it is $ad - bc$, the signed area of the parallelogram spanned by the columns.

A determinant of zero means the columns are dependent: the matrix flattens the plane onto a line or a point and has no inverse. Determinants of products multiply, $\det(AB) = \det(A)\det(B)$. The trace is the sum of the diagonal entries, with $\operatorname{tr}(AB) = \operatorname{tr}(BA)$. Both numbers are the same in every basis.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The **determinant** is the signed factor by which a matrix scales areas. For 2×2: $\det\begin{pmatrix} a & b \\ c & d \end{pmatrix} = ad - bc$. Negative means flipped.
- $\det(A) = 0$ exactly when the columns are dependent: the matrix flattens the plane and has **no inverse**.
- $\det(AB) = \det(A)\det(B)$, so $\det(A^{-1}) = 1/\det(A)$.
- The **trace** is the sum of the diagonal entries, and $\operatorname{tr}(AB) = \operatorname{tr}(BA)$.
- Determinant and trace do not change when the same map is written in another basis. Large entries do not mean a large determinant.

Next: the directions that a matrix only stretches, where the trace and the determinant are put to work together.`,
    },
  ],
};
