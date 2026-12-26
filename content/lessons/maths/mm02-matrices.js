import { md } from '../../../app/runtime/md.js';

const tidy = x => Math.round(x * 1e9) / 1e9 + 0;
const vec = v => `(${v.join(', ')})`;
const par = x => (x < 0 ? `(${x})` : `${x}`);
const mat = M => `\\begin{pmatrix} ${M.map(r => r.join(' & ')).join(' \\\\ ')} \\end{pmatrix}`;
const col = v => `\\begin{pmatrix} ${v.join(' \\\\ ')} \\end{pmatrix}`;
const column = (M, j) => M.map(r => r[j]);

export default {
  id: 'mm02-matrices',
  title: 'Matrices and matrix products',
  track: 'maths',
  minutes: 14,
  question: 'What does a table of numbers do to a vector, and what does it mean to multiply two such tables?',
  summary: 'Multiply a matrix by a vector and by another matrix, read the product as one transformation after another, and check whether a matrix undoes another.',
  prereqs: ['mm01-systems'],
  sources: [{ book: 'mml', chapter: 2, section: '2.2' }],
  misconceptions: {
    'inverse-is-reciprocal': 'Inverting a matrix by taking the reciprocal of each entry',
  },

  setup({ E }) {
    const L = E.linalg;
    // The matrix in the figure.
    const A = [[2, -1], [1, 1]];
    const a1 = column(A, 0), a2 = column(A, 1);
    const w0 = [1, 2], Aw0 = L.matvec(A, w0);
    const target = [3, 0];
    const wT = L.solve(A, target).map(tidy);
    const entrywise = [A[0][0] * w0[0], A[1][1] * w0[1]];

    // Worked example: a product of two matrices.
    const P = [[1, 2], [0, 1]], Q = [[3, 0], [1, 2]];
    const PQ = L.matmul(P, Q);
    const q1 = column(Q, 0), q2 = column(Q, 1);
    const Pq1 = L.matvec(P, q1), Pq2 = L.matvec(P, q2);
    const PQentry = Q.map((r, i) => r.map((x, j) => x * P[i][j]));

    // Supported practice: matrix times vector.
    const M = [[3, 1], [2, 4]], v = [2, -1];
    const Mv = L.matvec(M, v);

    // Both orders.
    const F = [[1, 2], [3, 4]], G = [[1, 1], [0, 2]];
    const FG = L.matmul(F, G), GF = L.matmul(G, F);

    // A matrix and its inverse.
    const H = [[2, 1], [1, 1]];
    const Hinv = L.inverse(H).map(r => r.map(tidy));
    const HHinv = L.matmul(H, Hinv).map(r => r.map(tidy)), HinvH = L.matmul(Hinv, H).map(r => r.map(tidy));

    // A matrix that cannot be undone.
    const S = [[1, 2], [2, 4]], k = [2, -1];
    const Sk = L.matvec(S, k);
    const Srank = L.rank(S);

    // Transfer: scoring three students with one product.
    const X = [[8, 2], [6, 4], [9, 0]], rule = [4, -1];
    const scores = L.matvec(X, rule);

    return {
      A, a1, a2, w0, Aw0, target, wT, entrywise, P, Q, PQ, q1, q2, Pq1, Pq2, PQentry,
      M, v, Mv, F, G, FG, GF, H, Hinv, HHinv, HinvH, S, k, Sk, Srank, X, rule, scores, I2: L.eye(2),
    };
  },

  claims: [
    c => c.Aw0[0] === 0 && c.Aw0[1] === 3,
    c => c.wT[0] === 1 && c.wT[1] === -1,
    c => c.entrywise[0] === 2 && c.entrywise[1] === 2,
    c => JSON.stringify(c.PQ) === '[[5,4],[1,2]]',
    c => JSON.stringify([c.Pq1, c.Pq2]) === '[[5,1],[4,2]]',
    c => JSON.stringify(c.PQentry) !== JSON.stringify(c.PQ),
    c => c.Mv[0] === 5 && c.Mv[1] === 0,
    c => JSON.stringify(c.FG) === '[[1,5],[3,11]]' && JSON.stringify(c.GF) === '[[4,6],[6,8]]',
    c => JSON.stringify(c.Hinv) === '[[1,-1],[-1,2]]',
    c => JSON.stringify(c.HHinv) === JSON.stringify(c.I2) && JSON.stringify(c.HinvH) === JSON.stringify(c.I2),
    c => c.Sk[0] === 0 && c.Sk[1] === 0 && c.Srank === 1,
    c => JSON.stringify(c.scores) === '[30,20,36]',
  ],

  steps: [
    {
      kind: 'read', phase: 'hook',
      title: 'A table that moves points',
      body: c => md`
A **matrix** is a rectangular table of numbers. The left sides of a linear system make one: the coefficients of $2x - y$ and $x + y$ are

$$A = ${mat(c.A)}$$

Read the same table in a second way, as an instruction for moving every point of the plane. Its **first column** says where the arrow $(1, 0)$ goes: to $${vec(c.a1)}$. Its **second column** says where $(0, 1)$ goes: to $${vec(c.a2)}$.

Sums and multiples are respected: an arrow that is twice as long lands twice as far, and the sum of two arrows lands on the sum of where each lands.`,
    },
    {
      kind: 'predict', phase: 'hook',
      title: 'Where does a third arrow go?',
      body: c => md`
$A$ sends $(1, 0)$ to $${vec(c.a1)}$ and $(0, 1)$ to $${vec(c.a2)}$, and it respects sums and multiples.

Where must it send $w = ${vec(c.w0)}$?`,
      options: c => [
        { text: vec(c.Aw0), correct: true, why: md`$${vec(c.w0)}$ is ${c.w0[0]} times $(1, 0)$ plus ${c.w0[1]} times $(0, 1)$, so it lands on ${c.w0[0]} times $${vec(c.a1)}$ plus ${c.w0[1]} times $${vec(c.a2)}$.` },
        { text: vec(c.entrywise), why: md`This multiplies each coordinate by one entry of the table and ignores the others. Every coordinate of $w$ contributes a whole column.` },
        { text: 'It cannot be known from two arrows', why: md`Every arrow is a sum of multiples of $(1, 0)$ and $(0, 1)$, so two images decide all the others.` },
      ],
      reveal: md`Two columns fix the whole map. Next you will see it act on the plane.`,
    },
    {
      kind: 'explore', phase: 'explore',
      title: 'The matrix acts on the whole plane',
      body: c => md`
The grid shows where $A$ sends the grid lines of the plane. The arrows marked î and ĵ are the images of $(1, 0)$ and $(0, 1)$: the two columns of $A$.

The dotted arrow is an input $w$; the solid arrow is its image $Aw$. At the start $w = ${vec(c.w0)}$ and $Aw = ${vec(c.Aw0)}$, as predicted. Drag the tip of $w$.`,
      widget: c => ({
        type: 'linmap',
        params: {
          mode: 'transform', matrix: c.A, matrixName: 'A', editable: false, animate: false, showDet: false, range: 4, snap: 0.5,
          vectors: [{ id: 'w', value: c.w0, label: 'w', color: 3, draggable: true }],
          readout: (s, info) => `$Aw$ = ${par(s.w[0])} × ${vec(c.a1)} + ${par(s.w[1])} × ${vec(c.a2)} = **${vec(info.images.w)}**`,
          out: (s, info) => ({ ax: info.images.w[0], ay: info.images.w[1] }),
        },
      }),
      goal: c => `Find the input w that A sends to ${vec(c.target)}.`,
      done: (c, w) => Math.abs(w.ax - c.target[0]) < 1e-9 && Math.abs(w.ay - c.target[1]) < 1e-9,
      solution: c => ({ w: c.wT }),
      feedback: {
        right: c => md`
$w = ${vec(c.wT)}$ works: $${c.wT[0]}$ times $${vec(c.a1)}$ plus $${c.wT[1]}$ times $${vec(c.a2)}$ is $${vec(c.target)}$.

You have just solved a linear system. Asking which $w = (x, y)$ lands on $${vec(c.target)}$ is asking for $2x - y = ${c.target[0]}$ and $x + y = ${c.target[1]}$.`,
      },
    },
    {
      kind: 'read', phase: 'name',
      title: 'Matrix times vector',
      body: c => md`
The image of a vector is a **matrix-vector product**: take $x$ times the [[a:first column]] plus $y$ times the [[e:second column]].

$$\begin{pmatrix} \qa{a} & \qe{b} \\ \qa{c} & \qe{d} \end{pmatrix}\begin{pmatrix} x \\ y \end{pmatrix} = x\,\qa{\begin{pmatrix} a \\ c \end{pmatrix}} + y\,\qe{\begin{pmatrix} b \\ d \end{pmatrix}} = \begin{pmatrix} ax + by \\ cx + dy \end{pmatrix}$$

In the figure the [[a:first column]] is the arrow î and the [[e:second column]] is ĵ. Read by rows, each output entry is one row of the matrix times the vector, entry by entry, summed.

A matrix with $m$ rows and $n$ columns is an **$m \times n$** matrix. It takes vectors with $n$ entries and returns vectors with $m$ entries. A whole linear system is then one line, $A\,x = b$: find the input $x$ that $A$ sends to $b$.`,
    },
    {
      kind: 'read', phase: 'name',
      title: 'Matrix times matrix',
      body: md`
Apply $B$ to a vector, then apply $A$ to the result. The combined map is again a matrix, the **matrix product** $AB$:

$$(AB)\,v = A\,(B\,v)$$

Note the order: in $AB$, the matrix on the **right acts first**.

Column $j$ of $AB$ is $A$ times column $j$ of $B$, because column $j$ of $B$ is where $B$ sends the $j$-th grid arrow, and $A$ then moves it on. Entry by entry:

$$(AB)_{ij} = (\text{row } i \text{ of } A) \cdot (\text{column } j \text{ of } B)$$

So the rows of $A$ must be as long as the columns of $B$: an $m \times n$ matrix times an $n \times p$ matrix is $m \times p$.

Doing two things in the other order usually gives a different result, and so $AB \neq BA$ in general.`,
    },
    {
      kind: 'example', phase: 'example',
      title: 'Worked example',
      body: c => md`Compute the product $PQ$ for $P = ${mat(c.P)}$ and $Q = ${mat(c.Q)}$.`,
      lines: [
        c => md`First column of $PQ$: $P$ times the first column of $Q$. $P${col(c.q1)} = ${c.q1[0]}${col(column(c.P, 0))} + ${c.q1[1]}${col(column(c.P, 1))} = ${col(c.Pq1)}$.`,
        c => md`Second column of $PQ$: $P$ times the second column of $Q$. $P${col(c.q2)} = ${c.q2[0]}${col(column(c.P, 0))} + ${c.q2[1]}${col(column(c.P, 1))} = ${col(c.Pq2)}$.`,
        c => md`Put the columns side by side: $PQ = ${mat(c.PQ)}$.`,
        c => md`Check one entry by the row rule. Row 1 of $P$ is $${vec(c.P[0])}$, column 2 of $Q$ is $${vec(c.q2)}$: $${c.P[0][0]} \cdot ${c.q2[0]} + ${c.P[0][1]} \cdot ${c.q2[1]} = ${c.PQ[0][1]}$, the top right entry.`,
      ],
      ask: md`Why is the first column of $PQ$ equal to $P$ times the first column of $Q$?`,
      options: c => [
        { text: 'The first column of any matrix is the image of (1, 0). Q sends (1, 0) to its first column, and P then acts on that', correct: true, why: md`$PQ$ means "first $Q$, then $P$". Following $(1, 0)$ through both steps gives the first column of the product.` },
        { text: 'Because products are taken entry by entry, column by column', misconception: 'matmul-elementwise', why: md`Entry by entry would give $${mat(c.PQentry)}$, which is not the map "first $Q$, then $P$". Each entry of the product combines a whole row with a whole column.` },
        { text: 'Because P acts first and Q second', misconception: 'matmul-commutes', why: md`The other way round: in $PQ$ the right-hand matrix $Q$ acts first. The order matters, since $QP$ is in general a different matrix.` },
      ],
    },
    {
      kind: 'table', phase: 'practice', id: 'matrix-times-vector', support: true,
      title: 'Matrix times vector',
      body: c => md`
Compute $Mv$ for $M = ${mat(c.M)}$ and $v = ${col(c.v)}$.

Rule: each entry of the result is one row of $M$ times $v$, entry by entry, summed. Equivalently, ${c.v[0]} times the first column plus $${c.v[1]}$ times the second.`,
      rows: ['first entry of $Mv$', 'second entry of $Mv$'],
      cols: ['value'],
      cells: c => c.Mv.map(x => [{ value: x }]),
      hints: [c => md`First entry: $${c.M[0][0]} \cdot ${c.v[0]} + ${c.M[0][1]} \cdot (${c.v[1]})$.`],
      feedback: {
        right: c => md`$${c.M[0][0]} \cdot ${c.v[0]} + ${c.M[0][1]} \cdot (${c.v[1]}) = ${c.Mv[0]}$ and $${c.M[1][0]} \cdot ${c.v[0]} + ${c.M[1][1]} \cdot (${c.v[1]}) = ${c.Mv[1]}$.`,
        wrong: c => md`Row 1 is $${vec(c.M[0])}$: multiply its entries by ${c.v[0]} and $${c.v[1]}$ and add. Do the same with row 2, $${vec(c.M[1])}$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'product-fg',
      title: 'A product',
      body: c => md`Compute the product $FG$ for $F = ${mat(c.F)}$ and $G = ${mat(c.G)}$.`,
      rows: ['row 1 of $FG$', 'row 2 of $FG$'],
      cols: ['column 1', 'column 2'],
      cells: c => c.FG.map(r => r.map(x => ({ value: x }))),
      hints: [
        md`Entry in row $i$, column $j$: row $i$ of $F$ times column $j$ of $G$.`,
        c => md`Top right: row 1 of $F$ is $${vec(c.F[0])}$ and column 2 of $G$ is $${vec(column(c.G, 1))}$.`,
      ],
      feedback: {
        right: c => md`$FG = ${mat(c.FG)}$. Its columns are $F$ applied to the columns of $G$.`,
        wrong: c => md`Each entry pairs a row of $F$ with a column of $G$. For example the bottom right entry is $${c.F[1][0]} \cdot ${c.G[0][1]} + ${c.F[1][1]} \cdot ${c.G[1][1]} = ${c.FG[1][1]}$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'product-gf',
      title: 'The other order',
      body: c => md`Now compute $GF$, with $G = ${mat(c.G)}$ on the left and $F = ${mat(c.F)}$ on the right.`,
      rows: ['row 1 of $GF$', 'row 2 of $GF$'],
      cols: ['column 1', 'column 2'],
      cells: c => c.GF.map(r => r.map(x => ({ value: x }))),
      hints: [md`Now the rows come from $G$ and the columns from $F$.`],
      feedback: {
        right: c => md`$GF = ${mat(c.GF)}$, while the same two matrices in the other order give $FG = ${mat(c.FG)}$. Matrix multiplication does not commute: always keep track of which factor is on which side.`,
        wrong: c => md`Rows of $G$ with columns of $F$. Top left: $${c.G[0][0]} \cdot ${c.F[0][0]} + ${c.G[0][1]} \cdot ${c.F[1][0]} = ${c.GF[0][0]}$. Do not expect the same answer as for $FG$.`,
      },
    },
    {
      kind: 'table', phase: 'practice', id: 'check-inverse',
      title: 'Undoing a matrix',
      body: c => md`
The **identity matrix** $I = ${mat(c.I2)}$ leaves every vector where it is. A matrix $B$ is the **inverse** of a square matrix $A$, written $A^{-1}$, if $AB = I$ and $BA = I$: each undoes the other.

Check whether $B = ${mat(c.Hinv)}$ is the inverse of $H = ${mat(c.H)}$ by computing $HB$.`,
      rows: ['row 1 of $HB$', 'row 2 of $HB$'],
      cols: ['column 1', 'column 2'],
      cells: c => c.HHinv.map(r => r.map(x => ({ value: x }))),
      hints: [md`Row $i$ of $H$ times column $j$ of $B$, as for any product.`],
      feedback: {
        right: c => md`$HB = ${mat(c.HHinv)} = I$, and the other order gives $BH = I$ too, so $B = H^{-1}$. Applying $H$ and then $B$ returns every vector to where it started. With an inverse, the system $Hx = b$ is solved by $x = H^{-1}b$.`,
        wrong: c => md`Top left: $${c.H[0][0]} \cdot ${c.Hinv[0][0]} + ${c.H[0][1]} \cdot (${c.Hinv[1][0]}) = ${c.HHinv[0][0]}$. Compute the other three entries the same way.`,
      },
    },
    {
      kind: 'choice', phase: 'practice', id: 'no-inverse',
      body: c => md`
The matrix $S = ${mat(c.S)}$ sends $${vec(c.k)}$ to $${vec(c.Sk)}$. It also sends $(0, 0)$ to $(0, 0)$, as every matrix does.

What does that say about an inverse of $S$?`,
      options: c => [
        { text: 'S has no inverse', correct: true, why: md`Two different inputs land on the same output, so no map can send that output back to both. A matrix that merges different inputs cannot be undone. Such a square matrix is called **singular**.` },
        { text: 'The inverse is the matrix of reciprocals, with entries 1, 1/2, 1/2, 1/4', misconception: 'inverse-is-reciprocal', why: md`An inverse must satisfy $S\,S^{-1} = I$ under the row-times-column rule. Reciprocals of the entries do not do that, here or in general.` },
        { text: 'Every square matrix has an inverse; this one just needs more work to find', misconception: 'inverse-always-exists', why: md`Not every square matrix has one. An inverse would have to send $(0, 0)$ back to both $${vec(c.k)}$ and $(0, 0)$, which no map can do.` },
      ],
      hints: [md`An inverse must return each output to the input it came from. Which input would it return $(0, 0)$ to?`],
    },
    {
      kind: 'table', phase: 'transfer', id: 'score-all-rows',
      title: 'One product for a whole data table',
      body: c => md`
A quiz gives **${c.rule[0]} points** for each correct answer and **${c.rule[1]} point** for each wrong one. Three students have these counts of (correct, wrong) answers, one student per row:

$$X = ${mat(c.X)}, \qquad r = ${col(c.rule)}$$

The scores of all three students are the single product $X\,r$. Compute it.`,
      rows: ['student 1', 'student 2', 'student 3'],
      cols: ['score'],
      cells: c => c.scores.map(x => [{ value: x }]),
      hints: [c => md`Student 1: $${c.X[0][0]} \cdot ${c.rule[0]} + ${c.X[0][1]} \cdot (${c.rule[1]})$.`],
      feedback: {
        right: c => md`$X\,r = ${col(c.scores)}$. $X$ is $3 \times 2$ and $r$ has 2 entries, so the result has 3: one number per row. This is how a linear model is evaluated: rows of the data matrix are cases, the vector holds one weight per column, and one product gives every prediction at once.`,
        wrong: c => md`Each score is one row of $X$ times $r$. Student 2: $${c.X[1][0]} \cdot ${c.rule[0]} + ${c.X[1][1]} \cdot (${c.rule[1]}) = ${c.scores[1]}$.`,
      },
    },
    {
      kind: 'recall', phase: 'recap', id: 'recall-matrix-products',
      title: 'From memory',
      body: md`Without looking back: how do you multiply a matrix by a vector, what does the product $AB$ of two matrices mean, and what can go wrong if you swap the order?`,
      model: md`
A matrix times a vector is the sum of the columns of the matrix, each multiplied by the matching entry of the vector. Equivalently, each output entry is a row times the vector.

The product $AB$ is the map "first $B$, then $A$". Its entry in row $i$, column $j$ is row $i$ of $A$ times column $j$ of $B$, so the row length of $A$ must equal the column length of $B$. In general $AB \neq BA$. The inverse $A^{-1}$ undoes $A$ ($A^{-1}A = AA^{-1} = I$), and not every square matrix has one.`,
    },
    {
      kind: 'recap', phase: 'recap',
      title: 'Summary',
      body: md`
- A **matrix** moves vectors: its columns are the images of $(1, 0)$ and $(0, 1)$, and $Av$ is the matching sum of columns.
- A linear system is one equation, $A\,x = b$.
- The **product** $AB$ means "first $B$, then $A$". Entry $(i, j)$ is row $i$ of $A$ times column $j$ of $B$; an $m \times n$ times an $n \times p$ matrix is $m \times p$.
- **$AB \neq BA$** in general.
- The **inverse** $A^{-1}$ undoes $A$. A matrix that sends two different inputs to the same output has none.

Next: a systematic way to solve $A\,x = b$ by working on the rows of the matrix.`,
    },
  ],
};
