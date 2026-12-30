import { md } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const tidyM = M => M.map(r => r.map(tidy));
const vec = v => `(${v.join(', ')})`;
const par = x => (x < 0 ? `(${x})` : `${x}`);
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const col = v => `\\begin{pmatrix} ${v.join(' \\\\ ')} \\end{pmatrix}`;
const column = (M, j) => M.map(r => r[j]);

export default {
  id: 'mm06-linear-maps',
  title: 'Linear maps and change of basis',
  track: 'maths',
  minutes: 15,
  question: 'A matrix describes a map using one particular basis. What stays the same, and what changes, when you describe the same map in another basis?',
  summary: 'Build the matrix of a linear map from the images of basis vectors, rewrite it in a new basis, and find what the map collapses (its kernel) and what it can reach (its image).',
  prereqs: ['mm02-matrices', 'mm05-basis-rank'],
  sources: [{ book: 'mml', chapter: 2, section: '2.7' }],
  misconceptions: {
    'affine-is-linear': 'Calling a map with a constant shift (Wx + b) linear',
    'kernel-is-zero-only': 'Assuming the only input a matrix sends to zero is the zero vector',
  },

  setup({ E }) {
    const L = E.linalg;
    // A map, and a second basis in which to describe it.
    const A = [[4, -2], [1, 1]];
    const B = [[2, 1], [1, 1]];
    const b1 = column(B, 0), b2 = column(B, 1);
    const Binv = tidyM(L.inverse(B));
    const x0 = [4, 3], c0 = L.solve(B, x0).map(tidy);
    const xT = [1, 2], cT = L.solve(B, xT).map(tidy);
    const AB = L.matmul(A, B);
    const At = tidyM(L.changeOfBasis(A, B));
    const AtByHand = tidyM(L.matmul(Binv, AB));
    // Check on one vector: both routes agree.
    const direct = L.matvec(A, x0);
    const newC = L.matvec(At, c0).map(tidy);
    const viaNew = L.matvec(B, newC).map(tidy);
    const wrongOrder = tidyM(L.matmul(L.matmul(B, A), Binv));

    // Supported practice: a map from the images of the standard basis.
    const e1to = [2, 1], e2to = [-1, 3], px = [3, 2];
    const P = [[e1to[0], e2to[0]], [e1to[1], e2to[1]]];
    const Ppx = L.matvec(P, px);

    // Unsupported: another change of basis.
    const A2 = [[2, 1], [1, 1]], B2 = [[1, 1], [0, 1]];
    const B2inv = tidyM(L.inverse(B2));
    const A2B2 = L.matmul(A2, B2);
    const A2t = tidyM(L.changeOfBasis(A2, B2));

    // Kernel and image in the plane.
    const K = [[1, 2], [1, 2]];
    const kNull = L.nullSpace(K);
    const kSol = [2, -1];
    const kImg = L.columnSpace(K);
    const kRank = L.rank(K);

    // Rank-nullity for a 3 x 5 matrix.
    const W5 = [[1, 0, 0, 1, 2], [0, 1, 0, 1, 0], [0, 0, 1, 0, 1]];
    const w5 = { rows: W5.length, cols: W5[0].length, rank: L.rank(W5), nullity: L.nullSpace(W5).length };

    // Transfer: a direction the model cannot see.
    const W = [[1, 0, 1], [0, 1, 1]];
    const wNull = L.nullSpace(W);
    const wRank = L.rank(W);
    const xa = [2, 5, 1], xb = xa.map((v, i) => v + wNull[0][i]);
    const outA = L.matvec(W, xa), outB = L.matvec(W, xb);

    // A shift is not linear.
    const shift = [1, 0];

    return {
      A, B, b1, b2, Binv, x0, c0, xT, cT, AB, At, AtByHand, direct, newC, viaNew, wrongOrder,
      BinvB: tidyM(L.matmul(Binv, B)), I2: L.eye(2),
      e1to, e2to, px, P, Ppx, A2, B2, B2inv, A2B2, A2t, K, kNull, kSol, Kk: L.matvec(K, kSol), kImg, kRank,
      W5, w5, W, wNull, wRank, xa, xb, outA, outB, shift,
    };
  },

  claims: [
    c => JSON.stringify(c.Binv) === '[[1,-1],[-1,2]]' && JSON.stringify(c.BinvB) === JSON.stringify(c.I2),
    c => JSON.stringify(c.c0) === '[1,2]' && JSON.stringify(c.cT) === '[-1,3]',
    c => JSON.stringify(c.AB) === '[[6,2],[3,2]]',
    c => JSON.stringify(c.At) === '[[3,0],[0,2]]' && JSON.stringify(c.AtByHand) === JSON.stringify(c.At),
    c => JSON.stringify(c.direct) === '[10,7]' && JSON.stringify(c.newC) === '[3,4]' && JSON.stringify(c.viaNew) === JSON.stringify(c.direct),
    c => JSON.stringify(c.wrongOrder) !== JSON.stringify(c.At),
    c => JSON.stringify(c.Ppx) === '[4,9]',
    c => JSON.stringify(c.B2inv) === '[[1,-1],[0,1]]' && JSON.stringify(c.A2B2) === '[[2,3],[1,2]]' && JSON.stringify(c.A2t) === '[[1,1],[1,2]]',
    c => JSON.stringify(c.kNull) === '[[-2,1]]' && c.Kk[0] === 0 && c.Kk[1] === 0 && c.kRank === 1 && JSON.stringify(c.kImg) === '[[1,1]]',
    c => c.w5.rank === 3 && c.w5.nullity === 2 && c.w5.rank + c.w5.nullity === c.w5.cols,
    c => JSON.stringify(c.wNull) === '[[-1,-1,1]]' && c.wRank === 2 && JSON.stringify(c.outA) === JSON.stringify(c.outB),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two descriptions of one plane',
      body: c => md`
The matrix

$$A = ${mat(c.A)}$$

records where a map sends $(1, 0)$ and $(0, 1)$: its two columns. That is a description in the standard basis.

A colleague prefers another basis of the plane, $b_1 = ${vec(c.b1)}$ and $b_2 = ${vec(c.b2)}$, and gives every point by its coordinates with respect to it. The point $${vec(c.x0)}$ is $${c.c0[0]} \cdot b_1 + ${c.c0[1]} \cdot b_2$, so for them it has coordinates $${vec(c.c0)}$.

They want to describe the **same map**, with inputs and outputs both written in their coordinates.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'The same table?',
      body: c => md`
You describe a map of the plane by the matrix $A = ${mat(c.A)}$, using the standard basis. Your colleague describes the same map using the basis $${vec(c.b1)}$, $${vec(c.b2)}$ for inputs and outputs.

Do they write down the same table of numbers?`,
      options: [
        { text: 'No: the same map gets a different matrix in a different basis', correct: true, why: md`A matrix lists the images of the basis vectors, in coordinates. Change the basis and both the vectors listed and the coordinates used change.` },
        { text: 'Yes: a map has one matrix, whatever basis is used', why: md`The map is one thing, but a matrix is a description of it relative to a basis. Different bases give different descriptions.` },
        { text: 'Yes, up to the order of the columns', why: md`Reordering columns corresponds to reordering the same basis vectors. A genuinely different basis changes the entries themselves.` },
      ],
      reveal: md`To find the colleague's matrix you first need to translate between the two sets of coordinates.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'Translate coordinates',
      body: c => md`
The slanted grid is your colleague's graph paper: its lines run along $b_1$ and $b_2$ (the arrows marked î and ĵ). The faint square grid is yours.

The dotted arrow $c$ holds coordinates in the new basis. The solid arrow $Bc$ is the point they describe, $c_1 b_1 + c_2 b_2$, in standard coordinates. At the start $c = ${vec(c.c0)}$ gives the point $${vec(c.x0)}$.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.B, matrixName: 'B', editable: false, animate: false, showDet: false, range: 4, snap: 0.5,
          vectors: [{ id: 'w', value: c.c0, label: 'c', color: 3, draggable: true }],
          readout: (s, info) => `New coordinates $c$ = ${vec(s.w)}: the point ${par(s.w[0])} × ${vec(c.b1)} + ${par(s.w[1])} × ${vec(c.b2)} = **${vec(info.images.w)}**`,
          out: (s, info) => ({ px: info.images.w[0], py: info.images.w[1] }),
        },
      }),
      goal: c => `Find the coordinates c, in the new basis, of the point ${vec(c.xT)}.`,
      done: (c, w) => Math.abs(w.px - c.xT[0]) < 1e-9 && Math.abs(w.py - c.xT[1]) < 1e-9,
      solution: c => ({ w: c.cT }),
      feedback: {
        right: c => md`
$${vec(c.xT)} = ${c.cT[0]} \cdot b_1 + ${c.cT[1]} \cdot b_2$, so its new coordinates are $${vec(c.cT)}$. Same point, different numbers.

The matrix $B$ with $b_1$ and $b_2$ as columns turns new coordinates into standard ones: $x = B\,c$. You have just gone the other way, which is the job of the inverse: $c = B^{-1}x$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Linear maps and their matrices',
      body: md`
A map $\Phi$ between vector spaces is **linear** if it respects sums and multiples:

$$\Phi(x + y) = \Phi(x) + \Phi(y), \qquad \Phi(k\,x) = k\,\Phi(x)$$

Then $\Phi$ is fixed by what it does to a basis, because every vector is a combination of basis vectors. Writing the images of the basis vectors as columns gives the **matrix of the map with respect to that basis**. Every matrix defines a linear map, $x \mapsto A\,x$, and every linear map between finite-dimensional spaces has a matrix once bases are chosen.

Coordinates are translated by a matrix too. With the new basis vectors [[a:b₁]] and [[e:b₂]] as the columns of $B$ (the arrows î and ĵ of the figure):

$$x = B\,c \qquad\text{and}\qquad c = B^{-1}x$$

where $c$ holds the new coordinates and $x$ the standard ones. $B$ has an inverse because the columns of a basis are independent.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Same map, new basis',
      body: md`
Let $A$ be the matrix of a map in the standard basis. Its matrix in the basis given by the columns of $B$ is

$$\tilde{A} = B^{-1} A\, B$$

Read the product from right to left, the order in which it acts on a vector of new coordinates:

1. $B$ translates the new coordinates into standard ones.
2. $A$ applies the map, in standard coordinates.
3. $B^{-1}$ translates the result back into new coordinates.

$A$ and $\tilde{A}$ contain different numbers and describe the same map. Properties of the map itself, such as its rank, are the same for both.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Find the matrix $\tilde{A}$ of the map $A = ${mat(c.A)}$ in the basis $b_1 = ${vec(c.b1)}$, $b_2 = ${vec(c.b2)}$.`,
      lines: [
        c => md`Basis vectors as columns: $B = ${mat(c.B)}$. Its inverse is $B^{-1} = ${mat(c.Binv)}$ (check: $B^{-1}B = I$).`,
        c => md`$AB$ has the images of the basis vectors as columns: $A\,b_1 = ${vec(column(c.AB, 0))}$ and $A\,b_2 = ${vec(column(c.AB, 1))}$, so $AB = ${mat(c.AB)}$.`,
        c => md`Translate back: $\tilde{A} = B^{-1}(AB) = ${mat(c.Binv)}${mat(c.AB)} = ${mat(c.At)}$.`,
        c => md`Check with the point $${vec(c.x0)}$, new coordinates $${vec(c.c0)}$. $\tilde{A}$ sends these to $${vec(c.newC)}$, which is the point $${c.newC[0]}\,b_1 + ${c.newC[1]}\,b_2 = ${vec(c.viaNew)}$. Directly: $A${col(c.x0)} = ${col(c.direct)}$. The same.`,
        c => md`In this basis the map is simple: it multiplies the first coordinate by ${c.At[0][0]} and the second by ${c.At[1][1]}. The table $A$ hid that. How to find such a convenient basis is the subject of later lessons.`,
      ],
      ask: md`Why is $B$ on the right of $A$ and $B^{-1}$ on the left, and not the other way round?`,
      options: c => [
        { text: 'The rightmost matrix acts first. The input arrives in new coordinates, so it must first be translated to standard ones (B), then mapped (A), then translated back (B⁻¹)', correct: true, why: md`$A$ only understands standard coordinates, so it has to sit between the two translations, with the translation into standard coordinates acting first.` },
        { text: 'The order is a convention; B A B⁻¹ would give the same matrix', misconception: 'matmul-commutes', why: md`Matrix products depend on the order. Here $B A B^{-1} = ${mat(c.wrongOrder)}$, which is not $\tilde{A}$. That product answers a different question.` },
        { text: 'Because B⁻¹ and B cancel, leaving A unchanged', misconception: 'matmul-commutes', why: md`They would cancel only if they were next to each other. $A$ stands between them and cannot be moved past either, so $B^{-1}AB$ is in general different from $A$.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'image-from-basis-images', support: true,
      title: 'A map from two images',
      body: c => md`
A linear map $\Phi$ of the plane sends $(1, 0)$ to $${vec(c.e1to)}$ and $(0, 1)$ to $${vec(c.e2to)}$.

Because $\Phi$ is linear, $\Phi(${c.px[0]}, ${c.px[1]}) = ${c.px[0]}\,\Phi(1, 0) + ${c.px[1]}\,\Phi(0, 1)$. Compute it.`,
      rows: c => [`$\\Phi(${c.px[0]}, ${c.px[1]})$`],
      cols: ['first entry', 'second entry'],
      cells: c => [[{ value: c.Ppx[0] }, { value: c.Ppx[1] }]],
      hints: [c => md`$${c.px[0]} \cdot ${vec(c.e1to)} + ${c.px[1]} \cdot ${vec(c.e2to)}$.`],
      feedback: {
        right: c => md`$${c.px[0]} \cdot ${vec(c.e1to)} + ${c.px[1]} \cdot ${vec(c.e2to)} = ${vec(c.Ppx)}$. This is the matrix-vector product with $${mat(c.P)}$: the matrix of $\Phi$ in the standard basis has the two images as its columns.`,
        wrong: c => md`Multiply $${vec(c.e1to)}$ by ${c.px[0]} and $${vec(c.e2to)}$ by ${c.px[1]}, then add entry by entry.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'change-of-basis-matrix',
      title: 'Change the basis',
      body: c => md`
In the standard basis a map has the matrix $A = ${mat(c.A2)}$. A new basis is given by the columns of $B = ${mat(c.B2)}$, with $B^{-1} = ${mat(c.B2inv)}$.

Compute the matrix of the same map in the new basis.`,
      rows: ['row 1', 'row 2'],
      cols: ['column 1', 'column 2'],
      cells: c => c.A2t.map(r => r.map(x => ({ value: x }))),
      hints: [
        md`The matrix in the new basis is $B^{-1}AB$. Compute $AB$ first.`,
        c => md`$AB = ${mat(c.A2B2)}$. Now multiply by $B^{-1}$ from the left.`,
      ],
      feedback: {
        right: c => md`$AB = ${mat(c.A2B2)}$ and $B^{-1}(AB) = ${mat(c.A2t)}$. The entries differ from those of $A$, and the map is the same. A new basis does not always make the matrix simpler; it depends on the basis.`,
        wrong: c => md`Use $\tilde{A} = B^{-1}AB$, keeping the order. First $AB = ${mat(c.A2B2)}$, then multiply $${mat(c.B2inv)}$ by it.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'find-kernel-vector',
      title: 'What a map collapses',
      body: c => md`
The **image** of a linear map is the set of all its outputs: for a matrix, its column space. The **kernel** (or null space) is the set of all inputs that are sent to the zero vector.

The matrix $K = ${mat(c.K)}$ flattens the plane onto a line, so its image is that line. The dotted arrow is an input $w$ and the solid arrow is $Kw$.

Drag $w$ to a **non-zero** vector in the kernel of $K$, or focus the dot and use the arrow keys. Scroll this panel for the bottom of the grid and the $Kw$ readout.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.K, matrixName: 'K', columnLabels: ['col 1', 'col 2'], editable: false, animate: false, showDet: false, range: 4, snap: 0.5,
          vectors: [{ id: 'w', value: [1, 1], label: 'w', color: 3, draggable: true }],
          readout: (s, info) => `$w$ = ${vec(s.w)}, $Kw$ = **${vec(info.images.w)}**`,
          out: (s, info) => ({ kx: info.images.w[0], ky: info.images.w[1], len: Math.hypot(s.w[0], s.w[1]) }),
        },
      }),
      check: (c, w) => (w.len < 1e-9 ? { ok: false, msg: 'The zero vector is always in the kernel. Find a non-zero one.' }
        : Math.abs(w.kx) < 1e-9 && Math.abs(w.ky) < 1e-9 ? true : { ok: false, msg: `K sends this w to (${w.kx}, ${w.ky}), not to zero.` }),
      solution: c => ({ w: c.kSol }),
      hints: [c => md`$K${col(['x', 'y'])} = ${col(['x + 2y', 'x + 2y'])}$. When is that zero?`, c => md`You need $x + 2y = 0$, for example $${vec(c.kSol)}$.`],
      feedback: {
        right: c => md`
$K w = 0$ exactly when $x + 2y = 0$: the kernel is the line of all multiples of $${vec(c.kSol)}$, dimension 1. The image is the line of multiples of $${vec(c.kImg[0])}$, also dimension 1 (the rank).

The two dimensions add up to the dimension of the input space, here $1 + 1 = 2$. This holds for every matrix: **dimension of kernel + rank = number of columns**. Each input dimension is either collapsed or survives into the image.`,
        wrong: md`Look for an input whose image is the origin.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'kernel-dimension',
      body: c => md`
For every matrix, the dimension of the kernel plus the rank equals the number of columns.

The matrix

$$W = ${mat(c.W5)}$$

maps vectors with ${c.w5.cols} entries to vectors with ${c.w5.rows} entries and has rank ${c.w5.rank}. What is the dimension of its kernel?`,
      answer: c => ({ value: c.w5.nullity, tol: 0 }),
      hints: [md`How many columns does $W$ have? How many of those dimensions survive into the image?`],
      feedback: {
        right: c => md`${c.w5.cols} input dimensions, of which ${c.w5.rank} survive into the image, so ${c.w5.cols} - ${c.w5.rank} = ${c.w5.nullity} are collapsed. In elimination terms: ${c.w5.rank} pivot columns and ${c.w5.nullity} free variables. A map from a larger space to a smaller one always has a kernel bigger than the zero vector alone.`,
        wrong: c => md`Kernel dimension = number of columns minus rank, and $W$ has ${c.w5.cols} columns (not ${c.w5.rows}: that is the number of rows).`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'shift-not-linear',
      body: c => md`
A model computes $x \mapsto W\,x + b$ with a fixed matrix $W$ and a fixed non-zero vector $b$. Is this a linear map?`,
      options: [
        { text: 'No. It sends the zero vector to b, and a linear map must send zero to zero', correct: true, why: md`From $\Phi(k\,x) = k\,\Phi(x)$ with $k = 0$, a linear map sends $0$ to $0$. A linear map followed by a constant shift is called an **affine** map. It is linear only when $b = 0$.` },
        { text: 'Yes: it contains no squares or products of the entries of x', misconception: 'affine-is-linear', why: md`"No powers" describes the formula, but linearity is the pair of rules about sums and multiples. Here doubling $x$ does not double the output, because $b$ is not doubled.` },
        { text: 'Yes, provided W has an inverse', misconception: 'affine-is-linear', why: md`Invertibility is a separate matter. Whatever $W$ is, the shift by $b$ moves the origin, which no linear map does.` },
      ],
      hints: [md`Test the rule $\Phi(k\,x) = k\,\Phi(x)$ with $k = 0$.`],
    },
    {
      kind: 'table', phase: 'transfer', id: 'invisible-direction',
      title: 'A direction the model cannot see',
      body: c => md`
A linear model turns three input features into two outputs, $x \mapsto W\,x$ with

$$W = ${mat(c.W)}$$

Changing the input from $x$ to $x + d$ changes the output by $W d$, so the outputs stay the same exactly when $d$ is in the kernel of $W$.

Find the change $d = (d_1, d_2, 1)$ that leaves both outputs unchanged.`,
      rows: ['value'],
      cols: ['$d_1$', '$d_2$'],
      cells: c => [[{ value: c.wNull[0][0] }, { value: c.wNull[0][1] }]],
      hints: [md`Write out $W d = 0$ row by row with $d_3 = 1$.`, md`Row 1: $d_1 + 1 = 0$. Row 2: $d_2 + 1 = 0$.`],
      feedback: {
        right: c => md`$d = ${vec(c.wNull[0])}$. For example the inputs $${vec(c.xa)}$ and $${vec(c.xb)}$ differ by $d$ and both give the output $${vec(c.outA)}$. $W$ has rank ${c.wRank} and 3 columns, so its kernel has dimension 1: one direction of the input is invisible to the model, and the input cannot be recovered from the output.`,
        wrong: md`$W d = (d_1 + d_3,\; d_2 + d_3)$. Set $d_3 = 1$ and make both entries zero.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-linear-maps',
      title: 'From memory',
      body: md`Without looking back: what makes a map linear, how do you get its matrix in a new basis, and what are its kernel and image?`,
      model: md`
A map is linear if it respects sums and multiples: $\Phi(x + y) = \Phi(x) + \Phi(y)$ and $\Phi(kx) = k\Phi(x)$. It is fixed by the images of the basis vectors, and those images, as columns, are its matrix with respect to that basis.

If $B$ has the new basis vectors as columns, new coordinates $c$ and standard coordinates $x$ are related by $x = Bc$, and the matrix of the map in the new basis is $B^{-1}AB$. The image is the set of all outputs (the column space); the kernel is the set of inputs sent to zero. Dimension of kernel plus rank equals the number of columns.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **linear map** respects sums and multiples. It is fixed by the images of a basis, and those images are the columns of its matrix.
- A matrix describes a map **relative to a basis**. With the new basis as the columns of $B$: $x = B\,c$, and the map's matrix becomes $B^{-1}AB$.
- The **image** is everything the map can output; the **kernel** is everything it sends to zero.
- **Dimension of kernel + rank = number of columns.**
- $W\,x + b$ with $b \neq 0$ is **affine**, not linear.

Next: affine spaces, where the solutions of a system need not pass through the origin.`,
    },
  ],
};
