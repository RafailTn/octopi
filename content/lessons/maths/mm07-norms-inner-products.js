import { md, fmt } from '../../../app/runtime/md.js';

const vec = v => `(${v.join(', ')})`;
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const col = v => `\\begin{pmatrix} ${v.join(' \\\\ ')} \\end{pmatrix}`;
const l1 = v => v.reduce((s, x) => s + Math.abs(x), 0);
const l2 = v => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
// Both axes of the unit-ball figure share one scale: plot area is 578 x 356 px.
const ASPECT = 578 / 356;

export default {
  id: 'mm07-norms-inner-products',
  title: 'Norms and inner products',
  track: 'maths',
  minutes: 14,
  question: 'How long is a vector, and how far apart are two vectors? Is there only one sensible answer?',
  summary: 'Compute Manhattan and Euclidean lengths and distances, get a length from the dot product, and build other lengths from an inner product defined by a symmetric, positive definite matrix.',
  prereqs: ['mm02-matrices', 'mm04-span-independence'],
  sources: [
    { book: 'mml', chapter: 3, section: '3.1' },
    { book: 'mml', chapter: 3, section: '3.2' },
    { book: 'mml', chapter: 3, section: '3.3' },
  ],
  misconceptions: {
    'symmetric-is-posdef': 'Assuming any symmetric matrix with positive entries defines an inner product',
    'inner-product-is-length': 'Taking the inner product of a vector with itself as its length, without the square root',
  },

  setup({ E }) {
    const L = E.linalg;
    const ip = (A, x, y) => L.dot(x, L.matvec(A, y));

    // Hook: one arrow, two lengths.
    const h = [3, 4];
    const diag = [0.5, 0.5];

    // Worked example: an inner product that is not the dot product.
    const A = [[2, 1], [1, 1]];
    const ex = [3, 1], ey = [1, -2];
    const Aey = L.matvec(A, ey), Aex = L.matvec(A, ex);

    // A first dot product.
    const dx = [2, 3, -1], dy = [4, 1, 5];
    // Supported practice.
    const v = [5, -12];
    // Distance in three dimensions.
    const p = [1, 5, 2], q = [3, 2, 8];
    const pq = L.sub(p, q);
    // Length under the inner product A.
    const x2 = [8, -2];
    const Ax2 = L.matvec(A, x2);

    // Which matrix gives an inner product?
    const M1 = [[3, 1], [1, 2]], M2 = [[1, 2], [2, 1]], M3 = [[1, 0], [0, 0]], M4 = [[1, 1], [0, 1]];
    const w2 = [1, -1], w3 = [0, 1], e1 = [1, 0], e2 = [0, 1];

    // Transfer: the nearest neighbour depends on the norm.
    const query = [1, 1], candA = [4, 4], candB = [6, 1];
    const dA = L.sub(candA, query), dB = L.sub(candB, query);

    return {
      h, hL1: L.pnorm(h, 1), hL2: L.pnorm(h, 2), diag, diagL1: l1(diag), diagL2: l2(diag),
      A, ex, ey, Aey, Aex, ipxy: ip(A, ex, ey), ipxx: ip(A, ex, ex), exLen: Math.sqrt(ip(A, ex, ex)), exDot: L.dot(ex, ex), exDotLen: L.norm(ex),
      posDefA: L.isPosDef(A), dx, dy, dxy: L.dot(dx, dy), dxx: L.dot(dx, dx),
      v, vL1: L.pnorm(v, 1), vL2: L.pnorm(v, 2),
      p, q, pq, distL2: L.norm(pq), distL1: L.pnorm(pq, 1), pqSq: L.dot(pq, pq),
      x2, Ax2, x2Sq: ip(A, x2, x2), x2Len: Math.sqrt(ip(A, x2, x2)), x2DotLen: L.norm(x2),
      M1, M2, M3, M4, w2, w3,
      pd1: L.isPosDef(M1), pd2: L.isPosDef(M2), pd3: L.isPosDef(M3),
      m2w: ip(M2, w2, w2), m3w: ip(M3, w3, w3), m4a: ip(M4, e1, e2), m4b: ip(M4, e2, e1),
      query, candA, candB, dA, dB,
      nn: { a1: L.pnorm(dA, 1), a2: L.pnorm(dA, 2), b1: L.pnorm(dB, 1), b2: L.pnorm(dB, 2) },
    };
  },

  claims: [
    c => c.hL1 === 7 && c.hL2 === 5,
    c => c.diagL1 === 1 && Math.abs(c.diagL2 - Math.SQRT1_2) < 1e-12 && c.diagL2 < 0.75,
    c => c.posDefA === true,
    c => c.dxy === 6 && c.dxx === 14,
    c => JSON.stringify(c.Aey) === '[0,-1]' && c.ipxy === -1,
    c => JSON.stringify(c.Aex) === '[7,4]' && c.ipxx === 25 && c.exLen === 5 && c.exDot === 10,
    c => c.vL1 === 17 && c.vL2 === 13,
    c => c.pqSq === 49 && c.distL2 === 7 && c.distL1 === 11,
    c => JSON.stringify(c.Ax2) === '[14,6]' && c.x2Sq === 100 && c.x2Len === 10,
    c => c.pd1 === true && c.pd2 === false && c.pd3 === false,
    c => c.m2w === -2 && c.m3w === 0 && c.m4a === 1 && c.m4b === 0,
    c => c.nn.a1 === 6 && c.nn.b1 === 5 && c.nn.b2 === 5 && Math.abs(c.nn.a2 - Math.sqrt(18)) < 1e-12,
    c => c.nn.b1 < c.nn.a1 && c.nn.a2 < c.nn.b2,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'Two trips to the same address',
      body: c => md`
A depot sits at the origin of a city whose streets form a square grid. A delivery address lies ${c.h[0]} blocks east and ${c.h[1]} blocks north: the vector $${vec(c.h)}$.

A van has to follow the streets, so it drives ${c.h[0]} blocks and then ${c.h[1]} blocks: **${c.hL1} blocks** in all. A drone flies in a straight line and covers **${c.hL2} blocks**.

Both have travelled from the origin to the tip of the same vector.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'How long is the vector?',
      body: c => md`
The vector $${vec(c.h)}$ was measured as ${c.hL1} (along the streets) and as ${c.hL2} (in a straight line).

Which of these numbers is the length of the vector?`,
      options: [
        { text: 'Both: each comes from a different, equally consistent rule for measuring length', correct: true, why: md`A length is whatever a chosen rule assigns, provided the rule behaves like a length. Both rules do, and each is the right one for some problems.` },
        { text: 'Only 5. The straight-line value is the true length, and 7 is something else', misconception: 'norm-is-euclidean', why: md`The straight-line rule is the familiar one, but it is one choice among several. The street rule satisfies the same basic properties of a length.` },
        { text: 'Neither, because a vector has no length until a unit is chosen', why: md`Units are a separate matter. With the block as the unit, each rule gives a definite number.` },
      ],
      reveal: md`Next you will compare the two rules across the whole plane, by looking at every vector that each rule calls "length 1".`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'All vectors of length 1',
      body: md`
Each closed curve collects the tips of all vectors that one rule gives length exactly 1. The solid diamond is for the street rule (add the sizes of the two entries). The dashed circle is for the straight-line rule.

Drag the tip of $x$. The readout gives both lengths of $x$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          width: 640, height: 400,
          handles: [{ id: 'x', axis: 'xy', value: [1.5, 1], snap: 0.25, label: 'tip of the vector x', color: 2 }],
          view: s => {
            const n = 96, cx = [], cy = [];
            for (let k = 0; k <= n; k++) { cx.push(Math.cos((2 * Math.PI * k) / n)); cy.push(Math.sin((2 * Math.PI * k) / n)); }
            const a = l1(s.x), b = l2(s.x);
            return {
              x: [-1.5 * ASPECT, 1.5 * ASPECT], y: [-1.5, 1.5],
              curves: [
                { x: [1, 0, -1, 0, 1], y: [0, 1, 0, -1, 0], color: 0, width: 2.4 },
                { x: cx, y: cy, color: 1, dash: true, width: 2.4 },
              ],
              segments: [{ x1: 0, y1: 0, x2: s.x[0], y2: s.x[1], color: 2, width: 2.4 }],
              legend: [
                { label: 'street length 1', color: 0, kind: 'line' },
                { label: 'straight-line length 1', color: 1, kind: 'line', dash: true },
                { label: 'x', color: 2, kind: 'line' },
              ],
              readout: `$x$ = (${s.x[0]}, ${s.x[1]}) · street length **${fmt(a, 2)}** · straight-line length **${fmt(b, 2)}**`,
              out: { l1: a, l2: b },
            };
          },
        },
      }),
      goal: 'Put the tip of x on the diamond (street length 1) at a place where its straight-line length is below 0.75.',
      done: (c, w) => Math.abs(w.l1 - 1) < 1e-9 && w.l2 < 0.75,
      solution: c => ({ x: c.diag }),
      feedback: {
        right: c => md`
At $${vec(c.diag)}$ the street length is ${c.diagL1} and the straight-line length is only ${fmt(c.diagL2, 3)}. On the axes the two rules agree; along the diagonals they differ most.

The diamond lies inside the circle, touching it on the axes. So a vector's straight-line length is never larger than its street length, and "all vectors of length 1" has a different shape for each rule.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Norms',
      body: md`
A **norm** is a rule that gives every vector $x$ a length $\|x\|$, a number that is never negative, and that behaves as a length should:

- Scaling: $\|k\,x\| = |k|\,\|x\|$. Doubling a vector doubles its length.
- Triangle inequality: $\|x + y\| \le \|x\| + \|y\|$. A detour is never shorter.
- Only the zero vector has length 0.

The two rules you compared are both norms. For $x = (x_1, \dots, x_n)$:

$$\qa{\|x\|_1} = |x_1| + \dots + |x_n| \qquad \qb{\|x\|_2} = \sqrt{x_1^2 + \dots + x_n^2}$$

The [[a:Manhattan norm]] is the street length (the diamond), the [[b:Euclidean norm]] the straight-line length (the circle).

A norm also measures how far apart two vectors are. The **distance** between $x$ and $y$ is the length of their difference, $d(x, y) = \|x - y\|$, so a different norm gives a different distance.`,
    },
    {
      kind: 'numeric', phase: 'name', id: 'dot-product-compute',
      title: 'The dot product',
      body: c => md`
The **dot product** of two vectors with the same number of entries multiplies matching entries and adds the results:

$$x \cdot y = x_1 y_1 + \dots + x_n y_n$$

It is also written $x^\top y$: the **transpose** $x^\top$ lays the column $x$ on its side as a row, and row times column gives exactly this sum. The result is one number, not a vector.

The dot product of a vector with itself is the sum of its squared entries, so the Euclidean norm is $\|x\|_2 = \sqrt{x \cdot x}$.

Compute $x \cdot y$ for $x = ${vec(c.dx)}$ and $y = ${vec(c.dy)}$.`,
      answer: c => ({ value: c.dxy, tol: 0.01 }),
      hints: [c => md`$${c.dx[0]} \cdot ${c.dy[0]} + ${c.dx[1]} \cdot ${c.dy[1]} + (${c.dx[2]}) \cdot ${c.dy[2]}$.`],
      feedback: {
        right: c => md`$${c.dx[0] * c.dy[0]} + ${c.dx[1] * c.dy[1]} + (${c.dx[2] * c.dy[2]}) = ${c.dxy}$. Two vectors go in and one number comes out. Dotting $x$ with itself gives ${c.dxx}, the square of its Euclidean length.`,
        wrong: c => md`Multiply first entries, second entries and third entries, then add the three products: $${c.dx[0] * c.dy[0]} + ${c.dx[1] * c.dy[1]} + (${c.dx[2] * c.dy[2]})$. The answer is a single number.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Inner products',
      body: md`
The dot product is one member of a family. An **inner product** $\langle x, y \rangle$ is any rule that turns two vectors into a number and is

- linear in each argument (sums and multiples can be pulled out),
- symmetric: $\langle x, y \rangle = \langle y, x \rangle$,
- **positive definite**: $\langle x, x \rangle > 0$ for every $x \neq 0$.

For vectors with $n$ entries, every inner product has the form

$$\langle x, y \rangle = x^\top A\, y$$

with a matrix $A$ that is symmetric and positive definite ($x^\top A\,x > 0$ for all $x \neq 0$). The dot product is the case $A = I$.

Every inner product gives a norm, $\|x\| = \sqrt{\langle x, x \rangle}$. The reverse fails: the Manhattan norm does not come from any inner product.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
Use the inner product $\langle x, y \rangle = x^\top A\,y$ with $A = ${mat(c.A)}$.

For $x = ${vec(c.ex)}$ and $y = ${vec(c.ey)}$, find $\langle x, y \rangle$ and the length of $x$.`,
      lines: [
        c => md`First $A\,y = ${mat(c.A)}${col(c.ey)} = ${col(c.Aey)}$.`,
        c => md`Then $\langle x, y \rangle = x \cdot (A\,y) = ${c.ex[0]} \cdot ${c.Aey[0]} + ${c.ex[1]} \cdot (${c.Aey[1]}) = ${c.ipxy}$.`,
        c => md`For the length, $A\,x = ${col(c.Aex)}$, so $\langle x, x \rangle = ${c.ex[0]} \cdot ${c.Aex[0]} + ${c.ex[1]} \cdot ${c.Aex[1]} = ${c.ipxx}$.`,
        c => md`The length is the square root: $\|x\| = \sqrt{${c.ipxx}} = ${c.exLen}$. With the dot product the same vector has length $\sqrt{${c.exDot}} \approx ${fmt(c.exDotLen, 2)}$.`,
        md`This $A$ is a valid choice: $x^\top A\,x = 2x_1^2 + 2x_1x_2 + x_2^2 = x_1^2 + (x_1 + x_2)^2$, a sum of two squares that is zero only when $x_1 = x_2 = 0$.`,
      ],
      ask: md`Why must $A$ be positive definite for $\sqrt{x^\top A\,x}$ to be a length?`,
      options: [
        { text: 'Otherwise some non-zero vector would get a squared length that is zero or negative', correct: true, why: md`A norm must give every non-zero vector a positive length. Positive definiteness is exactly the guarantee that $x^\top A\,x > 0$ whenever $x \neq 0$, so the square root exists and is positive.` },
        { text: 'So that all entries of A are positive, which keeps every product positive', misconception: 'symmetric-is-posdef', why: md`Positive entries are neither needed nor enough. A matrix with all entries positive can still give a negative $x^\top A\,x$ for a vector with entries of mixed sign.` },
        { text: 'So that the inner product of any two vectors is positive', why: md`Only $\langle x, x \rangle$ has to be positive. In this example $\langle x, y \rangle = -1$ for two different vectors, and that is allowed.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'two-norms-of-a-vector', support: true,
      title: 'Two lengths',
      body: c => md`
The Manhattan norm adds the sizes of the entries: $\|x\|_1 = |x_1| + |x_2|$. The Euclidean norm is $\|x\|_2 = \sqrt{x_1^2 + x_2^2}$.

Compute both for $x = ${vec(c.v)}$.`,
      rows: c => [`$x = ${vec(c.v)}$`],
      cols: ['Manhattan norm', 'Euclidean norm'],
      cells: c => [[{ value: c.vL1, tol: 0.01 }, { value: c.vL2, tol: 0.01 }]],
      hints: [c => md`Manhattan: $|${c.v[0]}| + |${c.v[1]}|$. Euclidean: $\sqrt{${c.v[0] ** 2} + ${c.v[1] ** 2}}$.`],
      feedback: {
        right: c => md`$|${c.v[0]}| + |${c.v[1]}| = ${c.vL1}$ and $\sqrt{${c.v[0] ** 2} + ${c.v[1] ** 2}} = ${c.vL2}$. The sign of an entry does not matter for either norm, and the Euclidean value is the smaller one, as it always is unless the vector lies along an axis.`,
        wrong: c => md`Take sizes before adding: $|${c.v[1]}| = ${Math.abs(c.v[1])}$. For the Euclidean norm, square each entry, add, then take the square root.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'euclidean-distance-3d',
      title: 'How far apart',
      body: c => md`What is the Euclidean distance between $p = ${vec(c.p)}$ and $q = ${vec(c.q)}$?`,
      answer: c => ({ value: c.distL2, tol: 0.01 }),
      hints: [md`The distance is the norm of the difference $p - q$.`, c => md`$p - q = ${vec(c.pq)}$. Square the entries, add them, take the square root.`],
      feedback: {
        right: c => md`$p - q = ${vec(c.pq)}$ and $\sqrt{${c.pq.map(x => x * x).join(' + ')}} = \sqrt{${c.pqSq}} = ${c.distL2}$. The Manhattan distance between the same two points is ${c.distL1}.`,
        wrong: c => md`Subtract entry by entry to get $${vec(c.pq)}$, then compute $\sqrt{(p - q) \cdot (p - q)}$. Adding the sizes of the entries gives the Manhattan distance, ${c.distL1}, which is a different quantity.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'length-under-inner-product',
      title: 'A different ruler',
      body: c => md`
An inner product is defined by $\langle x, y \rangle = x^\top A\,y$ with $A = ${mat(c.A)}$.

What is the length $\|x\| = \sqrt{\langle x, x \rangle}$ of $x = ${vec(c.x2)}$ under this inner product?`,
      answer: c => ({ value: c.x2Len, tol: 0.01 }),
      hints: [md`Compute $A\,x$ first, then take its dot product with $x$, then the square root.`, c => md`$A\,x = ${vec(c.Ax2)}$.`],
      feedback: {
        right: c => md`$A\,x = ${vec(c.Ax2)}$, so $\langle x, x \rangle = ${c.x2[0]} \cdot ${c.Ax2[0]} + (${c.x2[1]}) \cdot ${c.Ax2[1]} = ${c.x2Sq}$ and $\|x\| = ${c.x2Len}$. Under the dot product the same vector has length ${fmt(c.x2DotLen, 2)}: the inner product is the ruler, and changing it changes every length.`,
        wrong: c => md`$A\,x = ${vec(c.Ax2)}$ and $\langle x, x \rangle = x \cdot (A\,x) = ${c.x2Sq}$. The length is the square root of that. (${fmt(c.x2DotLen, 2)} is the length under the dot product, which ignores $A$.)`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-matrix-inner-product',
      title: 'Which matrix qualifies?',
      body: md`
The rule $\langle x, y \rangle = x^\top A\,y$ is an inner product only if $A$ is symmetric and positive definite ($x^\top A\,x > 0$ for every $x \neq 0$).

Which of these matrices defines an inner product?`,
      options: c => [
        { text: md`$${mat(c.M1)}$`, correct: true, why: md`It is symmetric, and $x^\top A\,x = 3x_1^2 + 2x_1x_2 + 2x_2^2 = 2x_1^2 + (x_1 + x_2)^2 + x_2^2$, which is positive for every non-zero $x$.` },
        { text: md`$${mat(c.M2)}$`, misconception: 'symmetric-is-posdef', why: md`Symmetric with positive entries, but not positive definite: for $x = ${vec(c.w2)}$, $x^\top A\,x = ${c.m2w}$. A negative squared length rules it out.` },
        { text: md`$${mat(c.M3)}$`, why: md`For $x = ${vec(c.w3)}$, $x^\top A\,x = ${c.m3w}$: a non-zero vector would have length 0. It ignores the second entry altogether.` },
        { text: md`$${mat(c.M4)}$`, why: md`It is not symmetric, so the order of the arguments matters: with $x = (1, 0)$ and $y = (0, 1)$, $x^\top A\,y = ${c.m4a}$ but $y^\top A\,x = ${c.m4b}$.` },
      ],
      hints: [md`Check symmetry first. Then try a vector with entries of opposite sign, such as $(1, -1)$, and a vector along one axis.`],
    },
    {
      kind: 'table', phase: 'transfer', id: 'nearest-neighbour-two-norms',
      title: 'Who is the nearest neighbour?',
      body: c => md`
A recommender describes each item by two features. A query item sits at $${vec(c.query)}$. Two candidates sit at $a = ${vec(c.candA)}$ and $b = ${vec(c.candB)}$. The system returns the candidate at the smallest distance from the query.

Fill in the four distances.`,
      rows: c => [`query to $a = ${vec(c.candA)}$`, `query to $b = ${vec(c.candB)}$`],
      cols: ['Manhattan distance', 'Euclidean distance'],
      cells: c => [
        [{ value: c.nn.a1, tol: 0.01 }, { value: c.nn.a2, tol: 0.01 }],
        [{ value: c.nn.b1, tol: 0.01 }, { value: c.nn.b2, tol: 0.01 }],
      ],
      hints: [c => md`The differences from the query are $${vec(c.dA)}$ for $a$ and $${vec(c.dB)}$ for $b$.`, md`Take the Manhattan and the Euclidean norm of each difference.`],
      feedback: {
        right: c => md`
The differences are $${vec(c.dA)}$ and $${vec(c.dB)}$. Manhattan: ${c.nn.a1} and ${c.nn.b1}, so $b$ is nearer. Euclidean: ${fmt(c.nn.a2, 2)} and ${c.nn.b2}, so $a$ is nearer.

The answer to "which item is most similar" depends on the norm. Choosing a norm, or an inner product, is a modelling decision, and a method that uses distances inherits it.`,
        wrong: c => md`Subtract the query from each candidate: $${vec(c.dA)}$ and $${vec(c.dB)}$. For each, add the sizes of the entries (Manhattan), and take the square root of the sum of squares (Euclidean).`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-norms-inner-products',
      title: 'From memory',
      body: md`Without looking back: what is a norm, how do the Manhattan and Euclidean norms differ, and how does an inner product give a length and a distance?`,
      model: md`
A norm gives every vector a non-negative length that scales with the vector, obeys the triangle inequality, and is zero only for the zero vector. The Manhattan norm adds the sizes of the entries; the Euclidean norm is the square root of the sum of squared entries, which is $\sqrt{x \cdot x}$ with the dot product.

An inner product is a symmetric, positive definite rule that is linear in each argument; for vectors of numbers it is $x^\top A\,y$ with $A$ symmetric and positive definite, and the dot product is the case $A = I$. It gives the length $\sqrt{\langle x, x \rangle}$, and the distance between two vectors is the length of their difference.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **norm** assigns lengths. There is more than one: the **Manhattan norm** adds the sizes of the entries, the **Euclidean norm** is $\sqrt{x_1^2 + \dots + x_n^2}$.
- The **dot product** $x \cdot y = x^\top y$ adds the products of matching entries, and $\|x\|_2 = \sqrt{x \cdot x}$.
- An **inner product** is $\langle x, y \rangle = x^\top A\,y$ with $A$ symmetric and positive definite. It gives the norm $\sqrt{\langle x, x \rangle}$.
- **Distance** is the norm of the difference, $d(x, y) = \|x - y\|$.
- Which vectors count as close depends on the norm you choose.

Next: an inner product measures more than length. It also gives the angle between two vectors.`,
    },
  ],
};
