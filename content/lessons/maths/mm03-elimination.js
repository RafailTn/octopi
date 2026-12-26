import { md, fmt } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const vec = v => `(${v.join(', ')})`;
const term = (k, name, first) => {
  const m = Math.abs(k), body = (m === 1 ? '' : fmt(m, 2)) + name;
  return first ? (k < 0 ? '-' : '') + body : (k < 0 ? ' - ' : ' + ') + body;
};
// "2x - y + z = 4" from coefficients, skipping zero terms
const lin = (coef, rhs, names = ['x', 'y', 'z']) => {
  const parts = [];
  coef.forEach((k, i) => { if (Math.abs(k) > 1e-12) parts.push(term(k, names[i], !parts.length)); });
  return `${parts.length ? parts.join('') : '0'} = ${typeof rhs === 'number' ? fmt(rhs, 2) : rhs}`;
};
const sys = (A, b) => `\\begin{gathered} ${A.map((r, i) => lin(r, b[i])).join(' \\\\ ')} \\end{gathered}`;
// augmented matrix with a bar before the last column
const aug = M => `\\left(\\begin{array}{${'c'.repeat(M[0].length - 1)}|c} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{array}\\right)`;
const join = (A, b) => A.map((r, i) => [...r, b[i]]);
// row i  <-  row i + k * row j
const addMul = (M, i, j, k) => M.map((r, q) => (q === i ? r.map((x, t) => tidy(x + k * M[j][t])) : r.slice()));

export default {
  id: 'mm03-elimination',
  title: 'Solving systems by elimination',
  track: 'maths',
  minutes: 15,
  question: 'How do you solve a linear system of any size by a fixed routine, and read off whether it has one solution, none or infinitely many?',
  summary: 'Reduce an augmented matrix to echelon form with row operations, back-substitute, and read pivots and free variables to describe every solution.',
  prereqs: ['mm01-systems', 'mm02-matrices'],
  sources: [{ book: 'mml', chapter: 2, section: '2.3' }],
  misconceptions: {
    'row-op-changes-solution': 'Thinking that adding a multiple of one equation to another changes the solutions',
    'zero-row-means-infinite': 'Reading a row that says 0 = c with c not zero as infinitely many solutions instead of none',
    'square-system-unique': 'Assuming that as many equations as unknowns always gives exactly one solution',
  },

  setup({ E }) {
    const L = E.linalg;
    // The figure: two lines, and row 2 replaced by row 2 + k * row 1.
    const R1 = [1, 2, 5], R2 = [3, 1, 5];
    const figSol = L.solve([R1.slice(0, 2), R2.slice(0, 2)], [R1[2], R2[2]]).map(tidy);
    const newRow = k => R2.map((x, i) => x + k * R1[i]);
    const kElim = -R2[0] / R1[0];
    const rowElim = newRow(kElim);
    const rowHook = newRow(kElim);

    // Worked example, 3 x 3.
    const exA = [[1, 1, 1], [2, 3, 1], [1, 2, 3]], exB = [6, 11, 14];
    const ex0 = join(exA, exB);
    const ex1 = addMul(ex0, 1, 0, -2);
    const ex2 = addMul(ex1, 2, 0, -1);
    const ex3 = addMul(ex2, 2, 1, -1);
    const exSol = L.solve(exA, exB).map(tidy);

    // Supported practice, 2 x 2.
    const p1 = join([[2, 1], [4, 5]], [7, 23]);
    const p1k = -p1[1][0] / p1[0][0];
    const p1r = addMul(p1, 1, 0, p1k);
    const p1Sol = L.solve([[2, 1], [4, 5]], [7, 23]).map(tidy);

    // Unsupported practice, 3 x 3.
    const p2A = [[1, 2, 1], [2, 5, 3], [1, 3, 4]], p2B = [7, 17, 14];
    const p2Sol = L.solve(p2A, p2B).map(tidy);
    const p2a = addMul(addMul(join(p2A, p2B), 1, 0, -2), 2, 0, -1);
    const p2e = addMul(p2a, 2, 1, -1);

    // A free variable.
    const fA = [[1, 1, 1], [1, 2, 0], [2, 3, 1]], fB = [4, 5, 9];
    const fR = L.rref(join(fA, fB));
    const fNull = L.nullSpace(fA);
    const fPart = [fR.R[0][3], fR.R[1][3], 0];
    const fAt = z => fPart.map((x, i) => tidy(x + z * fNull[0][i]));
    const zs = [0, 2];
    const fChecks = zs.map(z => L.matvec(fA, fAt(z)));

    // The same left sides with a right side that cannot be met.
    const nB = [4, 5, 14];
    const n1 = addMul(addMul(join(fA, nB), 1, 0, -1), 2, 0, -2);
    const nE = addMul(n1, 2, 1, -1);
    const nRanks = [L.rank(fA), L.rank(join(fA, nB))];

    // Transfer: three training cases, the third feature is the sum of the first two.
    const X = [[1, 0, 1], [0, 1, 1], [1, 1, 2]], yv = [1, 2, 3];
    const tR = L.rref(join(X, yv));
    const tNull = L.nullSpace(X);
    const w0 = [tR.R[0][3], tR.R[1][3], 0];
    const w1 = w0.map((x, i) => tidy(x + tNull[0][i]));

    return {
      R1, R2, figSol, newRow, kElim, rowElim, rowHook, exA, exB, ex0, ex1, ex2, ex3, exSol,
      p1, p1k, p1r, p1Sol, p2A, p2B, p2Sol, p2a, p2e, fA, fB, fR, fNull, fPart, fAt, zs, fChecks, sols: zs.map(fAt),
      nB, nE, nRanks, X, yv, tR, tNull, w0, w1, fit0: L.matvec(X, w0), fit1: L.matvec(X, w1),
    };
  },

  claims: [
    c => c.figSol[0] === 1 && c.figSol[1] === 2 && c.kElim === -3,
    c => JSON.stringify(c.rowElim) === '[0,-5,-10]',
    c => [-4, -1.5, 0, 2].every(k => { const r = c.newRow(k); return Math.abs(r[0] * c.figSol[0] + r[1] * c.figSol[1] - r[2]) < 1e-9; }),
    c => JSON.stringify(c.ex1[1]) === '[0,1,-1,-1]' && JSON.stringify(c.ex2[2]) === '[0,1,2,8]' && JSON.stringify(c.ex3[2]) === '[0,0,3,9]',
    c => JSON.stringify(c.exSol) === '[1,2,3]',
    c => c.p1k === -2 && JSON.stringify(c.p1r[1]) === '[0,3,9]' && JSON.stringify(c.p1Sol) === '[2,3]',
    c => JSON.stringify(c.p2Sol) === '[3,1,2]' && JSON.stringify(c.p2e) === '[[1,2,1,7],[0,1,1,3],[0,0,2,4]]',
    c => JSON.stringify(c.fR.R) === '[[1,0,2,3],[0,1,-1,1],[0,0,0,0]]' && JSON.stringify(c.fR.pivots) === '[0,1]',
    c => JSON.stringify(c.fNull) === '[[-2,1,1]]',
    c => JSON.stringify(c.sols) === '[[3,1,0],[-1,3,2]]' && c.fChecks.every(r => JSON.stringify(r) === JSON.stringify(c.fB)),
    c => JSON.stringify(c.nE[2]) === '[0,0,0,5]' && c.nRanks[0] === 2 && c.nRanks[1] === 3,
    c => JSON.stringify(c.tR.R) === '[[1,0,1,1],[0,1,1,2],[0,0,0,0]]' && JSON.stringify(c.tNull) === '[[-1,-1,1]]',
    c => JSON.stringify(c.w0) === '[1,2,0]' && JSON.stringify(c.w1) === '[0,1,1]' && JSON.stringify(c.fit0) === JSON.stringify(c.yv) && JSON.stringify(c.fit1) === JSON.stringify(c.yv),
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'One allowed move',
      body: c => md`
Here is a system with solution $x = ${c.figSol[0]}$, $y = ${c.figSol[1]}$:

$$${sys([c.R1.slice(0, 2), c.R2.slice(0, 2)], [c.R1[2], c.R2[2]])}$$

Consider one move: **replace the second equation by itself plus a multiple of the first**. With the multiple $${c.kElim}$, the left side $3x + y$ becomes $3x + y - 3(x + 2y)$ and the right side becomes $5 - 3 \cdot 5$. The new second equation is

$$${lin(c.rowHook.slice(0, 2), c.rowHook[2])}$$

The unknown $x$ has disappeared from it.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'What happens to the solution?',
      body: c => md`
The first equation $${lin(c.R1.slice(0, 2), c.R1[2])}$ is kept. The second, $${lin(c.R2.slice(0, 2), c.R2[2])}$, is replaced by itself plus a multiple of the first.

What does that do to the solution of the system?`,
      options: [
        { text: 'Nothing: the new system has exactly the same solution', correct: true, why: md`A point on both old lines satisfies the new equation too, and the move can be reversed by subtracting the same multiple again.` },
        { text: 'It moves: a different second equation gives a different crossing point', why: md`The second line does change, but it turns about the crossing point, which stays put.` },
        { text: 'It depends on the multiple', why: md`Every multiple leaves the solution where it is. The figure lets you try them all.` },
      ],
      reveal: md`Next you will watch the second line as the multiple changes.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The line turns, the solution stays',
      body: c => md`
Row 1 is $${lin(c.R1.slice(0, 2), c.R1[2])}$. The dashed line is the new row 2: the original $${lin(c.R2.slice(0, 2), c.R2[2])}$ (drawn faintly) plus $k$ times row 1.

Move $k$ and watch the dashed line and the crossing point.`,
      widget: c => ({
        type: 'fnplot',
        params: {
          height: 330,
          controls: [{ id: 'k', label: 'k (multiple of row 1 added to row 2)', min: -4, max: 2, step: 0.5, value: 0 }],
          view: s => {
            const line = ([a, b, d]) => {
              const n = Math.hypot(a, b), p = [(a * d) / (n * n), (b * d) / (n * n)], u = [-b / n, a / n];
              const ts = Array.from({ length: 81 }, (_, i) => -12 + 0.3 * i);
              const pts = ts.map(t => [p[0] + t * u[0], p[1] + t * u[1]]).sort((q, r) => q[0] - r[0]);
              return { x: pts.map(q => q[0]), y: pts.map(q => q[1]) };
            };
            const r = c.newRow(s.k);
            return {
              x: [-2, 5], y: [-1, 5], xLabel: 'x', yLabel: 'y',
              curves: [
                { ...line(c.R1), label: 'row 1', color: 0 },
                { ...line(r), label: 'new row 2', color: 1, dash: true, width: 2.5 },
                { ...line(c.R2), color: 1, opacity: 0.35, width: 1.5 },
              ],
              points: [{ x: c.figSol[0], y: c.figSol[1], color: 2, r: 6 }],
              readout: `New row 2: $${lin(r.slice(0, 2), r[2])}$. It still passes through (${c.figSol[0]}, ${c.figSol[1]}).${Math.abs(r[0]) < 1e-9 ? ' **No x left in it.**' : Math.abs(r[1]) < 1e-9 ? ' **No y left in it.**' : ''}`,
              out: { xCoef: r[0], yCoef: r[1] },
            };
          },
        },
      }),
      goal: 'Choose k so that x disappears from the new row 2.',
      done: (c, w) => Math.abs(w.xCoef) < 1e-9,
      solution: c => ({ k: c.kElim }),
      feedback: {
        right: c => md`
With $k = ${c.kElim}$ the new row 2 is $${lin(c.rowElim.slice(0, 2), c.rowElim[2])}$: a horizontal line, which gives $y = ${c.figSol[1]}$ at once. Row 1 then gives $x = ${c.R1[2]} - 2 \cdot ${c.figSol[1]} = ${c.figSol[0]}$.

For every $k$ the dashed line turned about the same crossing point. The move changes the equations and keeps the solutions. Choosing $k$ to remove an unknown is **elimination**.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Row operations and echelon form',
      body: c => md`
Write only the numbers: the coefficient matrix with the right-hand sides as an extra column. This is the **augmented matrix**. For the figure, with [[a:row 1]] and [[b:row 2]]:

$$${aug([c.R1, c.R2])} \;\longrightarrow\; ${aug([c.R1, c.rowElim])}$$

Three **row operations** keep the solution set unchanged:

- add a multiple of one row to another row
- multiply a row by a non-zero number
- swap two rows

**Gaussian elimination** uses them to create zeros below the first non-zero entry of each row, working left to right. That first non-zero entry is the row's **pivot**. The result, with each pivot to the right of the pivot above it, is a **row echelon form**. Then solve from the bottom row upwards: **back-substitution**.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Reading the echelon form',
      body: md`
The echelon form shows which of the three cases you are in.

- A row $(0 \;\; 0 \;\dots\; 0 \mid c)$ with $c \neq 0$ says $0 = c$: **no solution**.
- Otherwise, if every unknown's column holds a pivot: **one solution**.
- Otherwise some column has no pivot. Its unknown is a **free variable**: it may take any value, and the pivot unknowns follow from it. **Infinitely many solutions.**

A row of zeros $(0 \;\dots\; 0 \mid 0)$ says $0 = 0$. It is a repeated fact and can be ignored.

Going further, scaling each pivot to 1 and clearing the entries above the pivots as well gives the **reduced row echelon form**, from which solutions can be read without back-substitution.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`
Solve

$$${sys(c.exA, c.exB)}$$`,
      lines: [
        c => md`Augmented matrix: $${aug(c.ex0)}$. The first pivot is the 1 in the top left.`,
        c => md`Clear the first column below it. Row 2 minus 2 × row 1, and row 3 minus row 1: $${aug(c.ex2)}$.`,
        c => md`The second pivot is the 1 in row 2. Row 3 minus row 2: $${aug(c.ex3)}$. This is a row echelon form with three pivots.`,
        c => md`Back-substitute. Row 3: $${c.ex3[2][2]}z = ${c.ex3[2][3]}$, so $z = ${c.exSol[2]}$. Row 2: $y - z = ${c.ex3[1][3]}$, so $y = ${c.exSol[1]}$. Row 1: $x + y + z = ${c.ex3[0][3]}$, so $x = ${c.exSol[0]}$.`,
        c => md`Check in the original third equation: $${c.exSol[0]} + 2 \cdot ${c.exSol[1]} + 3 \cdot ${c.exSol[2]} = ${c.exSol[0] + 2 * c.exSol[1] + 3 * c.exSol[2]}$.`,
      ],
      ask: md`After line 3 there is a pivot in each of the three unknowns' columns. What does that tell you before any back-substitution?`,
      options: [
        { text: 'There is exactly one solution: no row says 0 = c, and no unknown is left free', correct: true, why: md`Each unknown is fixed in turn from the bottom row up, so exactly one triple of values works.` },
        { text: 'Only that the system has as many equations as unknowns', misconception: 'square-system-unique', why: md`That was visible from the start and decides nothing. A system of three equations in three unknowns can lose a pivot during elimination, and then it has no solution or infinitely many.` },
        { text: 'That the row operations changed the solution into a simpler one', misconception: 'row-op-changes-solution', why: md`Row operations never change the solutions. The echelon form has the same solution as the original system; it is only easier to read.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'one-elimination-step', support: true,
      title: 'One elimination step',
      body: c => md`
The system $${lin(c.p1[0].slice(0, 2), c.p1[0][2])}$, $${lin(c.p1[1].slice(0, 2), c.p1[1][2])}$ has the augmented matrix

$$${aug(c.p1)}$$

To clear the ${c.p1[1][0]} below the first pivot, add $${c.p1k}$ times row 1 to row 2 (every entry of the row, the right side too). Fill in the new row 2.`,
      rows: ['row 1', 'new row 2'],
      cols: ['$x$', '$y$', 'right side'],
      cells: c => [c.p1r[0].map(x => ({ value: x, given: true })), c.p1r[1].map(x => ({ value: x }))],
      hints: [c => md`First entry: $${c.p1[1][0]} + (${c.p1k}) \cdot ${c.p1[0][0]}$. Do the same in each column.`],
      feedback: {
        right: c => md`The new row 2 is $${vec(c.p1r[1])}$, which says $${lin(c.p1r[1].slice(0, 2), c.p1r[1][2])}$. So $y = ${c.p1Sol[1]}$, and row 1 gives $2x + ${c.p1Sol[1]} = ${c.p1[0][2]}$, so $x = ${c.p1Sol[0]}$.`,
        wrong: c => md`Entry by entry: $${c.p1[1][0]} - 2 \cdot ${c.p1[0][0]}$, then $${c.p1[1][1]} - 2 \cdot ${c.p1[0][1]}$, then $${c.p1[1][2]} - 2 \cdot ${c.p1[0][2]}$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'solve-three-by-three',
      title: 'A full elimination',
      body: c => md`
Solve by elimination and back-substitution:

$$${sys(c.p2A, c.p2B)}$$`,
      rows: ['solution'],
      cols: ['$x$', '$y$', '$z$'],
      cells: c => [c.p2Sol.map(x => ({ value: x }))],
      hints: [
        md`Clear the first column: row 2 minus 2 × row 1, and row 3 minus row 1.`,
        c => md`That leaves rows $${vec(c.p2a[1])}$ and $${vec(c.p2a[2])}$. Subtract the first of these from the second, then back-substitute.`,
      ],
      feedback: {
        right: c => md`The echelon form is $${aug(c.p2e)}$. Bottom up: $z = ${c.p2Sol[2]}$, then $y = ${c.p2e[1][3]} - ${c.p2Sol[2]} = ${c.p2Sol[1]}$, then $x = ${c.p2e[0][3]} - 2 \cdot ${c.p2Sol[1]} - ${c.p2Sol[2]} = ${c.p2Sol[0]}$.`,
        wrong: c => md`Elimination should reach $${aug(c.p2e)}$. Read $z$ from the bottom row, put it into the middle row for $y$, then both into the top row for $x$. Check your answer in all three original equations.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'free-variable-solutions',
      title: 'A free variable',
      body: c => md`
Elimination takes the system

$$${sys(c.fA, c.fB)}$$

to the reduced row echelon form

$$${aug(c.fR.R)}$$

There is no pivot in the $z$ column, so $z$ is free. Give the solution for each of these two choices of $z$.`,
      rows: c => c.zs.map(z => `$z = ${z}$`),
      cols: ['$x$', '$y$'],
      cells: c => c.sols.map(s => [{ value: s[0] }, { value: s[1] }]),
      hints: [c => md`Row 1 says $${lin(c.fR.R[0].slice(0, 3), c.fR.R[0][3])}$ and row 2 says $${lin(c.fR.R[1].slice(0, 3), c.fR.R[1][3])}$. Put the value of $z$ into each.`],
      feedback: {
        right: c => md`
$x = ${c.fPart[0]} - 2z$ and $y = ${c.fPart[1]} + z$, so the solutions are $${vec(c.sols[0])}$ and $${vec(c.sols[1])}$, and one more for every other $z$:

$$${vec(c.fPart)} + z \cdot ${vec(c.fNull[0])}$$

One **particular solution** plus any multiple of a fixed direction. That direction, $${vec(c.fNull[0])}$, solves the system with all right sides set to zero.`,
        wrong: c => md`From the rows: $x = ${c.fPart[0]} - 2z$ and $y = ${c.fPart[1]} + z$. Put in $z = ${c.zs[0]}$, then $z = ${c.zs[1]}$.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'zero-row-nonzero-rhs',
      body: c => md`
Elimination on a system of three equations in $x$, $y$, $z$ ends with the echelon form

$$${aug(c.nE)}$$

How many solutions does the system have?`,
      options: c => [
        { text: 'None', correct: true, why: md`The last row says $0x + 0y + 0z = ${c.nE[2][3]}$, which no values can satisfy. Row operations keep the solution set, so the original system has no solution either.` },
        { text: 'Infinitely many, because a row of zeros appeared and z has no pivot', misconception: 'zero-row-means-infinite', why: md`A row of zeros means a free variable only if its right side is zero too. Here the right side is ${c.nE[2][3]}: the row is a contradiction, and that overrides everything else.` },
        { text: 'Exactly one: three equations, three unknowns', misconception: 'square-system-unique', why: md`Counting equations decides nothing. One solution needs a pivot in each unknown's column, and the $z$ column has none.` },
      ],
      hints: [md`Write the last row out as an equation.`],
    },
    {
      kind: 'choice', phase: 'transfer', id: 'weights-not-determined',
      title: 'Which weights fit the data?',
      body: c => md`
A linear model predicts a score as $w_1 f_1 + w_2 f_2 + w_3 f_3$ from three features. In the three training cases the third feature happens to be the sum of the first two. Requiring an exact fit gives a system for the weights, with augmented matrix (features, then observed score)

$$${aug(join(c.X, c.yv))} \quad\text{which reduces to}\quad ${aug(c.tR.R)}$$

What does elimination say about the weights?`,
      options: c => [
        { text: 'Infinitely many weight vectors fit exactly: w₃ is free, and the data cannot choose between them', correct: true, why: md`No pivot in the third column and no contradictory row. For example $${vec(c.w0)}$ and $${vec(c.w1)}$ both reproduce all three scores. A redundant feature leaves the weights undetermined, however good the fit looks.` },
        { text: 'Exactly one weight vector fits: three cases, three weights', misconception: 'square-system-unique', why: md`The third row reduced to zeros, so there are only two independent facts for three unknowns.` },
        { text: 'No weight vector fits: the last row is zero', misconception: 'zero-row-means-infinite', why: md`The last row says $0 = 0$, which is always true. A contradiction would need a non-zero right side.` },
        { text: 'The third weight must be zero', why: md`Row 3 puts no condition on $w_3$ at all. Setting it to zero is one choice among infinitely many.` },
      ],
      hints: [md`Which columns have pivots? Is there a row that says $0 = c$ with $c \neq 0$?`],
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-elimination',
      title: 'From memory',
      body: md`Without looking back: which row operations keep the solutions of a system, what is elimination aiming for, and how do you read "one, none or infinitely many" off the result?`,
      model: md`
Adding a multiple of one row to another, multiplying a row by a non-zero number and swapping rows all keep the solution set. Elimination uses them on the augmented matrix to reach a row echelon form: zeros below each pivot, pivots stepping to the right. Back-substitution then solves from the bottom up.

A row $0 = c$ with $c \neq 0$ means no solution. Otherwise a pivot in every unknown's column means one solution, and a column without a pivot is a free variable: infinitely many solutions, a particular solution plus multiples of fixed directions.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- The **augmented matrix** holds the coefficients and the right-hand sides. **Row operations** change it without changing the solutions.
- **Elimination** creates zeros below each **pivot** to reach a **row echelon form**; **back-substitution** finishes.
- A row $0 = c$ with $c \neq 0$: no solution. A pivot for every unknown: one solution. A column without a pivot: a **free variable** and infinitely many solutions.
- With free variables, every solution is one **particular solution** plus multiples of directions that solve the system with zero right sides.

Next: what the columns of a matrix can reach, and when one of them is redundant.`,
    },
  ],
};
