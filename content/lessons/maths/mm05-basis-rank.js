import { md, fmt } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const vec = v => `(${v.join(', ')})`;
const par = x => (x < 0 ? `(${fmt(x, 1)})` : fmt(x, 1));
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const fromCols = cols => cols[0].map((_, i) => cols.map(v => v[i]));
const column = (M, j) => M.map(r => r[j]);
const comb = (coefs, vs) => vs[0].map((_, i) => tidy(coefs.reduce((s, k, j) => s + k * vs[j][i], 0)));
// an arrow as three segments (shaft and two barbs), in data units
const arrow = (from, to, opts) => {
  const d = [to[0] - from[0], to[1] - from[1]], n = Math.hypot(d[0], d[1]);
  if (n < 1e-9) return [];
  const u = [d[0] / n, d[1] / n], h = Math.min(0.32, n / 2), w = 0.5;
  const barb = sgn => ({ x1: to[0], y1: to[1], x2: to[0] - h * (u[0] - sgn * w * u[1]), y2: to[1] - h * (u[1] + sgn * w * u[0]), ...opts });
  return [{ x1: from[0], y1: from[1], x2: to[0], y2: to[1], ...opts }, barb(1), barb(-1)];
};

export default {
  id: 'mm05-basis-rank',
  title: 'Basis, dimension and rank',
  track: 'maths',
  minutes: 14,
  question: 'How many vectors do you need to describe a space with no redundancy, and how many independent directions does a matrix really contain?',
  summary: 'Recognise a basis, find coordinates with respect to it, and compute the rank of a matrix as its number of independent columns.',
  prereqs: ['mm03-elimination', 'mm04-span-independence'],
  sources: [{ book: 'mml', chapter: 2, section: '2.6' }],
  misconceptions: {
    'three-vectors-fill-space': 'Assuming that n vectors always span an n-dimensional space',
    'spanning-is-basis': 'Calling any set that spans a space a basis, even when it contains redundant vectors',
  },

  setup({ E }) {
    const L = E.linalg;
    // Three arrows in the plane; the third is the sum of the first two.
    const p = [2, 1], q = [-1, 1], r = [1, 2];
    const target = [3, 3];
    const first = { a: 2, b: 1, c: 0 }, second = { a: 1, b: 0, c: 1 };
    const tipOf = s => comb([s.a, s.b, s.c], [p, q, r]);
    const pqCoords = L.solve(fromCols([p, q]), target).map(tidy);
    const rankPQR = L.rank(fromCols([p, q, r])), rankPQ = L.rank(fromCols([p, q]));
    const rAsPQ = L.solve(fromCols([p, q]), r).map(tidy);

    // Worked example: a 3 x 4 matrix.
    const A = [[1, 2, 0, 1], [2, 4, 1, 4], [1, 2, 1, 3]];
    const R = L.rref(A);
    const rankA = L.rank(A), rankAt = L.rank(L.transpose(A));
    const colBasis = L.columnSpace(A);
    const col2 = comb([R.R[0][1]], [colBasis[0]]), col4 = comb([R.R[0][3], R.R[1][3]], colBasis);
    const row3 = A[1].map((x, i) => x - A[0][i]);

    // Supported practice: coordinates with respect to a basis.
    const b1 = [1, 1], b2 = [1, 2], x = [4, 7];
    const coords = L.solve(fromCols([b1, b2]), x).map(tidy);

    // Rank of a 3 x 3 matrix whose third row is the sum of the first two.
    const M = [[1, 2, 3], [2, 1, 0], [3, 3, 3]];
    const rankM = L.rank(M), RM = L.rref(M);

    // Rank-one matrix with a prescribed column space.
    const dir = [1, 2];
    const rankOne = [[dir[0], -dir[0]], [dir[1], -dir[1]]];

    // Candidate bases of three-dimensional space.
    const good = [[1, 0, 0], [1, 1, 0], [1, 1, 1]];
    const four = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 1]];
    const flat = [[1, 0, 0], [0, 1, 0], [1, 1, 0]];
    const ranks = { good: L.rank(fromCols(good)), four: L.rank(fromCols(four)), flat: L.rank(fromCols(flat)) };

    // Transfer: an activity log whose third column is the sum of the first two.
    const days = [[30, 10], [45, 0], [20, 20], [60, 15], [10, 30]];
    const X = days.map(d => [d[0], d[1], d[0] + d[1]]);
    const rankX = L.rank(X);

    return {
      p, q, r, target, first, second, tipOf, pqCoords, rankPQR, rankPQ, rAsPQ,
      A, R, rankA, rankAt, colBasis, col2, col4, row3, b1, b2, x, coords, M, rankM, RM, dir, rankOne,
      good, four, flat, ranks, X, rankX, rankOneRank: L.rank(rankOne),
    };
  },

  claims: [
    c => JSON.stringify(c.tipOf(c.first)) === JSON.stringify(c.target) && JSON.stringify(c.tipOf(c.second)) === JSON.stringify(c.target),
    c => c.pqCoords[0] === c.first.a && c.pqCoords[1] === c.first.b && c.rankPQR === 2 && c.rankPQ === 2,
    c => c.rAsPQ[0] === 1 && c.rAsPQ[1] === 1,
    c => JSON.stringify(c.R.R) === '[[1,2,0,1],[0,0,1,2],[0,0,0,0]]' && JSON.stringify(c.R.pivots) === '[0,2]',
    c => c.rankA === 2 && c.rankAt === 2,
    c => JSON.stringify(c.colBasis) === '[[1,2,1],[0,1,1]]',
    c => JSON.stringify(c.col2) === JSON.stringify(column(c.A, 1)) && JSON.stringify(c.col4) === JSON.stringify(column(c.A, 3)),
    c => JSON.stringify(c.row3) === JSON.stringify(c.A[2]),
    c => c.coords[0] === 1 && c.coords[1] === 3,
    c => c.rankM === 2 && c.RM.pivots.length === 2 && c.M[2].every((v, i) => v === c.M[0][i] + c.M[1][i]),
    c => c.rankOneRank === 1 &&c.rankOne[0][0] * c.dir[1] - c.rankOne[1][0] * c.dir[0] === 0,
    c => c.ranks.good === 3 && c.ranks.four === 3 && c.ranks.flat === 2,
    c => c.rankX === 2 && c.X.length === 5 && c.X[0].length === 3,
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A recipe for a point',
      body: c => md`
Three arrows in the plane: $p = ${vec(c.p)}$, $q = ${vec(c.q)}$ and $r = ${vec(c.r)}$. Together they span the plane, so every point is a linear combination of them.

Take the point $${vec(c.target)}$. One recipe for it is

$$${c.first.a}\,p + ${c.first.b}\,q + ${c.first.c}\,r = ${vec(c.target)}$$

Think of the three amounts $(${c.first.a}, ${c.first.b}, ${c.first.c})$ as an address for the point, written in terms of $p$, $q$ and $r$.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Is the address unique?',
      body: c => md`
The point $${vec(c.target)}$ is reached by $${c.first.a}\,p + ${c.first.b}\,q + ${c.first.c}\,r$, with $p = ${vec(c.p)}$, $q = ${vec(c.q)}$, $r = ${vec(c.r)}$.

How many different triples of amounts $(a, b, c)$ reach this same point?`,
      options: [
        { text: 'Infinitely many', correct: true, why: md`Three arrows in a plane are linearly dependent, and that dependence lets you trade one arrow for the others without moving the end point.` },
        { text: 'Exactly one', why: md`That would be so with two independent arrows. A third arrow in the plane is redundant, and redundancy means the same point has more than one recipe.` },
        { text: 'Exactly three: one for each pair of arrows', why: md`Each pair does give a recipe, but you can also use all three arrows at once, in infinitely many ways.` },
      ],
      reveal: md`Next you will look for a second recipe yourself.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'A second recipe',
      body: c => md`
The path goes $a$ steps along $p$, then $b$ along $q$, then $c$ along $r$. It starts with the recipe $(${c.first.a}, ${c.first.b}, ${c.first.c})$ and ends on the marked point $${vec(c.target)}$.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 340, yTicks: [-4, -2, 0, 2, 4], directLabels: false,
          controls: [
            { id: 'a', label: 'a (steps of p)', min: -3, max: 3, step: 0.5, value: c.first.a },
            { id: 'b', label: 'b (steps of q)', min: -3, max: 3, step: 0.5, value: c.first.b },
            { id: 'c', label: 'c (steps of r)', min: -3, max: 3, step: 0.5, value: c.first.c },
          ],
          view: s => {
            const m1 = [s.a * c.p[0], s.a * c.p[1]], m2 = [m1[0] + s.b * c.q[0], m1[1] + s.b * c.q[1]], tip = [m2[0] + s.c * c.r[0], m2[1] + s.c * c.r[1]];
            const hit = Math.abs(tip[0] - c.target[0]) < 1e-9 && Math.abs(tip[1] - c.target[1]) < 1e-9;
            return {
              x: [-7, 7], y: [-4, 4], xLabel: '', yLabel: '',
              segments: [
                { x1: -7, y1: 0, x2: 7, y2: 0, width: 1 }, { x1: 0, y1: -4, x2: 0, y2: 4, width: 1 },
                ...arrow([0, 0], m1, { color: 0, width: 3 }), ...arrow(m1, m2, { color: 1, width: 3, dash: '6 4' }), ...arrow(m2, tip, { color: 2, width: 3, dash: '2 3' }),
              ],
              points: [{ x: c.target[0], y: c.target[1], color: 3, r: 8, opacity: 0.9 }, { x: tip[0], y: tip[1], color: 5, r: 4 }],
              texts: [{ x: c.target[0], y: c.target[1], text: vec(c.target), dx: 12, dy: -8 }],
              legend: [{ label: 'a·p', color: 0 }, { label: 'b·q', color: 1, dash: true }, { label: 'c·r', color: 2, dash: true }],
              readout: `${par(s.a)} $p$ + ${par(s.b)} $q$ + ${par(s.c)} $r$ = **(${fmt(tip[0], 1)}, ${fmt(tip[1], 1)})**${hit ? ': on the point' : ''}`,
              out: { hit, usesR: Math.abs(s.c) > 1e-9 },
            };
          },
        },
      }),
      goal: c => `End on ${vec(c.target)} again, this time with a non-zero amount of r.`,
      done: (c, w) => w.hit === true && w.usesR === true,
      solution: c => ({ ...c.second }),
      feedback: {
        right: c => md`
Another address for the same point. Since $r = p + q$, every step of $r$ can be traded for one step of $p$ and one of $q$, so all the triples $(${c.first.a} - t,\; ${c.first.b} - t,\; t)$ reach $${vec(c.target)}$.

Remove the redundant arrow $r$ and the trading stops: with $p$ and $q$ alone, the only recipe is $(${c.pqCoords[0]}, ${c.pqCoords[1]})$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Basis, coordinates, dimension',
      body: c => md`
A set of vectors is a **basis** of a space if it does two things at once:

- it **spans** the space (every vector can be reached), and
- it is **linearly independent** (no vector in the set is redundant).

In the figure, [[a:p]], [[b:q]] and [[c:r]] span the plane but are dependent: not a basis. [[a:p]] and [[b:q]] alone are a basis.

With a basis, every vector has **exactly one** recipe. Its coefficients are the **coordinates** of the vector with respect to that basis. The point $${vec(c.target)}$ has coordinates $(${c.pqCoords[0]}, ${c.pqCoords[1]})$ with respect to $p, q$.

A space has many bases, but all of them contain the same number of vectors. That number is the **dimension** of the space. The plane has dimension 2: one vector spans only a line, and three are always dependent. The familiar $(1, 0), (0, 1)$ is the **standard basis**, one basis among many.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Rank',
      body: md`
The columns of a matrix $A$ span a space, the **column space**: all the outputs $A\,x$. The **rank** of $A$ is the dimension of its column space, which is the number of linearly independent columns.

To find it, eliminate. The columns that receive a pivot are independent and the others are combinations of them, so

$$\operatorname{rank}(A) = \text{number of pivots}$$

Two facts worth knowing:

- The number of independent rows is the same number. A matrix has one rank, whether you count by columns or by rows.
- So the rank is at most the number of rows and at most the number of columns, and it can be smaller than both. When it equals the smaller of the two, the matrix has **full rank**.

A square matrix has an inverse exactly when it has full rank.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Find the rank of $A = ${mat(c.A)}$ and a basis of its column space.`,
      lines: [
        c => md`Eliminate to the reduced row echelon form: $${mat(c.R.R)}$.`,
        c => md`Pivots stand in columns 1 and 3. Two pivots, so $\operatorname{rank}(A) = ${c.rankA}$.`,
        c => md`A basis of the column space: columns 1 and 3 **of $A$ itself**, $${vec(c.colBasis[0])}$ and $${vec(c.colBasis[1])}$.`,
        c => md`The other columns are combinations of these, with coefficients read from the reduced form: column 2 is ${c.R.R[0][1]} × column 1, and column 4 is ${c.R.R[0][3]} × column 1 + ${c.R.R[1][3]} × column 3. Check: $${vec(c.colBasis[0])} + ${c.R.R[1][3]} \cdot ${vec(c.colBasis[1])} = ${vec(c.col4)}$.`,
        c => md`The rows agree: row 3 of $A$ is row 2 minus row 1, so only ${c.rankAt} rows are independent.`,
      ],
      ask: md`Line 3 takes the basis vectors from the original matrix $A$, not from the reduced form. Why?`,
      options: [
        { text: 'Row operations change the columns, and with them the column space. What they keep is which columns are combinations of which, so the reduced form says which columns to pick and A supplies the vectors', correct: true, why: md`The columns of the reduced form all have third entry 0, while the columns of $A$ do not, so the two matrices have different column spaces. The pattern of dependence between columns is the same in both.` },
        { text: 'Either would do, since row operations leave the column space unchanged', misconception: 'slip', why: md`Row operations keep the solutions of $A\,x = 0$ and the span of the rows, but not the span of the columns. Here the reduced form's columns all end in 0, and column 1 of $A$ does not.` },
        { text: 'It makes no difference: A has three rows, so its column space is all of three-dimensional space', misconception: 'rank-is-dimension', why: md`The rank is 2, not 3. The columns have three entries each, but they span only a plane inside three-dimensional space.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'coordinates-in-basis', support: true,
      title: 'Coordinates',
      body: c => md`
The vectors $b_1 = ${vec(c.b1)}$ and $b_2 = ${vec(c.b2)}$ are a basis of the plane. Find the coordinates of $x = ${vec(c.x)}$ with respect to this basis: the numbers $c_1$, $c_2$ with $c_1 b_1 + c_2 b_2 = x$.

Entry by entry, that is $c_1 + c_2 = ${c.x[0]}$ and $c_1 + 2c_2 = ${c.x[1]}$.`,
      rows: ['coordinate'],
      cols: ['$c_1$', '$c_2$'],
      cells: c => [[{ value: c.coords[0] }, { value: c.coords[1] }]],
      hints: [md`Subtract the first equation from the second.`],
      feedback: {
        right: c => md`$${c.coords[0]} \cdot ${vec(c.b1)} + ${c.coords[1]} \cdot ${vec(c.b2)} = ${vec(c.x)}$. The same vector is $${vec(c.x)}$ in the standard basis and $${vec(c.coords)}$ in this one. Because $b_1, b_2$ is a basis, no other pair of numbers works.`,
        wrong: c => md`Subtracting gives $c_2 = ${c.x[1]} - ${c.x[0]}$. Then use $c_1 + c_2 = ${c.x[0]}$.`,
      },
    },
    {
      kind: 'numeric', phase: 'practice', id: 'rank-three-by-three',
      body: c => md`What is the rank of $M = ${mat(c.M)}$?`,
      answer: c => ({ value: c.rankM, tol: 0 }),
      hints: [md`Eliminate and count the pivots.`, md`Row 2 minus 2 × row 1 and row 3 minus 3 × row 1 clear the first column. Compare the two rows that result.`],
      feedback: {
        right: c => md`Elimination leaves ${c.rankM} pivots: row 3 is the sum of rows 1 and 2, so it reduces to zeros. The rank is ${c.rankM}, although $M$ has three rows and three columns. $M$ does not have full rank, so it has no inverse.`,
        wrong: c => md`The rank is the number of pivots after elimination, not the number of rows or columns. Here row 3 equals row 1 plus row 2, so one row reduces to zeros.`,
      },
    },
    {
      kind: 'interact', phase: 'practice', id: 'rank-one-matrix',
      title: 'Build a rank-1 matrix',
      body: c => md`
The arrows marked î and ĵ are the two columns of a matrix $A$, and the slanted grid shows every output $A\,x$: the column space.

Drag the column tips to make a matrix of **rank 1** whose column space is the line through the origin and $${vec(c.dir)}$.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: [[2, 0], [0, 1]], matrixName: 'A', editable: true, animate: false, showDet: false, range: 4, snap: 0.5,
          readout: (s, info) => `Columns ${vec(info.columns[0])} and ${vec(info.columns[1])}: rank **${info.rank}**`,
          out: (s, info) => ({ onLine: info.columns.every(q => Math.abs(q[0] * c.dir[1] - q[1] * c.dir[0]) < 1e-9) }),
        },
      }),
      check: (c, w) => (w.rank === 1 && w.onLine ? true
        : { ok: false, msg: w.rank === 2 ? 'The columns are independent, so the outputs fill the plane: rank 2.' : w.rank === 0 ? 'Both columns are zero: the only output is the origin, rank 0.' : `Rank 1, but the columns do not lie on the line through ${vec(c.dir)}.` }),
      solution: c => ({ matrix: c.rankOne }),
      hints: [md`Rank 1 means the two columns span only a line.`, c => md`Put both column tips on the line through $${vec(c.dir)}$, for example at $${vec(c.dir)}$ and $${vec(c.dir.map(v => -v))}$. One of them may also be zero.`],
      feedback: {
        right: c => md`Both columns are multiples of $${vec(c.dir)}$, so every output $A\,x$ is too: the column space is a line, dimension 1. The matrix still has two rows and two columns. Rank counts independent columns, not columns.`,
        wrong: md`Both columns must lie on the required line, and they must not both be zero.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'which-is-basis',
      body: md`Which of these sets is a basis of three-dimensional space?`,
      options: c => [
        { text: c.good.map(vec).join(', '), correct: true, why: md`Three vectors, and elimination gives three pivots: they are independent and span the space. A basis does not have to be the standard one.` },
        { text: c.four.map(vec).join(', '), misconception: 'spanning-is-basis', why: md`These four span the space, but four vectors in three dimensions are dependent (the last is the sum of the others). Recipes would not be unique.` },
        { text: c.flat.map(vec).join(', '), misconception: 'three-vectors-fill-space', why: md`Three vectors, but the third is the sum of the first two. The rank is ${c.ranks.flat}: they span only a plane.` },
        { text: 'Only (1, 0, 0), (0, 1, 0), (0, 0, 1): a space has one basis', misconception: 'basis-is-standard', why: md`The standard basis is one basis. Any three independent vectors in three-dimensional space form another.` },
      ],
      hints: [md`A basis of a three-dimensional space has exactly three vectors, and they must be independent.`],
    },
    {
      kind: 'numeric', phase: 'transfer', id: 'rank-of-data-table',
      title: 'How much is in a data table?',
      body: c => md`
An activity log records, for each of five days, the minutes spent walking, the minutes spent running, and the total active minutes (walking plus running):

$$X = ${mat(c.X)}$$

What is the rank of $X$?`,
      answer: c => ({ value: c.rankX, tol: 0 }),
      hints: [md`The rank is the number of independent columns.`, md`Is any column a combination of the others?`],
      feedback: {
        right: c => md`The third column is the sum of the first two, and those two are independent, so the rank is ${c.rankX}. Five rows and three columns, but only two independent directions: every day's row is fixed by two numbers, and the five points lie on a plane in three-dimensional space. The rank measures how much independent information a data table holds, which later lessons use to compress data.`,
        wrong: md`Neither 5 (rows) nor 3 (columns) is the rank. Count the independent columns: the third is walking plus running.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-basis-rank',
      title: 'From memory',
      body: md`Without looking back: what makes a set of vectors a basis, what is the dimension of a space, and what is the rank of a matrix?`,
      model: md`
A basis is a set of vectors that spans the space and is linearly independent. Every vector then has exactly one recipe, whose coefficients are its coordinates with respect to that basis. All bases of a space have the same number of vectors, and that number is the dimension.

The rank of a matrix is the dimension of its column space: the number of independent columns, found as the number of pivots after elimination. It equals the number of independent rows, and it can be smaller than both the number of rows and the number of columns.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **basis** spans the space and is linearly independent. It gives every vector exactly one set of **coordinates**.
- All bases of a space have the same size, the **dimension**. The standard basis is only one choice.
- The **rank** of a matrix is the dimension of its column space: the number of pivots.
- Row rank equals column rank. The rank is **not** the number of rows or of columns; it is at most the smaller of the two.
- A square matrix is invertible exactly when it has full rank.

Next: matrices as maps between spaces, and what happens to a matrix when you change the basis.`,
    },
  ],
};
